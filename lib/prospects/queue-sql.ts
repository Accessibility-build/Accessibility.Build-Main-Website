// The SQL for the prospects queue: the same filters, presets and orderings that
// queue.ts describes, as Drizzle fragments. Nothing here runs a query, so the
// test script can render these to text without a database.
//
// Dates are passed through Drizzle's column-aware operators (gte, gt) or
// compared as YYYY-MM-DD text, never through now(): `sent_at` and `created_at`
// have no time zone and the app writes UTC into them.

import { and, asc, desc, eq, gt, gte, ilike, isNull, lte, or, sql, type SQL } from "drizzle-orm"
import { prospects } from "@/lib/db/schema"
import {
  FOLLOW_UP_DAYS,
  FOLLOW_UP_NOTES_PATTERN,
  INBOUND_OPEN_NOTES_PATTERN,
  SENT_BY_HAND_NOTES_PATTERN,
  isoDay,
} from "./pipeline"
import { ALL_VALUE, NONE_VALUE, PROSPECT_ADDED_HOURS, READY_PRESET_FILTER, type ProspectFilters } from "./queue"
import { OUTREACH_CAP_WINDOW_HOURS } from "./send-guards"

/** Escapes the characters LIKE treats as wildcards, so a search for "50%" finds exactly that. */
export function likeContains(term: string): string {
  return `%${term.replace(/[\\%_]/g, (character) => `\\${character}`)}%`
}

/** True when the inbound enquiry flag is up. Never NULL, so it is safe to sort on. */
export function inboundFlagSql(): SQL<boolean> {
  return sql<boolean>`coalesce(${prospects.notes} ~ ${INBOUND_OPEN_NOTES_PATTERN}::text, false)`
}

/** "Inbound, not answered". Mirrors isInboundOpen in pipeline.ts. */
export function inboundOpenSql(): SQL {
  return sql`((${prospects.tier} = 'inbound' and ${prospects.status} = 'new') or ${inboundFlagSql()})`
}

/** The follow-up day as YYYY-MM-DD: the stored one, or FOLLOW_UP_DAYS after the send. Mirrors effectiveFollowUpOn. */
export function followUpOnSql(): SQL<string | null> {
  const wait = sql.raw(`interval '${FOLLOW_UP_DAYS} days'`)
  return sql<string | null>`coalesce(substring(${prospects.notes} from ${FOLLOW_UP_NOTES_PATTERN}::text), to_char(coalesce(${prospects.sentAt}, ${prospects.updatedAt}) + ${wait}, 'YYYY-MM-DD'))`
}

/** "Sent, no reply after 7 days". Mirrors isFollowUpDue. */
export function followUpDueSql(now: Date): SQL {
  return sql`(${prospects.status} = 'sent' and ${followUpOnSql()} <= ${isoDay(now)}::text)`
}

export function noCautionSql(): SQL {
  return sql`(${prospects.caution} is null or btrim(${prospects.caution}) = '')`
}

export function hasCautionSql(): SQL {
  return sql`(${prospects.caution} is not null and btrim(${prospects.caution}) <> '')`
}

/** "Ready to send": tier send-now, status new, no caution note. */
export function readySql(): SQL {
  return sql`(${prospects.tier} = ${READY_PRESET_FILTER.tier} and ${prospects.status} = ${READY_PRESET_FILTER.status} and ${noCautionSql()})`
}

/**
 * Real sends inside the daily cap window: `sent_at` in the last 24 hours, leaving
 * out prospects marked Sent by hand, whose `sent_at` only records when the mark
 * was made (no email went out from here, so it uses no place under the cap).
 */
export function sentInWindowSql(now: Date): SQL {
  const since = gt(prospects.sentAt, new Date(now.getTime() - OUTREACH_CAP_WINDOW_HOURS * 3_600_000))
  return sql`(${since} and not coalesce(${prospects.notes} ~ ${SENT_BY_HAND_NOTES_PATTERN}::text, false))`
}

/** An open inbound enquiry on a row that "tier inbound, status new" does not select. */
export function inboundFlaggedElsewhereSql(): SQL {
  return sql`(${inboundFlagSql()} and not (${prospects.tier} is not distinct from 'inbound' and ${prospects.status} = 'new'))`
}

export function addedSinceSql(now: Date, hours: number): SQL {
  return gte(prospects.createdAt, new Date(now.getTime() - hours * 3_600_000))
}

export function prospectWhere(filters: ProspectFilters, now: Date): SQL | undefined {
  const parts: SQL[] = []

  if (filters.view === "ready") parts.push(readySql())
  if (filters.view === "inbound-open") parts.push(inboundOpenSql())
  if (filters.view === "follow-up") parts.push(followUpDueSql(now))

  if (filters.tier === NONE_VALUE) parts.push(isNull(prospects.tier))
  else if (filters.tier !== ALL_VALUE) parts.push(eq(prospects.tier, filters.tier))

  if (filters.status !== ALL_VALUE) parts.push(eq(prospects.status, filters.status))

  if (filters.country === NONE_VALUE) parts.push(isNull(prospects.country))
  else if (filters.country !== ALL_VALUE) parts.push(eq(prospects.country, filters.country))

  if (filters.sector) parts.push(ilike(prospects.sector, likeContains(filters.sector)))

  if (filters.q) {
    const term = likeContains(filters.q)
    const match = or(
      ilike(prospects.company, term),
      ilike(prospects.website, term),
      ilike(prospects.emailAddress, term),
    )
    if (match) parts.push(match)
  }

  if (filters.minScore !== null) parts.push(gte(prospects.score, filters.minScore))
  if (filters.maxScore !== null) parts.push(lte(prospects.score, filters.maxScore))

  if (filters.added !== "any") parts.push(addedSinceSql(now, PROSPECT_ADDED_HOURS[filters.added]))

  if (filters.caution === "none") parts.push(noCautionSql())
  if (filters.caution === "only") parts.push(hasCautionSql())

  return parts.length > 0 ? and(...parts) : undefined
}

/**
 * The order of a queue. It always ends on the id, so two rows with the same
 * score keep one fixed order and previous and next never skip or repeat a row.
 */
export function prospectOrderBy(filters: ProspectFilters): SQL[] {
  const order: SQL[] = []

  // A prospect already in the list (researched, or written to before) that has now written in
  // comes first and stays there until its status changes; then every other open enquiry.
  if (filters.view === "inbound-open") order.push(desc(inboundFlaggedElsewhereSql()), desc(inboundFlagSql()))

  switch (filters.sort) {
    case "score-asc":
      order.push(asc(prospects.score), desc(prospects.createdAt))
      break
    case "updated-desc":
      order.push(desc(prospects.updatedAt))
      break
    case "newest":
      order.push(desc(prospects.createdAt), desc(prospects.score))
      break
    case "company-asc":
      order.push(sql`lower(${prospects.company}) asc`)
      break
    case "scanned-desc":
      order.push(sql`${prospects.scannedAt} desc nulls last`)
      break
    case "sent-asc":
      // A prospect marked sent by hand long ago has no send date; its last edit stands in.
      order.push(
        sql`coalesce(${prospects.sentAt}, case when ${prospects.status} = 'sent' then ${prospects.updatedAt} end) asc nulls last`,
      )
      break
    case "score-desc":
    default:
      order.push(desc(prospects.score), desc(prospects.createdAt))
      break
  }

  order.push(asc(prospects.id))
  return order
}
