import type { BlockKind } from '../bot/allow'

export type EmailType =
  | 'welcome'
  | 'services_intro'
  | 'newsletter_welcome'
  | 'newsletter_confirm'
  | 'marketing_campaign'
  | 'purchase_confirmation'
  | 'refund_notification'
  | 'enquiry_acknowledgement'
  | 'scan_report_link'
  | 'owner_alert'
  | 'monitor_alert'
  | 'monitor_paused'
  | 'monitor_credits_low'

/**
 * Marketing email carries an unsubscribe link and the List-Unsubscribe
 * headers, and is never sent to an address that unsubscribed. Everything else
 * is transactional: it answers something the recipient did and carries no
 * marketing content.
 */
export const MARKETING_EMAIL_TYPES: readonly EmailType[] = [
  'services_intro',
  'newsletter_welcome',
  'marketing_campaign',
]

export interface EmailRecipient {
  email: string
  firstName?: string | null
  lastName?: string | null
}

export interface WelcomeEmailData {
  type: 'welcome'
  recipient: EmailRecipient
  credits: number
  /** Clerk user id. Keys the send so a redelivered webhook cannot deliver twice. */
  userId?: string
}

export interface PurchaseConfirmationEmailData {
  type: 'purchase_confirmation'
  recipient: EmailRecipient
  orderId: string
  packName: string
  credits: number
  amountFormatted: string
  currency: string
  paymentProvider: 'stripe' | 'razorpay' | 'dodo'
  newBalance: number
}

export interface ServicesIntroEmailData {
  type: 'services_intro'
  recipient: EmailRecipient
}

export interface NewsletterWelcomeEmailData {
  type: 'newsletter_welcome'
  recipient: EmailRecipient
  source: 'footer' | 'blog' | 'other'
  /** Changes per confirmation, so subscribing again later is not treated as a duplicate. */
  nonce?: string
}

export interface NewsletterConfirmEmailData {
  type: 'newsletter_confirm'
  recipient: EmailRecipient
  confirmUrl: string
  /** Changes per request so a resend after the cooldown is not deduplicated. */
  nonce: string
}

export interface MarketingCampaignEmailData {
  type: 'marketing_campaign'
  campaignId: string
  recipient: EmailRecipient
  subject: string
  preheader?: string
  heading?: string
  body: string
  ctaLabel?: string
  ctaUrl?: string
}

export interface RefundNotificationEmailData {
  type: 'refund_notification'
  recipient: EmailRecipient
  orderId: string
  packName: string
  creditsReversed: number
  refundAmountFormatted: string
  currency: string
  remainingBalance: number
}

/** Confirms that a contact form message arrived. */
export interface EnquiryAcknowledgementData {
  to: string
  name: string
  topic: string
  /** The id of the stored enquiry, when there is one. Stops a retried request sending a second copy. */
  reference?: string
}

/** The visitor's own copy of the scan result they unlocked. */
export interface ScanReportLinkData {
  to: string
  domain: string
  reportUrl: string
  findingCount: number
}

/** New problems on a page the account asked us to monitor. */
export interface MonitorAlertData {
  to: string
  firstName?: string | null
  url: string
  monitorId: string
  auditId: string
  problems: { title: string; impact: string; elements: number | null }[]
}

/** Monitoring of a page has stopped and needs its owner. */
export interface MonitorPausedData {
  to: string
  firstName?: string | null
  url: string
  monitorId: string
  reason: 'no_credits' | 'blocked' | 'unreachable' | 'user'
  /** What went wrong, in a sentence the owner can act on. */
  problem: string | null
  /** What is keeping our bot out, when that is the reason. */
  block: BlockKind | null
  /** Out of credits: how many of the account's other pages stopped with this one. */
  others: number
}

/** The account's credits might not last another week of monitoring. */
export interface MonitorCreditsLowData {
  to: string
  firstName?: string | null
  userId: string
  credits: number
  /** The most its pages can use in a week. */
  week: number
  pages: number
}

/** A plain-text note to the owner about a billing or webhook problem. */
export interface OwnerAlertData {
  subject: string
  lines: string[]
}

export type TransactionalEmailData =
  | WelcomeEmailData
  | ServicesIntroEmailData
  | NewsletterWelcomeEmailData
  | NewsletterConfirmEmailData
  | MarketingCampaignEmailData
  | PurchaseConfirmationEmailData
  | RefundNotificationEmailData

export interface EmailSendResult {
  success: boolean
  resendId?: string
  error?: string
  /** Resend's error name, or one of ours such as "email_disabled" or "suppressed". */
  errorCode?: string
  /** True when nothing was sent on purpose: the address unsubscribed or cannot receive mail. */
  skipped?: boolean
}
