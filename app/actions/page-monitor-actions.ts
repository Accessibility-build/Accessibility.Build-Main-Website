"use server"

import { currentUser } from "@clerk/nextjs/server"
import { headers } from "next/headers"
import { getToolCreditCost, getUser } from "@/lib/credits"
import { isSyntheticEmail } from "@/lib/email/send"
import { changedParts, type ChangedPart, type Fingerprint } from "@/lib/monitoring/fingerprint"
import { lightCheck } from "@/lib/monitoring/light-check"
import { MAX_MONITORS, REUSE_AUDIT_MS, failingRules, isCadence, type Cadence } from "@/lib/monitoring/rules"
import * as store from "@/lib/monitoring/store"
import { MONITORING_ON } from "@/lib/monitoring/switch"
import type { MonitorReply } from "@/lib/monitoring/view"
import { fetchToolRateLimit } from "@/lib/rate-limit"
import { isScanId } from "@/lib/tools/auditor-session"
import { pageKey } from "@/lib/url-audit/compare"
import { auditsOfPage, loadAudit } from "@/lib/url-audit/store"
import { isBlockedHostname, normalizeInputUrl } from "@/lib/url-safety"

// The buttons and forms under /dashboard/monitoring. Refusals are returned, never thrown, so the
// reason reaches the page in production. Every query is limited to the signed-in account. What the
// screens show is loaded by their pages, through lib/monitoring/dashboard.ts.

const SIGN_IN = "Your session has ended. Sign in again, then try once more."
const TROUBLE = "Something went wrong on our side. Please try again."
const GONE = "That page could not be found. It may have been removed."
const BUSY = "We are checking this page right now. Try again in a few minutes."

/** Each look sends a request to someone else's site, so an account gets a limited number an hour. */
const lookLimit = fetchToolRateLimit()
const TOO_MANY = "You have checked a lot of addresses in the last hour. Wait a while, then try again."
const mayLook = async (userId: string) => (await lookLimit({ headers: await headers() }, { userId })) === null

async function account() {
  return MONITORING_ON && (await currentUser()) ? getUser() : null
}

function publicAddress(input: unknown): string | null {
  const url = normalizeInputUrl(String(input ?? "").slice(0, 2000))
  if (!url || isBlockedHostname(url.hostname)) return null
  url.hash = ""
  return url.toString()
}

/** An audit of the page from the last 7 days, which can be the starting point at no charge. */
async function startingAudit(userId: string, url: string) {
  const recent = (await auditsOfPage(userId, url)).find((row) => Date.now() - row.createdAt.getTime() < REUSE_AUDIT_MS)
  const audit = recent ? await loadAudit(userId, recent.id) : null
  return recent && audit?.extras ? { id: recent.id, at: recent.createdAt, known: failingRules(audit.findings ?? []) } : null
}

/** For the auditor's call to action: this account's monitor of a page, if it has one. */
export async function findMonitor(url: string): Promise<string | null> {
  try {
    const user = MONITORING_ON ? await currentUser() : null
    const address = publicAddress(url)
    return user && address ? ((await store.monitorOfPage(user.id, pageKey(address)))?.id ?? null) : null
  } catch (error) {
    console.error("Monitoring could not be looked up:", error)
    return null
  }
}

/** Step one: opens the page once, as the daily check will, so a site that keeps us out is found out here. Starts nothing. */
export async function prepareMonitor(input: string): Promise<MonitorReply<{ url: string; startsFrom: string | null }>> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    const url = publicAddress(input)
    if (!url) return { ok: false, error: "Enter a full public address, for example https://example.com/checkout" }
    const existing = await store.monitorOfPage(user.id, pageKey(url))
    if (existing) return { ok: false, error: "You are already monitoring that page.", monitorId: existing.id }
    if ((await store.countMonitors(user.id)) >= MAX_MONITORS) return { ok: false, error: `You can monitor up to ${MAX_MONITORS} pages. Remove one to add another.` }
    if (!(await mayLook(user.id))) return { ok: false, error: TOO_MANY }
    const [check, start] = await Promise.all([lightCheck(url, null), startingAudit(user.id, url)])
    if (!check.ok) return { ok: false, error: `We could not open that page. ${check.problem}`, block: check.block, url }
    return { ok: true, url, startsFrom: start?.at.toISOString() ?? null }
  } catch (error) {
    console.error("Monitoring could not be prepared:", error)
    return { ok: false, error: TROUBLE }
  }
}

/** Step two. The first job, within about 15 minutes, makes the first check, and the first audit unless there is a recent one to start from. */
export async function startMonitor(input: { url: string; cadence: Cadence }): Promise<MonitorReply<{ id: string }>> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    if (isSyntheticEmail(user.email)) return { ok: false, error: "Your account has no email address, so we could not alert you. Add one in your account settings first." }
    const url = publicAddress(input?.url)
    if (!url || !isCadence(input?.cadence)) return { ok: false, error: "Enter the page address again." }
    if ((await store.countMonitors(user.id)) >= MAX_MONITORS) return { ok: false, error: `You can monitor up to ${MAX_MONITORS} pages. Remove one to add another.` }

    const start = await startingAudit(user.id, url)
    const cost = getToolCreditCost(start ? "page_monitor_check" : "url_accessibility_auditor")
    if (user.credits < cost) return { ok: false, error: `${start ? "The first daily check" : "The first audit"} uses ${cost} ${cost === 1 ? "credit" : "credits"} and you have ${user.credits}. Add credits to start.` }

    const row = await store.addMonitor({
      userId: user.id,
      url,
      pageKey: pageKey(url),
      cadence: input.cadence,
      ...(start ? { lastAuditId: start.id, lastAuditAt: start.at, knownRules: start.known } : {}),
    })
    if (!row) return { ok: false, error: "You are already monitoring that page." }
    if (start) await store.logEvent(row.id, "started", { problems: start.known.length, reused: true }, start.id)
    return { ok: true, id: row.id }
  } catch (error) {
    console.error("Monitoring could not be started:", error)
    return { ok: false, error: TROUBLE }
  }
}

export async function updateMonitor(id: string, change: { cadence: Cadence } | { status: "active" | "paused" }): Promise<MonitorReply> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    const monitor = isScanId(id) ? await store.monitorOf(user.id, id) : null
    if (!monitor) return { ok: false, error: GONE }

    if ("cadence" in change) {
      if (!isCadence(change.cadence)) return { ok: false, error: TROUBLE }
      await store.changeMonitor(user.id, id, { cadence: change.cadence })
      return { ok: true }
    }
    if (change.status === "paused") {
      await store.changeMonitor(user.id, id, { status: "paused", pauseReason: "user" })
      await store.logEvent(id, "paused", { reason: "user" })
      return { ok: true }
    }
    if (change.status !== "active") return { ok: false, error: TROUBLE }
    if (monitor.status === "paused" && monitor.pauseReason === "no_credits") {
      // Enough for whatever the next turn turns out to be, so it does not stop again at once.
      const cost = getToolCreditCost("url_accessibility_auditor")
      if (user.credits < cost) return { ok: false, error: `You need at least ${cost} credits to resume and you have ${user.credits}. Add credits first.` }
      for (const page of await store.resumeAfterCredits(user.id, new Date())) await store.logEvent(page, "resumed")
      return { ok: true }
    }
    await store.changeMonitor(user.id, id, { status: "active", pauseReason: null, lastProblem: null, blockedBy: null, failures: 0, nextCheckAt: new Date() })
    await store.logEvent(id, "resumed")
    return { ok: true }
  } catch (error) {
    console.error("Monitoring could not be changed:", error)
    return { ok: false, error: TROUBLE }
  }
}

/** Looks at a page we could not check, now rather than in a few hours. Getting in turns monitoring back on. */
export async function checkAgain(id: string): Promise<MonitorReply> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    const monitor = isScanId(id) ? await store.monitorOf(user.id, id) : null
    if (!monitor) return { ok: false, error: GONE }
    if (monitor.lockedUntil && monitor.lockedUntil > new Date()) return { ok: false, error: BUSY }
    if (!(await mayLook(user.id))) return { ok: false, error: TOO_MANY }

    // Compared with nothing: a page that is simply much smaller now would otherwise never pass again.
    const check = await lightCheck(monitor.url, null)
    const now = new Date()
    if (!check.ok) {
      await store.changeMonitor(user.id, id, { lastCheckedAt: now, lastProblem: check.problem, blockedBy: check.block ?? null, ...(monitor.status === "paused" ? { pauseReason: check.block ? "blocked" : "unreachable" } : {}) })
      return { ok: false, error: `${check.block ? "Still blocked" : "Still not working"}. ${check.problem}`, block: check.block }
    }
    const before = monitor.fingerprint as Fingerprint | null
    const changed = [...new Set([...(monitor.changed as ChangedPart[]), ...(before ? changedParts(before, check.fingerprint) : [])])]
    await store.changeMonitor(user.id, id, { status: "active", pauseReason: null, lastProblem: null, blockedBy: null, failures: 0, fingerprint: check.fingerprint, changed, lastCheckedAt: now, nextCheckAt: now })
    await store.logEvent(id, "resumed", { looked: true })
    return { ok: true }
  } catch (error) {
    console.error("A page could not be looked at again:", error)
    return { ok: false, error: TROUBLE }
  }
}

/** Asks for a full audit now. The credits are taken when it runs, and only if it finishes. */
export async function auditNow(id: string): Promise<MonitorReply> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    const monitor = isScanId(id) ? await store.monitorOf(user.id, id) : null
    if (!monitor) return { ok: false, error: GONE }
    if (monitor.status !== "active") return { ok: false, error: "Monitoring is paused. Resume it first." }
    if (monitor.auditRequestedAt || !monitor.lastAuditId) return { ok: false, error: "An audit is already on its way." }
    if (monitor.pending) return { ok: false, error: "We are about to look at this page again. Ask for an audit after that." }
    const cost = getToolCreditCost("url_accessibility_auditor")
    if (user.credits < cost) return { ok: false, error: `An audit uses ${cost} credits and you have ${user.credits}. Add credits first.` }
    if (!(await store.requestAudit(user.id, id, new Date()))) return { ok: false, error: BUSY }
    return { ok: true }
  } catch (error) {
    console.error("An audit could not be requested:", error)
    return { ok: false, error: TROUBLE }
  }
}

/** Stops monitoring a page for good. Its reports move to the auditor's History. */
export async function stopMonitor(id: string): Promise<MonitorReply> {
  try {
    const user = await account()
    if (!user) return { ok: false, error: SIGN_IN }
    return isScanId(id) && (await store.removeMonitor(user.id, id)) ? { ok: true } : { ok: false, error: GONE }
  } catch (error) {
    console.error("Monitoring could not be removed:", error)
    return { ok: false, error: TROUBLE }
  }
}
