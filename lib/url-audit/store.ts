import "server-only"
import { and, desc, eq, notExists, sql } from "drizzle-orm"
import { auditViolations, db, pageMonitorEvents, urlAccessibilityAudits } from "@/lib/db"
import { PublicUrlError } from "@/lib/public-url"
import type { UrlAuditResult } from "@/lib/url-accessibility-auditor-types"
import { pageKey, type RunSnapshot } from "@/lib/url-audit/compare"
import { countViolations, scFromTag, scoreFrom } from "@/lib/url-audit/report"
import type { AuditRun } from "@/lib/url-audit/run"
import type { AuditExtras, AuditFinding, FindingCategory, Impact } from "@/lib/url-audit/types"
import { MONITORING_ON } from "@/lib/monitoring/switch"

/**
 * Saved audits: how a run is written to url_accessibility_audits and audit_violations, and read
 * back. Shared by the auditor's server action and the monitoring job. Every read takes the user's
 * id, so nobody can load another account's audit.
 */

type Tx = Pick<typeof db, "insert">

/** Chromium's navigation errors are accurate and unreadable; say what happened instead. */
export function friendlyScanError(error: unknown): string {
  if (error instanceof PublicUrlError) return error.message
  const message = error instanceof Error ? error.message : ""
  if (/ERR_NAME_NOT_RESOLVED/.test(message)) {
    return "That address could not be found. Check the spelling and try again."
  }
  if (/ERR_CONNECTION_(REFUSED|RESET|CLOSED|TIMED_OUT)|ERR_ADDRESS_UNREACHABLE/.test(message)) {
    return "The site did not respond. It may be down, or it may block automated visitors."
  }
  if (/ERR_CERT_|ERR_SSL_/.test(message)) {
    return "The site's security certificate could not be verified, so the page was not loaded."
  }
  if (/timeout|timed out/i.test(message)) {
    return "The page took too long to load and check, so the scan stopped. Try again, or try a lighter page."
  }
  if (/Target closed|Session closed|Protocol error/i.test(message)) {
    return "The page closed our browser while it was being checked. Try again in a minute."
  }
  return "The scan could not finish. Try again in a minute."
}

/** The stored form of a finding: the columns audit_violations already has, plus the rest in tool_specific_data. */
function findingRow(auditId: string, finding: AuditFinding) {
  return {
    auditId,
    violationId: finding.ruleId,
    description: finding.description,
    impact: finding.impact,
    helpUrl: finding.helpUrl,
    wcagCriteria: finding.wcag,
    wcagLevel: finding.wcagLevel,
    selector: finding.nodes[0]?.selector ?? "",
    html: finding.nodes[0]?.html ?? "",
    target: finding.nodes.map((node) => node.selector),
    detectedBy: [finding.source],
    confidence: finding.outcome === "violation" ? 100 : 50,
    fixSuggestion: finding.fix,
    aiExplanation: "",
    toolSpecificData: {
      version: 2,
      title: finding.title,
      outcome: finding.outcome,
      category: finding.category,
      nodes: finding.nodes,
      nodeCount: finding.nodeCount,
    },
  }
}

/** Writes a finished run and its findings. Call it inside a transaction. Returns the audit's id. */
export async function insertAudit(
  tx: Tx,
  audit: { userId: string; url: string; run: AuditRun; creditsUsed: number; aiSummary?: string; startedAt: Date; finishedAt: Date },
): Promise<string> {
  const counts = countViolations(audit.run.findings)
  const [saved] = await tx.insert(urlAccessibilityAudits).values({
    userId: audit.userId,
    url: audit.url,
    title: audit.run.title,
    status: "completed",
    creditsUsed: audit.creditsUsed,
    ...counts,
    overallScore: scoreFrom(counts),
    aiSummary: audit.aiSummary,
    toolsUsed: ["axe-core", "accessibility.build"],
    axeCoreResults: audit.run.extras,
    processingStartedAt: audit.startedAt,
    processingCompletedAt: audit.finishedAt,
  }).returning({ id: urlAccessibilityAudits.id })
  if (audit.run.findings.length > 0) {
    await tx.insert(auditViolations).values(audit.run.findings.map((finding) => findingRow(saved.id, finding)))
  }
  return saved.id
}

type StoredRow = typeof auditViolations.$inferSelect

interface StoredFindingData {
  version?: number
  title?: string
  outcome?: AuditFinding["outcome"]
  category?: FindingCategory
  nodes?: AuditFinding["nodes"]
  nodeCount?: number
}

/** Rebuilds a finding from its row. Rows saved before November 2026 hold one axe violation and one element. */
function findingFromRow(row: StoredRow): AuditFinding {
  const data = (row.toolSpecificData ?? {}) as StoredFindingData
  const rawCriteria = Array.isArray(row.wcagCriteria) ? (row.wcagCriteria as unknown[]) : []
  const wcag = Array.from(
    new Set(
      rawCriteria
        .map((entry) => (typeof entry === "string" ? entry : (entry as { criterion?: string })?.criterion ?? ""))
        .map((entry) => (/^\d\.\d\.\d{1,2}$/.test(entry) ? entry : scFromTag(entry)))
        .filter((entry): entry is string => !!entry),
    ),
  )
  const sources = Array.isArray(row.detectedBy) ? (row.detectedBy as string[]) : []
  const level = row.wcagLevel === "A" || row.wcagLevel === "AA" || row.wcagLevel === "AAA" || row.wcagLevel === "Best practice" ? row.wcagLevel : wcag.length ? "A" : "Best practice"
  return {
    id: row.id,
    ruleId: row.violationId,
    source: sources.includes("accessibility.build") ? "accessibility.build" : "axe-core",
    outcome: data.outcome ?? "violation",
    title: data.title || row.fixSuggestion || row.description,
    description: row.description,
    impact: row.impact as Impact,
    category: data.category ?? "structure",
    wcag,
    wcagLevel: level,
    helpUrl: row.helpUrl || "",
    fix: row.fixSuggestion || "",
    nodes: data.nodes ?? (row.selector || row.html ? [{ selector: row.selector || "", html: row.html || "" }] : []),
    nodeCount: data.nodeCount ?? 1,
  }
}

/** One of this user's saved audits with its findings, or null. */
export async function loadAudit(userId: string, auditId: string): Promise<UrlAuditResult | null> {
  const [audit] = await db.select().from(urlAccessibilityAudits).where(
    and(
      eq(urlAccessibilityAudits.id, auditId),
      eq(urlAccessibilityAudits.userId, userId)
    )
  ).limit(1)
  if (!audit) return null

  const rows = await db.select().from(auditViolations).where(eq(auditViolations.auditId, auditId))
  const findings = rows.map(findingFromRow)
  const order: Record<Impact, number> = { critical: 0, serious: 1, moderate: 2, minor: 3 }
  findings.sort((a, b) => (a.outcome === b.outcome ? 0 : a.outcome === "violation" ? -1 : 1) || order[a.impact] - order[b.impact] || b.nodeCount - a.nodeCount)
  const extras = (audit.axeCoreResults as AuditExtras | null)?.version === 2 ? (audit.axeCoreResults as AuditExtras) : undefined

  return {
    auditId: audit.id,
    status: audit.status as UrlAuditResult["status"],
    url: audit.url,
    title: audit.title || undefined,
    createdAt: audit.createdAt.toISOString(),
    processingStartedAt: audit.processingStartedAt?.toISOString(),
    processingCompletedAt: audit.processingCompletedAt?.toISOString(),
    aiSummary: audit.aiSummary || undefined,
    overallScore: audit.overallScore ?? 0,
    totalViolations: audit.totalViolations ?? 0,
    criticalCount: audit.criticalCount ?? 0,
    seriousCount: audit.seriousCount ?? 0,
    moderateCount: audit.moderateCount ?? 0,
    minorCount: audit.minorCount ?? 0,
    reviewCount: findings.filter((finding) => finding.outcome === "review").length,
    violationElements: findings.filter((finding) => finding.outcome === "violation").reduce((sum, finding) => sum + finding.nodeCount, 0),
    findings,
    extras,
  }
}

/** The parts of an audit that lib/url-audit/compare.ts needs. */
export const snapshotOf = (audit: UrlAuditResult): RunSnapshot => ({
  auditId: audit.auditId,
  url: audit.url,
  at: audit.processingCompletedAt ?? audit.createdAt,
  score: audit.overallScore ?? 0,
  findings: audit.findings ?? [],
  extras: audit.extras,
})

/**
 * True for audits someone ran in the auditor. Audits that monitoring ran are shown in its own
 * dashboard instead. An audit that monitoring only reused as its starting point was the user's own.
 * No condition at all while monitoring is off, when its tables may not exist yet.
 */
export const notByMonitoring = () =>
  MONITORING_ON ? notExists(
    db
      .select({ one: sql`1` })
      .from(pageMonitorEvents)
      .where(and(eq(pageMonitorEvents.auditId, urlAccessibilityAudits.id), sql`${pageMonitorEvents.detail}->>'reused' is null`)),
  ) : undefined

/**
 * The finished audits this user ran of one page, newest first. Addresses are matched in code,
 * because a trailing slash or a fragment does not make a different page.
 */
export async function auditsOfPage(userId: string, url: string): Promise<{ id: string; createdAt: Date }[]> {
  const rows = await db
    .select({ id: urlAccessibilityAudits.id, url: urlAccessibilityAudits.url, createdAt: urlAccessibilityAudits.createdAt })
    .from(urlAccessibilityAudits)
    .where(and(eq(urlAccessibilityAudits.userId, userId), eq(urlAccessibilityAudits.status, "completed"), notByMonitoring()))
    .orderBy(desc(urlAccessibilityAudits.createdAt))
    .limit(500)
  const key = pageKey(url)
  return rows.filter((row) => pageKey(row.url) === key).map(({ id, createdAt }) => ({ id, createdAt }))
}
