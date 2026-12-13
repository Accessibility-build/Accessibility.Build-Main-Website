// Pipeline state for a prospect that has no column of its own: the open inbound
// enquiry flag, what each enquiry said, the follow-up date and the reply marker.
//
// It is kept as one machine-readable line inside `prospects.notes`, because that
// is the only free-form column the research scripts never write to. `findings`
// was checked and rejected: scripts/seed-prospects.mjs replaces it on every
// upsert, the Job 2 scripts overwrite it, and several of them call
// jsonb_array_length(findings), which fails on anything that is not an array.
//
// The line is hidden from the notes box in the admin screen (splitNotes) and put
// back on every save (composeNotes). Anything that appends to the raw column,
// such as the signed-in scan note, leaves it intact: it is found wherever it
// sits. Pure and client-safe: no database, no Node APIs.

import type { ProspectStatus, ProspectTier } from "@/lib/db/schema"

export const PROSPECT_STATUS_VALUES = ["new", "sent", "replied", "won", "dead"] as const satisfies readonly ProspectStatus[]
export const PROSPECT_TIER_VALUES = [
  "inbound",
  "send-now",
  "send-careful",
  "linkedin-only",
  "hold",
] as const satisfies readonly ProspectTier[]

export function isProspectStatus(value: unknown): value is ProspectStatus {
  return typeof value === "string" && (PROSPECT_STATUS_VALUES as readonly string[]).includes(value)
}

/**
 * Statuses that mean "do not send the outreach email again". Replied and won
 * prospects are in a real conversation that lives in the inbox; dead covers not
 * interested, bounced and asked not to be contacted.
 */
export const PROSPECT_STOP_STATUSES = ["replied", "won", "dead"] as const
export type ProspectStopStatus = (typeof PROSPECT_STOP_STATUSES)[number]

export const STOP_STATUS_REASONS: Record<ProspectStopStatus, string> = {
  replied: "This prospect has replied. Carry on the conversation from your inbox, not from the outreach template.",
  won: "This prospect is already a client. Write to them from your inbox.",
  dead: "This prospect is marked Dead: not interested, bounced, or asked not to be contacted. Change the status first if that is wrong.",
}

export function isStopStatus(status: string): status is ProspectStopStatus {
  return (PROSPECT_STOP_STATUSES as readonly string[]).includes(status)
}

/** Days after a send before the prospect shows up as needing a follow-up. */
export const FOLLOW_UP_DAYS = 7

/** How many enquiries are kept per prospect, newest first. */
export const MAX_ENQUIRIES = 5
const MAX_MESSAGE_LENGTH = 2000
const MAX_FIELD_LENGTH = 300

export const INBOUND_SOURCES = ["contact_form", "scan_unlock", "assistant", "signed_in_scan", "onboarding"] as const
export type InboundSource = (typeof INBOUND_SOURCES)[number]

export const INBOUND_SOURCE_LABELS: Record<InboundSource, string> = {
  contact_form: "Contact form",
  scan_unlock: "Free scan, unlocked by email",
  assistant: "Curb assistant lead form",
  signed_in_scan: "Signed-in scan",
  onboarding: "Onboarding goal",
}

/** One inbound enquiry, as the detail screen lists it. */
export type InboundEnquiry = {
  /** ISO date and time it arrived. */
  at: string
  source: InboundSource
  /** False for a signal the person did not send on purpose (a signed-in scan, an onboarding goal). */
  askedForContact: boolean
  name?: string
  email?: string
  organisation?: string
  /** Which form or topic, e.g. "Project brief". */
  topic?: string
  /** The service asked about. */
  service?: string
  /** The package, band or plan asked about. */
  package?: string
  legalDeadline?: boolean
  /** The page the person came from, as a path. */
  pagePath?: string
  /** trial_usage id of the scan, when the enquiry came from one. */
  scanId?: string
  /** Their own words, shortened. */
  message?: string
  /** One line of context that is not their words: a scan score, the assistant's read. */
  summary?: string
}

export type ProspectMeta = {
  /** True from an inbound enquiry until the status changes or it is marked answered. */
  inboundOpen?: boolean
  /** ISO date and time of the first enquiry that is still open. */
  inboundSince?: string
  /** YYYY-MM-DD the last open enquiry was closed. */
  inboundAnsweredOn?: string
  enquiries?: InboundEnquiry[]
  /** YYYY-MM-DD from which a sent prospect counts as needing a follow-up. */
  followUpOn?: string
  /** How many times "no reply, follow up" has been pressed. */
  followUps?: number
  /** YYYY-MM-DD a reply was recorded. */
  repliedOn?: string
  /** YYYY-MM-DD the prospect was closed (dead or won). */
  closedOn?: string
  outcome?: "not_interested"
  /** Emails sent from the admin screen. */
  sendCount?: number
  /** True when the status was set to Sent by hand, with no email sent from here. */
  sentByHand?: boolean
}

export const PROSPECT_META_PREFIX = "@@prospect-meta "

/**
 * POSIX patterns for the same line, used in SQL (see queue-sql.ts). They rely on
 * JSON.stringify writing keys with no spaces, and on a quote inside a JSON
 * string always being escaped, so the tokens cannot be forged from a value.
 */
export const INBOUND_OPEN_NOTES_PATTERN = '(^|\\n)@@prospect-meta [^\\n]*"inboundOpen":true'
export const FOLLOW_UP_NOTES_PATTERN = '(?:^|\\n)@@prospect-meta [^\\n]*"followUpOn":"(\\d{4}-\\d{2}-\\d{2})"'
/** Marked Sent by hand: `sent_at` was stamped so the double-send check fires, but no email went out from here. */
export const SENT_BY_HAND_NOTES_PATTERN = '(^|\\n)@@prospect-meta [^\\n]*"sentByHand":true'

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** UTC calendar day, YYYY-MM-DD. */
export function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addDays(day: string | Date, days: number): string {
  const base = typeof day === "string" ? new Date(`${day}T00:00:00.000Z`) : day
  return isoDay(new Date(base.getTime() + days * 86_400_000))
}

/** Whole days from one moment to another, never negative. */
export function daysBetween(from: Date, to: Date): number {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / 86_400_000))
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const text = (value: unknown, max = MAX_FIELD_LENGTH): string | undefined => {
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : undefined
}

const day = (value: unknown): string | undefined =>
  typeof value === "string" && ISO_DAY.test(value) ? value : undefined

const count = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isInteger(value) && value > 0 ? value : undefined

function cleanEnquiry(value: unknown): InboundEnquiry | null {
  if (!value || typeof value !== "object") return null
  const raw = value as Record<string, unknown>
  const at = toDate(typeof raw.at === "string" ? raw.at : null)
  const source = INBOUND_SOURCES.find((candidate) => candidate === raw.source)
  if (!at || !source) return null

  const enquiry: InboundEnquiry = {
    at: at.toISOString(),
    source,
    askedForContact: raw.askedForContact !== false,
  }
  const fields: Array<[keyof InboundEnquiry, number]> = [
    ["name", 160],
    ["email", 254],
    ["organisation", 200],
    ["topic", 160],
    ["service", MAX_FIELD_LENGTH],
    ["package", MAX_FIELD_LENGTH],
    ["pagePath", 500],
    ["scanId", 64],
    ["message", MAX_MESSAGE_LENGTH],
    ["summary", 600],
  ]
  for (const [key, max] of fields) {
    const cleaned = text(raw[key], max)
    if (cleaned) (enquiry as Record<string, unknown>)[key] = cleaned
  }
  if (raw.legalDeadline === true) enquiry.legalDeadline = true
  return enquiry
}

/** Keeps only known keys with sane values. The notes column can be edited by hand. */
export function cleanMeta(value: unknown): ProspectMeta {
  if (!value || typeof value !== "object") return {}
  const raw = value as Record<string, unknown>
  const meta: ProspectMeta = {}

  if (raw.inboundOpen === true) meta.inboundOpen = true
  const since = toDate(typeof raw.inboundSince === "string" ? raw.inboundSince : null)
  if (since && meta.inboundOpen) meta.inboundSince = since.toISOString()
  if (day(raw.inboundAnsweredOn)) meta.inboundAnsweredOn = day(raw.inboundAnsweredOn)
  if (Array.isArray(raw.enquiries)) {
    const enquiries = raw.enquiries.map(cleanEnquiry).filter((entry): entry is InboundEnquiry => entry !== null)
    if (enquiries.length > 0) meta.enquiries = enquiries.slice(0, MAX_ENQUIRIES)
  }
  if (day(raw.followUpOn)) meta.followUpOn = day(raw.followUpOn)
  if (count(raw.followUps)) meta.followUps = count(raw.followUps)
  if (day(raw.repliedOn)) meta.repliedOn = day(raw.repliedOn)
  if (day(raw.closedOn)) meta.closedOn = day(raw.closedOn)
  if (raw.outcome === "not_interested") meta.outcome = "not_interested"
  if (count(raw.sendCount)) meta.sendCount = count(raw.sendCount)
  if (raw.sentByHand === true) meta.sentByHand = true
  return meta
}

/** Splits the stored notes into what the operator wrote and the pipeline state. */
export function splitNotes(raw: string | null | undefined): { text: string; meta: ProspectMeta } {
  if (!raw) return { text: "", meta: {} }

  let meta: ProspectMeta | null = null
  const kept: string[] = []
  for (const line of raw.split(/\r?\n/)) {
    if (line.startsWith(PROSPECT_META_PREFIX)) {
      try {
        // The last readable line wins, so a stale copy higher up cannot bring old state back.
        meta = cleanMeta(JSON.parse(line.slice(PROSPECT_META_PREFIX.length)))
        continue
      } catch {
        // Not readable: leave it in the text where a person can see and fix it.
      }
    }
    kept.push(line)
  }
  return { text: kept.join("\n").trim(), meta: meta ?? {} }
}

/** The reverse of splitNotes. Returns null when there is nothing to store. */
export function composeNotes(textPart: string | null | undefined, meta: ProspectMeta): string | null {
  const body = (textPart ?? "")
    .split(/\r?\n/)
    // A line typed by hand must never be read back as pipeline state.
    .filter((line) => !line.startsWith(PROSPECT_META_PREFIX))
    .join("\n")
    .trim()
  const cleaned = cleanMeta(meta)
  const line = Object.keys(cleaned).length > 0 ? `${PROSPECT_META_PREFIX}${JSON.stringify(cleaned)}` : ""
  const combined = [body, line].filter(Boolean).join("\n")
  return combined || null
}

/** Shortens free text for storage in an enquiry. */
export function buildEnquiry(input: Omit<InboundEnquiry, "at"> & { at: Date | string }): InboundEnquiry {
  const at = toDate(input.at) ?? new Date()
  return cleanEnquiry({ ...input, at: at.toISOString() }) as InboundEnquiry
}

/**
 * True when the enquiry is already on record, so writing it again would add
 * nothing: the same person unlocking the same scan twice, or a signal nobody
 * sent on purpose (a signed-in scan, an onboarding goal) repeated by the same
 * person on the same day.
 */
export function isRepeatEnquiry(meta: ProspectMeta, enquiry: InboundEnquiry): boolean {
  const email = (enquiry.email ?? "").toLowerCase()
  return (meta.enquiries ?? []).some((previous) => {
    if (previous.source !== enquiry.source || (previous.email ?? "").toLowerCase() !== email) return false
    if (enquiry.scanId) return previous.scanId === enquiry.scanId
    return !enquiry.askedForContact && previous.at.slice(0, 10) === enquiry.at.slice(0, 10)
  })
}

/** Records an enquiry without raising the flag: for a signal that should be on file but is not a request. */
export function addEnquiry(meta: ProspectMeta, enquiry: InboundEnquiry): ProspectMeta {
  return { ...meta, enquiries: [enquiry, ...(meta.enquiries ?? [])].slice(0, MAX_ENQUIRIES) }
}

/**
 * Records an enquiry and raises the flag. The flag keeps its original date while
 * it is open, so a second message does not make the first look newer than it is.
 */
export function flagInboundEnquiry(meta: ProspectMeta, enquiry: InboundEnquiry): ProspectMeta {
  const next = addEnquiry(meta, enquiry)
  next.inboundSince = meta.inboundOpen && meta.inboundSince ? meta.inboundSince : enquiry.at
  next.inboundOpen = true
  delete next.inboundAnsweredOn
  return next
}

export function clearInboundFlag(meta: ProspectMeta, now: Date): ProspectMeta {
  if (!meta.inboundOpen) return meta
  const next: ProspectMeta = { ...meta, inboundAnsweredOn: isoDay(now) }
  delete next.inboundOpen
  delete next.inboundSince
  return next
}

/** What a real send does to the pipeline state. */
export function recordSend(meta: ProspectMeta, now: Date): ProspectMeta {
  const next = clearInboundFlag(meta, now)
  const updated: ProspectMeta = {
    ...next,
    followUpOn: addDays(now, FOLLOW_UP_DAYS),
    sendCount: (meta.sendCount ?? 0) + 1,
  }
  delete updated.repliedOn
  delete updated.closedOn
  delete updated.outcome
  delete updated.sentByHand
  return updated
}

export type PipelineState = {
  tier: string | null
  status: string
  sentAt: Date | null
  meta: ProspectMeta
}

export const PIPELINE_ACTIONS = ["replied", "follow-up", "not-interested", "answered"] as const
export type PipelineAction = (typeof PIPELINE_ACTIONS)[number]

export function isPipelineAction(value: unknown): value is PipelineAction {
  return typeof value === "string" && (PIPELINE_ACTIONS as readonly string[]).includes(value)
}

export type PipelineResult =
  | { ok: true; status: string; sentAt: Date | null; meta: ProspectMeta; summary: string }
  | { ok: false; error: string }

/** A status picked by hand in the status list. */
export function applyStatusChange(state: PipelineState, status: ProspectStatus, now: Date): PipelineResult {
  if (status === state.status) {
    return { ok: true, status, sentAt: state.sentAt, meta: state.meta, summary: "Status unchanged." }
  }

  // Any change of status answers an open enquiry: that is what the flag waits for.
  let meta = clearInboundFlag(state.meta, now)
  let sentAt = state.sentAt
  const today = isoDay(now)

  if (status === "sent") {
    meta = { ...meta }
    if (!sentAt) {
      // Marked sent by hand. Without a date the double-send check could never fire.
      sentAt = now
      meta.sentByHand = true
    }
    meta.followUpOn = addDays(now, FOLLOW_UP_DAYS)
    delete meta.repliedOn
    delete meta.closedOn
    delete meta.outcome
  } else if (status === "replied") {
    meta = { ...meta, repliedOn: today }
    delete meta.followUpOn
    delete meta.closedOn
    delete meta.outcome
  } else if (status === "won" || status === "dead") {
    meta = { ...meta, closedOn: today }
    delete meta.followUpOn
    // "Not interested" sets the outcome again after this; a plain Dead or Won carries none.
    delete meta.outcome
  } else {
    meta = { ...meta }
    delete meta.followUpOn
    delete meta.repliedOn
    delete meta.closedOn
    delete meta.outcome
  }

  return { ok: true, status, sentAt, meta, summary: `Status changed from ${state.status} to ${status}.` }
}

/** The one-press outcomes on the detail screen. */
export function applyPipelineAction(state: PipelineState, action: PipelineAction, now: Date): PipelineResult {
  const today = isoDay(now)

  if (action === "replied") {
    const changed = applyStatusChange(state, "replied", now)
    if (!changed.ok) return changed
    return { ...changed, meta: { ...changed.meta, repliedOn: today }, summary: "Marked as replied." }
  }

  if (action === "not-interested") {
    const changed = applyStatusChange(state, "dead", now)
    if (!changed.ok) return changed
    return {
      ...changed,
      meta: { ...changed.meta, outcome: "not_interested", closedOn: today },
      summary: "Marked as not interested. Status is now Dead.",
    }
  }

  if (action === "follow-up") {
    if (state.status !== "sent") {
      return { ok: false, error: "Only a prospect with the status Sent can be set to follow up." }
    }
    const followUpOn = addDays(now, FOLLOW_UP_DAYS)
    return {
      ok: true,
      status: state.status,
      sentAt: state.sentAt,
      meta: { ...state.meta, followUpOn, followUps: (state.meta.followUps ?? 0) + 1 },
      summary: `No reply noted. Next follow-up is due on ${followUpOn}.`,
    }
  }

  // "answered": the enquiry was dealt with outside this screen, usually by replying to the notification email.
  if (!isInboundOpen(state)) {
    return { ok: false, error: "There is no open inbound enquiry on this prospect." }
  }
  const cleared = clearInboundFlag(state.meta, now)
  if (state.status === "new" || state.status === "sent") {
    const meta: ProspectMeta = { ...cleared, repliedOn: today, inboundAnsweredOn: today }
    delete meta.followUpOn
    return {
      ok: true,
      status: "replied",
      sentAt: state.sentAt,
      meta,
      summary: "Enquiry marked as answered. Status is now Replied.",
    }
  }
  return {
    ok: true,
    status: state.status,
    sentAt: state.sentAt,
    meta: { ...cleared, inboundAnsweredOn: today },
    summary: "Enquiry marked as answered.",
  }
}

/** The moment a sent prospect was written to: the send, or the last edit when it was marked by hand long ago. */
export function sentReference(row: {
  status: string
  sentAt: Date | string | null
  updatedAt: Date | string | null
}): Date | null {
  const sent = toDate(row.sentAt)
  if (sent) return sent
  return row.status === "sent" ? toDate(row.updatedAt) : null
}

/** The day from which a sent prospect needs a follow-up, or null when it is not waiting for a reply. */
export function effectiveFollowUpOn(row: {
  status: string
  sentAt: Date | string | null
  updatedAt: Date | string | null
  meta: ProspectMeta
}): string | null {
  if (row.status !== "sent") return null
  if (row.meta.followUpOn) return row.meta.followUpOn
  const reference = sentReference(row)
  return reference ? addDays(reference, FOLLOW_UP_DAYS) : null
}

export function isFollowUpDue(
  row: { status: string; sentAt: Date | string | null; updatedAt: Date | string | null; meta: ProspectMeta },
  now: Date,
): boolean {
  const due = effectiveFollowUpOn(row)
  return due !== null && due <= isoDay(now)
}

/** Whether the row belongs in "Inbound, not answered". Mirrors inboundOpenSql in queue-sql.ts. */
export function isInboundOpen(row: { tier: string | null; status: string; meta: ProspectMeta }): boolean {
  return (row.tier === "inbound" && row.status === "new") || row.meta.inboundOpen === true
}

/** The pipeline state as the admin screens show it. Plain data, safe to pass to a client component. */
export type ProspectPipelineView = {
  inboundOpen: boolean
  inboundSince: string | null
  inboundAnsweredOn: string | null
  enquiries: InboundEnquiry[]
  /** ISO date and time the prospect was written to, when it has been. */
  sentOn: string | null
  daysSinceSent: number | null
  followUpOn: string | null
  followUpDue: boolean
  followUps: number
  repliedOn: string | null
  closedOn: string | null
  outcome: "not_interested" | null
  sendCount: number
  sentByHand: boolean
}

export function pipelineView(
  row: { tier: string | null; status: string; sentAt: Date | string | null; updatedAt: Date | string | null; meta: ProspectMeta },
  now: Date,
): ProspectPipelineView {
  const reference = sentReference(row)
  return {
    inboundOpen: row.meta.inboundOpen === true,
    inboundSince: row.meta.inboundSince ?? null,
    inboundAnsweredOn: row.meta.inboundAnsweredOn ?? null,
    enquiries: row.meta.enquiries ?? [],
    sentOn: reference ? reference.toISOString() : null,
    daysSinceSent: reference ? daysBetween(reference, now) : null,
    followUpOn: effectiveFollowUpOn(row),
    followUpDue: isFollowUpDue(row, now),
    followUps: row.meta.followUps ?? 0,
    repliedOn: row.meta.repliedOn ?? null,
    closedOn: row.meta.closedOn ?? null,
    outcome: row.meta.outcome ?? null,
    sendCount: row.meta.sendCount ?? 0,
    sentByHand: row.meta.sentByHand === true,
  }
}

/**
 * Reads what it can from the dated note that older callers still pass instead
 * of structured context: the source, the topic, what the enquiry was about and
 * the legal deadline flag. The message itself stays in the note.
 */
export function inferEnquiryFromNote(note: string, fallback: { email: string; at: Date }): InboundEnquiry {
  let source: InboundSource = "contact_form"
  let askedForContact = true
  let topic: string | undefined

  if (/via account onboarding/i.test(note)) {
    source = "onboarding"
    askedForContact = false
  } else if (/signed-in scan by/i.test(note)) {
    source = "signed_in_scan"
    askedForContact = false
  } else if (/via the Curb assistant/i.test(note)) {
    source = "assistant"
  } else if (/ran the free scan/i.test(note)) {
    source = "scan_unlock"
  } else if (/via the project brief/i.test(note)) {
    topic = "Project brief"
  } else {
    const match = /via the contact form \(([^)]{1,120})\)/i.exec(note)
    if (match) topic = match[1]
  }

  // What the enquiry was about, as the contact route writes it: "Package (Service), Plan" or just "Service".
  // The last match is used, so the same words inside the sender's quoted message are not mistaken for it.
  let about: string | undefined
  const aboutPattern = / About: ([^"]{1,300}?)\.(?= |$)/g
  for (let match = aboutPattern.exec(note); match; match = aboutPattern.exec(note)) about = match[1]
  const serviceLine = /(?:^|\. )Service: ([^.]{1,200})\./.exec(note)
  const split = about ? splitAbout(about) : null

  return buildEnquiry({
    at: fallback.at,
    source,
    askedForContact,
    email: fallback.email,
    topic,
    service: split?.service ?? serviceLine?.[1],
    package: split?.package,
    legalDeadline: /legal deadline or have received a demand letter/i.test(note) || undefined,
  })
}

/** "Product Audit (Accessibility audit), Monthly plan" becomes the package and the service it belongs to. */
export function splitAbout(about: string): { service?: string; package?: string } {
  const match = /^(.+?) \(([^()]+)\)(?:, (.+))?$/.exec(about.trim())
  if (!match) return { service: about.trim() || undefined }
  return { service: match[2], package: match[3] ? `${match[1]}, ${match[3]}` : match[1] }
}
