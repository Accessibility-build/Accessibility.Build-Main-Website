import type { ChangeItem, RunChanges } from "@/lib/url-audit/compare"
import type { AuditFinding, Impact } from "@/lib/url-audit/types"
import type { ChangedPart } from "./fingerprint"

/**
 * The decisions behind page monitoring, kept free of the database, the network and the clock so
 * every one can be tested. The job that acts on them is lib/monitoring/process.ts.
 */

export type Cadence = "weekly" | "daily"
export type PauseReason = "user" | "no_credits" | "blocked" | "unreachable"

const HOUR = 60 * 60 * 1000
const DAY = 24 * HOUR

export const MAX_MONITORS = 10
/** How often the light check runs. */
export const CHECK_EVERY_MS = DAY
/** A full audit runs at least this often, because the light check cannot see everything. */
export const AUDIT_AT_LEAST_EVERY_MS = 30 * DAY
/** The wait before a new problem gets its second look, so a rotating banner has moved on. */
export const CONFIRM_AFTER_MS = 30 * 60 * 1000
/** Failed checks are tried again sooner than a day. */
export const RETRY_AFTER_MS = 6 * HOUR
export const FAILURES_BEFORE_PAUSE = 3
export const CONFIRM_TRIES = 3
/** An existing audit this recent is used as the starting point, so nothing is charged for one. */
export const REUSE_AUDIT_MS = 7 * DAY

const MIN_GAP_MS: Record<Cadence, number> = { weekly: 7 * DAY, daily: DAY }
/** The job runs every few minutes, so "a week later" must not slip to eight days. */
const SLACK_MS = 2 * HOUR

export const CADENCES: Record<Cadence, { label: string; most: string }> = {
  weekly: { label: "Once a week at most", most: "one a week" },
  daily: { label: "Once a day at most", most: "one a day" },
}

export const isCadence = (value: unknown): value is Cadence => value === "weekly" || value === "daily"

/** A full audit is due when its owner asked for one, when the page changed and the last one is old enough, or when it has simply been a month. */
export function auditDue(input: { cadence: Cadence; lastAuditAt: Date | null; changed: ChangedPart[]; requested: boolean; now: Date }): "first" | "asked" | "changed" | "monthly" | null {
  if (!input.lastAuditAt) return "first"
  if (input.requested) return "asked"
  const age = input.now.getTime() - input.lastAuditAt.getTime()
  if (age >= AUDIT_AT_LEAST_EVERY_MS - SLACK_MS) return "monthly"
  if (input.changed.length > 0 && age >= MIN_GAP_MS[input.cadence] - SLACK_MS) return "changed"
  return null
}

/**
 * When the next full audit can be expected: in the next job, from a date (the page has changed and
 * the owner's limit is the only thing in the way), or by a date (nothing has changed). Audits only
 * happen at a check, so it is never before the next one.
 */
export function nextAudit(input: { cadence: Cadence; lastAuditAt: Date | null; changed: ChangedPart[]; requested: boolean; nextCheckAt: Date }): { kind: "soon" } | { kind: "from" | "by"; at: Date } {
  if (!input.lastAuditAt || input.requested) return { kind: "soon" }
  const changed = input.changed.length > 0
  const allowed = input.lastAuditAt.getTime() + (changed ? MIN_GAP_MS[input.cadence] : AUDIT_AT_LEAST_EVERY_MS)
  return { kind: changed ? "from" : "by", at: new Date(Math.max(allowed, input.nextCheckAt.getTime())) }
}

export interface AlertItem {
  ruleId: string
  title: string
  impact: Impact
  elements: number | null
}

/** New problems waiting for their second look. `confirmed` means only the email is left to send. */
export interface PendingAlert {
  auditId: string
  items: AlertItem[]
  tries: number
  confirmed?: boolean
}

const SEVERE: ReadonlySet<Impact> = new Set(["critical", "serious"])
const violations = (findings: AuditFinding[]) => findings.filter((finding) => finding.outcome === "violation")

/** Every rule failing now: what a first audit starts from. */
export const failingRules = (findings: AuditFinding[]): string[] => [...new Set(violations(findings).map((finding) => finding.ruleId))]

/**
 * What a new audit means for the person watching. `suspects` are critical or serious problems they
 * have not been told about; they need a second look before an email. Everything milder, or found by
 * a check that did not run last time, joins the known rules quietly. A rule that is confirmed gone
 * leaves the known rules, so they hear about it if it comes back.
 */
export function weighAudit(known: string[], changes: RunChanges): { suspects: AlertItem[]; known: string[] } {
  const gone = new Set(changes.gone.map((item) => item.ruleId))
  const next = new Set(known.filter((rule) => !gone.has(rule)))
  for (const item of changes.firstChecked) next.add(item.ruleId)
  const suspects: AlertItem[] = []
  // `same` is included because a problem seen once and not confirmed is in the last audit too.
  for (const item of [...changes.added, ...changes.same]) {
    if (next.has(item.ruleId)) continue
    if (SEVERE.has(item.impact)) suspects.push(alertItem(item))
    else next.add(item.ruleId)
  }
  return { suspects, known: [...next] }
}

const alertItem = (item: ChangeItem): AlertItem => ({ ruleId: item.ruleId, title: item.title, impact: item.impact, elements: item.after })

/** The suspects that the second look found again. */
export function confirmSuspects(items: AlertItem[], findings: AuditFinding[]): AlertItem[] {
  const failing = new Set(failingRules(findings))
  return items.filter((item) => failing.has(item.ruleId))
}

/** What monitoring one page can cost, in credits, for the form that starts it. */
export function costSentence(cadence: Cadence, credits: number): string {
  const most = cadence === "weekly" ? "week" : "day"
  return `The daily check is free. A full audit uses ${credits} credits. It runs when the page has changed, at most once a ${most}, and once a month even if nothing changed.`
}

/** Shown after the word "Paused", so it does not repeat it. */
export const PAUSE_TEXT: Record<PauseReason, string> = {
  user: "You turned this off for now.",
  no_credits: "There were not enough credits for the next audit.",
  blocked: "The site is keeping our bot out.",
  unreachable: "The page could not be checked three times in a row.",
}
