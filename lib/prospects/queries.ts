import "server-only"
import { asc, eq, inArray, isNotNull, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { prospects } from "@/lib/db/schema"
import { PROSPECT_PAGE_SIZE, RECENT_ARRIVALS_FILTERS, RECENT_HOURS, type ProspectFilters } from "./queue"
import {
  addedSinceSql,
  followUpDueSql,
  followUpOnSql,
  inboundFlagSql,
  inboundFlaggedElsewhereSql,
  inboundOpenSql,
  prospectOrderBy,
  prospectWhere,
  readySql,
  sentInWindowSql,
} from "./queue-sql"

// Every read the prospects admin screens make. The list is filtered, sorted and
// paged in the database, and only the columns the table shows are selected.

/** One row of the list, with dates as ISO strings so it can go straight to a client component. */
export type ProspectListRow = {
  id: string
  company: string
  country: string | null
  sector: string | null
  tier: string | null
  status: string
  emailAddress: string | null
  caution: string | null
  score: number
  createdAt: string
  updatedAt: string
  sentAt: string | null
  /** The inbound enquiry flag is up. */
  inboundOpen: boolean
  /** YYYY-MM-DD, for a sent prospect only. */
  followUpOn: string | null
}

const listColumns = {
  id: prospects.id,
  company: prospects.company,
  country: prospects.country,
  sector: prospects.sector,
  tier: prospects.tier,
  status: prospects.status,
  emailAddress: prospects.emailAddress,
  caution: prospects.caution,
  score: prospects.score,
  createdAt: prospects.createdAt,
  updatedAt: prospects.updatedAt,
  sentAt: prospects.sentAt,
  inboundOpen: inboundFlagSql(),
  followUpOn: sql<string | null>`case when ${prospects.status} = 'sent' then ${followUpOnSql()} else null end`,
}

export async function listProspectPage(
  filters: ProspectFilters,
  now: Date,
  pageSize = PROSPECT_PAGE_SIZE,
): Promise<{ rows: ProspectListRow[]; total: number }> {
  const where = prospectWhere(filters, now)

  const [records, [counted]] = await Promise.all([
    db
      .select(listColumns)
      .from(prospects)
      .where(where)
      .orderBy(...prospectOrderBy(filters))
      .limit(pageSize)
      .offset((filters.page - 1) * pageSize),
    db.select({ total: sql<number>`count(*)::int` }).from(prospects).where(where),
  ])

  return {
    total: counted?.total ?? 0,
    rows: records.map((row) => ({
      ...row,
      inboundOpen: row.inboundOpen === true,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      sentAt: row.sentAt ? row.sentAt.toISOString() : null,
    })),
  }
}

export type ProspectCounts = {
  total: number
  ready: number
  inboundOpen: number
  /** Open enquiries on rows outside "tier inbound, status new", which that filter alone would miss. */
  inboundFlaggedElsewhere: number
  followUp: number
  /** Real sends in the daily cap window. */
  sentInWindow: number
  addedInDay: number
  withAddress: number
  byStatus: Record<string, number>
}

/** The numbers beside each queue and in the summary strip, in two queries. */
export async function countProspects(now: Date): Promise<ProspectCounts> {
  const [[totals], statuses] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        ready: sql<number>`(count(*) filter (where ${readySql()}))::int`,
        inboundOpen: sql<number>`(count(*) filter (where ${inboundOpenSql()}))::int`,
        inboundFlaggedElsewhere: sql<number>`(count(*) filter (where ${inboundFlaggedElsewhereSql()}))::int`,
        followUp: sql<number>`(count(*) filter (where ${followUpDueSql(now)}))::int`,
        sentInWindow: sql<number>`(count(*) filter (where ${sentInWindowSql(now)}))::int`,
        addedInDay: sql<number>`(count(*) filter (where ${addedSinceSql(now, RECENT_HOURS)}))::int`,
        withAddress: sql<number>`(count(*) filter (where ${prospects.emailAddress} is not null))::int`,
      })
      .from(prospects),
    db
      .select({ status: prospects.status, count: sql<number>`count(*)::int` })
      .from(prospects)
      .groupBy(prospects.status),
  ])

  const byStatus: Record<string, number> = {}
  for (const row of statuses) byStatus[row.status] = row.count

  return {
    total: totals?.total ?? 0,
    ready: totals?.ready ?? 0,
    inboundOpen: totals?.inboundOpen ?? 0,
    inboundFlaggedElsewhere: totals?.inboundFlaggedElsewhere ?? 0,
    followUp: totals?.followUp ?? 0,
    sentInWindow: totals?.sentInWindow ?? 0,
    addedInDay: totals?.addedInDay ?? 0,
    withAddress: totals?.withAddress ?? 0,
    byStatus,
  }
}

/** Country codes in use, for the filter list. */
export async function listProspectCountries(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ country: prospects.country })
    .from(prospects)
    .where(isNotNull(prospects.country))
    .orderBy(asc(prospects.country))
  return rows.map((row) => row.country).filter((country): country is string => Boolean(country))
}

export type ProspectArrival = {
  id: string
  company: string
  country: string | null
  sector: string | null
  tier: string | null
  caution: string | null
  emailAddress: string | null
}

/** Prospects added in the last 24 hours, in the order of that queue (best score first). */
export async function listRecentArrivals(now: Date, limit = 6): Promise<ProspectArrival[]> {
  return db
    .select({
      id: prospects.id,
      company: prospects.company,
      country: prospects.country,
      sector: prospects.sector,
      tier: prospects.tier,
      caution: prospects.caution,
      emailAddress: prospects.emailAddress,
    })
    .from(prospects)
    .where(prospectWhere(RECENT_ARRIVALS_FILTERS, now))
    .orderBy(...prospectOrderBy(RECENT_ARRIVALS_FILTERS))
    .limit(limit)
}

/** Every id in a queue, in queue order. A few hundred uuids at most. */
export async function listQueueIds(filters: ProspectFilters, now: Date): Promise<string[]> {
  const rows = await db
    .select({ id: prospects.id })
    .from(prospects)
    .where(prospectWhere(filters, now))
    .orderBy(...prospectOrderBy(filters))
  return rows.map((row) => row.id)
}

/** How many real sends fall inside the daily cap window, and the oldest of them. */
export async function outreachSendsInWindow(now: Date): Promise<{ count: number; oldest: Date | null }> {
  const rows = await db
    .select({ sentAt: prospects.sentAt })
    .from(prospects)
    .where(sentInWindowSql(now))
    .orderBy(asc(prospects.sentAt))
  return { count: rows.length, oldest: rows[0]?.sentAt ?? null }
}

/** Company names for a few ids (the previous and next prospect in a queue). */
export async function findProspectNames(ids: readonly string[]): Promise<Map<string, string>> {
  const wanted = [...new Set(ids)].filter(Boolean)
  if (wanted.length === 0) return new Map()
  const rows = await db
    .select({ id: prospects.id, company: prospects.company })
    .from(prospects)
    .where(inArray(prospects.id, wanted))
  return new Map(rows.map((row) => [row.id, row.company]))
}

export async function findProspect(id: string) {
  const [record] = await db.select().from(prospects).where(eq(prospects.id, id)).limit(1)
  return record ?? null
}
