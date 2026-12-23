/**
 * Checks the pure decisions behind the URL tools: the Scope Checker's page cap, which signed-in
 * audits become leads, the refusal shapes the server actions return, the auditor's link fragment
 * and tab memory, what a stored free scan gives back, the JSON export, and the comparison of two
 * audits of one page.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/tools/test-url-tools.mts
 *
 * Pure logic only. Nothing here opens a database or network connection (the script fails if
 * anything tries), launches a browser or sends mail. Not covered: the routes and server actions
 * themselves, which need a database and headless Chrome.
 */
import assert from "node:assert/strict"
import net from "node:net"
import type { UrlAuditResult } from "../../lib/url-accessibility-auditor-types"
import type { AuditExtras, AuditFinding } from "../../lib/url-audit/types"
import type { RunSnapshot } from "../../lib/url-audit/compare"

// Nothing here may reach a database or the network.
process.env.DATABASE_URL = "postgres://stub:stub@127.0.0.1:9/stub"
Object.assign(net.Socket.prototype, {
  connect(): never {
    throw new Error("The test tried to open a network connection")
  },
})

const scope = await import("../../lib/tools/scope-limits")
const leads = await import("../../lib/tools/scan-leads")
const refusals = await import("../../lib/tools/tool-refusals")
const session = await import("../../lib/tools/auditor-session")
const store = await import("../../lib/tools/free-scan-store")
const { FREE_SCAN_VISIBLE_FINDINGS } = await import("../../lib/free-scan")
const compare = await import("../../lib/url-audit/compare")
const { CUSTOM_RULES } = await import("../../lib/url-audit/rules")
const { auditToAxeJson } = await import("../../components/tools/url-auditor/export")

let passed = 0
let failed = 0
function test(name: string, fn: () => void) {
  try {
    fn()
    passed += 1
    console.log(`ok   ${name}`)
  } catch (error) {
    failed += 1
    console.error(`FAIL ${name}\n     ${error instanceof Error ? error.message : error}`)
  }
}

const SCAN_ID = "3f2b8c1e-5a47-4d09-9c3e-0b7a61d2e4f5"
const OTHER_ID = "9a1d4e7c-2b36-4f58-8a90-c1e2d3f4a5b6"
const NOW = Date.UTC(2026, 11, 13, 12, 0, 0)

function finding(index: number, overrides: Partial<AuditFinding> = {}): AuditFinding {
  return {
    id: `f-${index}`,
    ruleId: `rule-${index}`,
    source: "axe-core",
    outcome: "violation",
    title: `Finding ${index}`,
    description: `What rule ${index} tests`,
    impact: "serious",
    category: "structure",
    wcag: ["1.4.3"],
    wcagLevel: "AA",
    helpUrl: `https://example.org/rules/${index}`,
    fix: `Fix ${index}`,
    nodes: [{ selector: `#el-${index}`, html: `<div id="el-${index}"></div>` }],
    nodeCount: 2,
    ...overrides,
  }
}

// ---------------------------------------------------------------------------
// Scope Checker: 200 pages without an account, 1,000 signed in
// ---------------------------------------------------------------------------

test("scope: an anonymous request above 200 is lowered to 200 and says so", () => {
  const cap = scope.scopePageCap(1000, false)
  assert.equal(cap.maxPages, 200)
  assert.equal(cap.pageCap, 200)
  assert.equal(cap.requestedMaxPages, 1000)
  assert.equal(cap.capped, true)
  assert.equal(cap.signedIn, false)
  assert.match(cap.message ?? "", /200 pages/)
  assert.match(cap.message ?? "", /Sign in/)
  assert.doesNotMatch(cap.message ?? "", /[–—]/)
})

test("scope: a signed-in request for 1,000 is allowed in full", () => {
  const cap = scope.scopePageCap(1000, true)
  assert.equal(cap.maxPages, 1000)
  assert.equal(cap.capped, false)
  assert.equal(cap.message, null)
})

test("scope: an anonymous request at or under 200 is not marked as capped", () => {
  assert.deepEqual(
    [scope.scopePageCap(200, false).capped, scope.scopePageCap(50, false).capped, scope.scopePageCap(50, false).maxPages],
    [false, false, 50],
  )
})

test("scope: out-of-range and unreadable values are clamped, never trusted", () => {
  assert.equal(scope.scopePageCap(999_999, true).maxPages, 1000)
  assert.equal(scope.scopePageCap(999_999, false).maxPages, 200)
  assert.equal(scope.scopePageCap(1, true).maxPages, 10)
  assert.equal(scope.scopePageCap(-5, false).maxPages, 10)
  assert.equal(scope.scopePageCap("abc", false).maxPages, 200)
  assert.equal(scope.scopePageCap(undefined, true).maxPages, 200)
  assert.equal(scope.scopePageCap("750", true).maxPages, 750)
})

// ---------------------------------------------------------------------------
// Signed-in scans as leads: which domains count
// ---------------------------------------------------------------------------

test("leads: a company domain is worth a row", () => {
  assert.equal(leads.scanLeadSkipReason("www.acme-retail.co.uk"), null)
  assert.equal(leads.isLeadWorthyScanDomain("shop.acme-retail.co.uk"), true)
  assert.equal(leads.isLeadWorthyScanDomain("Acme-Retail.com."), true)
})

test("leads: this site and its subdomains are never a lead", () => {
  assert.equal(leads.scanLeadSkipReason("accessibility.build"), "own_site")
  assert.equal(leads.scanLeadSkipReason("www.accessibility.build"), "own_site")
  assert.equal(leads.scanLeadSkipReason("staging.accessibility.build"), "own_site")
  // A lookalike is somebody else's site.
  assert.equal(leads.scanLeadSkipReason("notaccessibility.build"), null)
})

test("leads: mail providers are skipped", () => {
  for (const host of ["gmail.com", "mail.google.com", "outlook.com", "www.yahoo.com", "proton.me"]) {
    assert.equal(leads.scanLeadSkipReason(host), "free_mail", host)
  }
})

test("leads: free hosting, site-builder subdomains, previews and tunnels are skipped", () => {
  for (const host of ["jane.github.io", "myblog.wordpress.com", "demo-app.vercel.app", "site.netlify.app", "x.pages.dev", "abc123.ngrok-free.app", "portfolio.wixsite.com"]) {
    assert.equal(leads.scanLeadSkipReason(host), "personal_host", host)
  }
  // A company that happens to have one of those words in its name is not skipped.
  assert.equal(leads.scanLeadSkipReason("wordpress-agency.com"), null)
})

test("leads: sites people use to try a scanner out are skipped", () => {
  for (const host of ["example.com", "www.google.com", "en.wikipedia.org", "github.com"]) {
    assert.equal(leads.scanLeadSkipReason(host), "try_out_site", host)
  }
})

test("leads: addresses that are not public domains are skipped", () => {
  for (const host of ["localhost", "intranet", "192.168.1.10", "8.8.8.8", "[::1]", "printer.local", "app.test", ""]) {
    assert.equal(leads.scanLeadSkipReason(host), "not_a_domain", host || "(empty)")
  }
})

test("leads: an account email at the scanned domain is recognised, free mail never is", () => {
  assert.equal(leads.emailMatchesScannedDomain("jo@acme.com", "www.acme.com"), true)
  assert.equal(leads.emailMatchesScannedDomain("jo@acme.com", "shop.acme.com"), true)
  assert.equal(leads.emailMatchesScannedDomain("jo@mail.acme.com", "acme.com"), true)
  assert.equal(leads.emailMatchesScannedDomain("jo@other.com", "acme.com"), false)
  assert.equal(leads.emailMatchesScannedDomain("jo@gmail.com", "gmail.com"), false)
  assert.equal(leads.emailMatchesScannedDomain("not-an-email", "acme.com"), false)
})

test("leads: the score stays below an unlock lead unless the email is at the domain, and is capped", () => {
  const plain = leads.signedInScanLeadScore({ criticalCount: 0, seriousCount: 0, sameDomain: false })
  const same = leads.signedInScanLeadScore({ criticalCount: 0, seriousCount: 0, sameDomain: true })
  assert.ok(plain < 60, `plain score ${plain} should be under the unlock lead's 60`)
  assert.ok(same > plain)
  assert.equal(leads.signedInScanLeadScore({ criticalCount: 50, seriousCount: 50, sameDomain: true }), 85)
})

test("leads: the note is dated, names the page, and a second scan the same day adds nothing", () => {
  const note = leads.signedInScanLeadNote({ day: "2026-12-13", email: "jo@acme.com", url: "https://acme.com/pricing", overallScore: 62, failingRules: 1, sameDomain: true })
  assert.match(note, /^Inbound 2026-12-13: signed-in scan by jo@acme\.com of https:\/\/acme\.com\/pricing/)
  assert.match(note, /1 failing rule\)/)
  assert.match(note, /not a contact request/)
  assert.doesNotMatch(note, /[–—]/)
  assert.equal(leads.signedInScanAlreadyNoted(`Earlier line\n${note}`, "2026-12-13", "jo@acme.com"), true)
  assert.equal(leads.signedInScanAlreadyNoted(note, "2026-12-14", "jo@acme.com"), false)
  assert.equal(leads.signedInScanAlreadyNoted(note, "2026-12-13", "sam@acme.com"), false)
  assert.equal(leads.signedInScanAlreadyNoted(null, "2026-12-13", "jo@acme.com"), false)
})

// ---------------------------------------------------------------------------
// Refusals: what the server actions return instead of throwing
// ---------------------------------------------------------------------------

test("refusal: too few credits carries the numbers and leads to /pricing", () => {
  const run = refusals.creditRefusal({ reason: "insufficient_credits", balance: 2, required: 5 }, "An audit")
  assert.deepEqual(run.refusal, { code: "insufficient_credits", balance: 2, required: 5 })
  assert.match(run.message, /An audit costs 5 credits and your balance is 2 credits/)
  assert.match(run.message, /Nothing was charged/)
  const step = refusals.refusalNextStep(run.refusal)
  assert.equal(step?.href, "/pricing")
  assert.match(step?.detail ?? "", /3 credits more/)
})

test("refusal: singular credit wording", () => {
  const run = refusals.creditRefusal({ reason: "insufficient_credits", balance: 1, required: 2 }, "A mobile check")
  assert.match(run.message, /costs 2 credits and your balance is 1 credit\./)
  assert.match(refusals.refusalNextStep(run.refusal)?.detail ?? "", /1 credit more/)
})

test("refusal: a missing or inactive account is an account refusal, not a credits one", () => {
  assert.deepEqual(refusals.creditRefusal({ reason: "user_not_found", balance: 0, required: 5 }, "An audit").refusal, { code: "account", reason: "user_not_found" })
  const inactive = refusals.creditRefusal({ reason: "account_inactive", balance: 40, required: 5 }, "An audit")
  assert.deepEqual(inactive.refusal, { code: "account", reason: "account_inactive" })
  assert.match(refusals.refusalNextStep(inactive.refusal)?.href ?? "", /^\/contact/)
})

test("refusal: a used free scan keeps the trial module's sentence and the time it reopens", () => {
  const resetAt = new Date(NOW + 3 * 60 * 60 * 1000)
  const run = refusals.trialRefusal({ message: "You have used your free scan for now.", reason: "tool_limit", resetAt })
  assert.equal(run.message, "You have used your free scan for now.")
  assert.deepEqual(run.refusal, { code: "free_use_spent", reason: "tool_limit", resetAt: resetAt.toISOString() })
  assert.equal(refusals.refusalNextStep(run.refusal)?.href, "/sign-up")
})

test("refusal: a run still in progress offers no link, only waiting", () => {
  const run = refusals.trialRefusal({ message: "Still running.", reason: "in_progress", resetAt: new Date(NOW) })
  assert.equal(run.refusal.code, "free_use_spent")
  assert.equal(refusals.refusalNextStep(run.refusal), null)
})

test("refusal: usage that cannot be read fails closed as 'unavailable'", () => {
  for (const reason of ["unavailable", "unverified"] as const) {
    assert.deepEqual(refusals.trialRefusal({ message: "x", reason, resetAt: new Date(NOW) }).refusal, { code: "unavailable" })
  }
  const run = refusals.unavailableRefusal()
  assert.deepEqual(run.refusal, { code: "unavailable" })
  assert.match(run.message, /did not start/)
  assert.equal(refusals.refusalNextStep(run.refusal), null)
})

test("refusal: no message uses an em or en dash", () => {
  const messages = [
    refusals.creditRefusal({ reason: "insufficient_credits", balance: 0, required: 5 }, "An audit").message,
    refusals.creditRefusal({ reason: "user_not_found", balance: 0, required: 5 }, "An audit").message,
    refusals.creditRefusal({ reason: "account_inactive", balance: 0, required: 5 }, "An audit").message,
    refusals.unavailableRefusal().message,
    refusals.refusalNextStep({ code: "insufficient_credits", balance: 0, required: 5 })?.detail ?? "",
    refusals.refusalNextStep({ code: "free_use_spent", reason: "tool_limit", resetAt: null })?.detail ?? "",
  ]
  for (const message of messages) assert.doesNotMatch(message, /[–—]/)
})

// ---------------------------------------------------------------------------
// The auditor's link fragment
// ---------------------------------------------------------------------------

test("fragment: #scan=<id> is read, with or without the hash, in any case", () => {
  assert.deepEqual(session.parseAuditorFragment(`#scan=${SCAN_ID}`), { kind: "scan", scanId: SCAN_ID })
  assert.deepEqual(session.parseAuditorFragment(`scan=${SCAN_ID}`), { kind: "scan", scanId: SCAN_ID })
  assert.deepEqual(session.parseAuditorFragment(`#SCAN=${SCAN_ID.toUpperCase()}`), { kind: "scan", scanId: SCAN_ID })
})

test("fragment: #history opens the history tab", () => {
  assert.deepEqual(session.parseAuditorFragment("#history"), { kind: "history" })
  assert.deepEqual(session.parseAuditorFragment("#History"), { kind: "history" })
})

test("fragment: anything that is not a scan id is ignored", () => {
  for (const hash of ["", "#", "#audit-findings", "#scan=", "#scan=123", "#scan=not-a-uuid", `#scan=${SCAN_ID}&x=1`, `#scan=${SCAN_ID}/../admin`, "#scan=%E0%A4%A", "#scan=<script>", null, undefined]) {
    assert.equal(session.parseAuditorFragment(hash), null, String(hash))
  }
})

test("fragment: the emailed link is the auditor page with the id in the fragment, never a query string", () => {
  const link = session.scanReportUrl("https://accessibility.build/", SCAN_ID)
  assert.equal(link, `https://accessibility.build/tools/url-accessibility-auditor#scan=${SCAN_ID}`)
  const parsed = new URL(link)
  assert.equal(parsed.search, "")
  assert.equal(parsed.pathname, session.AUDITOR_PATH)
  assert.deepEqual(session.parseAuditorFragment(parsed.hash), { kind: "scan", scanId: SCAN_ID })
})

test("fragment: isScanId accepts uuids only", () => {
  assert.equal(session.isScanId(SCAN_ID), true)
  assert.equal(session.isScanId(`${SCAN_ID} `), false)
  assert.equal(session.isScanId("' OR 1=1 --"), false)
  assert.equal(session.isScanId(42), false)
  assert.equal(session.isScanId(undefined), false)
})

// ---------------------------------------------------------------------------
// What the tab remembers about its free scan
// ---------------------------------------------------------------------------

test("memory: a finished scan round-trips and is ready to restore", () => {
  const raw = session.serializeRememberedScan({ url: "https://acme.com/", startedAt: NOW - 60_000, scanId: SCAN_ID })
  const scan = session.parseRememberedScan(raw, NOW)
  assert.deepEqual(scan, { url: "https://acme.com/", startedAt: NOW - 60_000, scanId: SCAN_ID })
  assert.equal(session.rememberedScanState(scan!, NOW), "ready")
})

test("memory: a scan that was running is waited for, then given up on", () => {
  const scan = { url: "https://acme.com/", startedAt: NOW - 30_000, ref: OTHER_ID }
  assert.equal(session.rememberedScanState(scan, NOW), "in_flight")
  assert.equal(session.rememberedScanState(scan, NOW + session.SCAN_IN_FLIGHT_MS), "lost")
  // The wait is longer than the scan's own time limit, so a slow scan is not given up on early.
  assert.ok(session.SCAN_IN_FLIGHT_MS > 120_000)
})

test("memory: stale, malformed and hostile values are dropped", () => {
  const good = { url: "https://acme.com/", startedAt: NOW - 1000, scanId: SCAN_ID }
  const bad: unknown[] = [
    null,
    "",
    "not json",
    "[]",
    "42",
    JSON.stringify({ ...good, startedAt: NOW - session.REMEMBERED_SCAN_MAX_AGE_MS - 1 }),
    JSON.stringify({ ...good, startedAt: NOW + 10 * 60_000 }),
    JSON.stringify({ ...good, startedAt: "yesterday" }),
    JSON.stringify({ ...good, url: "javascript:alert(1)" }),
    JSON.stringify({ ...good, url: `https://acme.com/${"a".repeat(3000)}` }),
    JSON.stringify({ url: good.url, startedAt: good.startedAt }),
    JSON.stringify({ ...good, scanId: "nope" }),
  ]
  for (const raw of bad) assert.equal(session.parseRememberedScan(raw as string | null, NOW), null, String(raw).slice(0, 60))
})

// ---------------------------------------------------------------------------
// A stored free scan read back
// ---------------------------------------------------------------------------

const five = [1, 2, 3, 4, 5].map((index) => finding(index, index === 5 ? { outcome: "review", impact: "moderate" } : {}))
const scanResult: UrlAuditResult = {
  auditId: "x",
  status: "completed",
  url: "https://acme.com/",
  title: "Acme",
  createdAt: new Date(NOW - 60_000).toISOString(),
  processingCompletedAt: new Date(NOW).toISOString(),
  totalViolations: 4,
  criticalCount: 0,
  seriousCount: 4,
  moderateCount: 0,
  minorCount: 0,
  reviewCount: 1,
  violationElements: 8,
  overallScore: 71,
  aiSummary: '{"headline":"h","summary":"s","fixFirst":[],"quickWins":[]}',
  findings: five,
  screenshot: "data:image/jpeg;base64,AAAA",
}
const rowOf = (outputData: unknown, inputData: unknown = { url: "https://acme.com/", domain: "acme.com" }) => ({
  id: SCAN_ID,
  createdAt: new Date(NOW),
  inputData,
  outputData,
})

test("stored scan: locked, it gives back the three most severe findings and the count of the rest", () => {
  const audit = store.auditFromStoredScan(rowOf(store.buildStoredScan(scanResult, five)))
  assert.equal(audit.status, "completed")
  assert.equal(audit.scanId, SCAN_ID)
  assert.equal(audit.url, "https://acme.com/")
  assert.equal(audit.findings?.length, FREE_SCAN_VISIBLE_FINDINGS)
  assert.deepEqual(audit.findings?.map((f) => f.id), ["f-1", "f-2", "f-3"])
  assert.deepEqual(audit.preview, { scanId: SCAN_ID, lockedCount: 2 })
  // The totals describe the whole scan, not the three findings shown.
  assert.equal(audit.totalViolations, 4)
  assert.equal(audit.reviewCount, 1)
  assert.equal(audit.violationElements, 8)
  assert.equal(audit.overallScore, 71)
  assert.equal(audit.aiSummary, scanResult.aiSummary)
})

test("stored scan: unlocked, it gives back everything and no preview", () => {
  const stored = { ...store.buildStoredScan(scanResult, five), unlockedAt: new Date(NOW).toISOString() }
  const audit = store.auditFromStoredScan(rowOf(stored))
  assert.equal(audit.findings?.length, 5)
  assert.equal(audit.preview, undefined)
})

test("stored scan: three findings or fewer are never locked", () => {
  const few = five.slice(0, 3)
  const audit = store.auditFromStoredScan(rowOf(store.buildStoredScan({ ...scanResult, findings: few }, few)))
  assert.equal(audit.findings?.length, 3)
  assert.equal(audit.preview, undefined)
  assert.deepEqual(store.applyFreeScanLock([], SCAN_ID, false), { findings: [] })
})

test("stored scan: the screenshot is not stored", () => {
  assert.equal("screenshot" in store.buildStoredScan(scanResult, five), false)
  assert.equal(store.auditFromStoredScan(rowOf(store.buildStoredScan(scanResult, five))).screenshot, undefined)
})

test("stored scan: a scan saved by the older auditor is still readable", () => {
  const audit = store.auditFromStoredScan(
    rowOf({
      overallScore: 40,
      violations: [
        { violationId: "image-alt", description: "Images must have alt text", impact: "critical", selector: "img" },
        { violationId: "label", impact: "weird" },
      ],
    }),
  )
  assert.equal(audit.findings?.length, 2)
  assert.equal(audit.findings?.[0].ruleId, "image-alt")
  assert.equal(audit.findings?.[1].impact, "moderate")
  assert.equal(audit.totalViolations, 2)
  assert.equal(audit.criticalCount, 1)
  assert.equal(audit.extras, undefined)
})

test("stored scan: an empty or unreadable row yields an empty report, not a crash", () => {
  const audit = store.auditFromStoredScan(rowOf(null, null))
  assert.equal(audit.url, "")
  assert.deepEqual(audit.findings, [])
  assert.equal(audit.preview, undefined)
})

test("stored scan: results can be read back for 30 days", () => {
  const day = 24 * 60 * 60 * 1000
  assert.equal(store.storedScanIsFresh(new Date(NOW - 29 * day), new Date(NOW)), true)
  assert.equal(store.storedScanIsFresh(new Date(NOW - 31 * day), new Date(NOW)), false)
})

// ---------------------------------------------------------------------------
// JSON export, in the form axe-core writes and the report generator imports
// ---------------------------------------------------------------------------

test("export: violations and needs-review items are kept apart", () => {
  const json = auditToAxeJson(scanResult)
  assert.equal(Array.isArray(json.violations), true)
  assert.equal(json.violations.length, 4)
  assert.equal(json.incomplete.length, 1)
  assert.equal(json.incomplete[0].id, "rule-5")
})

test("export: each violation has the fields the report generator reads", () => {
  const [first] = auditToAxeJson(scanResult).violations
  assert.equal(first.id, "rule-1")
  assert.equal(first.impact, "serious")
  assert.equal(first.help, "Finding 1")
  assert.equal(first.description, "What rule 1 tests")
  assert.equal(first.helpUrl, "https://example.org/rules/1")
  assert.deepEqual(first.tags, ["wcag143"])
  assert.deepEqual(first.wcag, ["1.4.3"])
  assert.equal(first.fix, "Fix 1")
  // Elements are counted over the whole page, not only the ones listed.
  assert.equal(first.nodeCount, 2)
  assert.deepEqual(first.nodes, [{ target: ["#el-1"], html: '<div id="el-1"></div>' }])
})

test("export: the page, the score and a caveat travel with the findings, and it is valid JSON", () => {
  const json = JSON.parse(JSON.stringify(auditToAxeJson(scanResult)))
  assert.equal(json.url, "https://acme.com/")
  assert.equal(json.overallScore, 71)
  assert.equal(json.counts.failingRules, 4)
  assert.equal(json.timestamp, scanResult.processingCompletedAt)
  assert.match(json.notice, /Automated results/)
  // Never the screenshot or the AI summary: findings only.
  assert.equal("screenshot" in json, false)
})

test("export: an audit with no findings exports empty lists", () => {
  const json = auditToAxeJson({ ...scanResult, findings: undefined, totalViolations: 0 })
  assert.deepEqual(json.violations, [])
  assert.deepEqual(json.incomplete, [])
})

// ---------------------------------------------------------------------------
// What changed: two audits of the same page
// ---------------------------------------------------------------------------

function extras({ skipped = [], stops = 40, links = 60, finalUrl = "https://example.org/", axeVersion = "4.11.0", runningAnimations = 0 }: { skipped?: string[]; stops?: number; links?: number; finalUrl?: string; axeVersion?: string; runningAnimations?: number } = {}): AuditExtras {
  const checks = ["axe", "dom", "motion", "keyboard", "text-spacing", "reflow"].map((id) => ({ id, label: id, status: skipped.includes(id) ? ("skipped" as const) : ("ok" as const), detail: "" }))
  return {
    version: 2,
    facts: { finalUrl, links, buttons: 5, formFields: 2, images: 10, headingCount: 12, runningAnimations },
    keyboard: { ran: !skipped.includes("keyboard"), stops: skipped.includes("keyboard") ? 0 : stops },
    engine: { axeVersion, checks },
  } as unknown as AuditExtras
}

function run(findings: AuditFinding[], options: Partial<RunSnapshot> = {}): RunSnapshot {
  return { auditId: SCAN_ID, url: "https://example.org/", at: new Date(NOW).toISOString(), score: 80, findings, extras: extras(), ...options }
}

const ids = (items: { ruleId: string }[]) => items.map((entry) => entry.ruleId)

test("changes: new, no longer found and still there are told apart, with element counts", () => {
  const changes = compare.compareRuns(
    run([finding(1), finding(2, { nodeCount: 20 })], { score: 62 }),
    run([finding(2, { nodeCount: 12 }), finding(3, { impact: "critical" })], { score: 84 }),
  )
  assert.deepEqual([ids(changes.gone), ids(changes.added), ids(changes.same)], [["rule-1"], ["rule-3"], ["rule-2"]])
  assert.deepEqual([changes.same[0].before, changes.same[0].after], [20, 12])
  assert.deepEqual([changes.previous.score, changes.score], [62, 84])
  assert.equal(changes.caution, null)
  assert.equal(compare.changesHeadline(changes), "1 new problem, 1 no longer found and 1 still there.")
})

test("changes: the same rules on more or fewer elements is not reported as nothing changed", () => {
  const headline = (before: number, after: number) => compare.changesHeadline(compare.compareRuns(run([finding(1, { nodeCount: before }), finding(2)]), run([finding(1, { nodeCount: after }), finding(2)])))
  assert.equal(headline(3, 3), "Nothing changed: the same 2 problems are still there.")
  assert.equal(headline(3, 9), "No new problems, but the same 2 are still there: 1 on more elements.")
  assert.equal(headline(9, 3), "No new problems, but the same 2 are still there: 1 on fewer.")
})

test("changes: scores and element counts from before the November 2026 rebuild are not compared", () => {
  assert.equal(compare.compareRuns(run([], { score: 96, extras: undefined }), run([], { score: 40 })).previous.score, null)
  assert.equal(compare.compareRuns(run([], { score: 96 }), run([], { score: 40 })).previous.score, 96)
})

test("changes: a problem is not called gone when its check did not run again", () => {
  const cases: [string, string][] = [["ab-focus-not-visible", "keyboard"], ["ab-keyboard-trap", "keyboard"], ["ab-reflow", "reflow"], ["ab-text-spacing", "text-spacing"], ["ab-motion-ignored", "motion"]]
  for (const [ruleId, check] of cases) {
    const before = run([finding(1, { ruleId, source: "accessibility.build" })])
    const skipped = compare.compareRuns(before, run([], { extras: extras({ skipped: [check], runningAnimations: 3 }) }))
    assert.deepEqual([ids(skipped.gone), ids(skipped.unchecked)], [[], [ruleId]], ruleId)
    const ran = compare.compareRuns(before, run([]))
    assert.deepEqual([ids(ran.gone), ids(ran.unchecked)], [[ruleId], []], ruleId)
  }
})

test("changes: a page with no looping animation left answers the motion check", () => {
  const changes = compare.compareRuns(run([finding(1, { ruleId: "ab-motion-ignored" })]), run([], { extras: extras({ skipped: ["motion"], runningAnimations: 0 }) }))
  assert.deepEqual(ids(changes.gone), ["ab-motion-ignored"])
})

test("changes: a keyboard pass that stopped early proves nothing about later stops", () => {
  const before = run([finding(1, { ruleId: "ab-focus-not-visible" }), finding(2)])
  const changes = compare.compareRuns(before, run([], { extras: extras({ stops: 6 }) }))
  assert.deepEqual([ids(changes.unchecked), ids(changes.gone)], [["ab-focus-not-visible"], ["rule-2"]])
  assert.match(changes.unchecked[0].note ?? "", /6 stops this time, against 40/)
})

test("changes: a near-empty page or another address confirms nothing", () => {
  const before = run([finding(1), finding(2)])
  for (const later of [extras({ links: 1 }), extras({ finalUrl: "https://example.org/login" })]) {
    // extras({ links: 1 }) still has 29 other things on it, so empty those too.
    if (later.facts.links === 1) Object.assign(later.facts, { buttons: 1, formFields: 0, images: 0, headingCount: 1 })
    const changes = compare.compareRuns(before, run([], { extras: later }))
    assert.equal(changes.gone.length, 0)
    assert.equal(changes.unchecked.length, 2)
    assert.equal(compare.changesHeadline(changes), "We couldn’t compare this page this time.")
    assert.ok(changes.caution)
    assert.doesNotMatch(changes.caution ?? "", /[–—]/)
  }
  // Losing a third of its links is an ordinary edit.
  assert.equal(compare.compareRuns(before, run([], { extras: extras({ links: 40 }) })).gone.length, 2)
})

test("changes: a violation that became an item to review is not gone, and the reverse is explained", () => {
  const became = compare.compareRuns(run([finding(1)]), run([finding(1, { outcome: "review" })]))
  assert.deepEqual([ids(became.gone), ids(became.unchecked)], [[], ["rule-1"]])
  const confirmed = compare.compareRuns(run([finding(1, { outcome: "review" })]), run([finding(1)]))
  assert.deepEqual(ids(confirmed.added), ["rule-1"])
  assert.match(confirmed.added[0].note ?? "", /last time/)
  // Items to review alone are never reported as changes.
  assert.equal(compare.changesHeadline(compare.compareRuns(run([finding(1, { outcome: "review" })]), run([]))), "Nothing changed: no confirmed problems in either audit.")
})

test("changes: an audit from before our own checks existed does not make their findings new", () => {
  const old = run([finding(1, { nodeCount: 1 }), finding(1, { nodeCount: 1 }), finding(1, { nodeCount: 1 })], { extras: undefined })
  const changes = compare.compareRuns(old, run([finding(1, { nodeCount: 5 }), finding(2, { ruleId: "ab-reflow" }), finding(3)]))
  assert.deepEqual([ids(changes.firstChecked), ids(changes.added)], [["ab-reflow"], ["rule-3"]])
  assert.deepEqual([changes.same.length, changes.same[0].before, changes.same[0].after], [1, null, 5], "old rows held one example, not a count")
  // So a rule that only looks as if it spread is not reported as spreading.
  assert.equal(compare.changesHeadline(compare.compareRuns(old, run([finding(1, { nodeCount: 5 })]))), "Nothing changed: the same problem is still there.")
})

test("changes: an axe-core update between the runs is mentioned", () => {
  assert.match(compare.compareRuns(run([]), run([], { extras: extras({ axeVersion: "4.12.0" }) })).engineNote ?? "", /4\.11\.0 to 4\.12\.0/)
  assert.equal(compare.compareRuns(run([]), run([])).engineNote, null)
})

test("changes: every rule of ours belongs to a step the scan reports", () => {
  const steps = new Set(["dom", "motion", "keyboard", "text-spacing", "reflow"])
  for (const ruleId of Object.keys(CUSTOM_RULES)) assert.ok(steps.has(compare.checkForRule(ruleId)), ruleId)
  assert.equal(compare.checkForRule("color-contrast"), "axe")
})

test("changes: the same page is recognised, and a different one is not", () => {
  const key = compare.pageKey("https://example.org/shop")
  for (const url of ["https://example.org/shop/", "http://example.org/shop#top", "https://EXAMPLE.org/shop"]) assert.equal(compare.pageKey(url), key, url)
  for (const url of ["https://example.org/Shop", "https://example.org/shop?page=2", "https://shop.example.org/shop", "https://example.org/"]) assert.notEqual(compare.pageKey(url), key, url)
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
