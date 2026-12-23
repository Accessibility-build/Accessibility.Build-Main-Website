import "server-only"
import { BOT_WALL_TITLE, type BlockKind } from "@/lib/bot/allow"
import { botFetch, robotsAllows } from "@/lib/bot/fetch"
import { PublicUrlError } from "@/lib/public-url"
import { fingerprintHtml, looksEmpty, siteOf, type Fingerprint } from "./fingerprint"

const FETCH_TIMEOUT_MS = 15_000
const MAX_HTML_BYTES = 3_000_000
/** How sites and their firewalls turn a visitor away: forbidden, not acceptable (ModSecurity's default), too many requests. */
const REFUSALS = new Set([403, 406, 429])

/** Reads at most MAX_HTML_BYTES, so a huge or endless response cannot fill the function's memory. */
async function readHtml(response: Response): Promise<string> {
  const reader = response.body?.getReader()
  if (!reader) return ""
  const chunks: Uint8Array[] = []
  let size = 0
  while (size < MAX_HTML_BYTES) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    size += value.byteLength
  }
  await reader.cancel().catch(() => {})
  return Buffer.concat(chunks).toString("utf8")
}

/** `block` is set when the site is keeping our bot out, rather than being down or broken. */
export type LightCheck = { ok: true; fingerprint: Fingerprint } | { ok: false; problem: string; block?: BlockKind }

const STAY_AWAY: LightCheck = { ok: false, problem: "The site's robots.txt asks our bot to stay away from this page.", block: "robots" }

/**
 * The daily check: robots.txt, then one plain, signed request for the page itself. Nobody has to
 * prove that they own a page to have it watched, so robots.txt is obeyed in full here, "*" group
 * included, and read again every time: a new rule counts from the next visit.
 */
export async function lightCheck(url: string, before: Fingerprint | null): Promise<LightCheck> {
  try {
    const target = new URL(url)
    if (!(await robotsAllows(target, "scheduled", { fresh: true }))) return STAY_AWAY
    const response = await botFetch(target, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5" }, cache: "no-store", robots: "scheduled" })
    const challenged = response.headers.get("cf-mitigated") === "challenge"
    if (!response.ok || challenged) {
      await response.body?.cancel().catch(() => {})
      if (challenged) return { ok: false, problem: "The site showed our bot a security challenge instead of the page.", block: "firewall" }
      if (REFUSALS.has(response.status)) return { ok: false, problem: `The site refused our bot (HTTP ${response.status}).`, block: "firewall" }
      if (response.status === 401) return { ok: false, problem: "The page asks visitors to sign in (HTTP 401)." }
      return { ok: false, problem: `The page answered with an error (HTTP ${response.status}).` }
    }
    if (siteOf(response.url || url) !== siteOf(url)) return { ok: false, problem: `The page now sends visitors to another site (${siteOf(response.url)}).` }
    if (!/html/i.test(response.headers.get("content-type") ?? "text/html")) return { ok: false, problem: "The address does not return a web page." }
    const html = await readHtml(response)
    if (BOT_WALL_TITLE.test(/<title\b[^>]*>([^<]*)/i.exec(html)?.[1] ?? "")) return { ok: false, problem: "The site showed our bot a security check instead of the page.", block: "firewall" }
    const fingerprint = fingerprintHtml(html, url)
    if (looksEmpty(before, fingerprint)) return { ok: false, problem: "The page came back nearly empty. It may have been blocked or broken." }
    return { ok: true, fingerprint }
  } catch (error) {
    if (error instanceof PublicUrlError && error.block === "robots") return STAY_AWAY
    if (error instanceof PublicUrlError) return { ok: false, problem: error.message, block: error.block }
    return { ok: false, problem: "The page did not answer in time." }
  }
}
