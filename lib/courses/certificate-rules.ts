// Completion rule for skills-course certificates. Pure functions: shared by the server (which decides)
// and the learner's certificate page (which explains what is left).
import type { CourseMeta, CourseProgressData } from "./types"

export interface CertificateProgress {
  lessonsTotal: number
  lessonsDone: number
  activitiesTotal: number
  activitiesDone: number
  remainingLessons: Array<{ key: string; number: number; title: string }>
  remainingActivities: Array<{ id: string; chapterKey: string; chapterNumber: number; chapterTitle: string }>
  eligible: boolean
}

/** A certificate needs every lesson marked complete and every design activity completed in its current version. */
export function certificateProgress(meta: CourseMeta, progress: CourseProgressData): CertificateProgress {
  const done = new Set(progress.chaptersDone ?? [])
  const activities = progress.study?.activities ?? {}
  const remainingLessons = meta.chapters.filter((c) => !done.has(c.key)).map((c) => ({ key: c.key, number: c.number, title: c.title }))
  const allActivities = meta.chapters.flatMap((c) => (c.activityIds ?? []).map((id) => ({ id, chapterKey: c.key, chapterNumber: c.number, chapterTitle: c.title, version: c.activityVersions?.[id] })))
  const remainingActivities = allActivities
    .filter((a) => { const s = activities[a.id]; return !s?.completedAt || (a.version !== undefined && s.version !== a.version) })
    .map(({ version: _version, ...rest }) => rest)
  return {
    lessonsTotal: meta.chapters.length,
    lessonsDone: meta.chapters.length - remainingLessons.length,
    activitiesTotal: allActivities.length,
    activitiesDone: allActivities.length - remainingActivities.length,
    remainingLessons,
    remainingActivities,
    eligible: meta.chapters.length > 0 && remainingLessons.length === 0 && remainingActivities.length === 0,
  }
}

/** Names as they should print: trimmed, single-spaced, 2 to 80 characters, letters required, no markup characters. */
export function normalizeCertificateName(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim()
  if (name.length < 2 || name.length > 80) return null
  if (!/\p{L}/u.test(name) || /[<>{}[\]\\/@#$%^*=_|~`"]/.test(name)) return null
  return name
}

/** Codes avoid look-alike characters (no 0/O, 1/I/L) so they can be read aloud or typed. */
export const CERTIFICATE_CODE_RE = /^AB-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/

export function formatCertificateDate(date: Date | string) {
  return new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
}

/** A date and time, written in UTC on the server and in the browser alike, so the two agree. */
export function formatUtcMoment(date: Date | string) {
  return `${new Date(date).toLocaleString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" })} UTC`
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
/** "3 lessons and 1 activity are left", or "1 lesson is left" when only one thing is. */
export function leftText({ lessons, activities }: { lessons: number; activities: number }) {
  const parts = [...(lessons ? [count(lessons, "lesson", "lessons")] : []), ...(activities ? [count(activities, "activity", "activities")] : [])]
  return `${parts.join(" and ")} ${lessons + activities === 1 ? "is" : "are"} left`
}

// ── State, and the optional "current" mark ──
//
// A certificate does not expire. Its holder may later take a paid update exam on the edition of the course that
// is current then; passing adds "Current as of" and the date. In code, stored data and product keys the exam
// is called a renewal, its first name.

export type CertificateState = "valid" | "revoked"

export function certificateState(cert: { revokedAt: Date | string | null }): CertificateState {
  return cert.revokedAt ? "revoked" : "valid"
}

/** The history entry that puts the mark on a certificate. `on` is the day the exam was passed. */
export const MARKED_CURRENT = "marked-current"

/** The date of the newest mark, or null. It is read from the certificate's history, which is only ever added to. */
export function currentAsOf(cert: { history: unknown }): Date | null {
  if (!Array.isArray(cert.history)) return null
  const marks = (cert.history as Array<{ action?: string; at?: string; on?: string }>).filter((h) => h?.action === MARKED_CURRENT)
  const times = marks.map((h) => Date.parse(h.on ?? h.at ?? "")).filter(Number.isFinite)
  return times.length ? new Date(Math.max(...times)) : null
}

/** Adds calendar months in UTC, clamping to the month's last day (31 Jan + 1 month = 28 or 29 Feb). */
export function addMonthsUtc(date: Date, months: number) {
  const d = new Date(date.getTime())
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d
}

/**
 * From when the update exam can be taken: some months after the certificate was issued or last marked, because a
 * mark with nearly the same date says nothing new. From the start of that day (UTC), so the date given is a day
 * on which it is open.
 */
export function updateExamOpens(cert: { issuedAt: Date | string; history: unknown }, months: number) {
  const opens = addMonthsUtc(new Date(Math.max(new Date(cert.issuedAt).getTime(), currentAsOf(cert)?.getTime() ?? 0)), months)
  opens.setUTCHours(0, 0, 0, 0)
  return opens
}
