// Small pure helpers for prospect links and for matching a company to a
// website. Client-safe: no database, no Node APIs.

/** The host of a stored website value, lower-cased and without "www.". Null when it has none. */
export function websiteHost(website: string | null | undefined): string | null {
  const value = (website ?? "").trim()
  if (!value) return null
  try {
    const host = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`).hostname
    return host ? host.toLowerCase().replace(/^www\./, "") : null
  } catch {
    return null
  }
}

/** A prospect key that names a domain rather than a mailbox. */
export function isDomainKey(key: string): boolean {
  return key.includes(".") && !key.includes("@") && !/\s/.test(key)
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The admin Contact section, where inbound enquiries are read and answered. */
export const CONTACT_PATH = "/admin/contact"

/**
 * Where an owner notification points: the enquiry in the admin Contact section.
 * Without an id it falls back to the list of enquiries that need a reply.
 */
export function inboundProspectAdminUrl(origin: string, prospectId: string | null | undefined): string {
  const base = origin.replace(/\/+$/, "")
  if (prospectId && UUID.test(prospectId)) return `${base}${CONTACT_PATH}/${prospectId}`
  return `${base}${CONTACT_PATH}?view=open`
}
