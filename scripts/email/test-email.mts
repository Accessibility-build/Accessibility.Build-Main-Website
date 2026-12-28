/**
 * Pure checks for the email layer: unsubscribe tokens and template rendering.
 * No database, no network, no email is sent.
 *
 * Run: npx tsx --tsconfig tsconfig.json scripts/email/test-email.mts
 *
 * Assertions compare strings, numbers and booleans only.
 */
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { company, registeredBusinessAddress } from '../../lib/company'
import {
  renderEnquiryAcknowledgementEmail,
  renderMarketingCampaignEmail,
  renderNewsletterConfirmEmail,
  renderNewsletterWelcomeEmail,
  renderOwnerAlertEmail,
  renderProspectOutreachEmail,
  renderPurchaseConfirmationEmail,
  renderRefundNotificationEmail,
  renderScanReportLinkEmail,
  renderServicesIntroEmail,
  renderWelcomeEmail,
} from '../../lib/email/templates'
import { MARKETING_EMAIL_TYPES, type EmailType } from '../../lib/email/types'
import {
  UNSUBSCRIBE_LINK_MAX_AGE_DAYS,
  buildUnsubscribeLinks,
  canSignUnsubscribeLinks,
  createUnsubscribeToken,
  listUnsubscribeHeaders,
  maskEmailAddress,
  verifyUnsubscribeToken,
} from '../../lib/email/unsubscribe-token'

const SECRET = 'test-secret-used-only-by-scripts-email-test'
const DAY_MS = 86_400_000

process.env.EMAIL_UNSUBSCRIBE_SECRET = SECRET
process.env.NEXT_PUBLIC_APP_URL = 'https://accessibility.build'

let passed = 0
function check(name: string, fn: () => void) {
  fn()
  passed += 1
  console.log(`ok  ${name}`)
}

/** The status of a token, as a plain string. */
function statusOf(token: unknown, now?: Date): string {
  return verifyUnsubscribeToken(token, now).status
}

/** Replaces one character of a token part with a different one. */
function corrupt(token: string, part: number): string {
  const parts = token.split('.')
  const value = parts[part]
  const middle = Math.floor(value.length / 2)
  parts[part] = value.slice(0, middle) + (value[middle] === 'A' ? 'B' : 'A') + value.slice(middle + 1)
  return parts.join('.')
}

// ---------------------------------------------------------------- tokens

const issuedOn = new Date('2026-12-13T10:00:00Z')
const address = 'reader@example.com'

check('a token round-trips the address and purpose', () => {
  const token = createUnsubscribeToken('  Reader@Example.COM ', 'marketing', issuedOn)
  assert.equal(typeof token, 'string')
  const result = verifyUnsubscribeToken(token, issuedOn)
  assert.equal(result.status, 'ok')
  assert.equal(result.status === 'ok' ? result.email : '', address)
  assert.equal(result.status === 'ok' ? result.purpose : '', 'marketing')
  assert.equal(result.status === 'ok' ? result.issuedAt.toISOString() : '', '2026-12-13T00:00:00.000Z')
})

check('the same address and day give the same token, so a retried send is byte-identical', () => {
  const first = createUnsubscribeToken(address, 'marketing', issuedOn)
  const laterThatDay = createUnsubscribeToken(address, 'marketing', new Date('2026-12-13T23:59:00Z'))
  const nextDay = createUnsubscribeToken(address, 'marketing', new Date('2026-12-14T00:01:00Z'))
  const someoneElse = createUnsubscribeToken('other@example.com', 'marketing', issuedOn)
  assert.equal(first === laterThatDay, true)
  assert.equal(first === nextDay, false)
  assert.equal(first === someoneElse, false)
})

check('the address cannot be read out of the token', () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn) ?? ''
  assert.equal(token.includes('reader'), false)
  assert.equal(token.includes(Buffer.from(address).toString('base64url')), false)
  assert.equal(token.includes(Buffer.from(address).toString('base64').replace(/=+$/, '')), false)
  assert.equal(/^[A-Za-z0-9._-]+$/.test(token), true, 'token is URL-safe')
})

check('a tampered token is invalid', () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn) ?? ''
  const other = createUnsubscribeToken('other@example.com', 'marketing', issuedOn) ?? ''
  const [version, blob, signature] = token.split('.')
  const [, otherBlob] = other.split('.')

  assert.equal(statusOf(corrupt(token, 1), issuedOn), 'invalid', 'contents changed')
  assert.equal(statusOf(corrupt(token, 2), issuedOn), 'invalid', 'signature changed')
  assert.equal(statusOf(`${version}.${otherBlob}.${signature}`, issuedOn), 'invalid', 'contents swapped for another address')
  assert.equal(statusOf(`u2.${blob}.${signature}`, issuedOn), 'invalid', 'version changed')
  assert.equal(statusOf(`${version}.${blob}`, issuedOn), 'invalid', 'signature removed')
  assert.equal(statusOf(token.slice(0, -4), issuedOn), 'invalid', 'truncated')
  assert.equal(statusOf(`${token}.extra`, issuedOn), 'invalid', 'extra part')
  assert.equal(statusOf('x'.repeat(5000), issuedOn), 'invalid', 'oversized')
  assert.equal(statusOf('not-a-token', issuedOn), 'invalid')
})

check('a missing token is reported as missing', () => {
  assert.equal(statusOf(undefined), 'missing')
  assert.equal(statusOf(null), 'missing')
  assert.equal(statusOf(''), 'missing')
  assert.equal(statusOf(42), 'missing')
})

check('a token signed with another secret is invalid', () => {
  process.env.EMAIL_UNSUBSCRIBE_SECRET = 'a-different-secret'
  const foreign = createUnsubscribeToken(address, 'marketing', issuedOn)
  process.env.EMAIL_UNSUBSCRIBE_SECRET = SECRET
  assert.equal(statusOf(foreign, issuedOn), 'invalid')
})

check(`a token works for ${UNSUBSCRIBE_LINK_MAX_AGE_DAYS} days and then expires`, () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn)
  const lastDay = new Date(issuedOn.getTime() + UNSUBSCRIBE_LINK_MAX_AGE_DAYS * DAY_MS)
  const dayAfter = new Date(lastDay.getTime() + DAY_MS)
  assert.equal(statusOf(token, lastDay), 'ok')
  assert.equal(statusOf(token, dayAfter), 'expired')
  assert.equal(statusOf(token, new Date(issuedOn.getTime() + 3650 * DAY_MS)), 'expired')
})

check('an expired token that was also altered is invalid, not expired', () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn) ?? ''
  const muchLater = new Date(issuedOn.getTime() + 500 * DAY_MS)
  assert.equal(statusOf(corrupt(token, 1), muchLater), 'invalid')
})

check('a token dated in the future is invalid', () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn)
  assert.equal(statusOf(token, new Date(issuedOn.getTime() - DAY_MS)), 'ok', 'one day of clock slack')
  assert.equal(statusOf(token, new Date(issuedOn.getTime() - 3 * DAY_MS)), 'invalid')
})

check('an unusable address gets no token', () => {
  assert.equal(createUnsubscribeToken('', 'marketing', issuedOn), null)
  assert.equal(createUnsubscribeToken('not-an-address', 'marketing', issuedOn), null)
  assert.equal(createUnsubscribeToken('two words@example.com', 'marketing', issuedOn), null)
})

check('without a signing secret nothing is signed and nothing verifies', () => {
  const token = createUnsubscribeToken(address, 'marketing', issuedOn)
  const saved = {
    unsubscribe: process.env.EMAIL_UNSUBSCRIBE_SECRET,
    form: process.env.NEWSLETTER_FORM_SECRET,
    clerk: process.env.CLERK_SECRET_KEY,
  }
  const realError = console.error
  delete process.env.EMAIL_UNSUBSCRIBE_SECRET
  delete process.env.NEWSLETTER_FORM_SECRET
  delete process.env.CLERK_SECRET_KEY
  console.error = () => {}
  try {
    assert.equal(canSignUnsubscribeLinks(), false)
    assert.equal(createUnsubscribeToken(address, 'marketing', issuedOn), null)
    assert.equal(buildUnsubscribeLinks(address, 'marketing', issuedOn) === null, true)
    assert.equal(statusOf(token, issuedOn), 'invalid')
  } finally {
    console.error = realError
    if (saved.unsubscribe !== undefined) process.env.EMAIL_UNSUBSCRIBE_SECRET = saved.unsubscribe
    if (saved.form !== undefined) process.env.NEWSLETTER_FORM_SECRET = saved.form
    if (saved.clerk !== undefined) process.env.CLERK_SECRET_KEY = saved.clerk
  }
  assert.equal(canSignUnsubscribeLinks(), true)
})

const links = buildUnsubscribeLinks(address, 'marketing', issuedOn)
assert.equal(links === null, false)
const pageUrl = links?.pageUrl ?? ''
const oneClickUrl = links?.oneClickUrl ?? ''

check('the links point at the page and at the one-click endpoint, with the same token', () => {
  assert.equal(pageUrl.startsWith('https://accessibility.build/unsubscribe?token='), true)
  assert.equal(oneClickUrl.startsWith('https://accessibility.build/api/unsubscribe?token='), true)
  assert.equal(new URL(pageUrl).searchParams.get('token'), links?.token ?? '')
  assert.equal(new URL(oneClickUrl).searchParams.get('token'), links?.token ?? '')
  assert.equal(statusOf(new URL(pageUrl).searchParams.get('token'), issuedOn), 'ok')
})

check('the List-Unsubscribe headers follow RFC 8058', () => {
  const headers = listUnsubscribeHeaders(oneClickUrl)
  assert.equal(headers['List-Unsubscribe'], `<${oneClickUrl}>`)
  assert.equal(headers['List-Unsubscribe-Post'], 'List-Unsubscribe=One-Click')
  assert.equal(Object.keys(headers).length, 2)
})

check('addresses are masked for display', () => {
  assert.equal(maskEmailAddress('khushwant@example.com'), 'kh***@example.com')
  assert.equal(maskEmailAddress('ab@example.com'), 'a***@example.com')
  assert.equal(maskEmailAddress('a@example.com'), 'a***@example.com')
  assert.equal(maskEmailAddress('nonsense'), '***')
})

// ------------------------------------------------------------- templates

type Sample = { type: EmailType | 'prospect_outreach'; subject: string; html: string; text: string }

const samples: Sample[] = [
  { type: 'welcome', text: '', ...renderWelcomeEmail({ firstName: 'Asha', credits: 100 }) },
  { type: 'services_intro', text: '', ...renderServicesIntroEmail({ firstName: 'Asha', unsubscribeUrl: pageUrl }) },
  { type: 'newsletter_welcome', text: '', ...renderNewsletterWelcomeEmail({ unsubscribeUrl: pageUrl }) },
  {
    type: 'newsletter_confirm',
    text: '',
    ...renderNewsletterConfirmEmail({ confirmUrl: 'https://accessibility.build/newsletter/confirm?token=abc' }),
  },
  {
    type: 'marketing_campaign',
    text: '',
    ...renderMarketingCampaignEmail({
      subject: 'A new study of government PDFs',
      firstName: 'Asha',
      preheader: 'What 1,000 documents showed',
      heading: 'A new study of government PDFs',
      body: 'First paragraph.\n\nSecond paragraph with <script>alert(1)</script> in it.',
      ctaLabel: 'Read the study',
      ctaUrl: 'https://accessibility.build/research/government-pdf-accessibility-2026',
      unsubscribeUrl: pageUrl,
    }),
  },
  {
    type: 'purchase_confirmation',
    text: '',
    ...renderPurchaseConfirmationEmail({
      firstName: 'Asha',
      orderId: 'order_123',
      packName: 'Starter',
      credits: 50,
      amountFormatted: '$4.99',
      newBalance: 150,
    }),
  },
  {
    type: 'refund_notification',
    text: '',
    ...renderRefundNotificationEmail({
      firstName: 'Asha',
      orderId: 'order_123',
      packName: 'Starter',
      creditsReversed: 50,
      refundAmountFormatted: '$4.99',
      remainingBalance: 100,
    }),
  },
  { type: 'enquiry_acknowledgement', ...renderEnquiryAcknowledgementEmail({ name: 'Asha', topic: 'an accessibility audit' }) },
  {
    type: 'scan_report_link',
    ...renderScanReportLinkEmail({
      domain: 'example.com',
      reportUrl: 'https://accessibility.build/tools/url-accessibility-auditor?scan=abc',
      findingCount: 12,
    }),
  },
  { type: 'owner_alert', html: '', ...renderOwnerAlertEmail({ subject: 'Dodo webhook failed', lines: ['Order order_123', 'Signature check failed'] }) },
  {
    type: 'prospect_outreach',
    ...renderProspectOutreachEmail({ subject: 'Two things on your checkout', body: 'Hello,\n\nA short note.\n\nKhushwant' }),
  },
]

const marketingTypes: readonly string[] = MARKETING_EMAIL_TYPES

check('every marketing type has a sample in this test', () => {
  for (const type of MARKETING_EMAIL_TYPES) {
    assert.equal(samples.some((sample) => sample.type === type), true, `no sample for ${type}`)
  }
  assert.equal(MARKETING_EMAIL_TYPES.length, 3)
})

check('every marketing email carries the unsubscribe link, a clear label and the postal address', () => {
  for (const sample of samples.filter((candidate) => marketingTypes.includes(candidate.type))) {
    assert.equal(sample.html.includes(`href="${pageUrl}"`), true, `${sample.type}: unsubscribe link missing`)
    assert.equal(
      sample.html.includes('Unsubscribe from Accessibility.build email</a>'),
      true,
      `${sample.type}: unsubscribe link text missing`
    )
    assert.equal(sample.html.includes(registeredBusinessAddress), true, `${sample.type}: postal address missing`)
    assert.equal(sample.html.includes('You are getting this email because'), true, `${sample.type}: reason missing`)
  }
})

check('no transactional email carries an unsubscribe link or mentions unsubscribing', () => {
  const transactional = samples.filter((candidate) => !marketingTypes.includes(candidate.type))
  assert.equal(transactional.length, samples.length - MARKETING_EMAIL_TYPES.length)
  for (const sample of transactional) {
    const everything = `${sample.subject}\n${sample.html}\n${sample.text}`.toLowerCase()
    assert.equal(everything.includes('/unsubscribe'), false, `${sample.type}: has an unsubscribe URL`)
    assert.equal(everything.includes('unsubscribe'), false, `${sample.type}: mentions unsubscribe`)
    assert.equal(everything.includes(pageUrl.toLowerCase()), false, `${sample.type}: has the unsubscribe URL`)
  }
})

// Built from its code point so this file does not contain the character it bans.
const EM_DASHES = [String.fromCharCode(0x2014), '&mdash;', '&#8212;', '&#x2014;', '&#X2014;']

check('no rendered subject, HTML or text contains an em dash', () => {
  for (const sample of samples) {
    for (const dash of EM_DASHES) {
      assert.equal(sample.subject.includes(dash), false, `${sample.type}: em dash in subject`)
      assert.equal(sample.html.includes(dash), false, `${sample.type}: em dash in HTML`)
      assert.equal(sample.text.includes(dash), false, `${sample.type}: em dash in text`)
    }
  }
})

check('no source file in lib/email contains an em dash', () => {
  // "the CPACC Crash Course", but "Accessible Design for Designers": the name goes through named(), which knows.
  const courseEmails = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../lib/email/course-emails.ts'), 'utf8')
  assert.doesNotMatch(courseEmails.replace(/^const named = .*$/m, ''), /\bthe \$\{(esc\()?course\.title\)?\}(?! (final )?exam)/)
  const emailDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../lib/email')
  const files = readdirSync(emailDir).filter((name) => name.endsWith('.ts'))
  assert.equal(files.length >= 6, true, 'lib/email was not found')
  for (const name of files) {
    const source = readFileSync(path.join(emailDir, name), 'utf8')
    for (const dash of EM_DASHES) {
      assert.equal(source.includes(dash), false, `${name}: contains ${JSON.stringify(dash)}`)
    }
  }
})

check('every email is a complete document in English with a subject', () => {
  for (const sample of samples) {
    assert.equal(sample.subject.trim().length > 0, true, `${sample.type}: empty subject`)
    assert.equal(/[\r\n]/.test(sample.subject), false, `${sample.type}: line break in subject`)
    if (!sample.html) continue
    assert.equal(sample.html.startsWith('<!DOCTYPE html>'), true, `${sample.type}: no doctype`)
    assert.equal(sample.html.includes('<html lang="en">'), true, `${sample.type}: no lang`)
    assert.equal(/<img\b/i.test(sample.html), false, `${sample.type}: uses an image where text is expected`)
    assert.equal(/>\s*(click here|here|read more|learn more)\s*<\/a>/i.test(sample.html), false, `${sample.type}: vague link text`)
  }
})

check('values that come from people are escaped', () => {
  const hostile = '<img src=x onerror=alert(1)>'
  const rendered = [
    renderWelcomeEmail({ firstName: hostile, credits: 100 }).html,
    renderServicesIntroEmail({ firstName: hostile, unsubscribeUrl: pageUrl }).html,
    renderNewsletterWelcomeEmail({ firstName: hostile, unsubscribeUrl: pageUrl }).html,
    renderMarketingCampaignEmail({ subject: hostile, firstName: hostile, body: hostile, unsubscribeUrl: pageUrl }).html,
    renderPurchaseConfirmationEmail({ firstName: hostile, orderId: hostile, packName: hostile, credits: 1, amountFormatted: hostile, newBalance: 1 }).html,
    renderRefundNotificationEmail({ firstName: hostile, orderId: hostile, packName: hostile, creditsReversed: 1, refundAmountFormatted: hostile, remainingBalance: 1 }).html,
    renderEnquiryAcknowledgementEmail({ name: hostile, topic: hostile }).html,
    renderScanReportLinkEmail({ domain: hostile, reportUrl: 'https://accessibility.build/r?a="><b>', findingCount: 1 }).html,
  ]
  for (const html of rendered) {
    assert.equal(html.includes(hostile), false)
    assert.equal(html.includes('"><b>'), false)
  }
  const campaign = samples.find((sample) => sample.type === 'marketing_campaign')?.html ?? ''
  assert.equal(campaign.includes('<script>'), false)
  assert.equal(campaign.includes('&lt;script&gt;'), true)
})

check('the enquiry acknowledgement states the reply time from company.responseTime and nothing else', () => {
  const replyTime = company.responseTime.charAt(0).toLowerCase() + company.responseTime.slice(1)
  const { subject, html, text } = renderEnquiryAcknowledgementEmail({ name: 'Asha', topic: 'an accessibility audit' })
  assert.equal(subject, 'I have your message')
  assert.equal(text.includes(`I reply ${replyTime}.`), true)
  assert.equal(html.includes(`I reply ${replyTime}.`), true)
  assert.equal(text.includes('Your message about an accessibility audit reached me.'), true)
  assert.equal(/<a\b/i.test(html), false, 'it has no links')
  assert.equal(renderEnquiryAcknowledgementEmail({ name: '', topic: '' }).text.startsWith('Hi,\n\nYour message reached me.'), true)
})

check('the scan report email links to the report and counts findings in plain words', () => {
  const reportUrl = 'https://accessibility.build/tools/url-accessibility-auditor?scan=abc'
  const many = renderScanReportLinkEmail({ domain: 'example.com', reportUrl, findingCount: 12 })
  const one = renderScanReportLinkEmail({ domain: 'example.com', reportUrl, findingCount: 1 })
  const none = renderScanReportLinkEmail({ domain: 'example.com', reportUrl, findingCount: 0 })
  assert.equal(many.subject, 'Your accessibility scan of example.com')
  assert.equal(many.html.includes(`href="${reportUrl}"`), true)
  assert.equal(many.html.includes('Open the full scan result for example.com</a>'), true)
  assert.equal(many.text.includes(reportUrl), true)
  assert.equal(many.text.includes('recorded 12 findings'), true)
  assert.equal(one.text.includes('recorded 1 finding on'), true)
  assert.equal(none.text.includes('recorded no findings'), true)
})

check('the owner alert is plain text only', () => {
  const alert = renderOwnerAlertEmail({ subject: 'Dodo webhook\nfailed', lines: ['Order order_123', '', '', 'Signature check failed'] })
  assert.equal('html' in alert, false)
  assert.equal(alert.subject, '[Accessibility.build] Dodo webhook failed')
  assert.equal(alert.text, 'Order order_123\n\nSignature check failed\n\nSent by the Accessibility.build server.')
  assert.equal(renderOwnerAlertEmail({ subject: '', lines: [] }).text.startsWith('No details were given.'), true)
})

check('the welcome email says how many credits and how to get an answer', () => {
  const { subject, html } = renderWelcomeEmail({ firstName: null, credits: 100 })
  assert.equal(subject, 'Your Accessibility.build account is ready')
  assert.equal(html.includes('<p>Hi,</p>'), true)
  assert.equal(html.includes('<strong>100 free credits</strong>'), true)
  assert.equal(html.includes('reply to this email'), true)
})

check('the services intro has no sign-up greeting and no name in the subject', () => {
  const { subject, html } = renderServicesIntroEmail({ firstName: 'Asha', unsubscribeUrl: pageUrl })
  assert.equal(subject.includes('Asha'), false)
  assert.equal(/welcome/i.test(html), false)
  assert.equal(html.includes('Hi Asha,'), true)
})

console.log(`\n${passed} checks passed`)
