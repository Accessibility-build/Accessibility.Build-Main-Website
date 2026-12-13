import "server-only"
import { cache } from "react"
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, or, sql, type SQL } from "drizzle-orm"
import type { AnyPgColumn } from "drizzle-orm/pg-core"
import { db } from "@/lib/db"
import {
  assistantLeads,
  billingFunnelEvents,
  billingOrders,
  courseCertificates,
  dodoWebhookEvents,
  prospects,
  toolUsage,
  trialUsage,
  users,
} from "@/lib/db/schema"
import { getBillingProvider } from "@/lib/billing/provider"
import { followUpDueSql, inboundOpenSql, readySql } from "@/lib/prospects/queue-sql"
import { PAYMENT_MISMATCH, STALE_PENDING_MS, STALE_PENDING_WINDOW_MS, WEBHOOK_STUCK_AFTER_MS } from "@/lib/admin/billing"
import { REPORT_TIME_ZONE } from "@/lib/assistant/admin-stats"

// What the admin dashboard and the sidebar badges read. Every query here is read-only and bounded:
// a date window, a status the table is indexed on, or a row limit. Nothing reads
// razorpay_webhook_events, and the one query on billing_funnel_events is pinned to provider "dodo",
// so the dead Razorpay webhook's rows can never reach a number on screen.
//
// Each section loads on its own. One failed query marks its own card "could not load" and leaves
// the rest of the page standing.

const MINUTE = 60 * 1000
const DAY = 24 * 60 * MINUTE

/** A tool needs this many signed-in runs in the window before its failure rate is judged. */
export const TOOL_MIN_RUNS = 5
/** Below this share of successful runs a judged tool is flagged. */
export const TOOL_MIN_SUCCESS_RATE = 0.9
/** Pending orders and payment mismatches older than this drop off the dashboard. */
export const ORDER_WINDOW_DAYS = 30
/** A webhook event still "processing" after this long is treated as stuck: the same rule as the
 * Billing screen (WEBHOOK_STUCK_AFTER_MS in lib/admin/billing.ts), which matches the 2 minutes after
 * which the handler takes over a claim (lib/billing/dodo-service.ts). */
const WEBHOOK_STUCK_MS = WEBHOOK_STUCK_AFTER_MS
const ASSISTANT_LEAD_WINDOW_DAYS = 90
export const CERTIFICATE_WINDOW_DAYS = 60
const ROW_CAP = 50

export type Loaded<T> = { ok: true; data: T } | { ok: false }

async function settle<T>(label: string, run: () => Promise<T>): Promise<Loaded<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (error) {
    console.error(`[admin dashboard] ${label} could not load:`, error)
    return { ok: false }
  }
}

// The timestamp columns are "timestamp without time zone" holding UTC, so a cutoff goes in as a
// timestamp literal. (Postgres ignores the trailing Z on a value cast to that type.)
const at = (date: Date) => sql`${date.toISOString()}::timestamp`
const tally = (condition: SQL) => sql<number>`count(*) filter (where ${condition})`.mapWith(Number)
const earliest = (column: AnyPgColumn, condition: SQL) =>
  sql`min(${column}) filter (where ${condition})`.mapWith(column) as unknown as SQL<Date | null>

function oldestOf(...dates: Array<Date | null>): Date | null {
  let oldest: Date | null = null
  for (const date of dates) {
    if (date && (!oldest || date.getTime() < oldest.getTime())) oldest = date
  }
  return oldest
}

function shorten(text: string | null | undefined, max = 180): string | null {
  const clean = text?.replace(/\s+/g, " ").trim()
  if (!clean) return null
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

/** Milliseconds the zone is ahead of UTC at the given moment. */
function zoneOffsetMs(timeZone: string, moment: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(moment)
  const part = (type: string) => Number(parts.find((entry) => entry.type === type)?.value ?? 0)
  const asUtc = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"))
  return asUtc - Math.floor(moment.getTime() / 1000) * 1000
}

/** The first moment of the current month in the owner's time zone, and that month's name. */
export function currentMonth(now = new Date()): { start: Date; label: string } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: REPORT_TIME_ZONE, year: "numeric", month: "2-digit" }).formatToParts(now)
  const year = Number(parts.find((entry) => entry.type === "year")?.value)
  const month = Number(parts.find((entry) => entry.type === "month")?.value)
  const utcMidnight = new Date(Date.UTC(year, month - 1, 1))
  const start = new Date(utcMidnight.getTime() - zoneOffsetMs(REPORT_TIME_ZONE, utcMidnight))
  const label = new Intl.DateTimeFormat("en-GB", { timeZone: REPORT_TIME_ZONE, month: "long", year: "numeric" }).format(now)
  return { start, label }
}

// ── Prospects ─────────────────────────────────────────────────────────────────────────────────

export interface ProspectQueue {
  /** The "Inbound, not answered" queue on the Prospects screen: new inbound rows, plus listed
   * companies flagged by a fresh enquiry. */
  inboundWaiting: number
  inboundOldest: Date | null
  /** The "Ready to send" queue: send-now, new, no caution note. */
  readyToSend: number
  readyOldest: Date | null
  /** Emails sent from the admin panel in the last 7 days, whatever happened next. */
  sentLast7Days: number
  /** The "Sent, no reply after 7 days" queue: sent, follow-up date reached, no reply recorded. */
  awaitingReply: number
  awaitingOldest: Date | null
}

/** One pass over the prospects table (a few hundred rows). Shared by the sidebar and the dashboard. */
export const getProspectQueue = cache(async (): Promise<ProspectQueue> => {
  // The same definitions as the queues on the Prospects screen (lib/prospects/queue-sql.ts), so the
  // badge, this card and the queue it links to always show the same number.
  const now = new Date()
  const weekAgo = at(new Date(now.getTime() - 7 * DAY))
  const inboundNew = inboundOpenSql()
  const ready = readySql()
  const sentThisWeek = sql`${prospects.sentAt} >= ${weekAgo}`
  const awaiting = followUpDueSql(now)

  const [row] = await db
    .select({
      inboundWaiting: tally(inboundNew),
      // updated_at, not created_at: a listed company flagged by a new enquiry was created long ago.
      inboundOldest: earliest(prospects.updatedAt, inboundNew),
      readyToSend: tally(ready),
      readyOldest: earliest(prospects.createdAt, ready),
      sentLast7Days: tally(sentThisWeek),
      awaitingReply: tally(awaiting),
      awaitingOldest: earliest(prospects.sentAt, awaiting),
    })
    .from(prospects)

  return {
    inboundWaiting: row?.inboundWaiting ?? 0,
    inboundOldest: row?.inboundOldest ?? null,
    readyToSend: row?.readyToSend ?? 0,
    readyOldest: row?.readyOldest ?? null,
    sentLast7Days: row?.sentLast7Days ?? 0,
    awaitingReply: row?.awaitingReply ?? 0,
    awaitingOldest: row?.awaitingOldest ?? null,
  }
})

export interface InboundLead {
  id: string
  company: string
  emailAddress: string | null
  createdAt: Date
}

/** The three newest inbound leads that have no answer yet. */
async function getRecentInboundLeads(): Promise<InboundLead[]> {
  return db
    .select({
      id: prospects.id,
      company: prospects.company,
      emailAddress: prospects.emailAddress,
      createdAt: prospects.createdAt,
    })
    .from(prospects)
    .where(inboundOpenSql())
    .orderBy(desc(prospects.updatedAt))
    .limit(3)
}

// ── Orders ────────────────────────────────────────────────────────────────────────────────────

export interface OrderQueue {
  /** Status "action_required", any provider, any age: the billing code asked for a person. */
  actionRequired: number
  actionRequiredOldest: Date | null
  /** Dodo orders refused by verifyPaymentMatchesOrder: failed, reason "payment_mismatch". */
  paymentMismatch: number
  paymentMismatchOldest: Date | null
  /** Still "pending" more than a day after checkout started. */
  stuckPending: number
  stuckPendingOldest: Date | null
  total: number
  oldest: Date | null
}

/** Orders that need a decision. Shared by the sidebar and the dashboard. */
export const getOrderQueue = cache(async (): Promise<OrderQueue> => {
  const now = Date.now()
  // The same three rules as "Needs a decision" on the Billing screen (decisionConditions in
  // lib/admin/billing.ts): a payment mismatch waits until someone settles or closes it, however old.
  const windowStart = at(new Date(now - STALE_PENDING_WINDOW_MS))
  const dayAgo = at(new Date(now - STALE_PENDING_MS))
  const actionRequired = sql`${billingOrders.status} = 'action_required'`
  const mismatch = sql`${billingOrders.status} = 'failed' and ${billingOrders.failureReason} = ${PAYMENT_MISMATCH}`
  const stuck = sql`${billingOrders.status} = 'pending' and ${billingOrders.createdAt} < ${dayAgo} and ${billingOrders.createdAt} >= ${windowStart}`

  const [row] = await db
    .select({
      actionRequired: tally(actionRequired),
      actionRequiredOldest: earliest(billingOrders.updatedAt, actionRequired),
      paymentMismatch: tally(mismatch),
      paymentMismatchOldest: earliest(billingOrders.updatedAt, mismatch),
      stuckPending: tally(stuck),
      stuckPendingOldest: earliest(billingOrders.createdAt, stuck),
    })
    .from(billingOrders)
    .where(inArray(billingOrders.status, ["action_required", "failed", "pending"]))

  const queue = {
    actionRequired: row?.actionRequired ?? 0,
    actionRequiredOldest: row?.actionRequiredOldest ?? null,
    paymentMismatch: row?.paymentMismatch ?? 0,
    paymentMismatchOldest: row?.paymentMismatchOldest ?? null,
    stuckPending: row?.stuckPending ?? 0,
    stuckPendingOldest: row?.stuckPendingOldest ?? null,
  }
  return {
    ...queue,
    total: queue.actionRequired + queue.paymentMismatch + queue.stuckPending,
    oldest: oldestOf(queue.actionRequiredOldest, queue.paymentMismatchOldest, queue.stuckPendingOldest),
  }
})

// ── Payment webhooks ──────────────────────────────────────────────────────────────────────────

export interface WebhookProblems {
  /** False when the active provider is not Dodo: this check reads Dodo's event table only. */
  checked: boolean
  provider: string
  failed: number
  stuck: number
  /** Requests to the Dodo endpoint whose signature did not verify. They never become events. */
  rejectedSignatures: number
  /** True when the failed and stuck counts stopped at the row cap. */
  capped: boolean
  oldest: Date | null
  latest: { kind: "failed" | "stuck"; eventType: string; message: string | null; at: Date } | null
}

/** Dodo webhook events from the last 24 hours that failed or never finished. */
async function getWebhookProblems(): Promise<WebhookProblems> {
  const provider = getBillingProvider()
  if (provider !== "dodo") {
    return { checked: false, provider, failed: 0, stuck: 0, rejectedSignatures: 0, capped: false, oldest: null, latest: null }
  }

  const now = Date.now()
  const dayAgo = new Date(now - DAY)
  const stuckBefore = at(new Date(now - WEBHOOK_STUCK_MS))
  const isStuck = sql`${dodoWebhookEvents.processingStatus} = 'processing' and coalesce(${dodoWebhookEvents.processedAt}, ${dodoWebhookEvents.createdAt}) < ${stuckBefore}`

  const [events, [signatures]] = await Promise.all([
    db
      .select({
        eventType: dodoWebhookEvents.eventType,
        status: dodoWebhookEvents.processingStatus,
        errorMessage: dodoWebhookEvents.errorMessage,
        createdAt: dodoWebhookEvents.createdAt,
      })
      .from(dodoWebhookEvents)
      .where(and(gte(dodoWebhookEvents.createdAt, dayAgo), or(eq(dodoWebhookEvents.processingStatus, "failed"), isStuck)))
      .orderBy(desc(dodoWebhookEvents.createdAt))
      .limit(ROW_CAP + 1),
    // The (event_type, created_at) index covers this; the provider filter keeps Razorpay out.
    db
      .select({ total: count(), oldest: sql`min(${billingFunnelEvents.createdAt})`.mapWith(billingFunnelEvents.createdAt) as unknown as SQL<Date | null> })
      .from(billingFunnelEvents)
      .where(
        and(
          eq(billingFunnelEvents.eventType, "webhook_error"),
          gte(billingFunnelEvents.createdAt, dayAgo),
          eq(billingFunnelEvents.paymentProvider, "dodo"),
          eq(billingFunnelEvents.status, "signature_invalid"),
        ),
      ),
  ])

  const capped = events.length > ROW_CAP
  const rows = events.slice(0, ROW_CAP)
  const failed = rows.filter((event) => event.status === "failed").length
  const newest = rows[0]
  return {
    checked: true,
    provider,
    failed,
    stuck: rows.length - failed,
    rejectedSignatures: Number(signatures?.total ?? 0),
    capped,
    oldest: oldestOf(rows.at(-1)?.createdAt ?? null, signatures?.oldest ?? null),
    latest: newest
      ? {
          kind: newest.status === "failed" ? "failed" : "stuck",
          eventType: newest.eventType,
          message: shorten(newest.errorMessage),
          at: newest.createdAt,
        }
      : null,
  }
}

// ── Tools ─────────────────────────────────────────────────────────────────────────────────────

export interface ToolFailure {
  tool: string
  runs: number
  failures: number
  latestError: string | null
  latestAt: Date | null
}

export interface ToolFailures {
  /** At least TOOL_MIN_RUNS runs and a success rate under TOOL_MIN_SUCCESS_RATE. */
  flagged: ToolFailure[]
  /** Had a failed run, but too few runs (or too few failures) to call the tool broken. */
  notFlagged: ToolFailure[]
}

/**
 * Failed runs in the last 7 days. tool_usage holds signed-in runs only; anonymous free runs record
 * no failures (see lib/trial-usage.ts), so this is the only place a failure rate can come from.
 */
async function getToolFailures(): Promise<ToolFailures> {
  const weekAgo = new Date(Date.now() - 7 * DAY)
  const [totals, latestErrors] = await Promise.all([
    db
      .select({
        tool: toolUsage.tool,
        runs: count(),
        failures: tally(sql`${toolUsage.success} = false`),
        latestAt: sql`max(${toolUsage.createdAt}) filter (where ${toolUsage.success} = false)`.mapWith(toolUsage.createdAt) as unknown as SQL<Date | null>,
      })
      .from(toolUsage)
      .where(gte(toolUsage.createdAt, weekAgo))
      .groupBy(toolUsage.tool),
    db
      .selectDistinctOn([toolUsage.tool], { tool: toolUsage.tool, errorMessage: toolUsage.errorMessage })
      .from(toolUsage)
      .where(and(eq(toolUsage.success, false), gte(toolUsage.createdAt, weekAgo)))
      .orderBy(toolUsage.tool, desc(toolUsage.createdAt)),
  ])

  const errorByTool = new Map(latestErrors.map((row) => [row.tool, row.errorMessage]))
  const flagged: ToolFailure[] = []
  const notFlagged: ToolFailure[] = []
  for (const row of totals) {
    const runs = Number(row.runs) || 0
    const failures = Number(row.failures) || 0
    if (failures === 0) continue
    const entry: ToolFailure = {
      tool: row.tool,
      runs,
      failures,
      latestError: shorten(errorByTool.get(row.tool)),
      latestAt: row.latestAt ?? null,
    }
    const successRate = (runs - failures) / runs
    if (runs >= TOOL_MIN_RUNS && successRate < TOOL_MIN_SUCCESS_RATE) flagged.push(entry)
    else notFlagged.push(entry)
  }
  const byFailures = (a: ToolFailure, b: ToolFailure) => b.failures - a.failures
  return { flagged: flagged.sort(byFailures), notFlagged: notFlagged.sort(byFailures) }
}

// ── Assistant leads ───────────────────────────────────────────────────────────────────────────

export interface AssistantLeadItem {
  id: string
  name: string
  organisation: string | null
  conversationId: string
  createdAt: Date
}

export interface AssistantLeadQueue {
  waiting: number
  capped: boolean
  oldest: Date | null
  /** The owner's notification email was not accepted, so the lead may never have been seen. */
  notEmailed: number
  recent: AssistantLeadItem[]
}

/**
 * Contact requests from Curb with no answer on record. assistant_leads has no reply column; the
 * answer lives on the prospect each lead is linked to. A lead counts as waiting when it has no
 * prospect, the prospect is still "new", or the prospect was last emailed before the lead arrived.
 */
async function getAssistantLeadQueue(): Promise<AssistantLeadQueue> {
  const since = new Date(Date.now() - ASSISTANT_LEAD_WINDOW_DAYS * DAY)
  const rows = await db
    .select({
      id: assistantLeads.id,
      name: assistantLeads.name,
      organisation: assistantLeads.organisation,
      conversationId: assistantLeads.conversationId,
      notified: assistantLeads.notified,
      createdAt: assistantLeads.createdAt,
    })
    .from(assistantLeads)
    .leftJoin(prospects, eq(prospects.id, assistantLeads.prospectId))
    .where(
      and(
        gte(assistantLeads.createdAt, since),
        or(
          isNull(prospects.id),
          eq(prospects.status, "new"),
          and(eq(prospects.status, "sent"), lt(prospects.sentAt, assistantLeads.createdAt)),
        ),
      ),
    )
    .orderBy(desc(assistantLeads.createdAt))
    .limit(ROW_CAP + 1)

  const capped = rows.length > ROW_CAP
  const waiting = rows.slice(0, ROW_CAP)
  return {
    waiting: waiting.length,
    capped,
    oldest: waiting.at(-1)?.createdAt ?? null,
    notEmailed: waiting.filter((lead) => !lead.notified).length,
    recent: waiting.slice(0, 3).map(({ id, name, organisation, conversationId, createdAt }) => ({ id, name, organisation, conversationId, createdAt })),
  }
}

// ── Certificates ──────────────────────────────────────────────────────────────────────────────

export interface ExpiringCertificate {
  code: string
  recipientName: string
  courseSlug: string
  expiresAt: Date
}

export interface ExpiringCertificates {
  total: number
  capped: boolean
  next: ExpiringCertificate[]
}

/** Certificates that are still valid, not revoked, and expire within CERTIFICATE_WINDOW_DAYS. */
async function getExpiringCertificates(): Promise<ExpiringCertificates> {
  const now = new Date()
  const until = new Date(now.getTime() + CERTIFICATE_WINDOW_DAYS * DAY)
  const rows = await db
    .select({
      code: courseCertificates.code,
      recipientName: courseCertificates.recipientName,
      courseSlug: courseCertificates.courseSlug,
      expiresAt: courseCertificates.expiresAt,
    })
    .from(courseCertificates)
    .where(and(isNull(courseCertificates.revokedAt), gte(courseCertificates.expiresAt, now), lt(courseCertificates.expiresAt, until)))
    .orderBy(asc(courseCertificates.expiresAt))
    .limit(ROW_CAP + 1)

  const capped = rows.length > ROW_CAP
  const expiring = rows.slice(0, ROW_CAP)
  return {
    total: expiring.length,
    capped,
    next: expiring
      .slice(0, 3)
      .flatMap((row) => (row.expiresAt ? [{ code: row.code, recipientName: row.recipientName, courseSlug: row.courseSlug, expiresAt: row.expiresAt }] : [])),
  }
}

// ── Accounts, revenue and scans ───────────────────────────────────────────────────────────────

export interface AccountCounts {
  last7Days: number
  thisMonth: number
}

async function getAccountCounts(monthStart: Date): Promise<AccountCounts> {
  const weekAgo = new Date(Date.now() - 7 * DAY)
  const earlier = weekAgo.getTime() < monthStart.getTime() ? weekAgo : monthStart
  const [row] = await db
    .select({
      last7Days: tally(sql`${users.createdAt} >= ${at(weekAgo)}`),
      thisMonth: tally(sql`${users.createdAt} >= ${at(monthStart)}`),
    })
    .from(users)
    .where(gte(users.createdAt, earlier))
  return { last7Days: row?.last7Days ?? 0, thisMonth: row?.thisMonth ?? 0 }
}

export interface PaidTotal {
  /** ISO code in upper case. */
  currency: string
  orders: number
  /** Minor units of this currency only. Totals in different currencies are never added together. */
  amountMinor: number
}

/** Paid orders created this month, one row per currency. */
async function getPaidThisMonth(monthStart: Date): Promise<PaidTotal[]> {
  const currency = sql<string>`upper(${billingOrders.currency})`
  const rows = await db
    .select({
      currency,
      orders: count(),
      amountMinor: sql<number>`coalesce(sum(${billingOrders.amountTotal}), 0)`.mapWith(Number),
    })
    .from(billingOrders)
    .where(and(eq(billingOrders.status, "paid"), gte(billingOrders.createdAt, monthStart)))
    .groupBy(currency)
  return rows
    .map((row) => ({ currency: row.currency, orders: Number(row.orders) || 0, amountMinor: row.amountMinor }))
    .sort((a, b) => b.orders - a.orders || a.currency.localeCompare(b.currency))
}

export interface ScanCounts {
  /** Completed URL audits by signed-in users. */
  signedIn: number
  /** Completed anonymous free scans. */
  free: number
}

/** URL auditor runs that finished this month. */
async function getScansThisMonth(monthStart: Date): Promise<ScanCounts> {
  const [[signedIn], [free]] = await Promise.all([
    db
      .select({ total: count() })
      .from(toolUsage)
      .where(and(eq(toolUsage.tool, "url_accessibility_auditor"), eq(toolUsage.success, true), gte(toolUsage.createdAt, monthStart))),
    // success = false rows in trial_usage are held or abandoned reservations, not runs.
    db
      .select({ total: sql<number>`coalesce(sum(${trialUsage.usageCount}), 0)`.mapWith(Number) })
      .from(trialUsage)
      .where(and(eq(trialUsage.tool, "url_accessibility_auditor"), eq(trialUsage.success, true), gte(trialUsage.createdAt, monthStart))),
  ])
  return { signedIn: Number(signedIn?.total ?? 0), free: Number(free?.total ?? 0) }
}

// ── What the pages call ───────────────────────────────────────────────────────────────────────

export interface TodayData {
  generatedAt: Date
  monthLabel: string
  prospects: Loaded<ProspectQueue>
  inboundRecent: Loaded<InboundLead[]>
  orders: Loaded<OrderQueue>
  webhooks: Loaded<WebhookProblems>
  tools: Loaded<ToolFailures>
  assistantLeads: Loaded<AssistantLeadQueue>
  certificates: Loaded<ExpiringCertificates>
  accounts: Loaded<AccountCounts>
  paidThisMonth: Loaded<PaidTotal[]>
  scansThisMonth: Loaded<ScanCounts>
}

/** Everything the dashboard shows, loaded in parallel. Never throws. */
export async function getTodayData(): Promise<TodayData> {
  const month = currentMonth()
  const [prospectQueue, inboundRecent, orders, webhooks, tools, leads, certificates, accounts, paidThisMonth, scansThisMonth] = await Promise.all([
    settle("prospect queue", getProspectQueue),
    settle("recent inbound leads", getRecentInboundLeads),
    settle("order queue", getOrderQueue),
    settle("webhook problems", getWebhookProblems),
    settle("tool failures", getToolFailures),
    settle("assistant leads", getAssistantLeadQueue),
    settle("expiring certificates", getExpiringCertificates),
    settle("account counts", () => getAccountCounts(month.start)),
    settle("paid orders this month", () => getPaidThisMonth(month.start)),
    settle("scans this month", () => getScansThisMonth(month.start)),
  ])
  return {
    generatedAt: new Date(),
    monthLabel: month.label,
    prospects: prospectQueue,
    inboundRecent,
    orders,
    webhooks,
    tools,
    assistantLeads: leads,
    certificates,
    accounts,
    paidThisMonth,
    scansThisMonth,
  }
}

/** `work` never rejects (settle catches), so this resolves once: with the result or with "not loaded". */
function giveUpAfter<T>(ms: number, work: Promise<Loaded<T>>): Promise<Loaded<T>> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ ok: false }), ms)
    void work.then((result) => {
      clearTimeout(timer)
      resolve(result)
    })
  })
}

export interface AdminNavCounts {
  /** Inbound leads with no answer. Null when the count could not be loaded in time. */
  inboundWaiting: number | null
  /** Orders that need a decision. Null when the count could not be loaded in time. */
  ordersNeedingDecision: number | null
}

/**
 * The two sidebar badges. The admin layout waits for this before it draws the shell, so it gives
 * up after a short wait and shows no badge instead of holding the whole screen back.
 */
export async function getAdminNavCounts(timeoutMs = 1500): Promise<AdminNavCounts> {
  const [prospectQueue, orders] = await Promise.all([
    giveUpAfter(timeoutMs, settle("sidebar prospect count", getProspectQueue)),
    giveUpAfter(timeoutMs, settle("sidebar order count", getOrderQueue)),
  ])
  return {
    inboundWaiting: prospectQueue.ok ? prospectQueue.data.inboundWaiting : null,
    ordersNeedingDecision: orders.ok ? orders.data.total : null,
  }
}
