/**
 * The exam attempt rules that need a real PostgreSQL: an attempt stored before a new edition is closed, not
 * counted and given back; an attempt under way keeps its own questions when the bank is replaced; answers from
 * two tabs are merged; the server's clock ends an attempt; a failed round makes only the lessons on missed topics
 * unread; and a passed update exam marks the certificate once and ends what is left of its payment.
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
const { and, eq, sql } = await import("drizzle-orm")
const { closeDatabase, db } = await import("../../lib/db")
const { users, courseCertificates, courseContent, courseExamAttempts, courseExamStatus, courseProgress } = await import("../../lib/db/schema")
const { ExamError, adminExamAction, adminExamLookup, finalizeExpired, finishAttempt, getAttemptView, getExamOverview, getExamStanding, getRenewalOverview, grantRenewalAttempts, revokeRenewalAttempts, saveAnswers, startExam } = await import("../../lib/courses/exam")
const { getCourse } = await import("../../lib/courses/config")
const { issueCertificate, listCertificates, reinstateCertificate, revokeCertificate } = await import("../../lib/courses/certificates")
const { currentAsOf } = await import("../../lib/courses/certificate-rules")

const course = getCourse("accessible-design")!
// Its own slug, so the course content in the same database is never touched.
const test = { ...course, slug: "exam-db-test" }
const userId = "exam_db_user"
const reset = async () => {
  await db.delete(users).where(eq(users.id, userId))
  await db.delete(courseCertificates).where(eq(courseCertificates.courseSlug, test.slug))
  await db.insert(users).values({ id: userId, email: "exam_db_user@example.com" })
}
const seed = async (edition: string) => {
  await db.delete(courseContent).where(eq(courseContent.courseSlug, test.slug))
  const refs = ["I.A", "I.B", "I.C", "II.A", "II.B", "III.A"]
  // One lesson for each topic, and "Start here", which shares the first topic's reference.
  await db.insert(courseContent).values({ courseSlug: test.slug, kind: "meta", key: "meta", position: 0, edition, data: { slug: test.slug, edition, chapters: [{ key: "start-here", number: 1, title: "Start here", outlineRef: "I.A" }, ...refs.map((ref, i) => ({ key: `lesson-${ref}`, number: i + 2, title: ref, outlineRef: ref }))] } })
  await db.insert(courseContent).values(refs.flatMap((sec, s) => Array.from({ length: 12 }, (_, i) => ({ courseSlug: test.slug, kind: "exam", key: `${edition}-${sec}-${i}`, position: s * 12 + i, edition, data: { id: `${edition}-${sec}-${i}`, sec, stem: `${edition} ${sec} ${i}?`, options: ["right", "a", "b", "c"], answer: 0, topic: `Topic ${sec}` } }))))
}
const status = async () => (await db.select().from(courseExamStatus).where(and(eq(courseExamStatus.userId, userId), eq(courseExamStatus.courseSlug, test.slug))))[0]
const stored = async (id: string) => (await db.select().from(courseExamAttempts).where(eq(courseExamAttempts.id, id)))[0]
type Item = { q?: { answer: number }; o: number[] }
/** Turns a stored paper into one from before December 2026, which held only ids and seeds. */
const makeOld = async (id: string) => {
  const paper = ((await stored(id)).paper as Item[]).map(({ q: _q, ...item }) => item)
  await db.update(courseExamAttempts).set({ paper }).where(eq(courseExamAttempts.id, id))
}
const voided = (e: unknown) => e instanceof ExamError && e.code === "VOIDED" && e.status === 409

// 1. An attempt under way when a new edition replaces every question is still shown and marked as drawn.
await reset(); await seed("1.2")
const live = await startExam(userId, test, "1.2", 90)
await seed("1.3")
const view = await getAttemptView(userId, test, live.id)
assert.ok(view.questions.some((q) => q.stem.startsWith("1.2 ")), "its own questions are shown")
const right = Object.fromEntries(((await stored(live.id)).paper as Item[]).map((item, i) => [String(i), item.o.indexOf(item.q!.answer)]))
const result = await finishAttempt(userId, test, live.id, right, "submitted")
assert.equal(result.percent, 100); assert.equal(result.passed, true); assert.deepEqual(result.study, {})

// 2. An old attempt: closed the next time the exam page is opened, not counted, and given back.
await reset()
const old = await startExam(userId, test, "1.1", 0)
await makeOld(old.id)
const overview = await getExamOverview(userId, test)
assert.equal(overview.open, null); assert.equal(overview.attemptsLeft, 3, "the attempt is given back")
assert.equal(overview.history[0].endReason, "voided"); assert.equal(overview.history[0].passed, null); assert.deepEqual(overview.history[0].study, {})
assert.equal(((await status()).history as Array<{ action: string }>).at(-1)?.action, "attempt-voided", "and it is on the record")
assert.equal((await getExamOverview(userId, test)).attemptsLeft, 3, "given back once, however often the page is opened")
const next = await startExam(userId, test, "1.3", 90)
assert.equal(next.resumed, false, "a new attempt can start")

// 3. The same when the learner still has the old paper open: opening or submitting it says so and closes it.
await makeOld(next.id)
await assert.rejects(getAttemptView(userId, test, next.id), voided)
const third = await startExam(userId, test, "1.3", 90)
await makeOld(third.id)
await assert.rejects(finishAttempt(userId, test, third.id, {}, "submitted"), voided)
assert.equal((await stored(third.id)).passed, null, "never marked as failed")
assert.equal((await getExamOverview(userId, test)).attemptsLeft, 3)

// 4. An old attempt whose time ran out long ago cannot lock the page either.
const late = await startExam(userId, test, "1.3", 90)
await makeOld(late.id)
await db.update(courseExamAttempts).set({ expiresAt: new Date(Date.now() - 864e5) }).where(eq(courseExamAttempts.id, late.id))
assert.equal((await getExamOverview(userId, test)).open, null)
assert.equal((await status()).cooldownUntil, null, "no cooldown and no reset")

// 5. An update exam attempt is given back to its own balance, not to the final exam.
await db.insert(courseCertificates).values({ code: "AB-9999-EXDB", userId, courseSlug: test.slug, recipientName: "Exam test", recipientEmail: "exam_db_user@example.com", edition: "1.1", source: "earned", issuedAt: new Date(Date.now() - 400 * 864e5) })
await db.update(courseExamStatus).set({ renewalAttemptsLeft: 3 }).where(eq(courseExamStatus.userId, userId))
const extra = (await status()).extraAttempts
const renewal = await startExam(userId, test, "1.3", test.certificate!.renewal.minutes, "renewal")
assert.equal((await status()).renewalAttemptsLeft, 2)
await makeOld(renewal.id)
assert.equal((await getRenewalOverview(userId, test)).attemptsLeft, 3)
assert.equal((await status()).extraAttempts, extra)

const correct = async (id: string) => Object.fromEntries(((await stored(id)).paper as Item[]).map((item, i) => [String(i), item.o.indexOf(item.q!.answer)]))
const code = (value: string) => (e: unknown) => e instanceof ExamError && e.code === value
/** A certificate issued so many days ago. */
const certificate = async (daysAgo: number, values: Partial<typeof courseCertificates.$inferInsert> = {}) => (await db.insert(courseCertificates).values({ code: "AB-9999-EXDB", userId, courseSlug: test.slug, recipientName: "Exam test", recipientEmail: "exam_db_user@example.com", edition: "1.1", source: "earned", issuedAt: new Date(Date.now() - daysAgo * 864e5), ...values }).returning())[0]
const certificateNow = async () => (await db.select().from(courseCertificates).where(eq(courseCertificates.courseSlug, test.slug)))[0]
const marks = async () => ((await certificateNow()).history as Array<{ action: string }>).filter((h) => h.action === "marked-current").length

// 6. Two tabs, or a late save: answers are added to those saved, the newest choice for a question wins, and
//    submitting from the tab that knows less loses nothing.
await reset()
const tabs = await startExam(userId, test, "1.3", 90)
const all = await correct(tabs.id)
const half = Object.fromEntries(Object.entries(all).slice(0, 24)), rest = Object.fromEntries(Object.entries(all).slice(24))
await saveAnswers(userId, test.slug, tabs.id, half)
await saveAnswers(userId, test.slug, tabs.id, { ...rest, "0": (all["0"] + 1) % 4 })
assert.deepEqual((await stored(tabs.id)).answers, { ...all, "0": (all["0"] + 1) % 4 }, "a plain object with every answer")
const view2 = await getAttemptView(userId, test, tabs.id)
assert.ok(Math.abs(new Date(view2.now).getTime() - Date.now()) < 5000, "the paper carries the server's clock")

// 7. A wrong clock on the learner's device cannot end the attempt.
await assert.rejects(finishAttempt(userId, test, tabs.id, {}, "time_expired"), code("NOT_YET"))
assert.equal((await stored(tabs.id)).submittedAt, null)
const merged = await finishAttempt(userId, test, tabs.id, { "0": all["0"] }, "submitted")
assert.equal(merged.percent, 100, "the other tab's answers count"); assert.equal(merged.currentAsOf, null)
await assert.rejects(saveAnswers(userId, test.slug, tabs.id, { "0": 1 }), code("ENDED"))

// 8. The last attempt of a round is failed. Only the lessons on the topics missed in it are unread again; other lessons,
//    activities, notes and written answers stay. The reply is lost and the attempt submitted again: the same story, and
//    nothing is unread a second time.
type Saved = { chaptersDone?: string[]; study?: { lastLocation?: { chapterKey: string }; notes?: Record<string, string>; activities?: Record<string, { completedAt?: string; reflection?: string }> } }
const everyLesson = ["start-here", ...["I.A", "I.B", "I.C", "II.A", "II.B", "III.A"].map((ref) => `lesson-${ref}`)]
const work = { chaptersDone: everyLesson, study: { notes: { "lesson-I.B": "My note" }, lastLocation: { chapterKey: "lesson-I.B", anchor: "c3-2" }, activities: { act: { version: "1", completedAt: "2026-12-01T00:00:00Z", reflection: "My reasoning" } } } }
const saveWork = (data: unknown) => db.update(courseProgress).set({ data: data as Record<string, unknown> }).where(eq(courseProgress.userId, userId))
const progressNow = async () => (await db.select().from(courseProgress).where(eq(courseProgress.userId, userId)))[0].data as Saved
const done = async () => (await progressNow()).chaptersDone ?? []
/** Right answers, except that nothing is answered in these topics. */
const missing = async (id: string, refs: string[]) => {
  const items = (await stored(id)).paper as Array<Item & { q: { sec: string } }>
  return Object.fromEntries(Object.entries(await correct(id)).filter(([i]) => !refs.includes(items[Number(i)].q.sec)))
}
await reset()
await db.insert(courseProgress).values({ userId, courseSlug: test.slug, data: work })
let a_no = 0
for (const last of [false, false, true]) {
  a_no += 1
  const a = await startExam(userId, test, "1.3", 90)
  // The first two attempts miss every topic. That does not matter: the last one says what still has to be learned.
  const first = await finishAttempt(userId, test, a.id, last ? await missing(a.id, ["I.B", "III.A"]) : {}, "submitted")
  assert.deepEqual([first.attemptsLeft, first.attemptsAllowed, Boolean(first.cooldownUntil)], [last ? 0 : 3 - a_no, 3, last], "the result itself says what is left")
  assert.equal(first.roundFailed, last)
  if (!last) { assert.deepEqual(await done(), everyLesson, "nothing is unread while attempts are left"); continue }
  assert.deepEqual(Object.keys(first.study).sort(), ["I.B", "III.A"])
  const kept = await progressNow()
  assert.deepEqual(kept.chaptersDone, everyLesson.filter((key) => key !== "lesson-I.B" && key !== "lesson-III.A"), "exactly the lessons on the topics the learner is told to study")
  assert.equal(kept.study?.lastLocation, undefined); assert.deepEqual(kept.study?.activities, work.study.activities); assert.deepEqual(kept.study?.notes, work.study.notes)
  assert.match(JSON.stringify((await status()).history), /Round 1 used; 2 lessons to read again/)
  await saveWork(work)
  const again = await finishAttempt(userId, test, a.id, {}, "submitted")
  assert.deepEqual([again.roundFailed, again.passed, again.percent], [true, false, first.percent]); assert.deepEqual(await done(), everyLesson, "not a second time")
}
assert.ok((await getExamOverview(userId, test)).cooldownUntil)
await db.update(courseExamStatus).set({ cooldownUntil: new Date(Date.now() - 1000) }).where(eq(courseExamStatus.userId, userId))
assert.equal((await getExamOverview(userId, test)).cooldownUntil, null, "a cooldown that is over is not shown")

// 9. Time runs out while the page is closed: the last attempt is marked, and lessons made unread, before anything is read.
await reset()
await db.insert(courseProgress).values({ userId, courseSlug: test.slug, data: work })
const alone = await startExam(userId, test, "1.3", 90)
await saveAnswers(userId, test.slug, alone.id, await missing(alone.id, ["II.A", "II.B"]))
await db.update(courseExamStatus).set({ attemptsUsed: 3 }).where(eq(courseExamStatus.userId, userId))
await db.update(courseExamAttempts).set({ expiresAt: new Date(Date.now() - 864e5) }).where(eq(courseExamAttempts.userId, userId))
await finalizeExpired(userId, test)
assert.deepEqual(await done(), everyLesson.filter((key) => !key.startsWith("lesson-II.")), "the saved answers decide")

// 10. A certificate does not expire. A row with an old expiry date is valid, and passing the final exam again changes nothing on it.
await reset()
const lasting = await certificate(1200, { expiresAt: new Date(Date.now() - 400 * 864e5) })
assert.deepEqual((await getExamStanding(userId, test)).certificate, { state: "valid", currentAsOf: null })
const retaken = await startExam(userId, test, "1.3", 90)
const passedAgain = await finishAttempt(userId, test, retaken.id, await correct(retaken.id), "submitted")
assert.deepEqual([passedAgain.passed, passedAgain.currentAsOf], [true, null])
assert.deepEqual([(await certificateNow()).renewalCount, (await certificateNow()).updatedAt.getTime()], [0, lasting.updatedAt.getTime()], "only the update exam marks it")

// 11. The update exam opens a year after the certificate was issued, and a year after the last mark.
const minutes = test.certificate!.renewal.minutes
await reset()
await certificate(300)
await db.insert(courseExamStatus).values({ userId, courseSlug: test.slug, passedAt: new Date(), renewalAttemptsLeft: 3 })
assert.equal((await getRenewalOverview(userId, test)).opens?.now, false)
await assert.rejects(startExam(userId, test, "1.3", minutes, "renewal"), (e: unknown) => code("NOT_RENEWABLE")(e) && /You can take the update exam from \w+ \d+, \d{4}\./.test((e as Error).message))
assert.equal((await status()).renewalAttemptsLeft, 3, "a refused start uses nothing")
await db.update(courseCertificates).set({ issuedAt: new Date(Date.now() - 370 * 864e5) }).where(eq(courseCertificates.courseSlug, test.slug))
assert.equal((await getRenewalOverview(userId, test)).opens?.now, true)

// 12. A failed attempt changes nothing on the certificate. A pass marks it once, with the date, and ends the other attempts.
const failed = await startExam(userId, test, "1.3", minutes, "renewal")
const notPassed = await finishAttempt(userId, test, failed.id, {}, "submitted")
assert.deepEqual([notPassed.passed, notPassed.currentAsOf, notPassed.renewalAttemptsLeft, await marks()], [false, null, 2, 0])
const ok = await startExam(userId, test, "1.3", minutes, "renewal")
const marked = await finishAttempt(userId, test, ok.id, await correct(ok.id), "submitted")
assert.ok(marked.currentAsOf && Math.abs(new Date(marked.currentAsOf).getTime() - Date.now()) < 5000)
assert.equal(currentAsOf(await certificateNow())?.toISOString(), marked.currentAsOf); assert.equal((await certificateNow()).expiresAt, null)
assert.equal(marked.renewalAttemptsLeft, 0, "the last attempt of the payment ends with the pass")
assert.deepEqual([(await finishAttempt(userId, test, ok.id, {}, "submitted")).currentAsOf, await marks(), (await certificateNow()).renewalCount], [marked.currentAsOf, 1, 1], "said again, not marked again")
assert.deepEqual((await getExamStanding(userId, test)).certificate?.currentAsOf?.toISOString(), marked.currentAsOf)
assert.equal((await getRenewalOverview(userId, test)).opens?.now, false, "the next one opens in a year")

// 12b. Two submissions of the same passing paper at the same moment: one mark.
await reset(); await certificate(400)
await db.insert(courseExamStatus).values({ userId, courseSlug: test.slug, passedAt: new Date(), renewalAttemptsLeft: 1 })
const twice = await startExam(userId, test, "1.3", minutes, "renewal"), key = await correct(twice.id)
const both = await Promise.all([finishAttempt(userId, test, twice.id, key, "submitted"), finishAttempt(userId, test, twice.id, key, "submitted")])
assert.equal(both[0].currentAsOf, both[1].currentAsOf); assert.ok(both[0].currentAsOf); assert.equal(await marks(), 1)

// 12c. The certificate is revoked while an attempt is open: the attempt closes, nothing is marked, and because the pass
//      gave nothing, the rest of the payment is still there if the certificate is reinstated.
await reset(); await certificate(400)
await db.transaction((tx) => grantRenewalAttempts(tx, userId, test.slug, 3, "order-cut"))
const cut = await startExam(userId, test, "1.3", minutes, "renewal")
await saveAnswers(userId, test.slug, cut.id, await correct(cut.id))
const held = await certificateNow(); await revokeCertificate(held.id, "test", "owner@example.com")
await db.update(courseExamAttempts).set({ expiresAt: new Date(Date.now() - 864e5) }).where(eq(courseExamAttempts.id, cut.id))
assert.equal((await getRenewalOverview(userId, test)).open, null, "the page opens and the attempt is closed")
const revoked = await finishAttempt(userId, test, cut.id, {}, "submitted")
assert.deepEqual([revoked.passed, revoked.currentAsOf, await marks()], [true, null, 0])
await assert.rejects(startExam(userId, test, "1.3", minutes, "renewal"), code("NOT_RENEWABLE"))
assert.equal((await status()).renewalAttemptsLeft, 2)
await reinstateCertificate(held.id, "owner@example.com", "test")
const retry = await startExam(userId, test, "1.3", minutes, "renewal")
assert.ok((await finishAttempt(userId, test, retry.id, await correct(retry.id), "submitted")).currentAsOf); assert.equal((await status()).renewalAttemptsLeft, 0)

// 13. An older tab submits after a newer one changed an answer: it sends only what it has not saved, so the change stands.
await reset()
const twoTabs = await startExam(userId, test, "1.3", 90)
const best = await correct(twoTabs.id)
await saveAnswers(userId, test.slug, twoTabs.id, { ...best, "0": (best["0"] + 1) % 4 })
await saveAnswers(userId, test.slug, twoTabs.id, { "0": best["0"] })
assert.equal((await finishAttempt(userId, test, twoTabs.id, {}, "submitted")).percent, 100)

// 14. Support. During a round an extra attempt adds to it. Once a cooldown is over the learner is owed a new round,
//     and the extra attempt comes on top of its three.
const grant = () => adminExamAction(userId, test, "grant-attempt", "owner@example.com", "test")
const usedUp = async (cooldownUntil: Date) => {
  await reset()
  await db.insert(courseExamStatus).values({ userId, courseSlug: test.slug, round: 2, attemptsUsed: 3, cooldownUntil })
}
await reset(); await grant(); assert.equal((await getExamOverview(userId, test)).attemptsLeft, 4)
await usedUp(new Date(Date.now() + 864e5))
await assert.rejects(startExam(userId, test, "1.3", 90), (e: unknown) => code("COOLDOWN")(e) && /again from \w+ \d+, \d{4}.*\d:\d\d [AP]M UTC\.$/.test((e as Error).message))
await grant()
const during = await getExamOverview(userId, test)
assert.deepEqual([during.round, during.attemptsLeft, during.cooldownUntil], [2, 1, null])
await usedUp(new Date(Date.now() - 864e5)); await grant()
const after = await getExamOverview(userId, test)
assert.deepEqual([after.round, after.attemptsLeft], [3, 4])
await startExam(userId, test, "1.3", 90)
assert.deepEqual([(await status()).round, (await status()).attemptsUsed, (await getExamOverview(userId, test)).attemptsLeft], [3, 1, 3], "starting does not open another round")
assert.ok((await adminExamLookup(userId, test.slug)).attempts[0].expiresAt instanceof Date)
assert.equal((await adminExamLookup(userId, test.slug)).holdsCertificate, false)

// 15. The admin list's filters follow the two states a certificate can be in.
const listed = async () => Object.fromEntries(await Promise.all((["active", "revoked"] as const).map(async (s) => [s, (await listCertificates({ slug: test.slug, status: s })).length])))
await certificate(900, { expiresAt: new Date(Date.now() - 864e5) }); assert.deepEqual(await listed(), { active: 1, revoked: 0 })
assert.equal((await adminExamLookup(userId, test.slug)).holdsCertificate, true)
const setCertificate = (values: Partial<typeof courseCertificates.$inferInsert>) => db.update(courseCertificates).set(values).where(eq(courseCertificates.courseSlug, test.slug))
await setCertificate({ revokedAt: new Date() }); assert.deepEqual(await listed(), { active: 0, revoked: 1 })
assert.equal((await adminExamLookup(userId, test.slug)).holdsCertificate, false, "a revoked certificate cannot be marked")

// 16. What the course home is told: an open attempt, a pass, a certificate and its state, and a wait.
const setStatus = (values: Partial<typeof courseExamStatus.$inferInsert>) => db.update(courseExamStatus).set(values).where(eq(courseExamStatus.userId, userId))
await reset()
assert.deepEqual(await getExamStanding(userId, test), { passed: false, cooldownUntil: null, roundFailed: false, open: null, certificate: null })
const shown = await startExam(userId, test, "1.3", 90)
assert.equal((await getExamStanding(userId, test)).open?.kind, "final")
await finishAttempt(userId, test, shown.id, await correct(shown.id), "submitted")
await certificate(1)
let standing = await getExamStanding(userId, test)
assert.deepEqual([standing.passed, standing.open, standing.certificate], [true, null, { state: "valid", currentAsOf: null }])
await setCertificate({ revokedAt: new Date() })
assert.equal((await getExamStanding(userId, test)).certificate?.state, "revoked")
await setStatus({ passedAt: null, attemptsUsed: 3, cooldownUntil: new Date(Date.now() + 864e5) })
standing = await getExamStanding(userId, test)
assert.ok(!standing.passed && standing.cooldownUntil); assert.equal(standing.roundFailed, true)
await setStatus({ cooldownUntil: new Date(Date.now() - 1000) })
standing = await getExamStanding(userId, test)
assert.equal(standing.cooldownUntil, null, "a wait that is over is not shown"); assert.equal(standing.roundFailed, true, "why some lessons are unread still is")
await setStatus({ extraAttempts: 1, cooldownUntil: null }); assert.equal((await getExamStanding(userId, test)).roundFailed, false, "support gave an attempt")
await setStatus({ extraAttempts: 0 })

// 16b. The last attempt ran out ten days ago with the page closed: the wait runs from its end, not from today's visit.
await reset()
const left = await startExam(userId, test, "1.3", 90); await setStatus({ attemptsUsed: 3 })
const ended = Date.now() - 10 * 864e5
await db.update(courseExamAttempts).set({ expiresAt: new Date(ended) }).where(eq(courseExamAttempts.id, left.id))
standing = await getExamStanding(userId, test)
assert.equal(standing.roundFailed, true); assert.ok(Math.abs(standing.cooldownUntil!.getTime() - ended - test.finalExam!.cooldownDays * 864e5) < 1000)

// 17. An update exam ran out with a passing paper in it: it marks the certificate with the day it ended, not the day of
//     the visit, and starting again does not spend another paid attempt.
await reset()
await certificate(400)
await db.insert(courseExamStatus).values({ userId, courseSlug: test.slug, passedAt: new Date() })
await db.transaction((tx) => grantRenewalAttempts(tx, userId, test.slug, 1, "order-x")); await db.transaction((tx) => grantRenewalAttempts(tx, userId, test.slug, 2, "order-y"))
const ranOut = await startExam(userId, test, "1.3", minutes, "renewal")
await saveAnswers(userId, test.slug, ranOut.id, await correct(ranOut.id))
const overAt = new Date(Date.now() - 3 * 864e5)
await db.update(courseExamAttempts).set({ expiresAt: overAt }).where(eq(courseExamAttempts.id, ranOut.id))
await assert.rejects(startExam(userId, test, "1.3", minutes, "renewal"), code("NOT_RENEWABLE"))
assert.equal((await status()).renewalAttemptsLeft, 2, "another payment keeps its attempts"); assert.deepEqual([await marks(), currentAsOf(await certificateNow())?.toISOString()], [1, overAt.toISOString()])

// 18. Support presses the button again because the first answer was lost: one attempt is granted, and said once.
await reset()
const press = (id: string) => adminExamAction(userId, test, "grant-attempt", "owner@example.com", "test", 3, id)
assert.deepEqual([(await press("press-0001")).applied, (await press("press-0001")).applied], [true, false])
assert.equal((await getExamOverview(userId, test)).attemptsLeft, 4)
assert.deepEqual((await Promise.all([press("press-0002"), press("press-0002")])).map((r) => r.applied).sort(), [false, true], "at the same moment too")
assert.equal((await getExamOverview(userId, test)).attemptsLeft, 5)

// 19. A round failed on an edition whose lessons cannot be read any more: the attempt is still marked, with nothing unread.
await reset()
await db.insert(courseProgress).values({ userId, courseSlug: test.slug, data: work })
const bare = { ...test, slug: "exam-db-bare" }
await db.delete(courseContent).where(eq(courseContent.courseSlug, bare.slug))
await db.insert(courseContent).values(["I.A", "I.B"].flatMap((sec) => Array.from({ length: 30 }, (_, i) => ({ courseSlug: bare.slug, kind: "exam", key: `${sec}-${i}`, position: i, edition: "1", data: { id: `${sec}-${i}`, sec, stem: `${sec} ${i}?`, options: ["right", "a", "b", "c"], answer: 0, topic: sec } }))))
const noLessons = await startExam(userId, bare, "1", 90)
await db.update(courseExamStatus).set({ attemptsUsed: 3 }).where(and(eq(courseExamStatus.userId, userId), eq(courseExamStatus.courseSlug, bare.slug)))
assert.equal((await finishAttempt(userId, bare, noLessons.id, {}, "submitted")).roundFailed, true)
assert.deepEqual(await done(), everyLesson, "and another course is never touched")
await db.delete(courseContent).where(eq(courseContent.courseSlug, bare.slug))

// 20. The database fails while lessons are being made unread after the last attempt: nothing is marked, so the learner can submit again.
await reset()
await db.insert(courseProgress).values({ userId, courseSlug: test.slug, data: work })
const lastOne = await startExam(userId, test, "1.3", 90)
await setStatus({ attemptsUsed: 3 })
await db.execute(sql`create or replace function exam_test_fail() returns trigger language plpgsql as $$ begin raise exception 'test failure'; end $$`)
await db.execute(sql`create trigger exam_test_fail before update on course_progress for each row execute function exam_test_fail()`)
try { await assert.rejects(finishAttempt(userId, test, lastOne.id, {}, "submitted")) } finally { await db.execute(sql`drop trigger exam_test_fail on course_progress`); await db.execute(sql`drop function exam_test_fail()`) }
assert.equal((await stored(lastOne.id)).submittedAt, null); assert.equal((await status()).cooldownUntil, null)
assert.equal((await finishAttempt(userId, test, lastOne.id, {}, "submitted")).roundFailed, true); assert.deepEqual(await done(), ["start-here"], "nothing answered: every topic was missed")

// 21. A certificate issued by hand to an address without an account is issued once; after it is revoked, again.
await reset()
const byHand = () => issueCertificate({ userId: null, slug: test.slug, name: "Exam test", email: "No_Account@example.com", edition: "1.3", source: "admin", by: "owner@example.com" })
const [printed, repeated] = [await byHand(), await byHand()]
assert.deepEqual([printed.created, repeated.created, repeated.certificate.code], [true, false, printed.certificate.code])
await setCertificate({ revokedAt: new Date() })
assert.equal((await byHand()).created, true)

// 22. A refund takes back only what is unused from that payment. The first payment was used up, the second is kept.
await reset(); await seed("1.3")
await certificate(400)
const buy = (order: string) => db.transaction((tx) => grantRenewalAttempts(tx, userId, test.slug, 3, order))
const refund = (order: string) => revokeRenewalAttempts(userId, test.slug, 3, order, "refund")
const use = async () => { const a = await startExam(userId, test, "1.3", minutes, "renewal"); await finishAttempt(userId, test, a.id, {}, "submitted"); return a.id }
await buy("order-a"); await use(); await use(); await use()
await buy("order-b")
await refund("order-a"); assert.equal((await status()).renewalAttemptsLeft, 3, "nothing of the second payment is taken")
await use(); await refund("order-b"); assert.equal((await status()).renewalAttemptsLeft, 0, "its two unused attempts go")
assert.match(JSON.stringify((await status()).history), /order-b: refund; 2 unused attempts taken back/)
await refund("order-b"); assert.equal((await status()).renewalAttemptsLeft, 0)
// Attempts from support, and one that was closed and given back, are not lost to a refund.
await reset(); await certificate(400)
await buy("order-c")
await adminExamAction(userId, test, "grant-renewal", "owner@example.com", "test", 2)
const givenBack = await startExam(userId, test, "1.3", minutes, "renewal"); await makeOld(givenBack.id)
await assert.rejects(getAttemptView(userId, test, givenBack.id), voided); assert.equal((await status()).renewalAttemptsLeft, 5)
await use(); await refund("order-c"); assert.equal((await status()).renewalAttemptsLeft, 2, "the two from support stay")
// Passed at the first try, then a year later paid again: the ended attempts of the first payment never count again.
await reset(); await certificate(800)
await buy("order-d")
const atOnce = await startExam(userId, test, "1.3", minutes, "renewal"); await finishAttempt(userId, test, atOnce.id, await correct(atOnce.id), "submitted")
assert.equal((await status()).renewalAttemptsLeft, 0); assert.match(JSON.stringify((await status()).history), /2 unused attempts from the same purchase or grant ended/)
await db.execute(sql`update course_certificates set history = replace(history::text, to_char(now() at time zone 'utc', 'YYYY'), '2020')::jsonb where course_slug = ${test.slug}`)
await buy("order-e"); await refund("order-d"); assert.equal((await status()).renewalAttemptsLeft, 3, "a refund of the first takes nothing from the second")
await use(); await refund("order-e"); assert.equal((await status()).renewalAttemptsLeft, 0)

// 23. In the two minutes in which last answers may still arrive, the attempt is over but not marked, and every page says so.
await reset()
const over = await startExam(userId, test, "1.3", 90)
await db.update(courseExamAttempts).set({ expiresAt: new Date(Date.now() - 5000) }).where(eq(courseExamAttempts.id, over.id))
assert.equal((await getExamStanding(userId, test)).open?.timeUp, true)
assert.equal((await getExamOverview(userId, test)).open?.timeUp, true)
assert.equal((await finishAttempt(userId, test, over.id, {}, "time_expired")).endReason, "time_expired")

// 24. Someone with a certificate from support is told that the final exam does nothing for it.
await reset()
assert.equal((await getExamOverview(userId, test)).holds, false)
await certificate(30); assert.equal((await getExamOverview(userId, test)).holds, true)
await setCertificate({ revokedAt: new Date() }); assert.equal((await getExamOverview(userId, test)).holds, false)

await db.delete(users).where(eq(users.id, userId))
await db.delete(courseCertificates).where(eq(courseCertificates.courseSlug, test.slug))
await db.delete(courseContent).where(eq(courseContent.courseSlug, test.slug))
console.log("Exam attempt database checks passed.")
await closeDatabase()
