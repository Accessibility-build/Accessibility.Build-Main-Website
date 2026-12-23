import { ALLOW_URL, SIGNATURE_NOTE, allowGuides, type BlockKind } from '../bot/allow'
import { company, registeredBusinessAddress } from '../company'

/**
 * Email templates. Pure functions: no database, no network, so
 * scripts/email/test-email.mts can render every one of them.
 *
 * Two kinds of email, kept apart on purpose:
 * - Marketing (services intro, newsletter welcome, campaigns) must be given an
 *   unsubscribeUrl. The footer shows it as a link, with the postal address.
 * - Transactional (account, receipts, confirmations, replies to a request)
 *   never carries an unsubscribe link or any marketing content.
 *
 * Colours are checked against WCAG 2.2 AA (4.5:1 for text) on the background
 * they sit on, links are underlined so colour is not the only cue, and link
 * text says where the link goes.
 */

const SITE = 'https://accessibility.build'
const SENDER_NAME = company.legalOperator
const POSTAL_ADDRESS = `Accessibility Build, ${registeredBusinessAddress}`

/** "Within two business days" becomes "within two business days", for use inside a sentence. */
const REPLY_TIME = company.responseTime.charAt(0).toLowerCase() + company.responseTime.slice(1)

const PREHEADER_STYLE = 'display:none;max-height:0;overflow:hidden;mso-hide:all'

const REASON_ACCOUNT = 'You are getting this email because you have an account on Accessibility.build.'
const REASON_PURCHASE = 'You are getting this email because of a purchase on Accessibility.build.'
const REASON_SUBSCRIBED = 'You are getting this email because you subscribed to Accessibility.build email updates.'
const REASON_CAMPAIGN =
  'You are getting this email because you subscribed to Accessibility.build email updates or have an account.'

/** The same footer in both layouts: why this arrived, how to stop it, and who sent it. */
function unsubscribeFooter(unsubscribeUrl: string): string {
  return `
      <p><a href="${escapeHtml(unsubscribeUrl)}">Unsubscribe from Accessibility.build email</a></p>
      <p>${escapeHtml(POSTAL_ADDRESS)}</p>`
}

function marketingLayout(params: {
  preheader: string
  body: string
  reason: string
  unsubscribeUrl: string
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>Accessibility.build</title>
  <style>
    body { margin: 0; padding: 0; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #e2e8f0; -webkit-text-size-adjust: 100%; }
    .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
    .hero { text-align: center; padding: 32px 24px 24px; }
    .hero h1 { font-size: 26px; font-weight: 700; margin: 0 0 8px; color: #ffffff; line-height: 1.3; }
    .hero .subtitle { font-size: 15px; color: #cbd5e1; margin: 0; }
    .card { background: #1e293b; border-radius: 12px; padding: 28px; margin-bottom: 16px; border: 1px solid #334155; }
    .card-accent { border-left: 3px solid #22c55e; }
    .card h2 { font-size: 17px; font-weight: 600; margin: 0 0 8px; color: #ffffff; }
    .card p { font-size: 15px; line-height: 1.6; margin: 0 0 10px; color: #e2e8f0; }
    .card p:last-child { margin-bottom: 0; }
    .divider { height: 1px; background: #334155; margin: 24px 0; }
    .cta-section { text-align: center; padding: 24px; }
    .cta-section p { font-size: 15px; line-height: 1.6; color: #e2e8f0; margin: 0 0 16px; }
    .cta-btn { display: inline-block; background: #22c55e; color: #052e16; font-size: 15px; font-weight: 700; text-decoration: none; padding: 12px 32px; border-radius: 8px; }
    .footer { text-align: center; padding: 32px 0 0; }
    .footer p { font-size: 13px; line-height: 1.5; color: #cbd5e1; margin: 0 0 6px; }
    a { color: #93c5fd; text-decoration: underline; }
  </style>
</head>
<body>
  <span style="${PREHEADER_STYLE}">${params.preheader}</span>
  <div class="container">
    ${params.body}
    <div class="footer">
      <p>${params.reason}</p>${unsubscribeFooter(params.unsubscribeUrl)}
    </div>
  </div>
</body>
</html>`
}

function emailLayout(params: {
  preheader: string
  body: string
  reason: string
  /** Only for marketing email sent in this layout. */
  unsubscribeUrl?: string
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>Accessibility.build</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f9fafb; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1f2937; -webkit-text-size-adjust: 100%; }
    .container { max-width: 560px; margin: 0 auto; padding: 40px 24px; }
    .card { background: #ffffff; border-radius: 8px; padding: 32px; border: 1px solid #e5e7eb; }
    h1 { font-size: 22px; font-weight: 600; margin: 0 0 16px; color: #111827; }
    p { font-size: 15px; line-height: 1.6; margin: 0 0 12px; color: #374151; }
    .highlight { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; padding: 16px; margin: 16px 0; }
    .highlight strong { color: #166534; }
    .highlight p { margin: 0 0 4px; }
    .highlight p:last-child { margin: 0; }
    .muted { font-size: 13px; color: #4b5563; }
    .footer { text-align: center; padding: 24px 0 0; }
    .footer p { font-size: 13px; line-height: 1.5; color: #4b5563; margin: 0 0 6px; }
    a { color: #1d4ed8; text-decoration: underline; }
  </style>
</head>
<body>
  <span style="${PREHEADER_STYLE}">${params.preheader}</span>
  <div class="container">
    <div class="card">
      ${params.body}
    </div>
    <div class="footer">
      <p>${params.reason}</p>${params.unsubscribeUrl ? unsubscribeFooter(params.unsubscribeUrl) : '\n      <p>Accessibility.build</p>'}
    </div>
  </div>
</body>
</html>`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function greetingFor(firstName?: string | null): string {
  const name = firstName?.trim()
  return name ? `Hi ${escapeHtml(name)},` : 'Hi,'
}

function renderPlainTextAsHtmlParagraphs(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) {
    return ''
  }

  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
    .join('\n')
}

/**
 * Turn a plain-text block into HTML paragraphs, but also make bare URLs and
 * email addresses clickable. Kept local to the outreach template so the
 * account/marketing emails keep their existing, more conservative rendering.
 */
function renderOutreachBodyAsHtml(value: string): string {
  const linkify = (escaped: string): string =>
    escaped
      // Bare web addresses, with or without a scheme. Escaped text means we
      // match on the already-safe string, so no attribute injection is possible.
      .replace(
        /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<]*)?)/gi,
        (match) => {
          const href = match.startsWith('http') ? match : `https://${match}`
          return `<a href="${href}">${match}</a>`
        },
      )
      // Email addresses become mailto links.
      .replace(
        /\b([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})\b/gi,
        (match) => `<a href="mailto:${match}">${match}</a>`,
      )

  const trimmed = value.trim()
  if (!trimmed) return ''

  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${linkify(escapeHtml(block)).replace(/\n/g, '<br />')}</p>`)
    .join('\n')
}

/**
 * A deliberately minimalist, personal-looking outreach email. No logo banner,
 * no card chrome, no marketing footer, no CTA button. It reads like a short
 * note a person typed in their own mail client, which is the whole point of the
 * prospecting method: a designed campaign template would undo the credibility
 * the finding earns. `body` is passed through verbatim (it already carries the
 * signature); only paragraph spacing, link styling, and a single quiet opt-out
 * line are added.
 */
export function renderProspectOutreachEmail(data: {
  subject: string
  body: string
  includeOptOut?: boolean
}): { subject: string; html: string; text: string } {
  const includeOptOut = data.includeOptOut ?? true
  const optOutText = 'If you would rather not hear from me, reply to this note and I will not write again.'

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <title>${escapeHtml(data.subject)}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #ffffff; -webkit-text-size-adjust: 100%; }
    .wrap { max-width: 560px; margin: 0 auto; padding: 32px 24px; }
    .wrap, .wrap p { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.65; color: #1f2937; }
    .wrap p { margin: 0 0 16px; }
    .wrap p:last-of-type { margin-bottom: 0; }
    .wrap a { color: #0f766e; text-decoration: underline; }
    .sig-rule { border: none; border-top: 1px solid #e5e7eb; margin: 28px 0 16px; }
    .optout { font-size: 12px; line-height: 1.5; color: #6b7280; margin: 0; }
    .preheader { display: none; max-height: 0; overflow: hidden; mso-hide: all; }
  </style>
</head>
<body>
  <span class="preheader">${escapeHtml(data.subject)}</span>
  <div class="wrap">
    ${renderOutreachBodyAsHtml(data.body)}
    ${includeOptOut ? `<hr class="sig-rule" />\n    <p class="optout">${escapeHtml(optOutText)}</p>` : ''}
  </div>
</body>
</html>`

  const text = includeOptOut ? `${data.body.trim()}\n\n---\n${optOutText}` : data.body.trim()

  return { subject: data.subject, html, text }
}

export function renderWelcomeEmail(data: {
  firstName?: string | null
  credits: number
}): { subject: string; html: string } {
  const credits = data.credits.toLocaleString('en-US')

  return {
    subject: 'Your Accessibility.build account is ready',
    html: emailLayout({
      preheader: `Your account starts with ${credits} free credits.`,
      reason: REASON_ACCOUNT,
      body: `
        <h1>Your account is ready</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>I am ${escapeHtml(SENDER_NAME)}. I build and run Accessibility.build.</p>
        <div class="highlight">
          <p><strong>${credits} free credits</strong> were added to your account when you signed up.</p>
        </div>
        <p>Credits pay for tools such as the alt text generator and the URL accessibility auditor. The contrast checker, the heading analyzer and the other free tools do not use credits.</p>
        <p><a href="${SITE}/tools">See all the accessibility tools</a></p>
        <p class="muted">If you have a question, reply to this email. I answer ${escapeHtml(REPLY_TIME)}.</p>
      `,
    }),
  }
}

export function renderPurchaseConfirmationEmail(data: {
  firstName?: string | null
  orderId: string
  packName: string
  credits: number
  amountFormatted: string
  newBalance: number
}): { subject: string; html: string } {
  const credits = data.credits.toLocaleString('en-US')
  const packName = escapeHtml(data.packName)

  return {
    subject: `Receipt: ${data.packName} (${credits} credits)`,
    html: emailLayout({
      preheader: `Your payment went through and ${credits} credits are in your account.`,
      reason: REASON_PURCHASE,
      body: `
        <h1>Purchase confirmed</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>Your payment went through and the credits are in your account.</p>
        <div class="highlight">
          <p><strong>${packName}</strong></p>
          <p>Credits: <strong>${credits}</strong></p>
          <p>Amount: <strong>${escapeHtml(data.amountFormatted)}</strong></p>
          <p>New balance: <strong>${data.newBalance.toLocaleString('en-US')} credits</strong></p>
        </div>
        <p class="muted">Order ID: ${escapeHtml(data.orderId)}</p>
        <p>Your purchase history is in the <a href="${SITE}/billing/manage">billing center</a>.</p>
      `,
    }),
  }
}

export function renderRefundNotificationEmail(data: {
  firstName?: string | null
  orderId: string
  packName: string
  creditsReversed: number
  refundAmountFormatted: string
  remainingBalance: number
}): { subject: string; html: string } {
  const packName = escapeHtml(data.packName)
  const amount = escapeHtml(data.refundAmountFormatted)

  return {
    subject: `Refund processed: ${data.packName}`,
    html: emailLayout({
      preheader: `A refund of ${amount} is on its way to your original payment method.`,
      reason: REASON_PURCHASE,
      body: `
        <h1>Refund processed</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>Your purchase has been refunded and the credits from it have been taken off your balance.</p>
        <div class="highlight">
          <p><strong>${packName}</strong></p>
          <p>Credits reversed: <strong>${data.creditsReversed.toLocaleString('en-US')}</strong></p>
          <p>Refund amount: <strong>${amount}</strong></p>
          <p>Remaining balance: <strong>${data.remainingBalance.toLocaleString('en-US')} credits</strong></p>
        </div>
        <p class="muted">Order ID: ${escapeHtml(data.orderId)}</p>
        <p>The money goes back to your original payment method. The <a href="${SITE}/refund">refund policy</a> gives the timing. If something looks wrong, <a href="${SITE}/contact">write to me through the contact page</a>.</p>
      `,
    }),
  }
}

/**
 * The services the practice takes on, in the founder's own words. Used only
 * by the services intro, which is a marketing email: it is never sent on
 * sign-up, only to people who can receive marketing (see sendServicesIntroEmail).
 */
const SERVICES_INTRO_ITEMS: ReadonlyArray<{ title: string; text: string }> = [
  {
    title: 'Accessibility audits',
    text: 'I test an agreed sample of pages against WCAG by hand and with automated tools. Each finding has steps to reproduce it, who it affects, the criterion it fails and how to fix it. The report says what was not tested.',
  },
  {
    title: 'Remediation',
    text: 'Code-level fixes for the findings we agree on: semantics, focus, forms, interaction patterns, content and reusable components, in the technologies named in the scope.',
  },
  {
    title: 'Team training',
    text: 'Hands-on workshops for design, engineering, QA, content and product teams, with examples and materials matched to the learning goals we agree.',
  },
  {
    title: 'Design reviews',
    text: 'I review agreed wireframes, mockups, components and design-system patterns before they are built, and return annotated findings with practical alternatives.',
  },
  {
    title: 'User testing with disabled people',
    text: 'When it is in scope, I recruit and support disabled participants: the tasks, consent, accommodations, observation and a written synthesis of what they found.',
  },
  {
    title: 'Statements, ACRs and VPATs',
    text: 'Accessibility statements, remediation plans, and ACR or VPAT&reg; support, each based on documented evidence and stating its limitations.',
  },
]

export function renderServicesIntroEmail(data: {
  firstName?: string | null
  unsubscribeUrl: string
}): { subject: string; html: string } {
  const services = SERVICES_INTRO_ITEMS.map(
    (service) => `
    <div class="card">
      <h2>${service.title}</h2>
      <p>${service.text}</p>
    </div>`
  ).join('\n')

  return {
    subject: 'The accessibility work I take on, and how I scope it',
    html: marketingLayout({
      preheader: 'Audits, remediation, training and documentation, each with a written scope and price.',
      reason: REASON_CAMPAIGN,
      unsubscribeUrl: data.unsubscribeUrl,
      body: `
    <div class="hero">
      <h1>The work I take on beyond the tools</h1>
      <p class="subtitle">Audits, remediation, training and documentation.</p>
    </div>

    <div class="card card-accent">
      <p>${greetingFor(data.firstName)}</p>
      <p>I am ${escapeHtml(SENDER_NAME)}. I run Accessibility.build and I lead every client engagement myself.</p>
      <p>Each one starts with a written scope: the pages or screens sampled, the standard, the test environments, the deliverables, the limitations, the schedule and the price.</p>
      <p>This is the work you can commission:</p>
    </div>
${services}

    <div class="divider"></div>

    <div class="cta-section">
      <p>Tell me the product, the workflows that matter most, the standard you need to meet and your deadline. I reply ${escapeHtml(REPLY_TIME)} with a scoped recommendation.</p>
      <a href="${SITE}/contact" class="cta-btn">Send me a project enquiry</a>
    </div>

    <div class="card">
      <p>${escapeHtml(SENDER_NAME)}, founder of Accessibility.build. <a href="${SITE}/authors/khushwant-parihar">Read my professional profile</a></p>
    </div>
      `,
    }),
  }
}

export function renderNewsletterWelcomeEmail(data: {
  firstName?: string | null
  unsubscribeUrl: string
}): { subject: string; html: string } {
  return {
    subject: 'You are subscribed to Accessibility.build updates',
    html: emailLayout({
      preheader: 'Your subscription is confirmed. Here is what I send and how to stop it.',
      reason: REASON_SUBSCRIBED,
      unsubscribeUrl: data.unsubscribeUrl,
      body: `
        <h1>You are subscribed</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>Thanks for confirming your address. I am ${escapeHtml(SENDER_NAME)} and I run Accessibility.build.</p>
        <p>I send an email when there is something new worth your time: a piece of original research, a change to WCAG or to accessibility law, or a new tool or guide on the site. There is no fixed schedule.</p>
        <p>Until then, the <a href="${SITE}/research">research reports</a> and the <a href="${SITE}/blog">blog</a> have what I have published so far.</p>
        <p class="muted">The footer of this email, and of every one that follows, has an unsubscribe link.</p>
      `,
    }),
  }
}

export function renderNewsletterConfirmEmail(data: {
  confirmUrl: string
}): { subject: string; html: string } {
  const url = escapeHtml(data.confirmUrl)

  return {
    subject: 'Confirm your Accessibility.build subscription',
    html: emailLayout({
      preheader: 'Confirm your address to start getting updates. If you did not ask for this, ignore it.',
      reason: 'You are getting this email because this address was entered in the newsletter form on Accessibility.build.',
      body: `
        <h1>Confirm your subscription</h1>
        <p>Someone, hopefully you, entered this address in the newsletter form on Accessibility.build.</p>
        <p><a href="${url}">Confirm my subscription</a></p>
        <p>The link works for seven days. If you did not ask for this, ignore this email and you will not be added to the list.</p>
      `,
    }),
  }
}

export function renderMarketingCampaignEmail(data: {
  subject: string
  firstName?: string | null
  preheader?: string
  heading?: string
  body: string
  ctaLabel?: string
  ctaUrl?: string
  unsubscribeUrl: string
}): { subject: string; html: string } {
  const heading = data.heading?.trim() || data.subject
  const bodyHtml = renderPlainTextAsHtmlParagraphs(data.body)
  const preheader = data.preheader?.trim() || data.subject
  const ctaHtml =
    data.ctaLabel && data.ctaUrl
      ? `
    <div class="divider"></div>
    <div class="cta-section">
      <a href="${escapeHtml(data.ctaUrl)}" class="cta-btn">${escapeHtml(data.ctaLabel)}</a>
    </div>
      `
      : ''

  return {
    subject: data.subject,
    html: marketingLayout({
      preheader: escapeHtml(preheader),
      reason: REASON_CAMPAIGN,
      unsubscribeUrl: data.unsubscribeUrl,
      body: `
    <div class="hero">
      <h1>${escapeHtml(heading)}</h1>
      <p class="subtitle">From ${escapeHtml(SENDER_NAME)} at Accessibility.build</p>
    </div>

    <div class="card card-accent">
      <p>${greetingFor(data.firstName)}</p>
      ${bodyHtml}
    </div>
    ${ctaHtml}
      `,
    }),
  }
}

/**
 * Confirms that a contact form message arrived and says when to expect a
 * reply. Nothing else: no pitch, no links.
 */
export function renderEnquiryAcknowledgementEmail(data: {
  name: string
  topic: string
}): { subject: string; html: string; text: string } {
  const name = data.name.trim()
  const topic = data.topic.trim()
  const greeting = name ? `Hi ${name},` : 'Hi,'
  const arrived = topic ? `Your message about ${topic} reached me.` : 'Your message reached me.'
  const reply = `I reply ${REPLY_TIME}.`

  return {
    subject: 'I have your message',
    html: emailLayout({
      preheader: `${escapeHtml(arrived)} ${escapeHtml(reply)}`,
      reason: 'You are getting this email because you sent a message through Accessibility.build.',
      body: `
        <h1>I have your message</h1>
        <p>${escapeHtml(greeting)}</p>
        <p>${escapeHtml(arrived)}</p>
        <p>${escapeHtml(reply)}</p>
        <p>${escapeHtml(SENDER_NAME)}<br />Accessibility.build</p>
      `,
    }),
    text: [greeting, '', arrived, reply, '', SENDER_NAME, 'Accessibility.build'].join('\n'),
  }
}

/** The visitor's own copy of the scan result they unlocked with their email address. */
export function renderScanReportLinkEmail(data: {
  domain: string
  reportUrl: string
  findingCount: number
}): { subject: string; html: string; text: string } {
  const domain = data.domain.trim()
  const count = Math.max(0, Math.trunc(data.findingCount))
  const found =
    count === 0
      ? 'The scan recorded no findings on that page.'
      : `The scan recorded ${count.toLocaleString('en-US')} ${count === 1 ? 'finding' : 'findings'} on that page.`
  const limits =
    'An automated scan checks only part of WCAG, so this result does not show that the page is free of barriers.'
  // The same two things the unlock form says before the address is entered.
  const noList = 'I read each scan request myself and may reply once with a short fix plan. I have not added your address to a newsletter.'

  return {
    subject: `Your accessibility scan of ${domain}`,
    html: emailLayout({
      preheader: escapeHtml(found),
      reason: 'You are getting this email because you entered this address to see a full scan result on Accessibility.build.',
      body: `
        <h1>Your scan of ${escapeHtml(domain)}</h1>
        <p>You asked for every finding from the free accessibility scan of ${escapeHtml(domain)}. ${escapeHtml(found)}</p>
        <p><a href="${escapeHtml(data.reportUrl)}">Open the full scan result for ${escapeHtml(domain)}</a></p>
        <p>${escapeHtml(limits)}</p>
        <p class="muted">${escapeHtml(noList)}</p>
        <p>${escapeHtml(SENDER_NAME)}<br />Accessibility.build</p>
      `,
    }),
    text: [
      `You asked for every finding from the free accessibility scan of ${domain}. ${found}`,
      '',
      `Open the full scan result: ${data.reportUrl}`,
      '',
      limits,
      noList,
      '',
      SENDER_NAME,
      'Accessibility.build',
    ].join('\n'),
  }
}

const REASON_MONITORING = 'You are getting this email because you turned on monitoring for this page on Accessibility.build.'

/** "example.com/checkout": short enough for a subject line, and never a clickable address there. */
function pageName(url: string): string {
  try {
    const { hostname, pathname } = new URL(url)
    const name = `${hostname.replace(/^www\./, '')}${pathname === '/' ? '' : pathname}`
    return name.length > 60 ? `${name.slice(0, 57)}...` : name
  } catch {
    return 'your page'
  }
}

/** New critical or serious problems on a monitored page, seen in two audits in a row. */
export function renderMonitorAlertEmail(data: {
  firstName?: string | null
  url: string
  reportUrl: string
  manageUrl: string
  problems: { title: string; impact: string; elements: number | null }[]
}): { subject: string; html: string; text: string } {
  const page = pageName(data.url)
  const total = data.problems.length
  const heading = total === 1 ? '1 new problem' : `${total} new problems`
  const shown = data.problems.slice(0, 10)
  const more = total - shown.length
  const detail = (problem: { impact: string; elements: number | null }) => {
    const impact = problem.impact.charAt(0).toUpperCase() + problem.impact.slice(1)
    return problem.elements ? `${impact}, on ${problem.elements.toLocaleString('en-US')} ${problem.elements === 1 ? 'element' : 'elements'}` : impact
  }
  const intro = `We found ${total === 1 ? 'a new problem' : 'new problems'} on ${page}. We checked twice, about half an hour apart, and saw ${total === 1 ? 'it' : 'them'} both times.`
  const limits = 'We email you only about new critical and serious problems. Automated checks cover part of WCAG, so no email does not mean the page is free of barriers.'

  return {
    subject: `${heading.charAt(0).toUpperCase()}${heading.slice(1)} on ${page}`,
    html: emailLayout({
      preheader: escapeHtml(shown.map((problem) => problem.title).join('. ').slice(0, 140)),
      reason: REASON_MONITORING,
      body: `
        <h1>${escapeHtml(heading)} on ${escapeHtml(page)}</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>${escapeHtml(intro)}</p>
        <ul style="margin:0 0 16px;padding-left:20px;color:#374151;font-size:15px;line-height:1.6">
          ${shown.map((problem) => `<li style="margin-bottom:8px"><strong>${escapeHtml(problem.title)}</strong><br />${escapeHtml(detail(problem))}</li>`).join('\n          ')}
        </ul>
        ${more > 0 ? `<p>And ${more} more in the report.</p>` : ''}
        <p><a href="${escapeHtml(data.reportUrl)}">Open the report to see where and how to fix ${total === 1 ? 'it' : 'them'}</a> (you may need to sign in).</p>
        <p class="muted">${escapeHtml(limits)}</p>
        <p class="muted"><a href="${escapeHtml(data.manageUrl)}">Change or stop monitoring</a></p>
      `,
    }),
    text: [
      data.firstName?.trim() ? `Hi ${data.firstName.trim()},` : 'Hi,',
      '',
      intro,
      '',
      ...shown.map((problem) => `- ${problem.title} (${detail(problem)})`),
      ...(more > 0 ? [`And ${more} more in the report.`] : []),
      '',
      `Open the report (you may need to sign in): ${data.reportUrl}`,
      '',
      limits,
      `Change or stop monitoring: ${data.manageUrl}`,
      '',
      'Accessibility.build',
    ].join('\n'),
  }
}

/** Monitoring stopped by itself. Says why and what turns it back on, with the steps when a site keeps our bot out. */
export function renderMonitorPausedEmail(data: {
  firstName?: string | null
  url: string
  manageUrl: string
  reason: 'no_credits' | 'blocked' | 'unreachable' | 'user'
  problem: string | null
  block?: BlockKind | null
  /** Out of credits: the account's other pages that stopped too, and where to add credits. */
  others?: number
  creditsUrl?: string
}): { subject: string; html: string; text: string } {
  const page = pageName(data.url)
  const others = data.others ?? 0
  const creditsUrl = data.reason === 'no_credits' ? data.creditsUrl : undefined
  const block = data.reason === 'blocked' ? (data.block ?? 'firewall') : null
  const why = {
    no_credits: `Your account did not have enough credits for the next check, so we have paused monitoring${others ? ` of this page and ${others === 1 ? 'your other page' : `your ${others} other pages`}` : ''}.`,
    blocked: `The site is keeping our bot out${block === 'firewall' ? ', and has done so three times in a row' : ''}. We have stopped checking the page.`,
    unreachable: 'We could not check the page three times in a row, so we have paused monitoring.',
    user: 'Monitoring is paused.',
  }[data.reason]
  const next = {
    no_credits: `Add credits, then open the page in your dashboard and press Resume.${others ? ' That turns all of them back on.' : ''}`,
    blocked: 'When that is done, open the page in your dashboard and press Check again.',
    unreachable: 'When the page works again, open it in your dashboard and press Check again.',
    user: 'Open the page in your dashboard and press Resume to start again.',
  }[data.reason]
  const said = (data.reason === 'unreachable' || block) && data.problem ? `What happened at the last check: ${data.problem}` : ''
  const guides = block ? allowGuides(block, data.url) : []
  const elsewhere = 'If someone else runs the site, send them these steps:'
  const list = 'margin:0 0 16px;padding-left:20px;color:#374151;font-size:15px;line-height:1.6'
  const code = 'margin:6px 0 0;padding:10px 12px;border:1px solid #d1d5db;border-radius:6px;background:#f9fafb;color:#111827;font-size:13px;line-height:1.5;white-space:pre-wrap;word-break:break-word'

  return {
    subject: block ? `Monitoring stopped: ${page} is keeping our bot out` : `Monitoring paused for ${page}`,
    html: emailLayout({
      preheader: escapeHtml(why),
      reason: REASON_MONITORING,
      body: `
        <h1>${block ? 'Monitoring stopped' : 'Monitoring paused'} for ${escapeHtml(page)}</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>${escapeHtml(why)}</p>
        ${said ? `<p>${escapeHtml(said)}</p>` : ''}
        ${guides.length ? '<h2 style="margin:24px 0 8px;font-size:18px;color:#111827">How to let our bot in</h2>' : ''}
        ${guides
          .map(
            (guide) => `<h3 style="margin:16px 0 8px;font-size:15px;color:#111827">${escapeHtml(guide.title)}</h3>
        <ol style="${list}">
          ${guide.steps.map((step) => `<li style="margin-bottom:8px">${escapeHtml(step.text)}${step.copy ? `<pre style="${code}">${escapeHtml(step.copy.value)}</pre>` : ''}</li>`).join('\n          ')}
        </ol>`,
          )
          .join('\n        ')}
        ${block === 'firewall' ? `<p class="muted">${escapeHtml(SIGNATURE_NOTE)}</p>` : ''}
        ${block ? `<p>${escapeHtml(elsewhere)} <a href="${ALLOW_URL}">${ALLOW_URL.replace('https://', '')}</a></p>` : ''}
        <p>${escapeHtml(next)}</p>
        ${creditsUrl ? `<p><a href="${escapeHtml(creditsUrl)}">Add credits</a></p>` : ''}
        <p><a href="${escapeHtml(data.manageUrl)}">Open this page in your dashboard</a></p>
      `,
    }),
    text: [
      data.firstName?.trim() ? `Hi ${data.firstName.trim()},` : 'Hi,',
      '',
      why,
      ...(said ? [said] : []),
      ...guides.flatMap((guide) => ['', `${guide.title}:`, ...guide.steps.flatMap((step, index) => [`${index + 1}. ${step.text}`, ...(step.copy ? step.copy.value.split('\n').map((line) => `     ${line}`) : [])])]),
      ...(block === 'firewall' ? ['', SIGNATURE_NOTE] : []),
      ...(block ? ['', `${elsewhere} ${ALLOW_URL}`] : []),
      '',
      next,
      ...(creditsUrl ? [`Add credits: ${creditsUrl}`] : []),
      data.manageUrl,
      '',
      'Accessibility.build',
    ].join('\n'),
  }
}

/** Credits are running low, sent before monitoring has to pause. */
export function renderMonitorCreditsLowEmail(data: {
  firstName?: string | null
  credits: number
  week: number
  pages: number
  creditsUrl: string
  manageUrl: string
}): { subject: string; html: string; text: string } {
  const left = `${data.credits.toLocaleString('en')} ${data.credits === 1 ? 'credit' : 'credits'}`
  const pages = data.pages === 1 ? 'your page' : `your ${data.pages} pages`
  const now = `You have ${left} left. Monitoring ${pages} can use up to ${data.week.toLocaleString('en')} in a week.`
  const then = 'If credits run out, monitoring pauses. To start it again you add credits and press Resume. Your saved reports stay in your account.'

  return {
    subject: `${left} left for page monitoring`,
    html: emailLayout({
      preheader: escapeHtml(now),
      reason: 'You are getting this email because you turned on page monitoring on Accessibility.build.',
      body: `
        <h1>Your credits are running low</h1>
        <p>${greetingFor(data.firstName)}</p>
        <p>${escapeHtml(now)}</p>
        <p>${escapeHtml(then)}</p>
        <p><a href="${escapeHtml(data.creditsUrl)}">Add credits</a></p>
        <p class="muted"><a href="${escapeHtml(data.manageUrl)}">See the pages you monitor</a></p>
      `,
    }),
    text: [
      data.firstName?.trim() ? `Hi ${data.firstName.trim()},` : 'Hi,',
      '',
      now,
      then,
      '',
      `Add credits: ${data.creditsUrl}`,
      `See the pages you monitor: ${data.manageUrl}`,
      '',
      'Accessibility.build',
    ].join('\n'),
  }
}

/** A plain-text note to the owner. Text only, so nothing in a webhook payload can render as markup. */
export function renderOwnerAlertEmail(data: {
  subject: string
  lines: string[]
}): { subject: string; text: string } {
  const subject = data.subject.replace(/\s+/g, ' ').trim() || 'Something needs a look'
  const lines = data.lines.map((line) => line.trimEnd()).filter((line, index, all) => line || all[index - 1])

  return {
    subject: `[Accessibility.build] ${subject}`.slice(0, 200),
    text: [...(lines.length ? lines : ['No details were given.']), '', 'Sent by the Accessibility.build server.'].join('\n'),
  }
}
