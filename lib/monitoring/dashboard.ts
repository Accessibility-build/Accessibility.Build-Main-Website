import "server-only"
import { getToolCreditCost } from "@/lib/credits"
import type { PageMonitorRow, User } from "@/lib/db/schema"
import { isSyntheticEmail } from "@/lib/email/send"
import { isScanId } from "@/lib/tools/auditor-session"
import type { UrlAuditResult } from "@/lib/url-accessibility-auditor-types"
import { compareRuns, type RunChanges } from "@/lib/url-audit/compare"
import { loadAudit, snapshotOf } from "@/lib/url-audit/store"
import type { ChangedPart } from "./fingerprint"
import { MAX_MONITORS, isCadence, nextAudit, type PauseReason } from "./rules"
import * as store from "./store"
import type { MonitorEvent, MonitoredPage, MonitoringHome, PageAudit, PageDetail } from "./view"

/** What each screen under /dashboard/monitoring shows. Every read is limited to the account passed in. */

type Account = Pick<User, "id" | "email" | "credits">

export const accountView = (user: Account) => ({
  credits: user.credits,
  prices: { check: getToolCreditCost("page_monitor_check"), audit: getToolCreditCost("url_accessibility_auditor") },
  email: isSyntheticEmail(user.email) ? null : user.email,
})

/** "example.com/checkout", for a page that has no title yet. */
export function shortAddress(url: string): string {
  const { hostname, pathname } = new URL(url)
  return `${hostname.replace(/^www\./, "")}${pathname === "/" ? "" : pathname}`
}

function pageView(row: PageMonitorRow, [last, before]: store.MonitorAudit[]): MonitoredPage {
  return {
    id: row.id,
    url: row.url,
    name: last?.title?.trim() || shortAddress(row.url),
    cadence: isCadence(row.cadence) ? row.cadence : "weekly",
    status: row.status === "paused" ? "paused" : "active",
    pauseReason: (row.pauseReason as PauseReason | null) ?? null,
    problem: row.lastProblem,
    blockedBy: row.blockedBy === "robots" || row.blockedBy === "firewall" ? row.blockedBy : null,
    changed: (row.changed as ChangedPart[]) ?? [],
    waiting: ((row.pending as { items?: unknown[] } | null)?.items ?? []).length,
    requested: row.auditRequestedAt !== null,
    lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
    lastAuditId: row.lastAuditId,
    lastAuditAt: row.lastAuditAt?.toISOString() ?? null,
    score: last?.score ?? null,
    scoreBefore: before?.score ?? null,
    critical: last?.critical ?? 0,
    serious: last?.serious ?? 0,
  }
}

const eventView = (row: Awaited<ReturnType<typeof store.eventsOf>>[number]): MonitorEvent => ({
  id: row.id,
  monitorId: row.monitorId,
  kind: row.kind,
  detail: (row.detail as Record<string, unknown>) ?? {},
  auditId: row.auditId,
  at: row.createdAt.toISOString(),
})

export async function loadHome(user: Account): Promise<MonitoringHome> {
  const monitors = await store.monitorsOf(user.id)
  const ids = monitors.map((row) => row.id)
  const [audits, events] = await Promise.all([store.auditsOf(ids, 2), store.eventsOf(ids, 6)])
  return {
    ...accountView(user),
    max: MAX_MONITORS,
    pages: monitors.map((row) => pageView(row, audits.filter((audit) => audit.monitorId === row.id))),
    activity: events.map(eventView),
  }
}

function auditView(row: store.MonitorAudit): PageAudit {
  const detail = (row.detail as { why?: string; reused?: boolean; added?: number; gone?: number } | null) ?? {}
  const first = row.kind === "started"
  return {
    auditId: row.auditId,
    at: (row.finishedAt ?? row.at).toISOString(),
    why: first ? (detail.reused ? "yours" : "first") : detail.why === "asked" || detail.why === "monthly" ? detail.why : "changed",
    score: row.score ?? 0,
    critical: row.critical ?? 0,
    serious: row.serious ?? 0,
    added: first ? null : (detail.added ?? 0),
    gone: first ? null : (detail.gone ?? 0),
  }
}

/** Audits listed on a page's screen. Older ones are still saved. */
const AUDITS_SHOWN = 30

export async function loadPage(user: Account, id: string): Promise<PageDetail | null> {
  const row = isScanId(id) ? await store.monitorOf(user.id, id) : null
  if (!row) return null
  const [audits, events] = await Promise.all([store.auditsOf([row.id], AUDITS_SHOWN), store.eventsOf([row.id], 20)])
  const [last, before] = await Promise.all(audits.slice(0, 2).map((audit) => loadAudit(user.id, audit.auditId)))
  const added = last && before ? new Set(compareRuns(snapshotOf(before), snapshotOf(last)).added.map((item) => item.ruleId)) : new Set<string>()
  const failing = (last?.findings ?? []).filter((finding) => finding.outcome === "violation")
  const severe = failing.filter((finding) => finding.impact === "critical" || finding.impact === "serious")
  const next = nextAudit({ cadence: isCadence(row.cadence) ? row.cadence : "weekly", lastAuditAt: row.lastAuditAt, changed: (row.changed as ChangedPart[]) ?? [], requested: row.auditRequestedAt !== null, nextCheckAt: row.nextCheckAt })
  return {
    ...accountView(user),
    page: pageView(row, audits),
    audits: audits.map(auditView),
    events: events.map(eventView),
    problems: severe.map(({ ruleId, title, impact, nodeCount }) => ({ ruleId, title, impact, nodeCount, isNew: added.has(ruleId) })),
    milder: failing.length - severe.length,
    next: next.kind === "soon" ? next : { kind: next.kind, at: next.at.toISOString() },
  }
}

export interface MonitorReport {
  page: MonitoredPage
  audit: UrlAuditResult
  /** Against this page's audit before it. Null for the first one. */
  changes: RunChanges | null
}

/** One audit of a monitored page. Only audits that belong to that page: others are not found here. */
export async function loadReport(user: Account, id: string, auditId: string): Promise<MonitorReport | null> {
  const row = isScanId(id) && isScanId(auditId) ? await store.monitorOf(user.id, id) : null
  if (!row) return null
  const audits = await store.auditsOf([row.id], 5_000)
  const index = audits.findIndex((audit) => audit.auditId === auditId)
  if (index < 0) return null
  const [audit, before] = await Promise.all([loadAudit(user.id, auditId), audits[index + 1] ? loadAudit(user.id, audits[index + 1].auditId) : null])
  if (!audit) return null
  return { page: pageView(row, audits), audit, changes: before ? compareRuns(snapshotOf(before), snapshotOf(audit)) : null }
}
