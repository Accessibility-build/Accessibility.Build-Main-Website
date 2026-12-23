import "server-only"
import { eq } from "drizzle-orm"
import { db, users } from "@/lib/db"
import { getToolCreditCost, refundCredits, reserveCredits, settleCredits, type CreditReservation } from "@/lib/credits"
import { sendMonitorAlert, sendMonitorCreditsLow, sendMonitorPaused } from "@/lib/email/service"
import { PublicUrlError } from "@/lib/public-url"
import { runAudit, type AuditRun } from "@/lib/url-audit/run"
import { friendlyScanError, insertAudit, loadAudit, snapshotOf } from "@/lib/url-audit/store"
import { lightCheck } from "./light-check"
import { CheckError, takeTurn, type Monitor, type MonitorDeps, type TurnResult } from "./process"
import { WARN_AGAIN_AFTER_MS, weekOfCredits } from "./rules"
import { claimDue, finishTurn, logEvent, pauseOthers, runningCadences, toMonitor, warnedOfLowCreditsSince } from "./store"

const TOOL = "url_accessibility_auditor" as const
const CHECK = "page_monitor_check" as const
/** The browser work of one audit stops itself by here. */
const AUDIT_BUDGET_MS = 88_000
/** An audit starts only with this much of the job left: the audit, launching Chrome, and saving. */
const NEEDED_FOR_AUDIT_MS = 125_000
/** Below this even a light check might be cut off. */
const NEEDED_FOR_ANYTHING_MS = 40_000

const contact = async (userId: string) => (await db.select({ email: users.email, firstName: users.firstName, credits: users.credits }).from(users).where(eq(users.id, userId)).limit(1))[0]

/** What an account with few credits left is told. True when the message went out, or never can. */
type SendLow = (monitor: Monitor, low: { credits: number; week: number; pages: number }) => Promise<boolean>

const sendLow: SendLow = async (monitor, low) => {
  const user = await contact(monitor.userId)
  if (!user) return true
  const sent = await sendMonitorCreditsLow({ to: user.email, firstName: user.firstName, userId: monitor.userId, ...low })
  return sent.success || Boolean(sent.skipped)
}

/** After a turn that was charged: says so, once a week at most, when what is left might not last another week. */
async function warnIfLow(monitor: Monitor, send: SendLow): Promise<void> {
  const now = new Date()
  const [user, cadences] = await Promise.all([contact(monitor.userId), runningCadences(monitor.userId)])
  const week = weekOfCredits(cadences, { check: getToolCreditCost(CHECK), audit: getToolCreditCost(TOOL) })
  if (!user || user.credits >= week) return
  if (await warnedOfLowCreditsSince(monitor.userId, new Date(now.getTime() - WARN_AGAIN_AFTER_MS))) return
  if (await send(monitor, { credits: user.credits, week, pages: cadences.length })) await logEvent(monitor.id, "credits_low", { credits: user.credits })
}

/** The real outside world for one page's turn (see MonitorDeps). */
function depsFor(deadline: number): MonitorDeps {
  let held: CreditReservation | null = null
  let started = new Date()

  return {
    now: () => new Date(),
    canAudit: () => deadline - Date.now() >= NEEDED_FOR_AUDIT_MS,
    lightCheck,
    payCheck: async (monitor) => {
      const about = { url: monitor.url, monitorId: monitor.id }
      const reserved = await reserveCredits({ userId: monitor.userId, tool: CHECK, metadata: about })
      if (!reserved.ok) return false
      // A hold that is never settled goes back to the account by itself, so this is not worth failing the check for.
      await settleCredits(reserved.reservation, { success: true, inputData: about }).catch((error) => console.error("Monitoring could not settle a daily check:", error))
      return true
    },
    hold: async (monitor) => {
      const reserved = await reserveCredits({ userId: monitor.userId, tool: TOOL, amount: getToolCreditCost(TOOL), metadata: { url: monitor.url, monitorId: monitor.id } })
      if (!reserved.ok) return null
      held = reserved.reservation
      return {
        refund: async (reason) => {
          if (held) await refundCredits(held, reason, { error: reason, inputData: { url: monitor.url, monitorId: monitor.id } })
          held = null
        },
      }
    },
    audit: async (url) => {
      started = new Date()
      try {
        return await runAudit(new URL(url), { deadline: Date.now() + AUDIT_BUDGET_MS, robots: "scheduled" })
      } catch (error) {
        console.error("Monitoring audit failed:", error)
        throw new CheckError(friendlyScanError(error), error instanceof PublicUrlError ? error.block : undefined)
      }
    },
    loadAudit: async (monitor, auditId) => {
      const audit = await loadAudit(monitor.userId, auditId)
      return audit ? snapshotOf(audit) : null
    },
    save: async (monitor, run) => {
      const finished = new Date()
      let auditId: string
      try {
        auditId = await db.transaction((tx) => insertAudit(tx, { userId: monitor.userId, url: monitor.url, run: run as AuditRun, creditsUsed: held?.amount ?? 0, startedAt: started, finishedAt: finished }))
      } catch (error) {
        // Nothing was delivered, so nothing is charged.
        if (held) await refundCredits(held, "the audit could not be saved", { error, inputData: { url: monitor.url, monitorId: monitor.id } })
        held = null
        throw error
      }
      if (held) {
        await settleCredits(held, {
          success: true,
          processingTime: finished.getTime() - started.getTime(),
          inputData: { url: monitor.url, monitorId: monitor.id },
          outputData: { auditId },
        }).catch((error) => console.error("Monitoring could not settle its credit hold:", error))
        held = null
      }
      return auditId
    },
    sendAlert: async (monitor, alert) => {
      const user = await contact(monitor.userId)
      if (!user) return true
      const sent = await sendMonitorAlert({ to: user.email, firstName: user.firstName, url: monitor.url, monitorId: monitor.id, auditId: alert.auditId, problems: alert.items })
      return sent.success || Boolean(sent.skipped)
    },
    pauseOthers: async (monitor) => {
      const ids = await pauseOthers(monitor.userId, monitor.id)
      for (const id of ids) await logEvent(id, "paused", { reason: "no_credits" })
      return ids.length
    },
    sendPaused: async (monitor, reason, failure, others) => {
      const user = await contact(monitor.userId)
      if (user) await sendMonitorPaused({ to: user.email, firstName: user.firstName, url: monitor.url, monitorId: monitor.id, reason, problem: failure?.problem ?? null, block: failure?.block ?? null, others })
    },
    log: (monitor, kind, detail, auditId) => logEvent(monitor.id, kind, detail, auditId),
  }
}

export interface JobReport {
  handled: number
  outcomes: Partial<Record<TurnResult["outcome"] | "error", number>>
}

/**
 * Works through due pages one at a time until the time is nearly up or nothing is due.
 * `overrides` lets the database test stand in for the network and email.
 */
export async function runMonitoringJob(deadline: number, overrides: Partial<MonitorDeps> & { sendLow?: SendLow } = {}): Promise<JobReport> {
  const report: JobReport = { handled: 0, outcomes: {} }
  const note = (outcome: TurnResult["outcome"] | "error") => {
    report.handled += 1
    report.outcomes[outcome] = (report.outcomes[outcome] ?? 0) + 1
  }

  while (deadline - Date.now() > NEEDED_FOR_ANYTHING_MS) {
    const row = await claimDue(new Date())
    if (!row) break
    const monitor: Monitor = toMonitor(row)
    try {
      const { patch, outcome } = await takeTurn(monitor, { ...depsFor(deadline), ...overrides })
      await finishTurn(row.id, patch)
      note(outcome)
      // The page is done, so trouble with this email must not count as trouble with the page.
      if (outcome === "quiet" || outcome === "audited" || outcome === "waiting") {
        await warnIfLow(monitor, overrides.sendLow ?? sendLow).catch((error) => console.error("Low credits could not be checked:", error))
      }
      // Something needs an audit there is no time for. The next job starts with it.
      if (outcome === "deferred") break
    } catch (error) {
      // One bad page must not stop the rest, and must not be retried in a tight loop.
      console.error(`Monitoring turn failed for ${row.id}:`, error)
      note("error")
      await finishTurn(row.id, { nextCheckAt: new Date(Date.now() + 60 * 60 * 1000) }).catch(() => {})
    }
  }
  return report
}
