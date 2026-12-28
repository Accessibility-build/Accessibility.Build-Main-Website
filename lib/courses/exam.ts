import "server-only"
import { randomInt } from "node:crypto"
import { and, asc, desc, eq, gt, isNull, sql } from "drizzle-orm"
import { cache } from "react"
import { db } from "@/lib/db"
import { courseCertificates, courseContent, courseExamAttempts, courseExamStatus, type CourseCertificate, type CourseExamStatus } from "@/lib/db/schema"
import { UNTIMED_DAYS, type CourseConfig, type CourseFinalExam } from "./config"
import { MARKED_CURRENT, certificateState, currentAsOf, formatCertificateDate, formatUtcMoment, updateExamOpens, type CertificateState } from "./certificate-rules"
import { buildPaper, gradePaper, isMarkable, paperQuestionIds, sanitizeAnswers, spreadCounts, studyTopics, viewPaper, type ExamBankQuestion, type ExamResult, type PaperItem } from "./exam-paper"
import { markCertificateCurrent } from "./certificates"
import { getCourseMeta } from "./content"
import { lessonsForSections } from "./outline"
import { markLessonsUnread } from "./progress"
import { attemptsAfterPass, unusedAttempts, type RenewalEvent } from "./renewal-attempts"

/** "renewal" is the optional update exam, which marks a certificate as current. */
export type ExamKind = "final" | "renewal"

/** Time choices in minutes; 0 means untimed. Standard, time and a half, double time, untimed. */
export function examTimeOptions(minutes: number) {
  return [minutes, Math.round(minutes * 1.5), minutes * 2, 0]
}
/** Network grace after the deadline, and how long an untimed attempt stays open. */
const GRACE_MS = 2 * 60 * 1000
const UNTIMED_MS = UNTIMED_DAYS * 24 * 60 * 60 * 1000
const random = () => randomInt(0, 2 ** 32) / 2 ** 32

export class ExamError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) { super(message) }
}

export const getExamBank = cache(async (slug: string): Promise<ExamBankQuestion[]> => {
  const rows = await db.select({ data: courseContent.data }).from(courseContent)
    .where(and(eq(courseContent.courseSlug, slug), eq(courseContent.kind, "exam"))).orderBy(asc(courseContent.position))
  return rows.map((r) => r.data as ExamBankQuestion)
})

/** `order` and `attempts`: which payment update exam attempts came from and how many it gave, so a refund can be worked out. `attempt`: the one that was passed. */
type HistoryEntry = { at: string; by: string; action: string; detail?: string; request?: string; order?: string; attempts?: number; attempt?: string }
const entry = (by: string, action: string, detail?: string): HistoryEntry => ({ at: new Date().toISOString(), by, action, ...(detail ? { detail } : {}) })
const logEntry = (e: HistoryEntry) => sql`${courseExamStatus.history} || ${JSON.stringify([e])}::jsonb`
const allowed = (status: Pick<CourseExamStatus, "extraAttempts">, exam: CourseFinalExam) => exam.attemptsPerRound + status.extraAttempts
const sortSections = (bank: ExamBankQuestion[]) => [...new Set(bank.map((q) => q.sec))].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
const statusWhere = (userId: string, slug: string) => and(eq(courseExamStatus.userId, userId), eq(courseExamStatus.courseSlug, slug))

async function statusRow(userId: string, slug: string) {
  const [row] = await db.select().from(courseExamStatus).where(statusWhere(userId, slug)).limit(1)
  return row ?? null
}

async function certificateFor(userId: string, slug: string): Promise<CourseCertificate | null> {
  const [row] = await db.select().from(courseCertificates).where(and(eq(courseCertificates.userId, userId), eq(courseCertificates.courseSlug, slug))).limit(1)
  return row ?? null
}

export interface AttemptSummary { id: string; round: number; attemptNo: number; startedAt: string; submittedAt: string | null; percent: number | null; passed: boolean | null; endReason: string | null; sections: ExamResult["sections"] | null; study: Record<string, string[]> }
/** `timeUp`: over, but not marked yet, because the last answers may still arrive. */
export interface OpenAttempt { id: string; expiresAt: string; timeUp: boolean; timed: boolean; answered: number; total: number }

export interface ExamOverview {
  round: number
  attemptsUsed: number
  attemptsAllowed: number
  attemptsLeft: number
  /** Only while it is still running. */
  cooldownUntil: string | null
  passedAt: string | null
  /** The learner already holds a certificate, issued by support, that passing this exam would not change. */
  holds: boolean
  open: OpenAttempt | null
  history: AttemptSummary[]
}

export interface RenewalOverview {
  certificate: { code: string; state: CertificateState; currentAsOf: string | null } | null
  /** From when it can be taken, and whether that is now. Null without a certificate. */
  opens: { at: string; now: boolean } | null
  attemptsLeft: number
  open: OpenAttempt | null
  history: AttemptSummary[]
}

const VOIDED = "This attempt was started on an earlier edition of the exam and can no longer be marked. It has been closed, it does not count, and you have the attempt back."

/** Closes an attempt that can no longer be marked (see isMarkable) without counting it, and gives it back. */
async function voidAttempt(userId: string, slug: string, id: string) {
  await db.transaction(async (tx) => {
    const [status] = await tx.select().from(courseExamStatus).where(statusWhere(userId, slug)).for("update")
    const [closed] = await tx.update(courseExamAttempts).set({ submittedAt: new Date(), endReason: "voided" })
      .where(and(eq(courseExamAttempts.id, id), eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug), isNull(courseExamAttempts.submittedAt))).returning()
    if (!closed || !status) return
    const log = logEntry(entry("system", "attempt-voided", `${closed.kind === "renewal" ? "Update exam attempt" : `Round ${closed.round}, attempt`} ${closed.attemptNo} was from an earlier edition; attempt given back`))
    if (closed.kind === "renewal") await tx.update(courseExamStatus).set({ renewalAttemptsLeft: status.renewalAttemptsLeft + 1, updatedAt: new Date(), history: log }).where(statusWhere(userId, slug))
    else await tx.update(courseExamStatus).set({ ...(status.round === closed.round ? { extraAttempts: status.extraAttempts + 1 } : {}), updatedAt: new Date(), history: log }).where(statusWhere(userId, slug))
  })
}

/**
 * Tidies up an unfinished attempt before the learner's status is read: one that can no longer be marked is
 * closed and given back; one whose time (plus grace) has run out is graded from the answers saved so far.
 */
export async function finalizeExpired(userId: string, course: CourseConfig) {
  const [open] = await db.select().from(courseExamAttempts)
    .where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug), isNull(courseExamAttempts.submittedAt))).limit(1)
  if (!open) return
  if (!isMarkable(open.paper as PaperItem[])) return voidAttempt(userId, course.slug, open.id)
  if (open.expiresAt.getTime() + GRACE_MS < Date.now()) await finishAttempt(userId, course, open.id, undefined, "time_expired")
}

async function attemptsOf(userId: string, slug: string, kind: ExamKind) {
  return db.select().from(courseExamAttempts)
    .where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug), eq(courseExamAttempts.kind, kind))).orderBy(desc(courseExamAttempts.startedAt)).limit(30)
}
function summarize(attempts: Awaited<ReturnType<typeof attemptsOf>>) {
  const open = attempts.find((a) => !a.submittedAt) ?? null
  return {
    open: open ? { id: open.id, expiresAt: open.expiresAt.toISOString(), timeUp: open.expiresAt.getTime() <= Date.now(), timed: open.timeLimitSeconds > 0, answered: Object.keys(open.answers as object).length, total: open.total } : null,
    history: attempts.filter((a) => a.submittedAt).map((a) => ({ id: a.id, round: a.round, attemptNo: a.attemptNo, startedAt: a.startedAt.toISOString(), submittedAt: a.submittedAt?.toISOString() ?? null, percent: a.correct === null ? null : Math.floor((a.correct / a.total) * 100), passed: a.passed, endReason: a.endReason, sections: (a.sectionScores as ExamResult["sections"]) ?? null, study: studyTopics(a.paper as PaperItem[], a.answers as Record<string, number>) })),
  }
}

/** What a learner still has after an attempt: sent with the result, and part of both overviews. */
function remaining(status: CourseExamStatus | null, exam: CourseFinalExam) {
  const attemptsAllowed = allowed(status ?? { extraAttempts: 0 }, exam)
  const attemptsUsed = status?.attemptsUsed ?? 0
  return {
    attemptsUsed, attemptsAllowed, attemptsLeft: Math.max(0, attemptsAllowed - attemptsUsed), renewalAttemptsLeft: status?.renewalAttemptsLeft ?? 0,
    cooldownUntil: status?.cooldownUntil && status.cooldownUntil.getTime() > Date.now() ? status.cooldownUntil.toISOString() : null,
  }
}

export async function getExamOverview(userId: string, course: CourseConfig): Promise<ExamOverview> {
  const exam = course.finalExam!
  await finalizeExpired(userId, course)
  const [status, attempts, cert] = await Promise.all([statusRow(userId, course.slug), attemptsOf(userId, course.slug, "final"), certificateFor(userId, course.slug)])
  const { attemptsUsed, attemptsAllowed, attemptsLeft, cooldownUntil } = remaining(status, exam)
  return {
    round: status?.round ?? 1, attemptsUsed, attemptsAllowed, attemptsLeft, cooldownUntil, passedAt: status?.passedAt?.toISOString() ?? null,
    holds: Boolean(cert && !cert.revokedAt && !status?.passedAt),
    ...summarize(attempts),
  }
}

export async function getRenewalOverview(userId: string, course: CourseConfig): Promise<RenewalOverview> {
  await finalizeExpired(userId, course)
  const [status, attempts, cert] = await Promise.all([statusRow(userId, course.slug), attemptsOf(userId, course.slug, "renewal"), certificateFor(userId, course.slug)])
  const opens = cert && course.certificate ? updateExamOpens(cert, course.certificate.renewal.opensAfterMonths) : null
  return {
    certificate: cert ? { code: cert.code, state: certificateState(cert), currentAsOf: currentAsOf(cert)?.toISOString() ?? null } : null,
    opens: opens ? { at: opens.toISOString(), now: opens.getTime() <= Date.now() } : null,
    attemptsLeft: status?.renewalAttemptsLeft ?? 0,
    ...summarize(attempts),
  }
}

/** Whether the update exam can be bought or taken now: a certificate that is not revoked, issued or last marked long enough ago. */
export async function renewalEligibility(userId: string, course: CourseConfig) {
  const cert = await certificateFor(userId, course.slug)
  if (!course.certificate || !cert) return { ok: false as const, reason: "You need a certificate before you can take the update exam." }
  if (cert.revokedAt) return { ok: false as const, reason: "This certificate is no longer active, so the update exam cannot be taken." }
  const opens = updateExamOpens(cert, course.certificate.renewal.opensAfterMonths)
  if (opens.getTime() > Date.now()) return { ok: false as const, reason: `You can take the update exam from ${formatCertificateDate(opens)}.` }
  return { ok: true as const, cert }
}

/** Starts an attempt; it counts immediately, so abandoning a paper still uses it. */
export async function startExam(userId: string, course: CourseConfig, edition: string, minutes: number, kind: ExamKind = "final") {
  const exam = course.finalExam!
  const renewal = course.certificate?.renewal
  if (kind === "renewal" && !renewal) throw new ExamError("This course has no update exam.", 404, "NO_RENEWAL")
  if (!examTimeOptions(kind === "renewal" ? renewal!.minutes : exam.minutes).includes(minutes)) throw new ExamError("Choose one of the time options.", 400, "BAD_TIME")
  const bank = await getExamBank(course.slug)
  const sections = sortSections(bank)
  if (sections.length < 2 || bank.length < exam.questions) throw new ExamError("The exam is being updated. Try again later.", 503, "NO_BANK")
  // First, because an attempt that ran out may pass and mark the certificate: no paid attempt may be spent after that.
  await finalizeExpired(userId, course)
  if (kind === "renewal") {
    const eligible = await renewalEligibility(userId, course)
    if (!eligible.ok) throw new ExamError(eligible.reason, 409, "NOT_RENEWABLE")
  }
  return db.transaction(async (tx) => {
    await tx.insert(courseExamStatus).values({ userId, courseSlug: course.slug }).onConflictDoNothing()
    const [status] = await tx.select().from(courseExamStatus).where(statusWhere(userId, course.slug)).for("update")
    const [open] = await tx.select({ id: courseExamAttempts.id, kind: courseExamAttempts.kind }).from(courseExamAttempts).where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug), isNull(courseExamAttempts.submittedAt))).limit(1)
    if (open) {
      if (open.kind !== kind) throw new ExamError("Finish your other exam attempt first.", 409, "OTHER_OPEN")
      return { id: open.id, resumed: true }
    }
    const previous = await tx.select({ paper: courseExamAttempts.paper }).from(courseExamAttempts).where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug)))
    const seen = new Set(previous.flatMap((p) => paperQuestionIds(p.paper as PaperItem[])))
    const now = Date.now()
    const expiresAt = new Date(now + (minutes ? minutes * 60_000 : UNTIMED_MS))
    if (kind === "renewal") {
      if (status.renewalAttemptsLeft < 1) throw new ExamError("Buy the update exam before you start it.", 402, "NO_RENEWAL_ATTEMPTS")
      const done = await tx.select({ id: courseExamAttempts.id }).from(courseExamAttempts).where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug), eq(courseExamAttempts.kind, "renewal")))
      const paper = buildPaper({ bank, counts: spreadCounts(sections, renewal!.questions, random), seen, random })
      const [attempt] = await tx.insert(courseExamAttempts).values({ userId, courseSlug: course.slug, kind, round: status.round, attemptNo: done.length + 1, edition, paper, answers: {}, timeLimitSeconds: minutes * 60, startedAt: new Date(now), expiresAt, total: paper.length }).returning({ id: courseExamAttempts.id })
      await tx.update(courseExamStatus).set({ renewalAttemptsLeft: status.renewalAttemptsLeft - 1, updatedAt: new Date() }).where(statusWhere(userId, course.slug))
      return { id: attempt.id, resumed: false }
    }
    if (status.passedAt) throw new ExamError("You have already passed the final exam.", 409, "PASSED")
    let { round, attemptsUsed, extraAttempts } = status
    if (attemptsUsed >= allowed(status, exam)) {
      if (status.cooldownUntil && status.cooldownUntil.getTime() > Date.now()) throw new ExamError(`You can take the exam again from ${formatUtcMoment(status.cooldownUntil)}.`, 409, "COOLDOWN")
      // The cooldown is over and the missed lessons have been read again: a fresh round of attempts.
      round += 1; attemptsUsed = 0; extraAttempts = 0
    }
    const paper = buildPaper({ bank, counts: spreadCounts(sections, exam.questions, random), seen, random })
    const [attempt] = await tx.insert(courseExamAttempts).values({ userId, courseSlug: course.slug, kind, round, attemptNo: attemptsUsed + 1, edition, paper, answers: {}, timeLimitSeconds: minutes * 60, startedAt: new Date(now), expiresAt, total: paper.length }).returning({ id: courseExamAttempts.id })
    await tx.update(courseExamStatus).set({ round, attemptsUsed: attemptsUsed + 1, extraAttempts, cooldownUntil: null, updatedAt: new Date() }).where(statusWhere(userId, course.slug))
    return { id: attempt.id, resumed: false }
  })
}

async function ownAttempt(userId: string, slug: string, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ExamError("Attempt not found.", 404, "NOT_FOUND")
  const [a] = await db.select().from(courseExamAttempts).where(and(eq(courseExamAttempts.id, id), eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug))).limit(1)
  if (!a) throw new ExamError("Attempt not found.", 404, "NOT_FOUND")
  return a
}

/** The open paper for the learner's browser: questions and options only. `now` is the server's clock, because the learner's may be wrong. */
export async function getAttemptView(userId: string, course: CourseConfig, id: string) {
  const a = await ownAttempt(userId, course.slug, id)
  if (a.submittedAt) throw new ExamError("This attempt has ended.", 409, "ENDED")
  const paper = a.paper as PaperItem[]
  if (!isMarkable(paper)) {
    await voidAttempt(userId, course.slug, id)
    throw new ExamError(VOIDED, 409, "VOIDED")
  }
  return { id: a.id, kind: a.kind as ExamKind, attemptNo: a.attemptNo, expiresAt: a.expiresAt.toISOString(), now: new Date().toISOString(), timed: a.timeLimitSeconds > 0, questions: viewPaper(paper), answers: a.answers as Record<string, number> }
}

/** Adds the answers given to those already saved, so an older tab or a late save never wipes out newer ones. */
export async function saveAnswers(userId: string, slug: string, id: string, answers: unknown) {
  const a = await ownAttempt(userId, slug, id)
  if (a.submittedAt || a.expiresAt.getTime() + GRACE_MS < Date.now()) throw new ExamError("This attempt has ended.", 409, "ENDED")
  const clean = sanitizeAnswers(answers, a.total)
  await db.update(courseExamAttempts).set({ answers: sql`${courseExamAttempts.answers} || ${JSON.stringify(clean)}::jsonb` }).where(and(eq(courseExamAttempts.id, id), isNull(courseExamAttempts.submittedAt)))
  return { saved: Object.keys(clean).length, now: new Date().toISOString() }
}

/** Names the attempt in the certificate's history, so a repeated submission finds the date of its own mark. */
const markDetail = (attemptId: string) => `Update exam passed (attempt ${attemptId})`
function markOf(cert: CourseCertificate | undefined, attemptId: string) {
  if (!cert || cert.revokedAt) return null
  const own = (cert.history as Array<{ action: string; detail?: string; at: string; on?: string }>).find((h) => h.action === MARKED_CURRENT && h.detail?.startsWith(markDetail(attemptId)))
  return own ? new Date(own.on ?? own.at) : null
}

/**
 * What changed how many attempts at the update exam a learner has, for working out what one payment has left.
 * Only a pass that marked the certificate ends a payment, and `marking` is the attempt that is doing so now: a pass
 * on a certificate that was revoked meanwhile gave nothing, so it ends nothing.
 */
async function renewalEvents(tx: Pick<typeof db, "select">, userId: string, slug: string, history: HistoryEntry[], marking?: string): Promise<RenewalEvent[]> {
  const taken = await tx.select({ id: courseExamAttempts.id, startedAt: courseExamAttempts.startedAt, endReason: courseExamAttempts.endReason }).from(courseExamAttempts)
    .where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug), eq(courseExamAttempts.kind, "renewal")))
  return [
    ...history.filter((h) => h.action === "renewal-purchased" || h.action === "grant-renewal").map((h) => ({ at: h.at, kind: "granted" as const, order: h.order, attempts: h.attempts })),
    ...history.filter((h) => h.action === "renewal-refunded").map((h) => ({ at: h.at, kind: "refunded" as const, order: h.order })),
    // An attempt that was closed and given back was not used.
    ...taken.filter((a) => a.endReason !== "voided").map((a) => ({ at: a.startedAt.toISOString(), kind: "used" as const, passed: a.id === marking || history.some((h) => h.action === MARKED_CURRENT && h.attempt === a.id) })),
  ]
}

/**
 * Grades and closes an attempt once.
 * Final exam: a pass records the pass; using the last attempt of a round starts the cooldown and marks the lessons on
 * the topics missed in that attempt as unread. Everything else the learner did is kept.
 * Update exam: a pass marks the certificate as current on that day and ends what is left of the payment it came from.
 * "time_expired" is refused while there is time left, so a wrong clock on the learner's device cannot end an attempt.
 */
export async function finishAttempt(userId: string, course: CourseConfig, id: string, answers: unknown, reason: "submitted" | "time_expired") {
  const exam = course.finalExam!
  const attempt = await ownAttempt(userId, course.slug, id)
  if (!attempt.submittedAt && !isMarkable(attempt.paper as PaperItem[])) {
    await voidAttempt(userId, course.slug, id)
    throw new ExamError(VOIDED, 409, "VOIDED")
  }
  if (!attempt.submittedAt && reason === "time_expired" && attempt.expiresAt.getTime() > Date.now() + 2000) throw new ExamError("There is still time left on this attempt.", 409, "NOT_YET")
  const chapters = (await getCourseMeta(course.slug))?.chapters ?? []
  const outcome = await db.transaction(async (tx) => {
    const [a] = await tx.select().from(courseExamAttempts).where(and(eq(courseExamAttempts.id, id), eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug))).for("update")
    if (!a) throw new ExamError("Attempt not found.", 404, "NOT_FOUND")
    const kind = a.kind as ExamKind
    const lockCertificate = async () => (await tx.select().from(courseCertificates).where(and(eq(courseCertificates.userId, userId), eq(courseCertificates.courseSlug, course.slug))).for("update"))[0] as CourseCertificate | undefined
    if (a.submittedAt) {
      // Submitted before, but the reply never reached the learner: describe what happened then, and change nothing.
      const [status] = await tx.select().from(courseExamStatus).where(statusWhere(userId, course.slug))
      const marked = kind === "renewal" && a.passed ? markOf(await lockCertificate(), id) : null
      const roundFailed = kind === "final" && a.passed === false && status?.round === a.round && Boolean(status.cooldownUntil) && status.attemptsUsed >= allowed(status, exam)
      return { attempt: a, roundFailed, currentAsOf: marked }
    }
    const passPercent = kind === "renewal" ? course.certificate!.renewal.passPercent : exam.passPercent
    const late = a.expiresAt.getTime() + GRACE_MS < Date.now()
    const saved = a.answers as Record<string, number>
    const finalAnswers = !late && answers !== undefined ? { ...saved, ...sanitizeAnswers(answers, a.total) } : saved
    const result = gradePaper(a.paper as PaperItem[], finalAnswers, passPercent)
    /** When the attempt ended, which can be long before the visit that finds it over. */
    const ended = late ? a.expiresAt : new Date()
    const [updated] = await tx.update(courseExamAttempts).set({ answers: finalAnswers, submittedAt: new Date(), correct: result.correct, passed: result.passed, sectionScores: result.sections, endReason: late ? "time_expired" : reason }).where(eq(courseExamAttempts.id, id)).returning()
    const [status] = await tx.select().from(courseExamStatus).where(statusWhere(userId, course.slug)).for("update")
    if (kind === "renewal") {
      if (!result.passed) return { attempt: updated, roundFailed: false, currentAsOf: null }
      const cert = await lockCertificate()
      if (!cert || cert.revokedAt) {
        // Revoked while the attempt was open. The attempt still has to close, or every visit would try to mark it again.
        await tx.update(courseExamStatus).set({ updatedAt: new Date(), history: logEntry(entry("system", "not-marked", `${result.percent}% on update exam attempt ${a.attemptNo}, but the certificate is revoked or gone`)) }).where(statusWhere(userId, course.slug))
        return { attempt: updated, roundFailed: false, currentAsOf: null }
      }
      await markCertificateCurrent(cert.id, ended, "system", `${markDetail(id)}: ${result.percent}%`, tx)
      const left = attemptsAfterPass(await renewalEvents(tx, userId, course.slug, status.history as HistoryEntry[], id), status.renewalAttemptsLeft)
      const over = status.renewalAttemptsLeft - left
      await tx.update(courseExamStatus).set({ renewalAttemptsLeft: left, updatedAt: new Date(), history: logEntry({ ...entry("system", MARKED_CURRENT, `${result.percent}% on update exam attempt ${a.attemptNo}${over ? `; ${over} unused ${over === 1 ? "attempt" : "attempts"} from the same purchase or grant ended` : ""}`), attempt: id }) }).where(statusWhere(userId, course.slug))
      return { attempt: updated, roundFailed: false, currentAsOf: ended }
    }
    let roundFailed = false
    if (result.passed) {
      await tx.update(courseExamStatus).set({ passedAt: new Date(), passedAttemptId: id, updatedAt: new Date(), history: logEntry(entry("system", "passed", `${result.percent}% on attempt ${a.attemptNo} of round ${a.round}`)) }).where(statusWhere(userId, course.slug))
    } else if (status && status.round === a.round && status.attemptsUsed >= allowed(status, exam)) {
      roundFailed = true
      const until = new Date(ended.getTime() + exam.cooldownDays * 24 * 60 * 60 * 1000)
      // The same topics the learner is told to study, so the list on the result and the unread lessons agree.
      const again = lessonsForSections(chapters, Object.keys(studyTopics(a.paper as PaperItem[], finalAnswers)))
      await tx.update(courseExamStatus).set({ cooldownUntil: until, updatedAt: new Date(), history: logEntry(entry("system", "round-failed", `Round ${a.round} used; ${again.length} ${again.length === 1 ? "lesson" : "lessons"} to read again; cooldown until ${until.toISOString().slice(0, 10)}`)) }).where(statusWhere(userId, course.slug))
      await markLessonsUnread(userId, course.slug, again, tx)
    }
    return { attempt: updated, roundFailed, currentAsOf: null }
  })
  const a = outcome.attempt
  const after = await statusRow(userId, course.slug)
  return { id: a.id, kind: a.kind as ExamKind, percent: a.correct === null ? 0 : Math.floor((a.correct / a.total) * 100), correct: a.correct ?? 0, total: a.total, passed: Boolean(a.passed), sections: (a.sectionScores as ExamResult["sections"]) ?? {}, study: studyTopics(a.paper as PaperItem[], a.answers as Record<string, number>), roundFailed: outcome.roundFailed, currentAsOf: outcome.currentAsOf?.toISOString() ?? null, endReason: a.endReason, ...remaining(after, exam) }
}

/** True while a learner has an attempt under way, final or renewal. */
export async function hasOpenAttempt(userId: string, slug: string) {
  // An abandoned attempt can stay unsubmitted after its time ran out, so only one that is still running counts.
  const [open] = await db.select({ expiresAt: courseExamAttempts.expiresAt }).from(courseExamAttempts)
    .where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug), isNull(courseExamAttempts.submittedAt), gt(courseExamAttempts.expiresAt, new Date()))).limit(1)
  return Boolean(open)
}

export interface ExamStanding {
  passed: boolean
  /** Only while the wait is still running. */
  cooldownUntil: Date | null
  /** Every attempt of the round was used without a pass, so some lessons are to be read again. Until the next round starts. */
  roundFailed: boolean
  /** `timeUp`: over, but not marked yet, because the last answers may still arrive. */
  open: { kind: ExamKind; expiresAt: Date; timeUp: boolean } | null
  certificate: { state: CertificateState; currentAsOf: Date | null } | null
}

/** Where a learner stands with the exam and the certificate, for the course home page. */
export async function getExamStanding(userId: string, course: CourseConfig): Promise<ExamStanding> {
  await finalizeExpired(userId, course)
  const [status, cert, [open]] = await Promise.all([
    statusRow(userId, course.slug),
    certificateFor(userId, course.slug),
    db.select({ kind: courseExamAttempts.kind, expiresAt: courseExamAttempts.expiresAt }).from(courseExamAttempts)
      .where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, course.slug), isNull(courseExamAttempts.submittedAt))).limit(1),
  ])
  return {
    passed: Boolean(status?.passedAt),
    roundFailed: Boolean(status && !status.passedAt && status.cooldownUntil && course.finalExam && status.attemptsUsed >= allowed(status, course.finalExam)),
    cooldownUntil: status?.cooldownUntil && status.cooldownUntil.getTime() > Date.now() ? status.cooldownUntil : null,
    open: open ? { kind: open.kind as ExamKind, expiresAt: open.expiresAt, timeUp: open.expiresAt.getTime() <= Date.now() } : null,
    certificate: cert ? { state: certificateState(cert), currentAsOf: currentAsOf(cert) } : null,
  }
}

export async function hasPassedExam(userId: string, slug: string) {
  const status = await statusRow(userId, slug)
  return Boolean(status?.passedAt)
}

// ── Payment for the update exam (called inside the webhook transaction) ──

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

export async function grantRenewalAttempts(tx: Tx, userId: string, slug: string, attempts: number, orderId: string) {
  await tx.insert(courseExamStatus).values({ userId, courseSlug: slug }).onConflictDoNothing()
  await tx.update(courseExamStatus).set({ renewalAttemptsLeft: sql`${courseExamStatus.renewalAttemptsLeft} + ${attempts}`, updatedAt: new Date(), history: logEntry({ ...entry("payment", "renewal-purchased", `Order ${orderId}: ${attempts} update exam attempts`), order: orderId, attempts }) }).where(statusWhere(userId, slug))
}

/** Takes back the attempts of a refunded payment that are still unused. Attempts already taken stay used, and so does every other order. */
export async function revokeRenewalAttempts(userId: string, slug: string, attempts: number, orderId: string, reason: string) {
  await db.transaction(async (tx) => {
    const [status] = await tx.select().from(courseExamStatus).where(statusWhere(userId, slug)).for("update")
    if (!status) return
    const history = status.history as HistoryEntry[]
    const unused = history.some((h) => h.action === "renewal-purchased" && h.order === orderId)
      ? unusedAttempts(await renewalEvents(tx, userId, slug, history), orderId)
      : attempts
    const back = Math.min(unused, status.renewalAttemptsLeft)
    await tx.update(courseExamStatus).set({ renewalAttemptsLeft: status.renewalAttemptsLeft - back, updatedAt: new Date(), history: logEntry({ ...entry("payment", "renewal-refunded", `Order ${orderId}: ${reason}; ${back} unused ${back === 1 ? "attempt" : "attempts"} taken back`), order: orderId }) }).where(statusWhere(userId, slug))
  })
}

// ── Admin support actions ──

export async function adminExamLookup(userId: string, slug: string) {
  const [status, cert] = await Promise.all([statusRow(userId, slug), certificateFor(userId, slug)])
  const attempts = await db.select({ id: courseExamAttempts.id, kind: courseExamAttempts.kind, round: courseExamAttempts.round, attemptNo: courseExamAttempts.attemptNo, startedAt: courseExamAttempts.startedAt, expiresAt: courseExamAttempts.expiresAt, submittedAt: courseExamAttempts.submittedAt, correct: courseExamAttempts.correct, total: courseExamAttempts.total, passed: courseExamAttempts.passed, endReason: courseExamAttempts.endReason, timeLimitSeconds: courseExamAttempts.timeLimitSeconds })
    .from(courseExamAttempts).where(and(eq(courseExamAttempts.userId, userId), eq(courseExamAttempts.courseSlug, slug))).orderBy(desc(courseExamAttempts.startedAt)).limit(50)
  return { status, attempts, holdsCertificate: Boolean(cert && !cert.revokedAt) }
}

/** `request` names one press of the button: a repeat of it, from a double click or a lost reply, changes nothing. */
export async function adminExamAction(userId: string, course: CourseConfig, action: "grant-attempt" | "clear-cooldown" | "grant-renewal", by: string, reason: string, renewalAttempts = 3, request?: string) {
  await db.insert(courseExamStatus).values({ userId, courseSlug: course.slug }).onConflictDoNothing()
  const where = statusWhere(userId, course.slug)
  const applied = await db.transaction(async (tx) => {
    const [status] = await tx.select().from(courseExamStatus).where(where).for("update")
    if (request && (status.history as HistoryEntry[]).some((h) => h.request === request)) return false
    const change = { updatedAt: new Date(), history: logEntry({ ...entry(by, action, reason), ...(request ? { request } : {}), ...(action === "grant-renewal" ? { attempts: renewalAttempts } : {}) }) }
    if (action === "grant-renewal") await tx.update(courseExamStatus).set({ ...change, renewalAttemptsLeft: status.renewalAttemptsLeft + renewalAttempts }).where(where)
    else if (action === "clear-cooldown") await tx.update(courseExamStatus).set({ ...change, cooldownUntil: new Date() }).where(where)
    else {
      // A learner whose cooldown is over is already owed a new round, so the extra attempt is added to that one.
      // Adding it to the used round would leave them with one attempt instead of three.
      const newRound = Boolean(!status.passedAt && status.cooldownUntil && status.cooldownUntil.getTime() <= Date.now() && status.attemptsUsed >= allowed(status, course.finalExam!))
      await tx.update(courseExamStatus).set({ ...change, ...(newRound ? { round: status.round + 1, attemptsUsed: 0, extraAttempts: 1 } : { extraAttempts: status.extraAttempts + 1 }), cooldownUntil: null }).where(where)
    }
    return true
  })
  return { status: await statusRow(userId, course.slug), applied }
}
