/**
 * Checks the pure decisions behind the URL tools: the Scope Checker's page cap, which signed-in
 * audits become leads, the refusal shapes the server actions return, the auditor's link fragment
 * and tab memory, what a stored free scan gives back, and the JSON export.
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
import type { AuditFinding } from "../../lib/url-audit/types"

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

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
