/**
 * Runs the course reminder job against a real PostgreSQL: which rows it picks, that a notice is recorded
 * before it is sent, and that a second run, or two at once, sends nothing twice. No email is sent.
 *
 * Only ever against a throwaway local database (setup steps in scripts/tools/test-monitoring-db.mts).
 * It refuses any host but 127.0.0.1.
 */
import assert from "node:assert/strict"
import Module from "node:module"

const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown }
const load = loader._load
loader._load = function (request, ...rest) {
  return request === "server-only" ? {} : load.call(this, request, ...rest)
}
const target = new URL(process.env.DATABASE_URL ?? "postgres://missing")
if (target.hostname !== "127.0.0.1") {
  console.error(`Refusing to run against "${target.hostname}". Use a throwaway database on 127.0.0.1.`)
  process.exit(2)
}
const { eq } = await import("drizzle-orm")
const { closeDatabase, db } = await import("../../lib/db")
const { users, courseCertificates, courseExamStatus, courseLicences, courseSeats } = await import("../../lib/db/schema")
const { sendCourseReminders } = await import("../../lib/courses/reminders")

const now = new Date()
const days = (n: number) => new Date(now.getTime() + n * 86400000)
const SLUG = "accessible-design"
const ids = ["rem_a", "rem_b", "rem_c", "rem_d", "rem_e", "rem_f", "rem_g"]
for (const id of ids) await db.delete(users).where(eq(users.id, id))
await db.delete(courseCertificates).where(eq(courseCertificates.courseSlug, SLUG))
await db.insert(users).values(ids.map((id) => ({ id, email: `${id}@example.com` })))
// rem_e never had a seat, rem_f's licence was refunded, and rem_g holds a seat by email only (not claimed yet).
await db.delete(courseLicences).where(eq(courseLicences.courseSlug, SLUG))
const [open, refunded] = await db.insert(courseLicences).values([{ courseSlug: SLUG, licenceType: "team", seats: 10, ownerEmail: "rem_a@example.com", source: "admin" }, { courseSlug: SLUG, licenceType: "individual", ownerEmail: "rem_f@example.com", source: "admin", revokedAt: now }]).returning()
await db.insert(courseSeats).values([...["rem_a", "rem_b", "rem_c", "rem_d"].map((id) => ({ licenceId: open.id, email: `${id}@example.com`, userId: id })), { licenceId: open.id, email: "rem_g@example.com" }, { licenceId: refunded.id, email: "rem_f@example.com", userId: "rem_f" }])
// Two rows with an expiry date, as the first version wrote them: certificates do not expire, so nothing is sent about them.
const cert = (userId: string, code: string, expiresAt: Date | null) => ({ code, userId, courseSlug: SLUG, recipientName: userId, recipientEmail: `${userId}@example.com`, edition: "1.2", source: "earned", expiresAt })
await db.insert(courseCertificates).values([cert("rem_a", "AB-2222-AAAA", days(50)), cert("rem_c", "AB-2222-CCCC", days(3))])
await db.insert(courseExamStatus).values([{ userId: "rem_a", courseSlug: SLUG, passedAt: now }, { userId: "rem_b", courseSlug: SLUG, round: 1, attemptsUsed: 3, cooldownUntil: days(-1) }, { userId: "rem_c", courseSlug: SLUG, round: 1, attemptsUsed: 3, cooldownUntil: days(5) }, ...["rem_e", "rem_f", "rem_g"].map((userId) => ({ userId, courseSlug: SLUG, round: 1, attemptsUsed: 3, cooldownUntil: days(-1) }))])
// rem_b changed the email on their account after the exam: the notice goes to the new one.
await db.update(users).set({ email: "rem_b_new@example.com" }).where(eq(users.id, "rem_b"))
const mail: string[] = []
const send = { retake: async (m: { to: string }) => { mail.push(`retake ${m.to}`) } }
const [one, two] = await Promise.all([sendCourseReminders(send, now), sendCourseReminders(send, now)])
assert.deepEqual([...mail].sort(), ["retake rem_b_new@example.com", "retake rem_g@example.com"], "two runs at once send each notice once, and nothing goes to people without access")
assert.equal(one.retake + two.retake, 2)
await sendCourseReminders(send, days(1))
assert.equal(mail.length, 2, "nothing again the next day")
await sendCourseReminders(send, days(45))
assert.equal(mail.filter((m) => m.includes("rem_a")).length, 0, "nobody is told that a certificate runs out")
const [row] = await db.select().from(courseExamStatus).where(eq(courseExamStatus.userId, "rem_b"))
assert.equal((row.history as unknown[]).length, 1, "the notice is in the exam history, once")
console.log("Course reminder job checks passed.")
await closeDatabase()
