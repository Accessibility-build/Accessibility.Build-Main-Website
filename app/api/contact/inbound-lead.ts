import "server-only"
import { company } from "@/lib/company"
import { prospectKey } from "@/lib/assistant/leads"
import { getEmailFromAddress, getResendClient, isEmailServiceEnabled } from "@/lib/email/resend"
import { recordInboundEnquiry, type InboundLead } from "@/lib/prospects/inbound"
import { inboundProspectAdminUrl } from "@/lib/prospects/links"
import { inferEnquiryFromNote } from "@/lib/prospects/pipeline"
import { normalizeHostname, normalizeInputUrl } from "@/lib/url-safety"

// Shared by POST /api/contact and POST /api/user/onboarding.
//
// Puts an enquiry into the `prospects` table under the "inbound" tier and tells
// the owner, following /api/tools/url-audit-unlock: the row is keyed by the
// organisation's domain, an existing (often outbound) prospect keeps its
// research and drafted email and is flagged as having a new enquiry, and the
// owner's notification links to the prospect and has the sender as reply-to,
// so answering the email answers them.

/** "example.com/pricing" becomes "https://example.com/pricing"; anything unusable becomes null. */
export function normaliseLeadWebsite(input: string): string | null {
  const parsed = normalizeInputUrl(input)
  if (!parsed || !parsed.hostname.includes(".")) return null
  return parsed.toString().replace(/\/$/, "")
}

/**
 * The prospects table is keyed by company. Use the website's domain when one was
 * given (normalised exactly as the free scan does), then a work email's domain,
 * and the address itself for free mail.
 */
export function leadKey(email: string, website: string | null): string {
  if (website) {
    try {
      return normalizeHostname(new URL(website).hostname)
    } catch {
      // Fall through to the email address.
    }
  }
  return prospectKey(email, null)
}

export function isoDay(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Saves an enquiry to the prospects list (lib/prospects/inbound.ts). A company
 * that is already there, usually as an outbound prospect, keeps its research
 * and drafted email, and is flagged as having a new inbound enquiry until its
 * status changes. The returned id is the row to link the owner to.
 */
export async function saveInboundLead(lead: {
  key: string
  website: string | null
  email: string
  /** Short legal note on why this address may be written to. */
  sendability: string
  /** Where the address came from. */
  addressSource: string
  /** The paragraph a new row opens with. */
  evidence: string
  /** One dated line, appended to the notes of a new or existing row. */
  note: string
  score: number
  /**
   * What the enquiry said, as fields: source, name, service and package asked
   * about, the legal deadline flag, the page they came from, their message.
   * When it is left out, the source, topic, subject and legal flag are read
   * back from `note`, and the message stays in the note.
   */
  context?: InboundLead["enquiry"]
}): Promise<{ id: string | null; existing: boolean }> {
  const { context, ...rest } = lead
  return recordInboundEnquiry({
    ...rest,
    enquiry: context ?? inferEnquiryFromNote(lead.note, { email: lead.email, at: new Date() }),
  })
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim()

/**
 * Internal notification to the owner (LEAD_NOTIFICATION_EMAIL, or the public
 * contact address). Not a message to the sender. Never throws: the caller needs
 * a plain yes or no to decide whether another delivery route is still needed.
 */
export async function notifyOwnerOfLead(data: {
  subject: string
  /** One sentence saying who did what. */
  intro: string
  /** The sender's own words, when there are any. */
  message?: string
  details: [string, string][]
  /** Whether a prospects row was written, so the email can say where to look. */
  saved: boolean
  /**
   * The row saveInboundLead returned. With it the email links straight to that
   * prospect; without it the link goes to the "Inbound, not answered" queue.
   */
  prospectId?: string | null
  /** True when the company was already in the list, so the email can say it has been flagged. */
  existingProspect?: boolean
  /** The sender, so replying to the notification replies to them. */
  replyTo?: string
  ref: string
}): Promise<boolean> {
  if (!isEmailServiceEnabled()) return false

  const adminUrl = data.saved
    ? inboundProspectAdminUrl(process.env.NEXT_PUBLIC_APP_URL || company.website, data.prospectId)
    : null
  const linkLabel = data.prospectId ? "Open this prospect in the admin" : "Open the Inbound, not answered queue"
  const savedLine = !data.saved
    ? "This message was not added to the prospects list."
    : data.existingProspect
      ? "This company was already in your prospects list. It is now flagged at the top of Inbound, not answered, with its research and drafted email unchanged."
      : "The lead is in the prospects list under Inbound, not answered."
  const replyLine = data.replyTo ? "Reply to this email to answer them directly." : ""

  const text = [
    data.intro,
    "",
    ...(data.message ? ["Their message:", data.message, ""] : []),
    ...data.details.map(([label, value]) => `${label}: ${value}`),
    "",
    [savedLine, replyLine].filter(Boolean).join(" "),
    ...(adminUrl ? [`${linkLabel}: ${adminUrl}`] : []),
  ].join("\n")

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#0f172a">
      <p>${escapeHtml(data.intro)}</p>
      ${
        data.message
          ? `<p style="margin-bottom:4px">Their message:</p>
      <blockquote style="margin:0 0 16px;padding-left:12px;border-left:3px solid #2563eb;white-space:pre-wrap">${escapeHtml(data.message)}</blockquote>`
          : ""
      }
      <table style="border-collapse:collapse">${data.details
        .map(
          ([label, value]) =>
            `<tr><th scope="row" style="text-align:left;padding:2px 12px 2px 0;vertical-align:top">${escapeHtml(label)}</th><td style="padding:2px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
        )
        .join("")}</table>
      <p>${escapeHtml([savedLine, replyLine].filter(Boolean).join(" "))}</p>
      ${adminUrl ? `<p><a href="${escapeHtml(adminUrl)}">${escapeHtml(linkLabel)}</a></p>` : ""}
    </div>`

  try {
    const { error } = await getResendClient().emails.send({
      from: getEmailFromAddress(),
      to: [process.env.LEAD_NOTIFICATION_EMAIL || company.email],
      subject: oneLine(data.subject).slice(0, 200),
      html,
      text,
      ...(data.replyTo ? { replyTo: data.replyTo } : {}),
      headers: { "X-Entity-Ref-ID": data.ref },
    })
    if (error) {
      console.error("[inbound-lead] owner notification rejected:", error.message)
      return false
    }
    return true
  } catch (error) {
    console.error("[inbound-lead] owner notification failed:", error instanceof Error ? error.message : error)
    return false
  }
}
