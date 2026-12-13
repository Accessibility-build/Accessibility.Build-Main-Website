import { NextRequest, NextResponse } from "next/server"
import { and, desc, eq, gte, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { trialUsage } from "@/lib/db/schema"
import { createRateLimit } from "@/lib/rate-limit"
import { isScanId } from "@/lib/tools/auditor-session"
import { FREE_SCAN_RESULT_TTL_MS, auditFromStoredScan, storedScanIsFresh } from "@/lib/tools/free-scan-store"
import { readableLimitResponse } from "@/lib/tools/rate-limit-response"

export const runtime = "nodejs"

// GET /api/tools/url-audit-result?scan=<id>
//
// Reads an anonymous free scan back, so a refresh, a closed tab or the emailed link does not lose
// the visitor's one scan of the day. It returns exactly what the scan returned: the score, the
// checks and the three most severe findings with a count of the rest, or every finding once the
// scan has been unlocked through /api/tools/url-audit-unlock.
//
// The scan id is the trial_usage row's uuid. It is unguessable and was handed only to the browser
// that ran the scan (and, after an unlock, to the address that visitor typed), so holding it is
// the permission to read the scan, exactly as it is for the unlock route.
//
// GET ...?ref=<id> finds a scan by the random reference the browser sent when it started it. That
// is for a page that was left while the scan was still running: the browser never received the
// scan id, but it knows its own reference. It answers 404 with `pending: true` until the scan has
// finished, and only looks at the last day.
//
// The id travels in a query string of this API route, not of a page: the auditor page itself is
// only ever /tools/url-accessibility-auditor, so no crawlable page variants are created, and the
// response is marked noindex and never cached.

const TOOL = "url_accessibility_auditor" as const
/** A browser reference is only good for finding a scan started in the last day. */
const REF_LOOKUP_WINDOW_MS = 24 * 60 * 60 * 1000

/**
 * Per address. Generous enough for a tab that polls every five seconds while its scan finishes,
 * tight enough that ids cannot be guessed at. Refuses if the count itself fails.
 */
const rateLimit = createRateLimit({
  max: 120,
  windowMs: 60 * 60 * 1000,
  message: "Too many requests for scan results. Please wait a while and try again.",
  onError: "block",
})

const HEADERS = { "Cache-Control": "no-store, max-age=0", "X-Robots-Tag": "noindex, nofollow" }

const answer = (body: Record<string, unknown>, status: number) => NextResponse.json(body, { status, headers: HEADERS })

export async function GET(request: NextRequest) {
  const limited = await rateLimit(request)
  if (limited) return readableLimitResponse(limited)

  const params = request.nextUrl.searchParams
  const scanId = params.get("scan")
  const ref = params.get("ref")

  if (scanId ? !isScanId(scanId) : !isScanId(ref)) {
    return answer({ error: "This scan could not be found. Please run it again." }, 400)
  }

  try {
    const finished = and(eq(trialUsage.tool, TOOL), eq(trialUsage.success, true))
    const [row] = scanId
      ? await db
          .select()
          .from(trialUsage)
          .where(and(eq(trialUsage.id, scanId.toLowerCase()), finished))
          .limit(1)
      : await db
          .select()
          .from(trialUsage)
          .where(
            and(
              finished,
              gte(trialUsage.createdAt, new Date(Date.now() - REF_LOOKUP_WINDOW_MS)),
              sql`${trialUsage.inputData} ->> 'clientRef' = ${(ref as string).toLowerCase()}`,
            ),
          )
          .orderBy(desc(trialUsage.createdAt))
          .limit(1)

    if (!row) {
      // By reference: the scan may simply not have finished yet. By id: it does not exist.
      return scanId
        ? answer({ error: "This scan could not be found. Please run it again." }, 404)
        : answer({ pending: true, error: "This scan has not finished yet." }, 404)
    }

    if (!storedScanIsFresh(row.createdAt)) {
      const days = Math.round(FREE_SCAN_RESULT_TTL_MS / (24 * 60 * 60 * 1000))
      return answer({ error: `Scan results are kept for ${days} days and this one has expired. Please run it again.` }, 410)
    }

    const audit = auditFromStoredScan(row)
    if (!audit.url) return answer({ error: "This scan could not be read. Please run it again." }, 404)

    return answer({ audit, unlocked: !audit.preview }, 200)
  } catch (error) {
    console.error("url-audit-result failed:", error)
    return answer({ error: "The scan could not be loaded. Please try again." }, 500)
  }
}
