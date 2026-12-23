import type { BlockKind } from "@/lib/bot/allow"
import type { AuditFinding } from "@/lib/url-audit/types"
import type { ChangedPart } from "./fingerprint"
import { PAUSE_TEXT, type Cadence, type PauseReason, type Prices } from "./rules"

/** What the monitoring dashboard is given, and how it is put into words. Client-safe: no server or Node imports. */

export const MONITORING_PATH = "/dashboard/monitoring"
export const NEW_MONITOR_PATH = `${MONITORING_PATH}/new`
export const monitorPath = (id: string) => `${MONITORING_PATH}/${id}`
export const reportPath = (id: string, auditId: string) => `${MONITORING_PATH}/${id}/reports/${auditId}`

export type MonitorReply<T = unknown> = ({ ok: true } & T) | { ok: false; error: string; monitorId?: string; block?: BlockKind; url?: string }

export interface MonitorEvent {
  id: string
  monitorId: string
  kind: string
  detail: Record<string, unknown>
  auditId: string | null
  at: string
}

export interface MonitoredPage {
  id: string
  url: string
  /** The page's title from its last audit, or its address. */
  name: string
  cadence: Cadence
  status: "active" | "paused"
  pauseReason: PauseReason | null
  /** What went wrong at the last check. */
  problem: string | null
  /** Set when the site is keeping our bot out, which its owner can change. */
  blockedBy: BlockKind | null
  changed: ChangedPart[]
  /** New problems waiting for their second look. */
  waiting: number
  /** Its owner asked for an audit that has not run yet. */
  requested: boolean
  lastCheckedAt: string | null
  lastAuditId: string | null
  lastAuditAt: string | null
  score: number | null
  /** The score in the audit before, to compare with. */
  scoreBefore: number | null
  critical: number
  serious: number
}

export interface MonitoringHome {
  credits: number
  prices: Prices
  max: number
  /** Where alerts go. Null when the account has no usable address. */
  email: string | null
  pages: MonitoredPage[]
  activity: MonitorEvent[]
}

export interface PageAudit {
  auditId: string
  at: string
  why: "first" | "yours" | "asked" | "changed" | "monthly"
  score: number
  critical: number
  serious: number
  /** Against the audit before. Null for the first one. */
  added: number | null
  gone: number | null
}

export interface PageDetail extends Omit<MonitoringHome, "pages" | "activity" | "max"> {
  page: MonitoredPage
  /** Newest first. */
  audits: PageAudit[]
  events: MonitorEvent[]
  /** Critical and serious problems in the last audit, most severe first. `isNew` ones were not in the audit before. */
  problems: (Pick<AuditFinding, "ruleId" | "title" | "impact" | "nodeCount"> & { isNew: boolean })[]
  /** Moderate and minor problems in the last audit. */
  milder: number
  next: { kind: "soon" } | { kind: "from" | "by"; at: string }
}

const CHANGED_PART: Record<ChangedPart, string> = { text: "its text", structure: "its headings, links or forms", assets: "its styles or scripts" }
const plural = (n: number, word: string) => `${n.toLocaleString("en")} ${n === 1 ? word : `${word}s`}`
const list = (items: string[]) => new Intl.ListFormat("en", { type: "conjunction" }).format(items)

export type PageState = "needs_you" | "checking" | "starting" | "paused" | "on"

/** One word for where a page stands. "Needs you" is monitoring that stopped by itself, or that the site is keeping out. */
export function stateOf(page: Pick<MonitoredPage, "status" | "pauseReason" | "blockedBy" | "problem" | "waiting" | "lastAuditId" | "requested">): PageState {
  if (page.status === "paused") return page.pauseReason && page.pauseReason !== "user" ? "needs_you" : "paused"
  if (page.blockedBy) return "needs_you"
  if (page.waiting > 0) return "checking"
  if (!page.problem && (!page.lastAuditId || page.requested)) return "starting"
  return "on"
}

/** Whether the last check failed, so the thing to do is look again. Not when its owner paused it, or credits ran out. */
export const outOfReach = (page: Pick<MonitoredPage, "status" | "pauseReason" | "problem">): boolean =>
  page.problem !== null && (page.status === "active" || page.pauseReason === "blocked" || page.pauseReason === "unreachable")

const STATE_ORDER: Record<PageState, number> = { needs_you: 0, checking: 1, starting: 2, on: 3, paused: 4 }

/** Pages that need their owner first, then the ones where something is happening. The rest keep their order. */
export const byAttention = <T extends MonitoredPage>(pages: T[]): T[] => [...pages].sort((a, b) => STATE_ORDER[stateOf(a)] - STATE_ORDER[stateOf(b)])

/** Where a page stands, in a sentence or two. */
export function standing(page: MonitoredPage): string {
  switch (stateOf(page)) {
    case "paused":
      return PAUSE_TEXT.user
    case "needs_you":
      if (page.status === "active") return `${page.problem ?? PAUSE_TEXT.blocked} We will try again in a few hours.`
      if (page.pauseReason === "blocked") return `${page.problem ?? PAUSE_TEXT.blocked} Monitoring has stopped until it lets us in.`
      return [PAUSE_TEXT[page.pauseReason as PauseReason], page.pauseReason === "unreachable" ? page.problem : ""].filter(Boolean).join(" ")
    case "checking":
      return `${plural(page.waiting, "possible new problem")}. We look again before we email you.`
    case "starting":
      return page.lastAuditId ? "Your audit starts within about 15 minutes." : "The first audit starts within about 15 minutes."
    case "on":
      if (page.problem) return `The last check failed. ${page.problem} We will try again in a few hours.`
      if (!page.lastCheckedAt) return "The first check runs within about 15 minutes."
      if (page.changed.length) return `Changed since the last audit: ${list(page.changed.map((part) => CHANGED_PART[part]))}.`
      return "No change since the last audit."
  }
}

export const WHY: Record<PageAudit["why"], string> = {
  first: "First audit",
  yours: "Your audit, used as the start",
  asked: "You asked for it",
  changed: "The page changed",
  monthly: "Monthly",
}

/** One line of a page's log. */
export function eventText({ kind, detail }: Pick<MonitorEvent, "kind" | "detail">): string {
  const number = (key: string) => (typeof detail[key] === "number" ? (detail[key] as number) : 0)
  const words = (key: string) => (typeof detail[key] === "string" ? (detail[key] as string) : "")
  switch (kind) {
    case "started":
      return `Monitoring started. ${plural(number("problems"), "problem")} already there.`
    case "audited":
      return `${WHY[words("why") as PageAudit["why"]] ?? "Audited"}: ${number("added")} new, ${number("gone")} no longer found, ${number("same")} still there.`
    case "alerted": {
      const problems = Array.isArray(detail.problems) ? (detail.problems as { title?: string }[]) : []
      return `Emailed you about ${plural(problems.length, "new problem")}: ${problems.map((problem) => problem.title).filter(Boolean).join("; ")}.`
    }
    case "not_confirmed":
      return `${plural(number("problems"), "possible problem")} did not show up the second time, so we did not email you.`
    case "problem":
      return `Could not check. ${words("problem")}`.trim()
    case "paused":
      return `Paused. ${PAUSE_TEXT[words("reason") as PauseReason] ?? ""}`.trim()
    case "credits_low":
      return `Emailed you that credits are running low: ${plural(number("credits"), "credit")} left.`
    case "resumed":
      return detail.looked ? "We can open the page again. Monitoring is on." : "Resumed."
    default:
      return kind
  }
}
