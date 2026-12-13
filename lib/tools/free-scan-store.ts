// What an anonymous free scan keeps in its trial_usage row, and how that row turns back into a
// report. Shared by the server action (writes it), /api/tools/url-audit-unlock (marks it unlocked)
// and /api/tools/url-audit-result (reads it back after a refresh or from the emailed link), so all
// three agree on what is held back.
//
// Pure and client-safe: no database, no request.

import { FREE_SCAN_VISIBLE_FINDINGS } from "@/lib/free-scan"
import type { UrlAuditResult } from "@/lib/url-accessibility-auditor-types"
import type { AuditExtras, AuditFinding } from "@/lib/url-audit/types"
import type { ToolRefusal } from "@/lib/tools/tool-refusals"

/** What the auditor's server action and the result endpoint hand to the browser. */
export type AuditorResult = UrlAuditResult & {
  /** Anonymous free scans only: the stored scan's id. Whoever holds it can read the scan again. */
  scanId?: string
  /** Set when the run was refused before it started (see lib/tools/tool-refusals.ts). */
  refusal?: ToolRefusal
}

/** A stored scan can be read back for this long. */
export const FREE_SCAN_RESULT_TTL_MS = 30 * 24 * 60 * 60 * 1000

/** trial_usage.input_data for a free scan. */
export interface StoredScanInput {
  url?: string
  domain?: string
  /** The browser's own reference for the scan, so it can find the result if it left before the scan finished. */
  clientRef?: string
}

interface LegacyViolation {
  violationId?: string
  description?: string
  impact?: string
  fixSuggestion?: string
  helpUrl?: string
  selector?: string
  html?: string
}

/** trial_usage.output_data for a free scan. */
export interface StoredScan {
  version?: number
  title?: string
  overallScore?: number
  totalViolations?: number
  criticalCount?: number
  seriousCount?: number
  moderateCount?: number
  minorCount?: number
  reviewCount?: number
  violationElements?: number
  /** JSON string, as in UrlAuditResult. Scans since December 2026. */
  aiSummary?: string
  /** Coverage map, keyboard pass and manual checks. Scans since December 2026. */
  extras?: AuditExtras
  /** ISO time the scan finished. Scans since December 2026. */
  scannedAt?: string
  /** Scans since November 2026: violations and review items, most severe first. */
  findings?: AuditFinding[]
  /** Older scans: axe violations only. */
  violations?: LegacyViolation[]
  /** ISO time the visitor unlocked the full result with an email address. */
  unlockedAt?: string
}

/** A scan stored before the November 2026 auditor, in the shape the results view reads. */
function legacyFinding(violation: LegacyViolation, index: number): AuditFinding {
  return {
    id: `legacy-${index}`,
    ruleId: violation.violationId ?? "unknown",
    source: "axe-core",
    outcome: "violation",
    title: violation.fixSuggestion || violation.description || "Unnamed finding",
    description: violation.description ?? "",
    impact: (["critical", "serious", "moderate", "minor"].includes(violation.impact ?? "") ? violation.impact : "moderate") as AuditFinding["impact"],
    category: "structure",
    wcag: [],
    wcagLevel: "Best practice",
    helpUrl: violation.helpUrl ?? "",
    fix: violation.fixSuggestion ?? "",
    nodes: violation.selector || violation.html ? [{ selector: violation.selector ?? "", html: violation.html ?? "" }] : [],
    nodeCount: 1,
  }
}

/** Every finding of a stored scan, whichever version wrote it. */
export function findingsOfStoredScan(output: StoredScan | null | undefined): AuditFinding[] {
  const stored: StoredScan = output ?? {}
  if (Array.isArray(stored.findings)) return stored.findings
  if (Array.isArray(stored.violations)) return stored.violations.map(legacyFinding)
  return []
}

/** What the action stores when a free scan finishes. The screenshot is left out, as it is for saved audits. */
export function buildStoredScan(result: UrlAuditResult, findings: AuditFinding[]): StoredScan {
  return {
    version: 2,
    title: result.title,
    overallScore: result.overallScore,
    totalViolations: result.totalViolations,
    criticalCount: result.criticalCount,
    seriousCount: result.seriousCount,
    moderateCount: result.moderateCount,
    minorCount: result.minorCount,
    reviewCount: result.reviewCount,
    violationElements: result.violationElements,
    aiSummary: result.aiSummary,
    extras: result.extras,
    scannedAt: result.processingCompletedAt,
    findings,
  }
}

/**
 * Holds back everything past the most severe findings. `findings` must already be sorted most
 * severe first. With nothing to hold back, or once unlocked, the full list is returned and there
 * is no `preview`.
 */
export function applyFreeScanLock(
  findings: AuditFinding[],
  scanId: string,
  unlocked: boolean,
): { findings: AuditFinding[]; preview?: { scanId: string; lockedCount: number } } {
  const lockedCount = Math.max(0, findings.length - FREE_SCAN_VISIBLE_FINDINGS)
  if (unlocked || lockedCount === 0) return { findings }
  return { findings: findings.slice(0, FREE_SCAN_VISIBLE_FINDINGS), preview: { scanId, lockedCount } }
}

/** A stored free scan as the report the browser shows: the same preview the scan returned, or all of it once unlocked. */
export function auditFromStoredScan(row: {
  id: string
  createdAt: Date
  inputData: unknown
  outputData: unknown
}): AuditorResult {
  const input = (row.inputData ?? {}) as StoredScanInput
  const output = (row.outputData ?? {}) as StoredScan
  const all = findingsOfStoredScan(output)
  const violations = all.filter((finding) => finding.outcome === "violation")
  const count = (impact: AuditFinding["impact"]) => violations.filter((finding) => finding.impact === impact).length
  const created = row.createdAt.toISOString()
  const locked = applyFreeScanLock(all, row.id, Boolean(output.unlockedAt))

  return {
    auditId: row.id,
    scanId: row.id,
    status: "completed",
    url: input.url ?? "",
    title: output.title,
    createdAt: created,
    processingCompletedAt: output.scannedAt ?? created,
    totalViolations: output.totalViolations ?? violations.length,
    criticalCount: output.criticalCount ?? count("critical"),
    seriousCount: output.seriousCount ?? count("serious"),
    moderateCount: output.moderateCount ?? count("moderate"),
    minorCount: output.minorCount ?? count("minor"),
    reviewCount: output.reviewCount ?? all.length - violations.length,
    violationElements: output.violationElements ?? violations.reduce((sum, finding) => sum + finding.nodeCount, 0),
    overallScore: output.overallScore ?? 0,
    aiSummary: output.aiSummary,
    extras: output.extras?.version === 2 ? output.extras : undefined,
    findings: locked.findings,
    ...(locked.preview ? { preview: locked.preview } : {}),
  }
}

/** True while a stored scan may still be read back. */
export function storedScanIsFresh(createdAt: Date, now: Date = new Date()): boolean {
  return now.getTime() - createdAt.getTime() <= FREE_SCAN_RESULT_TTL_MS
}
