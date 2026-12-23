import "server-only"
import { and, asc, count, desc, eq, gt, inArray, isNull, lt, lte, ne, or, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { pageMonitorEvents, pageMonitors, urlAccessibilityAudits, type PageMonitorRow } from "@/lib/db/schema"
import type { ChangedPart, Fingerprint } from "./fingerprint"
import type { EventKind, Monitor, MonitorPatch } from "./process"
import { isCadence, type Cadence, type PendingAlert } from "./rules"

/** Longer than a job can run, so a row is free again only once its job is certainly over. */
const LOCK_MS = 10 * 60 * 1000

export function toMonitor(row: PageMonitorRow): Monitor {
  return {
    id: row.id,
    userId: row.userId,
    url: row.url,
    cadence: isCadence(row.cadence) ? row.cadence : "weekly",
    fingerprint: (row.fingerprint as Fingerprint | null) ?? null,
    changed: (row.changed as ChangedPart[]) ?? [],
    knownRules: (row.knownRules as string[]) ?? [],
    pending: (row.pending as PendingAlert | null) ?? null,
    failures: row.failures,
    requested: row.auditRequestedAt !== null,
    lastAuditId: row.lastAuditId,
    lastAuditAt: row.lastAuditAt,
  }
}

/**
 * Takes the page that has waited longest and holds it for this job. One statement, so it works
 * through the transaction pooler, and SKIP LOCKED, so two jobs at once never take the same page.
 */
export async function claimDue(now: Date): Promise<PageMonitorRow | null> {
  const next = db
    .select({ id: pageMonitors.id })
    .from(pageMonitors)
    .where(and(eq(pageMonitors.status, "active"), lte(pageMonitors.nextCheckAt, now), or(isNull(pageMonitors.lockedUntil), lt(pageMonitors.lockedUntil, now))))
    .orderBy(asc(pageMonitors.nextCheckAt))
    .limit(1)
    .for("update", { skipLocked: true })
  const [row] = await db
    .update(pageMonitors)
    .set({ lockedUntil: new Date(now.getTime() + LOCK_MS) })
    .where(inArray(pageMonitors.id, next))
    .returning()
  return row ?? null
}

/**
 * Writes the turn's result and lets the page go. A page its owner paused or changed while the job
 * was working keeps their choice: the job only pauses, it never restarts anything.
 */
export async function finishTurn(id: string, patch: MonitorPatch): Promise<void> {
  await db
    .update(pageMonitors)
    .set({ ...patch, lockedUntil: null, updatedAt: new Date() })
    .where(eq(pageMonitors.id, id))
}

export async function logEvent(monitorId: string, kind: EventKind, detail: Record<string, unknown> = {}, auditId?: string): Promise<void> {
  await db.insert(pageMonitorEvents).values({ monitorId, kind, detail, auditId: auditId ?? null, createdAt: new Date() })
}

export const countMonitors = async (userId: string) => (await db.select({ n: count() }).from(pageMonitors).where(eq(pageMonitors.userId, userId)))[0].n

export async function addMonitor(values: typeof pageMonitors.$inferInsert): Promise<PageMonitorRow | null> {
  // Set here, not by the column's default: now() follows the database's time zone, and we write UTC.
  const [row] = await db.insert(pageMonitors).values({ nextCheckAt: new Date(), ...values }).onConflictDoNothing({ target: [pageMonitors.userId, pageMonitors.pageKey] }).returning()
  return row ?? null
}

const owned = (userId: string, id: string) => and(eq(pageMonitors.id, id), eq(pageMonitors.userId, userId))

export const monitorOf = async (userId: string, id: string) => (await db.select().from(pageMonitors).where(owned(userId, id)).limit(1))[0] ?? null

export const monitorOfPage = async (userId: string, pageKey: string) =>
  (await db.select().from(pageMonitors).where(and(eq(pageMonitors.userId, userId), eq(pageMonitors.pageKey, pageKey))).limit(1))[0] ?? null

/** Asks for a full audit in the next job. False when a job is working on the page, which may be auditing it already. */
export async function requestAudit(userId: string, id: string, now: Date): Promise<boolean> {
  const rows = await db
    .update(pageMonitors)
    .set({ auditRequestedAt: now, nextCheckAt: now, updatedAt: now })
    .where(and(owned(userId, id), or(isNull(pageMonitors.lockedUntil), lt(pageMonitors.lockedUntil, now))))
    .returning({ id: pageMonitors.id })
  return rows.length > 0
}

export async function changeMonitor(userId: string, id: string, values: Partial<typeof pageMonitors.$inferInsert>): Promise<boolean> {
  const rows = await db.update(pageMonitors).set({ ...values, updatedAt: new Date() }).where(owned(userId, id)).returning({ id: pageMonitors.id })
  return rows.length > 0
}

/** Out of credits: every other page this account has running stops too. Returns the ones that did. */
export async function pauseOthers(userId: string, exceptId: string): Promise<string[]> {
  const rows = await db
    .update(pageMonitors)
    .set({ status: "paused", pauseReason: "no_credits", lastProblem: null, blockedBy: null, failures: 0, updatedAt: new Date() })
    .where(and(eq(pageMonitors.userId, userId), eq(pageMonitors.status, "active"), ne(pageMonitors.id, exceptId)))
    .returning({ id: pageMonitors.id })
  return rows.map((row) => row.id)
}

/** The pages that stopped together when credits ran out start together. */
export async function resumeAfterCredits(userId: string, now: Date): Promise<string[]> {
  const rows = await db
    .update(pageMonitors)
    .set({ status: "active", pauseReason: null, lastProblem: null, blockedBy: null, failures: 0, nextCheckAt: now, updatedAt: now })
    .where(and(eq(pageMonitors.userId, userId), eq(pageMonitors.status, "paused"), eq(pageMonitors.pauseReason, "no_credits")))
    .returning({ id: pageMonitors.id })
  return rows.map((row) => row.id)
}

/** How often each running page of an account may be audited: what its credits have to cover. */
export const runningCadences = async (userId: string): Promise<Cadence[]> =>
  (await db.select({ cadence: pageMonitors.cadence }).from(pageMonitors).where(and(eq(pageMonitors.userId, userId), eq(pageMonitors.status, "active")))).map((row) => (isCadence(row.cadence) ? row.cadence : "weekly"))

export const warnedOfLowCreditsSince = async (userId: string, since: Date): Promise<boolean> =>
  (
    await db
      .select({ id: pageMonitorEvents.id })
      .from(pageMonitorEvents)
      .innerJoin(pageMonitors, eq(pageMonitors.id, pageMonitorEvents.monitorId))
      .where(and(eq(pageMonitors.userId, userId), eq(pageMonitorEvents.kind, "credits_low"), gt(pageMonitorEvents.createdAt, since)))
      .limit(1)
  ).length > 0

export async function removeMonitor(userId: string, id: string): Promise<boolean> {
  return (await db.delete(pageMonitors).where(owned(userId, id)).returning({ id: pageMonitors.id })).length > 0
}

export const monitorsOf = (userId: string) => db.select().from(pageMonitors).where(eq(pageMonitors.userId, userId)).orderBy(desc(pageMonitors.createdAt))

export const eventsOf = (monitorIds: string[], limit: number) =>
  monitorIds.length
    ? db.select().from(pageMonitorEvents).where(inArray(pageMonitorEvents.monitorId, monitorIds)).orderBy(desc(pageMonitorEvents.createdAt)).limit(limit)
    : Promise.resolve([])

/** Each page's latest audits, newest first, at most `perPage` of them. An audit belongs to a page through the event that recorded it. */
export async function auditsOf(monitorIds: string[], perPage: number) {
  if (monitorIds.length === 0) return []
  const ranked = db
    .select({
      monitorId: pageMonitorEvents.monitorId,
      kind: pageMonitorEvents.kind,
      detail: pageMonitorEvents.detail,
      auditId: urlAccessibilityAudits.id,
      at: urlAccessibilityAudits.createdAt,
      finishedAt: urlAccessibilityAudits.processingCompletedAt,
      title: urlAccessibilityAudits.title,
      score: urlAccessibilityAudits.overallScore,
      critical: urlAccessibilityAudits.criticalCount,
      serious: urlAccessibilityAudits.seriousCount,
      rank: sql<number>`row_number() over (partition by ${pageMonitorEvents.monitorId} order by ${pageMonitorEvents.createdAt} desc)`.as("rank"),
    })
    .from(pageMonitorEvents)
    .innerJoin(urlAccessibilityAudits, eq(urlAccessibilityAudits.id, pageMonitorEvents.auditId))
    .where(and(inArray(pageMonitorEvents.monitorId, monitorIds), inArray(pageMonitorEvents.kind, ["started", "audited"])))
    .as("ranked")
  return db.select().from(ranked).where(lte(ranked.rank, perPage)).orderBy(asc(ranked.monitorId), asc(ranked.rank))
}
export type MonitorAudit = Awaited<ReturnType<typeof auditsOf>>[number]
