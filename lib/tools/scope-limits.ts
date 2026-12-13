// How many pages one Scope Checker crawl may fetch. Every request goes out under the signed
// AccessibilityBuildBot identity, so the large crawl is kept for people who are signed in.
// Pure: used by the route and by its test.

export const SCOPE_MIN_PAGES = 10
export const SCOPE_DEFAULT_PAGES = 200
/** Without an account. */
export const SCOPE_ANONYMOUS_MAX_PAGES = 200
/** Signed in. */
export const SCOPE_SIGNED_IN_MAX_PAGES = 1_000

export interface ScopePageCap {
  /** Pages this crawl may fetch. */
  maxPages: number
  /** The most this caller could have asked for. */
  pageCap: number
  /** What was asked for, after clamping to the tool's absolute range. */
  requestedMaxPages: number
  signedIn: boolean
  /** True when the request was lowered because the caller is not signed in. */
  capped: boolean
  /** A sentence for the page to show when `capped`. */
  message: string | null
}

export function scopePageCap(requested: unknown, signedIn: boolean): ScopePageCap {
  const parsed = Number.parseInt(String(requested), 10)
  const requestedMaxPages = Number.isNaN(parsed)
    ? SCOPE_DEFAULT_PAGES
    : Math.min(Math.max(parsed, SCOPE_MIN_PAGES), SCOPE_SIGNED_IN_MAX_PAGES)
  const pageCap = signedIn ? SCOPE_SIGNED_IN_MAX_PAGES : SCOPE_ANONYMOUS_MAX_PAGES
  const maxPages = Math.min(requestedMaxPages, pageCap)
  const capped = maxPages < requestedMaxPages
  return {
    maxPages,
    pageCap,
    requestedMaxPages,
    signedIn,
    capped,
    message: capped
      ? `Without an account a crawl stops at ${SCOPE_ANONYMOUS_MAX_PAGES} pages, so this one was limited to ${maxPages} of the ${requestedMaxPages.toLocaleString("en")} you asked for. Sign in to crawl up to ${SCOPE_SIGNED_IN_MAX_PAGES.toLocaleString("en")}.`
      : null,
  }
}
