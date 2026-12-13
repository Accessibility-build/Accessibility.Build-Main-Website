"use server"

import { after } from "next/server"
import { currentUser } from "@clerk/nextjs/server"
import {
  db,
  prospects,
  users,
  urlAccessibilityAudits,
  auditViolations,
  toolUsage
} from "@/lib/db"
import { and, desc, eq } from "drizzle-orm"
import OpenAI from "openai"
import { completeTrialUse, releaseTrialUse, reserveTrialUse } from "@/lib/trial-usage"
import { isBlockedHostname, normalizeHostname } from "@/lib/url-safety"
import { PublicUrlError } from "@/lib/public-url"
import { UrlAuditResult, AuditHistory } from '@/lib/url-accessibility-auditor-types'
import { runAudit, type AuditRun } from "@/lib/url-audit/run"
import { countViolations, scFromTag, scoreFrom } from "@/lib/url-audit/report"
import type { AiSummary, AuditExtras, AuditFinding, FindingCategory, Impact } from "@/lib/url-audit/types"
import { randomUUID } from 'node:crypto'
import {
  isOpenRouterConfigured,
  isOpenRouterModel,
  openrouter,
} from "@/lib/openrouter"
import { hasServerUnlimitedAccess } from "@/lib/unlimited-access-server"
import { getPostHogClient } from "@/lib/posthog-server"
import { getToolCreditCost, logFailedToolRun, refundCredits, reserveCredits, settleCredits, type CreditReservation } from "@/lib/credits"
import { isSyntheticEmail } from "@/lib/email/send"
import { isoDay, saveInboundLead } from "@/app/api/contact/inbound-lead"
import { isScanId } from "@/lib/tools/auditor-session"
import { applyFreeScanLock, buildStoredScan, type AuditorResult } from "@/lib/tools/free-scan-store"
import {
  emailMatchesScannedDomain,
  isLeadWorthyScanDomain,
  signedInScanAlreadyNoted,
  signedInScanLeadNote,
  signedInScanLeadScore,
} from "@/lib/tools/scan-leads"
import { creditRefusal, trialRefusal, unavailableRefusal, type RefusedRun } from "@/lib/tools/tool-refusals"

const TOOL = "url_accessibility_auditor" as const
const DEFAULT_MODEL = "gpt-4o"
/** The page segment allows 120 s; the browser work must finish by this point to leave room for the summary and the save. */
const SCAN_BUDGET_MS = 88_000
const AI_TIMEOUT_MS = 18_000

/**
 * A short plain-language summary of the findings for people who will not read the table. It is
 * written from the findings only and told not to invent statistics, benchmarks or legal outcomes.
 */
async function generateAiSummary(input: {
  url: string
  title: string
  score: number
  findings: AuditFinding[]
  extras: AuditExtras
}): Promise<string | undefined> {
  if (!process.env.OPENAI_API_KEY && !isOpenRouterConfigured()) return undefined

  const violations = input.findings.filter((f) => f.outcome === "violation")
  const review = input.findings.filter((f) => f.outcome === "review")
  // Nothing confirmed means nothing to summarise; the report explains a clean result itself.
  if (violations.length === 0) return undefined
  const describe = (f: AuditFinding) => ({
    title: f.title,
    impact: f.outcome === "violation" ? f.impact : `${f.impact}, if a person confirms it`,
    wcag: f.wcag.join(", ") || "best practice",
    elements: f.nodeCount,
    checkedBy: f.source,
  })

  const systemPrompt = `You are a senior accessibility auditor writing the summary at the top of an automated audit report.
Write for a product owner or developer. Plain English, short sentences, no marketing language, no em dashes.
Use only the facts provided. Never invent statistics, industry averages, benchmarks, legal risk ratings or percentages.
Do not claim the page is compliant or non-compliant; automated testing cannot establish conformance.

There are two kinds of result:
- "violations" are confirmed failures. Only these may be called issues, failures or barriers.
- "needsReview" items are NOT failures. A check could not decide, or found something a person must judge. Never call them issues, problems or failures, never call the page's state serious because of them, and never tell the reader to "fix" them. Call them things to check.

Return ONLY a JSON object with this schema:
{
  "headline": "one sentence, at most 18 words, on the overall state",
  "summary": "2 to 4 sentences: what works, what blocks people, and who is affected",
  "fixFirst": [{ "title": "imperative, at most 8 words", "why": "one sentence naming who is affected and how" }],
  "quickWins": ["short imperative actions that take under an hour"]
}

fixFirst has 2 to 4 items drawn from the violations, most severe first. quickWins has 2 to 4 small actions that are NOT already in fixFirst; return an empty array rather than repeat fixFirst.`

  const userPrompt = JSON.stringify({
    url: input.url,
    title: input.title,
    score: input.score,
    violations: violations.slice(0, 12).map(describe),
    needsReview: review.slice(0, 8).map(describe),
    keyboard: input.extras.keyboard.ran
      ? { tabStops: input.extras.keyboard.stops, noVisibleFocus: input.extras.keyboard.noIndicator, trapped: input.extras.keyboard.trap }
      : "not run",
    reflowAt320px: input.extras.layout.reflowScrollWidth,
    overlayWidget: input.extras.facts.overlay,
    accessibilityStatementLink: Boolean(input.extras.facts.statementLink),
  })

  try {
    const useOpenRouter = isOpenRouterModel(DEFAULT_MODEL) && isOpenRouterConfigured()
    const client = useOpenRouter ? openrouter : new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    const response = await client.chat.completions.create(
      {
        model: DEFAULT_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: 700,
        response_format: { type: "json_object" },
      },
      { signal: AbortSignal.timeout(AI_TIMEOUT_MS) },
    )
    const parsed = JSON.parse(response.choices[0]?.message?.content || "{}") as Partial<AiSummary>
    if (!parsed.headline || !parsed.summary) return undefined
    const headline = String(parsed.headline).replace(/\s*—\s*/g, ", ")
    const summaryText = String(parsed.summary).replace(/\s*—\s*/g, ", ")
    const summary: AiSummary = {
      headline,
      summary: summaryText,
      fixFirst: Array.isArray(parsed.fixFirst) ? parsed.fixFirst.slice(0, 4).filter((item) => item?.title && item?.why) : [],
      quickWins: Array.isArray(parsed.quickWins) ? parsed.quickWins.slice(0, 4).map(String) : [],
    }
    return JSON.stringify(summary)
  } catch (error) {
    console.error("URL audit AI summary failed:", error)
    return undefined
  }
}

/** Chromium's navigation errors are accurate and unreadable; say what happened instead. */
function friendlyScanError(error: unknown): string {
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

/**
 * A signed-in audit of a company's site is a lead even though nobody asked to be contacted: one
 * row per domain in the prospects list (tier "inbound"), with a dated note. Mail providers, free
 * hosting subdomains, sites people use to try a scanner and this site itself are skipped
 * (lib/tools/scan-leads.ts). No notification is sent, and nothing here may fail the audit.
 *
 * A new row is written with the contact form's helper. A domain that is already a prospect only
 * gains the note: its contact address is left alone, because this person never offered theirs.
 */
async function recordSignedInScanLead(scan: {
  email: string | null
  url: URL
  overallScore: number
  failingRules: number
  criticalCount: number
  seriousCount: number
}): Promise<void> {
  try {
    const email = scan.email?.trim().toLowerCase()
    const domain = normalizeHostname(scan.url.hostname)
    if (!email || isSyntheticEmail(email) || !isLeadWorthyScanDomain(domain)) return

    const day = isoDay()
    const [existing] = await db
      .select({ id: prospects.id, notes: prospects.notes })
      .from(prospects)
      .where(eq(prospects.company, domain))
      .limit(1)
    // One note per person, per domain, per day: re-running an audit adds nothing.
    if (signedInScanAlreadyNoted(existing?.notes, day, email)) return

    const sameDomain = emailMatchesScannedDomain(email, domain)
    const note = signedInScanLeadNote({
      day,
      email,
      url: scan.url.toString(),
      overallScore: scan.overallScore,
      failingRules: scan.failingRules,
      sameDomain,
    })

    if (existing) {
      await db
        .update(prospects)
        .set({ notes: existing.notes ? `${existing.notes}\n${note}` : note, updatedAt: new Date() })
        .where(eq(prospects.id, existing.id))
      return
    }

    await saveInboundLead({
      key: domain,
      website: scan.url.origin,
      email,
      sendability: "Account holder audited this site while signed in. They have not asked to be contacted: a signal, not consent.",
      addressSource: "Account email of a signed-in user who audited this site on accessibility.build",
      evidence: `Signed-in audit (axe-core plus keyboard, reflow and DOM checks) of ${scan.url.toString()}: score ${scan.overallScore}/100, ${scan.failingRules} failing rules (${scan.criticalCount} critical, ${scan.seriousCount} serious). Automated results only; verify before quoting them back.`,
      note,
      score: signedInScanLeadScore({ criticalCount: scan.criticalCount, seriousCount: scan.seriousCount, sameDomain }),
    })
  } catch (error) {
    console.error("Signed-in scan lead could not be recorded:", error)
  }
}

/**
 * Audits one public URL: axe-core plus the accessibility.build checks (keyboard pass, reflow, text
 * spacing, reduced motion and DOM checks), a short AI summary, and, for signed-in users, a saved
 * record.
 *
 * Payment is taken BEFORE the scan: a hold on a signed-in user's credits (reserveCredits), or the
 * anonymous visitor's one free scan in any 24 hours (reserveTrialUse, which fails closed when
 * usage cannot be read). The hold is settled when the audit is delivered and given back when it is
 * not, so parallel requests cannot spend the same credits or free scan, and a failed scan costs
 * nothing.
 *
 * Refusals (invalid or non-public URL, missing account, too few credits, free-scan limit reached)
 * come back as a result with `status: 'failed'`, the reason in `errorMessage` and, where the page
 * can offer a next step, a structured `refusal`. Nothing is thrown for them, because Next.js hides
 * the message of errors thrown from server actions in production.
 *
 * `options.clientRef` is a random id the browser made for an anonymous scan. It is stored with the
 * scan so the browser can find the result if the page was left before the scan finished
 * (/api/tools/url-audit-result).
 */
export async function runUrlAccessibilityAudit(
  url: string,
  unlimitedAccess: boolean = false,
  options: { clientRef?: string } = {}
): Promise<AuditorResult> {
  const auditId = randomUUID()
  const startTime = new Date()
  const clientRef = isScanId(options?.clientRef) ? options.clientRef.toLowerCase() : undefined

  const refuse = (run: string | RefusedRun): AuditorResult => ({
    auditId,
    status: 'failed',
    url,
    createdAt: startTime.toISOString(),
    errorMessage: typeof run === "string" ? run : run.message,
    ...(typeof run === "string" ? {} : { refusal: run.refusal }),
  })

  let parsedUrl: URL
  try {
    parsedUrl = new URL(url)
  } catch {
    return refuse("Invalid URL. Please enter a full URL (e.g. https://google.com)")
  }
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    return refuse("Only http and https URLs can be scanned.")
  }
  if (isBlockedHostname(parsedUrl.hostname)) {
    return refuse("Private or local network URLs cannot be scanned. Enter a public website URL.")
  }

  // Who is asking, and what is taken for the run before it starts. If any of this cannot be read
  // the run does not start: an audit launches Chrome and calls a model, so it never fails open.
  let currentUserObj: Awaited<ReturnType<typeof currentUser>> = null
  let effectiveUnlimitedAccess = false
  let dbUser: typeof users.$inferSelect | null = null
  let credits: CreditReservation | null = null
  let trialReservationId: string | null = null
  try {
    currentUserObj = await currentUser()
    effectiveUnlimitedAccess = unlimitedAccess && (await hasServerUnlimitedAccess())

    if (effectiveUnlimitedAccess) {
      if (currentUserObj) {
        const usersList = await db.select().from(users).where(eq(users.id, currentUserObj.id)).limit(1)
        dbUser = usersList[0] ?? null
      }
    } else if (currentUserObj) {
      // The price comes from the one price list in lib/credits.ts.
      const reserved = await reserveCredits({ userId: currentUserObj.id, tool: TOOL, amount: getToolCreditCost(TOOL), metadata: { url } })
      if (!reserved.ok) return refuse(creditRefusal(reserved, "An audit"))
      credits = reserved.reservation
    } else {
      const trial = await reserveTrialUse(TOOL)
      if (!trial.allowed) return refuse(trialRefusal(trial))
      if (!trial.reservationId) return refuse(unavailableRefusal())
      trialReservationId = trial.reservationId
    }
  } catch (error) {
    console.error("URL audit could not reserve credits or a free scan:", error)
    return refuse(unavailableRefusal())
  }

  const elapsed = () => Date.now() - startTime.getTime()

  // The scan. Anything that goes wrong here gives back what was taken.
  let run: AuditRun
  let result: AuditorResult
  let counts: ReturnType<typeof countViolations>
  let overallScore: number
  let aiSummary: string | undefined
  let scanStart: Date
  let scanEnd: Date
  try {
    scanStart = new Date()
    run = await runAudit(parsedUrl, { deadline: Date.now() + SCAN_BUDGET_MS })
    counts = countViolations(run.findings)
    overallScore = scoreFrom(counts)
    const reviewCount = run.findings.filter((finding) => finding.outcome === "review").length
    const violationElements = run.findings.filter((finding) => finding.outcome === "violation").reduce((sum, finding) => sum + finding.nodeCount, 0)

    aiSummary = await generateAiSummary({ url, title: run.title, score: overallScore, findings: run.findings, extras: run.extras })
    scanEnd = new Date()

    result = {
      auditId,
      status: 'completed',
      url,
      title: run.title,
      createdAt: startTime.toISOString(),
      processingStartedAt: scanStart.toISOString(),
      processingCompletedAt: scanEnd.toISOString(),
      ...counts,
      reviewCount,
      violationElements,
      overallScore,
      aiSummary,
      findings: run.findings,
      extras: run.extras,
      screenshot: run.screenshot ?? undefined,
    }
  } catch (error) {
    console.error("Audit Failed:", error)
    const message = friendlyScanError(error)
    if (credits) {
      // The hold goes back, and refundCredits records the failed run for Admin → Tools.
      const refund = await refundCredits(credits, "the audit did not finish", {
        error: error instanceof Error ? error : message,
        inputData: { url },
        processingTime: elapsed(),
      })
      return refuse(`${message} ${refund.refunded ? `Your ${credits.amount} credits were returned.` : "Your credits will be returned automatically."}`)
    }
    if (dbUser) {
      // Unlimited access: nothing was held, but the failed run still counts in Admin → Tools.
      await logFailedToolRun({
        userId: dbUser.id,
        tool: TOOL,
        error: error instanceof Error ? error : message,
        inputData: { url },
        processingTime: elapsed(),
      })
    }
    // An anonymous failure is never written as a used free scan: the reservation is removed.
    await releaseTrialUse(trialReservationId)
    return refuse(trialReservationId ? `${message} This did not use your free scan.` : message)
  }

  const accountId = credits?.userId ?? dbUser?.id ?? null

  if (currentUserObj && accountId) {
    // Signed in: save the audit, then settle the hold. A result that could not be saved is not
    // charged for.
    let savedAuditId = ''
    try {
      await db.transaction(async (tx) => {
        const [savedAudit] = await tx.insert(urlAccessibilityAudits).values({
          userId: accountId,
          url,
          title: run.title,
          status: 'completed',
          creditsUsed: credits?.amount ?? 0,
          ...counts,
          overallScore,
          aiSummary,
          toolsUsed: ['axe-core', 'accessibility.build'],
          axeCoreResults: run.extras,
          processingStartedAt: scanStart,
          processingCompletedAt: scanEnd,
        }).returning({ id: urlAccessibilityAudits.id })

        savedAuditId = savedAudit.id

        // One row per run feeds Admin → Tools (usage, success rate, time, credits). A paid run's
        // row is written by settleCredits below; an unlimited-access run has no hold to settle,
        // so its row is written here.
        if (!credits) {
          await tx.insert(toolUsage).values({
            userId: accountId,
            tool: TOOL,
            creditsUsed: 0,
            inputData: { url },
            outputData: { auditId: savedAudit.id, overallScore, totalViolations: counts.totalViolations },
            success: true,
            processingTime: scanEnd.getTime() - startTime.getTime(),
          })
        }

        if (run.findings.length > 0) {
          await tx.insert(auditViolations).values(run.findings.map((finding) => findingRow(savedAudit.id, finding)))
        }
      })
    } catch (error) {
      console.error("Audit could not be saved:", error)
      if (credits) {
        const refund = await refundCredits(credits, "the audit could not be saved", { error, inputData: { url }, processingTime: elapsed() })
        return refuse(
          `The audit ran but could not be saved, so it was not charged. ${refund.refunded ? `Your ${credits.amount} credits were returned.` : "Your credits will be returned automatically."} Please run it again.`,
        )
      }
      return refuse("The audit ran but could not be saved. Please run it again.")
    }

    result.auditId = savedAuditId

    if (credits) {
      try {
        await settleCredits(credits, {
          success: true,
          processingTime: scanEnd.getTime() - startTime.getTime(),
          inputData: { url },
          outputData: { auditId: savedAuditId, overallScore, totalViolations: counts.totalViolations },
        })
      } catch (error) {
        // The credits were taken when they were held, so the audit is paid for; only the usage
        // record is missing.
        console.error("URL audit could not settle its credit hold:", error)
      }
    }

    // After the response, so the lead never delays or fails the audit.
    const email = currentUserObj.primaryEmailAddress?.emailAddress ?? currentUserObj.emailAddresses[0]?.emailAddress ?? null
    const lead = {
      email,
      url: parsedUrl,
      overallScore,
      failingRules: counts.totalViolations,
      criticalCount: counts.criticalCount,
      seriousCount: counts.seriousCount,
    }
    after(() => recordSignedInScanLead(lead))
  } else if (trialReservationId) {
    // Anonymous free scan. Keep the complete result on the server and hand back only the most
    // severe findings; /api/tools/url-audit-unlock returns the rest once the visitor asks for
    // them, and /api/tools/url-audit-result reads the scan back after a refresh.
    const stored = await completeTrialUse(trialReservationId, {
      inputData: { url, domain: normalizeHostname(parsedUrl.hostname), ...(clientRef ? { clientRef } : {}) },
      outputData: buildStoredScan(result, run.findings),
    })

    // If the scan could not be stored there is nothing to unlock later, so everything is returned now.
    if (stored) {
      const locked = applyFreeScanLock(run.findings, trialReservationId, false)
      result.scanId = trialReservationId
      result.findings = locked.findings
      if (locked.preview) result.preview = locked.preview
    }
  }

  try {
    const posthog = getPostHogClient()
    if (posthog) {
      posthog.capture({
        distinctId: currentUserObj?.id ?? 'anonymous_auditor',
        event: 'url_audit_completed',
        properties: {
          overall_score: overallScore,
          total_violations: counts.totalViolations,
          critical_count: counts.criticalCount,
          serious_count: counts.seriousCount,
          review_count: result.reviewCount,
          keyboard_ran: run.extras.keyboard.ran,
          duration_ms: run.extras.engine.durationMs,
          is_authenticated: Boolean(currentUserObj),
          used_trial: Boolean(trialReservationId),
          credits_used: credits?.amount ?? 0,
        },
      })
      await posthog.flush()
    }
  } catch (error) {
    // Analytics must never turn a delivered audit into a failure.
    console.error("url_audit_completed capture failed:", error)
  }

  return result
}

/** The current user's 20 most recent audits. */
export async function getAuditHistory(): Promise<AuditHistory> {
  const user = await currentUser()
  if (!user) return { audits: [] }

  const records = await db.select({
    id: urlAccessibilityAudits.id,
    url: urlAccessibilityAudits.url,
    status: urlAccessibilityAudits.status,
    title: urlAccessibilityAudits.title,
    createdAt: urlAccessibilityAudits.createdAt,
    processingCompletedAt: urlAccessibilityAudits.processingCompletedAt,
    overallScore: urlAccessibilityAudits.overallScore,
    totalViolations: urlAccessibilityAudits.totalViolations,
    criticalCount: urlAccessibilityAudits.criticalCount,
    seriousCount: urlAccessibilityAudits.seriousCount,
    moderateCount: urlAccessibilityAudits.moderateCount,
    minorCount: urlAccessibilityAudits.minorCount,
  }).from(urlAccessibilityAudits)
    .where(eq(urlAccessibilityAudits.userId, user.id))
    .orderBy(desc(urlAccessibilityAudits.createdAt))
    .limit(20)

  return {
    audits: records.map(r => ({
      id: r.id,
      url: r.url,
      status: r.status,
      title: r.title || r.url,
      createdAt: r.createdAt.toISOString(),
      processingCompletedAt: r.processingCompletedAt ? r.processingCompletedAt.toISOString() : undefined,
      overallScore: r.overallScore ?? undefined,
      totalViolations: r.totalViolations ?? 0,
      criticalCount: r.criticalCount ?? 0,
      seriousCount: r.seriousCount ?? 0,
      moderateCount: r.moderateCount ?? 0,
      minorCount: r.minorCount ?? 0,
    }))
  }
}

/**
 * Deletes one of the current user's saved audits, for good. The page asks for confirmation first
 * (components/tools/url-auditor/audit-history.tsx). Refusals are returned, not thrown, so the
 * reason reaches the page in production.
 */
export async function deleteAudit(auditId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await currentUser()
    if (!user) return { success: false, error: "Sign in to delete audits." }
    if (!isScanId(auditId)) return { success: false, error: "That audit could not be found." }

    const removed = await db
      .delete(urlAccessibilityAudits)
      .where(and(eq(urlAccessibilityAudits.id, auditId), eq(urlAccessibilityAudits.userId, user.id)))
      .returning({ id: urlAccessibilityAudits.id })
    return removed.length > 0 ? { success: true } : { success: false, error: "That audit could not be found. It may already have been deleted." }
  } catch (error) {
    console.error("Audit could not be deleted:", error)
    return { success: false, error: "The audit could not be deleted. Please try again." }
  }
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

/** One of the current user's saved audits with its findings, or null. */
export async function getAudit(auditId: string): Promise<UrlAuditResult | null> {
  const user = await currentUser()
  if (!user) return null

  const [audit] = await db.select().from(urlAccessibilityAudits).where(
    and(
      eq(urlAccessibilityAudits.id, auditId),
      eq(urlAccessibilityAudits.userId, user.id)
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
