/**
 * Checks page monitoring's decisions: what counts as a change, what counts as being
 * kept out by a site, when an audit is due, what is worth an email, and every path one page's turn
 * can take.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/tools/test-monitoring.mts
 *
 * No database, network, browser or email: the light check gets made-up answers from the site. The SQL is covered by test-monitoring-db.mts.
 */
import assert from "node:assert/strict"
import Module from "node:module"
import net from "node:net"
import type { RunSnapshot } from "../../lib/url-audit/compare"
import type { AuditExtras, AuditFinding, Impact } from "../../lib/url-audit/types"
import type { Monitor, MonitorDeps, PageRun } from "../../lib/monitoring/process"

Object.assign(net.Socket.prototype, {
  connect(): never {
    throw new Error("The test tried to open a network connection")
  },
})

// "server-only" throws outside Next. It is only a marker, so an empty module stands in for it.
const loader = Module as unknown as { _load: (request: string, ...rest: unknown[]) => unknown }
const load = loader._load
loader._load = function (request, ...rest) {
  return request === "server-only" ? {} : load.call(this, request, ...rest)
}

const fp = await import("../../lib/monitoring/fingerprint")
const { lightCheck } = await import("../../lib/monitoring/light-check")
const allow = await import("../../lib/bot/allow")
const robotsTxt = await import("../../lib/bot/robots-txt")
const rules = await import("../../lib/monitoring/rules")
const { CheckError, takeTurn } = await import("../../lib/monitoring/process")
const mail = await import("../../lib/email/templates")
const view = await import("../../lib/monitoring/view")

let passed = 0
let failed = 0
async function test(name: string, fn: () => unknown | Promise<unknown>) {
  try {
    await fn()
    passed += 1
    console.log(`ok   ${name}`)
  } catch (error) {
    failed += 1
    console.error(`FAIL ${name}\n     ${error instanceof Error ? error.message : error}`)
  }
}

const HOUR = 3_600_000
const DAY = 24 * HOUR
const NOW = new Date("2026-12-23T10:00:00Z")
const ago = (ms: number) => new Date(NOW.getTime() - ms)

// --- the light check -------------------------------------------------------------------------

const page = (body: string, head = "") => `<!doctype html><html lang="en"><head><title>Shop</title>${head}</head><body><main><h1>Shoes</h1><a href="/cart">Cart</a><button>Buy</button>${body}</main></body></html>`
const print = (html: string) => fp.fingerprintHtml(html, "https://example.org/shop")
const parts = (a: string, b: string) => fp.changedParts(print(a), print(b))

await test("light check: the same page is the same", () => assert.deepEqual(parts(page("<p>Hi</p>"), page("<p>Hi</p>")), []))

await test("light check: prices, dates, sessions, comments and tokens are not changes", () => {
  const a = page('<p>$19.99, 3 left</p><!-- built 10:01 --><a href="/sale?sid=abc">Sale</a><input type="hidden" name="csrf" value="x1"><script nonce="a">var t=1</script>')
  const b = page('<p>$24.50, 12  left</p><!-- built 11:47 --><a href="/sale?sid=zzz#top">Sale</a><input type="hidden" name="token" value="y2"><script nonce="b">var t=2</script>')
  assert.deepEqual(parts(a, b), [])
})

await test("light check: words, structure and the site's own files are told apart", () => {
  assert.deepEqual(parts(page("<p>Open today</p>"), page("<p>Closed today</p>")), ["text"])
  assert.deepEqual(parts(page('<img src="a.png" alt="Red shoe">'), page('<img src="a.png">')), ["structure"])
  assert.deepEqual(parts(page('<input name="email" type="email">'), page('<input name="email" type="email" required>')), ["structure"])
  assert.deepEqual(parts(page("", '<link rel="stylesheet" href="/app.abc.css">'), page("", '<link rel="stylesheet" href="/app.def.css">')), ["assets"])
})

await test("light check: other sites' scripts and cache busters are ignored", () => {
  assert.deepEqual(parts(page("", '<script src="https://ads.example.net/v1.js"></script>'), page("", '<script src="https://ads.example.net/v2.js"></script>')), [])
  assert.deepEqual(parts(page("", '<script src="/app.js?v=1"></script>'), page("", '<script src="/app.js?v=2"></script>')), [])
})

await test("light check: a nearly empty page is suspicious, a trimmed one is not", () => {
  const big = print(page("<a href='/x'>x</a>".repeat(40)))
  assert.equal(fp.looksEmpty(big, print("<html><body><p>Access denied</p></body></html>")), true)
  assert.equal(fp.looksEmpty(big, print(page("<a href='/x'>x</a>".repeat(25)))), false)
  assert.equal(fp.looksEmpty(null, print("<html><body></body></html>")), true)
  assert.equal(fp.looksEmpty(null, print(page(""))), false)
})

await test("light check: a page drawn by scripts can be watched through its files", () => {
  const shell = (build: string) => `<!doctype html><html><head><title>App</title><script type="module" src="/assets/index-${build}.js"></script></head><body><div id="root"></div></body></html>`
  assert.equal(fp.looksEmpty(null, print(shell("a1"))), false)
  assert.deepEqual(parts(shell("a1"), shell("a1")), [])
  assert.deepEqual(parts(shell("a1"), shell("b2")), ["assets"])
})

await test("light check: www and the bare name are one site, other subdomains are not", () => {
  assert.equal(fp.siteOf("https://WWW.example.org/a"), "example.org")
  assert.equal(fp.siteOf("https://shop.example.org/a"), "shop.example.org")
})

// --- being kept out ----------------------------------------------------------------------------

// A public address written as numbers needs no DNS lookup, so only fetch has to be replaced.
const SITE = "https://93.184.216.34"
type Answer = { status?: number; body?: string; headers?: Record<string, string> }
/** Runs one light check against a site that answers like this, and says what was asked of it. */
async function visit(answers: Record<string, Answer | Error>, path = "/shop") {
  const asked: string[] = []
  const real = globalThis.fetch
  globalThis.fetch = (async (input: URL | string, init?: RequestInit) => {
    const url = new URL(String(input))
    asked.push(url.pathname)
    assert.match(new Headers(init?.headers).get("user-agent") ?? "", /AccessibilityBuildBot/)
    const answer = answers[url.pathname] ?? { status: 404 }
    if (answer instanceof Error) throw answer
    const response = new Response(answer.body ?? "", { status: answer.status ?? 200, headers: { "content-type": url.pathname === "/robots.txt" ? "text/plain" : "text/html", ...answer.headers } })
    Object.defineProperty(response, "url", { value: url.href })
    return response
  }) as typeof fetch
  try {
    return { result: await lightCheck(`${SITE}${path}`, null), asked }
  } finally {
    globalThis.fetch = real
  }
}
const robots = (body: string) => ({ "/robots.txt": { body }, "/shop": { body: page("") } })

await test("kept out: a rule for every bot stops us, and the page itself is never asked for", async () => {
  const { result, asked } = await visit(robots("User-agent: *\nDisallow: /"))
  assert.equal(result.ok, false)
  assert.equal(!result.ok && result.block, "robots")
  assert.deepEqual(asked, ["/robots.txt"])
})

await test("kept out: the lines we tell people to add let us back in, straight away", async () => {
  const { result, asked } = await visit(robots(`User-agent: *\nDisallow: /\n\n${allow.ROBOTS_LINES}\n`))
  assert.equal(result.ok, true, "the file is read again, not remembered")
  assert.deepEqual(asked, ["/robots.txt", "/shop"])
  // And they change nothing for anyone else.
  const others = robotsTxt.policyFor(robotsTxt.parseRobotsTxt(`User-agent: *\nDisallow: /\n\n${allow.ROBOTS_LINES}\n`), "OtherBot", { wildcard: true })
  assert.equal(robotsTxt.isAllowedByPolicy(others, new URL(`${SITE}/shop`)), false)
})

await test("kept out: a rule for other pages, or for another bot, does not stop us", async () => {
  assert.equal((await visit(robots("User-agent: *\nDisallow: /cart"))).result.ok, true)
  assert.equal((await visit(robots("User-agent: OtherBot\nDisallow: /"))).result.ok, true)
  assert.equal((await visit({ "/shop": { body: page("") } })).result.ok, true, "no robots.txt at all")
})

await test("kept out: a redirect to a page we may not open counts too", async () => {
  const { result, asked } = await visit({ "/robots.txt": { body: "User-agent: *\nDisallow: /private" }, "/shop": { status: 302, headers: { location: "/private/shop" } }, "/private/shop": { body: page("") } })
  assert.equal(!result.ok && result.block, "robots")
  assert.deepEqual(asked, ["/robots.txt", "/shop"], "we do not follow it to find out")
})

await test("kept out: refusals and challenge pages are the firewall; errors, sign-in and silence are not", async () => {
  const kinds: [Answer | Error, string | undefined, RegExp][] = [
    [{ status: 403 }, "firewall", /HTTP 403/],
    [{ status: 406 }, "firewall", /HTTP 406/],
    [{ status: 429 }, "firewall", /HTTP 429/],
    [{ status: 503, headers: { "cf-mitigated": "challenge" } }, "firewall", /security challenge/],
    [{ body: "<html><head><title>Just a moment...</title></head><body></body></html>" }, "firewall", /security check/],
    [{ status: 401 }, undefined, /sign in/],
    [{ status: 500 }, undefined, /HTTP 500/],
    [{ body: "<html></html>" }, undefined, /nearly empty/],
    [new Error("timed out"), undefined, /did not answer/],
  ]
  for (const [answer, block, said] of kinds) {
    const { result } = await visit({ "/shop": answer })
    assert.equal(result.ok, false)
    if (result.ok) continue
    assert.equal(result.block, block, result.problem)
    assert.match(result.problem, said)
  }
})

await test("steps: they name our bot, the site's own robots.txt, and never an IP address", () => {
  const [file] = allow.allowGuides("robots", "https://shop.example.org/a/b?c=1")
  assert.match(file.steps[0].text, /https:\/\/shop\.example\.org\/robots\.txt$/)
  assert.equal(file.steps.find((step) => step.copy)?.copy?.value, "User-agent: AccessibilityBuildBot\nAllow: /")
  const firewall = allow.allowGuides("firewall")
  assert.equal(firewall.length, 2)
  for (const guide of firewall) assert.equal(guide.steps.filter((step) => step.copy?.value === "AccessibilityBuildBot").length, 1)
  assert.doesNotMatch(JSON.stringify([file, firewall, allow.SIGNATURE_NOTE]), /[–—]|\d+\.\d+\.\d+\.\d+/)
})

// --- when to audit ---------------------------------------------------------------------------

const due = (cadence: "weekly" | "daily", age: number | null, changed: ("text" | "structure" | "assets")[] = [], requested = false) =>
  rules.auditDue({ cadence, lastAuditAt: age === null ? null : ago(age), changed, requested, now: NOW })

await test("timing: first, changed and monthly audits, and no other", () => {
  assert.equal(due("weekly", null), "first")
  assert.equal(due("weekly", 3 * DAY, ["text"]), null, "changed, but one ran this week")
  assert.equal(due("weekly", 7 * DAY, ["text"]), "changed")
  assert.equal(due("weekly", 20 * DAY), null, "nothing changed")
  assert.equal(due("weekly", 30 * DAY), "monthly")
  assert.equal(due("daily", DAY, ["text"]), "changed")
  assert.equal(due("daily", 5 * HOUR, ["text"]), null)
  assert.equal(due("weekly", 7 * DAY - HOUR, ["text"]), "changed", "a job a little early does not slip a day")
})

await test("timing: an audit its owner asked for ignores the limit", () => {
  assert.equal(due("weekly", HOUR, [], true), "asked")
  assert.equal(due("weekly", null, [], true), "first")
})

await test("timing: the next audit is promised for a check, never before one", () => {
  const next = (age: number | null, changed: "text"[], inHours: number, requested = false) => rules.nextAudit({ cadence: "weekly", lastAuditAt: age === null ? null : ago(age), changed, requested, nextCheckAt: new Date(NOW.getTime() + inHours * HOUR) })
  const days = (n: number) => new Date(NOW.getTime() + n * DAY)
  assert.deepEqual(next(null, [], 0), { kind: "soon" })
  assert.deepEqual(next(2 * DAY, [], 0, true), { kind: "soon" })
  assert.deepEqual(next(2 * DAY, [], 10), { kind: "by", at: days(28) })
  assert.deepEqual(next(2 * DAY, ["text"], 10), { kind: "from", at: days(5) })
  assert.deepEqual(next(9 * DAY, ["text"], 12), { kind: "from", at: days(0.5) }, "the limit has passed, so the next check decides")
})

const PRICES = { check: 1, audit: 5 }

await test("cost: what is said before anyone pays names both prices and the limit that was chosen", () => {
  assert.match(rules.costSentence("weekly", PRICES), /^Each daily check uses 1 credit, or 5 on a day with a full audit\..*at most once a week, and once a month even if nothing changed\.$/)
  assert.match(rules.costSentence("daily", PRICES), /at most once a day/)
  assert.match(rules.costSentence(null, PRICES), /once a week or once a day, as you choose/)
  for (const cadence of ["weekly", "daily", null] as const) assert.doesNotMatch(rules.costSentence(cadence, PRICES), /free|[–—]/i)
})

await test("cost: a month and a week are added up from the same prices", () => {
  // 30 days with one audit: 29 checks and 5. Weekly audits: 5 of them and 25 checks. Daily: 30 audits.
  assert.deepEqual(rules.monthOfCredits(["weekly"], PRICES), { least: 34, most: 50 })
  assert.deepEqual(rules.monthOfCredits(["daily"], PRICES), { least: 34, most: 150 })
  assert.deepEqual(rules.monthOfCredits(["weekly", "daily"], PRICES), { least: 68, most: 200 })
  assert.deepEqual(rules.monthOfCredits([], PRICES), { least: 0, most: 0 })
  assert.deepEqual([rules.weekOfCredits(["weekly"], PRICES), rules.weekOfCredits(["daily"], PRICES), rules.weekOfCredits([], PRICES)], [11, 35, 0])
  assert.match(rules.monthSentence("weekly", PRICES), /about 34 to 50 credits a month/)
})

// --- one page's turn --------------------------------------------------------------------------

const finding = (ruleId: string, impact: Impact = "serious", outcome: "violation" | "review" = "violation"): AuditFinding =>
  ({ id: ruleId, ruleId, source: "axe-core", outcome, title: `Title ${ruleId}`, description: "", impact, category: "structure", wcag: [], wcagLevel: "AA", helpUrl: "", fix: "", nodes: [], nodeCount: 2 }) as AuditFinding
const extras = (links = 60) =>
  ({ version: 2, facts: { finalUrl: "https://example.org/", links, buttons: 0, formFields: 0, images: 0, headingCount: 0, runningAnimations: 0 }, keyboard: { stops: 40 }, engine: { axeVersion: "4", checks: ["axe", "dom", "motion", "keyboard", "text-spacing", "reflow"].map((id) => ({ id, status: "ok" })) } }) as unknown as AuditExtras
const run = (findings: AuditFinding[], links?: number): PageRun => ({ title: "Page", findings, extras: extras(links) })
const A = { text: "1", structure: "1", assets: "1", size: 50, files: 2 }
const B = { ...A, text: "2" }

const monitor = (over: Partial<Monitor> = {}): Monitor => ({ id: "m", userId: "u", url: "https://example.org/", cadence: "weekly", fingerprint: A, changed: [], knownRules: ["old"], pending: null, failures: 0, requested: false, lastAuditId: "prev", lastAuditAt: ago(8 * DAY), ...over })

function world(over: Partial<MonitorDeps> & { before?: AuditFinding[]; found?: AuditFinding[]; links?: number } = {}) {
  const calls: string[] = []
  const { before = [finding("old")], found = [finding("old")], links, ...rest } = over
  const previous: RunSnapshot = { auditId: "prev", url: "https://example.org/", at: ago(8 * DAY).toISOString(), score: 90, findings: before, extras: extras() }
  const deps: MonitorDeps = {
    now: () => NOW,
    canAudit: () => true,
    lightCheck: async () => (calls.push("light"), { ok: true, fingerprint: B }),
    payCheck: async () => (calls.push("pay"), true),
    hold: async () => (calls.push("hold"), { refund: async () => void calls.push("refund") }),
    audit: async () => (calls.push("audit"), run(found, links)),
    loadAudit: async () => previous,
    save: async () => (calls.push("save"), "new"),
    sendAlert: async (_m, alert) => (calls.push(`alert:${alert.items.map((item) => item.ruleId).join(",")}`), true),
    pauseOthers: async () => (calls.push("others"), 2),
    sendPaused: async (_m, reason, _failure, others) => void calls.push(`paused:${reason}${others ? `:${others}` : ""}`),
    log: async (_m, kind) => void calls.push(`log:${kind}`),
    ...rest,
  }
  return { calls, deps }
}

await test("turn: an unchanged page is charged for the check and nothing else", async () => {
  const { calls, deps } = world({ lightCheck: async () => ({ ok: true, fingerprint: A }) })
  const { outcome, patch } = await takeTurn(monitor(), deps)
  assert.equal(outcome, "quiet")
  assert.deepEqual(calls, ["pay"])
  assert.equal(patch.nextCheckAt?.getTime(), NOW.getTime() + DAY)
})

await test("turn: a change seen before an audit is allowed is remembered until one is", async () => {
  const early = world()
  const first = await takeTurn(monitor({ lastAuditAt: ago(2 * DAY) }), early.deps)
  assert.equal(first.outcome, "quiet")
  assert.deepEqual(first.patch.changed, ["text"])
  assert.deepEqual(early.calls, ["light", "pay"], "the check is charged, an audit is not")
  // Five days on, the page looks like yesterday, but the audit still runs.
  const later = world({ lightCheck: async () => ({ ok: true, fingerprint: B }) })
  const second = await takeTurn(monitor({ fingerprint: B, changed: ["text"] }), later.deps)
  assert.equal(second.outcome, "audited")
  assert.deepEqual(second.patch.changed, [])
})

await test("turn: an audit the owner asked for runs on an unchanged page and clears the request", async () => {
  const { calls, deps } = world({ lightCheck: async () => ({ ok: true, fingerprint: A }) })
  const { outcome, patch } = await takeTurn(monitor({ lastAuditAt: ago(HOUR), requested: true }), deps)
  assert.equal(outcome, "audited")
  assert.equal(patch.auditRequestedAt, null)
  assert.deepEqual(calls, ["hold", "audit", "save", "log:audited"])
})

await test("turn: a request is kept when there is no time for the audit", async () => {
  const { outcome, patch } = await takeTurn(monitor({ lastAuditAt: ago(HOUR), requested: true }), world({ canAudit: () => false }).deps)
  assert.equal(outcome, "deferred")
  assert.equal("auditRequestedAt" in patch, false)
})

await test("turn: credits are held before the audit and taken after it, and the check is not charged on top", async () => {
  const { calls, deps } = world()
  await takeTurn(monitor(), deps)
  assert.deepEqual(calls, ["light", "hold", "audit", "save", "log:audited"])
})

await test("turn: a first audit learns what is already wrong and emails nobody", async () => {
  const { calls, deps } = world({ found: [finding("a", "critical"), finding("b"), finding("r", "critical", "review")] })
  const { outcome, patch } = await takeTurn(monitor({ lastAuditId: null, lastAuditAt: null, knownRules: [] }), deps)
  assert.equal(outcome, "audited")
  assert.deepEqual(patch.knownRules, ["a", "b"])
  assert.equal(calls.some((call) => call.startsWith("alert")), false)
})

await test("turn: a new serious problem waits for a second look; a minor one is only noted", async () => {
  const { calls, deps } = world({ found: [finding("old"), finding("new", "critical"), finding("small", "minor")] })
  const { outcome, patch } = await takeTurn(monitor(), deps)
  assert.equal(outcome, "waiting")
  assert.deepEqual(patch.pending?.items.map((item) => item.ruleId), ["new"])
  assert.deepEqual(patch.knownRules, ["old", "small"])
  assert.equal(patch.nextCheckAt?.getTime(), NOW.getTime() + 30 * 60_000)
  assert.equal(calls.some((call) => call.startsWith("alert")), false)
})

const pending = { auditId: "new", items: [{ ruleId: "x", title: "X", impact: "critical" as const, elements: 1 }, { ruleId: "y", title: "Y", impact: "serious" as const, elements: 1 }], tries: 0 }

await test("second look: only what is still there is emailed, and nothing more is charged", async () => {
  const { calls, deps } = world({ found: [finding("x", "critical")] })
  const { outcome, patch } = await takeTurn(monitor({ pending }), deps)
  assert.equal(outcome, "alerted")
  assert.deepEqual(calls, ["audit", "alert:x", "log:alerted"])
  assert.equal(patch.pending, null)
  assert.deepEqual(patch.knownRules, ["old", "x"], "y was not confirmed, so it can still be raised later")
})

await test("second look: nothing there means no email, and the problem is raised again if it returns", async () => {
  const gone = world({ found: [] })
  const { outcome } = await takeTurn(monitor({ pending }), gone.deps)
  assert.equal(outcome, "not_confirmed")
  assert.equal(gone.calls.some((call) => call.startsWith("alert")), false)
  // The unconfirmed problem is in the last audit too, so a plain comparison would call it old news.
  const back = world({ before: [finding("old"), finding("x", "critical")], found: [finding("old"), finding("x", "critical")] })
  const next = await takeTurn(monitor(), back.deps)
  assert.deepEqual(next.patch.pending?.items.map((item) => item.ruleId), ["x"])
})

await test("alerts: nobody is told twice, but a problem that went away and came back is news", async () => {
  const again = await takeTurn(monitor({ knownRules: ["old", "x"] }), world({ before: [finding("old"), finding("x")], found: [finding("old"), finding("x")] }).deps)
  assert.equal(again.outcome, "audited")
  const left = await takeTurn(monitor({ knownRules: ["old", "x"] }), world({ before: [finding("old"), finding("x")], found: [finding("old")] }).deps)
  assert.deepEqual(left.patch.knownRules, ["old"])
  const returned = await takeTurn(monitor({ knownRules: ["old"] }), world({ found: [finding("old"), finding("x")] }).deps)
  assert.equal(returned.outcome, "waiting")
})

await test("second look: a failed email is tried again without another audit, then given up", async () => {
  const deps = world({ found: [finding("x", "critical")], sendAlert: async () => false })
  const first = await takeTurn(monitor({ pending }), deps.deps)
  assert.equal(first.outcome, "waiting")
  assert.equal(first.patch.pending?.confirmed, true)
  const retry = world({ sendAlert: async () => false })
  const second = await takeTurn(monitor({ pending: first.patch.pending }), retry.deps)
  assert.equal(retry.calls.includes("audit"), false)
  const last = await takeTurn(monitor({ pending: { ...second.patch.pending!, tries: 2 } }), world({ sendAlert: async () => false }).deps)
  assert.equal(last.outcome, "problem")
  assert.equal(last.patch.pending, null)
  assert.equal(last.patch.knownRules, undefined, "so the next audit raises it again")
})

await test("second look: an audit that will not run is retried, then dropped without an email", async () => {
  const broken = { audit: async () => { throw new Error("timed out") } }
  const first = await takeTurn(monitor({ pending }), world(broken).deps)
  assert.equal(first.patch.pending?.tries, 1)
  const last = world(broken)
  assert.equal((await takeTurn(monitor({ pending: { ...pending, tries: 2 } }), last.deps)).outcome, "problem")
  assert.equal(last.calls.some((call) => call.startsWith("alert")), false)
})

await test("money: an audit that fails, or returns a blocked page, is refunded and not saved", async () => {
  for (const over of [{ audit: async () => { throw new Error("The site did not respond.") } }, { found: [], links: 2 }]) {
    const { calls, deps } = world(over)
    const { outcome, patch } = await takeTurn(monitor(), deps)
    assert.equal(outcome, "problem")
    assert.ok(calls.includes("refund"))
    assert.equal(calls.includes("save"), false)
    assert.equal(patch.lastAuditId, undefined, "it must not become the next starting point")
    assert.deepEqual(patch.changed, ["text"], "the change is still waiting for an audit")
  }
})

await test("pausing: no credits stops at once, before an audit, and says so", async () => {
  const { calls, deps } = world({ hold: async () => null })
  const { patch } = await takeTurn(monitor(), deps)
  assert.deepEqual([patch.status, patch.pauseReason], ["paused", "no_credits"])
  assert.ok(calls.includes("paused:no_credits:2"), "the other pages stop with it, and one email says so")
  assert.equal(calls.includes("audit"), false)
})

await test("pausing: no credit for a daily check stops monitoring too, and what was seen is kept", async () => {
  const { calls, deps } = world({ payCheck: async () => false })
  const { outcome, patch } = await takeTurn(monitor({ lastAuditAt: ago(2 * DAY) }), deps)
  assert.deepEqual([outcome, patch.status, patch.pauseReason, patch.changed], ["paused", "paused", "no_credits", ["text"]])
  assert.ok(calls.includes("paused:no_credits:2"))
})

await test("money: a check that fails, or a turn that is put off, is not charged", async () => {
  for (const over of [
    { lightCheck: async () => ({ ok: false as const, problem: "No answer." }) },
    { lightCheck: async () => ({ ok: false as const, problem: "Refused.", block: "robots" as const }) },
    { canAudit: () => false },
  ]) {
    const { calls, deps } = world(over)
    await takeTurn(monitor(), deps)
    assert.equal(calls.some((call) => call === "pay" || call === "hold"), false)
    assert.equal(calls.includes("others"), false, "only running out of credits stops the other pages")
  }
})

await test("pausing: robots.txt stops monitoring at the first look, and the reason is kept", async () => {
  const { calls, deps } = world({ lightCheck: async () => ({ ok: false, problem: "Its robots.txt says no.", block: "robots" }) })
  const { outcome, patch } = await takeTurn(monitor(), deps)
  assert.deepEqual([outcome, patch.status, patch.pauseReason, patch.blockedBy], ["paused", "paused", "blocked", "robots"])
  assert.deepEqual(calls, ["log:paused", "paused:blocked"])
})

await test("pausing: a firewall gets two more tries, whether it stops the light check or the audit", async () => {
  for (const wall of [
    { lightCheck: async () => ({ ok: false as const, problem: "Refused.", block: "firewall" as const }) },
    { audit: async () => { throw new CheckError("A bot check.", "firewall") } },
  ]) {
    const first = await takeTurn(monitor(), world(wall).deps)
    assert.deepEqual([first.outcome, first.patch.blockedBy, first.patch.failures], ["problem", "firewall", 1], "shown to the owner from the first refusal")
    const third = world(wall)
    const last = await takeTurn(monitor({ failures: 2 }), third.deps)
    assert.deepEqual([last.patch.pauseReason, last.patch.blockedBy], ["blocked", "firewall"])
    assert.ok(third.calls.includes("paused:blocked"))
    assert.equal(third.calls.includes("save"), false)
  }
  assert.equal((await takeTurn(monitor({ failures: 1, lastAuditAt: ago(DAY) }), world().deps)).patch.blockedBy, null, "getting in clears it")
})

await test("pausing: a page that cannot be checked three times in a row pauses; one good check resets the count", async () => {
  const down = { lightCheck: async () => ({ ok: false as const, problem: "The page did not answer in time." }) }
  const first = await takeTurn(monitor(), world(down).deps)
  assert.deepEqual([first.outcome, first.patch.failures, first.patch.nextCheckAt?.getTime()], ["problem", 1, NOW.getTime() + 6 * HOUR])
  assert.equal(first.patch.fingerprint, undefined)
  const third = await takeTurn(monitor({ failures: 2 }), world(down).deps)
  assert.deepEqual([third.outcome, third.patch.pauseReason], ["paused", "unreachable"])
  const good = await takeTurn(monitor({ failures: 2, lastAuditAt: ago(DAY) }), world().deps)
  assert.equal(good.patch.failures, 0)
})

await test("time: with too little left an audit is put off, not cut off, and nothing is charged", async () => {
  const { calls, deps } = world({ canAudit: () => false })
  const { outcome, patch } = await takeTurn(monitor(), deps)
  assert.equal(outcome, "deferred")
  assert.deepEqual(calls, ["light"])
  assert.deepEqual(patch.changed, ["text"])
  assert.equal(patch.nextCheckAt?.getTime(), NOW.getTime())
  assert.equal((await takeTurn(monitor({ pending }), world({ canAudit: () => false }).deps)).outcome, "deferred")
})

await test("a deleted last audit starts over quietly", async () => {
  const { calls, deps } = world({ found: [finding("z", "critical")] })
  const { patch } = await takeTurn(monitor({ lastAuditId: null }), deps)
  assert.deepEqual(patch.knownRules, ["z"])
  assert.equal(calls.some((call) => call.startsWith("alert")), false)
})

// --- email and links ---------------------------------------------------------------------------

await test("email: the alert names the page and problems, escapes them, and can be stopped", () => {
  const { subject, html, text } = mail.renderMonitorAlertEmail({ firstName: "Ana", url: "https://www.example.org/check<b>out", reportUrl: `https://accessibility.build${view.reportPath("m1", "a1")}`, manageUrl: `https://accessibility.build${view.monitorPath("m1")}`, problems: [{ title: "Forms <label>", impact: "critical", elements: 2 }, { title: "Links", impact: "serious", elements: 1 }] })
  assert.match(subject, /^2 new problems on example\.org\/check/)
  assert.doesNotMatch(html, /<label>|<b>out/)
  assert.match(html, /Forms &lt;label&gt;/)
  assert.match(text, /Forms <label> \(Critical, on 2 elements\)/)
  assert.match(text, /Change or stop monitoring: .*\/dashboard\/monitoring\/m1$/m)
  assert.match(text, /\/dashboard\/monitoring\/m1\/reports\/a1/)
  assert.match(html, /twice, about half an hour apart/)
  assert.doesNotMatch(html + text + subject, /[–—]/)
})

await test("email: each reason for pausing says what to do next", () => {
  for (const [reason, button] of [["no_credits", /press Resume/], ["unreachable", /press Check again/]] as const) {
    const { subject, text } = mail.renderMonitorPausedEmail({ url: "https://example.org/", manageUrl: "https://accessibility.build/dashboard/monitoring/m1", reason, problem: "The page did not answer in time." })
    assert.equal(subject, "Monitoring paused for example.org")
    assert.match(text, button)
    assert.equal(/did not answer/.test(text), reason === "unreachable")
    assert.doesNotMatch(text, /[–—]/)
  }
})

await test("email: out of credits says how many pages stopped, and links to more credits", () => {
  const paused = (others: number) => mail.renderMonitorPausedEmail({ url: "https://example.org/", manageUrl: "https://accessibility.build/dashboard/monitoring/m1", reason: "no_credits", problem: null, others, creditsUrl: "https://accessibility.build/pricing" })
  assert.doesNotMatch(paused(0).text, /other page|all of them/)
  assert.match(paused(1).text, /this page and your other page\./)
  assert.match(paused(3).text, /this page and your 3 other pages\.[^]*turns all of them back on/)
  assert.match(paused(0).html, /href="https:\/\/accessibility\.build\/pricing"/)
})

await test("email: the low credit warning has the numbers, comes before anything stops, and links to both places", () => {
  const { subject, text, html } = mail.renderMonitorCreditsLowEmail({ firstName: "Ana", credits: 8, week: 22, pages: 2, creditsUrl: "https://accessibility.build/pricing", manageUrl: "https://accessibility.build/dashboard/monitoring" })
  assert.equal(subject, "8 credits left for page monitoring")
  assert.match(text, /You have 8 credits left\. Monitoring your 2 pages can use up to 22 in a week\./)
  assert.match(text, /If credits run out, monitoring pauses\. To start it again you add credits and press Resume\./)
  for (const href of ["https://accessibility.build/pricing", "https://accessibility.build/dashboard/monitoring"]) assert.ok(html.includes(`href="${href}"`) && text.includes(href))
  assert.doesNotMatch(subject + text + html, /[–—]/)
  assert.match(mail.renderMonitorCreditsLowEmail({ credits: 1, week: 11, pages: 1, creditsUrl: "x", manageUrl: "y" }).text, /You have 1 credit left\. Monitoring your page can/)
})

await test("email: a site that keeps our bot out gets the steps for what is doing it, and only those", () => {
  const blocked = (block: "robots" | "firewall") => mail.renderMonitorPausedEmail({ url: "https://example.org/a", manageUrl: "https://accessibility.build/dashboard/monitoring/m1", reason: "blocked", problem: "What happened.", block })
  const file = blocked("robots")
  assert.equal(file.subject, "Monitoring stopped: example.org/a is keeping our bot out")
  assert.match(file.text, /https:\/\/example\.org\/robots\.txt/)
  assert.match(file.text, /User-agent: AccessibilityBuildBot\n\s+Allow: \//)
  assert.doesNotMatch(file.text, /Cloudflare|three times/)
  const wall = blocked("firewall")
  assert.match(wall.text, /three times in a row/)
  assert.match(wall.text, /On Cloudflare:\n1\. /)
  assert.doesNotMatch(wall.text, /robots\.txt/)
  for (const { text, html } of [file, wall]) {
    assert.match(text, /press Check again/)
    assert.match(html, /href="https:\/\/accessibility\.build\/bot#allow"/)
    assert.match(text, /What happened\./)
    assert.doesNotMatch(text + html, /[–—]/)
  }
})

// --- what the dashboard says ---------------------------------------------------------------------

type Shown = Parameters<typeof view.standing>[0]
const shown = (over: Partial<Shown> = {}): Shown => ({ id: "m", url: "https://example.org/", name: "Example", cadence: "weekly", status: "active", pauseReason: null, problem: null, blockedBy: null, changed: [], waiting: 0, requested: false, lastCheckedAt: "2026-12-23T09:00:00.000Z", lastAuditId: "a", lastAuditAt: null, score: 90, scoreBefore: 90, critical: 0, serious: 0, ...over })

await test("dashboard: only monitoring that stopped by itself needs its owner, and those come first", () => {
  const states = [shown(), shown({ status: "paused", pauseReason: "user" }), shown({ waiting: 2 }), shown({ lastAuditId: null }), shown({ requested: true }), shown({ status: "paused", pauseReason: "no_credits" })]
  assert.deepEqual(states.map(view.stateOf), ["on", "paused", "checking", "starting", "starting", "needs_you"])
  assert.equal(view.stateOf(shown({ blockedBy: "firewall", problem: "Refused.", lastAuditId: null })), "needs_you", "from the first refusal, before we give up")
  assert.equal(view.stateOf(shown({ problem: "No answer.", lastAuditId: null })), "on", "not on its way while checks fail")
  assert.deepEqual(view.byAttention(states).map(view.stateOf), ["needs_you", "checking", "starting", "starting", "on", "paused"])
})

await test("dashboard: where a page stands, in words", () => {
  assert.equal(view.standing(shown()), "No change since the last audit.")
  assert.match(view.standing(shown({ changed: ["text", "assets"] })), /its text and its styles or scripts/)
  assert.match(view.standing(shown({ lastAuditId: null })), /first audit starts within about 15 minutes/)
  assert.match(view.standing(shown({ requested: true })), /^Your audit starts/)
  assert.match(view.standing(shown({ waiting: 1 })), /^1 possible new problem\. We look again/)
  assert.match(view.standing(shown({ status: "paused", pauseReason: "unreachable", problem: "The page did not answer in time." })), /did not answer in time/)
  assert.match(view.standing(shown({ problem: "The page did not answer in time." })), /last check failed.*try again/)
  assert.match(view.standing(shown({ lastCheckedAt: null })), /first check runs/)
  assert.match(view.standing(shown({ blockedBy: "firewall", problem: "Refused." })), /^Refused\. We will try again/)
  assert.match(view.standing(shown({ status: "paused", pauseReason: "blocked", blockedBy: "robots", problem: "Told to stay away." })), /^Told to stay away\. Monitoring has stopped/)
})

await test("dashboard: Check again is offered when a page is out of reach, not when its owner paused it", () => {
  const out = { problem: "Refused.", blockedBy: "firewall" as const }
  assert.deepEqual([shown(out), shown({ ...out, status: "paused", pauseReason: "blocked" }), shown({ problem: "Down.", status: "paused", pauseReason: "unreachable" })].map(view.outOfReach), [true, true, true])
  assert.deepEqual([shown(), shown({ ...out, status: "paused", pauseReason: "user" }), shown({ status: "paused", pauseReason: "no_credits" })].map(view.outOfReach), [false, false, false])
})

await test("dashboard: every kind of event has a sentence", () => {
  for (const [kind, detail, expected] of [
    ["started", { problems: 1 }, /1 problem already there/],
    ["audited", { why: "asked", added: 1, gone: 2, same: 3 }, /You asked for it: 1 new, 2 no longer found, 3 still there/],
    ["alerted", { problems: [{ title: "Links" }] }, /Emailed you about 1 new problem: Links/],
    ["not_confirmed", { problems: 2 }, /did not email you/],
    ["problem", { problem: "The page did not answer in time." }, /Could not check/],
    ["paused", { reason: "user" }, /^Paused\. You turned this off/],
    ["paused", { reason: "blocked" }, /^Paused\. The site is keeping our bot out/],
    ["credits_low", { credits: 8 }, /running low: 8 credits left/],
    ["resumed", {}, /^Resumed\.$/],
    ["resumed", { looked: true }, /can open the page again/],
  ] as const) assert.match(view.eventText({ kind, detail: detail as Record<string, unknown> }), expected)
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
