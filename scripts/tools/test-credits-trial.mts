/**
 * Checks the client IP helper, the free-trial reservation logic, the credit reservation logic and
 * the rate limiter. Pure logic: the database is replaced by in-memory stores, and the script fails
 * if anything tries to open a network connection.
 *
 *   npx tsx --tsconfig tsconfig.json scripts/tools/test-credits-trial.mts
 *
 * Not covered here (they need a real PostgreSQL): the SQL behind the two stores, which is
 * sqlTrialStore in lib/trial-usage.ts and sqlCreditStore in lib/credits.ts.
 */
import assert from "node:assert/strict"
import net from "node:net"
import type { TrialStore, TrialStoreTx, TrialUsageRow } from "../../lib/trial-usage"
import type { CreditLedgerRow, CreditReservation, CreditStore, CreditStoreTx } from "../../lib/credits"

// Nothing here may reach a database. Point the client at a dead local address before any module
// that creates one is loaded, and refuse every outgoing connection for good measure.
process.env.DATABASE_URL = "postgres://stub:stub@127.0.0.1:9/stub"
Object.assign(net.Socket.prototype, {
  connect(): never {
    throw new Error("The test tried to open a network connection")
  },
})

const { getClientIp } = await import("../../lib/client-ip")
const trial = await import("../../lib/trial-usage")
const credits = await import("../../lib/credits")
const rateLimit = await import("../../lib/rate-limit")
const { toolCatalog } = await import("../../lib/tool-catalog")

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

/** Lets other pending work run first, so parallel calls really interleave. */
const tick = () => new Promise<void>((resolve) => setImmediate(resolve))
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const headersOf = (values: Record<string, string>) => new Headers(values)

const BASE = Date.UTC(2026, 11, 13, 12, 0, 0)
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const at = (offsetMs: number) => new Date(BASE + offsetMs)

// Console noise from the code under test (it logs the failures these tests cause on purpose).
const realError = console.error
function quietly<T>(fn: () => Promise<T>): Promise<T> {
  console.error = () => {}
  return fn().finally(() => {
    console.error = realError
  })
}

// ---------------------------------------------------------------------------
// Client IP
// ---------------------------------------------------------------------------

await test("client IP: x-real-ip wins over x-forwarded-for", () => {
  assert.equal(getClientIp(headersOf({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" })), "203.0.113.7")
})

await test("client IP: a spoofed cf-connecting-ip is ignored", () => {
  assert.equal(getClientIp(headersOf({ "cf-connecting-ip": "1.2.3.4", "x-real-ip": "203.0.113.7" })), "203.0.113.7")
  assert.equal(getClientIp(headersOf({ "cf-connecting-ip": "1.2.3.4", "x-forwarded-for": "203.0.113.7" })), "203.0.113.7")
  assert.equal(getClientIp(headersOf({ "cf-connecting-ip": "1.2.3.4", "true-client-ip": "1.2.3.4", "x-client-ip": "1.2.3.4" })), null)
})

await test("client IP: falls back to the first x-forwarded-for hop", () => {
  assert.equal(getClientIp(headersOf({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1, 10.0.0.2" })), "203.0.113.7")
})

await test("client IP: IPv6 is accepted and lower-cased, junk is treated as missing", () => {
  assert.equal(getClientIp(headersOf({ "x-real-ip": "2001:DB8::1" })), "2001:db8::1")
  assert.equal(getClientIp(headersOf({ "x-real-ip": "::ffff:192.0.2.1" })), "::ffff:192.0.2.1")
  assert.equal(getClientIp(headersOf({ "x-real-ip": "not an address" })), null)
  assert.equal(getClientIp(headersOf({ "x-real-ip": "999.1.1.1" })), null)
  assert.equal(getClientIp(headersOf({ "x-real-ip": "<script>", "x-forwarded-for": "203.0.113.9" })), "203.0.113.9")
  assert.equal(getClientIp(headersOf({})), null)
  assert.equal(getClientIp(null), null)
})

// ---------------------------------------------------------------------------
// Trial decisions and messages
// ---------------------------------------------------------------------------

const PENDING = "reservation:pending"
const usedRow = (tool: string, createdAt: Date): TrialUsageRow => ({ tool, success: true, errorMessage: null, createdAt })
const pendingRow = (tool: string, createdAt: Date): TrialUsageRow => ({ tool, success: false, errorMessage: PENDING, createdAt })

await test("trial: which rows count against the allowance", () => {
  const now = at(0)
  assert.equal(trial.countsTowardTrialLimit(usedRow("alt_text_generator", at(-23 * HOUR)), now), true)
  assert.equal(trial.countsTowardTrialLimit(usedRow("alt_text_generator", at(-25 * HOUR)), now), false)
  assert.equal(trial.countsTowardTrialLimit(pendingRow("alt_text_generator", at(-9 * MINUTE)), now), true)
  assert.equal(trial.countsTowardTrialLimit(pendingRow("alt_text_generator", at(-11 * MINUTE)), now), false)
  // A failed row that is not a reservation never counts.
  assert.equal(trial.countsTowardTrialLimit({ tool: "alt_text_generator", success: false, errorMessage: "boom", createdAt: at(-MINUTE) }, now), false)
})

await test("trial: a fresh visitor has the whole allowance", () => {
  const decision = trial.decideTrialUse("alt_text_generator", [], at(0))
  assert.equal(decision.allowed, true)
  assert.equal(decision.reason, "ok")
  assert.equal(decision.remaining, 5)
  assert.equal(decision.limit, 5)
  assert.equal(decision.used, 0)
  assert.equal(decision.resetAt.getTime(), at(24 * HOUR).getTime())
  assert.match(decision.message, /^5 free trial uses left\./)
})

await test("trial: the shared allowance is five in any 24 hours, and the reset time is the oldest use plus 24 hours", () => {
  const rows = [-20, -10, -5, -2, -1].map((hours) => usedRow("alt_text_generator", at(hours * HOUR)))
  const decision = trial.decideTrialUse("accessibility_audit_helper", rows, at(0))
  assert.equal(decision.allowed, false)
  assert.equal(decision.reason, "trial_limit")
  assert.equal(decision.remaining, 0)
  assert.equal(decision.used, 5)
  assert.equal(decision.resetAt.getTime(), at(4 * HOUR).getTime())
  assert.equal(decision.message, "Trial limit reached. You can try 5 tools in any 24 hours, and your next free use opens in about 4 hours.")
  // One use ages out of the window and a slot is back.
  assert.equal(trial.decideTrialUse("accessibility_audit_helper", rows, at(4 * HOUR + MINUTE)).allowed, true)
})

await test("trial: per-tool caps (URL auditor 1, alt text checker 2)", () => {
  const fresh = trial.decideTrialUse("url_accessibility_auditor", [], at(0))
  assert.equal(fresh.allowed, true)
  assert.equal(fresh.remaining, 1)
  assert.equal(fresh.limit, 1)

  const used = trial.decideTrialUse("url_accessibility_auditor", [usedRow("url_accessibility_auditor", at(-3 * HOUR))], at(0))
  assert.equal(used.allowed, false)
  assert.equal(used.reason, "tool_limit")
  assert.equal(used.resetAt.getTime(), at(21 * HOUR).getTime())
  assert.match(used.message, /^You have used your free scan for now\. The next one opens in about 21 hours\. Create a free account/)

  // Another tool is still open to the same visitor.
  assert.equal(trial.decideTrialUse("alt_text_generator", [usedRow("url_accessibility_auditor", at(-3 * HOUR))], at(0)).remaining, 4)

  const checker = [usedRow("alt_text_checker", at(-2 * HOUR)), usedRow("alt_text_checker", at(-HOUR))]
  assert.equal(trial.decideTrialUse("alt_text_checker", checker.slice(0, 1), at(0)).remaining, 1)
  const capped = trial.decideTrialUse("alt_text_checker", checker, at(0))
  assert.equal(capped.reason, "tool_limit")
  assert.match(capped.message, /^You have used your 2 free runs of this tool for now\. The next one opens in about 22 hours\./)
})

await test("trial: a run still in progress is reported as such, with the ten minute wait", () => {
  const decision = trial.decideTrialUse("url_accessibility_auditor", [pendingRow("url_accessibility_auditor", at(-2 * MINUTE))], at(0))
  assert.equal(decision.allowed, false)
  assert.equal(decision.reason, "in_progress")
  assert.equal(decision.resetAt.getTime(), at(8 * MINUTE).getTime())
  assert.equal(decision.message, "A free run from your connection is still in progress. If it does not finish, you can try again in about 8 minutes.")
})

await test("trial: tools that need an account are refused outright", () => {
  const decision = trial.decideTrialUse("accessibility_code_generator", [], at(0))
  assert.equal(decision.allowed, false)
  assert.equal(decision.reason, "sign_in_required")
})

await test("trial: no message mentions midnight or 'today', and none has an em dash", () => {
  const full = [-20, -10, -5, -2, -1].map((hours) => usedRow("alt_text_generator", at(hours * HOUR)))
  const messages = [
    trial.decideTrialUse("alt_text_generator", [], at(0)).message,
    trial.decideTrialUse("alt_text_generator", full.slice(0, 4), at(0)).message,
    trial.decideTrialUse("alt_text_generator", full, at(0)).message,
    trial.decideTrialUse("url_accessibility_auditor", [usedRow("url_accessibility_auditor", at(-HOUR))], at(0)).message,
    trial.decideTrialUse("alt_text_checker", [usedRow("alt_text_checker", at(-HOUR)), usedRow("alt_text_checker", at(-HOUR))], at(0)).message,
    trial.decideTrialUse("url_accessibility_auditor", [pendingRow("url_accessibility_auditor", at(-MINUTE))], at(0)).message,
    trial.decideTrialUse("accessibility_code_generator", [], at(0)).message,
  ]
  for (const message of messages) {
    assert.equal(new RegExp("midnight|today|" + String.fromCharCode(0x2014), "i").test(message), false, message)
  }
})

await test("trial: wait wording", () => {
  assert.equal(trial.describeWait(at(30_000), at(0)), "in about a minute")
  assert.equal(trial.describeWait(at(25 * MINUTE), at(0)), "in about 25 minutes")
  assert.equal(trial.describeWait(at(61 * MINUTE), at(0)), "in about an hour")
  assert.equal(trial.describeWait(at(23 * HOUR + 40 * MINUTE), at(0)), "in about 24 hours")
})

// ---------------------------------------------------------------------------
// Trial reservations against an in-memory store
// ---------------------------------------------------------------------------

type StoredTrialRow = TrialUsageRow & { id: string; ip: string; inputData?: unknown; outputData?: unknown }

function memoryTrialStore(options: { lock?: boolean } = {}) {
  const lock = options.lock !== false
  const rows: StoredTrialRow[] = []
  const queues = new Map<string, Promise<unknown>>()
  const state = { failing: false, calls: 0 }
  let nextId = 0
  const guard = () => {
    state.calls += 1
    if (state.failing) throw new Error("database is down")
  }
  const recentUsage = async (ip: string, since: Date): Promise<TrialUsageRow[]> => {
    guard()
    await tick()
    return rows.filter((row) => row.ip === ip && row.createdAt.getTime() >= since.getTime()).map((row) => ({ ...row }))
  }
  const tx: TrialStoreTx = {
    recentUsage,
    insertPending: async (row) => {
      guard()
      await tick()
      const id = `reservation-${++nextId}`
      rows.push({ id, ip: row.ip, tool: row.tool, success: false, errorMessage: PENDING, createdAt: row.now })
      return id
    },
  }
  const isPending = (row: StoredTrialRow) => !row.success && row.errorMessage === PENDING
  const store: TrialStore = {
    recentUsage,
    withVisitorLock: async <T,>(ip: string, work: (inner: TrialStoreTx) => Promise<T>): Promise<T> => {
      guard()
      if (!lock) return work(tx)
      // The advisory lock: work for one address runs strictly one after another.
      const run = (queues.get(ip) ?? Promise.resolve()).then(() => work(tx))
      queues.set(ip, run.catch(() => undefined))
      return run
    },
    complete: async (id, data) => {
      guard()
      const row = rows.find((candidate) => candidate.id === id && isPending(candidate))
      if (!row) return false
      Object.assign(row, { success: true, errorMessage: null, inputData: data.inputData, outputData: data.outputData })
      return true
    },
    release: async (id) => {
      guard()
      const index = rows.findIndex((candidate) => candidate.id === id && isPending(candidate))
      if (index === -1) return false
      rows.splice(index, 1)
      return true
    },
  }
  return { store, rows, state }
}

const visitor = (ip: string, extra: Record<string, string> = {}) => headersOf({ "x-real-ip": ip, "user-agent": "test-agent", ...extra })

await test("trial reserve: twenty parallel requests from one address get exactly five uses", async () => {
  const memory = memoryTrialStore()
  const results = await Promise.all(
    Array.from({ length: 20 }, () => trial.reserveTrialUse("alt_text_generator", { headers: visitor("203.0.113.10"), store: memory.store, now: at(0) })),
  )
  const allowed = results.filter((result) => result.allowed)
  assert.equal(allowed.length, 5)
  assert.equal(memory.rows.length, 5)
  assert.equal(allowed.map((result) => result.remaining).sort().join(","), "0,1,2,3,4")
  assert.equal(new Set(allowed.map((result) => result.reservationId)).size, 5)
  assert.equal(results.filter((result) => !result.allowed).every((result) => result.reservationId === null && result.reason === "in_progress"), true)
  assert.equal(allowed.find((result) => result.remaining === 0)?.message, "That was your last free trial use for now. It comes back in 24 hours.")
})

await test("trial reserve: control, the same requests against a store without the lock all get through", async () => {
  const memory = memoryTrialStore({ lock: false })
  const results = await Promise.all(
    Array.from({ length: 20 }, () => trial.reserveTrialUse("alt_text_generator", { headers: visitor("203.0.113.10"), store: memory.store, now: at(0) })),
  )
  assert.equal(results.filter((result) => result.allowed).length, 20)
})

await test("trial reserve: parallel URL audits from one address get exactly one scan", async () => {
  const memory = memoryTrialStore()
  const results = await Promise.all(
    Array.from({ length: 8 }, () => trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.11"), store: memory.store, now: at(0) })),
  )
  assert.equal(results.filter((result) => result.allowed).length, 1)
  assert.equal(memory.rows.length, 1)
})

await test("trial reserve: rotating cf-connecting-ip does not make a new visitor, a different real address does", async () => {
  const memory = memoryTrialStore()
  let allowed = 0
  for (let index = 0; index < 12; index += 1) {
    const result = await trial.reserveTrialUse("alt_text_generator", {
      headers: visitor("203.0.113.12", { "cf-connecting-ip": `10.9.8.${index}` }),
      store: memory.store,
      now: at(index * 1000),
    })
    if (result.allowed) {
      allowed += 1
      await trial.completeTrialUse(result.reservationId, {}, { store: memory.store })
    }
  }
  assert.equal(allowed, 5)
  assert.equal(memory.rows.every((row) => row.ip === "203.0.113.12"), true)
  const other = await trial.reserveTrialUse("alt_text_generator", { headers: visitor("203.0.113.13"), store: memory.store, now: at(60_000) })
  assert.equal(other.allowed, true)
})

await test("trial reserve: a pending row is not a successful run until it is completed", async () => {
  const memory = memoryTrialStore()
  const reservation = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.14"), store: memory.store, now: at(0) })
  assert.equal(reservation.allowed, true)
  assert.equal(reservation.remaining, 0)
  // Admin → Tools counts success = true rows only.
  assert.equal(memory.rows.filter((row) => row.success).length, 0)
  assert.equal(memory.rows[0].errorMessage, PENDING)

  const done = await trial.completeTrialUse(reservation.reservationId, { inputData: { url: "https://example.com" }, outputData: { score: 91 } }, { store: memory.store })
  assert.equal(done, true)
  assert.equal(memory.rows[0].success, true)
  assert.equal(memory.rows[0].errorMessage, null)
  assert.equal(JSON.stringify(memory.rows[0].inputData), '{"url":"https://example.com"}')
  assert.equal(JSON.stringify(memory.rows[0].outputData), '{"score":91}')
  // Completing twice changes nothing, and a completed run cannot be released.
  assert.equal(await trial.completeTrialUse(reservation.reservationId, {}, { store: memory.store }), false)
  assert.equal(await trial.releaseTrialUse(reservation.reservationId, { store: memory.store }), false)
  assert.equal(memory.rows.length, 1)

  const again = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.14"), store: memory.store, now: at(HOUR) })
  assert.equal(again.allowed, false)
  assert.equal(again.reason, "tool_limit")
})

await test("trial reserve: releasing a failed run gives the use back", async () => {
  const memory = memoryTrialStore()
  const first = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.15"), store: memory.store, now: at(0) })
  assert.equal(first.allowed, true)
  assert.equal(await trial.releaseTrialUse(first.reservationId, { store: memory.store }), true)
  assert.equal(memory.rows.length, 0)
  const second = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.15"), store: memory.store, now: at(MINUTE) })
  assert.equal(second.allowed, true)
})

await test("trial reserve: a crashed run stops counting after ten minutes", async () => {
  const memory = memoryTrialStore()
  const crashed = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.16"), store: memory.store, now: at(0) })
  assert.equal(crashed.allowed, true)
  const soon = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.16"), store: memory.store, now: at(9 * MINUTE) })
  assert.equal(soon.allowed, false)
  assert.equal(soon.reason, "in_progress")
  const later = await trial.reserveTrialUse("url_accessibility_auditor", { headers: visitor("203.0.113.16"), store: memory.store, now: at(11 * MINUTE) })
  assert.equal(later.allowed, true)
})

await test("trial reserve: a database error refuses paid and browser tools, and lets a browser-only tool through", async () => {
  const memory = memoryTrialStore()
  memory.state.failing = true
  await quietly(async () => {
    for (const tool of ["alt_text_generator", "accessibility_audit_helper", "mobile_accessibility_checker", "url_accessibility_auditor", "alt_text_checker", "heading_analyzer", "overlay_detector", "pdf_accessibility_checker", "a_tool_added_later"]) {
      const result = await trial.reserveTrialUse(tool, { headers: visitor("203.0.113.17"), store: memory.store, now: at(0) })
      assert.equal(result.allowed, false, tool)
      assert.equal(result.reason, "unavailable", tool)
      assert.equal(result.reservationId, null, tool)
      assert.equal(result.message, "Free runs are temporarily unavailable. Please sign in or try again shortly.")
    }
    const free = await trial.reserveTrialUse("contrast_checker", { headers: visitor("203.0.113.17"), store: memory.store, now: at(0) })
    assert.equal(free.allowed, true)
    assert.equal(free.reservationId, null)
    // Completing or releasing with a failing store reports false and never throws.
    assert.equal(await trial.completeTrialUse("reservation-1", {}, { store: memory.store }), false)
    assert.equal(await trial.releaseTrialUse("reservation-1", { store: memory.store }), false)
  })
  assert.equal(await trial.completeTrialUse(null), false)
  assert.equal(await trial.releaseTrialUse(undefined), false)
})

await test("trial reserve: no trustworthy address means no free use, and the store is never asked", async () => {
  const memory = memoryTrialStore()
  const result = await trial.reserveTrialUse("alt_text_generator", { headers: headersOf({ "cf-connecting-ip": "1.2.3.4" }), store: memory.store, now: at(0) })
  assert.equal(result.allowed, false)
  assert.equal(result.reason, "unverified")
  assert.equal(memory.state.calls, 0)
  const blocked = await trial.reserveTrialUse("accessibility_code_generator", { headers: visitor("203.0.113.18"), store: memory.store, now: at(0) })
  assert.equal(blocked.reason, "sign_in_required")
  assert.equal(memory.state.calls, 0)
})

// ---------------------------------------------------------------------------
// Credit prices
// ---------------------------------------------------------------------------

await test("credits: one price list, and getToolCreditCost reads it", () => {
  assert.equal(credits.TOOL_CREDIT_COSTS === credits.TOOL_CREDITS, true)
  assert.equal(credits.getToolCreditCost("url_accessibility_auditor"), 5)
  assert.equal(credits.getToolCreditCost("mobile_accessibility_checker"), 2)
  assert.equal(credits.getToolCreditCost("alt_text_generator"), 1)
  assert.equal(credits.getToolCreditCost("alt_text_checker", 3), 6)
  assert.equal(credits.getToolCreditCost("alt_text_checker", 0), 2)
  assert.equal(credits.getToolCreditCost("contrast_checker"), 0)
})

await test("credits: the tool catalog shows the same prices", () => {
  // lib/tool-catalog.ts is bundled for the browser, so it cannot import the server-side price list
  // and keeps its own number. That number must match, unless the entry carries a creditsNote that
  // says why one figure would mislead (free checks with a paid extra, for example).
  const costs: Record<string, number> = credits.TOOL_CREDIT_COSTS
  for (const item of toolCatalog as Array<{ slug: string; credits: number; creditsNote?: string }>) {
    const key = item.slug.replace(/-/g, "_")
    if (!(key in costs)) {
      assert.equal(item.credits, 0, `${item.slug} is priced in the catalog but has no entry in TOOL_CREDIT_COSTS`)
    } else if (item.creditsNote) {
      if (item.credits !== costs[key]) console.log(`     note: ${item.slug} is listed at ${item.credits} ("${item.creditsNote}"), price list says ${costs[key]}`)
    } else {
      assert.equal(item.credits, costs[key], `${item.slug}: catalog ${item.credits}, TOOL_CREDIT_COSTS ${costs[key]}`)
    }
  }
})

// ---------------------------------------------------------------------------
// Credit reservations against an in-memory store
// ---------------------------------------------------------------------------

type MemoryLedgerRow = CreditLedgerRow & { type: string; description: string }
type MemoryUsageRow = { userId: string; tool: string; creditsUsed: number; success: boolean; processingTime: number | null; inputData: unknown; outputData: unknown }

function memoryCreditStore(accounts: Record<string, { credits: number; isActive?: boolean }>) {
  const users = new Map(Object.entries(accounts).map(([id, account]) => [id, { credits: account.credits, used: 0, isActive: account.isActive !== false }]))
  const ledger: MemoryLedgerRow[] = []
  const usage: MemoryUsageRow[] = []
  const failures: Array<{ userId: unknown; tool: string; error: unknown }> = []
  const rowLocks = new Map<string, Promise<void>>()
  const state = { failing: false, now: at(0) }
  let nextId = 0

  const store: CreditStore = {
    transaction: async <T,>(work: (tx: CreditStoreTx) => Promise<T>): Promise<T> => {
      if (state.failing) throw new Error("database is down")
      const held: Array<() => void> = []
      const tx: CreditStoreTx = {
        lockUser: async (userId) => {
          // SELECT ... FOR UPDATE: wait for whoever holds the row, then hold it to the end.
          const before = rowLocks.get(userId) ?? Promise.resolve()
          let release!: () => void
          const mine = new Promise<void>((resolve) => (release = resolve))
          rowLocks.set(userId, before.then(() => mine))
          await before
          held.push(release)
          await tick()
          const user = users.get(userId)
          return user ? { credits: user.credits, isActive: user.isActive } : null
        },
        findReservation: async ({ userId, tool, idempotencyKey, since }) => {
          await tick()
          const matches = ledger.filter(
            (row) =>
              row.userId === userId &&
              row.type === "usage" &&
              row.toolUsed === tool &&
              (row.status === "pending" || row.status === "completed") &&
              row.createdAt.getTime() >= since.getTime() &&
              (row.metadata as { idempotencyKey?: string } | null)?.idempotencyKey === idempotencyKey,
          )
          return matches.length ? { ...matches[matches.length - 1] } : null
        },
        debit: async (userId, amount) => {
          await tick()
          const user = users.get(userId)
          if (!user || !user.isActive || user.credits < amount) return null
          user.credits -= amount
          user.used += amount
          return user.credits
        },
        giveBack: async (userId, amount) => {
          await tick()
          const user = users.get(userId)
          if (!user) return null
          user.credits += amount
          user.used = Math.max(0, user.used - amount)
          return user.credits
        },
        insertLedger: async (row) => {
          await tick()
          const stored: MemoryLedgerRow = {
            id: `ledger-${++nextId}`,
            userId: row.userId,
            toolUsed: row.toolUsed ?? null,
            amount: row.amount,
            balanceBefore: row.balanceBefore,
            balanceAfter: row.balanceAfter,
            status: row.status ?? "completed",
            metadata: row.metadata ?? null,
            createdAt: state.now,
            type: row.type,
            description: row.description,
          }
          ledger.push(stored)
          return { id: stored.id, createdAt: stored.createdAt }
        },
        closeReservation: async (id, status) => {
          await tick()
          const row = ledger.find((candidate) => candidate.id === id && candidate.type === "usage" && candidate.status === "pending")
          if (!row) return false
          row.status = status
          return true
        },
        insertToolUsage: async (row) => {
          await tick()
          usage.push({
            userId: row.userId,
            tool: row.tool,
            creditsUsed: row.creditsUsed,
            success: row.success ?? true,
            processingTime: row.processingTime ?? null,
            inputData: row.inputData,
            outputData: row.outputData,
          })
        },
      }
      try {
        return await work(tx)
      } finally {
        held.forEach((release) => release())
      }
    },
    staleReservations: async (userId, before, limit) => {
      if (state.failing) throw new Error("database is down")
      return ledger
        .filter(
          (row) =>
            row.userId === userId &&
            row.type === "usage" &&
            row.status === "pending" &&
            row.createdAt.getTime() < before.getTime() &&
            (row.metadata as { reservation?: boolean } | null)?.reservation === true,
        )
        .slice(0, limit)
        .map((row) => ({ ...row }))
    },
    logFailedRun: async (run) => {
      failures.push({ userId: run.userId, tool: run.tool, error: run.error })
    },
  }

  /** Moves the store's clock and returns the options that give the code under test the same time. */
  const setNow = (date: Date) => {
    state.now = date
    return { store, now: date }
  }
  return { store, users, ledger, usage, failures, state, setNow, options: () => ({ store, now: state.now }) }
}

function reserved(result: Awaited<ReturnType<typeof credits.reserveCredits>>): CreditReservation {
  if (!result.ok) throw new Error(`expected a reservation, got ${result.reason}`)
  return result.reservation
}

await test("credits reserve: takes the credits up front and writes a pending usage row", async () => {
  const memory = memoryCreditStore({ ada: { credits: 12 } })
  const result = await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor", metadata: { url: "https://example.com" } }, memory.options())
  const reservation = reserved(result)
  assert.equal(result.ok && result.replayed, false)
  assert.equal(reservation.amount, 5)
  assert.equal(reservation.balanceBefore, 12)
  assert.equal(reservation.balanceAfter, 7)
  assert.equal(reservation.status, "pending")
  assert.equal(memory.users.get("ada")?.credits, 7)
  assert.equal(memory.users.get("ada")?.used, 5)
  assert.equal(memory.ledger.length, 1)
  assert.equal(memory.ledger[0].type, "usage")
  assert.equal(memory.ledger[0].amount, -5)
  assert.equal(memory.ledger[0].status, "pending")
  assert.equal(memory.ledger[0].description, "Used 5 credits for url accessibility auditor")
  assert.equal(JSON.stringify(memory.ledger[0].metadata), '{"url":"https://example.com","reservation":true}')
  // Nothing is in tool_usage until the run is settled.
  assert.equal(memory.usage.length, 0)
})

await test("credits reserve: ten parallel requests cannot spend more than the balance", async () => {
  const memory = memoryCreditStore({ ada: { credits: 12 } })
  const results = await Promise.all(Array.from({ length: 10 }, () => credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.options())))
  assert.equal(results.filter((result) => result.ok).length, 2)
  assert.equal(results.filter((result) => !result.ok && result.reason === "insufficient_credits").length, 8)
  assert.equal(memory.users.get("ada")?.credits, 2)
  assert.equal(memory.ledger.length, 2)
})

await test("credits reserve: refusals name the reason and the balance", async () => {
  const memory = memoryCreditStore({ ada: { credits: 3 }, paused: { credits: 50, isActive: false } })
  const short = await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.options())
  assert.equal(short.ok, false)
  assert.equal(!short.ok && short.reason, "insufficient_credits")
  assert.equal(!short.ok && short.balance, 3)
  assert.equal(!short.ok && short.required, 5)
  const missing = await credits.reserveCredits({ userId: "nobody", tool: "alt_text_generator" }, memory.options())
  assert.equal(!missing.ok && missing.reason, "user_not_found")
  assert.equal(!missing.ok && missing.balance, 0)
  const inactive = await credits.reserveCredits({ userId: "paused", tool: "alt_text_generator" }, memory.options())
  assert.equal(!inactive.ok && inactive.reason, "account_inactive")
  assert.equal(memory.users.get("ada")?.credits, 3)
  assert.equal(memory.users.get("paused")?.credits, 50)
  assert.equal(memory.ledger.length, 0)
  await assert.rejects(() => credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", amount: 1.5 }, memory.options()), /whole number/)
  await assert.rejects(() => credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", amount: -1 }, memory.options()), /whole number/)
})

await test("credits idempotency: the same key within ten minutes returns the first reservation and charges once", async () => {
  const memory = memoryCreditStore({ ada: { credits: 20 } })
  const first = await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "request-1" }, memory.setNow(at(0)))
  const second = await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "  request-1 " }, memory.setNow(at(9 * MINUTE)))
  assert.equal(first.ok && first.replayed, false)
  assert.equal(second.ok && second.replayed, true)
  assert.equal(reserved(second).id, reserved(first).id)
  assert.equal(reserved(second).idempotencyKey, "request-1")
  assert.equal(memory.users.get("ada")?.credits, 19)
  assert.equal(memory.ledger.length, 1)
})

await test("credits idempotency: five parallel calls with one key charge once", async () => {
  const memory = memoryCreditStore({ ada: { credits: 20 } })
  const results = await Promise.all(Array.from({ length: 5 }, () => credits.reserveCredits({ userId: "ada", tool: "accessibility_code_generator", idempotencyKey: "double-click" }, memory.options())))
  assert.equal(results.every((result) => result.ok), true)
  assert.equal(results.filter((result) => result.ok && !result.replayed).length, 1)
  assert.equal(new Set(results.map((result) => reserved(result).id)).size, 1)
  assert.equal(memory.users.get("ada")?.credits, 18)
  assert.equal(memory.ledger.length, 1)
})

await test("credits idempotency: a new key, another tool, another user or an expired window is a new charge", async () => {
  const memory = memoryCreditStore({ ada: { credits: 20 }, grace: { credits: 20 } })
  const first = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "k" }, memory.setNow(at(0))))
  const otherKey = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "k2" }, memory.setNow(at(MINUTE))))
  const otherTool = reserved(await credits.reserveCredits({ userId: "ada", tool: "accessibility_audit_helper", idempotencyKey: "k" }, memory.setNow(at(MINUTE))))
  const otherUser = reserved(await credits.reserveCredits({ userId: "grace", tool: "alt_text_generator", idempotencyKey: "k" }, memory.setNow(at(MINUTE))))
  const noKey = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator" }, memory.setNow(at(MINUTE))))
  const expired = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "k" }, memory.setNow(at(10 * MINUTE + 1000))))
  assert.equal(new Set([first.id, otherKey.id, otherTool.id, otherUser.id, noKey.id, expired.id]).size, 6)
  assert.equal(memory.users.get("ada")?.credits, 15)
  assert.equal(memory.users.get("grace")?.credits, 19)
})

await test("credits idempotency: a refunded reservation is not replayed, so the retry is charged afresh", async () => {
  const memory = memoryCreditStore({ ada: { credits: 20 } })
  const first = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "retry" }, memory.setNow(at(0))))
  await credits.refundCredits(first, "the model did not answer", {}, memory.options())
  assert.equal(memory.users.get("ada")?.credits, 20)
  const retry = await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator", idempotencyKey: "retry" }, memory.setNow(at(MINUTE)))
  assert.equal(retry.ok && retry.replayed, false)
  assert.notEqual(reserved(retry).id, first.id)
  assert.equal(memory.users.get("ada")?.credits, 19)
})

await test("credits settle: completes the ledger row and writes the tool_usage row once", async () => {
  const memory = memoryCreditStore({ ada: { credits: 10 } })
  const reservation = reserved(await credits.reserveCredits({ userId: "ada", tool: "mobile_accessibility_checker" }, memory.options()))
  const settled = await credits.settleCredits(
    reservation,
    { success: true, processingTime: 1234.6, inputData: { url: "https://example.com" }, outputData: { score: 88 } },
    memory.options(),
  )
  assert.equal(settled.settled, true)
  assert.equal(settled.creditsUsed, 2)
  assert.equal(settled.remainingCredits, 8)
  assert.equal(memory.ledger[0].status, "completed")
  assert.equal(memory.usage.length, 1)
  assert.equal(memory.usage[0].tool, "mobile_accessibility_checker")
  assert.equal(memory.usage[0].creditsUsed, 2)
  assert.equal(memory.usage[0].success, true)
  assert.equal(memory.usage[0].processingTime, 1235)
  assert.equal(JSON.stringify(memory.usage[0].inputData), '{"url":"https://example.com"}')
  assert.equal(JSON.stringify(memory.usage[0].outputData), '{"score":88}')

  const again = await credits.settleCredits(reservation, { success: true }, memory.options())
  assert.equal(again.settled, false)
  assert.equal(memory.usage.length, 1)
  // A settled run cannot be refunded.
  const refund = await credits.refundCredits(reservation, "too late", {}, memory.options())
  assert.equal(refund.refunded, false)
  assert.equal(memory.users.get("ada")?.credits, 8)
  assert.equal(memory.failures.length, 0)
})

await test("credits settle: credits held but not used go back", async () => {
  const memory = memoryCreditStore({ ada: { credits: 20 } })
  // Alt text checker: hold eight batches, three completed.
  const reservation = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_checker", amount: credits.getToolCreditCost("alt_text_checker", 8) }, memory.options()))
  assert.equal(memory.users.get("ada")?.credits, 4)
  const settled = await credits.settleCredits(reservation, { success: true, creditsUsed: credits.getToolCreditCost("alt_text_checker", 3) }, memory.options())
  assert.equal(settled.creditsUsed, 6)
  assert.equal(settled.remainingCredits, 14)
  assert.equal(memory.users.get("ada")?.credits, 14)
  assert.equal(memory.users.get("ada")?.used, 6)
  assert.equal(memory.usage[0].creditsUsed, 6)
  assert.equal(memory.ledger.length, 2)
  assert.equal(memory.ledger[1].type, "refund")
  assert.equal(memory.ledger[1].amount, 10)
  assert.equal(memory.ledger[1].description, "Returned 10 credits not used by alt text checker")
  // Asking to settle for more than was held never charges more.
  const other = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator" }, memory.options()))
  assert.equal((await credits.settleCredits(other, { success: true, creditsUsed: 99 }, memory.options())).creditsUsed, 1)
  assert.equal(memory.users.get("ada")?.credits, 13)
})

await test("credits refund: returns the credits, records it, and logs the failed run once", async () => {
  const memory = memoryCreditStore({ ada: { credits: 10 } })
  const reservation = reserved(await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.options()))
  const failure = new Error("Navigation timeout")
  const refund = await credits.refundCredits(reservation, "the scan failed", { error: failure, inputData: { url: "https://example.com" }, processingTime: 900 }, memory.options())
  assert.equal(refund.refunded, true)
  assert.equal(refund.creditsRefunded, 5)
  assert.equal(refund.remainingCredits, 10)
  assert.equal(memory.users.get("ada")?.credits, 10)
  assert.equal(memory.users.get("ada")?.used, 0)
  assert.equal(memory.ledger[0].status, "cancelled")
  assert.equal(memory.ledger[1].type, "refund")
  assert.equal(memory.ledger[1].amount, 5)
  assert.equal(memory.ledger[1].balanceBefore, 5)
  assert.equal(memory.ledger[1].balanceAfter, 10)
  assert.equal(memory.ledger[1].description, "Returned 5 credits for url accessibility auditor (the scan failed)")
  assert.equal(memory.failures.length, 1)
  assert.equal(memory.failures[0].tool, "url_accessibility_auditor")
  assert.equal(memory.failures[0].error === failure, true)
  assert.equal(memory.usage.length, 0)

  // A second refund, or a settle after the refund, does nothing.
  const again = await credits.refundCredits(reservation, "the scan failed", {}, memory.options())
  assert.equal(again.refunded, false)
  assert.equal((await credits.settleCredits(reservation, { success: true }, memory.options())).settled, false)
  assert.equal(memory.users.get("ada")?.credits, 10)
  assert.equal(memory.ledger.length, 2)
  assert.equal(memory.failures.length, 1)
  assert.equal(memory.usage.length, 0)
})

await test("credits: a free tool reserves nothing but is still recorded", async () => {
  const memory = memoryCreditStore({ ada: { credits: 4 } })
  const result = await credits.reserveCredits({ userId: "ada", tool: "contrast_checker" }, memory.options())
  const reservation = reserved(result)
  assert.equal(reservation.id, null)
  assert.equal(reservation.amount, 0)
  assert.equal(memory.ledger.length, 0)
  const settled = await credits.settleCredits(reservation, { success: true }, memory.options())
  assert.equal(settled.settled, true)
  assert.equal(settled.creditsUsed, 0)
  assert.equal(memory.usage[0].creditsUsed, 0)
  const refund = await credits.refundCredits(reservation, "it broke", {}, memory.options())
  assert.equal(refund.refunded, false)
  assert.equal(memory.failures.length, 1)
  assert.equal(memory.users.get("ada")?.credits, 4)
})

await test("credits: a reservation left pending by a crashed run is returned after thirty minutes", async () => {
  const memory = memoryCreditStore({ ada: { credits: 5 } })
  reserved(await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.setNow(at(0))))
  assert.equal(memory.users.get("ada")?.credits, 0)
  // Too soon: the run may still be going, so the next one is refused for lack of credits.
  const soon = await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.setNow(at(29 * MINUTE)))
  assert.equal(!soon.ok && soon.reason, "insufficient_credits")
  assert.equal(await credits.refundStaleCreditReservations("ada", memory.setNow(at(29 * MINUTE))), 0)
  // After thirty minutes the credits come back and pay for the new run.
  const later = await credits.reserveCredits({ userId: "ada", tool: "url_accessibility_auditor" }, memory.setNow(at(31 * MINUTE)))
  assert.equal(later.ok, true)
  assert.equal(memory.users.get("ada")?.credits, 0)
  assert.equal(memory.ledger[0].status, "cancelled")
  assert.equal(memory.ledger[1].description, "Returned 5 credits for url accessibility auditor (the run did not finish)")
  assert.equal(memory.ledger[2].status, "pending")
  assert.equal(memory.failures.length, 1)
})

await test("credits: a database failure stops the reservation, and never escapes from a refund", async () => {
  const memory = memoryCreditStore({ ada: { credits: 10 } })
  const reservation = reserved(await credits.reserveCredits({ userId: "ada", tool: "alt_text_generator" }, memory.options()))
  memory.state.failing = true
  await quietly(async () => {
    await assert.rejects(() => credits.reserveCredits({ userId: "ada", tool: "alt_text_generator" }, memory.options()), /database is down/)
    await assert.rejects(() => credits.settleCredits(reservation, { success: true }, memory.options()), /database is down/)
    const refund = await credits.refundCredits(reservation, "the model failed", {}, memory.options())
    assert.equal(refund.refunded, false)
    assert.equal(await credits.refundStaleCreditReservations("ada", memory.options()), 0)
  })
  // Still pending, so it can be refunded once the database is back.
  memory.state.failing = false
  assert.equal(memory.ledger[0].status, "pending")
  assert.equal((await credits.refundCredits(reservation, "the model failed", {}, memory.options())).refunded, true)
  assert.equal(memory.users.get("ada")?.credits, 10)
})

// ---------------------------------------------------------------------------
// Rate limiter
// ---------------------------------------------------------------------------

const request = (values: Record<string, string>) => ({ headers: headersOf(values) })

await test("rate limit: allows up to the maximum, then answers 429 with Retry-After", async () => {
  const limiter = rateLimit.createRateLimit({ max: 3, windowMs: HOUR })
  for (let index = 0; index < 3; index += 1) assert.equal(await limiter(request({ "x-real-ip": "198.51.100.1" })), null)
  const blocked = await limiter(request({ "x-real-ip": "198.51.100.1" }))
  assert.equal(blocked?.status, 429)
  assert.equal(blocked?.headers.get("X-RateLimit-Limit"), "3")
  assert.equal(blocked?.headers.get("X-RateLimit-Remaining"), "0")
  assert.equal(Number(blocked?.headers.get("Retry-After")) > 0, true)
  const body = (await blocked?.json()) as { error: string; message: string }
  assert.equal(body.error, "Rate limit exceeded")
  assert.equal(body.message, "Too many requests. Limit: 3 per hour.")
})

await test("rate limit: the default message names the real window", async () => {
  const limiter = rateLimit.createRateLimit({ max: 1, windowMs: 15 * MINUTE })
  await limiter(request({ "x-real-ip": "198.51.100.2" }))
  const blocked = await limiter(request({ "x-real-ip": "198.51.100.2" }))
  assert.equal(((await blocked?.json()) as { message: string }).message, "Too many requests. Limit: 1 per 15 minutes.")
})

await test("rate limit: counted by the address Vercel reports, not by cf-connecting-ip", async () => {
  const limiter = rateLimit.createRateLimit({ max: 2, windowMs: HOUR })
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.3", "cf-connecting-ip": "10.0.0.1" })), null)
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.3", "cf-connecting-ip": "10.0.0.2" })), null)
  assert.equal((await limiter(request({ "x-real-ip": "198.51.100.3", "cf-connecting-ip": "10.0.0.3" })))?.status, 429)
  // Another real address has its own count.
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.4", "cf-connecting-ip": "10.0.0.1" })), null)
})

await test("rate limit: a user id follows the user across addresses and separates users on one address", async () => {
  const limiter = rateLimit.createRateLimit({ max: 2, windowMs: HOUR })
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.5" }), { userId: "user_a" }), null)
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.6" }), { userId: "user_a" }), null)
  assert.equal((await limiter(request({ "x-real-ip": "198.51.100.7" }), { userId: "user_a" }))?.status, 429)
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.5" }), { userId: "user_b" }), null)
  // Without a user id the address is the key, and it has not been used yet.
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.5" })), null)
})

await test("rate limit: the window runs out", async () => {
  const limiter = rateLimit.createRateLimit({ max: 1, windowMs: 40 })
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.8" })), null)
  assert.equal((await limiter(request({ "x-real-ip": "198.51.100.8" })))?.status, 429)
  await sleep(60)
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.8" })), null)
})

await test("rate limit: a custom keyGenerator still decides the key and now receives the context", async () => {
  const limiter = rateLimit.createRateLimit({ max: 1, windowMs: HOUR, keyGenerator: (req, context) => `custom:${context?.userId ?? req.headers.get("x-real-ip")}` })
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.9" }), { userId: "user_c" }), null)
  assert.equal((await limiter(request({ "x-real-ip": "198.51.100.10" }), { userId: "user_c" }))?.status, 429)
  assert.equal(await limiter(request({ "x-real-ip": "198.51.100.10" })), null)
})

await test("rate limit: presets have their own counters and the documented limits", async () => {
  const cases: Array<[string, () => ReturnType<typeof rateLimit.createRateLimit>, number]> = [
    ["aiToolRateLimit", rateLimit.aiToolRateLimit, 30],
    ["fetchToolRateLimit", rateLimit.fetchToolRateLimit, 30],
    ["crawlToolRateLimit", rateLimit.crawlToolRateLimit, 15],
    ["billingEventRateLimit", rateLimit.billingEventRateLimit, 60],
  ]
  for (const [name, make, max] of cases) {
    const limiter = make()
    for (let index = 0; index < max; index += 1) assert.equal(await limiter(request({ "x-real-ip": "198.51.100.20" })), null, `${name} request ${index + 1}`)
    assert.equal((await limiter(request({ "x-real-ip": "198.51.100.20" })))?.status, 429, name)
    // A second limiter from the same preset starts from zero.
    assert.equal(await make()(request({ "x-real-ip": "198.51.100.20" })), null, name)
  }
  const tight = rateLimit.crawlToolRateLimit(2)
  await tight(request({ "x-real-ip": "198.51.100.21" }), { userId: "user_d" })
  await tight(request({ "x-real-ip": "198.51.100.21" }), { userId: "user_d" })
  const blocked = await tight(request({ "x-real-ip": "198.51.100.22" }), { userId: "user_d" })
  assert.equal(blocked?.status, 429)
  assert.equal(((await blocked?.json()) as { message: string }).message, "You have run this check 2 times in the last hour. Please wait a while and try again.")
})

await test("rate limit: a counting failure lets the request through by default and blocks it when asked to", async () => {
  const brokenStore = { increment: async () => { throw new Error("counter broke") } } as never
  await quietly(async () => {
    const open = rateLimit.createRateLimit({ max: 1, windowMs: HOUR, store: brokenStore })
    assert.equal(await open(request({ "x-real-ip": "198.51.100.30" })), null)
    const closed = rateLimit.createRateLimit({ max: 1, windowMs: HOUR, store: brokenStore, onError: "block" })
    const response = await closed(request({ "x-real-ip": "198.51.100.30" }))
    assert.equal(response?.status, 503)
    assert.equal(response?.headers.get("Retry-After"), "30")
  })
})

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
