/**
 * Rules that stop a campaign going out twice, and that sort newsletter rows
 * into the groups shown on the Marketing screen.
 *
 * Pure: no database and no network. app/api/admin/marketing/route.ts feeds it
 * the audit log rows the route writes after every batch, and
 * scripts/admin/test-admin-users.mts tests it directly.
 */

export const CAMPAIGN_ACTIONS = {
  batch: 'marketing_campaign_batch',
  halted: 'marketing_campaign_halted',
  sent: 'marketing_campaign_sent',
} as const

/** One audit log row of a campaign, reduced to what the decision needs. */
export type CampaignRecord = {
  action: string
  /**
   * The address the campaign had reached when that batch ended. Recipients are
   * processed in address order, so everything up to and including this address
   * is finished. Null when the row holds no readable cursor.
   */
  reachedAfter: string | null
  /** Fingerprint of the audience and content the batch was sent with. Null on rows written before it was recorded. */
  contentHash: string | null
}

export type CampaignRefusalCode = 'campaign_already_sent' | 'campaign_content_changed' | 'batch_already_completed'

export type CampaignBatchDecision =
  | { allow: true }
  | { allow: false; code: CampaignRefusalCode; error: string; reachedAfter: string | null }

/** The furthest address any recorded batch of the campaign got to, or null when nothing is recorded. */
export function furthestReached(records: readonly CampaignRecord[]): string | null {
  let furthest: string | null = null
  for (const record of records) {
    if (record.reachedAfter === null) continue
    if (furthest === null || record.reachedAfter > furthest) furthest = record.reachedAfter
  }
  return furthest
}

/**
 * Should the server send the batch that starts after `startAfter` ('' for the
 * first batch of a campaign)?
 *
 * - A campaign whose last batch is recorded is finished: nothing more is sent under its id.
 * - A campaign id belongs to one audience and one piece of content. A request
 *   that carries the id with something else is refused instead of mixing two emails.
 * - A batch that starts before the point the campaign has already reached has
 *   been sent. This is the double send: the same campaign started again from
 *   the top, or resumed from an old place.
 *
 * A batch that starts exactly where the record ends is the normal next batch.
 * One that starts further on is allowed too: it means an audit row could not be
 * written, and going forward never repeats an address.
 */
export function decideCampaignBatch(input: {
  records: readonly CampaignRecord[]
  startAfter: string
  contentHash: string
}): CampaignBatchDecision {
  const reached = furthestReached(input.records)

  if (input.records.some((record) => record.action === CAMPAIGN_ACTIONS.sent)) {
    return {
      allow: false,
      code: 'campaign_already_sent',
      error: 'This campaign has already been sent in full. Start a new campaign to send another email.',
      reachedAfter: reached,
    }
  }

  if (input.records.some((record) => record.contentHash !== null && record.contentHash !== input.contentHash)) {
    return {
      allow: false,
      code: 'campaign_content_changed',
      error:
        'This campaign was started with a different audience or different content. Resume it unchanged, or start a new campaign.',
      reachedAfter: reached,
    }
  }

  if (reached !== null && input.startAfter < reached) {
    return {
      allow: false,
      code: 'batch_already_completed',
      error:
        'This part of the campaign has already been sent. Resume from where it stopped instead of starting it again.',
      reachedAfter: reached,
    }
  }

  return { allow: true }
}

/**
 * The text a campaign's fingerprint is made from. The route hashes it, so the
 * audit log never stores the email body twice.
 */
export function campaignContentKey(campaign: {
  audience: string
  subject: string
  preheader?: string | null
  heading?: string | null
  body: string
  ctaLabel?: string | null
  ctaUrl?: string | null
  limit?: number | null
}): string {
  return JSON.stringify([
    campaign.audience,
    campaign.subject,
    campaign.preheader ?? '',
    campaign.heading ?? '',
    campaign.body,
    campaign.ctaLabel ?? '',
    campaign.ctaUrl ?? '',
    campaign.limit ?? null,
  ])
}

export type SubscriptionState = 'subscribed' | 'pending' | 'pending_expired' | 'unsubscribed' | 'inactive'

/**
 * Where one email_subscriptions row stands:
 * - unsubscribed: used an unsubscribe link (kept even if they ask to join again, until they confirm);
 * - subscribed: confirmed and active, so newsletter campaigns reach it;
 * - pending: asked to join and has a confirmation link that still works;
 * - pending_expired: asked to join, never confirmed, and the link has run out;
 * - inactive: switched off without ever confirming (for example the bot sign-ups removed in November 2026).
 */
export function classifySubscription(
  row: {
    isActive: boolean
    unsubscribedAt: Date | string | null
    confirmTokenHash: string | null
    confirmSentAt: string | null
  },
  now: Date,
  confirmLinkMaxAgeMs: number
): SubscriptionState {
  if (row.unsubscribedAt) return 'unsubscribed'
  if (row.isActive) return 'subscribed'
  if (!row.confirmTokenHash) return 'inactive'

  const sentAt = row.confirmSentAt ? Date.parse(row.confirmSentAt) : Number.NaN
  if (!Number.isFinite(sentAt)) return 'pending_expired'
  return now.getTime() - sentAt <= confirmLinkMaxAgeMs ? 'pending' : 'pending_expired'
}

export type SubscriptionCounts = Record<SubscriptionState, number>

export function countSubscriptions(
  rows: ReadonlyArray<Parameters<typeof classifySubscription>[0]>,
  now: Date,
  confirmLinkMaxAgeMs: number
): SubscriptionCounts {
  const counts: SubscriptionCounts = { subscribed: 0, pending: 0, pending_expired: 0, unsubscribed: 0, inactive: 0 }
  for (const row of rows) counts[classifySubscription(row, now, confirmLinkMaxAgeMs)] += 1
  return counts
}
