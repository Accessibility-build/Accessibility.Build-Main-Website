import { headers } from 'next/headers'
import { db } from '@/lib/db'
import { trialUsage } from '@/lib/db/schema'
import { eq, and, gte, sql } from 'drizzle-orm'
import { getClientIp, type HeaderReader } from '@/lib/client-ip'

export interface TrialLimitResult {
  allowed: boolean
  remaining: number
  resetTime: Date
  message: string
}

/** Free uses are counted over a rolling window of this length, not a calendar day. */
export const TRIAL_WINDOW_MS = 24 * 60 * 60 * 1000
/**
 * A reservation that was never completed or released (the run crashed or timed out) stops counting
 * against the visitor after this long. Longer than the longest function run (300 seconds).
 */
export const TRIAL_PENDING_TTL_MS = 10 * 60 * 1000
/** `error_message` value that marks a row as a reservation whose run has not finished. */
const PENDING_MARKER = 'reservation:pending'

// Trial limits configuration
const TRIAL_LIMITS = {
  perIP: 5,              // 5 uses per IP in any 24 hours
  blockedTools: [        // Tools that require authentication
    'accessibility_code_generator'
  ],
  // Tighter per-tool caps, counted inside the same 24 hour window. The URL
  // auditor launches a headless browser and an AI summary per run, so an
  // anonymous visitor gets one scan a day. It was fully blocked until
  // Sept 2026; opening a single free scan is what lets search traffic reach
  // the one tool that produces a domain plus real findings.
  perTool: {
    url_accessibility_auditor: 1,
    // The alt text checker's AI review sends one batch of up to eight images to a vision model for free visitors.
    alt_text_checker: 2,
  } as Record<string, number>,
  // Tools that run entirely in the visitor's browser: no model call, no page fetch, no headless
  // browser. Only these may be let through when usage cannot be read. Everything else fails closed.
  failOpenTools: [
    'contrast_checker',
    'color_palette_generator',
    'password_generator',
    'json_formatter',
    'base64_converter',
    'image_color_picker',
    'url_encoder_decoder',
  ],
}

const TRIAL_STATUS_TOOLS = [
  'alt_text_generator',
  'contrast_checker',
  'accessibility_audit_helper',
] as const

// ---------------------------------------------------------------------------
// Decision logic (pure: no database, no request)
// ---------------------------------------------------------------------------

/** The columns of a trial_usage row that decide whether it still counts. */
export interface TrialUsageRow {
  tool: string
  success: boolean
  errorMessage: string | null
  createdAt: Date
}

export type TrialReason =
  | 'ok'
  | 'sign_in_required'
  | 'unverified' // no trustworthy visitor address on the request
  | 'tool_limit' // this tool's own cap
  | 'trial_limit' // the allowance shared by all tools
  | 'in_progress' // an earlier run from the same address has not finished
  | 'unavailable' // usage could not be read or written

export interface TrialDecision {
  allowed: boolean
  reason: TrialReason
  /** Free uses left, before the one being asked about is taken. */
  remaining: number
  /** The cap that applies to this tool: its own when it has one, otherwise the shared allowance. */
  limit: number
  /** Uses counted against `limit` in the current window. */
  used: number
  /** Refused: when the next free use opens. Allowed: when the oldest counted use leaves the window. */
  resetAt: Date
  message: string
}

/**
 * Whether a row still uses up one of the visitor's free runs. Completed runs count for 24 hours.
 * A reservation that is still pending counts for ten minutes, so a crashed run gives the use back.
 */
export function countsTowardTrialLimit(row: TrialUsageRow, now: Date = new Date()): boolean {
  const age = now.getTime() - row.createdAt.getTime()
  if (age > TRIAL_WINDOW_MS) return false
  if (row.success) return true
  return row.errorMessage === PENDING_MARKER && age <= TRIAL_PENDING_TTL_MS
}

/** "in about 3 hours", for the refusal messages. */
export function describeWait(until: Date, now: Date = new Date()): string {
  const minutes = Math.ceil((until.getTime() - now.getTime()) / 60_000)
  if (minutes <= 1) return 'in about a minute'
  if (minutes < 60) return `in about ${minutes} minutes`
  const hours = Math.round(minutes / 60)
  return hours === 1 ? 'in about an hour' : `in about ${hours} hours`
}

function allowedMessage(remaining: number): string {
  if (remaining <= 0) return 'That was your last free trial use for now. It comes back in 24 hours.'
  return `${remaining} free trial ${remaining === 1 ? 'use' : 'uses'} left. Each one comes back 24 hours after it is used.`
}

function refusal(reason: TrialReason, message: string, now: Date): TrialDecision {
  return { allowed: false, reason, remaining: 0, limit: 0, used: 0, resetAt: now, message }
}

/** The answer when usage could not be read or written: closed, unless the tool costs nothing to run. */
function unavailable(toolName: string, now: Date): TrialDecision {
  if (TRIAL_LIMITS.failOpenTools.includes(toolName)) {
    return {
      allowed: true,
      reason: 'unavailable',
      remaining: 1,
      limit: TRIAL_LIMITS.perIP,
      used: 0,
      resetAt: now,
      message: 'Trial verification unavailable. Limited access granted.',
    }
  }
  return refusal('unavailable', 'Free runs are temporarily unavailable. Please sign in or try again shortly.', now)
}

/**
 * When a slot opens under `cap`, given the rows counted against it. A completed run frees its slot
 * 24 hours after it was made; a pending reservation frees it after ten minutes if it never finishes.
 */
function slotOpens(rows: TrialUsageRow[], cap: number): { at: number; waitsOnPending: boolean } {
  const expiries = rows
    .map((row) => ({ at: row.createdAt.getTime() + (row.success ? TRIAL_WINDOW_MS : TRIAL_PENDING_TTL_MS), pending: !row.success }))
    .sort((a, b) => a.at - b.at)
  const mustExpire = expiries.slice(0, Math.max(1, rows.length - cap + 1))
  const last = mustExpire[mustExpire.length - 1]
  return { at: last ? last.at : 0, waitsOnPending: mustExpire.some((expiry) => expiry.pending) }
}

/**
 * Decides whether a visitor with these trial_usage rows may make one more free run of `toolName`.
 * `rows` may hold anything for the visitor's address; rows that no longer count are ignored.
 */
export function decideTrialUse(toolName: string, rows: TrialUsageRow[], now: Date = new Date()): TrialDecision {
  if (TRIAL_LIMITS.blockedTools.includes(toolName)) {
    return refusal('sign_in_required', 'This tool requires authentication. Please sign in to continue.', now)
  }

  const counted = rows.filter((row) => countsTowardTrialLimit(row, now))
  const forTool = counted.filter((row) => row.tool === toolName)
  const toolCap = TRIAL_LIMITS.perTool[toolName]
  const limit = toolCap === undefined ? TRIAL_LIMITS.perIP : Math.min(toolCap, TRIAL_LIMITS.perIP)
  const sharedLeft = TRIAL_LIMITS.perIP - counted.length
  const toolLeft = toolCap === undefined ? Infinity : toolCap - forTool.length
  const remaining = Math.max(0, Math.min(sharedLeft, toolLeft))
  const used = Math.max(0, limit - remaining)

  if (remaining > 0) {
    const oldest = counted.reduce((earliest, row) => Math.min(earliest, row.createdAt.getTime()), now.getTime())
    return { allowed: true, reason: 'ok', remaining, limit, used, resetAt: new Date(oldest + TRIAL_WINDOW_MS), message: allowedMessage(remaining) }
  }

  const waits = [
    ...(sharedLeft <= 0 ? [slotOpens(counted, TRIAL_LIMITS.perIP)] : []),
    ...(toolCap !== undefined && toolLeft <= 0 ? [slotOpens(forTool, toolCap)] : []),
  ]
  const resetAt = new Date(Math.max(...waits.map((wait) => wait.at)))
  const wait = describeWait(resetAt, now)
  const blocked = { allowed: false, remaining: 0, limit, used, resetAt }

  if (waits.some((entry) => entry.waitsOnPending)) {
    return {
      ...blocked,
      reason: 'in_progress',
      message: `A free run from your connection is still in progress. If it does not finish, you can try again ${wait}.`,
    }
  }
  if (toolCap !== undefined && toolLeft <= 0) {
    const message =
      toolName === 'url_accessibility_auditor'
        ? `You have used your free scan for now. The next one opens ${wait}. Create a free account for 100 credits, enough for 20 more audits with saved history.`
        : `You have used ${toolCap === 1 ? 'your free run' : `your ${toolCap} free runs`} of this tool for now. The next one opens ${wait}. Create a free account to keep going with credits.`
    return { ...blocked, reason: 'tool_limit', message }
  }
  return {
    ...blocked,
    reason: 'trial_limit',
    message: `Trial limit reached. You can try ${TRIAL_LIMITS.perIP} tools in any 24 hours, and your next free use opens ${wait}.`,
  }
}

// ---------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------

/** The statements a reservation runs while it holds the visitor's lock. */
export interface TrialStoreTx {
  recentUsage(ip: string, since: Date): Promise<TrialUsageRow[]>
  /** Inserts the pending row and returns its id. */
  insertPending(row: { ip: string; tool: string; userAgent?: string; now: Date }): Promise<string>
}

/** Everything this module asks of the database. Tests pass an in-memory one through `options.store`. */
export interface TrialStore {
  recentUsage(ip: string, since: Date): Promise<TrialUsageRow[]>
  /**
   * Runs `work` in one transaction that holds a lock for this address, so two reservations for the
   * same visitor are never decided at the same time.
   */
  withVisitorLock<T>(ip: string, work: (tx: TrialStoreTx) => Promise<T>): Promise<T>
  /** Marks a pending reservation successful. False when there was no pending row with that id. */
  complete(id: string, data: { inputData?: unknown; outputData?: unknown; now: Date }): Promise<boolean>
  /** Deletes a pending reservation. False when there was no pending row with that id. */
  release(id: string): Promise<boolean>
}

function selectRecentUsage(executor: Pick<typeof db, 'select'>, ip: string, since: Date): Promise<TrialUsageRow[]> {
  return executor
    .select({
      tool: trialUsage.tool,
      success: trialUsage.success,
      errorMessage: trialUsage.errorMessage,
      createdAt: trialUsage.createdAt,
    })
    .from(trialUsage)
    .where(and(eq(trialUsage.ipAddress, ip), gte(trialUsage.createdAt, since)))
}

/** Matches a row only while it is still a pending reservation, so a finished run is never touched. */
function pendingReservation(id: string) {
  return and(eq(trialUsage.id, id), eq(trialUsage.success, false), eq(trialUsage.errorMessage, PENDING_MARKER))
}

const sqlTrialStore: TrialStore = {
  recentUsage: (ip, since) => selectRecentUsage(db, ip, since),

  withVisitorLock: (ip, work) =>
    db.transaction(async (tx) => {
      // Reservations for one address queue here. The lock belongs to the transaction, so it is
      // released at commit or rollback and nothing stays behind on the pooled connection. A bare
      // INSERT ... SELECT ... WHERE count < limit would not be enough: two of them running at once
      // each count the rows as they were before the other's insert.
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('trial_usage'), hashtext(${ip}))`)
      return work({
        recentUsage: (address, since) => selectRecentUsage(tx, address, since),
        insertPending: async (row) => {
          const [inserted] = await tx
            .insert(trialUsage)
            .values({
              ipAddress: row.ip,
              tool: row.tool as (typeof trialUsage.$inferInsert)['tool'],
              usageCount: 1,
              userAgent: row.userAgent,
              // Pending rows are success = false so Admin → Tools does not count them as runs.
              success: false,
              errorMessage: PENDING_MARKER,
              createdAt: row.now,
              updatedAt: row.now,
            })
            .returning({ id: trialUsage.id })
          return inserted.id
        },
      })
    }),

  complete: async (id, data) => {
    const updated = await db
      .update(trialUsage)
      .set({
        success: true,
        errorMessage: null,
        ...(data.inputData !== undefined ? { inputData: data.inputData } : {}),
        ...(data.outputData !== undefined ? { outputData: data.outputData } : {}),
        updatedAt: data.now,
      })
      .where(pendingReservation(id))
      .returning({ id: trialUsage.id })
    return updated.length > 0
  },

  release: async (id) => {
    const removed = await db.delete(trialUsage).where(pendingReservation(id)).returning({ id: trialUsage.id })
    return removed.length > 0
  },
}

/** The visitor's address and user agent, from the given headers or the current request's. */
async function visitorFrom(source?: HeaderReader): Promise<{ ip: string | null; userAgent?: string }> {
  try {
    const headerList = source ?? (await headers())
    return { ip: getClientIp(headerList), userAgent: headerList.get('user-agent') || undefined }
  } catch (error) {
    console.error('Error reading request headers for trial usage:', error)
    return { ip: null }
  }
}

// ---------------------------------------------------------------------------
// Reserve, then complete or release
// ---------------------------------------------------------------------------

export interface TrialUseOptions {
  /** Headers to read the visitor's address from. Defaults to the current request's (next/headers). */
  headers?: HeaderReader
  /** For tests: an in-memory store and a fixed clock. */
  store?: TrialStore
  now?: Date
}

export interface TrialReservation {
  allowed: boolean
  /**
   * Pass to completeTrialUse or releaseTrialUse. Null when the use was refused, and when a
   * browser-only tool was let through because usage could not be recorded.
   */
  reservationId: string | null
  /** Free uses left after this one. */
  remaining: number
  resetAt: Date
  message: string
  reason: TrialReason
}

/**
 * Takes one of the visitor's free uses before the work starts. Parallel requests from the same
 * address are decided one at a time, so they cannot all pass. When the work succeeds call
 * completeTrialUse; when it fails call releaseTrialUse so the failure does not cost a free use.
 * A database error refuses the use for every tool that calls a model, fetches a page or launches
 * Chrome.
 */
export async function reserveTrialUse(toolName: string, options: TrialUseOptions = {}): Promise<TrialReservation> {
  const now = options.now ?? new Date()
  const store = options.store ?? sqlTrialStore
  const reply = (decision: TrialDecision, reservationId: string | null = null): TrialReservation => ({
    allowed: decision.allowed,
    reservationId,
    remaining: decision.remaining,
    resetAt: decision.resetAt,
    message: decision.message,
    reason: decision.reason,
  })

  if (TRIAL_LIMITS.blockedTools.includes(toolName)) return reply(decideTrialUse(toolName, [], now))

  const visitor = await visitorFrom(options.headers)
  const ip = visitor.ip
  if (!ip) return reply(refusal('unverified', 'Unable to verify trial usage. Please try again.', now))

  try {
    return await store.withVisitorLock(ip, async (tx) => {
      const rows = await tx.recentUsage(ip, new Date(now.getTime() - TRIAL_WINDOW_MS))
      const decision = decideTrialUse(toolName, rows, now)
      if (!decision.allowed) return reply(decision)
      const reservationId = await tx.insertPending({ ip, tool: toolName, userAgent: visitor.userAgent, now })
      const remaining = decision.remaining - 1
      return reply({ ...decision, remaining, message: allowedMessage(remaining) }, reservationId)
    })
  } catch (error) {
    console.error('Error reserving trial use:', error)
    return reply(unavailable(toolName, now))
  }
}

/**
 * Marks a reserved use as a successful run and stores what recordTrialUsage used to store. Returns
 * true when the row was updated. Never throws: if it cannot be written the reservation simply
 * lapses after ten minutes.
 */
export async function completeTrialUse(
  reservationId: string | null | undefined,
  data: { inputData?: unknown; outputData?: unknown } = {},
  options: Pick<TrialUseOptions, 'store' | 'now'> = {}
): Promise<boolean> {
  if (!reservationId) return false
  try {
    return await (options.store ?? sqlTrialStore).complete(reservationId, { ...data, now: options.now ?? new Date() })
  } catch (error) {
    console.error('Error completing trial use:', error)
    return false
  }
}

/**
 * Removes a reservation whose work failed, so the failure does not use up a free run. Returns true
 * when a pending row was removed; a completed run is never removed. Never throws.
 */
export async function releaseTrialUse(
  reservationId: string | null | undefined,
  options: Pick<TrialUseOptions, 'store'> = {}
): Promise<boolean> {
  if (!reservationId) return false
  try {
    return await (options.store ?? sqlTrialStore).release(reservationId)
  } catch (error) {
    console.error('Error releasing trial use:', error)
    return false
  }
}

// ---------------------------------------------------------------------------
// Check, then record (superseded)
// ---------------------------------------------------------------------------

function asLimitResult(decision: TrialDecision): TrialLimitResult {
  return { allowed: decision.allowed, remaining: decision.remaining, resetTime: decision.resetAt, message: decision.message }
}

/**
 * @deprecated Use reserveTrialUse before the work, then completeTrialUse or releaseTrialUse. A check
 * here followed by recordTrialUsage after the work lets parallel requests all pass the check.
 */
export async function checkTrialLimit(
  toolName: string,
  _sessionId?: string
): Promise<TrialLimitResult> {
  const now = new Date()
  if (TRIAL_LIMITS.blockedTools.includes(toolName)) return asLimitResult(decideTrialUse(toolName, [], now))

  const { ip } = await visitorFrom()
  if (!ip) return asLimitResult(refusal('unverified', 'Unable to verify trial usage. Please try again.', now))

  try {
    const rows = await sqlTrialStore.recentUsage(ip, new Date(now.getTime() - TRIAL_WINDOW_MS))
    return asLimitResult(decideTrialUse(toolName, rows, now))
  } catch (error) {
    console.error('Error checking trial limit:', error)
    // A tool that costs money to run must not become unlimited because the usage lookup failed.
    return asLimitResult(unavailable(toolName, now))
  }
}

/**
 * Records one anonymous use and returns the new row id, or null when it could
 * not be written. `data` lets a tool keep what was submitted and what came back,
 * which the URL auditor uses to hold the full result until the visitor unlocks it.
 *
 * @deprecated Use reserveTrialUse before the work and completeTrialUse(reservationId, data) after
 * it; the reservation id is the row id this function returns.
 */
export async function recordTrialUsage(
  toolName: string,
  _sessionId?: string,
  data?: { inputData?: unknown; outputData?: unknown }
): Promise<string | null> {
  try {
    const { ip: clientIP, userAgent } = await visitorFrom()

    if (!clientIP) {
      console.warn('Could not record trial usage: IP address unavailable')
      return null
    }

    const [row] = await db.insert(trialUsage).values({
      ipAddress: clientIP,
      tool: toolName as (typeof trialUsage.$inferInsert)["tool"],
      usageCount: 1,
      userAgent,
      success: true,
      ...(data?.inputData !== undefined ? { inputData: data.inputData } : {}),
      ...(data?.outputData !== undefined ? { outputData: data.outputData } : {}),
      createdAt: new Date(),
    }).returning({ id: trialUsage.id })

    return row?.id ?? null

  } catch (error) {
    console.error('Error recording trial usage:', error)
    // Don't throw error - this shouldn't block the user
    return null
  }
}

/**
 * One tool's free-use status. GET /api/trial-status returns an array of these and
 * hooks/use-trial-status.ts reads the same fields (`resetTime` arrives as an ISO string).
 */
export interface TrialStatusEntry extends TrialLimitResult {
  tool: string
  /** The cap that applies to this tool in any 24 hours. */
  limit: number
  /** Uses counted against `limit` so far. */
  used: number
}

/** Free-use status for the tools shown in the guest banner, from a single read of the visitor's usage. */
export async function getAllTrialStatus(): Promise<TrialStatusEntry[]> {
  try {
    const now = new Date()
    const { ip } = await visitorFrom()
    let rows: TrialUsageRow[] | null = null
    if (ip) {
      try {
        rows = await sqlTrialStore.recentUsage(ip, new Date(now.getTime() - TRIAL_WINDOW_MS))
      } catch (error) {
        console.error('Error reading trial usage:', error)
      }
    }

    return TRIAL_STATUS_TOOLS.map((tool) => {
      const decision = !ip
        ? refusal('unverified', 'Unable to verify trial usage. Please try again.', now)
        : rows
          ? decideTrialUse(tool, rows, now)
          : unavailable(tool, now)
      return { tool, ...asLimitResult(decision), limit: decision.limit, used: decision.used }
    })
  } catch (error) {
    console.error('Error getting all trial status:', error)
    return []
  }
}
