// The decision to send, or refuse to send, one outreach email. Pure: the send
// route gathers the facts (the row, the unsubscribe list, how many went out in
// the last day) and this says yes or no and why. A test send goes to the
// operator's own inbox, so none of the recipient checks apply to it.

import { isStopStatus, STOP_STATUS_REASONS } from "./pipeline"

/** Real outreach emails allowed in any rolling window of OUTREACH_CAP_WINDOW_HOURS. */
export const OUTREACH_DAILY_CAP = 30
export const OUTREACH_CAP_WINDOW_HOURS = 24

/** Tiers where the whole point is not to cold-email the company. */
export const BLOCKED_SEND_TIERS = ["linkedin-only", "hold"] as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isSendableAddress(value: string | null | undefined): boolean {
  return typeof value === "string" && EMAIL_PATTERN.test(value.trim())
}

/** The cap in force: OUTREACH_DAILY_CAP unless PROSPECT_OUTREACH_DAILY_CAP holds a whole number from 1 to 500. */
export function outreachDailyCap(env: Record<string, string | undefined> = {}): number {
  const raw = (env.PROSPECT_OUTREACH_DAILY_CAP ?? "").trim()
  if (!/^\d{1,3}$/.test(raw)) return OUTREACH_DAILY_CAP
  const value = Number.parseInt(raw, 10)
  return value >= 1 && value <= 500 ? value : OUTREACH_DAILY_CAP
}

export type SendRefusalCode =
  | "NO_ADDRESS"
  | "BLOCKED_TIER"
  | "STOP_STATUS"
  | "SUPPRESSED"
  | "SUPPRESSION_UNKNOWN"
  | "CAUTION_UNACKNOWLEDGED"
  | "ALREADY_SENT"
  | "DAILY_CAP"

export type SendFacts = {
  isTest: boolean
  emailAddress: string | null
  tier: string | null
  status: string
  caution: string | null
  /** The request said, for this send, that the caution note has been read. */
  cautionAcknowledged: boolean
  sentAt: Date | null
  /** The request said, for this send, that a second email is intended. */
  confirmResend: boolean
  /** On the unsubscribe list or opted out of marketing. Null when the list could not be read. */
  suppressed: boolean | null
  /** Real sends whose sent_at falls inside the window. */
  sentInWindow: number
  /** The oldest of those, which is the one that leaves the window first. */
  oldestInWindow: Date | null
  cap: number
  now: Date
}

export type SendDecision =
  | { ok: true; isResend: boolean }
  | {
      ok: false
      code: SendRefusalCode
      /** HTTP status the route answers with. */
      httpStatus: number
      message: string
      /** ISO time the cap frees up, for DAILY_CAP. */
      retryAt?: string
      /** ISO time of the earlier send, for ALREADY_SENT. */
      sentAt?: string
    }

export function hasCaution(caution: string | null | undefined): boolean {
  return typeof caution === "string" && caution.trim().length > 0
}

/** True when the prospect counts as already written to: an email went out from here, or the status says so. */
export function wasAlreadySent(row: { sentAt: Date | string | null; status: string }): boolean {
  return Boolean(row.sentAt) || row.status === "sent"
}

export function decideProspectSend(facts: SendFacts): SendDecision {
  if (facts.isTest) return { ok: true, isResend: false }

  if (!isSendableAddress(facts.emailAddress)) {
    return {
      ok: false,
      code: "NO_ADDRESS",
      httpStatus: 422,
      message: "This prospect has no verified email address. Reach out on LinkedIn instead.",
    }
  }

  if ((BLOCKED_SEND_TIERS as readonly string[]).includes(facts.tier ?? "")) {
    return {
      ok: false,
      code: "BLOCKED_TIER",
      httpStatus: 422,
      message: `Sending is blocked for the "${facts.tier}" tier. This company should be approached on LinkedIn, not by cold email.`,
    }
  }

  if (isStopStatus(facts.status)) {
    return { ok: false, code: "STOP_STATUS", httpStatus: 409, message: STOP_STATUS_REASONS[facts.status] }
  }

  if (facts.suppressed === null) {
    return {
      ok: false,
      code: "SUPPRESSION_UNKNOWN",
      httpStatus: 503,
      message: "The unsubscribe list could not be checked, so nothing was sent. Try again in a moment.",
    }
  }
  if (facts.suppressed) {
    return {
      ok: false,
      code: "SUPPRESSED",
      httpStatus: 422,
      message:
        "This address has unsubscribed or opted out of marketing email, so nothing was sent. Mark the prospect as not interested.",
    }
  }

  if (hasCaution(facts.caution) && !facts.cautionAcknowledged) {
    return {
      ok: false,
      code: "CAUTION_UNACKNOWLEDGED",
      httpStatus: 409,
      message: `This prospect has a caution note. Confirm that you have read it before sending: ${(facts.caution ?? "").trim()}`,
    }
  }

  const isResend = wasAlreadySent(facts)
  if (isResend && !facts.confirmResend) {
    return {
      ok: false,
      code: "ALREADY_SENT",
      httpStatus: 409,
      message: facts.sentAt
        ? "This prospect was already emailed. Confirm that you want to send a second email."
        : "This prospect is already marked as sent. Confirm that you want to send another email.",
      ...(facts.sentAt ? { sentAt: facts.sentAt.toISOString() } : {}),
    }
  }

  if (facts.sentInWindow >= facts.cap) {
    const retryAt = facts.oldestInWindow
      ? new Date(facts.oldestInWindow.getTime() + OUTREACH_CAP_WINDOW_HOURS * 3_600_000)
      : null
    const when = retryAt
      ? ` The next send opens at ${retryAt.toISOString().slice(11, 16)} UTC on ${retryAt.toISOString().slice(0, 10)}.`
      : ""
    return {
      ok: false,
      code: "DAILY_CAP",
      httpStatus: 429,
      message: `Daily outreach limit reached: ${facts.sentInWindow} of ${facts.cap} emails went out in the last ${OUTREACH_CAP_WINDOW_HOURS} hours, so nothing was sent.${when}`,
      ...(retryAt ? { retryAt: retryAt.toISOString() } : {}),
    }
  }

  return { ok: true, isResend }
}
