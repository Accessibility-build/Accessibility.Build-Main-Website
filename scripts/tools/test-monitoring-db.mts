/**
 * Runs page monitoring's job against a real PostgreSQL: claiming, credits, a real browser audit of
 * https://accessibility.build/bot, saving, the second look and the alert. Email is a stand-in, so
 * nothing is sent.
 *
 * Only ever against a throwaway local database. It refuses any host but 127.0.0.1:
 *
 *   initdb -D /tmp/mon -U postgres && pg_ctl -D /tmp/mon -o "-p 55432" start
 *   createdb -h 127.0.0.1 -p 55432 -U postgres monitoring
 *   npx drizzle-kit export --dialect postgresql --schema lib/db/schema.ts | psql -h 127.0.0.1 -p 55432 -U postgres monitoring
 *   DATABASE_URL=postgres://postgres@127.0.0.1:55432/monitoring \
 *     npx tsx --tsconfig tsconfig.json scripts/tools/test-monitoring-db.mts
 */
import assert from "node:assert/strict"
import Module from "node:module"

// "server-only" throws outside Next. It is only a marker, so an empty module stands in for it.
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

process.env.NEXT_PUBLIC_PAGE_MONITORING = "on" // what next.config.mjs sets where CRON_SECRET exists
const { eq } = await import("drizzle-orm")
const { closeDatabase, db, users, urlAccessibilityAudits, auditViolations, creditTransactions, toolUsage, pageMonitors, pageMonitorEvents } = await import("../../lib/db")
const store = await import("../../lib/monitoring/store")
const { runMonitoringJob } = await import("../../lib/monitoring/job")
const dashboard = await import("../../lib/monitoring/dashboard")
const { lightCheck } = await import("../../lib/monitoring/light-check")
const { auditsOfPage, loadAudit } = await import("../../lib/url-audit/store")
const { pageKey } = await import("../../lib/url-audit/compare")

const USER = "user_monitor_test"
const PAGE = "https://accessibility.build/bot"
const soon = () => Date.now() + 280_000
const sent: string[] = []
const fake = {
  sendAlert: async (_m: unknown, alert: { items: { ruleId: string }[] }) => (sent.push(`alert:${alert.items.map((item) => item.ruleId).join(",")}`), true),
  sendPaused: async (_m: unknown, reason: string, _failure: unknown, others: number) => void sent.push(`paused:${reason}${others ? `:${others} more` : ""}`),
  sendLow: async (_m: unknown, low: { credits: number; week: number; pages: number }) => (sent.push(`low:${low.credits} of ${low.week} for ${low.pages}`), true),
}
const row = async (id: string) => (await store.monitorOf(USER, id))!
const balance = async () => (await db.select({ credits: users.credits }).from(users).where(eq(users.id, USER)))[0].credits
const step = (text: string) => console.log(`ok   ${text}`)

try {
  await db.delete(users).where(eq(users.id, USER))
  await db.insert(users).values({ id: USER, email: "monitor-test@example.org", credits: 20 })
  const monitor = (await store.addMonitor({ userId: USER, url: PAGE, pageKey: pageKey(PAGE), cadence: "weekly" }))!
  assert.equal(await store.addMonitor({ userId: USER, url: `${PAGE}#x`, pageKey: pageKey(`${PAGE}#x`), cadence: "weekly" }), null)
  step("the same page cannot be added twice")

  const claims = await Promise.all([1, 2, 3, 4, 5].map(() => store.claimDue(new Date())))
  assert.deepEqual(claims.filter(Boolean).map((claim) => claim!.id), [monitor.id])
  assert.equal(await store.claimDue(new Date()), null, "held")
  assert.equal((await store.claimDue(new Date(Date.now() + 11 * 60_000)))?.id, monitor.id, "free again after the hold runs out")
  await store.finishTurn(monitor.id, {})
  step("five jobs at once: exactly one gets the page, and a dead job's hold expires")

  assert.deepEqual((await runMonitoringJob(soon(), fake)).outcomes, { audited: 1 })
  let now = await row(monitor.id)
  const first = (await loadAudit(USER, now.lastAuditId!))!
  assert.equal(first.status, "completed")
  assert.ok(first.extras, "full report saved")
  assert.equal(await balance(), 15)
  assert.deepEqual(sent, [], "15 credits is more than a week of this page")
  assert.equal(now.lockedUntil, null)
  assert.ok(now.nextCheckAt.getTime() > Date.now() + 23 * 3_600_000)
  assert.equal(await loadAudit("someone_else", now.lastAuditId!), null)
  assert.equal((await db.select().from(toolUsage).where(eq(toolUsage.userId, USER))).length, 1)
  step(`first audit of ${PAGE}: saved with ${first.findings?.length} findings, 5 credits taken, nobody else can load it`)

  assert.deepEqual((await runMonitoringJob(soon(), fake)), { handled: 0, outcomes: {} })
  await db.update(pageMonitors).set({ nextCheckAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), fake)).outcomes, { quiet: 1 })
  assert.equal(await balance(), 14)
  const uses = await db.select({ tool: toolUsage.tool, credits: toolUsage.creditsUsed }).from(toolUsage).where(eq(toolUsage.userId, USER))
  assert.deepEqual(uses.map((use) => `${use.tool}:${use.credits}`).sort(), ["page_monitor_check:1", "url_accessibility_auditor:5"])
  step("next day, unchanged: a light check, 1 credit, listed apart from audits")

  await db.update(users).set({ credits: 9 }).where(eq(users.id, USER))
  await db.update(pageMonitors).set({ nextCheckAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  await runMonitoringJob(soon(), { ...fake, sendLow: async () => false })
  assert.equal((await store.eventsOf([monitor.id], 50)).some((event) => event.kind === "credits_low"), false, "an email that did not go out is not counted as sent")
  await db.update(pageMonitors).set({ nextCheckAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  await runMonitoringJob(soon(), fake)
  assert.deepEqual([await balance(), sent.splice(0)], [7, ["low:7 of 11 for 1"]])
  step("less than a week of credits left: warned while it is still running")

  // Pretend the page had been different, and that a serious problem is new since then.
  const old = new Date(Date.now() - 8 * 86_400_000)
  const real = await lightCheck(PAGE, null)
  assert.ok(real.ok)
  const audit = { title: "Example", findings: [{ id: "x", ruleId: "made-up", source: "axe-core", outcome: "violation", title: "Made-up problem", description: "d", impact: "critical", category: "forms", wcag: ["4.1.2"], wcagLevel: "A", helpUrl: "", fix: "", nodes: [{ selector: "#x", html: "<i>" }], nodeCount: 1 }], extras: first.extras! }
  const change = { fingerprint: { ...real.fingerprint, text: "before" }, lastAuditAt: old, nextCheckAt: new Date() }
  await db.update(pageMonitors).set(change).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, audit: async () => audit as never })).outcomes, { waiting: 1 })
  now = await row(monitor.id)
  assert.equal(await balance(), 2)
  assert.deepEqual(now.changed, [])
  assert.deepEqual(sent, [], "and the warning is not repeated")
  const second = now.lastAuditId!
  assert.notEqual(second, first.auditId)
  step("page changed: audited and charged, and the new problem waits for a second look")

  // What the dashboard shows meanwhile, and what the auditor does not.
  const user = { id: USER, email: "monitor-test@example.org", credits: 2 }
  const home = await dashboard.loadHome(user)
  assert.deepEqual([home.pages.length, home.pages[0].waiting, home.pages[0].critical], [1, 1, 1])
  const detail = (await dashboard.loadPage(user, monitor.id))!
  assert.deepEqual(detail.audits.map((row) => [row.why, row.auditId]), [["changed", second], ["first", first.auditId]])
  assert.deepEqual(detail.problems.map((row) => [row.ruleId, row.isNew]), [["made-up", true]])
  const report = (await dashboard.loadReport(user, monitor.id, second))!
  assert.equal(report.changes?.previous.auditId, first.auditId)
  assert.equal((await dashboard.loadReport(user, monitor.id, first.auditId!))!.changes, null)
  assert.equal(await dashboard.loadPage({ ...user, id: "someone_else" }, monitor.id), null)
  assert.equal(await dashboard.loadReport({ ...user, id: "someone_else" }, monitor.id, second), null)
  assert.equal(await dashboard.loadPage(user, "not-an-id"), null)
  assert.deepEqual(await auditsOfPage(USER, PAGE), [], "monitoring's audits are not in the auditor's History")
  step("the dashboard has the page, both audits and the comparison; other accounts and the auditor's History have none of it")

  await db.update(pageMonitors).set({ nextCheckAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, audit: async () => audit as never })).outcomes, { alerted: 1 })
  assert.deepEqual(sent, ["alert:made-up"])
  assert.equal(await balance(), 2, "the second look is part of the audit")
  assert.equal((await store.auditsOf([monitor.id], 9)).length, 2, "and is not saved as another audit")
  now = await row(monitor.id)
  assert.equal(now.pending, null)
  assert.ok((now.knownRules as string[]).includes("made-up"))
  step("still there 30 minutes later: one email, nothing more charged")

  // A second page, and one its owner had already paused.
  const later = new Date(Date.now() + 86_400_000)
  const [other, off] = await Promise.all(["guides", "wcag"].map(async (path) => (await store.addMonitor({ userId: USER, url: `https://accessibility.build/${path}`, pageKey: pageKey(`https://accessibility.build/${path}`), cadence: "daily" }))!))
  await db.update(pageMonitors).set({ nextCheckAt: later }).where(eq(pageMonitors.id, other.id))
  await store.changeMonitor(USER, off.id, { status: "paused", pauseReason: "user" })

  await db.update(pageMonitors).set(change).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), fake)).outcomes, { paused: 1 })
  now = await row(monitor.id)
  assert.deepEqual([now.status, now.pauseReason, await balance()], ["paused", "no_credits", 2])
  assert.deepEqual(sent, ["alert:made-up", "paused:no_credits:1 more"])
  assert.deepEqual([(await row(other.id)).pauseReason, (await row(off.id)).pauseReason], ["no_credits", "user"])
  assert.equal(await store.claimDue(new Date(Date.now() + 30 * 86_400_000)), null)
  step("2 credits left: paused before auditing, told once for every page, and never picked up again")

  assert.deepEqual(await store.resumeAfterCredits("someone_else", new Date()), [])
  assert.deepEqual((await store.resumeAfterCredits(USER, later)).sort(), [monitor.id, other.id].sort())
  assert.deepEqual([(await row(monitor.id)).status, (await row(other.id)).status, (await row(off.id)).status], ["active", "active", "paused"])
  await db.update(users).set({ credits: 0 }).where(eq(users.id, USER))
  await db.update(pageMonitors).set({ nextCheckAt: new Date(), lastAuditAt: new Date(), fingerprint: real.fingerprint, changed: [] }).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, lightCheck: async () => real })).outcomes, { paused: 1 })
  assert.deepEqual([(await row(monitor.id)).pauseReason, await balance()], ["no_credits", 0])
  for (const page of [other, off]) assert.equal(await store.removeMonitor(USER, page.id), true)
  step("resuming turns back on what credits stopped, not what its owner paused; no credit means no daily check either")

  await db.update(users).set({ credits: 5 }).where(eq(users.id, USER))
  await db.update(pageMonitors).set({ ...change, status: "active", pauseReason: null }).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, audit: async () => { throw new Error("The site did not respond.") } })).outcomes, { problem: 1 })
  assert.equal(await balance(), 5)
  const ledger = await db.select().from(creditTransactions).where(eq(creditTransactions.userId, USER))
  assert.equal(ledger.filter((entry) => entry.status === "pending").length, 0, "no credits left on hold")
  step("audit failed: credits returned, nothing left on hold")

  await db.update(pageMonitors).set({ nextCheckAt: new Date(Date.now() + 86_400_000), failures: 0, lastAuditAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  assert.equal(await store.requestAudit("someone_else", monitor.id, new Date()), false)
  await db.update(pageMonitors).set({ lockedUntil: new Date(Date.now() + 60_000) }).where(eq(pageMonitors.id, monitor.id))
  assert.equal(await store.requestAudit(USER, monitor.id, new Date()), false, "not while a job is working on it")
  await db.update(pageMonitors).set({ lockedUntil: null }).where(eq(pageMonitors.id, monitor.id))
  assert.equal(await store.requestAudit(USER, monitor.id, new Date()), true)
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, lightCheck: async () => real, audit: async () => audit as never })).outcomes, { audited: 1 })
  now = await row(monitor.id)
  assert.deepEqual([now.auditRequestedAt, await balance()], [null, 0])
  assert.equal((await dashboard.loadPage(user, monitor.id))!.audits[0].why, "asked")
  step("Audit now: runs in the next job on an unchanged page, once, and is charged")

  await db.update(pageMonitors).set({ nextCheckAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  assert.deepEqual((await runMonitoringJob(soon(), { ...fake, lightCheck: async () => ({ ok: false, problem: "robots.txt says no.", block: "robots" }) })).outcomes, { paused: 1 })
  const kept = (await dashboard.loadPage(user, monitor.id))!.page
  assert.deepEqual([kept.status, kept.pauseReason, kept.blockedBy, kept.problem], ["paused", "blocked", "robots", "robots.txt says no."])
  assert.equal(sent.at(-1), "paused:blocked")
  await store.changeMonitor(USER, monitor.id, { status: "active", pauseReason: null, blockedBy: null, lastProblem: null })
  step("robots.txt says no: paused at once, with the reason saved for the dashboard")

  // The person pauses the page while a job is working on it.
  await db.update(pageMonitors).set({ nextCheckAt: new Date(), failures: 0, lastAuditAt: new Date() }).where(eq(pageMonitors.id, monitor.id))
  await runMonitoringJob(soon(), { ...fake, lightCheck: async () => (await store.changeMonitor(USER, monitor.id, { status: "paused", pauseReason: "user" }), real) })
  assert.equal((await row(monitor.id)).status, "paused")
  step("a pause pressed while the job is running is kept")

  assert.equal(await store.removeMonitor("someone_else", monitor.id), false)
  assert.equal(await store.changeMonitor("someone_else", monitor.id, { cadence: "daily" }), false)
  assert.ok((await store.eventsOf([monitor.id], 50)).length >= 5)
  const latest = now.lastAuditId!
  await db.delete(urlAccessibilityAudits).where(eq(urlAccessibilityAudits.id, latest))
  assert.equal((await row(monitor.id)).lastAuditId, null, "deleting an audit does not break monitoring")
  assert.equal(await store.removeMonitor(USER, monitor.id), true)
  assert.equal((await db.select().from(pageMonitorEvents)).length, 0)
  assert.equal((await auditsOfPage(USER, PAGE)).length, 2, "its audits are back in the auditor's History")
  assert.equal((await db.select().from(auditViolations).where(eq(auditViolations.auditId, latest))).length, 0)
  step("only its owner can change or remove it; removing it clears its log and keeps saved audits")

  const { GET } = await import("../../app/api/cron/monitors/route")
  const { NextRequest } = await import("next/server")
  const ask = (authorization?: string) => GET(new NextRequest("http://127.0.0.1/api/cron/monitors", authorization ? { headers: { authorization } } : undefined))
  const call = async (authorization?: string) => (await ask(authorization)).status
  delete process.env.CRON_SECRET
  for (const attempt of [undefined, "Bearer ", "Bearer undefined"]) assert.deepEqual(await (await ask(attempt)).json(), { monitoring: "off" })
  process.env.CRON_SECRET = "a-long-test-secret"
  assert.deepEqual([await call(), await call("Bearer a-long-test-secre"), await call("Bearer a-long-test-secret")], [401, 401, 200])
  step("the scheduled route refuses everyone without the secret, and does nothing when none is set")
  console.log("\nMonitoring works against a real database.")
} catch (error) {
  console.error("FAIL", error)
  process.exitCode = 1
} finally {
  await db.delete(users).where(eq(users.id, USER)).catch(() => {})
  await closeDatabase()
}
process.exit()
