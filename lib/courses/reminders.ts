import "server-only"
import { and, eq, exists, gt, isNotNull, isNull, lte, or, sql } from "drizzle-orm"
import type { AnyPgColumn } from "drizzle-orm/pg-core"
import { db } from "@/lib/db"
import { courseExamStatus, courseLicences, courseSeats, users } from "@/lib/db/schema"
import { getCourse } from "./config"
import { dueRetakeNotice } from "./reminder-rules"

const DAY = 24 * 60 * 60 * 1000
const note = (key: string) => JSON.stringify([{ at: new Date().toISOString(), by: "system", action: "notified", detail: key }])

export interface ReminderSenders {
  retake: (input: { to: string; userId: string; slug: string; round: number }) => Promise<void>
}

/**
 * The person still has a seat on a licence that has not been revoked: the rule in access.ts. The email leads
 * into the course, so nobody who has lost access gets one.
 */
const hasSeat = (userId: AnyPgColumn, email: AnyPgColumn, slug: AnyPgColumn) => exists(
  db.select({ one: sql`1` }).from(courseSeats).innerJoin(courseLicences, eq(courseSeats.licenceId, courseLicences.id))
    .where(and(eq(courseLicences.courseSlug, slug), isNull(courseLicences.revokedAt), or(eq(courseSeats.userId, userId), eq(courseSeats.email, sql`lower(${email})`))))
)

/**
 * Once a day (app/api/cron/courses): tells learners when their wait after a failed round is over. Each notice is
 * recorded in the row's history first, in one statement that only succeeds if it is not there yet, so two runs
 * at once cannot send it twice.
 */
export async function sendCourseReminders(send: ReminderSenders, now = new Date()) {
  const report = { retake: 0 }
  // Sent to the account's address now, not an older one: people change jobs.
  const waiting = await db.select({ status: courseExamStatus, email: users.email }).from(courseExamStatus).innerJoin(users, eq(users.id, courseExamStatus.userId))
    .where(and(isNull(courseExamStatus.passedAt), isNotNull(courseExamStatus.cooldownUntil), lte(courseExamStatus.cooldownUntil, now), gt(courseExamStatus.cooldownUntil, new Date(now.getTime() - 15 * DAY)), hasSeat(courseExamStatus.userId, users.email, courseExamStatus.courseSlug))).limit(500)
  for (const { status, email } of waiting) {
    const due = dueRetakeNotice(status, now)
    if (!due || !getCourse(status.courseSlug)?.finalExam) continue
    const [claimed] = await db.update(courseExamStatus).set({ history: sql`${courseExamStatus.history} || ${note(due.key)}::jsonb` })
      .where(and(eq(courseExamStatus.userId, status.userId), eq(courseExamStatus.courseSlug, status.courseSlug), sql`not (${courseExamStatus.history} @> ${JSON.stringify([{ action: "notified", detail: due.key }])}::jsonb)`)).returning({ round: courseExamStatus.round })
    if (!claimed) continue
    await send.retake({ to: email, userId: status.userId, slug: status.courseSlug, round: status.round })
    report.retake++
  }
  return report
}
