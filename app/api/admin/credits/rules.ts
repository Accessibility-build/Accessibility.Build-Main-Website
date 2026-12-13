/**
 * Rules for credit grants and removals made from the admin screens.
 *
 * Pure: no database and no network, so the browser, the API routes and
 * scripts/admin/test-admin-users.mts all run the same code.
 */

/** The most credits one grant or one removal can move on one account. */
export const MAX_CREDITS_PER_GRANT = 10_000

/**
 * The most each account can get in one bulk grant. Lower than a single grant,
 * because a slip here is multiplied by every account in the audience.
 */
export const MAX_BULK_CREDITS_PER_ACCOUNT = 1_000

/** How many accounts one bulk request may carry. The browser sends larger audiences in several requests. */
export const MAX_BULK_ACCOUNTS_PER_REQUEST = 100

export const CREDIT_REASON_MIN_LENGTH = 8
export const CREDIT_REASON_MAX_LENGTH = 500

export type CreditAmountCheck = { ok: true; amount: number } | { ok: false; error: string }

/**
 * A grant is a positive whole number, a removal a negative one. Zero, fractions,
 * strings and anything over the ceiling are refused.
 */
export function checkCreditAmount(
  value: unknown,
  options: { allowRemoval?: boolean; ceiling?: number } = {}
): CreditAmountCheck {
  const ceiling = options.ceiling ?? MAX_CREDITS_PER_GRANT

  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return { ok: false, error: 'The amount must be a whole number of credits' }
  }
  if (value === 0) {
    return { ok: false, error: 'The amount cannot be zero' }
  }
  if (value < 0 && !options.allowRemoval) {
    return { ok: false, error: 'The amount must be greater than zero' }
  }
  if (Math.abs(value) > ceiling) {
    return {
      ok: false,
      error: `The most that can be ${value < 0 ? 'removed' : 'granted'} at once is ${ceiling.toLocaleString('en-US')} credits per account`,
    }
  }

  return { ok: true, amount: value }
}

export type CreditReasonCheck = { ok: true; reason: string } | { ok: false; error: string }

/** Every grant and removal carries a reason a person can read later in the ledger. */
export function checkCreditReason(value: unknown): CreditReasonCheck {
  if (typeof value !== 'string') return { ok: false, error: 'A reason is required' }

  const reason = value.trim().replace(/\s+/g, ' ')
  if (reason.length === 0) return { ok: false, error: 'A reason is required' }
  if (reason.length < CREDIT_REASON_MIN_LENGTH) {
    return { ok: false, error: `The reason must be at least ${CREDIT_REASON_MIN_LENGTH} characters` }
  }
  if (reason.length > CREDIT_REASON_MAX_LENGTH) {
    return { ok: false, error: `The reason must be ${CREDIT_REASON_MAX_LENGTH} characters or fewer` }
  }

  return { ok: true, reason }
}

/**
 * The key the browser makes once per submission and sends again on every retry.
 * Letters, digits, dash, underscore, dot and colon; 8 to 120 characters.
 * Anything else is treated as missing, so a malformed key never matches by accident.
 */
export function normalizeAdminIdempotencyKey(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const key = value.trim()
  return /^[A-Za-z0-9._:-]{8,120}$/.test(key) ? key : null
}

/**
 * One bulk run shares one key. Each account's grant gets its own key made from
 * the run and the account, so sending a batch again grants only the accounts the
 * first attempt did not reach.
 */
export function bulkGrantKey(runKey: string, userId: string): string {
  return `${runKey}:${userId}`
}

export type CreditAdjustmentPlan =
  | { ok: true; balanceBefore: number; balanceAfter: number }
  | { ok: false; reason: 'would_go_negative'; balance: number; shortBy: number }

/** A removal can take a balance to zero and no further. */
export function planCreditAdjustment(balance: number, amount: number): CreditAdjustmentPlan {
  const balanceAfter = balance + amount
  if (balanceAfter < 0) {
    return { ok: false, reason: 'would_go_negative', balance, shortBy: -balanceAfter }
  }
  return { ok: true, balanceBefore: balance, balanceAfter }
}

export type IdempotencyDecision = 'apply' | 'replay' | 'conflict'

/**
 * What to do when a request arrives with a key:
 * - nothing recorded under it yet: apply the change;
 * - the same change is already recorded: answer with that result and change nothing;
 * - a different amount is recorded under it: refuse, because the first one may
 *   already have gone through and applying a second would be a new grant.
 */
export function decideIdempotentRequest(
  recorded: { amount: number } | null,
  requestedAmount: number
): IdempotencyDecision {
  if (!recorded) return 'apply'
  return recorded.amount === requestedAmount ? 'replay' : 'conflict'
}

/** The figure a bulk confirmation states: every account gets the same amount. */
export function bulkGrantTotal(accounts: number, amountPerAccount: number): number {
  return Math.max(0, accounts) * Math.max(0, amountPerAccount)
}

/** Splits a list into the request-sized pieces a bulk grant is sent in. */
export function chunkForBulkGrant<T>(items: readonly T[], size: number = MAX_BULK_ACCOUNTS_PER_REQUEST): T[][] {
  const step = Math.max(1, Math.floor(size))
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += step) {
    chunks.push(items.slice(index, index + step))
  }
  return chunks
}
