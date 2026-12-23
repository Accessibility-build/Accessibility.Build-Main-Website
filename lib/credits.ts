import { db } from './db'
import { users, creditTransactions, toolUsage, type NewCreditTransaction, type NewToolUsage } from './db/schema'
import { and, desc, eq, gte, inArray, lt, sql } from 'drizzle-orm'
import { currentUser } from '@clerk/nextjs/server'

/**
 * What one run of each tool costs, in credits. This is the single source: code that charges,
 * checks a balance or quotes a price reads it through TOOL_CREDIT_COSTS or getToolCreditCost
 * instead of keeping its own number.
 */
export const TOOL_CREDITS = {
  alt_text_generator: 1,
  contrast_checker: 0, // Free tool
  accessibility_checker: 2, // No live tool charges this key; it stays because the tool_type enum has it.
  accessibility_audit_helper: 1,
  url_accessibility_auditor: 5,
  accessibility_code_generator: 2,
  heading_analyzer: 0, // Free tool
  color_palette_generator: 0, // Free tool
  mobile_accessibility_checker: 2,
  password_generator: 0, // Free tool
  json_formatter: 0, // Free tool
  pdf_accessibility_checker: 2,
  overlay_detector: 0, // Free tool
  alt_text_checker: 2, // per batch of up to 8 images in the AI review; the rule checks alone are free
  page_monitor_check: 1, // one daily check of a monitored page; a day with a full audit is charged for the audit instead
} as const

export type ToolType = keyof typeof TOOL_CREDITS

/** The price list under the name new code imports. The same object as TOOL_CREDITS. */
export const TOOL_CREDIT_COSTS: Readonly<Record<ToolType, number>> = TOOL_CREDITS

/** Credits one run of `tool` costs, times `units` for tools priced per batch. */
export function getToolCreditCost(tool: ToolType, units = 1): number {
  return TOOL_CREDIT_COSTS[tool] * Math.max(1, Math.floor(units))
}

type ClerkUserBootstrapInput = {
  userId: string
  email?: string | null
  firstName?: string | null
  lastName?: string | null
  profileImageUrl?: string | null
}

function buildFallbackEmail(userId: string) {
  const sanitized = userId.toLowerCase().replace(/[^a-z0-9]/g, '')
  const suffix = sanitized || 'unknown'
  return `clerk-${suffix}@users.accessibility.build`
}

function sanitizeEmail(email: string | null | undefined, userId: string) {
  const trimmed = typeof email === 'string' ? email.trim().toLowerCase() : ''
  return trimmed || buildFallbackEmail(userId)
}

async function createBootstrapUser(input: ClerkUserBootstrapInput) {
  const defaultCredits = Number(process.env.DEFAULT_CREDITS) || 100
  const safeEmail = sanitizeEmail(input.email, input.userId)

  const [insertedUser] = await db
    .insert(users)
    .values({
      id: input.userId,
      email: safeEmail,
      firstName: input.firstName ?? null,
      lastName: input.lastName ?? null,
      profileImageUrl: input.profileImageUrl ?? null,
      credits: defaultCredits,
      totalCreditsEarned: defaultCredits,
      metadata: {
        source: 'clerk_bootstrap',
        syntheticEmail: safeEmail === buildFallbackEmail(input.userId),
      },
    })
    .returning()

  await createCreditTransaction({
    userId: input.userId,
    type: 'bonus',
    amount: defaultCredits,
    balanceBefore: 0,
    balanceAfter: defaultCredits,
    description: 'Welcome bonus - Free credits for new users (fallback)',
  })

  return insertedUser
}

export async function getOrCreateUserByClerkId(input: ClerkUserBootstrapInput) {
  const safeEmail = sanitizeEmail(input.email, input.userId)
  const existing = await db.query.users.findFirst({
    where: eq(users.id, input.userId),
  })

  if (existing) {
    return existing
  }

  // Recovery path for legacy rows where email exists under a different Clerk ID.
  const existingByEmail = await db.query.users.findFirst({
    where: eq(users.email, safeEmail),
  })

  if (existingByEmail) {
    console.warn(
      `Found existing user by email ${safeEmail} for Clerk ID ${input.userId}; reusing ${existingByEmail.id}`
    )
    return existingByEmail
  }

  console.log(`User ${input.userId} not found in database, creating minimal record`)

  try {
    return await createBootstrapUser(input)
  } catch (error) {
    // Handle race condition where another request created the user after our first read.
    const fallback = await db.query.users.findFirst({
      where: eq(users.id, input.userId),
    })

    if (fallback) {
      return fallback
    }

    const fallbackByEmail = await db.query.users.findFirst({
      where: eq(users.email, safeEmail),
    })

    if (fallbackByEmail) {
      return fallbackByEmail
    }

    throw error
  }
}

/**
 * Get user from database (webhook handles creation)
 */
export async function getUser() {
  const clerkUser = await currentUser()
  
  if (!clerkUser) {
    throw new Error('User not authenticated')
  }

  return getOrCreateUserByClerkId({
    userId: clerkUser.id,
    email: clerkUser.emailAddresses[0]?.emailAddress || null,
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    profileImageUrl: clerkUser.imageUrl,
  })
}

/**
 * Get user's current credit balance
 */
export async function getUserCredits(userId?: string) {
  if (!userId) {
    const user = await getUser()
    return user.credits
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId)
  })

  return user?.credits || 0
}

/**
 * Check if user has enough credits for a tool
 */
export async function hasEnoughCredits(tool: ToolType, userId?: string) {
  const requiredCredits = TOOL_CREDITS[tool]
  const userCredits = await getUserCredits(userId)
  
  return userCredits >= requiredCredits
}

/**
 * Create a credit transaction
 */
export async function createCreditTransaction(transaction: NewCreditTransaction) {
  const [newTransaction] = await db.insert(creditTransactions).values(transaction).returning()
  return newTransaction
}

/**
 * Use credits for a tool, after the work is done.
 *
 * New code should call reserveCredits before the paid work and settleCredits or refundCredits after
 * it (below): charging afterwards lets parallel requests all pass the balance check, and a failed
 * charge leaves the result already delivered.
 */
export async function useCredits(
  tool: ToolType,
  inputData: any,
  outputData?: any,
  userId?: string,
  /** Charge the tool's price this many times, for tools priced per batch. Defaults to 1. */
  units = 1
) {
  const user = userId ? 
    await db.query.users.findFirst({ where: eq(users.id, userId) }) :
    await getUser()

  if (!user) {
    throw new Error('User not found')
  }

  if (!user.isActive) {
    throw new Error('Account is inactive. Please contact support to restore access.')
  }

  const requiredCredits = TOOL_CREDITS[tool] * Math.max(1, Math.floor(units))
  
  // Check if tool is free
  if (requiredCredits === 0) {
    // Log usage even for free tools
    await logToolUsage({
      userId: user.id,
      tool,
      creditsUsed: 0,
      inputData,
      outputData,
      success: true,
    })
    return { success: true, creditsUsed: 0, remainingCredits: user.credits }
  }

  // Check if user has enough credits
  if (user.credits < requiredCredits) {
    throw new Error(`Insufficient credits. Required: ${requiredCredits}, Available: ${user.credits}`)
  }
  const { balanceAfter } = await db.transaction(async (tx) => {
    const [updatedUser] = await tx
      .update(users)
      .set({
        credits: sql`${users.credits} - ${requiredCredits}`,
        totalCreditsUsed: sql`${users.totalCreditsUsed} + ${requiredCredits}`,
        updatedAt: new Date()
      })
      .where(and(eq(users.id, user.id), gte(users.credits, requiredCredits)))
      .returning({
        credits: users.credits
      })

    if (!updatedUser) {
      throw new Error(`Insufficient credits. Required: ${requiredCredits}, Available: ${user.credits}`)
    }

    const balanceAfter = updatedUser.credits
    const balanceBefore = balanceAfter + requiredCredits

    await tx.insert(creditTransactions).values({
      userId: user.id,
      type: 'usage',
      amount: -requiredCredits,
      balanceBefore,
      balanceAfter,
      description: `Used ${requiredCredits} credit${requiredCredits > 1 ? 's' : ''} for ${tool.replace(/_/g, ' ')}`,
      toolUsed: tool,
    })

    await tx.insert(toolUsage).values({
      userId: user.id,
      tool,
      creditsUsed: requiredCredits,
      inputData,
      outputData,
      success: true,
    })

    return { balanceAfter }
  })

  return {
    success: true,
    creditsUsed: requiredCredits,
    remainingCredits: balanceAfter
  }
}

/**
 * Add credits to user account
 */
export async function addCredits(
  userId: string,
  amount: number,
  description: string,
  type: 'purchase' | 'bonus' | 'refund' = 'purchase',
  metadata?: Record<string, any>
) {
  const { newBalance } = await db.transaction(async (tx) => {
    const [updatedUser] = await tx
      .update(users)
      .set({
        credits: sql`${users.credits} + ${amount}`,
        totalCreditsEarned: sql`${users.totalCreditsEarned} + ${amount}`,
        updatedAt: new Date()
      })
      .where(eq(users.id, userId))
      .returning({
        credits: users.credits
      })

    if (!updatedUser) {
      throw new Error('User not found')
    }

    const newBalance = updatedUser.credits
    const balanceBefore = newBalance - amount

    await tx.insert(creditTransactions).values({
      userId,
      type,
      amount,
      balanceBefore,
      balanceAfter: newBalance,
      description,
      metadata
    })

    return { newBalance }
  })

  return {
    success: true,
    creditsAdded: amount,
    newBalance
  }
}

/**
 * Log tool usage
 */
export async function logToolUsage(usage: NewToolUsage) {
  const [newUsage] = await db.insert(toolUsage).values(usage).returning()
  return newUsage
}

/** Messages that mean the run was refused before the tool did its job, not that the tool failed. */
const REFUSAL_PATTERN = /insufficient credits|user not found|user record not found|account is inactive|invalid url|trial limit/i

/**
 * Records a failed run in tool_usage so Admin → Tools shows a real success rate. Successful runs
 * are recorded where credits are charged (useCredits, or the tool's own charge transaction).
 *
 * Only signed-in users are recorded: tool_usage.user_id is required, and anonymous failures are
 * not written to trial_usage, whose success rows are the visitor's free uses (a failed anonymous
 * run releases its reservation instead, see releaseTrialUse). Refusals (too few credits, bad
 * input) are skipped. A logging problem never reaches the caller.
 */
export async function logFailedToolRun(run: {
  userId: string | null | undefined
  tool: ToolType
  error: unknown
  inputData?: unknown
  processingTime?: number
}) {
  if (!run.userId) return
  const message = run.error instanceof Error ? run.error.message : String(run.error ?? 'Unknown error')
  if (REFUSAL_PATTERN.test(message)) return
  try {
    await db.insert(toolUsage).values({
      userId: run.userId,
      tool: run.tool,
      creditsUsed: 0,
      inputData: run.inputData ?? null,
      success: false,
      errorMessage: message.slice(0, 500),
      processingTime: run.processingTime === undefined ? null : Math.round(run.processingTime),
    })
  } catch (error) {
    console.error(`Could not record failed ${run.tool} run in tool_usage:`, error)
  }
}

// ---------------------------------------------------------------------------
// Reserve, then settle or refund
//
// reserveCredits takes the credits before the paid work starts, in one conditional update, so
// parallel requests cannot spend the same balance. settleCredits records the finished run;
// refundCredits gives the credits back when the work failed. The debit's credit_transactions row
// carries the state in its status column: pending, then completed (settled) or cancelled (refunded).
// ---------------------------------------------------------------------------

/** A repeat reserveCredits call with the same idempotencyKey inside this window returns the first reservation. */
export const CREDIT_IDEMPOTENCY_WINDOW_MS = 10 * 60 * 1000
/**
 * A reservation still pending after this long belongs to a run that never finished (the function
 * crashed or timed out), so its credits are returned. Far longer than the longest function run.
 */
export const CREDIT_RESERVATION_STALE_MS = 30 * 60 * 1000

export type CreditReservationStatus = 'pending' | 'completed' | 'cancelled'

export interface CreditReservation {
  /** credit_transactions.id of the debit. Null for a free tool, where nothing is debited. */
  id: string | null
  userId: string
  tool: ToolType
  /** Credits held. */
  amount: number
  balanceBefore: number
  /** The balance straight after the debit. */
  balanceAfter: number
  /** As it was when this object was returned: pending until settled (completed) or refunded (cancelled). */
  status: CreditReservationStatus
  idempotencyKey: string | null
  createdAt: Date
}

export type ReserveCreditsResult =
  | {
      ok: true
      reservation: CreditReservation
      /** True when an earlier call with the same idempotencyKey made this reservation; nothing was charged this time. */
      replayed: boolean
    }
  | {
      ok: false
      reason: 'insufficient_credits' | 'user_not_found' | 'account_inactive'
      /** The user's current balance (0 when there is no such user). */
      balance: number
      required: number
    }

export interface ReserveCreditsInput {
  userId: string
  tool: ToolType
  /** Credits to hold. Defaults to the tool's price. For a tool priced per batch, hold the most the run can cost. */
  amount?: number
  /** Kept on the ledger row, for example the address being checked. */
  metadata?: Record<string, unknown>
  /** A value the client sends unchanged when it retries the same action. Up to 200 characters. */
  idempotencyKey?: string | null
}

export interface CreditSettlement {
  success: true
  processingTime?: number
  inputData?: unknown
  outputData?: unknown
  /** What the run really cost, when that is less than was held. The rest goes back to the user. */
  creditsUsed?: number
}

/** The credit_transactions columns the reservation code reads back. */
export interface CreditLedgerRow {
  id: string
  userId: string
  toolUsed: string | null
  amount: number
  balanceBefore: number
  balanceAfter: number
  status: string
  metadata: unknown
  createdAt: Date
}

/** The statements a reservation, settlement or refund runs inside one transaction. */
export interface CreditStoreTx {
  /** Reads the user and locks the row until the transaction ends. Null when there is no such user. */
  lockUser(userId: string): Promise<{ credits: number; isActive: boolean } | null>
  /** The newest pending or completed reservation with this key, made at or after `since`. */
  findReservation(query: { userId: string; tool: ToolType; idempotencyKey: string; since: Date }): Promise<CreditLedgerRow | null>
  /** Takes `amount` credits if the user is active and has them. Returns the new balance, or null when nothing was taken. */
  debit(userId: string, amount: number): Promise<number | null>
  /** Gives `amount` credits back and lowers total_credits_used to match. Returns the new balance, or null when the user is gone. */
  giveBack(userId: string, amount: number): Promise<number | null>
  insertLedger(row: NewCreditTransaction): Promise<{ id: string; createdAt: Date }>
  /** Moves a reservation out of pending. False when it was not pending (already settled or refunded). */
  closeReservation(id: string, status: 'completed' | 'cancelled'): Promise<boolean>
  insertToolUsage(row: NewToolUsage): Promise<void>
}

/** Everything the reservation code asks of the database. Tests pass an in-memory one through `options.store`. */
export interface CreditStore {
  transaction<T>(work: (tx: CreditStoreTx) => Promise<T>): Promise<T>
  /** This user's reservations that are still pending and were made before `before`. */
  staleReservations(userId: string, before: Date, limit: number): Promise<CreditLedgerRow[]>
  logFailedRun(run: Parameters<typeof logFailedToolRun>[0]): Promise<void>
}

export interface CreditOptions {
  /** For tests: an in-memory store and a fixed clock. */
  store?: CreditStore
  now?: Date
}

const ledgerColumns = {
  id: creditTransactions.id,
  userId: creditTransactions.userId,
  toolUsed: creditTransactions.toolUsed,
  amount: creditTransactions.amount,
  balanceBefore: creditTransactions.balanceBefore,
  balanceAfter: creditTransactions.balanceAfter,
  status: creditTransactions.status,
  metadata: creditTransactions.metadata,
  createdAt: creditTransactions.createdAt,
}

const sqlCreditStore: CreditStore = {
  transaction: (work) =>
    db.transaction((tx) =>
      work({
        lockUser: async (userId) => {
          const [row] = await tx
            .select({ credits: users.credits, isActive: users.isActive })
            .from(users)
            .where(eq(users.id, userId))
            .for('update')
          return row ?? null
        },
        findReservation: async ({ userId, tool, idempotencyKey, since }) => {
          const [row] = await tx
            .select(ledgerColumns)
            .from(creditTransactions)
            .where(
              and(
                eq(creditTransactions.userId, userId),
                eq(creditTransactions.type, 'usage'),
                eq(creditTransactions.toolUsed, tool),
                inArray(creditTransactions.status, ['pending', 'completed']),
                gte(creditTransactions.createdAt, since),
                sql`${creditTransactions.metadata} ->> 'idempotencyKey' = ${idempotencyKey}`
              )
            )
            .orderBy(desc(creditTransactions.createdAt))
            .limit(1)
          return row ?? null
        },
        debit: async (userId, amount) => {
          const [row] = await tx
            .update(users)
            .set({
              credits: sql`${users.credits} - ${amount}`,
              totalCreditsUsed: sql`${users.totalCreditsUsed} + ${amount}`,
              updatedAt: new Date(),
            })
            .where(and(eq(users.id, userId), eq(users.isActive, true), gte(users.credits, amount)))
            .returning({ credits: users.credits })
          return row ? row.credits : null
        },
        giveBack: async (userId, amount) => {
          const [row] = await tx
            .update(users)
            .set({
              credits: sql`${users.credits} + ${amount}`,
              totalCreditsUsed: sql`GREATEST(${users.totalCreditsUsed} - ${amount}, 0)`,
              updatedAt: new Date(),
            })
            .where(eq(users.id, userId))
            .returning({ credits: users.credits })
          return row ? row.credits : null
        },
        insertLedger: async (row) => {
          const [inserted] = await tx
            .insert(creditTransactions)
            .values(row)
            .returning({ id: creditTransactions.id, createdAt: creditTransactions.createdAt })
          return inserted
        },
        closeReservation: async (id, status) => {
          const closed = await tx
            .update(creditTransactions)
            .set({ status, updatedAt: new Date() })
            .where(and(eq(creditTransactions.id, id), eq(creditTransactions.type, 'usage'), eq(creditTransactions.status, 'pending')))
            .returning({ id: creditTransactions.id })
          return closed.length > 0
        },
        insertToolUsage: async (row) => {
          await tx.insert(toolUsage).values(row)
        },
      })
    ),

  staleReservations: (userId, before, limit) =>
    db
      .select(ledgerColumns)
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.userId, userId),
          eq(creditTransactions.type, 'usage'),
          eq(creditTransactions.status, 'pending'),
          lt(creditTransactions.createdAt, before),
          // Only rows reserveCredits wrote.
          sql`${creditTransactions.metadata} ->> 'reservation' = 'true'`
        )
      )
      .limit(limit),

  logFailedRun: logFailedToolRun,
}

function plural(amount: number) {
  return `${amount} credit${amount === 1 ? '' : 's'}`
}

function toolLabel(tool: string) {
  return tool.replace(/_/g, ' ')
}

function normalizeIdempotencyKey(key: string | null | undefined): string | null {
  const trimmed = typeof key === 'string' ? key.trim() : ''
  return trimmed ? trimmed.slice(0, 200) : null
}

function reservationFromLedger(row: CreditLedgerRow, tool: ToolType): CreditReservation {
  const metadata = (row.metadata ?? {}) as { idempotencyKey?: unknown }
  return {
    id: row.id,
    userId: row.userId,
    tool,
    amount: Math.abs(row.amount),
    balanceBefore: row.balanceBefore,
    balanceAfter: row.balanceAfter,
    status: row.status as CreditReservationStatus,
    idempotencyKey: typeof metadata.idempotencyKey === 'string' ? metadata.idempotencyKey : null,
    createdAt: row.createdAt,
  }
}

/**
 * Takes the credits for one run before the work starts. The debit is a single conditional update,
 * so two requests can never spend the same credits, and it is written to the ledger as a pending
 * usage row in the same transaction.
 *
 * Follow every `ok: true` with settleCredits (the work succeeded) or refundCredits (it failed). A
 * reservation left pending is treated as a crashed run and refunded after 30 minutes.
 *
 * With an idempotencyKey, a second call for the same user and tool within 10 minutes returns the
 * first reservation (`replayed: true`) and charges nothing. A refunded reservation is not replayed:
 * a retry after a failure is charged afresh.
 *
 * Throws only when the database fails; callers should refuse the run in that case.
 */
export async function reserveCredits(input: ReserveCreditsInput, options: CreditOptions = {}): Promise<ReserveCreditsResult> {
  const store = options.store ?? sqlCreditStore
  const now = options.now ?? new Date()
  const { userId, tool } = input
  const amount = input.amount ?? getToolCreditCost(tool)
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`reserveCredits: amount must be a whole number of credits, received ${amount}`)
  }
  const idempotencyKey = normalizeIdempotencyKey(input.idempotencyKey)

  // First give back anything an earlier run of this user's left hanging, so it can pay for this one.
  await refundStaleCreditReservations(userId, options)

  return store.transaction(async (tx): Promise<ReserveCreditsResult> => {
    // The row lock makes concurrent reservations for one user take turns, which is what lets the
    // idempotency lookup below see a reservation made a moment ago by a parallel request.
    const user = await tx.lockUser(userId)
    if (!user) return { ok: false, reason: 'user_not_found', balance: 0, required: amount }
    if (!user.isActive) return { ok: false, reason: 'account_inactive', balance: user.credits, required: amount }

    if (amount === 0) {
      // Free tool: nothing to debit, but settleCredits still records the run.
      return {
        ok: true,
        replayed: false,
        reservation: { id: null, userId, tool, amount: 0, balanceBefore: user.credits, balanceAfter: user.credits, status: 'pending', idempotencyKey, createdAt: now },
      }
    }

    if (idempotencyKey) {
      const earlier = await tx.findReservation({
        userId,
        tool,
        idempotencyKey,
        since: new Date(now.getTime() - CREDIT_IDEMPOTENCY_WINDOW_MS),
      })
      if (earlier) return { ok: true, replayed: true, reservation: reservationFromLedger(earlier, tool) }
    }

    const balanceAfter = await tx.debit(userId, amount)
    if (balanceAfter === null) return { ok: false, reason: 'insufficient_credits', balance: user.credits, required: amount }

    const balanceBefore = balanceAfter + amount
    const ledger = await tx.insertLedger({
      userId,
      type: 'usage',
      amount: -amount,
      balanceBefore,
      balanceAfter,
      description: `Used ${plural(amount)} for ${toolLabel(tool)}`,
      status: 'pending',
      toolUsed: tool,
      metadata: { ...input.metadata, reservation: true, ...(idempotencyKey ? { idempotencyKey } : {}) },
    })

    return {
      ok: true,
      replayed: false,
      reservation: { id: ledger.id, userId, tool, amount, balanceBefore, balanceAfter, status: 'pending', idempotencyKey, createdAt: ledger.createdAt },
    }
  })
}

/**
 * Records a reserved run as finished: the ledger row becomes completed and a tool_usage row is
 * written the way useCredits writes one, so Admin → Tools keeps counting it. When `creditsUsed` is
 * less than was held, the difference goes back to the user in the same transaction.
 *
 * `settled: false` means the reservation was no longer pending (settled already, or refunded) and
 * nothing was written. Throws only when the database fails; the debit stands either way.
 */
export async function settleCredits(
  reservation: CreditReservation,
  outcome: CreditSettlement,
  options: CreditOptions = {}
): Promise<{ settled: boolean; creditsUsed: number; remainingCredits: number | null }> {
  const store = options.store ?? sqlCreditStore
  const { userId, tool, amount } = reservation
  const requested = outcome.creditsUsed ?? amount
  const creditsUsed = reservation.id ? Math.min(amount, Math.max(0, Math.floor(requested))) : 0

  return store.transaction(async (tx) => {
    let remainingCredits: number | null = reservation.balanceAfter

    if (reservation.id) {
      if (!(await tx.closeReservation(reservation.id, 'completed'))) {
        return { settled: false, creditsUsed: 0, remainingCredits: null }
      }
      const unused = amount - creditsUsed
      if (unused > 0) {
        const balance = await tx.giveBack(userId, unused)
        if (balance !== null) {
          await tx.insertLedger({
            userId,
            type: 'refund',
            amount: unused,
            balanceBefore: balance - unused,
            balanceAfter: balance,
            description: `Returned ${plural(unused)} not used by ${toolLabel(tool)}`,
            status: 'completed',
            toolUsed: tool,
            metadata: { reservationId: reservation.id, unused: true },
          })
          remainingCredits = balance
        }
      }
    }

    await tx.insertToolUsage({
      userId,
      tool,
      creditsUsed,
      inputData: outcome.inputData ?? null,
      outputData: outcome.outputData ?? null,
      success: true,
      processingTime: outcome.processingTime === undefined ? null : Math.round(outcome.processingTime),
    })

    return { settled: true, creditsUsed, remainingCredits }
  })
}

/**
 * Gives a reservation's credits back because the work failed: the ledger row becomes cancelled, a
 * refund row records the return, and the failed run is logged for Admin → Tools (logFailedToolRun).
 * `reason` is shown in the user's credit history, so write it for them ("the scan failed").
 *
 * Safe to call twice, and after settleCredits: only a pending reservation is refunded. Never
 * throws; if the refund cannot be written the reservation stays pending and is returned later by
 * refundStaleCreditReservations.
 */
export async function refundCredits(
  reservation: CreditReservation,
  reason: string,
  details: { error?: unknown; inputData?: unknown; processingTime?: number } = {},
  options: CreditOptions = {}
): Promise<{ refunded: boolean; creditsRefunded: number; remainingCredits: number | null }> {
  const store = options.store ?? sqlCreditStore
  const { id, userId, tool, amount } = reservation
  let remainingCredits: number | null = null

  if (id && amount > 0) {
    try {
      remainingCredits = await store.transaction(async (tx) => {
        if (!(await tx.closeReservation(id, 'cancelled'))) return null
        const balance = await tx.giveBack(userId, amount)
        if (balance === null) return null
        await tx.insertLedger({
          userId,
          type: 'refund',
          amount,
          balanceBefore: balance - amount,
          balanceAfter: balance,
          description: `Returned ${plural(amount)} for ${toolLabel(tool)} (${reason.slice(0, 200)})`,
          status: 'completed',
          toolUsed: tool,
          metadata: { reservationId: id, reason: reason.slice(0, 500) },
        })
        return balance
      })
    } catch (error) {
      console.error(`Could not refund ${plural(amount)} to ${userId} for ${tool}:`, error)
      return { refunded: false, creditsRefunded: 0, remainingCredits: null }
    }
  }

  const refunded = remainingCredits !== null
  // Log the failed run once: when the credits went back, or for a free tool that had none to return.
  if (refunded || !id) {
    await store.logFailedRun({
      userId,
      tool,
      error: details.error ?? reason,
      inputData: details.inputData,
      processingTime: details.processingTime,
    })
  }

  return { refunded, creditsRefunded: refunded ? amount : 0, remainingCredits }
}

/**
 * Returns the credits of this user's reservations that were neither settled nor refunded within 30
 * minutes, which means the run crashed or timed out. reserveCredits calls it first, so a lost run
 * is made good the next time the user starts paid work. Returns the credits given back. Never
 * throws.
 */
export async function refundStaleCreditReservations(userId: string, options: CreditOptions = {}): Promise<number> {
  const store = options.store ?? sqlCreditStore
  const now = options.now ?? new Date()
  let returned = 0
  try {
    const stale = await store.staleReservations(userId, new Date(now.getTime() - CREDIT_RESERVATION_STALE_MS), 20)
    for (const row of stale) {
      if (!row.toolUsed || !(row.toolUsed in TOOL_CREDITS)) continue
      const reservation = reservationFromLedger(row, row.toolUsed as ToolType)
      const result = await refundCredits(reservation, 'the run did not finish', {}, options)
      returned += result.creditsRefunded
    }
  } catch (error) {
    console.error(`Could not return credits from unfinished runs for ${userId}:`, error)
  }
  return returned
}

/**
 * Get user's credit transaction history
 */
export async function getCreditHistory(userId: string, limit = 50) {
  return await db.query.creditTransactions.findMany({
    where: eq(creditTransactions.userId, userId),
    orderBy: desc(creditTransactions.createdAt),
    limit
  })
}

/**
 * Get user's tool usage history
 */
export async function getToolUsageHistory(userId: string, limit = 50) {
  return await db.query.toolUsage.findMany({
    where: eq(toolUsage.userId, userId),
    orderBy: desc(toolUsage.createdAt),
    limit
  })
}

/**
 * Get user stats for dashboard
 */
export async function getUserStats(userId?: string) {
  const user = userId ? 
    await db.query.users.findFirst({ where: eq(users.id, userId) }) :
    await getUser()

  if (!user) {
    throw new Error('User not found')
  }

  const recentTransactions = await getCreditHistory(user.id, 10)
  const recentUsage = await getToolUsageHistory(user.id, 10)

  return {
    currentCredits: user.credits,
    totalCreditsEarned: user.totalCreditsEarned,
    totalCreditsUsed: user.totalCreditsUsed,
    recentTransactions,
    recentUsage,
    user
  }
} 
