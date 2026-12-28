import { DIRECTIVE } from "./directive"
import { formatDate, isIsoDate, type Grounds } from "./model"
import { GROUNDS_PHRASE, RENEWAL_RULE, TOOL_URL } from "./record"

/**
 * A one-event iCalendar file (RFC 5545) reminding the operator to review the assessment. Built in
 * the browser from what the visitor typed, so nothing is sent anywhere.
 *
 * It follows the conventions of the site's deadline feed (app/compliance/deadlines/calendar.ics):
 * CRLF line ends, lines folded at 75 octets without splitting a UTF-8 sequence, TEXT values
 * escaped, an all-day event written as DATE values with DTEND on the next day, and a display
 * alarm before the date. There is no X-WR-CALNAME, because this is one event to add to an existing
 * calendar and not a feed to subscribe to.
 */

const CRLF = "\r\n"

export interface ReviewReminder {
  /** The review date, yyyy-mm-dd. */
  reviewDate: string
  /** Where the date comes from: Article 14(5)(c), or a date the operator chose. */
  basis: "article-14-5-c" | "own"
  /** The ground ticked in step 2, so the reminder names the assessment correctly. */
  grounds: Grounds
  /** True when Article 14(5) applies to this assessment: a service provider relying on disproportionate burden. */
  renewalRule: boolean
  /** The assessment date, yyyy-mm-dd, or an empty string. */
  assessmentDate: string
  subject: string
  operatorName: string
  /** When the file is made. Passed in so the output can be tested. */
  stamp: Date
}

/** Escape a TEXT value (RFC 5545 s.3.3.11). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
}

/** Fold a content line at 75 octets (RFC 5545 s.3.1). Continuation lines start with one space. */
export function foldIcsLine(line: string): string {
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

function nextDay(iso: string): string {
  const time = Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
  return new Date(time + 86400000).toISOString().slice(0, 10).replace(/-/g, "")
}

function utcStamp(date: Date): string {
  return `${date.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`
}

/** A short, stable identifier for the event, so importing the same file twice updates one event. */
function fingerprint(value: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, "0")
}

/** "Review EAA fundamental alteration assessment", or "Review EAA Article 14 assessment" when no ground is ticked. */
export function reminderSummary(grounds: Grounds, subject: string): string {
  return `Review EAA ${GROUNDS_PHRASE[grounds]} assessment: ${subject.trim() || "product or service not named"}`
}

/** The calendar file as text, or null when there is no valid review date. */
export function buildReviewIcs(reminder: ReviewReminder): string | null {
  if (!isIsoDate(reminder.reviewDate)) return null
  const subject = reminder.subject.trim() || "product or service not named"
  const operator = reminder.operatorName.trim()
  const summary = reminderSummary(reminder.grounds, reminder.subject)
  // Article 14(5) word for word as the record gives it, with the Directive named.
  const rule = RENEWAL_RULE.replace("Article 14(5):", "Article 14(5) of Directive (EU) 2019/882:")
  const origin =
    reminder.basis === "article-14-5-c"
      ? `${rule} This date is five years after the assessment date.`
      : reminder.renewalRule
        ? `This is the review date chosen by the economic operator. ${rule}`
        : "This is the review date chosen by the economic operator. Article 14(5) of Directive (EU) 2019/882, on renewing an assessment, is addressed to service providers relying on point (b) of Article 14(1), disproportionate burden."
  const ground = reminder.grounds === "none" ? "ground not recorded" : GROUNDS_PHRASE[reminder.grounds]
  const description = [
    `Review the Article 14 assessment (${ground}) for ${subject}${operator ? ` (${operator})` : ""}${isIsoDate(reminder.assessmentDate) ? `, dated ${formatDate(reminder.assessmentDate)}` : ""}.`,
    "",
    origin,
    "Check the national law that applies to you. It can add to the Directive and can differ from it.",
    "",
    `Directive text: ${DIRECTIVE.url}`,
    `Worksheet: ${TOOL_URL}`,
    "A reminder you made for yourself. Not legal advice.",
  ].join("\n")

  const uid = `eaa-article-14-review-${reminder.reviewDate}-${fingerprint(`${subject}|${operator}|${reminder.assessmentDate}|${reminder.grounds}`)}@accessibility.build`
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Accessibility.build//EAA Article 14 Assessment//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${utcStamp(reminder.stamp)}`,
    `DTSTART;VALUE=DATE:${compactDate(reminder.reviewDate)}`,
    `DTEND;VALUE=DATE:${nextDay(reminder.reviewDate)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${TOOL_URL}`,
    "STATUS:CONFIRMED",
    "TRANSP:TRANSPARENT",
    "SEQUENCE:0",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(summary)}`,
    "TRIGGER:-P30D",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return lines.map(foldIcsLine).join(CRLF) + CRLF
}

export function reviewIcsFileName(reviewDate: string): string {
  return `eaa-article-14-assessment-review-${reviewDate}.ics`
}
