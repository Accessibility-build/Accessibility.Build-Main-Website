/**
 * Browser side of a bulk credit grant, shared by the Credits screen (grant to an
 * audience) and the Users screen (grant to the selected accounts).
 *
 * A run has one key, made once when its dialog opens. Every request of the run
 * carries it, and the server grants each account under "run key + account id",
 * so sending the same accounts again never grants anyone twice. That is what
 * lets a run that stopped part-way be resumed: the accounts not yet confirmed
 * are simply sent again.
 */
import { chunkForBulkGrant } from '@/app/api/admin/credits/rules'

export type BulkGrantRun = {
  runKey: string
  amount: number
  reason: string
  /** Who the run is for, in words: "All accounts", "3 selected accounts". */
  audienceLabel: string
  totalAccounts: number
  /** Accounts the server has not yet confirmed as granted. Empty when the run is finished. */
  pendingUserIds: string[]
  /** Accounts granted by requests whose answer arrived. */
  granted: number
  /** Accounts a retry found already granted, because an earlier request got through without its answer arriving. */
  alreadyGranted: number
  /** What went wrong for individual accounts on the latest attempt. */
  failures: Array<{ userId: string; error: string }>
  state: 'running' | 'done' | 'stopped'
  /** Why the run stopped, when it did. */
  note: string | null
  startedAt: string
}

type BulkGrantResponse = {
  error?: string
  results?: Array<{ userId: string; outcome: 'granted' | 'already_granted' | 'failed'; error?: string }>
}

/** A fresh key for one submission. Falls back when randomUUID is missing (it needs a secure context). */
export function newSubmissionKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `k-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}${Math.random().toString(36).slice(2, 12)}`
}

export function startBulkGrantRun(input: {
  runKey: string
  amount: number
  reason: string
  audienceLabel: string
  userIds: string[]
}): BulkGrantRun {
  return {
    runKey: input.runKey,
    amount: input.amount,
    reason: input.reason,
    audienceLabel: input.audienceLabel,
    totalAccounts: input.userIds.length,
    pendingUserIds: [...input.userIds],
    granted: 0,
    alreadyGranted: 0,
    failures: [],
    state: 'running',
    note: null,
    startedAt: new Date().toISOString(),
  }
}

/** Accounts that now have the grant, whichever attempt delivered it. */
export function accountsGranted(run: BulkGrantRun): number {
  return run.totalAccounts - run.pendingUserIds.length
}

/**
 * Sends every pending account, one request per batch, and reports after each
 * batch. Stops at the first request that fails outright (a dropped connection
 * or a server error) and leaves the rest pending. Accounts the server could not
 * grant stay pending too. Call it again with the returned run to resume.
 */
export async function processBulkGrant(
  run: BulkGrantRun,
  onUpdate: (run: BulkGrantRun) => void
): Promise<BulkGrantRun> {
  let current: BulkGrantRun = { ...run, state: 'running', note: null, failures: [] }
  onUpdate(current)

  for (const batch of chunkForBulkGrant(current.pendingUserIds)) {
    let response: Response
    let payload: BulkGrantResponse

    try {
      response = await fetch('/api/admin/credits/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-idempotency-key': current.runKey },
        body: JSON.stringify({
          userIds: batch,
          amount: current.amount,
          reason: current.reason,
          idempotencyKey: current.runKey,
        }),
      })
      payload = (await response.json().catch(() => ({}))) as BulkGrantResponse
    } catch {
      current = {
        ...current,
        state: 'stopped',
        note: 'The connection dropped before the server answered. Some accounts in that batch may have been granted; resuming skips them.',
      }
      onUpdate(current)
      return current
    }

    if (!response.ok || !Array.isArray(payload.results)) {
      current = {
        ...current,
        state: 'stopped',
        note: payload.error || `The server refused the request (status ${response.status}).`,
      }
      onUpdate(current)
      return current
    }

    const results = payload.results
    const settled = new Set(results.filter((entry) => entry.outcome !== 'failed').map((entry) => entry.userId))
    current = {
      ...current,
      pendingUserIds: current.pendingUserIds.filter((id) => !settled.has(id)),
      granted: current.granted + results.filter((entry) => entry.outcome === 'granted').length,
      alreadyGranted: current.alreadyGranted + results.filter((entry) => entry.outcome === 'already_granted').length,
      failures: [
        ...current.failures,
        ...results
          .filter((entry) => entry.outcome === 'failed')
          .map((entry) => ({ userId: entry.userId, error: entry.error || 'The grant could not be saved' })),
      ],
    }
    onUpdate(current)
  }

  const left = current.pendingUserIds.length
  current = {
    ...current,
    state: left === 0 ? 'done' : 'stopped',
    note: left === 0 ? null : `${left.toLocaleString()} ${left === 1 ? 'account' : 'accounts'} could not be granted.`,
  }
  onUpdate(current)
  return current
}

const SAVED_RUN_KEY = 'admin-bulk-credit-run'

/** An unfinished run is kept in this browser, so a reload or a closed tab does not lose its place. */
export function readSavedBulkGrant(): BulkGrantRun | null {
  try {
    const raw = window.localStorage.getItem(SAVED_RUN_KEY)
    if (!raw) return null
    const saved = JSON.parse(raw) as BulkGrantRun
    const valid =
      typeof saved?.runKey === 'string' &&
      Number.isInteger(saved.amount) &&
      typeof saved.reason === 'string' &&
      Array.isArray(saved.pendingUserIds) &&
      saved.pendingUserIds.length > 0
    return valid ? { ...saved, state: 'stopped' } : null
  } catch {
    return null
  }
}

export function writeSavedBulkGrant(run: BulkGrantRun | null) {
  try {
    if (run && run.state !== 'done' && run.pendingUserIds.length > 0) {
      window.localStorage.setItem(SAVED_RUN_KEY, JSON.stringify(run))
    } else {
      window.localStorage.removeItem(SAVED_RUN_KEY)
    }
  } catch {
    // Storage can be blocked. The run can still be finished from the open page.
  }
}
