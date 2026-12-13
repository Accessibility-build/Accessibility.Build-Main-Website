import { NextRequest, NextResponse, after } from "next/server"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "@/lib/db"
import { trialUsage, type ProspectFinding } from "@/lib/db/schema"
import { createRateLimit } from "@/lib/rate-limit"
import { company } from "@/lib/company"
import { inboundLeadScore } from "@/lib/free-scan"
import { isEmailServiceEnabled } from "@/lib/email/resend"
import { sendInboundScanLeadNotification, sendScanReportLink } from "@/lib/email/service"
import { getPostHogClient } from "@/lib/posthog-server"
import { recordInboundEnquiry } from "@/lib/prospects/inbound"
import { AUDITOR_PATH, scanReportUrl } from "@/lib/tools/auditor-session"
import { findingsOfStoredScan, type StoredScan, type StoredScanInput } from "@/lib/tools/free-scan-store"
import type { AuditFinding } from "@/lib/url-audit/types"

// Releases the findings held back from an anonymous free scan, in exchange for
// a work email. The scan row id is an unguessable uuid handed only to the
// browser that ran the scan, so it doubles as the capability to read the rest.
//
// The lead lands in the existing `prospects` table under the "inbound" tier, so
// it appears in the admin list the outbound routine already works from.
//
// The scan is then marked unlocked (`unlockedAt` in its stored result), so
// /api/tools/url-audit-result returns all of it from then on, and the visitor is
// sent their own link back to the report: the auditor page with the scan id in
// the URL fragment, which is never sent to a server or crawled.

const unlockSchema = z.object({
  scanId: z.string().uuid("This scan can no longer be unlocked. Please run it again."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address.").max(254),
  // Honeypot: real visitors never fill this in.
  website: z.string().max(0).optional(),
})

const unlockRateLimit = createRateLimit({
  max: 10,
  windowMs: 60 * 60 * 1000,
  message: "Too many attempts. Please try again later.",
})

// The stored scan's shape, and the reading of scans saved by older versions, live in
// lib/tools/free-scan-store.ts so this route and /api/tools/url-audit-result agree.

export async function POST(request: NextRequest) {
  const limited = await unlockRateLimit(request)
  if (limited) return limited

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 })
  }

  const parsed = unlockSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 })
  }
  const { scanId, email } = parsed.data

  try {
    // Only a finished scan: a reservation whose scan is still running, or failed, holds no result.
    const [scan] = await db
      .select()
      .from(trialUsage)
      .where(and(eq(trialUsage.id, scanId), eq(trialUsage.tool, "url_accessibility_auditor"), eq(trialUsage.success, true)))
      .limit(1)

    if (!scan) {
      return NextResponse.json(
        { error: "This scan can no longer be unlocked. Please run it again." },
        { status: 404 }
      )
    }

    const input = (scan.inputData ?? {}) as StoredScanInput
    const output = (scan.outputData ?? {}) as StoredScan
    const findings: AuditFinding[] = findingsOfStoredScan(output)
    const violations = findings.filter((finding) => finding.outcome === "violation")
    const domain = input.domain || "unknown"
    const url = input.url || ""
    const criticalCount = output.criticalCount ?? 0
    const seriousCount = output.seriousCount ?? 0
    const totalViolations = output.totalViolations ?? violations.length
    const overallScore = output.overallScore ?? 0

    const prospectFindings: ProspectFinding[] = violations.slice(0, 5).map((violation, index) => ({
      n: index + 1,
      text: `[${violation.impact}] ${violation.title}${violation.nodeCount > 1 ? ` (${violation.nodeCount} elements)` : ""}`,
    }))

    const today = new Date().toISOString().slice(0, 10)
    const inboundNote = `Inbound ${today}: ${email} ran the free scan on ${url} and unlocked the full result (score ${overallScore}/100, ${totalViolations} findings).`

    // The domain may already be an outbound prospect. It keeps its research and drafted email, and
    // is flagged as having a new inbound enquiry until its status changes (lib/prospects/inbound.ts).
    // The scan id is stored with the enquiry, so the admin screen can link to this result.
    const { id: prospectId, existing } = await recordInboundEnquiry({
      key: domain,
      website: url || null,
      email,
      sendability: "Visitor asked for the full scan result and supplied this address themselves",
      addressSource: "Given by the visitor through the free scan on accessibility.build",
      findings: prospectFindings,
      evidence: `Automated scan (axe-core plus keyboard, reflow and DOM checks) of ${url}: score ${overallScore}/100, ${totalViolations} findings (${criticalCount} critical, ${seriousCount} serious). Automated results only; verify before quoting them back.`,
      note: inboundNote,
      score: inboundLeadScore({ criticalCount, seriousCount }),
      scannedAt: scan.createdAt,
      enquiry: {
        source: "scan_unlock",
        askedForContact: true,
        email,
        scanId: scan.id,
        pagePath: AUDITOR_PATH,
        summary: `Scanned ${url}: score ${overallScore}/100, ${totalViolations} findings (${criticalCount} critical, ${seriousCount} serious).`,
      },
    })

    // From here on the result endpoint returns the whole scan to whoever holds its id, which is
    // what lets the emailed link and a refreshed tab show every finding. Only the time is stored
    // on the scan; the address stays in the prospects list.
    if (!output.unlockedAt) {
      await db
        .update(trialUsage)
        .set({ outputData: { ...output, unlockedAt: new Date().toISOString() }, updatedAt: new Date() })
        .where(eq(trialUsage.id, scan.id))
    }

    await sendInboundScanLeadNotification({
      scanId,
      prospectId,
      existingProspect: existing,
      to: process.env.LEAD_NOTIFICATION_EMAIL || company.email,
      leadEmail: email,
      domain,
      url,
      overallScore,
      totalViolations,
      criticalCount,
      seriousCount,
      topFindings: prospectFindings.map((finding) => finding.text),
    })

    // The visitor's own copy: a link back to this report. Sent after the response so the unlock is
    // not held up by the mail provider, and with after() so the function is not frozen before it
    // goes. The sender dedupes on address and link, so a second unlock does not send a second copy.
    after(async () => {
      try {
        const sent = await sendScanReportLink({
          to: email,
          domain,
          reportUrl: scanReportUrl(company.website, scan.id),
          findingCount: findings.length,
        })
        if (!sent.success) console.error("url-audit-unlock: report link was not sent:", sent.error)
      } catch (error) {
        console.error("url-audit-unlock: report link failed:", error instanceof Error ? error.message : error)
      }
    })

    const posthog = getPostHogClient()
    if (posthog) {
      // The address itself stays out of analytics.
      posthog.capture({
        distinctId: `scan_${scanId}`,
        event: "scan_lead_captured",
        properties: {
          domain,
          overall_score: overallScore,
          total_violations: totalViolations,
          critical_count: criticalCount,
          serious_count: seriousCount,
          existing_prospect: Boolean(existing),
        },
      })
      await posthog.flush()
    }

    // `reportLinkSent` lets the page say that a link is on its way only when mail can be sent at all.
    return NextResponse.json({ findings, reportLinkSent: isEmailServiceEnabled() })
  } catch (error) {
    console.error("url-audit-unlock failed:", error)
    return NextResponse.json(
      { error: "Could not unlock the result. Please try again." },
      { status: 500 }
    )
  }
}
