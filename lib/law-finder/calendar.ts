// iCalendar events for the law finder's "add these deadlines to my calendar" file.
//
// MIRRORS app/compliance/deadlines/calendar.ics/route.ts. That route keeps its
// event builder private, so the same functions are repeated here. What must
// stay identical is the event itself: the UID stem (<row id>@accessibility.build),
// DTSTAMP (the dataset's reviewed date) and the SUMMARY and DESCRIPTION text.
// A person who also subscribes to the site's feed then gets one event per
// deadline, not two. scripts/tools/test-law-finder.mts checks the UIDs.
// If the route changes, change this file in the same commit (or export the
// builder from one shared module and import it in both).
//
// Pure: no request, no clock. The page runs it on the server and hands the
// finished event blocks to the browser, which only joins them.

import {
  DEADLINES_REVIEWED_ISO,
  DEADLINE_STATUS_META,
  getRegionLabel,
  type ComplianceDeadline,
} from "@/lib/data/compliance-deadlines"

const SITE = "https://accessibility.build"
const PAGE_URL = `${SITE}/compliance/deadlines`
export const ICS_CRLF = "\r\n"
const DTSTAMP = `${DEADLINES_REVIEWED_ISO.replace(/-/g, "")}T000000Z`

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
  return parts.join(`${ICS_CRLF} `)
}

function compactDate(iso: string): string {
  return iso.replace(/-/g, "")
}

function nextDay(iso: string): string {
  const t = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  return new Date(t + 86400000).toISOString().slice(0, 10).replace(/-/g, "")
}

function summaryFor(row: ComplianceDeadline): string {
  const flagged = /expected|about/i.test(row.title)
  const prefix = flagged ? "" : row.status === "expected" ? "Expected: " : row.dateApprox ? "About: " : ""
  const suffix = row.status === "computed" ? " (computed date)" : ""
  return `${prefix}${row.jurisdiction}: ${row.title}${suffix}`
}

function descriptionFor(row: ComplianceDeadline): string {
  const lines = [row.description, "", `Who: ${row.appliesTo}`, `What: ${row.requirement}`]
  if (row.standard) lines.push(`Standard: ${row.standard}`)
  let status = DEADLINE_STATUS_META[row.status].label
  if (row.challenged) status += " (challenged in court)"
  if (row.confidence === "unverified") status += " (not re-confirmed in the primary source)"
  lines.push(`Status: ${status}`)
  if (row.cadence) lines.push(`How the date was computed: ${row.cadence}`)
  if (row.note) lines.push(`Note: ${row.note}`)
  lines.push(`Source: ${row.sourceLabel}, ${row.sourceUrl}`)
  lines.push(`Details: ${PAGE_URL}#${row.id}`)
  lines.push(`Reviewed ${DEADLINES_REVIEWED_ISO}. Educational content, not legal advice.`)
  return lines.join("\n")
}

function isTentative(row: ComplianceDeadline): boolean {
  return (
    row.status === "expected" ||
    row.status === "computed" ||
    row.status === "proposed" ||
    Boolean(row.dateApprox) ||
    row.confidence === "unverified"
  )
}

function eventLines(row: ComplianceDeadline): string[] {
  const summary = escapeText(summaryFor(row))
  return [
    "BEGIN:VEVENT",
    `UID:${row.id}@accessibility.build`,
    `DTSTAMP:${DTSTAMP}`,
    `DTSTART;VALUE=DATE:${compactDate(row.date)}`,
    `DTEND;VALUE=DATE:${nextDay(row.date)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${escapeText(descriptionFor(row))}`,
    `URL:${row.sourceUrl}`,
    `CATEGORIES:${escapeText(getRegionLabel(row.region))}`,
    `STATUS:${isTentative(row) ? "TENTATIVE" : "CONFIRMED"}`,
    "TRANSP:TRANSPARENT",
    "SEQUENCE:0",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${summary}`,
    "TRIGGER:-P14D",
    "END:VALARM",
    "END:VEVENT",
  ]
}

/** One VEVENT, folded, lines joined with CRLF and no trailing line break. */
export function buildEventBlock(row: ComplianceDeadline): string {
  return eventLines(row).map(foldLine).join(ICS_CRLF)
}

/** The lines that open the browser-built file, folded and joined with CRLF. */
export function buildCalendarHeader(): string {
  const name = "Accessibility deadlines from the law finder"
  const description = `Deadlines for the laws your answers matched in the Accessibility Law Finder, from ${PAGE_URL}. Reviewed ${DEADLINES_REVIEWED_ISO}. Educational content, not legal advice.`
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Accessibility.build//Law Finder//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(name)}`,
    `X-WR-CALDESC:${escapeText(description)}`,
    `NAME:${escapeText(name)}`,
    `DESCRIPTION:${escapeText(description)}`,
    `URL:${PAGE_URL}`,
  ]
    .map(foldLine)
    .join(ICS_CRLF)
}

export const ICS_FOOTER = "END:VCALENDAR"
