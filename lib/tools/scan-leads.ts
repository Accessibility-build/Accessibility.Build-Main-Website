// Which signed-in URL audits are worth a row in the prospects list, and what that row says.
//
// A signed-in user who audits a company's site is a signal even though they never asked to be
// contacted. A scan of a mail provider, a free hosting subdomain, a site people use to try a
// scanner out, or this site itself is not. Pure: the action does the database write.

/** Hosts of this site. A scan of our own pages is never a lead. */
export const OWN_HOSTS = ["accessibility.build"]

const FREE_MAIL_HOSTS = [
  "gmail.com", "googlemail.com", "yahoo.com", "ymail.com", "hotmail.com", "outlook.com", "live.com", "msn.com",
  "icloud.com", "me.com", "mac.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "gmx.de", "mail.com",
  "yandex.com", "zoho.com", "rediffmail.com", "fastmail.com", "tutanota.com", "hey.com",
]

/** Free hosting, site builders' own subdomains, tunnels and preview deployments: one person's page, not a company's domain. */
const PERSONAL_HOST_SUFFIXES = [
  "github.io", "gitlab.io", "wordpress.com", "blogspot.com", "tumblr.com", "medium.com", "substack.com",
  "wixsite.com", "weebly.com", "webflow.io", "framer.website", "framer.app", "carrd.co", "notion.site",
  "neocities.org", "godaddysites.com", "square.site", "sites.google.com", "netlify.app", "vercel.app",
  "pages.dev", "workers.dev", "web.app", "firebaseapp.com", "herokuapp.com", "onrender.com", "fly.dev",
  "glitch.me", "replit.app", "repl.co", "surge.sh", "codepen.io", "codesandbox.io", "stackblitz.io",
  "ngrok.io", "ngrok-free.app", "ngrok.app", "trycloudflare.com", "loca.lt",
]

/** Sites people point a scanner at to see what it does. */
const TRY_OUT_HOSTS = [
  "example.com", "example.org", "example.net", "google.com", "youtube.com", "facebook.com", "instagram.com",
  "x.com", "twitter.com", "linkedin.com", "wikipedia.org", "github.com", "amazon.com", "apple.com",
  "microsoft.com", "w3.org", "webaim.org", "deque.com", "a11yproject.com",
]

const RESERVED_SUFFIXES = ["localhost", "local", "internal", "test", "invalid", "example", "lan", "home.arpa"]

export type ScanLeadSkip = "own_site" | "free_mail" | "personal_host" | "try_out_site" | "not_a_domain"

const normalise = (hostname: string) => hostname.trim().toLowerCase().replace(/\.$/, "").replace(/^www\./, "")
const isOrUnder = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

/** Why a scanned host should not become a prospect, or null when it should. */
export function scanLeadSkipReason(hostname: string, ownHosts: readonly string[] = OWN_HOSTS): ScanLeadSkip | null {
  const host = normalise(hostname)
  if (!host || !host.includes(".") || /^[\d.]+$/.test(host) || host.includes(":") || host.startsWith("[")) return "not_a_domain"
  if (RESERVED_SUFFIXES.some((suffix) => isOrUnder(host, suffix))) return "not_a_domain"
  if (ownHosts.some((own) => isOrUnder(host, normalise(own)))) return "own_site"
  if (FREE_MAIL_HOSTS.some((mail) => isOrUnder(host, mail)) || /^(mail|webmail)\.(google|yahoo)\./.test(host)) return "free_mail"
  if (PERSONAL_HOST_SUFFIXES.some((suffix) => isOrUnder(host, suffix))) return "personal_host"
  if (TRY_OUT_HOSTS.some((site) => isOrUnder(host, site))) return "try_out_site"
  return null
}

export const isLeadWorthyScanDomain = (hostname: string, ownHosts: readonly string[] = OWN_HOSTS): boolean =>
  scanLeadSkipReason(hostname, ownHosts) === null

/** True when the account's email is at the scanned site's own domain: they are probably auditing their employer. */
export function emailMatchesScannedDomain(email: string, hostname: string): boolean {
  const emailDomain = normalise(email.split("@")[1] ?? "")
  const host = normalise(hostname)
  if (!emailDomain || !host || FREE_MAIL_HOSTS.includes(emailDomain)) return false
  return isOrUnder(host, emailDomain) || isOrUnder(emailDomain, host)
}

/**
 * A 0 to 100 priority for the prospects list. Lower than a free-scan unlock (which starts at 60):
 * nobody asked for anything here. An email at the scanned domain lifts it.
 */
export function signedInScanLeadScore(scan: { criticalCount: number; seriousCount: number; sameDomain: boolean }): number {
  const base = 35 + scan.criticalCount * 6 + scan.seriousCount * 3 + (scan.sameDomain ? 20 : 0)
  return Math.max(0, Math.min(85, Math.round(base)))
}

const noteStart = (day: string, email: string) => `Inbound ${day}: signed-in scan by ${email}`

/** The dated line added to the prospect's notes. */
export function signedInScanLeadNote(scan: {
  day: string
  email: string
  url: string
  overallScore: number
  failingRules: number
  sameDomain: boolean
}): string {
  return `${noteStart(scan.day, scan.email)} of ${scan.url} (score ${scan.overallScore}/100, ${scan.failingRules} failing ${scan.failingRules === 1 ? "rule" : "rules"}).${
    scan.sameDomain ? " Their email is at this domain." : ""
  } From a signed-in audit, not a contact request.`
}

/** True when this user's scan of the domain is already noted for the day, so a re-run adds nothing. */
export function signedInScanAlreadyNoted(existingNotes: string | null | undefined, day: string, email: string): boolean {
  return Boolean(existingNotes && existingNotes.includes(noteStart(day, email)))
}
