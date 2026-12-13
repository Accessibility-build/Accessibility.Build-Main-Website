import type { CreditReservation, CreditSettlement, ReserveCreditsInput, ReserveCreditsResult, ToolType } from "@/lib/credits"
import type { TrialReservation } from "@/lib/trial-usage"
import type { HeaderReader } from "@/lib/client-ip"

/**
 * One paid or free-trial run of an AI tool, from "may this person run it?" to "it finished" or
 * "it failed". Routes call startToolRun before any model call and send nothing from the model until
 * it has answered `ok: true`; then exactly one of run.finish (the work succeeded) or run.cancel (it
 * failed, timed out or the visitor left).
 *
 *   signed-in user   credits are reserved, then settled or refunded (lib/credits.ts)
 *   guest            a free use is reserved, then completed or released (lib/trial-usage.ts)
 *   unlimited access nothing is charged or counted
 *
 * Only types are imported here, so the logic can be tested with in-memory stand-ins. The functions
 * that touch the database are bound in tool-run.ts.
 */

export const PRICING_URL = "/pricing"

export interface ToolRefusal {
  status: number
  body: { error: string; code: string } & Record<string, unknown>
}

/** Thrown by run.finish when a retried submission turns out not to be paid for. */
export class ToolRefusalError extends Error {
  readonly refusal: ToolRefusal
  constructor(refusal: ToolRefusal) {
    super(refusal.body.error)
    this.name = "ToolRefusalError"
    this.refusal = refusal
  }
}

export interface TrialReceipt {
  /** Free uses left after this one. */
  remaining: number
  /** ISO time: when the next free use opens, or when the oldest counted use leaves the 24 hour window. */
  resetTime: string
  /** The sentence the trial API wrote about what is left. */
  message: string
}

/** Merged into the JSON a route returns on success. */
export interface ToolRunReceipt {
  creditsUsed: number
  remainingCredits: number
  /** An earlier request with the same idempotency key already paid for this submission. */
  replayed?: true
  unlimitedAccess?: true
  trialStatus?: TrialReceipt
}

export interface ToolRunOutcome {
  inputData?: unknown
  outputData?: unknown
  processingTime?: number
}

export interface ToolRun {
  mode: "credits" | "trial" | "unlimited"
  /** True when an earlier request with the same idempotency key made the reservation. */
  replayed: boolean
  /** Records the finished run. Call only once the result is ready to send. */
  finish(outcome?: ToolRunOutcome): Promise<ToolRunReceipt>
  /**
   * Gives the credits or the free use back. `reason` is shown in the user's credit history, so
   * write it for them ("the analysis failed"). Safe to call twice, and a no-op after finish.
   */
  cancel(reason: string, details?: { error?: unknown; inputData?: unknown; processingTime?: number }): Promise<void>
}

export type ToolRunStart = { ok: true; run: ToolRun } | { ok: false; refusal: ToolRefusal }

export interface StartToolRunInput {
  tool: ToolType
  /** The signed-in user's id, or null for a guest. */
  userId: string | null
  /** The request carries a valid unlimited-access cookie. */
  unlimited?: boolean
  /** From the x-idempotency-key header: the same value on a retry means the same submission. */
  idempotencyKey?: string | null
  /** The request's headers, which hold the guest's address. */
  headers?: HeaderReader
  /** Kept on the credit ledger row. */
  metadata?: Record<string, unknown>
  /** Credits to hold. Defaults to the tool's price. */
  amount?: number
}

/** Everything the gate asks of lib/credits.ts and lib/trial-usage.ts. */
export interface ToolRunDeps {
  reserveCredits(input: ReserveCreditsInput): Promise<ReserveCreditsResult>
  settleCredits(reservation: CreditReservation, outcome: CreditSettlement): Promise<{ settled: boolean; creditsUsed: number; remainingCredits: number | null }>
  refundCredits(reservation: CreditReservation, reason: string, details?: { error?: unknown; inputData?: unknown; processingTime?: number }): Promise<unknown>
  getUserCredits(userId: string): Promise<number>
  reserveTrialUse(tool: string, options?: { headers?: HeaderReader }): Promise<TrialReservation>
  completeTrialUse(reservationId: string | null, data?: { inputData?: unknown; outputData?: unknown }): Promise<boolean>
  releaseTrialUse(reservationId: string | null): Promise<boolean>
}

/** Accepts the header value only when it looks like a key a client would generate. */
export function readIdempotencyKey(value: string | null | undefined): string | null {
  const key = typeof value === "string" ? value.trim() : ""
  return /^[A-Za-z0-9._:-]{8,200}$/.test(key) ? key : null
}

function credits(amount: number) {
  return `${amount} credit${amount === 1 ? "" : "s"}`
}

function creditRefusal(result: Extract<ReserveCreditsResult, { ok: false }>): ToolRefusal {
  if (result.reason === "insufficient_credits") {
    return {
      status: 402,
      body: {
        error: `Insufficient credits. This needs ${credits(result.required)} and you have ${result.balance}.`,
        code: "INSUFFICIENT_CREDITS",
        required: result.required,
        balance: result.balance,
        pricingUrl: PRICING_URL,
      },
    }
  }
  if (result.reason === "account_inactive") {
    return {
      status: 403,
      body: { error: "This account is inactive. Please contact support to restore access.", code: "ACCOUNT_INACTIVE" },
    }
  }
  return {
    status: 404,
    body: {
      error: "We could not find your account record. Please sign out, sign in again and retry. If it keeps happening, contact support.",
      code: "USER_NOT_FOUND",
    },
  }
}

function trialRefusal(trial: TrialReservation): ToolRefusal {
  const trialStatus: TrialReceipt = { remaining: 0, resetTime: trial.resetAt.toISOString(), message: trial.message }
  if (trial.reason === "sign_in_required") {
    return { status: 401, body: { error: "This tool needs a free account. Please sign in to continue.", code: "SIGN_IN_REQUIRED" } }
  }
  if (trial.reason === "in_progress") {
    return { status: 409, body: { error: trial.message, code: "TRIAL_IN_PROGRESS", trialStatus } }
  }
  if (trial.reason === "unverified" || trial.reason === "unavailable") {
    return { status: 503, body: { error: trial.message, code: "TRIAL_UNAVAILABLE" } }
  }
  return { status: 403, body: { error: trial.message, code: "TRIAL_LIMIT_EXCEEDED", reason: trial.reason, trialStatus } }
}

const UNAVAILABLE: ToolRefusal = {
  status: 503,
  body: { error: "We could not check your allowance just now. Nothing was charged. Please try again in a moment.", code: "USAGE_UNAVAILABLE" },
}

/** How long one reservation's retry is remembered. Longer than the credit idempotency window. */
const REPLAY_MEMORY_MS = 15 * 60 * 1000

export function createToolRunner(deps: ToolRunDeps) {
  // A retry with the same idempotency key is not charged again, which would otherwise let one
  // payment buy any number of runs for ten minutes. Each reservation therefore gets one retried
  // run. The count is kept in memory, so it is per server instance: a brake, like the rate limiter.
  const replayed = new Map<string, number>()

  function allowReplay(reservationId: string, now: number): boolean {
    for (const [id, at] of replayed) {
      if (now - at > REPLAY_MEMORY_MS) replayed.delete(id)
    }
    if (replayed.has(reservationId)) return false
    replayed.set(reservationId, now)
    return true
  }

  function unlimitedRun(userId: string | null): ToolRun {
    return {
      mode: "unlimited",
      replayed: false,
      async finish() {
        let remainingCredits = 0
        if (userId) {
          try {
            remainingCredits = await deps.getUserCredits(userId)
          } catch {
            remainingCredits = 0
          }
        }
        return { creditsUsed: 0, remainingCredits, unlimitedAccess: true }
      },
      async cancel() {},
    }
  }

  function trialRun(trial: TrialReservation): ToolRun {
    let open = true
    return {
      mode: "trial",
      replayed: false,
      async finish(outcome = {}) {
        if (open) {
          open = false
          await deps.completeTrialUse(trial.reservationId, { inputData: outcome.inputData, outputData: outcome.outputData })
        }
        return {
          creditsUsed: 0,
          remainingCredits: 0,
          trialStatus: { remaining: trial.remaining, resetTime: trial.resetAt.toISOString(), message: trial.message },
        }
      },
      async cancel() {
        if (!open) return
        open = false
        await deps.releaseTrialUse(trial.reservationId)
      },
    }
  }

  function creditRun(input: StartToolRunInput & { userId: string }, first: CreditReservation, isReplay: boolean): ToolRun {
    let open = true
    return {
      mode: "credits",
      replayed: isReplay,
      async finish(outcome = {}) {
        let reservation = first
        let remaining: number | null = null
        let used = reservation.amount
        if (open) {
          open = false
          const settlement: CreditSettlement = { success: true, ...outcome }
          try {
            let result = await deps.settleCredits(reservation, settlement)
            if (!result.settled && isReplay) {
              // The reservation is no longer pending. Either the first request finished and paid, or
              // it failed and was refunded after this retry had already been let through. Ask again
              // with the same key: a paid reservation is found and nothing happens, a refunded one
              // is not found and the credits are taken now, before the result is sent.
              const again = await deps.reserveCredits({
                userId: input.userId,
                tool: input.tool,
                amount: reservation.amount,
                metadata: input.metadata,
                idempotencyKey: input.idempotencyKey,
              })
              if (!again.ok) throw new ToolRefusalError(creditRefusal(again))
              if (!again.replayed) {
                reservation = again.reservation
                result = await deps.settleCredits(reservation, settlement)
              }
            }
            if (result.settled) used = result.creditsUsed
            remaining = result.remainingCredits
          } catch (error) {
            if (error instanceof ToolRefusalError) throw error
            // The debit already stands; a failed write here must not cost the person their result.
            console.error(`Could not settle ${input.tool} credits for ${input.userId}:`, error)
          }
        }
        return {
          creditsUsed: used,
          remainingCredits: remaining ?? reservation.balanceAfter,
          ...(isReplay ? { replayed: true as const } : {}),
        }
      },
      async cancel(reason, details) {
        if (!open) return
        open = false
        // A retry never refunds the reservation the first request made: that request may still
        // finish and deliver. If neither does, the credits come back as an unfinished run.
        if (isReplay) return
        await deps.refundCredits(first, reason, details)
      },
    }
  }

  return async function startToolRun(input: StartToolRunInput): Promise<ToolRunStart> {
    if (input.unlimited) return { ok: true, run: unlimitedRun(input.userId) }

    if (!input.userId) {
      let trial: TrialReservation
      try {
        trial = await deps.reserveTrialUse(input.tool, { headers: input.headers })
      } catch (error) {
        console.error(`Could not reserve a free use of ${input.tool}:`, error)
        return { ok: false, refusal: UNAVAILABLE }
      }
      if (!trial.allowed) return { ok: false, refusal: trialRefusal(trial) }
      return { ok: true, run: trialRun(trial) }
    }

    const userId = input.userId
    let reserved: ReserveCreditsResult
    try {
      reserved = await deps.reserveCredits({
        userId,
        tool: input.tool,
        amount: input.amount,
        metadata: input.metadata,
        idempotencyKey: input.idempotencyKey,
      })
    } catch (error) {
      console.error(`Could not reserve ${input.tool} credits for ${userId}:`, error)
      return { ok: false, refusal: UNAVAILABLE }
    }
    if (!reserved.ok) return { ok: false, refusal: creditRefusal(reserved) }

    if (reserved.replayed && reserved.reservation.id && !allowReplay(reserved.reservation.id, Date.now())) {
      return {
        ok: false,
        refusal: {
          status: 409,
          body: {
            error: "This request was already sent and retried once. Nothing more was charged. Please submit it again as a new request.",
            code: "DUPLICATE_REQUEST",
          },
        },
      }
    }

    return { ok: true, run: creditRun({ ...input, userId }, reserved.reservation, reserved.replayed) }
  }
}
