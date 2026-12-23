import type { BlockKind } from "@/lib/bot/allow"
import { compareRuns, type RunSnapshot } from "@/lib/url-audit/compare"
import type { AuditExtras, AuditFinding } from "@/lib/url-audit/types"
import { changedParts, type ChangedPart, type Fingerprint } from "./fingerprint"
import {
  CHECK_EVERY_MS,
  CONFIRM_AFTER_MS,
  CONFIRM_TRIES,
  FAILURES_BEFORE_PAUSE,
  RETRY_AFTER_MS,
  auditDue,
  confirmSuspects,
  failingRules,
  weighAudit,
  type AlertItem,
  type Cadence,
  type PauseReason,
  type PendingAlert,
} from "./rules"

/**
 * One turn for one monitored page. The scheduled job (lib/monitoring/job.ts) hands in the row and
 * everything that touches the outside world, so each path here can be tested without any of it.
 *
 * Order of a normal turn: light check, then decide. With no audit due, take the price of the check.
 * With one due, hold the price of an audit instead, audit, save, weigh what is new, and 30 minutes
 * later look again before anyone is emailed. So a turn is charged once or not at all.
 */

export interface Monitor {
  id: string
  userId: string
  url: string
  cadence: Cadence
  fingerprint: Fingerprint | null
  changed: ChangedPart[]
  knownRules: string[]
  pending: PendingAlert | null
  failures: number
  /** Its owner pressed "Audit now". */
  requested: boolean
  lastAuditId: string | null
  lastAuditAt: Date | null
}

export interface MonitorPatch {
  status?: "active" | "paused"
  pauseReason?: PauseReason | null
  fingerprint?: Fingerprint
  changed?: ChangedPart[]
  knownRules?: string[]
  pending?: PendingAlert | null
  failures?: number
  lastProblem?: string | null
  /** What is keeping our bot out. Null when the last check got in, or failed for another reason. */
  blockedBy?: BlockKind | null
  lastCheckedAt?: Date
  lastAuditId?: string
  lastAuditAt?: Date
  /** Only ever cleared here: the owner sets it. */
  auditRequestedAt?: null
  nextCheckAt?: Date
}

export type EventKind = "started" | "audited" | "alerted" | "not_confirmed" | "problem" | "paused" | "resumed" | "credits_low"

export interface PageRun {
  title: string
  findings: AuditFinding[]
  extras: AuditExtras
}

/** A check or audit that did not work: a sentence for the user, and what kept us out if the site did. */
export interface Failure {
  problem: string
  block?: BlockKind
}

export class CheckError extends Error {
  constructor(
    message: string,
    readonly block?: BlockKind,
  ) {
    super(message)
  }
}

export interface MonitorDeps {
  now: () => Date
  /** False when too little of the job's time is left for a browser audit. */
  canAudit: () => boolean
  lightCheck: (url: string, before: Fingerprint | null) => Promise<{ ok: true; fingerprint: Fingerprint } | ({ ok: false } & Failure)>
  /** Takes the price of a daily check that worked. False when the account cannot pay. */
  payCheck: (monitor: Monitor) => Promise<boolean>
  /** Holds the price of one audit. Null when the account cannot pay. */
  hold: (monitor: Monitor) => Promise<{ refund: (reason: string) => Promise<void> } | null>
  /** Throws a CheckError. */
  audit: (url: string) => Promise<PageRun>
  loadAudit: (monitor: Monitor, auditId: string) => Promise<RunSnapshot | null>
  /** Saves the run and takes the held credits. */
  save: (monitor: Monitor, run: PageRun) => Promise<string>
  /** True when the message went out, or never can (no usable address). False is worth another try. */
  sendAlert: (monitor: Monitor, alert: { auditId: string; items: AlertItem[] }) => Promise<boolean>
  /** Pauses the account's other pages when its credits run out, so it hears about it once. Returns how many. */
  pauseOthers: (monitor: Monitor) => Promise<number>
  sendPaused: (monitor: Monitor, reason: PauseReason, failure: Failure | null, others: number) => Promise<void>
  log: (monitor: Monitor, kind: EventKind, detail?: Record<string, unknown>, auditId?: string) => Promise<void>
}

export type TurnResult = { patch: MonitorPatch; outcome: "quiet" | "deferred" | "audited" | "waiting" | "alerted" | "not_confirmed" | "problem" | "paused" }

const later = (now: Date, ms: number) => new Date(now.getTime() + ms)

export async function takeTurn(monitor: Monitor, deps: MonitorDeps): Promise<TurnResult> {
  return monitor.pending ? secondLook(monitor, monitor.pending, deps) : regularTurn(monitor, deps)
}

async function pause(monitor: Monitor, deps: MonitorDeps, reason: PauseReason, failure: Failure | null, patch: MonitorPatch = {}): Promise<TurnResult> {
  await deps.log(monitor, "paused", { reason, ...(failure ? { problem: failure.problem } : {}) })
  await deps.sendPaused(monitor, reason, failure, reason === "no_credits" ? await deps.pauseOthers(monitor) : 0)
  return { outcome: "paused", patch: { ...patch, status: "paused", pauseReason: reason, lastProblem: failure?.problem ?? null, blockedBy: failure?.block ?? null, failures: 0 } }
}

/**
 * One failed check. Three in a row pause the page, so a dead or blocked page is not tried for ever.
 * robots.txt pauses it at once: that is the site's answer, not a hiccup.
 */
async function failed(monitor: Monitor, deps: MonitorDeps, { problem, block }: Failure, patch: MonitorPatch = {}): Promise<TurnResult> {
  const failures = monitor.failures + 1
  if (block === "robots" || failures >= FAILURES_BEFORE_PAUSE) return pause(monitor, deps, block ? "blocked" : "unreachable", { problem, block }, patch)
  await deps.log(monitor, "problem", { problem, failures })
  return { outcome: "problem", patch: { ...patch, failures, lastProblem: problem, blockedBy: block ?? null, nextCheckAt: later(deps.now(), RETRY_AFTER_MS) } }
}

async function regularTurn(monitor: Monitor, deps: MonitorDeps): Promise<TurnResult> {
  const now = deps.now()
  const patch: MonitorPatch = { lastCheckedAt: now }
  let changed = monitor.changed

  const check = await deps.lightCheck(monitor.url, monitor.fingerprint)
  if (!check.ok) return failed(monitor, deps, check, patch)
  // Changes add up between audits: one seen while an audit was not yet allowed still counts later.
  if (monitor.fingerprint) changed = [...new Set([...changed, ...changedParts(monitor.fingerprint, check.fingerprint)])]
  patch.fingerprint = check.fingerprint
  patch.changed = changed

  const due = auditDue({ cadence: monitor.cadence, lastAuditAt: monitor.lastAuditId ? monitor.lastAuditAt : null, changed, requested: monitor.requested, now })
  if (!due) {
    if (!(await deps.payCheck(monitor))) return pause(monitor, deps, "no_credits", null, patch)
    return { outcome: "quiet", patch: { ...patch, failures: 0, lastProblem: null, blockedBy: null, nextCheckAt: later(now, CHECK_EVERY_MS) } }
  }
  // Not enough time left in this job: stay due, and keep what the light check learned.
  if (!deps.canAudit()) return { outcome: "deferred", patch: { ...patch, nextCheckAt: now } }

  const hold = await deps.hold(monitor)
  if (!hold) return pause(monitor, deps, "no_credits", null, patch)

  let run: PageRun
  try {
    run = await deps.audit(monitor.url)
  } catch (error) {
    const problem = error instanceof Error ? error.message : "The audit did not finish."
    await hold.refund(problem)
    return failed(monitor, deps, { problem, block: error instanceof CheckError ? error.block : undefined }, patch)
  }

  const finished = deps.now()
  const previous = monitor.lastAuditId ? await deps.loadAudit(monitor, monitor.lastAuditId) : null
  const current: RunSnapshot = { auditId: "", url: monitor.url, at: finished.toISOString(), score: 0, findings: run.findings, extras: run.extras }
  const changes = previous ? compareRuns(previous, current) : null
  if (changes?.caution) {
    // A blocked or replaced page would become the next comparison's starting point, and everything
    // on the real page would then look new. It is not saved, and not charged for.
    await hold.refund("the page could not be compared")
    return failed(monitor, deps, { problem: changes.caution }, patch)
  }

  const auditId = await deps.save(monitor, run)
  const done: MonitorPatch = { ...patch, failures: 0, lastProblem: null, blockedBy: null, changed: [], lastAuditId: auditId, lastAuditAt: finished, auditRequestedAt: null, nextCheckAt: later(finished, CHECK_EVERY_MS) }

  if (!changes) {
    const known = failingRules(run.findings)
    await deps.log(monitor, "started", { problems: known.length }, auditId)
    return { outcome: "audited", patch: { ...done, knownRules: known } }
  }

  const { suspects, known } = weighAudit(monitor.knownRules, changes)
  await deps.log(monitor, "audited", { why: due, changed, added: changes.added.length, gone: changes.gone.length, same: changes.same.length, waiting: suspects.length }, auditId)
  if (suspects.length === 0) return { outcome: "audited", patch: { ...done, knownRules: known } }
  return {
    outcome: "waiting",
    patch: { ...done, knownRules: known, pending: { auditId, items: suspects, tries: 0 }, nextCheckAt: later(finished, CONFIRM_AFTER_MS) },
  }
}

/** Looks again at problems that seemed new. Part of the price of the audit that found them. */
async function secondLook(monitor: Monitor, pending: PendingAlert, deps: MonitorDeps): Promise<TurnResult> {
  const now = deps.now()
  let items = pending.items

  if (!pending.confirmed) {
    if (!deps.canAudit()) return { outcome: "deferred", patch: { nextCheckAt: now } }
    try {
      items = confirmSuspects(pending.items, (await deps.audit(monitor.url)).findings)
    } catch (error) {
      const tries = pending.tries + 1
      if (tries < CONFIRM_TRIES) return { outcome: "waiting", patch: { pending: { ...pending, tries }, nextCheckAt: later(now, CONFIRM_AFTER_MS) } }
      // Dropped, not forgotten: the rules stay out of `knownRules`, so the next audit raises them again.
      await deps.log(monitor, "problem", { problem: error instanceof Error ? error.message : "The second look did not finish.", waiting: pending.items.length }, pending.auditId)
      return { outcome: "problem", patch: { pending: null, nextCheckAt: later(now, CHECK_EVERY_MS) } }
    }
    if (items.length === 0) {
      await deps.log(monitor, "not_confirmed", { problems: pending.items.length }, pending.auditId)
      return { outcome: "not_confirmed", patch: { pending: null, nextCheckAt: later(now, CHECK_EVERY_MS) } }
    }
  }

  if (!(await deps.sendAlert(monitor, { auditId: pending.auditId, items }))) {
    // Only the email is left to do, so the next turn does not audit again.
    const tries = pending.confirmed ? pending.tries + 1 : 0
    if (tries < CONFIRM_TRIES) return { outcome: "waiting", patch: { pending: { auditId: pending.auditId, items, tries, confirmed: true }, nextCheckAt: later(now, CONFIRM_AFTER_MS) } }
    await deps.log(monitor, "problem", { problem: "The alert email could not be sent.", problems: items.length }, pending.auditId)
    return { outcome: "problem", patch: { pending: null, nextCheckAt: later(now, CHECK_EVERY_MS) } }
  }

  await deps.log(monitor, "alerted", { problems: items.map(({ title, impact }) => ({ title, impact })) }, pending.auditId)
  return {
    outcome: "alerted",
    patch: { pending: null, knownRules: [...new Set([...monitor.knownRules, ...items.map((item) => item.ruleId)])], nextCheckAt: later(now, CHECK_EVERY_MS) },
  }
}
