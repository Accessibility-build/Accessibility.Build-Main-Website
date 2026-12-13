import { createHash } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { count, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { canRecordAdminActions, getAdminActionsByDetail, logAdminAction } from '@/lib/admin-utils'
import { db } from '@/lib/db'
import { emailSubscriptions, users } from '@/lib/db/schema'
import { isServiceLevelEmailError, sendMarketingCampaignEmail } from '@/lib/email/service'
import { getEmailFromAddress, isEmailServiceEnabled, isMarketingEmailEnabled } from '@/lib/email/resend'
import { getMarketingSuppressionSet } from '@/lib/email/unsubscribe'
import { CONFIRM_LINK_MAX_AGE_MS } from '@/lib/newsletter/guard'
import {
  CAMPAIGN_ACTIONS,
  campaignContentKey,
  countSubscriptions,
  decideCampaignBatch,
  type CampaignRecord,
} from '@/app/admin/marketing/campaign-rules'

export const maxDuration = 60

/**
 * Campaigns with a batch running in this server instance. A second request for the same
 * campaign is turned away while the first is still sending. Other instances do not share this
 * set: across them, the audit log check below and the email service's own idempotency key
 * (campaign id plus address) are what stop a second copy.
 */
const campaignsInFlight = new Set<string>()

const SYNTHETIC_EMAIL_DOMAIN = '@users.accessibility.build'
// Resend permits ~10 requests/second. Fire a chunk of SEND_CONCURRENCY, then
// pause BATCH_INTERVAL_MS so no one-second window exceeds the limit. A send
// that still comes back rate-limited is retried inside the email service with
// the same idempotency key (1s, 2s, 3s, 4s apart).
const SEND_CONCURRENCY = 8
const BATCH_INTERVAL_MS = 1200

// A campaign is sent in batches, one request per batch, so no request runs
// near the 60 second function limit however long the list is. Each response
// carries a cursor; the next request passes it back and carries on from
// there. BATCH_SIZE recipients take about 8 seconds when nothing is retried.
const BATCH_SIZE = 48
// No new chunk starts after this long. One chunk with every retry used can
// take about 15 seconds, which still finishes inside the limit.
const TIME_BUDGET_MS = 35_000

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const marketingAudienceSchema = z.enum(['active_users', 'newsletter_subscribers', 'all_contacts'])
type MarketingAudience = z.infer<typeof marketingAudienceSchema>

const baseCampaignSchema = z.object({
  subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(160),
  preheader: z.string().trim().max(200).optional(),
  heading: z.string().trim().max(160).optional(),
  body: z.string().trim().min(10, 'Body must be at least 10 characters').max(10000),
  ctaLabel: z.string().trim().max(80).optional(),
  ctaUrl: z.string().trim().url('CTA URL must be a valid URL').max(2048).optional(),
})

const sendCampaignSchema = baseCampaignSchema.extend({
  action: z.literal('send_campaign'),
  audience: marketingAudienceSchema,
  reason: z.string().trim().min(8, 'Reason must be at least 8 characters').max(500),
  limit: z.number().int().min(1).max(5000).optional(),
  // Made in the browser when the composer opens and sent with every batch. The server never
  // mints one: an id per request is what let the same campaign be started, and sent, twice.
  campaignId: z.string().uuid('A campaign id is required. Reload the page and try again.'),
  // From the previous batch's response. Leave it out to start a campaign.
  cursor: z.string().min(1).max(2000).nullish(),
  // The number the admin typed to confirm. Checked on the first batch against the live list.
  expectedRecipients: z.number().int().min(1).max(100000).optional(),
})

/**
 * Where a campaign has got to. Recipients are processed in address order, so
 * "everything after this address" is a stable resume point even if the list
 * changes between batches (someone unsubscribes, someone new signs up). The
 * running totals travel with it so the last batch can report the whole send.
 */
const campaignCursorSchema = z.object({
  after: z.string().max(320),
  processed: z.number().int().min(0),
  sent: z.number().int().min(0),
  skipped: z.number().int().min(0),
  failed: z.number().int().min(0),
})
type CampaignCursor = z.infer<typeof campaignCursorSchema>

const START_CURSOR: CampaignCursor = { after: '', processed: 0, sent: 0, skipped: 0, failed: 0 }

function encodeCursor(cursor: CampaignCursor): string {
  return Buffer.from(JSON.stringify(cursor), 'utf8').toString('base64url')
}

function decodeCursor(raw: string): CampaignCursor | null {
  try {
    const parsed = campaignCursorSchema.safeParse(JSON.parse(Buffer.from(raw, 'base64url').toString('utf8')))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

const sendTestSchema = baseCampaignSchema.extend({
  action: z.literal('send_test'),
  testEmail: z.string().trim().email('Please provide a valid test email'),
  reason: z.string().trim().min(8, 'Reason must be at least 8 characters').max(500).optional(),
})

const marketingRequestSchema = z.discriminatedUnion('action', [sendCampaignSchema, sendTestSchema])

type ActiveUserEmailRow = {
  email: string
  firstName: string | null
  lastName: string | null
}

type NewsletterEmailRow = {
  email: string
}

type MarketingRecipient = {
  email: string
  firstName?: string | null
  lastName?: string | null
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function getConfiguredFromAddress(): string | null {
  try {
    return getEmailFromAddress()
  } catch {
    return null
  }
}

function toRecipientMap(params: {
  audience: MarketingAudience
  activeUsersRows: ActiveUserEmailRow[]
  newsletterRows: NewsletterEmailRow[]
}): Map<string, MarketingRecipient> {
  const recipients = new Map<string, MarketingRecipient>()

  if (params.audience === 'active_users' || params.audience === 'all_contacts') {
    for (const userRow of params.activeUsersRows) {
      const email = normalizeEmail(userRow.email)
      if (!email || email.endsWith(SYNTHETIC_EMAIL_DOMAIN)) {
        continue
      }

      recipients.set(email, {
        email,
        firstName: userRow.firstName,
        lastName: userRow.lastName,
      })
    }
  }

  if (params.audience === 'newsletter_subscribers' || params.audience === 'all_contacts') {
    for (const row of params.newsletterRows) {
      const email = normalizeEmail(row.email)
      if (!email || email.endsWith(SYNTHETIC_EMAIL_DOMAIN)) {
        continue
      }

      if (!recipients.has(email)) {
        recipients.set(email, { email })
      }
    }
  }

  return recipients
}

async function fetchAudienceRows(): Promise<{
  activeUsersRows: ActiveUserEmailRow[]
  newsletterRows: NewsletterEmailRow[]
}> {
  const [activeUsersRows, newsletterRows] = await Promise.all([
    db
      .select({
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .where(eq(users.isActive, true)),
    db
      .select({
        email: emailSubscriptions.email,
      })
      .from(emailSubscriptions)
      .where(eq(emailSubscriptions.isActive, true)),
  ])

  return { activeUsersRows, newsletterRows }
}

/**
 * Where every newsletter row and every account stands, for the Marketing screen: who is
 * subscribed, who asked to join but has not confirmed (double opt-in), who unsubscribed, and how
 * many accounts are inactive or opted out. Counts only; no addresses.
 */
async function fetchAudienceBreakdown() {
  const [subscriptionRows, accountRows] = await Promise.all([
    db
      .select({
        isActive: emailSubscriptions.isActive,
        unsubscribedAt: emailSubscriptions.unsubscribedAt,
        confirmTokenHash: sql<string | null>`${emailSubscriptions.metadata} ->> 'confirmTokenHash'`,
        confirmSentAt: sql<string | null>`${emailSubscriptions.metadata} ->> 'confirmSentAt'`,
      })
      .from(emailSubscriptions),
    db
      .select({
        total: count(),
        active: sql<number>`count(*) filter (where ${users.isActive} = true)`,
        optedOut: sql<number>`count(*) filter (where ${users.metadata} ->> 'marketingOptOut' = 'true')`,
      })
      .from(users),
  ])

  const newsletter = countSubscriptions(subscriptionRows, new Date(), CONFIRM_LINK_MAX_AGE_MS)
  const total = Number(accountRows[0]?.total ?? 0)
  const active = Number(accountRows[0]?.active ?? 0)

  return {
    newsletter: {
      subscribed: newsletter.subscribed,
      // Asked to join and can still confirm.
      pendingConfirmation: newsletter.pending,
      // Asked to join, never confirmed, and the link has run out.
      pendingExpired: newsletter.pending_expired,
      unsubscribed: newsletter.unsubscribed,
      // Switched off without ever confirming.
      inactive: newsletter.inactive,
    },
    accounts: {
      total,
      active,
      inactive: Math.max(0, total - active),
      optedOut: Number(accountRows[0]?.optedOut ?? 0),
    },
  }
}

/** Short fingerprint of a campaign's audience and content, kept on its audit log rows. */
function campaignContentHash(campaign: Parameters<typeof campaignContentKey>[0]): string {
  return createHash('sha256').update(campaignContentKey(campaign)).digest('hex').slice(0, 32)
}

/** Plain code-unit order. The campaign cursor compares addresses the same way. */
function byEmail(a: MarketingRecipient, b: MarketingRecipient): number {
  return a.email < b.email ? -1 : a.email > b.email ? 1 : 0
}

/**
 * The audience in address order, split into the people who will get the
 * campaign and the people left out because they unsubscribed or opted out.
 */
function splitAudience(params: {
  audience: MarketingAudience
  activeUsersRows: ActiveUserEmailRow[]
  newsletterRows: NewsletterEmailRow[]
  suppressed: Set<string>
}): { eligible: MarketingRecipient[]; unsubscribed: MarketingRecipient[] } {
  const everyone = Array.from(toRecipientMap(params).values()).sort(byEmail)

  return {
    eligible: everyone.filter((recipient) => !params.suppressed.has(recipient.email)),
    unsubscribed: everyone.filter((recipient) => params.suppressed.has(recipient.email)),
  }
}

function ensureValidCallToAction(params: { ctaLabel?: string; ctaUrl?: string }): string | null {
  const hasLabel = Boolean(params.ctaLabel?.trim())
  const hasUrl = Boolean(params.ctaUrl?.trim())

  if (hasLabel === hasUrl) {
    return null
  }

  return 'Provide both CTA label and CTA URL, or leave both blank'
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    // Recipient review: ?recipients=<audience> returns the actual email list for
    // that audience so an admin can see exactly who will receive a campaign
    // before sending. Available regardless of whether sending is enabled.
    const recipientsParam = new URL(request.url).searchParams.get('recipients')
    if (recipientsParam) {
      const parsedAudience = marketingAudienceSchema.safeParse(recipientsParam)
      if (!parsedAudience.success) {
        return NextResponse.json({ error: 'Invalid audience' }, { status: 400 })
      }

      // The list shown here is the list a campaign goes to: people who
      // unsubscribed or opted out are already taken off it.
      const [{ activeUsersRows, newsletterRows }, suppressed] = await Promise.all([
        fetchAudienceRows(),
        getMarketingSuppressionSet(),
      ])
      const { eligible, unsubscribed } = splitAudience({
        audience: parsedAudience.data,
        activeUsersRows,
        newsletterRows,
        suppressed,
      })

      return NextResponse.json({
        audience: parsedAudience.data,
        count: eligible.length,
        unsubscribedCount: unsubscribed.length,
        recipients: eligible.map((recipient) => ({
          email: recipient.email,
          name: [recipient.firstName, recipient.lastName].filter(Boolean).join(' ') || null,
        })),
      })
    }

    const emailServiceEnabled = isEmailServiceEnabled()
    const marketingEmailEnabled = isMarketingEmailEnabled()
    const fromAddress = getConfiguredFromAddress()
    const [{ activeUsersRows, newsletterRows }, suppressed, breakdown] = await Promise.all([
      fetchAudienceRows(),
      getMarketingSuppressionSet(),
      fetchAudienceBreakdown(),
    ])

    const activeUserAudience = splitAudience({ audience: 'active_users', activeUsersRows, newsletterRows, suppressed })
    const newsletterAudience = splitAudience({
      audience: 'newsletter_subscribers',
      activeUsersRows,
      newsletterRows,
      suppressed,
    })
    const allAudience = splitAudience({ audience: 'all_contacts', activeUsersRows, newsletterRows, suppressed })

    return NextResponse.json({
      emailServiceEnabled,
      marketingEmailEnabled,
      fromAddress,
      // People who can be sent a campaign. Unsubscribed addresses are not counted.
      audienceCounts: {
        activeUsers: activeUserAudience.eligible.length,
        newsletterSubscribers: newsletterAudience.eligible.length,
        allContacts: allAudience.eligible.length,
      },
      unsubscribedCounts: {
        activeUsers: activeUserAudience.unsubscribed.length,
        newsletterSubscribers: newsletterAudience.unsubscribed.length,
        allContacts: allAudience.unsubscribed.length,
      },
      // Who a campaign can and cannot reach, as counts.
      audienceBreakdown: {
        ...breakdown,
        // Every address on the do-not-send list: unsubscribed newsletter rows plus opted-out
        // accounts, with an address in both counted once.
        suppressedAddresses: suppressed.size,
      },
    })
  } catch (error) {
    console.error('Admin marketing GET error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to load marketing audience data' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  // Set while this request is sending a batch, and cleared in the finally block below.
  let inFlightCampaignId: string | null = null

  try {
    const admin = await requireAdminApi()

    if (!isEmailServiceEnabled()) {
      return NextResponse.json(
        { error: 'Email service is disabled. Set EMAIL_SERVICE_ENABLED=true and configure Resend keys.' },
        { status: 503 }
      )
    }

    if (!isMarketingEmailEnabled()) {
      return NextResponse.json(
        { error: 'Marketing email is disabled. Set EMAIL_MARKETING_ENABLED=true to send campaigns.' },
        { status: 503 }
      )
    }

    const rawBody = await request.json()
    const parsed = marketingRequestSchema.safeParse(rawBody)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message || 'Invalid request payload' },
        { status: 400 }
      )
    }

    const payload = parsed.data
    const ctaError = ensureValidCallToAction({
      ctaLabel: payload.ctaLabel,
      ctaUrl: payload.ctaUrl,
    })

    if (ctaError) {
      return NextResponse.json({ error: ctaError }, { status: 400 })
    }

    if (payload.action === 'send_test') {
      // A test goes to the address the admin typed, whatever its subscription
      // state, so the unsubscribe list is not consulted. The email is the real
      // one: it has a working unsubscribe link for that address.
      const testResult = await sendMarketingCampaignEmail(
        {
          type: 'marketing_campaign',
          campaignId: `test_${crypto.randomUUID()}`,
          recipient: {
            email: payload.testEmail,
          },
          subject: payload.subject,
          preheader: payload.preheader,
          heading: payload.heading,
          body: payload.body,
          ctaLabel: payload.ctaLabel,
          ctaUrl: payload.ctaUrl,
        },
        { suppressionChecked: true }
      )

      if (!testResult.success) {
        return NextResponse.json(
          { error: testResult.error || 'Failed to send test email' },
          { status: 502 }
        )
      }

      await logAdminAction(admin.id, 'marketing_test_email_sent', {
        recipient: payload.testEmail,
        subject: payload.subject,
        resendId: testResult.resendId,
        reason: payload.reason || 'Marketing test email from admin panel',
      })

      return NextResponse.json({
        success: true,
        message: `Test email sent to ${payload.testEmail}`,
        resendId: testResult.resendId,
      })
    }

    // One batch of the campaign. The browser sends the same campaignId with
    // every batch. The first request has no cursor; every later one passes back
    // the cursor from the response before it.
    const campaignId = payload.campaignId
    const resuming = typeof payload.cursor === 'string'

    const start = resuming ? decodeCursor(payload.cursor as string) : START_CURSOR
    if (!start) {
      return NextResponse.json({ error: 'The campaign cursor is not valid' }, { status: 400 })
    }

    if (campaignsInFlight.has(campaignId)) {
      return NextResponse.json(
        {
          error: 'A batch of this campaign is being sent right now. Wait for it to finish, then resume.',
          code: 'batch_in_progress',
          campaignId,
        },
        { status: 409 }
      )
    }
    campaignsInFlight.add(campaignId)
    inFlightCampaignId = campaignId

    // The audit log rows this route writes after every batch are the server's
    // record of what a campaign has sent. If they cannot be written, a second
    // start could not be told from the first, so nothing is sent.
    if (!(await canRecordAdminActions(admin.id))) {
      return NextResponse.json(
        {
          error:
            'Campaigns cannot be sent while the audit log cannot record them: your admin account has no row in the users table. Open the site dashboard once while signed in so the account is created, then try again.',
          code: 'audit_log_unavailable',
          campaignId,
        },
        { status: 409 }
      )
    }

    const contentHash = campaignContentHash({
      audience: payload.audience,
      subject: payload.subject,
      preheader: payload.preheader,
      heading: payload.heading,
      body: payload.body,
      ctaLabel: payload.ctaLabel,
      ctaUrl: payload.ctaUrl,
      limit: payload.limit,
    })

    const campaignActionNames: string[] = Object.values(CAMPAIGN_ACTIONS)
    const priorBatches = (await getAdminActionsByDetail('campaignId', campaignId)).filter((entry) =>
      campaignActionNames.includes(entry.action)
    )
    const records: CampaignRecord[] = priorBatches.map((entry) => ({
      action: entry.action,
      reachedAfter: typeof entry.details.cursor === 'string' ? decodeCursor(entry.details.cursor)?.after ?? null : null,
      contentHash: typeof entry.details.contentHash === 'string' ? entry.details.contentHash : null,
    }))

    const decision = decideCampaignBatch({ records, startAfter: start.after, contentHash })
    if (!decision.allow) {
      // Where the record says the campaign has got to, so a resume that was one
      // batch behind (a closed tab, a lost response) can carry on from the right place.
      const latest = [...priorBatches]
        .reverse()
        .find(
          (entry) =>
            typeof entry.details.cursor === 'string' &&
            decodeCursor(entry.details.cursor)?.after === decision.reachedAfter
        )
      const latestCursor = latest && typeof latest.details.cursor === 'string' ? decodeCursor(latest.details.cursor) : null

      return NextResponse.json(
        {
          error: decision.error,
          code: decision.code,
          campaignId,
          latest:
            latest && latestCursor
              ? {
                  cursor: latest.details.cursor,
                  done: latest.action === CAMPAIGN_ACTIONS.sent,
                  remaining: Number(latest.details.remainingRecipientCount ?? 0) || 0,
                  totals: {
                    processed: latestCursor.processed,
                    sent: latestCursor.sent,
                    skipped: latestCursor.skipped,
                    failed: latestCursor.failed,
                  },
                }
              : null,
        },
        { status: 409 }
      )
    }

    // Read fresh for every batch, so someone who unsubscribes while a
    // campaign is running is left out of the batches still to come.
    const [{ activeUsersRows, newsletterRows }, suppressed] = await Promise.all([
      fetchAudienceRows(),
      getMarketingSuppressionSet(),
    ])
    const { eligible, unsubscribed } = splitAudience({
      audience: payload.audience,
      activeUsersRows,
      newsletterRows,
      suppressed,
    })

    if (!resuming && eligible.length === 0) {
      return NextResponse.json(
        {
          error: unsubscribed.length
            ? 'No eligible recipients: everyone in the selected audience has unsubscribed'
            : 'No eligible recipients found for the selected audience',
        },
        { status: 400 }
      )
    }

    const pending = eligible.filter((recipient) => recipient.email > start.after)
    const allowance = payload.limit ? Math.max(0, payload.limit - start.processed) : pending.length
    const toGo = Math.min(pending.length, allowance)

    // The confirmation showed a recipient count and the admin typed it. If the
    // list has changed since (a new subscriber, an unsubscribe), the number is
    // no longer what was confirmed: stop before the first email and say so.
    if (!resuming && payload.expectedRecipients !== undefined && payload.expectedRecipients !== toGo) {
      return NextResponse.json(
        {
          error: `The audience changed after you confirmed: this campaign would now go to ${toGo.toLocaleString('en-US')} recipients, not ${payload.expectedRecipients.toLocaleString('en-US')}. Nothing was sent. Review the recipients and confirm again.`,
          code: 'audience_changed',
          campaignId,
          recipients: toGo,
        },
        { status: 409 }
      )
    }

    const batch = pending.slice(0, Math.min(toGo, BATCH_SIZE))

    const startedAt = Date.now()
    let lastEmail = start.after
    let processed = 0
    let sent = 0
    let skipped = 0
    let failed = 0
    let haltReason: string | null = null
    const failedRecipients: Array<{ email: string; error: string }> = []

    for (let index = 0; index < batch.length; index += SEND_CONCURRENCY) {
      if (index > 0 && Date.now() - startedAt > TIME_BUDGET_MS) break

      const chunk = batch.slice(index, index + SEND_CONCURRENCY)
      const chunkResults = await Promise.all(
        chunk.map(async (recipient) => ({
          email: recipient.email,
          result: await sendMarketingCampaignEmail(
            {
              type: 'marketing_campaign',
              campaignId,
              recipient: {
                email: recipient.email,
                firstName: recipient.firstName,
                lastName: recipient.lastName,
              },
              subject: payload.subject,
              preheader: payload.preheader,
              heading: payload.heading,
              body: payload.body,
              ctaLabel: payload.ctaLabel,
              ctaUrl: payload.ctaUrl,
            },
            { suppressionChecked: true }
          ),
        }))
      )

      for (const { email, result } of chunkResults) {
        // A used-up quota, a rate limit that outlasted the retries or an
        // outage is not this recipient's fault. Stop here and leave the
        // cursor in front of them, so resuming sends to them instead of
        // recording a failure. Anyone later in this chunk who did get the
        // email is asked for again on resume, and Resend's idempotency key
        // (campaign id plus address) turns that into a no-op.
        if (isServiceLevelEmailError(result)) {
          haltReason = result.error || 'The email service refused the send'
          break
        }

        processed += 1
        lastEmail = email

        if (result.success) {
          sent += 1
        } else if (result.skipped) {
          skipped += 1
        } else {
          failed += 1
          failedRecipients.push({ email, error: result.error || 'Unknown send failure' })
        }
      }

      if (haltReason) break

      // Throttle between chunks so we stay under Resend's rate limit.
      if (index + SEND_CONCURRENCY < batch.length) {
        await sleep(BATCH_INTERVAL_MS)
      }
    }

    const remaining = toGo - processed
    const done = remaining === 0

    // People passed over because they unsubscribed. On the last batch of a
    // full send that is everyone left on the unsubscribe list; otherwise it
    // is those whose address falls inside the stretch this batch covered.
    const reachedEndOfList = done && pending.length <= allowance
    skipped += unsubscribed.filter(
      (recipient) => recipient.email > start.after && (reachedEndOfList || recipient.email <= lastEmail)
    ).length

    // At the end of the list the cursor moves past every address, so asking
    // again with it finds nothing left and counts nobody twice.
    const endOfList = [lastEmail, eligible.at(-1)?.email ?? '', unsubscribed.at(-1)?.email ?? ''].sort().at(-1) ?? lastEmail

    const totals: CampaignCursor = {
      after: reachedEndOfList ? endOfList : lastEmail,
      processed: start.processed + processed,
      sent: start.sent + sent,
      skipped: start.skipped + skipped,
      failed: start.failed + failed,
    }
    const cursor = encodeCursor(totals)

    // The audit log is the server's record of where a campaign stopped: every
    // batch writes its cursor, so a send that was interrupted can be picked up
    // from the last entry, and a batch that is asked for a second time is
    // refused (see decideCampaignBatch above).
    await logAdminAction(
      admin.id,
      done ? CAMPAIGN_ACTIONS.sent : haltReason ? CAMPAIGN_ACTIONS.halted : CAMPAIGN_ACTIONS.batch,
      {
        campaignId,
        contentHash,
        audience: payload.audience,
        subject: payload.subject,
        reason: payload.reason,
        requestedRecipientCount: eligible.length,
        limitedTo: payload.limit || null,
        batch: { sent, skipped, failed },
        sentRecipientCount: totals.sent,
        skippedRecipientCount: totals.skipped,
        failedRecipientCount: totals.failed,
        remainingRecipientCount: remaining,
        cursor,
        haltReason,
      }
    )

    // logAdminAction never throws, so read the entry back. The emails of this
    // batch are already out; if its record is missing the screen has to say so,
    // because the server could not refuse this batch a second time.
    let auditRecorded = false
    try {
      auditRecorded = (await getAdminActionsByDetail('campaignId', campaignId)).some(
        (entry) => entry.details.cursor === cursor
      )
    } catch (error) {
      console.error('[admin-audit] Could not confirm the audit log entry for a campaign batch:', error)
    }
    if (!auditRecorded) {
      console.error(
        `[admin-audit] Campaign ${campaignId}: a batch was sent (${sent} sent, ${skipped} skipped, ${failed} failed) but its audit log entry is missing. Cursor: ${cursor}`
      )
    }

    return NextResponse.json({
      success: true,
      campaignId,
      auditRecorded,
      // This batch.
      sent,
      skipped,
      failed,
      // What is left, and where to carry on from.
      remaining,
      cursor,
      done,
      halted: haltReason !== null,
      haltReason,
      // The whole campaign so far.
      totals: {
        processed: totals.processed,
        sent: totals.sent,
        skipped: totals.skipped,
        failed: totals.failed,
      },
      summary: {
        audience: payload.audience,
        requestedRecipients: eligible.length,
        processedRecipients: totals.processed,
        sent: totals.sent,
        failed: totals.failed,
      },
      failedRecipients: failedRecipients.slice(0, 50),
    })
  } catch (error) {
    console.error('Admin marketing POST error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to send marketing campaign' }, { status: 500 })
  } finally {
    if (inFlightCampaignId) campaignsInFlight.delete(inFlightCampaignId)
  }
}
