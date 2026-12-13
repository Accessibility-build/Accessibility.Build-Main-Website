/**
 * Pure unit test for the admin rules: no database, no network, no email.
 *
 *   - credit ceiling, required reason and the never-below-zero rule (app/api/admin/credits/rules.ts)
 *   - idempotency keys: the key format, per-account keys in a bulk run, replay and conflict
 *   - CSV export: formula characters, quotes, commas and line breaks (app/api/admin/users/csv.ts)
 *   - campaigns: the "has this already been sent" decision (app/admin/marketing/campaign-rules.ts)
 *   - audit log date filters (app/api/admin/audit-log/query.ts)
 *   - a bulk grant run in the browser (app/admin/credits/bulk-grant.ts) against a simulated server:
 *     a dropped connection, a resume and a double resume grant every account exactly once
 *
 * Every assertion compares primitives. fetch is replaced by an in-memory server; nothing leaves the process.
 * Run: npx tsx --tsconfig tsconfig.json scripts/admin/test-admin-users.mts
 */
import assert from "node:assert/strict"
import {
  CREDIT_REASON_MAX_LENGTH,
  CREDIT_REASON_MIN_LENGTH,
  MAX_BULK_ACCOUNTS_PER_REQUEST,
  MAX_BULK_CREDITS_PER_ACCOUNT,
  MAX_CREDITS_PER_GRANT,
  bulkGrantKey,
  bulkGrantTotal,
  checkCreditAmount,
  checkCreditReason,
  chunkForBulkGrant,
  decideIdempotentRequest,
  normalizeAdminIdempotencyKey,
  planCreditAdjustment,
} from "../../app/api/admin/credits/rules"
import { csvCell, csvRow, neutralizeFormula, toCsv } from "../../app/api/admin/users/csv"
import {
  CAMPAIGN_ACTIONS,
  campaignContentKey,
  classifySubscription,
  countSubscriptions,
  decideCampaignBatch,
  furthestReached,
  type CampaignRecord,
} from "../../app/admin/marketing/campaign-rules"
import { auditDateRange, parseAuditDay } from "../../app/api/admin/audit-log/query"
import { accountsGranted, processBulkGrant, startBulkGrantRun, type BulkGrantRun } from "../../app/admin/credits/bulk-grant"

let cases = 0
function check(name: string, got: string | number | boolean | null, want: string | number | boolean | null) {
  assert.equal(got, want, name)
  cases++
}

// ---------------------------------------------------------------------------
// Credit ceiling
// ---------------------------------------------------------------------------
const amountOk = (value: unknown, options?: Parameters<typeof checkCreditAmount>[1]) => checkCreditAmount(value, options).ok

check("ceiling is a positive whole number", Number.isInteger(MAX_CREDITS_PER_GRANT) && MAX_CREDITS_PER_GRANT > 0, true)
check("bulk ceiling is not above the single ceiling", MAX_BULK_CREDITS_PER_ACCOUNT <= MAX_CREDITS_PER_GRANT, true)
check("grant of 1 is allowed", amountOk(1), true)
check("grant at the ceiling is allowed", amountOk(MAX_CREDITS_PER_GRANT), true)
check("grant one over the ceiling is refused", amountOk(MAX_CREDITS_PER_GRANT + 1), false)
check("a huge grant is refused", amountOk(1_000_000), false)
check("zero is refused", amountOk(0), false)
check("a fraction is refused", amountOk(10.5), false)
check("NaN is refused", amountOk(Number.NaN), false)
check("Infinity is refused", amountOk(Number.POSITIVE_INFINITY), false)
check("a numeric string is refused", amountOk("50"), false)
check("null is refused", amountOk(null), false)
check("a removal is refused unless removals are allowed", amountOk(-5), false)
check("a removal is allowed when asked for", amountOk(-5, { allowRemoval: true }), true)
check("a removal at the ceiling is allowed", amountOk(-MAX_CREDITS_PER_GRANT, { allowRemoval: true }), true)
check("a removal over the ceiling is refused", amountOk(-MAX_CREDITS_PER_GRANT - 1, { allowRemoval: true }), false)
check("bulk: the bulk ceiling is allowed", amountOk(MAX_BULK_CREDITS_PER_ACCOUNT, { ceiling: MAX_BULK_CREDITS_PER_ACCOUNT }), true)
check("bulk: one over the bulk ceiling is refused", amountOk(MAX_BULK_CREDITS_PER_ACCOUNT + 1, { ceiling: MAX_BULK_CREDITS_PER_ACCOUNT }), false)
check("bulk: removals are refused", amountOk(-1, { ceiling: MAX_BULK_CREDITS_PER_ACCOUNT }), false)

const overCeiling = checkCreditAmount(MAX_CREDITS_PER_GRANT + 1)
check("the refusal names the ceiling", !overCeiling.ok && overCeiling.error.includes(MAX_CREDITS_PER_GRANT.toLocaleString("en-US")), true)
const overRemoval = checkCreditAmount(-MAX_CREDITS_PER_GRANT - 1, { allowRemoval: true })
check("a refused removal says removed, not granted", !overRemoval.ok && overRemoval.error.includes("removed"), true)

// ---------------------------------------------------------------------------
// Required reason
// ---------------------------------------------------------------------------
const reasonOk = (value: unknown) => checkCreditReason(value).ok
check("a missing reason is refused", reasonOk(undefined), false)
check("an empty reason is refused", reasonOk(""), false)
check("a reason of spaces is refused", reasonOk("          "), false)
check("a reason that is not text is refused", reasonOk(12345678), false)
check("a reason shorter than the minimum is refused", reasonOk("x".repeat(CREDIT_REASON_MIN_LENGTH - 1)), false)
check("a reason of the minimum length is allowed", reasonOk("x".repeat(CREDIT_REASON_MIN_LENGTH)), true)
check("a reason of the maximum length is allowed", reasonOk("x".repeat(CREDIT_REASON_MAX_LENGTH)), true)
check("a reason over the maximum is refused", reasonOk("x".repeat(CREDIT_REASON_MAX_LENGTH + 1)), false)
const tidied = checkCreditReason("  Refund for   failed\n audit  ")
check("the stored reason is trimmed and single spaced", tidied.ok ? tidied.reason : "", "Refund for failed audit")

// ---------------------------------------------------------------------------
// A balance never goes below zero
// ---------------------------------------------------------------------------
const plan = (balance: number, amount: number) => {
  const result = planCreditAdjustment(balance, amount)
  return result.ok ? `ok:${result.balanceBefore}->${result.balanceAfter}` : `refused:${result.reason}:short ${result.shortBy}`
}
check("a grant adds to the balance", plan(120, 50), "ok:120->170")
check("a grant on an empty balance", plan(0, 1), "ok:0->1")
check("a removal takes from the balance", plan(120, -50), "ok:120->70")
check("a removal can take the balance to exactly zero", plan(50, -50), "ok:50->0")
check("a removal of one more than the balance is refused", plan(50, -51), "refused:would_go_negative:short 1")
check("a removal from an empty balance is refused", plan(0, -1), "refused:would_go_negative:short 1")
check("a large removal reports how far short it is", plan(10, -10_000), "refused:would_go_negative:short 9990")

// ---------------------------------------------------------------------------
// Idempotency keys
// ---------------------------------------------------------------------------
const uuid = "3f2b1c9e-8a47-4d1e-9b60-5c7d2e1f0a34"
check("a UUID is a valid key", normalizeAdminIdempotencyKey(uuid), uuid)
check("a key is trimmed", normalizeAdminIdempotencyKey(`  ${uuid}  `), uuid)
check("a missing key is no key", normalizeAdminIdempotencyKey(undefined), null)
check("null is no key", normalizeAdminIdempotencyKey(null), null)
check("a number is no key", normalizeAdminIdempotencyKey(12345678), null)
check("an empty key is no key", normalizeAdminIdempotencyKey(""), null)
check("a short key is no key", normalizeAdminIdempotencyKey("abc1234"), null)
check("a key with spaces is no key", normalizeAdminIdempotencyKey("abcd efgh ijkl"), null)
check("a key with a quote is no key", normalizeAdminIdempotencyKey("abcdefgh'--"), null)
check("an over-long key is no key", normalizeAdminIdempotencyKey("a".repeat(121)), null)
check("a 120 character key is valid", normalizeAdminIdempotencyKey("a".repeat(120)), "a".repeat(120))

check("a bulk key joins the run and the account", bulkGrantKey(uuid, "user_2abc"), `${uuid}:user_2abc`)
check("the same run and account give the same key", bulkGrantKey(uuid, "user_2abc") === bulkGrantKey(uuid, "user_2abc"), true)
check("two accounts in one run get different keys", bulkGrantKey(uuid, "user_a") === bulkGrantKey(uuid, "user_b"), false)
check("one account in two runs gets different keys", bulkGrantKey(uuid, "user_a") === bulkGrantKey("11111111-2222-4333-8444-555555555555", "user_a"), false)
check("a bulk key for a Clerk id is itself a valid key", normalizeAdminIdempotencyKey(bulkGrantKey(uuid, "user_2abcDEF123")) !== null, true)

check("no record under the key: apply", decideIdempotentRequest(null, 50), "apply")
check("the same amount is already recorded: replay", decideIdempotentRequest({ amount: 50 }, 50), "replay")
check("the same removal is already recorded: replay", decideIdempotentRequest({ amount: -20 }, -20), "replay")
check("a different amount under the same key: conflict", decideIdempotentRequest({ amount: 50 }, 500), "conflict")
check("a grant and a removal under the same key: conflict", decideIdempotentRequest({ amount: 50 }, -50), "conflict")

// A bulk run that fails part-way and is sent again: only the accounts not yet granted change.
{
  const ledger = new Map<string, { amount: number }>()
  const balances = new Map<string, number>([["user_a", 10], ["user_b", 0], ["user_c", 5]])
  const grant = (runKey: string, userId: string, amount: number) => {
    const key = bulkGrantKey(runKey, userId)
    const decision = decideIdempotentRequest(ledger.get(key) ?? null, amount)
    if (decision !== "apply") return decision
    const planned = planCreditAdjustment(balances.get(userId) ?? 0, amount)
    if (!planned.ok) return "refused"
    balances.set(userId, planned.balanceAfter)
    ledger.set(key, { amount })
    return "granted"
  }

  // First attempt reaches two of three accounts, then the request dies.
  check("first attempt grants user_a", grant(uuid, "user_a", 25), "granted")
  check("first attempt grants user_b", grant(uuid, "user_b", 25), "granted")
  // The retry sends all three again with the same run key.
  check("retry does not grant user_a again", grant(uuid, "user_a", 25), "replay")
  check("retry does not grant user_b again", grant(uuid, "user_b", 25), "replay")
  check("retry grants user_c, who was missed", grant(uuid, "user_c", 25), "granted")
  check("user_a was granted once", balances.get("user_a") ?? -1, 35)
  check("user_b was granted once", balances.get("user_b") ?? -1, 25)
  check("user_c was granted once", balances.get("user_c") ?? -1, 30)
  // A third send, for example a double click on Resume, changes nothing.
  check("a third send changes nothing", ["user_a", "user_b", "user_c"].map((id) => grant(uuid, id, 25)).join(","), "replay,replay,replay")
  check("the ledger holds one row per account", ledger.size, 3)
}

check("bulk total: accounts times amount", bulkGrantTotal(109, 50), 5450)
check("bulk total: no accounts", bulkGrantTotal(0, 50), 0)
check("bulk total never goes negative", bulkGrantTotal(10, -5), 0)

const chunks = chunkForBulkGrant(Array.from({ length: 109 }, (_, index) => `user_${index}`))
check("109 accounts go out in two requests", chunks.length, 2)
check("the first request is full", chunks[0].length, MAX_BULK_ACCOUNTS_PER_REQUEST)
check("the second request has the rest", chunks[1].length, 9)
check("no account is lost or repeated", new Set(chunks.flat()).size, 109)
check("an empty audience sends nothing", chunkForBulkGrant([]).length, 0)

// ---------------------------------------------------------------------------
// CSV escaping
// ---------------------------------------------------------------------------
check("plain text is quoted", csvCell("Jane Doe"), '"Jane Doe"')
check("an equals sign is neutralised", csvCell("=1+1"), `"'=1+1"`)
check("a plus sign is neutralised", csvCell("+44 20 7946 0000"), `"'+44 20 7946 0000"`)
check("a minus sign is neutralised", csvCell("-2+3"), `"'-2+3"`)
check("an at sign is neutralised", csvCell("@SUM(A1:A9)"), `"'@SUM(A1:A9)"`)
check("a leading tab is neutralised", csvCell("\t=1+1"), `"'\t=1+1"`)
check("a leading carriage return is neutralised", csvCell("\r=1+1"), `"'\r=1+1"`)
check("spaces in front of a formula do not hide it", csvCell("   =cmd|' /C calc'!A0"), `"'   =cmd|' /C calc'!A0"`)
check("a formula with quotes is neutralised and its quotes doubled", csvCell('=HYPERLINK("http://evil.example","Click")'), `"'=HYPERLINK(""http://evil.example"",""Click"")"`)
check("an email address is left alone", csvCell("jane@example.com"), '"jane@example.com"')
check("a hyphen inside a name is left alone", csvCell("Anne-Marie"), '"Anne-Marie"')
check("an equals sign inside text is left alone", csvCell("a=b"), '"a=b"')
check("quotes are doubled", csvCell('She said "hi"'), '"She said ""hi"""')
check("a comma stays inside its cell", csvCell("Doe, Jane"), '"Doe, Jane"')
check("a line break stays inside its cell", csvCell("line one\nline two"), '"line one\nline two"')
check("a Windows line break stays inside its cell", csvCell("line one\r\nline two"), '"line one\r\nline two"')
check("null is an empty cell", csvCell(null), '""')
check("undefined is an empty cell", csvCell(undefined), '""')
check("an empty string is an empty cell", csvCell(""), '""')
check("a number is written bare", csvCell(1250), "1250")
check("a negative number is written bare, it is not a formula", csvCell(-50), "-50")
check("zero is written", csvCell(0), "0")
check("NaN is an empty cell", csvCell(Number.NaN), '""')
check("true is text", csvCell(true), '"true"')
check("a date is ISO text", csvCell(new Date("2026-12-13T09:30:00.000Z")), '"2026-12-13T09:30:00.000Z"')
check("an invalid date is an empty cell", csvCell(new Date("nope")), '""')
check("a numeric string that starts with minus is neutralised", csvCell("-50"), `"'-50"`)
check("neutralizeFormula leaves safe text alone", neutralizeFormula("Jane"), "Jane")
check("neutralizeFormula marks a formula", neutralizeFormula("=A1"), "'=A1")

check("a row joins cells with commas", csvRow(["a@b.co", "Doe, Jane", 5]), '"a@b.co","Doe, Jane",5')

const file = toCsv(
  ["Email", "Name", "Credits"],
  [
    ["jane@example.com", '=HYPERLINK("http://x","y")', 120],
    ["o'brien@example.com", "Line\nbreak, comma", 0],
  ]
)
check("rows end with CRLF, the last one too", file.endsWith("\r\n"), true)
check("the header is the first line", file.split("\r\n")[0], '"Email","Name","Credits"')
check(
  "the whole file",
  file,
  '"Email","Name","Credits"\r\n' +
    `"jane@example.com","'=HYPERLINK(""http://x"",""y"")",120\r\n` +
    `"o'brien@example.com","Line\nbreak, comma",0\r\n`
)
check("no cell in the file starts with a formula character", /(^|,)"[=+\-@]/m.test(file), false)
check("a header-only file is one line", toCsv(["A", "B"], []), '"A","B"\r\n')

// A naive parser that honours quotes must find three columns on every record.
{
  const records: string[][] = []
  let cell = ""
  let row: string[] = []
  let quoted = false
  for (let index = 0; index < file.length; index++) {
    const char = file[index]
    if (quoted) {
      if (char === '"' && file[index + 1] === '"') { cell += '"'; index++ }
      else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ",") { row.push(cell); cell = "" }
    else if (char === "\r" && file[index + 1] === "\n") { row.push(cell); records.push(row); row = []; cell = ""; index++ }
    else cell += char
  }
  check("the file parses back into three records", records.length, 3)
  check("every record has three columns", records.every((record) => record.length === 3), true)
  check("the formula cell comes back as text with its apostrophe", records[1][1], `'=HYPERLINK("http://x","y")`)
  check("the multi-line cell comes back whole", records[2][1], "Line\nbreak, comma")
}

// ---------------------------------------------------------------------------
// Campaigns: has this batch already been sent?
// ---------------------------------------------------------------------------
const HASH = "hash-a"
const batchRecord = (reachedAfter: string | null, over: Partial<CampaignRecord> = {}): CampaignRecord => ({
  action: CAMPAIGN_ACTIONS.batch,
  reachedAfter,
  contentHash: HASH,
  ...over,
})
const decide = (records: CampaignRecord[], startAfter: string, contentHash = HASH) => {
  const decision = decideCampaignBatch({ records, startAfter, contentHash })
  return decision.allow ? "send" : decision.code
}

check("a new campaign's first batch is sent", decide([], ""), "send")
check("the next batch carries on from where the record ends", decide([batchRecord("m@example.com")], "m@example.com"), "send")
check("starting the same campaign again from the top is refused", decide([batchRecord("m@example.com")], ""), "batch_already_completed")
check("resuming from an older place is refused", decide([batchRecord("f@example.com"), batchRecord("m@example.com")], "f@example.com"), "batch_already_completed")
check("resuming from the newest place is sent", decide([batchRecord("f@example.com"), batchRecord("m@example.com")], "m@example.com"), "send")
check("records out of order still use the furthest point", decide([batchRecord("m@example.com"), batchRecord("f@example.com")], "f@example.com"), "batch_already_completed")
check("a batch further on than the record is sent (a missing audit row never repeats anyone)", decide([batchRecord("f@example.com")], "m@example.com"), "send")
check("a finished campaign sends nothing more", decide([batchRecord("m@example.com"), batchRecord("zz@example.com", { action: CAMPAIGN_ACTIONS.sent })], "zz@example.com"), "campaign_already_sent")
check("a finished campaign cannot be started again", decide([batchRecord("zz@example.com", { action: CAMPAIGN_ACTIONS.sent })], ""), "campaign_already_sent")
check("a finished campaign wins over a content change", decide([batchRecord("zz@example.com", { action: CAMPAIGN_ACTIONS.sent })], "", "hash-b"), "campaign_already_sent")
check("the same id with different content is refused", decide([batchRecord("m@example.com")], "m@example.com", "hash-b"), "campaign_content_changed")
check("a halt before the first recipient can be retried", decide([batchRecord("", { action: CAMPAIGN_ACTIONS.halted })], ""), "send")
check("a halt part-way resumes from where it halted", decide([batchRecord("c@example.com", { action: CAMPAIGN_ACTIONS.halted })], "c@example.com"), "send")
check("a halt part-way cannot be restarted from the top", decide([batchRecord("c@example.com", { action: CAMPAIGN_ACTIONS.halted })], ""), "batch_already_completed")
check("rows written before fingerprints existed do not block a resume", decide([batchRecord("m@example.com", { contentHash: null })], "m@example.com", "anything"), "send")
check("a row with no readable cursor does not block", decide([batchRecord(null)], ""), "send")
check("addresses compare in plain code-unit order, as the sender sorts them", decide([batchRecord("b@example.com")], "B@example.com"), "batch_already_completed")

check("furthest point of no records", furthestReached([]), null)
check("furthest point ignores unreadable rows", furthestReached([batchRecord(null), batchRecord("d@example.com"), batchRecord("a@example.com")]), "d@example.com")

const refused = decideCampaignBatch({ records: [batchRecord("m@example.com")], startAfter: "", contentHash: HASH })
check("a refusal reports where the campaign has got to", refused.allow ? "" : refused.reachedAfter, "m@example.com")
check("a refusal carries a message for the screen", refused.allow ? false : refused.error.length > 20, true)

// The double send end to end: the same campaign is started twice.
{
  const recipients = ["a@example.com", "b@example.com", "c@example.com", "d@example.com", "e@example.com"]
  const inbox = new Map<string, number>()
  const log: CampaignRecord[] = []
  const BATCH = 2

  const sendBatch = (startAfter: string) => {
    if (!decideCampaignBatch({ records: log, startAfter, contentHash: HASH }).allow) return null
    const pending = recipients.filter((email) => email > startAfter)
    const batch = pending.slice(0, BATCH)
    for (const email of batch) inbox.set(email, (inbox.get(email) ?? 0) + 1)
    const last = batch.at(-1) ?? startAfter
    const done = pending.length <= BATCH
    log.push({ action: done ? CAMPAIGN_ACTIONS.sent : CAMPAIGN_ACTIONS.batch, reachedAfter: last, contentHash: HASH })
    return last
  }

  const afterFirst = sendBatch("")
  check("first batch goes out", afterFirst, "b@example.com")
  check("pressing Send again restarts from the top and is refused", sendBatch(""), null)
  const afterSecond = sendBatch(afterFirst ?? "")
  check("the second batch goes out", afterSecond, "d@example.com")
  check("replaying the second batch is refused", sendBatch(afterFirst ?? ""), null)
  check("the last batch goes out", sendBatch(afterSecond ?? ""), "e@example.com")
  check("nothing more goes out once the campaign is finished", sendBatch(""), null)
  check("everyone got the campaign", inbox.size, recipients.length)
  check("nobody got it twice", [...inbox.values()].every((copies) => copies === 1), true)
}

const content = { audience: "all_contacts", subject: "Hello", body: "Body text here" }
check("the same content gives the same key", campaignContentKey(content) === campaignContentKey({ ...content }), true)
check("a missing optional field equals an empty one", campaignContentKey(content) === campaignContentKey({ ...content, preheader: null, heading: undefined }), true)
check("a different subject gives a different key", campaignContentKey(content) === campaignContentKey({ ...content, subject: "Hello!" }), false)
check("a different audience gives a different key", campaignContentKey(content) === campaignContentKey({ ...content, audience: "active_users" }), false)
check("a different limit gives a different key", campaignContentKey(content) === campaignContentKey({ ...content, limit: 10 }), false)
check("fields cannot bleed into each other", campaignContentKey({ ...content, subject: "ab", body: "c-long-enough" }) === campaignContentKey({ ...content, subject: "a", body: "bc-long-enough" }), false)

// ---------------------------------------------------------------------------
// Newsletter rows: subscribed, pending double opt-in, unsubscribed
// ---------------------------------------------------------------------------
const NOW = new Date("2026-12-13T12:00:00.000Z")
const WEEK = 7 * 24 * 60 * 60 * 1000
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000).toISOString()
const state = (row: Parameters<typeof classifySubscription>[0]) => classifySubscription(row, NOW, WEEK)

check("confirmed and active is subscribed", state({ isActive: true, unsubscribedAt: null, confirmTokenHash: null, confirmSentAt: hoursAgo(500) }), "subscribed")
check("asked to join an hour ago is pending", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: "abc", confirmSentAt: hoursAgo(1) }), "pending")
check("a link sent exactly a week ago still works", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: "abc", confirmSentAt: hoursAgo(7 * 24) }), "pending")
check("a link older than a week has expired", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: "abc", confirmSentAt: hoursAgo(7 * 24 + 1) }), "pending_expired")
check("a pending row with no send date counts as expired", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: "abc", confirmSentAt: null }), "pending_expired")
check("a pending row with a broken send date counts as expired", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: "abc", confirmSentAt: "not a date" }), "pending_expired")
check("an unsubscribe is unsubscribed", state({ isActive: false, unsubscribedAt: new Date("2026-11-01T00:00:00Z"), confirmTokenHash: null, confirmSentAt: null }), "unsubscribed")
check("an unsubscribe that asked to join again stays unsubscribed until it confirms", state({ isActive: false, unsubscribedAt: "2026-11-01T00:00:00Z", confirmTokenHash: "abc", confirmSentAt: hoursAgo(1) }), "unsubscribed")
check("switched off without a confirmation link is inactive", state({ isActive: false, unsubscribedAt: null, confirmTokenHash: null, confirmSentAt: null }), "inactive")

const counts = countSubscriptions(
  [
    { isActive: true, unsubscribedAt: null, confirmTokenHash: null, confirmSentAt: null },
    { isActive: true, unsubscribedAt: null, confirmTokenHash: null, confirmSentAt: null },
    { isActive: false, unsubscribedAt: null, confirmTokenHash: "a", confirmSentAt: hoursAgo(2) },
    { isActive: false, unsubscribedAt: null, confirmTokenHash: "b", confirmSentAt: hoursAgo(400) },
    { isActive: false, unsubscribedAt: new Date("2026-10-01T00:00:00Z"), confirmTokenHash: null, confirmSentAt: null },
    { isActive: false, unsubscribedAt: null, confirmTokenHash: null, confirmSentAt: null },
  ],
  NOW,
  WEEK
)
check("counts: subscribed", counts.subscribed, 2)
check("counts: pending", counts.pending, 1)
check("counts: pending, link expired", counts.pending_expired, 1)
check("counts: unsubscribed", counts.unsubscribed, 1)
check("counts: inactive", counts.inactive, 1)
check("counts: every row is in exactly one group", counts.subscribed + counts.pending + counts.pending_expired + counts.unsubscribed + counts.inactive, 6)

// ---------------------------------------------------------------------------
// Audit log date filters (UTC days, both included)
// ---------------------------------------------------------------------------
check("a real day parses to its UTC midnight", parseAuditDay("2026-12-13")?.toISOString() ?? null, "2026-12-13T00:00:00.000Z")
check("a day that does not exist is refused", parseAuditDay("2026-02-30"), null)
check("a month 13 is refused", parseAuditDay("2026-13-01"), null)
check("another format is refused", parseAuditDay("13/12/2026"), null)
check("a timestamp is refused", parseAuditDay("2026-12-13T10:00:00Z"), null)
check("an empty day is no day", parseAuditDay(""), null)
check("a leap day parses", parseAuditDay("2028-02-29")?.toISOString() ?? null, "2028-02-29T00:00:00.000Z")

const range = (from: string | null, to: string | null) => {
  const result = auditDateRange(from, to)
  return result.ok
    ? `${result.from?.toISOString() ?? "-"}..${result.before?.toISOString() ?? "-"}`
    : `error:${result.error}`
}
check("no dates: no limits", range(null, null), "-..-")
check("to includes the whole day: the cut-off is the next midnight", range(null, "2026-12-13"), "-..2026-12-14T00:00:00.000Z")
check("from and to on the same day cover that day", range("2026-12-13", "2026-12-13"), "2026-12-13T00:00:00.000Z..2026-12-14T00:00:00.000Z")
check("to at the end of a month rolls into the next", range(null, "2026-12-31"), "-..2027-01-01T00:00:00.000Z")
check("from after to is refused", range("2026-12-14", "2026-12-13"), "error:The start date is after the end date")
check("a bad from is refused, not ignored", range("2026-02-30", null).startsWith("error:"), true)
check("a bad to is refused, not ignored", range(null, "yesterday").startsWith("error:"), true)

// ---------------------------------------------------------------------------
// A bulk grant run from the browser: drop, resume, resume again
// ---------------------------------------------------------------------------
{
  // The server side, as /api/admin/credits/bulk and adjustUserCredits behave: one ledger row per
  // run key and account, and a repeat of the same key changes nothing.
  const ledger = new Map<string, number>()
  const balances = new Map<string, number>()
  let requests = 0
  let dropResponseOf = 0
  let refuseRequest = 0

  const realFetch = globalThis.fetch
  globalThis.fetch = (async (_url: unknown, init?: { body?: unknown; headers?: Record<string, string> }) => {
    requests++
    const body = JSON.parse(String(init?.body)) as { userIds: string[]; amount: number; reason: string; idempotencyKey: string }
    if (requests === refuseRequest) {
      return new Response(JSON.stringify({ error: "Failed to assign bulk credits" }), { status: 500 })
    }
    const results = body.userIds.map((userId) => {
      const key = bulkGrantKey(body.idempotencyKey, userId)
      const recorded = ledger.has(key) ? { amount: ledger.get(key) ?? 0 } : null
      const decision = decideIdempotentRequest(recorded, body.amount)
      if (decision === "replay") return { userId, outcome: "already_granted" }
      if (decision === "conflict") return { userId, outcome: "failed", error: "conflict" }
      ledger.set(key, body.amount)
      balances.set(userId, (balances.get(userId) ?? 0) + body.amount)
      return { userId, outcome: "granted" }
    })
    // The grants above are saved; only the answer is lost, as when a connection drops mid-response.
    if (requests === dropResponseOf) throw new TypeError("Failed to fetch")
    return new Response(JSON.stringify({ success: true, results }), { status: 200, headers: { "Content-Type": "application/json" } })
  }) as typeof fetch

  try {
    const accounts = Array.from({ length: 150 }, (_, index) => `user_${String(index).padStart(3, "0")}`)
    const updates: string[] = []
    const track = (run: BulkGrantRun) => updates.push(`${run.state}:${accountsGranted(run)}`)

    dropResponseOf = 1
    let run = startBulkGrantRun({ runKey: uuid, amount: 25, reason: "Thank-you credits for beta testers", audienceLabel: "all accounts", userIds: accounts })
    run = await processBulkGrant(run, track)
    check("a dropped connection stops the run", run.state, "stopped")
    check("the stopped run says why", (run.note ?? "").includes("connection dropped"), true)
    check("nothing is counted as granted without an answer", accountsGranted(run), 0)
    check("every account is still pending", run.pendingUserIds.length, 150)
    check("the server did save the first 100 grants", balances.size, 100)

    run = await processBulkGrant(run, track)
    check("the resumed run finishes", run.state, "done")
    check("the resume found the first 100 already granted", run.alreadyGranted, 100)
    check("the resume granted the other 50", run.granted, 50)
    check("every account now has the grant", accountsGranted(run), 150)
    check("no account was granted twice", [...balances.values()].every((balance) => balance === 25), true)
    check("one ledger row per account", ledger.size, 150)
    check("three requests in all: 100, then 100 again, then 50", requests, 3)
    check("progress was reported after every batch", updates.join(" "), "running:0 stopped:0 running:0 running:100 running:150 done:150")

    const again = await processBulkGrant(run, () => {})
    check("resuming a finished run sends nothing", requests, 3)
    check("a finished run stays finished", again.state, "done")

    // A server error stops the run with the server's words, and a resume picks up from there.
    refuseRequest = 4
    let second = startBulkGrantRun({ runKey: "11111111-2222-4333-8444-555555555555", amount: 5, reason: "Second run for the test", audienceLabel: "3 selected accounts", userIds: ["user_a", "user_b", "user_c"] })
    second = await processBulkGrant(second, () => {})
    check("a refused request stops the run", second.state, "stopped")
    check("the refusal is shown in the server's words", second.note, "Failed to assign bulk credits")
    check("nothing was granted by the refused request", balances.get("user_a") ?? 0, 0)
    second = await processBulkGrant(second, () => {})
    check("the resume grants all three", `${second.state}:${second.granted}:${second.alreadyGranted}`, "done:3:0")
    check("each of the three got the grant once", ["user_a", "user_b", "user_c"].map((id) => balances.get(id)).join(","), "5,5,5")
  } finally {
    globalThis.fetch = realFetch
  }
}

console.log(`ok: ${cases} checks passed`)
