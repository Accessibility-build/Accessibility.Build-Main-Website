import { NextRequest, NextResponse } from "next/server"
import { assertRobotsAllow } from "@/lib/bot/fetch"
import { fetchPublicHtml, parsePublicUrl } from "@/lib/public-url"
import { fetchToolRateLimit } from "@/lib/rate-limit"
import { toolErrorResponse } from "@/lib/render/route"
import { readableLimitResponse } from "@/lib/tools/rate-limit-response"

export const runtime = "nodejs"
export const maxDuration = 15

// POST { url }. Returns the page's HTML (up to 2 MB) for the heading analyzer to read in the
// browser. The request goes out as the signed AccessibilityBuildBot, so it is rate limited, and
// the fetch is the shared one in lib/public-url.ts: the host is resolved and refused if any of
// its addresses is private (including IPv4 written inside IPv6, which this route's own check
// used to miss), every redirect hop is checked again, and robots.txt is honoured.

const MAX_HTML_BYTES = 2_000_000
const MAX_REDIRECTS = 3

/** 30 fetches an hour per address. */
const rateLimit = fetchToolRateLimit()

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request)
  if (limited) return readableLimitResponse(limited)

  try {
    const body = (await request.json().catch(() => ({}))) as { url?: unknown }
    const url = await parsePublicUrl(body?.url)
    await assertRobotsAllow(url)
    const result = await fetchPublicHtml(url, { maxBytes: MAX_HTML_BYTES, timeoutMs: 10_000, maxRedirects: MAX_REDIRECTS })
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    // Only sentences written for visitors (PublicUrlError) are passed on.
    return toolErrorResponse(error, "The page could not be fetched. Try again, or paste the HTML instead.")
  }
}
