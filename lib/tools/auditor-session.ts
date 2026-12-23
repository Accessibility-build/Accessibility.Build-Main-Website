// How the URL Accessibility Auditor finds its way back to a scan: the fragment on a link, and what
// it keeps in sessionStorage for the tab.
//
// Nothing here uses a query string on the page. `/tools/url-accessibility-auditor` stays one static
// URL, and a fragment is never sent to the server or crawled as a separate page.
//
// Pure and client-safe. The storage calls themselves live in the components.

export const AUDITOR_PATH = "/tools/url-accessibility-auditor"

/** sessionStorage: the anonymous free scan this tab ran or is running (JSON, see RememberedScan). */
export const LAST_SCAN_STORAGE_KEY = "a11y:last-free-scan"
/**
 * sessionStorage: the address of the page someone scanned, set when they follow the report's link
 * to /contact so the contact form can prefill its website field. A plain URL string, like the
 * scan handoff key in lib/free-scan.ts.
 */
export const CONTACT_WEBSITE_STORAGE_KEY = "a11y:contact-website"
/** sessionStorage: the page whose report sent someone to set up monitoring, so the form there opens with it filled in. */
export const MONITOR_HANDOFF_STORAGE_KEY = "a11y:monitor-url"

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** A trial_usage row id, or a reference the browser made up for a scan that is still running. */
export function isScanId(value: unknown): value is string {
  return typeof value === "string" && UUID.test(value)
}

export type AuditorFragment = { kind: "scan"; scanId: string } | { kind: "history" } | null

/** Reads `#scan=<id>` and `#history`. Anything else, including a report section anchor, is null. */
export function parseAuditorFragment(hash: string | null | undefined): AuditorFragment {
  const fragment = (hash ?? "").replace(/^#/, "").trim()
  if (!fragment) return null
  if (fragment.toLowerCase() === "history") return { kind: "history" }
  const match = /^scan=([^&]+)$/i.exec(fragment)
  if (!match) return null
  let value = match[1]
  try {
    value = decodeURIComponent(value)
  } catch {
    return null
  }
  return isScanId(value) ? { kind: "scan", scanId: value.toLowerCase() } : null
}

export const scanFragment = (scanId: string) => `#scan=${scanId}`

/** The link emailed to a visitor: the auditor page, with the scan to restore in the fragment. */
export function scanReportUrl(origin: string, scanId: string): string {
  return `${origin.replace(/\/+$/, "")}${AUDITOR_PATH}${scanFragment(scanId)}`
}

/** What the tab remembers about its free scan. */
export interface RememberedScan {
  url: string
  /** Epoch ms when the scan was started. */
  startedAt: number
  /** The stored scan's id, once the scan has finished. */
  scanId?: string
  /** A random reference sent with the scan, for finding it if the page is left before it finishes. */
  ref?: string
}

/** A finished scan can be reopened from the tab for this long. */
export const REMEMBERED_SCAN_MAX_AGE_MS = 24 * 60 * 60 * 1000
/** The scan stops itself at about 90 seconds; past this an unfinished one is not coming back. */
export const SCAN_IN_FLIGHT_MS = 150_000

export function serializeRememberedScan(scan: RememberedScan): string {
  return JSON.stringify(scan)
}

/** The remembered scan from its stored JSON, or null when it is missing, malformed or too old. */
export function parseRememberedScan(raw: string | null | undefined, now: number = Date.now()): RememberedScan | null {
  if (!raw) return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!value || typeof value !== "object") return null
  const { url, startedAt, scanId, ref } = value as Record<string, unknown>
  if (typeof url !== "string" || !/^https?:\/\//i.test(url) || url.length > 2048) return null
  if (typeof startedAt !== "number" || !Number.isFinite(startedAt) || startedAt > now + 60_000) return null
  if (now - startedAt > REMEMBERED_SCAN_MAX_AGE_MS) return null
  const scan: RememberedScan = { url, startedAt }
  if (isScanId(scanId)) scan.scanId = scanId
  if (isScanId(ref)) scan.ref = ref
  return scan.scanId || scan.ref ? scan : null
}

/**
 * ready: the result can be fetched by id. in_flight: the scan was started recently and may still
 * be running on the server. lost: it never reported back, so it failed and gave the free scan back.
 */
export function rememberedScanState(scan: RememberedScan, now: number = Date.now()): "ready" | "in_flight" | "lost" {
  if (scan.scanId) return "ready"
  return now - scan.startedAt <= SCAN_IN_FLIGHT_MS ? "in_flight" : "lost"
}
