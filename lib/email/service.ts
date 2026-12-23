import { company } from '@/lib/company'
import { inboundProspectAdminUrl } from '@/lib/prospects/links'
import { MONITORING_PATH, monitorPath, reportPath } from '@/lib/monitoring/view'
import { isEmailServiceEnabled, isMarketingEmailEnabled } from './resend'
import { deliverEmail, emailKeyPart, isSyntheticEmail, keepAlive, textKeyPart } from './send'
import {
  renderWelcomeEmail,
  renderServicesIntroEmail,
  renderNewsletterWelcomeEmail,
  renderNewsletterConfirmEmail,
  renderMarketingCampaignEmail,
  renderPurchaseConfirmationEmail,
  renderRefundNotificationEmail,
  renderProspectOutreachEmail,
  renderEnquiryAcknowledgementEmail,
  renderScanReportLinkEmail,
  renderOwnerAlertEmail,
  renderMonitorAlertEmail,
  renderMonitorCreditsLowEmail,
  renderMonitorPausedEmail,
} from './templates'
import { isMarketingSuppressed } from './unsubscribe'
import { buildUnsubscribeLinks, canSignUnsubscribeLinks, listUnsubscribeHeaders } from './unsubscribe-token'
import type {
  EmailSendResult,
  WelcomeEmailData,
  ServicesIntroEmailData,
  NewsletterWelcomeEmailData,
  NewsletterConfirmEmailData,
  MarketingCampaignEmailData,
  PurchaseConfirmationEmailData,
  RefundNotificationEmailData,
  EnquiryAcknowledgementData,
  ScanReportLinkData,
  OwnerAlertData,
  MonitorAlertData,
  MonitorCreditsLowData,
  MonitorPausedData,
} from './types'

export { isServiceLevelEmailError, isSyntheticEmail } from './send'

/**
 * Every sender here returns a promise that never rejects, and hands that
 * promise to keepAlive() (Next's after()), so a serverless function is not
 * frozen with the email half sent. A route handler can therefore either
 * await the result or return straight away: the email goes out both ways.
 *
 * Idempotency keys are Resend's real Idempotency-Key: the same key within 24
 * hours returns the first result and sends nothing new.
 */

const LOG_PREFIX = '[email:service]'

export function formatAmountForEmail(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    minimumFractionDigits: 2,
  }).format(amountMinor / 100)
}

/** Runs a send so that it never throws and is kept alive past the response. */
function run(emailType: string, task: () => Promise<EmailSendResult>): Promise<EmailSendResult> {
  return keepAlive(
    task().catch((error): EmailSendResult => {
      const message = error instanceof Error ? error.message : String(error)
      console.error(`${LOG_PREFIX} ✗ unhandled_${emailType}`, JSON.stringify({ error: message }))
      return { success: false, error: message, errorCode: 'unexpected_error' }
    })
  )
}

const EMAIL_DISABLED: EmailSendResult = {
  success: false,
  error: 'Email sending is not configured. Set RESEND_API_KEY and RESEND_FROM_ADDRESS.',
  errorCode: 'email_disabled',
}

const NOT_ELIGIBLE: EmailSendResult = {
  success: false,
  skipped: true,
  error: 'Recipient email is not eligible',
  errorCode: 'not_eligible',
}

/** The checks every email shares. Returns the reason not to send, or null to go ahead. */
function transactionalGate(email: string | null | undefined): EmailSendResult | null {
  if (!isEmailServiceEnabled()) return EMAIL_DISABLED
  if (!email || !email.trim() || isSyntheticEmail(email)) return NOT_ELIGIBLE
  return null
}

type MarketingReady =
  | { ok: true; unsubscribeUrl: string; headers: Record<string, string> }
  | { ok: false; result: EmailSendResult }

/**
 * The extra checks for marketing email: marketing sends are switched on, the
 * address has not unsubscribed, and an unsubscribe link can be signed for it.
 * Marketing email is never sent without that link.
 */
async function marketingGate(
  email: string | null | undefined,
  options: { checkSuppression: boolean }
): Promise<MarketingReady> {
  const blocked = transactionalGate(email)
  if (blocked) return { ok: false, result: blocked }

  if (!isMarketingEmailEnabled()) {
    return {
      ok: false,
      result: { success: false, error: 'Marketing email service is disabled', errorCode: 'marketing_disabled' },
    }
  }

  const address = (email as string).trim()

  if (options.checkSuppression) {
    let suppressed: boolean
    try {
      suppressed = await isMarketingSuppressed(address)
    } catch (error) {
      // Not knowing is treated as a no: nothing is sent until the list can be read.
      return {
        ok: false,
        result: {
          success: false,
          error: `Could not check the unsubscribe list: ${error instanceof Error ? error.message : String(error)}`,
          errorCode: 'suppression_check_failed',
        },
      }
    }

    if (suppressed) {
      return {
        ok: false,
        result: {
          success: false,
          skipped: true,
          error: 'This address has unsubscribed from marketing email',
          errorCode: 'suppressed',
        },
      }
    }
  }

  if (!canSignUnsubscribeLinks()) {
    return {
      ok: false,
      result: {
        success: false,
        error: 'Unsubscribe links cannot be signed. Set EMAIL_UNSUBSCRIBE_SECRET or CLERK_SECRET_KEY.',
        errorCode: 'unsubscribe_unavailable',
      },
    }
  }

  const links = buildUnsubscribeLinks(address)
  if (!links) return { ok: false, result: NOT_ELIGIBLE }

  return { ok: true, unsubscribeUrl: links.pageUrl, headers: listUnsubscribeHeaders(links.oneClickUrl) }
}

/**
 * The account welcome. Transactional. The Clerk webhook decides who gets it
 * and claims it once per user before calling this; see
 * app/api/webhooks/clerk/route.ts.
 */
export function sendWelcomeEmail(data: WelcomeEmailData): Promise<EmailSendResult> {
  return run('welcome', async () => {
    const blocked = transactionalGate(data.recipient.email)
    if (blocked) return blocked

    const { subject, html } = renderWelcomeEmail({
      firstName: data.recipient.firstName,
      credits: data.credits,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      // The email invites a reply, so replies go to the address that is read.
      replyTo: company.email,
      idempotencyKey: `welcome/${data.userId ?? emailKeyPart(data.recipient.email)}`,
      emailType: 'welcome',
    })
  })
}

/**
 * Marketing. Describes the services on offer. It is not sent on sign-up any
 * more: nothing calls it automatically, and it stays here for a campaign to
 * people who can receive marketing. Skips anyone who has unsubscribed.
 */
export function sendServicesIntroEmail(data: ServicesIntroEmailData): Promise<EmailSendResult> {
  return run('services_intro', async () => {
    const ready = await marketingGate(data.recipient.email, { checkSuppression: true })
    if (!ready.ok) return ready.result

    const { subject, html } = renderServicesIntroEmail({
      firstName: data.recipient.firstName,
      unsubscribeUrl: ready.unsubscribeUrl,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      headers: ready.headers,
      idempotencyKey: `services-intro/${emailKeyPart(data.recipient.email)}`,
      emailType: 'services_intro',
    })
  })
}

/**
 * The first newsletter email, sent the moment someone confirms. Marketing, so
 * it carries the unsubscribe link. The unsubscribe list is not consulted
 * because confirming is what just took the address off it.
 */
export function sendNewsletterWelcomeEmail(data: NewsletterWelcomeEmailData): Promise<EmailSendResult> {
  return run('newsletter_welcome', async () => {
    const ready = await marketingGate(data.recipient.email, { checkSuppression: false })
    if (!ready.ok) return ready.result

    const { subject, html } = renderNewsletterWelcomeEmail({
      firstName: data.recipient.firstName,
      unsubscribeUrl: ready.unsubscribeUrl,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      headers: ready.headers,
      idempotencyKey: `newsletter-welcome/${emailKeyPart(data.recipient.email)}/${data.nonce ?? 'first'}`,
      emailType: 'newsletter_welcome',
    })
  })
}

/**
 * Asks a new subscriber to confirm (double opt-in). Transactional: gated only
 * on the email service, not marketing email, because nobody can join the list
 * without it, and it has no unsubscribe link because nobody is subscribed yet.
 */
export function sendNewsletterConfirmEmail(data: NewsletterConfirmEmailData): Promise<EmailSendResult> {
  return run('newsletter_confirm', async () => {
    const blocked = transactionalGate(data.recipient.email)
    if (blocked) return blocked

    const { subject, html } = renderNewsletterConfirmEmail({ confirmUrl: data.confirmUrl })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      idempotencyKey: `newsletter-confirm/${emailKeyPart(data.recipient.email)}/${data.nonce}`,
      emailType: 'newsletter_confirm',
    })
  })
}

/**
 * One recipient of an admin campaign. Marketing: unsubscribe link, the
 * List-Unsubscribe headers, and no send to an address that unsubscribed.
 *
 * The campaign route reads the unsubscribe list once per batch and passes
 * suppressionChecked so this does not query it again for every recipient.
 * The key is the campaign id plus the address, so a batch that is requested
 * twice (a timeout, a resumed campaign) does not deliver twice.
 */
export function sendMarketingCampaignEmail(
  data: MarketingCampaignEmailData,
  options: { suppressionChecked?: boolean } = {}
): Promise<EmailSendResult> {
  return run('marketing_campaign', async () => {
    const ready = await marketingGate(data.recipient.email, { checkSuppression: !options.suppressionChecked })
    if (!ready.ok) return ready.result

    const { subject, html } = renderMarketingCampaignEmail({
      subject: data.subject,
      firstName: data.recipient.firstName,
      preheader: data.preheader,
      heading: data.heading,
      body: data.body,
      ctaLabel: data.ctaLabel,
      ctaUrl: data.ctaUrl,
      unsubscribeUrl: ready.unsubscribeUrl,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      headers: ready.headers,
      idempotencyKey: `campaign/${data.campaignId}/${emailKeyPart(data.recipient.email)}`,
      emailType: 'marketing_campaign',
      // Campaigns run into the rate limit; give each recipient more tries (1s, 2s, 3s, 4s apart).
      maxAttempts: 5,
    })
  })
}

/** Receipt for a credit pack. Transactional. One per order. */
export function sendPurchaseConfirmationEmail(data: PurchaseConfirmationEmailData): Promise<EmailSendResult> {
  return run('purchase_confirmation', async () => {
    const blocked = transactionalGate(data.recipient.email)
    if (blocked) return blocked

    const { subject, html } = renderPurchaseConfirmationEmail({
      firstName: data.recipient.firstName,
      orderId: data.orderId,
      packName: data.packName,
      credits: data.credits,
      amountFormatted: data.amountFormatted,
      newBalance: data.newBalance,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      idempotencyKey: `purchase/${data.orderId}`,
      emailType: 'purchase_confirmation',
    })
  })
}

/** Refund notice. Transactional. One per refund: a second, partial refund on the same order gets its own. */
export function sendRefundNotificationEmail(data: RefundNotificationEmailData): Promise<EmailSendResult> {
  return run('refund_notification', async () => {
    const blocked = transactionalGate(data.recipient.email)
    if (blocked) return blocked

    const { subject, html } = renderRefundNotificationEmail({
      firstName: data.recipient.firstName,
      orderId: data.orderId,
      packName: data.packName,
      creditsReversed: data.creditsReversed,
      refundAmountFormatted: data.refundAmountFormatted,
      remainingBalance: data.remainingBalance,
    })

    return deliverEmail({
      to: data.recipient.email,
      subject,
      html,
      idempotencyKey: `refund/${data.orderId}/${textKeyPart(data.refundAmountFormatted, String(data.creditsReversed))}`,
      emailType: 'refund_notification',
    })
  })
}

/**
 * Tells someone their contact form message arrived and when to expect a
 * reply (company.responseTime). Transactional. Nothing else is in it.
 *
 * Pass `reference` (the stored enquiry's id) when there is one. Without it,
 * the same address and topic within the same hour counts as one message, so a
 * double submit gets one acknowledgement.
 */
export function sendEnquiryAcknowledgement(data: EnquiryAcknowledgementData): Promise<EmailSendResult> {
  return run('enquiry_acknowledgement', async () => {
    const blocked = transactionalGate(data.to)
    if (blocked) return blocked

    const to = data.to.trim()
    const { subject, html, text } = renderEnquiryAcknowledgementEmail({ name: data.name, topic: data.topic })
    const hour = new Date().toISOString().slice(0, 13)

    return deliverEmail({
      to,
      subject,
      html,
      text,
      replyTo: company.email,
      idempotencyKey: data.reference
        ? `enquiry-ack/${textKeyPart(data.reference)}`
        : `enquiry-ack/${emailKeyPart(to)}/${textKeyPart(data.name, data.topic)}/${hour}`,
      emailType: 'enquiry_acknowledgement',
    })
  })
}

/**
 * Sends a visitor their own copy of the scan result they unlocked.
 * Transactional: it is the thing they asked for, with no pitch. One per
 * address and report within 24 hours.
 */
export function sendScanReportLink(data: ScanReportLinkData): Promise<EmailSendResult> {
  return run('scan_report_link', async () => {
    const blocked = transactionalGate(data.to)
    if (blocked) return blocked

    if (!/^https?:\/\/\S+$/i.test(data.reportUrl)) {
      return { success: false, error: 'reportUrl must be an absolute http(s) URL', errorCode: 'validation_error' }
    }

    const to = data.to.trim()
    const { subject, html, text } = renderScanReportLinkEmail({
      domain: data.domain,
      reportUrl: data.reportUrl,
      findingCount: data.findingCount,
    })

    return deliverEmail({
      to,
      subject,
      html,
      text,
      replyTo: company.email,
      idempotencyKey: `scan-report/${emailKeyPart(to)}/${textKeyPart(data.reportUrl, String(data.findingCount))}`,
      emailType: 'scan_report_link',
    })
  })
}

const SITE_ORIGIN = 'https://accessibility.build'

/**
 * New problems on a page someone asked us to monitor. Transactional: it is the
 * alert they turned on, with no marketing. One per audit.
 */
export function sendMonitorAlert(data: MonitorAlertData): Promise<EmailSendResult> {
  return run('monitor_alert', async () => {
    const blocked = transactionalGate(data.to)
    if (blocked) return blocked
    const to = data.to.trim()
    return deliverEmail({
      to,
      ...renderMonitorAlertEmail({
        firstName: data.firstName,
        url: data.url,
        reportUrl: `${SITE_ORIGIN}${reportPath(data.monitorId, data.auditId)}`,
        manageUrl: `${SITE_ORIGIN}${monitorPath(data.monitorId)}`,
        problems: data.problems,
      }),
      replyTo: company.email,
      idempotencyKey: `monitor-alert/${data.auditId}/${emailKeyPart(to)}`,
      emailType: 'monitor_alert',
    })
  })
}

/** Monitoring stopped by itself. One per page, reason and day. */
export function sendMonitorPaused(data: MonitorPausedData): Promise<EmailSendResult> {
  return run('monitor_paused', async () => {
    const blocked = transactionalGate(data.to)
    if (blocked) return blocked
    const to = data.to.trim()
    return deliverEmail({
      to,
      ...renderMonitorPausedEmail({ firstName: data.firstName, url: data.url, manageUrl: `${SITE_ORIGIN}${monitorPath(data.monitorId)}`, reason: data.reason, problem: data.problem, block: data.block, others: data.others, creditsUrl: `${SITE_ORIGIN}/pricing` }),
      replyTo: company.email,
      idempotencyKey: `monitor-paused/${data.monitorId}/${data.reason}/${new Date().toISOString().slice(0, 10)}`,
      emailType: 'monitor_paused',
    })
  })
}

/** Credits might not last another week of monitoring. The job sends it once a week at most. */
export function sendMonitorCreditsLow(data: MonitorCreditsLowData): Promise<EmailSendResult> {
  return run('monitor_credits_low', async () => {
    const blocked = transactionalGate(data.to)
    if (blocked) return blocked
    return deliverEmail({
      to: data.to.trim(),
      ...renderMonitorCreditsLowEmail({ firstName: data.firstName, credits: data.credits, week: data.week, pages: data.pages, creditsUrl: `${SITE_ORIGIN}/pricing`, manageUrl: `${SITE_ORIGIN}${MONITORING_PATH}` }),
      replyTo: company.email,
      idempotencyKey: `monitor-credits-low/${emailKeyPart(data.userId)}/${new Date().toISOString().slice(0, 10)}`,
      emailType: 'monitor_credits_low',
    })
  })
}

/**
 * A plain-text note to the owner, for billing and webhook problems. Goes to
 * the address the lead notifications use (LEAD_NOTIFICATION_EMAIL, or the
 * public contact address). The same subject and lines within the same hour
 * are sent once, so a webhook that retries does not fill the inbox.
 */
export function sendOwnerAlert(data: OwnerAlertData): Promise<EmailSendResult> {
  return run('owner_alert', async () => {
    const to = process.env.LEAD_NOTIFICATION_EMAIL || company.email
    const blocked = transactionalGate(to)
    if (blocked) return blocked

    const { subject, text } = renderOwnerAlertEmail({ subject: data.subject, lines: data.lines })
    const hour = new Date().toISOString().slice(0, 13)

    return deliverEmail({
      to,
      subject,
      text,
      idempotencyKey: `owner-alert/${textKeyPart(subject, text)}/${hour}`,
      emailType: 'owner_alert',
    })
  })
}

/**
 * Send a single prospect outreach email from the admin panel. Unlike the
 * account emails above this is an awaited, operator-initiated action: it returns
 * a result the caller surfaces in the UI, and it is never fired automatically.
 * The body is the drafted text verbatim, wrapped in the minimalist personal
 * template so it reads like a real note rather than a marketing send.
 *
 * However personal it looks, cold outreach is marketing: it is never sent to an
 * address that used an unsubscribe link or whose account has marketingOptOut
 * set. The unsubscribe list is read here, as the last check before the email
 * leaves, whatever the caller has already checked; if it cannot be read,
 * nothing is sent. Only a test send, which goes to the operator's own inbox,
 * skips it. The status, caution, double-send and daily cap checks need the
 * prospect row and live in the send route (lib/prospects/send-guards.ts).
 */
export async function sendProspectOutreachEmail(data: {
  prospectId: string
  to: string
  subject: string
  body: string
  replyTo?: string
  includeOptOut?: boolean
  /** Distinguishes a test send or a deliberate resend from the first send. */
  idempotencySuffix?: string
  /** True when the draft is going to the operator, not to the prospect. */
  test?: boolean
}): Promise<EmailSendResult> {
  const to = data.to?.trim()
  const blocked = transactionalGate(to)
  if (blocked) return blocked

  if (data.test !== true) {
    let suppressed: boolean
    try {
      suppressed = await isMarketingSuppressed(to)
    } catch (error) {
      // Not knowing is treated as a no, as it is for every other marketing email.
      return {
        success: false,
        error: `Could not check the unsubscribe list: ${error instanceof Error ? error.message : String(error)}`,
        errorCode: 'suppression_check_failed',
      }
    }
    if (suppressed) {
      return {
        success: false,
        skipped: true,
        error: 'This address has unsubscribed from marketing email',
        errorCode: 'suppressed',
      }
    }
  }

  const subject = data.subject?.trim()
  const body = data.body?.trim()
  if (!subject) return { success: false, error: 'Subject is required', errorCode: 'validation_error' }
  if (!body) return { success: false, error: 'Email body is required', errorCode: 'validation_error' }

  const rendered = renderProspectOutreachEmail({
    subject,
    body,
    includeOptOut: data.includeOptOut,
  })

  // The draft is part of the key: pressing send twice on the same draft
  // delivers once, and an edited draft counts as a new email.
  const base = `prospect/${data.prospectId}/${emailKeyPart(to)}/${textKeyPart(subject, body)}`
  const idempotencyKey = data.idempotencySuffix ? `${base}/${data.idempotencySuffix}` : base

  return run('prospect_outreach', () =>
    deliverEmail({
      to,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      replyTo: data.replyTo?.trim() || undefined,
      idempotencyKey,
      emailType: 'prospect_outreach',
    })
  )
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Where a lead notification sends the owner: the enquiry in the admin Contact
 * section, or without an id the list of enquiries that need a reply.
 */
function leadAdminLink(
  prospectId: string | null | undefined,
  existingProspect: boolean | undefined
): { url: string; label: string; note: string } {
  return {
    url: inboundProspectAdminUrl(process.env.NEXT_PUBLIC_APP_URL || company.website, prospectId),
    label: prospectId ? 'Open this enquiry in the admin' : 'Open the enquiries that need a reply',
    note: existingProspect
      ? 'This company was already on file. The new enquiry is added to its record in Contact and marked as needing a reply.'
      : 'The enquiry is in Contact under Needs a reply.',
  }
}

/**
 * Tell the operator that a visitor asked for help through the Curb assistant.
 * This is an internal notification, not a message to the visitor, so it goes
 * to LEAD_NOTIFICATION_EMAIL (or the public contact address) and sets the
 * visitor as reply-to so answering the email answers the lead. Pass
 * `prospectId` (what upsertInboundProspect returned) so the email links
 * straight to the prospect. Never throws.
 */
export async function sendAssistantLeadNotification(data: {
  leadId: string
  /** The prospects row this lead was saved to. */
  prospectId?: string | null
  /** True when that row existed before this lead. */
  existingProspect?: boolean
  to: string
  name: string
  email: string
  organisation: string
  website: string | null
  message: string
  summary: string | null
  services: string[]
  urgency: string | null
  trigger: string | null
  score: number
  pagePath: string | null
  conversationUrl: string
  source: 'ai_offer' | 'manual'
}): Promise<EmailSendResult> {
  if (!isEmailServiceEnabled()) {
    return { success: false, error: 'Email sending is not configured.' }
  }

  const who = data.organisation ? `${data.name} (${data.organisation})` : data.name
  const urgent = data.urgency === 'urgent' ? 'Urgent ' : ''
  const subject = `${urgent}Curb lead: ${who}, score ${data.score}`
  const details: [string, string][] = [
    ['Name', data.name],
    ['Email', data.email],
    ['Organisation', data.organisation || 'Not given'],
    ['Website', data.website || 'Not given'],
    ['Services', data.services.length ? data.services.join(', ') : 'Not identified'],
    ['Urgency', data.urgency ?? 'Unknown'],
    ['What is driving it', data.trigger ?? 'Unknown'],
    ['Lead score', `${data.score}/100`],
    ['Asked on', data.pagePath ?? 'Unknown page'],
    ['How the form appeared', data.source === 'manual' ? 'Visitor opened it themselves' : 'Curb offered it after judging the conversation'],
  ]
  const admin = leadAdminLink(data.prospectId, data.existingProspect)

  const text = [
    `${who} asked for help through the Curb assistant.`,
    '',
    'Their message:',
    data.message,
    '',
    ...(data.summary ? ["Curb's read of the conversation:", data.summary, ''] : []),
    ...details.map(([label, value]) => `${label}: ${value}`),
    '',
    `Full conversation: ${data.conversationUrl}`,
    `${admin.label}: ${admin.url}`,
    `${admin.note} Reply to this email to answer them directly.`,
  ].join('\n')

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#0f172a">
      <p><strong>${escapeHtml(who)}</strong> asked for help through the Curb assistant.</p>
      <p style="margin-bottom:4px">Their message:</p>
      <blockquote style="margin:0 0 16px;padding-left:12px;border-left:3px solid #2563eb;white-space:pre-wrap">${escapeHtml(data.message)}</blockquote>
      ${data.summary ? `<p><strong>Curb&#39;s read of the conversation:</strong> ${escapeHtml(data.summary)}</p>` : ''}
      <table style="border-collapse:collapse">${details
        .map(([label, value]) => `<tr><th scope="row" style="text-align:left;padding:2px 12px 2px 0;vertical-align:top">${escapeHtml(label)}</th><td style="padding:2px 0">${escapeHtml(value)}</td></tr>`)
        .join('')}</table>
      <p><a href="${escapeHtml(admin.url)}">${escapeHtml(admin.label)}</a>, or <a href="${escapeHtml(data.conversationUrl)}">read the full conversation</a>.</p>
      <p>${escapeHtml(admin.note)} Reply to this email to answer them directly.</p>
    </div>`

  return run('assistant_lead', () =>
    deliverEmail({
      to: data.to,
      subject,
      html,
      text,
      replyTo: data.email,
      // The content is part of the key: a second, different message from the same lead still gets through.
      idempotencyKey: `assistant-lead/${data.leadId}/${textKeyPart(subject, text)}`,
      emailType: 'assistant_lead',
    })
  )
}

/**
 * Tell the operator that a visitor ran the free scan and gave their address to
 * see the full result. Internal, with the visitor as reply-to. Pass
 * `prospectId` so the email links straight to the prospect. Never throws.
 */
export async function sendInboundScanLeadNotification(data: {
  scanId: string
  /** The prospects row this lead was saved to. */
  prospectId?: string | null
  /** True when that row existed before this lead. */
  existingProspect?: boolean
  to: string
  leadEmail: string
  domain: string
  url: string
  overallScore: number
  totalViolations: number
  criticalCount: number
  seriousCount: number
  topFindings: string[]
}): Promise<EmailSendResult> {
  if (!isEmailServiceEnabled()) {
    return { success: false, error: 'Email sending is not configured.' }
  }

  const findings = data.topFindings.length
    ? data.topFindings
    : ['No automated findings were recorded for this page.']

  const subject = `Inbound scan lead: ${data.domain} (${data.criticalCount} critical, ${data.seriousCount} serious)`
  const admin = leadAdminLink(data.prospectId, data.existingProspect)

  const text = [
    `${data.leadEmail} ran the free scan on ${data.url} and unlocked the full result.`,
    '',
    `Score: ${data.overallScore}/100`,
    `Findings: ${data.totalViolations} (${data.criticalCount} critical, ${data.seriousCount} serious)`,
    '',
    'Most severe findings:',
    ...findings.map((finding, index) => `${index + 1}. ${finding}`),
    '',
    `${admin.label}: ${admin.url}`,
    admin.note,
    'Reply to this email to answer them directly.',
  ].join('\n')

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.6;color:#0f172a">
      <p><strong>${escapeHtml(data.leadEmail)}</strong> ran the free scan on
      <a href="${escapeHtml(data.url)}">${escapeHtml(data.url)}</a> and unlocked the full result.</p>
      <p>Score: <strong>${data.overallScore}/100</strong><br>
      Findings: ${data.totalViolations} (${data.criticalCount} critical, ${data.seriousCount} serious)</p>
      <p style="margin-bottom:4px">Most severe findings:</p>
      <ol style="margin-top:0">${findings.map((finding) => `<li>${escapeHtml(finding)}</li>`).join('')}</ol>
      <p><a href="${escapeHtml(admin.url)}">${escapeHtml(admin.label)}</a></p>
      <p>${escapeHtml(admin.note)} Reply to this email to answer them directly.</p>
    </div>`

  return run('inbound_scan_lead', () =>
    deliverEmail({
      to: data.to,
      subject,
      html,
      text,
      replyTo: data.leadEmail,
      idempotencyKey: `inbound-scan/${data.scanId}/${textKeyPart(subject, text)}`,
      emailType: 'inbound_scan_lead',
    })
  )
}
