import type { NextRequest } from "next/server"
import {
  CALENDAR_FEED_PATH,
  CALENDAR_LAST_CHECKED_ISO,
  CALENDAR_ROUTE,
  CALENDAR_TYPES,
  CALENDAR_YEAR,
  getFeedRows,
  isFeedType,
  type CalendarRow,
} from "@/lib/data/accessibility-events-2027"
import { DEADLINES_CALENDAR_PATH } from "@/lib/data/compliance-deadlines"

// iCalendar (RFC 5545) feed of the 2027 accessibility calendar: conferences,
// awareness days and standards meetings.
//   /resources/accessibility-calendar-2027/calendar.ics                  everything below
//   /resources/accessibility-calendar-2027/calendar.ics?type=conference  one type
//   /resources/accessibility-calendar-2027/calendar.ics?type=awareness
//   /resources/accessibility-calendar-2027/calendar.ics?type=standards
//   /resources/accessibility-calendar-2027/calendar.ics?id=<row-id>      a single event
//
// Legal deadlines are deliberately NOT in this feed. They already have one at
// /compliance/deadlines/calendar.ics, and a person subscribed to both would see
// each deadline twice. ?type=legal redirects there.
//
// Events are all-day (VALUE=DATE), so DTEND is the day after the last day.
// LOCATION is written only when the organiser names a place. SEQUENCE comes
// from the row (add one in the data file when a published date, place or name
// changes) and LAST-MODIFIED is the day the row was last checked, so calendar
// apps replace an event that has changed.
// Output is deterministic: DTSTAMP is the dataset's last-checked date, not the
// request time, so an unchanged dataset yields byte-identical files.
export const revalidate = 86400

const SITE = "https://accessibility.build"
const PAGE_URL = `${SITE}${CALENDAR_ROUTE}`
const CRLF = "\r\n"
const DTSTAMP = `${CALENDAR_LAST_CHECKED_ISO.replace(/-/g, "")}T000000Z`

/** Escape a TEXT value (RFC 5545 s.3.3.11). */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
}

/**
 * Fold a content line at 75 octets (RFC 5545 s.3.1). Continuation lines start
 * with one space, so they carry at most 74 octets of content. Never splits a
 * UTF-8 sequence.
 */
function foldLine(line: string): string {
  const encoder = new TextEncoder()
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ""
  let currentBytes = 0
  let limit = 75
  for (const char of line) {
    const bytes = encoder.encode(char).length
    if (currentBytes + bytes > limit) {
      parts.push(current)
      current = ""
      currentBytes = 0
      limit = 74
    }
    current += char
    currentBytes += bytes
  }
  parts.push(current)
  return parts.join(`${CRLF} `)
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, "")
}

/** The day after an ISO date, compact. DTEND is exclusive for all-day events. */
function nextDay(iso: string): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  return new Date(t + 86400000).toISOString().slice(0, 10).replace(/-/g, "")
}

/** "20261228T000000Z" from "2026-12-28". */
function utcMidnight(iso: string): string {
  return `${compactDate(iso)}T000000Z`
}

function summaryFor(row: CalendarRow): string {
  return row.confidence === "computed" ? `${row.name} (computed date)` : row.name
}

function descriptionFor(row: CalendarRow): string {
  const lines: string[] = []
  if (row.summary) lines.push(row.summary, "")
  lines.push(`Type: ${row.typeLabel}`)
  lines.push(`${row.byLabel}: ${row.byValue}`)
  if (row.location) lines.push(`Where: ${row.location}`)
  if (row.formatLabel) lines.push(`Format: ${row.formatLabel}`)
  if (row.cost) lines.push(`Cost: ${row.cost}`)
  for (const key of row.keyDates) lines.push(`${key.label}: ${key.dateLabel}`)
  if (row.rule) lines.push(`How the date is set: ${row.rule}`)
  if (row.note) lines.push(`Note: ${row.note}`)
  lines.push(`Kind of date: ${row.confidenceLabel}`)
  lines.push(`Source: ${row.sourceLabel}, ${row.sourceUrl}`)
  lines.push(`Details: ${PAGE_URL}#${row.id}`)
  // Only events can be booked. An observance gets the check date and nothing more.
  lines.push(
    row.type === "awareness"
      ? `Checked ${row.verifiedOn}.`
      : `Checked ${row.verifiedOn}. Dates can change, so confirm with the organiser before you book.`,
  )
  return lines.join("\n")
}

function eventLines(row: CalendarRow): string[] {
  const lines = [
    "BEGIN:VEVENT",
    `UID:${row.id}@accessibility.build`,
    `DTSTAMP:${DTSTAMP}`,
    `DTSTART;VALUE=DATE:${compactDate(row.start)}`,
    `DTEND;VALUE=DATE:${nextDay(row.end)}`,
    `SUMMARY:${escapeText(summaryFor(row))}`,
    `DESCRIPTION:${escapeText(descriptionFor(row))}`,
  ]
  // No placeholder: when the organiser names no place, there is no LOCATION line.
  if (row.location) lines.push(`LOCATION:${escapeText(row.location)}`)
  lines.push(
    `URL:${row.url}`,
    `CATEGORIES:${escapeText(row.typeLabel)}`,
    // A printed 2027 date and a fixed day of the year are confirmed. A date we computed is tentative.
    `STATUS:${row.confidence === "computed" ? "TENTATIVE" : "CONFIRMED"}`,
    "TRANSP:TRANSPARENT",
    `LAST-MODIFIED:${utcMidnight(row.verifiedOn)}`,
    `SEQUENCE:${row.sequence}`,
    "END:VEVENT",
  )
  return lines
}

function buildCalendar(rows: CalendarRow[], name: string, description: string, sourceUrl: string): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//Accessibility.build//Accessibility Calendar ${CALENDAR_YEAR}//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-CALDESC:${escapeText(description)}`,
    `NAME:${escapeText(name)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${PAGE_URL}`,
    `SOURCE;VALUE=URI:${sourceUrl}`,
    "REFRESH-INTERVAL;VALUE=DURATION:P1D",
    "X-PUBLISHED-TTL:P1D",
    ...rows.flatMap(eventLines),
    "END:VCALENDAR",
  ]
  return lines.map(foldLine).join(CRLF) + CRLF
}

function notFound(message: string): Response {
  return new Response(`${message}\n`, {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })
}

export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const id = params.get("id")
  const type = params.get("type")
  const all = getFeedRows()

  let rows = all
  let name = `Accessibility calendar ${CALENDAR_YEAR}`
  let filename = `accessibility-calendar-${CALENDAR_YEAR}.ics`
  let query = ""

  if (id) {
    rows = all.filter((r) => r.id === id)
    if (rows.length === 0) return notFound("No event in this calendar has that id.")
    name = `${rows[0].name}, ${CALENDAR_YEAR}`
    filename = `${rows[0].id}.ics`
    query = `?id=${encodeURIComponent(id)}`
  } else if (type === "legal") {
    // Legal deadlines live in their own feed. Send the client there.
    return Response.redirect(new URL(DEADLINES_CALENDAR_PATH, request.nextUrl.origin), 307)
  } else if (type) {
    if (!isFeedType(type)) return notFound("Unknown type. Use conference, awareness or standards.")
    rows = getFeedRows(type)
    if (rows.length === 0) return notFound("No events of this type.")
    const plural = CALENDAR_TYPES.find((t) => t.slug === type)?.plural ?? type
    name = `Accessibility calendar ${CALENDAR_YEAR}: ${plural.toLowerCase()}`
    filename = `accessibility-calendar-${CALENDAR_YEAR}-${type}.ics`
    query = `?type=${type}`
  }

  const description = `Accessibility conferences, awareness days and standards meetings in ${CALENDAR_YEAR} from ${PAGE_URL}. Each event says which kind of date it has: a ${CALENDAR_YEAR} date printed by the organiser or designating body, a fixed day of the year that body states, or a date computed from what it states. Last checked ${CALENDAR_LAST_CHECKED_ISO}. Legal deadlines are in a separate feed at ${SITE}${DEADLINES_CALENDAR_PATH}.`
  const body = buildCalendar(rows, name, description, `${SITE}${CALENDAR_FEED_PATH}${query}`)

  return new Response(body, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
    },
  })
}
