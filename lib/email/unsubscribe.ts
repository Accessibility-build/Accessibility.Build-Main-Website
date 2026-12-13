import { isNotNull, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { emailSubscriptions, users } from '@/lib/db/schema'
import { normalizeEmailAddress } from './unsubscribe-token'

/**
 * Who must not get marketing email, and how they get on and off that list.
 *
 * Two existing columns hold the answer, so no migration is needed:
 * - email_subscriptions.unsubscribed_at is set for an address that used an
 *   unsubscribe link (a row is created when the address never subscribed, so
 *   the choice is kept either way);
 * - users.metadata.marketingOptOut is true for an account with that address.
 *
 * Confirming a new newsletter subscription clears both (see
 * app/newsletter/confirm/actions.ts), because that is a fresh, explicit opt-in.
 * Receipts, course access and other transactional email never check this list.
 */

export type UnsubscribeRoute = 'page' | 'one_click'

/** Merges a patch into a jsonb column that may be NULL or, in old rows, not an object. */
function mergeJson(column: unknown, patch: Record<string, unknown>) {
  return sql`(case when jsonb_typeof(${column}) = 'object' then ${column} else '{}'::jsonb end) || ${JSON.stringify(patch)}::jsonb`
}

/** Safe to call twice: the first unsubscribe date is kept. */
export async function recordUnsubscribe(rawEmail: string, via: UnsubscribeRoute): Promise<void> {
  const email = normalizeEmailAddress(rawEmail)
  if (!email) return

  await db.transaction(async (tx) => {
    const updated = await tx
      .update(emailSubscriptions)
      .set({
        isActive: false,
        // The column has no time zone and the rest of the app writes UTC into it.
        unsubscribedAt: sql`coalesce(${emailSubscriptions.unsubscribedAt}, now() at time zone 'utc')`,
        metadata: mergeJson(emailSubscriptions.metadata, { unsubscribedVia: via }),
      })
      .where(sql`lower(${emailSubscriptions.email}) = ${email}`)
      .returning({ id: emailSubscriptions.id })

    if (updated.length === 0) {
      // Never subscribed (an account holder, or a campaign test address). Keep
      // the choice anyway so no later campaign can reach this address.
      await tx
        .insert(emailSubscriptions)
        .values({
          email,
          source: 'unsubscribe',
          isActive: false,
          unsubscribedAt: new Date(),
          metadata: { unsubscribedVia: via, neverSubscribed: true },
        })
        .onConflictDoNothing()
    }

    await tx
      .update(users)
      .set({
        metadata: mergeJson(users.metadata, {
          marketingOptOut: true,
          marketingOptOutAt: new Date().toISOString(),
        }),
      })
      .where(sql`lower(${users.email}) = ${email}`)
  })
}

/**
 * Called when someone confirms a new newsletter subscription. Pass the
 * transaction so it commits with the subscription itself.
 */
export async function clearMarketingOptOut(
  rawEmail: string,
  executor: Pick<typeof db, 'update'> = db
): Promise<void> {
  const email = normalizeEmailAddress(rawEmail)
  if (!email) return

  await executor
    .update(users)
    .set({ metadata: mergeJson(users.metadata, { marketingOptOut: false }) })
    .where(sql`lower(${users.email}) = ${email} and ${users.metadata}->>'marketingOptOut' = 'true'`)
}

/** Every address that must be left out of a marketing send, lower-cased. */
export async function getMarketingSuppressionSet(): Promise<Set<string>> {
  const [unsubscribed, optedOut] = await Promise.all([
    db
      .select({ email: emailSubscriptions.email })
      .from(emailSubscriptions)
      .where(isNotNull(emailSubscriptions.unsubscribedAt)),
    db
      .select({ email: users.email })
      .from(users)
      .where(sql`${users.metadata}->>'marketingOptOut' = 'true'`),
  ])

  return new Set([...unsubscribed, ...optedOut].map((row) => normalizeEmailAddress(row.email)))
}

/** One-address version of the check, for sends that are not part of a batch. */
export async function isMarketingSuppressed(rawEmail: string): Promise<boolean> {
  const email = normalizeEmailAddress(rawEmail)
  if (!email) return true

  const [unsubscribed, optedOut] = await Promise.all([
    db
      .select({ id: emailSubscriptions.id })
      .from(emailSubscriptions)
      .where(sql`lower(${emailSubscriptions.email}) = ${email} and ${emailSubscriptions.unsubscribedAt} is not null`)
      .limit(1),
    db
      .select({ id: users.id })
      .from(users)
      .where(sql`lower(${users.email}) = ${email} and ${users.metadata}->>'marketingOptOut' = 'true'`)
      .limit(1),
  ])

  return unsubscribed.length > 0 || optedOut.length > 0
}
