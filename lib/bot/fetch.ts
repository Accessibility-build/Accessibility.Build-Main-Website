import "server-only"
import { PublicUrlError, assertPublicUrl } from "@/lib/public-url"
import { BOT_INFO_URL, BOT_NAME, BOT_USER_AGENT } from "./identity"
import { isAllowedByPolicy, parseRobotsTxt, policyFor, type RobotsPolicy } from "./robots-txt"
import { webBotAuthHeaders } from "./web-bot-auth"

/**
 * Outbound HTTP for our tools, as AccessibilityBuildBot: our user agent and a fresh Web Bot Auth
 * signature on every request, redirects followed by hand so each hop is re-signed for its own host
 * and re-checked against private addresses, and robots.txt honoured (see /bot for the policy).
 */

/** User agent plus signature for one request to `url`. Extra headers win, except the identity ones. */
export function botHeaders(url: URL | string, extra: Record<string, string> = {}): Record<string, string> {
  return { ...extra, "User-Agent": BOT_USER_AGENT, ...webBotAuthHeaders(url) }
}

export interface BotFetchInit extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>
  /** Most redirects followed when redirect is not "manual". Default 5. */
  maxRedirects?: number
  /** Asks robots.txt before following each redirect too. The first address is the caller's to check. */
  robots?: RobotsScope
}

/**
 * fetch() as our bot. With redirect "follow" (the default) the returned Response is the final hop,
 * and its .url is the final address. Throws PublicUrlError if any hop resolves to a private address.
 */
export async function botFetch(input: URL | string, init: BotFetchInit = {}): Promise<Response> {
  const { headers = {}, maxRedirects = 5, redirect = "follow", robots, ...rest } = init
  let url = typeof input === "string" ? new URL(input) : input
  for (let hop = 0; ; hop += 1) {
    await assertPublicUrl(url)
    const response = await fetch(url, { ...rest, redirect: "manual", headers: botHeaders(url, headers) })
    const location = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null
    if (redirect === "manual" || !location) return response
    if (redirect === "error") throw new TypeError(`Redirected from ${url} while redirect is "error".`)
    if (hop >= maxRedirects) throw new PublicUrlError("The website redirected too many times.", 502)
    await response.body?.cancel().catch(() => {})
    url = new URL(location, url)
    if (robots) await assertRobotsAllow(url, robots)
  }
}

const ROBOTS_TTL_MS = 10 * 60 * 1000
const ROBOTS_MAX_BYTES = 512 * 1024
const robotsCache = new Map<string, { at: number; groups: Promise<ReturnType<typeof parseRobotsTxt>> }>()

/**
 * The parsed robots.txt of an origin, cached for ten minutes per server instance. A missing file
 * (4xx) means no rules. An unreachable one (5xx, timeout) also means no rules for us: we load only
 * what a person asked for, and refusing because their server hiccuped would fail them for nothing.
 */
async function robotsGroups(origin: string, fresh = false) {
  const hit = robotsCache.get(origin)
  if (!fresh && hit && Date.now() - hit.at < ROBOTS_TTL_MS) return hit.groups
  const groups = (async () => {
    try {
      const response = await botFetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(4_000), headers: { Accept: "text/plain,*/*;q=0.5" } })
      if (!response.ok) {
        await response.body?.cancel().catch(() => {})
        return []
      }
      const text = (await response.text()).slice(0, ROBOTS_MAX_BYTES)
      return parseRobotsTxt(text)
    } catch {
      return []
    }
  })()
  robotsCache.set(origin, { at: Date.now(), groups })
  if (robotsCache.size > 500) robotsCache.delete(robotsCache.keys().next().value as string)
  return groups
}

/**
 * "requested": a page a person typed into one of our tools. Only robots.txt groups that name
 * AccessibilityBuildBot apply. "discovered": a page we found ourselves while crawling (the scope
 * checker). "scheduled": a repeat visit for page monitoring, which nobody is waiting for and which
 * the site's owner may not know about. For both, our group applies, or "*" when there is none.
 */
export type RobotsScope = "requested" | "discovered" | "scheduled"

/** `fresh` reads the file again instead of using the copy from the last ten minutes. */
export async function robotsPolicy(url: URL, scope: RobotsScope = "requested", { fresh = false } = {}): Promise<RobotsPolicy> {
  return policyFor(await robotsGroups(url.origin, fresh), BOT_NAME, { wildcard: scope !== "requested" })
}

export async function robotsAllows(url: URL, scope: RobotsScope = "requested", options?: { fresh?: boolean }): Promise<boolean> {
  return isAllowedByPolicy(await robotsPolicy(url, scope, options), url)
}

/** Throws a PublicUrlError the visitor can read when the site's robots.txt shuts us out of `url`. */
export async function assertRobotsAllow(url: URL, scope: RobotsScope = "requested"): Promise<void> {
  if (await robotsAllows(url, scope)) return
  throw new PublicUrlError(
    `${url.hostname} asks our checker (${BOT_NAME}) not to load this page in its robots.txt, so we haven't. If it is your site, see ${BOT_INFO_URL} for how to allow it.`,
    403,
    "robots",
  )
}
