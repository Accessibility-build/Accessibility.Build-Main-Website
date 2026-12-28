// Turns rule outcomes and law cards into what the results screen shows: the
// three groups, the next date per law, a plain text summary and a calendar
// file. Pure and safe to ship to the browser: it imports types and the rules,
// never the data files. "Today" is always passed in.
//
// No em or en dashes in any string.

import { evaluateProfile } from "./rules"
import {
  GROUP_LABELS,
  GROUP_ORDER,
  type DeadlineCard,
  type FinderData,
  type Group,
  type LawCard,
  type LawOutcome,
  type Profile,
  type StandardLine,
} from "./types"

/** The field is a lookup in one list, not a statement of every date a law sets. */
export const NEXT_DATE_LABEL = "Next date in our deadlines list"
export const NEXT_DATE_CAVEAT = "Our deadlines list does not hold every reporting or compliance date a law sets."
/** For a law whose key date in the tracker is the day it started to apply. */
export const PAST_DATE_LABEL = "Already in effect"

export interface ResultRow {
  card: LawCard
  outcome: LawOutcome
  standard: StandardLine
  /** Upcoming deadline rows that fit the answers, earliest first. */
  upcoming: DeadlineCard[]
  /** The line shown under NEXT_DATE_LABEL. */
  deadlineText: string
  /** The day the law started to apply, when the tracker holds it and it has passed. */
  pastKeyDate: string | null
  /**
   * False for a law that does not appear to apply, and for a law whose scope we
   * could not confirm: those show the reason and the link only.
   */
  showDetail: boolean
}

export interface ResultGroup {
  group: Group
  label: string
  rows: ResultRow[]
}

/** "26 April 2027", read as a calendar date with no time zone shift. */
export function formatDate(iso: string): string {
  const date = new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))))
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date)
}

/** Local calendar date as YYYY-MM-DD. */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
}

function upcomingDeadlines(ids: readonly string[], deadlines: FinderData["deadlines"], todayIso: string): DeadlineCard[] {
  return ids
    .map((id) => deadlines[id])
    .filter((row): row is DeadlineCard => Boolean(row) && row.date >= todayIso)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

function deadlineLine(row: DeadlineCard): string {
  const flags = [row.statusLabel === "Binding date" ? null : row.statusLabel.toLowerCase(), row.challenged ? "challenged in court" : null].filter(Boolean)
  return `${formatDate(row.date)}: ${row.title}${flags.length ? ` (${flags.join(", ")})` : ""}`
}

export function buildResults(data: FinderData, profile: Profile, todayIso: string): ResultGroup[] {
  const outcomes = evaluateProfile(
    data.laws.map((law) => law.id),
    profile,
  )
  const rows: ResultRow[] = data.laws.map((card, index) => {
    const outcome = outcomes[index]
    const showDetail = outcome.group !== "not" && !card.unverified
    const ids = outcome.deadlineIds ?? card.deadlineIds
    // No date is shown for a law that does not appear to apply, or for one whose scope we could not confirm.
    const upcoming = showDetail ? upcomingDeadlines(ids, data.deadlines, todayIso) : []
    let deadlineText: string
    if (!showDetail) {
      deadlineText = "Not shown."
    } else if (upcoming.length > 0) {
      deadlineText = deadlineLine(upcoming[0])
    } else if (card.keyDate && card.keyDate.iso >= todayIso && card.deadlineIds.length === 0) {
      deadlineText = `${formatDate(card.keyDate.iso)}: ${card.keyDate.label} (a key date in our laws tracker, not a compliance deadline)`
    } else {
      deadlineText = "None for your answers."
    }
    const pastKeyDate =
      showDetail && card.keyDateMarksStart && card.keyDate && card.keyDate.iso < todayIso
        ? `${formatDate(card.keyDate.iso)}: ${card.keyDate.label}`
        : null
    const standard = (outcome.standardKey && card.standardVariants[outcome.standardKey]) || card.standard
    return { card, outcome, standard, upcoming, deadlineText, pastKeyDate, showDetail }
  })
  return GROUP_ORDER.map((group) => ({
    group,
    label: GROUP_LABELS[group],
    rows: rows.filter((row) => row.outcome.group === group),
  }))
}

/** The enforcement line: the routes, then the penalty text from the data file. */
export function enforcementSentence(card: LawCard): string {
  if (card.enforcement.length === 0) return "No enforcement route is named in the section."
  const routes = card.enforcement
  const list = routes.length === 1 ? routes[0] : `${routes.slice(0, -1).join(", ")} and ${routes[routes.length - 1]}`
  return `Enforced through ${list}.`
}

export function statusLabel(status: string): string | null {
  switch (status) {
    case "pending":
      return "Pending"
    case "proposed":
      return "Proposed"
    case "expired":
      return "Expired"
    default:
      return null
  }
}

/* ------------------------------------------------------------------ */
/* Plain text summary                                                  */
/* ------------------------------------------------------------------ */

const SITE = "https://accessibility.build"

export function buildSummaryText(groups: readonly ResultGroup[], todayIso: string): string {
  const lines: string[] = [
    "Accessibility Law Finder: summary",
    `Made on ${formatDate(todayIso)} at ${SITE}/tools/accessibility-law-finder`,
    "This is guidance, not legal advice. The text of each law decides whether it applies.",
    NEXT_DATE_CAVEAT,
    "",
  ]
  for (const group of groups) {
    lines.push(`${group.label.toUpperCase()} (${group.rows.length})`)
    if (group.rows.length === 0) {
      lines.push("  None.", "")
      continue
    }
    for (const row of group.rows) {
      const { card, outcome } = row
      lines.push(`- ${card.name} (${card.jurisdiction})`)
      lines.push(`  Why: ${outcome.reason}`)
      if (outcome.note) lines.push(`  Note: ${outcome.note}`)
      if (row.showDetail) {
        if (card.kind === "protection") lines.push("  Kind: a protection for defendants, not an accessibility duty")
        const status = statusLabel(card.status)
        if (status) lines.push(`  Status: ${status}${card.statusNote ? `. ${card.statusNote}` : ""}`)
        lines.push(`  Standard named: ${row.standard.version}`)
        if (row.pastKeyDate) lines.push(`  ${PAST_DATE_LABEL}: ${row.pastKeyDate}`)
        lines.push(`  ${NEXT_DATE_LABEL}: ${row.deadlineText}`)
        lines.push(`  Enforcement: ${enforcementSentence(card)} ${card.penalty}`)
      }
      lines.push(`  More: ${SITE}${card.href}`)
    }
    lines.push("")
  }
  return lines.join("\n").trimEnd() + "\n"
}

/* ------------------------------------------------------------------ */
/* Calendar file                                                       */
/* ------------------------------------------------------------------ */

const CRLF = "\r\n"

/** Upcoming deadline rows for the laws in the first two groups, one per row id, earliest first. */
export function calendarDeadlines(groups: readonly ResultGroup[]): DeadlineCard[] {
  const seen = new Map<string, DeadlineCard>()
  for (const group of groups) {
    if (group.group === "not") continue
    for (const row of group.rows) {
      for (const deadline of row.upcoming) seen.set(deadline.id, deadline)
    }
  }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

/** A complete .ics file from the header, the event blocks built on the server, and the footer. */
export function buildCalendarFile(data: Pick<FinderData, "icsHeader" | "icsFooter">, deadlines: readonly DeadlineCard[]): string {
  return [data.icsHeader, ...deadlines.map((d) => d.icsEvent), data.icsFooter].join(CRLF) + CRLF
}
