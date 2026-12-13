import "server-only"
import { recordInboundEnquiry } from "@/lib/prospects/inbound"

// Turns a Curb contact request into an inbound prospect, the same tier the free-scan unlock
// uses, so it shows up in /admin/prospects alongside the rest of the pipeline. A company that is
// already a prospect keeps its research and is flagged as having a new enquiry
// (lib/prospects/inbound.ts).

const FREE_MAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.uk", "yahoo.co.in", "hotmail.com", "hotmail.co.uk",
  "outlook.com", "live.com", "msn.com", "icloud.com", "me.com", "mac.com", "aol.com", "proton.me",
  "protonmail.com", "gmx.com", "gmx.de", "mail.com", "yandex.com", "zoho.com", "rediffmail.com",
])

/** "example.com/x" becomes "https://example.com/x"; anything that is not a usable URL becomes null. */
export function normaliseWebsite(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
    if (!url.hostname.includes(".")) return null
    return url.toString().replace(/\/$/, "")
  } catch {
    return null
  }
}

/**
 * The prospects table is keyed by company. Prefer the website's domain, then a work email's
 * domain, and fall back to the address itself for free mail, so two people from one company
 * land on one prospect.
 */
export function prospectKey(email: string, website: string | null): string {
  if (website) return new URL(website).hostname.replace(/^www\./, "")
  const domain = email.split("@")[1]?.toLowerCase() ?? ""
  return domain && !FREE_MAIL_DOMAINS.has(domain) ? domain : email.toLowerCase()
}

export async function upsertInboundProspect(lead: {
  key: string
  website: string | null
  email: string
  name: string
  organisation: string
  message: string
  summary: string
  score: number
  /** Labels of the services Curb judged the conversation to be about. */
  services?: string[]
  /** The page the visitor was on when they opened the form. */
  pagePath?: string | null
}): Promise<string | null> {
  const today = new Date().toISOString().slice(0, 10)
  const who = `${lead.name} <${lead.email}>${lead.organisation ? ` (${lead.organisation})` : ""}`
  // The message itself is kept with the enquiry, so the note only says who and when.
  const note = `Inbound ${today} via the Curb assistant: ${who}.`

  // Older callers pass the services only inside the summary sentence.
  const services = lead.services?.length
    ? lead.services.join(", ")
    : (/Services: ([^.]+)\./.exec(lead.summary)?.[1] ?? undefined)

  const saved = await recordInboundEnquiry({
    key: lead.key,
    website: lead.website,
    email: lead.email,
    sendability: "Visitor asked for help through the Curb assistant and supplied this address themselves",
    addressSource: "Given by the visitor through the Curb assistant on accessibility.build",
    evidence: lead.summary,
    note,
    score: lead.score,
    enquiry: {
      source: "assistant",
      askedForContact: true,
      name: lead.name,
      email: lead.email,
      organisation: lead.organisation || undefined,
      service: services,
      pagePath: lead.pagePath ?? undefined,
      message: lead.message,
      summary: lead.summary,
    },
  })
  return saved.id
}
