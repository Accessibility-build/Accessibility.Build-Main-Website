"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { toast } from "sonner"
import { Check, Coins, History, Loader2, RotateCcw, Search, Zap } from "lucide-react"
import { useCredits } from "@/hooks/use-credits"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UrlCheckForm } from "@/components/tools/url-check-form"
import { capture } from "@/lib/analytics/capture"
import { SCAN_HANDOFF_STORAGE_KEY } from "@/lib/free-scan"
import { getToolBySlug } from "@/lib/tool-catalog"
import {
  LAST_SCAN_STORAGE_KEY,
  SCAN_IN_FLIGHT_MS,
  parseAuditorFragment,
  parseRememberedScan,
  rememberedScanState,
  serializeRememberedScan,
  type RememberedScan,
} from "@/lib/tools/auditor-session"
import type { AuditorResult } from "@/lib/tools/free-scan-store"
import { refusalNextStep, type ToolRefusal } from "@/lib/tools/tool-refusals"
import { normalizeInputUrl } from "@/lib/url-safety"
import type { AuditHistory } from "@/lib/url-accessibility-auditor-types"
import type { AuditFinding } from "@/lib/url-audit/types"
import { formatRemainingTime, getUnlimitedAccessRemainingTime, hasUnlimitedAccess } from "@/lib/unlimited-access"
import { MONITORING_ON } from "@/lib/monitoring/switch"
import { AuditProgress } from "./audit-progress"
import { AuditChanges } from "./audit-changes"
import { AuditReport } from "./audit-report"
import { AuditHistoryList } from "./audit-history"
import { hostOf } from "./meta"
import { MonitorCta } from "./monitor-cta"

/** What an audit costs a signed-in user, from the catalogue the charge is checked against. */
const AUDIT_CREDITS = getToolBySlug("url-accessibility-auditor")?.credits ?? 5
/** How often a tab that came back mid-scan asks whether its scan has finished. */
const RESUME_POLL_MS = 5_000

type StoredScanReply = { kind: "found"; audit: AuditorResult } | { kind: "pending" } | { kind: "gone"; error: string } | { kind: "unreachable" }

/**
 * Reads a free scan back from the server by its id, or by the reference this browser sent with it
 * (GET /api/tools/url-audit-result). The id is sent to the API route, never put on the page's URL.
 */
async function fetchStoredScan(query: { scan: string } | { ref: string }): Promise<StoredScanReply> {
  try {
    const response = await fetch(`/api/tools/url-audit-result?${new URLSearchParams(query).toString()}`, { cache: "no-store" })
    const data = await response.json().catch(() => null)
    if (response.ok && data?.audit?.status === "completed") return { kind: "found", audit: data.audit as AuditorResult }
    if (data?.pending) return { kind: "pending" }
    if (response.status === 400 || response.status === 404 || response.status === 410) {
      return { kind: "gone", error: typeof data?.error === "string" ? data.error : "This scan could not be found. Please run it again." }
    }
    return { kind: "unreachable" }
  } catch {
    return { kind: "unreachable" }
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** The Audit and History tabs: an underlined bar, not a segmented control. */
export const auditorTabTrigger =
  "flex min-h-11 items-center gap-2 rounded-none border-b-2 border-transparent bg-transparent px-1 py-3 font-semibold text-slate-600 shadow-none data-[state=active]:border-teal-700 data-[state=active]:bg-transparent data-[state=active]:text-slate-900 data-[state=active]:shadow-none dark:text-slate-400 dark:data-[state=active]:border-teal-300 dark:data-[state=active]:bg-transparent dark:data-[state=active]:text-white"
export const auditorTabList = "h-auto w-full justify-start gap-6 rounded-none border-b border-slate-200 bg-transparent p-0 dark:border-slate-800"

const WHAT_WE_CHECK = [
  "axe-core WCAG 2.2 rules",
  "Keyboard Tab pass",
  "Visible focus, by screenshot",
  "Focus hidden by sticky content",
  "Reflow at 320 pixels",
  "Text spacing (1.4.12)",
  "Reduced motion",
  "Alt text, forms and link text",
]

/**
 * The URL Accessibility Auditor: start an audit, follow it, read the report, and reopen saved
 * audits. The scan itself is the server action in app/actions/url-accessibility-auditor-actions.ts.
 */
export default function UrlAuditor() {
  const { isSignedIn } = useUser()
  const { refreshCredits } = useCredits()

  const [url, setUrl] = useState("")
  const [isRunning, setIsRunning] = useState(false)
  const [runningUrl, setRunningUrl] = useState("")
  const [error, setError] = useState<string | null>(null)
  // Why the server refused to start (too few credits, free scan used), so the page can offer the next step.
  const [refusal, setRefusal] = useState<ToolRefusal | null>(null)
  const [audit, setAudit] = useState<AuditorResult | null>(null)
  const [announcement, setAnnouncement] = useState("")
  const [tab, setTab] = useState("audit")
  const [history, setHistory] = useState<AuditHistory | null>(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [unlimitedAccess, setUnlimitedAccess] = useState(false)
  const [remainingTime, setRemainingTime] = useState(0)
  // The free scan this tab ran or is running, mirrored from sessionStorage.
  const [remembered, setRemembered] = useState<RememberedScan | null>(null)
  // A stored scan being fetched ("loading"), or one that was still running when the page was left ("waiting").
  const [restoring, setRestoring] = useState<{ url: string; mode: "loading" | "waiting" } | null>(null)
  // A plain note about an earlier scan, shown under the form.
  const [notice, setNotice] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const formAreaRef = useRef<HTMLDivElement>(null)
  // The report whose arrival must not pull focus: one put back quietly after a refresh.
  const quietAuditId = useRef<string | null>(null)
  // Bumped whenever a scan, a restore or a wait starts, so an older one stops touching the page.
  const activity = useRef(0)
  // False once the component is gone, so a wait in progress stops asking the server.
  const mounted = useRef(true)
  const signedInRef = useRef(false)
  useEffect(() => {
    signedInRef.current = Boolean(isSignedIn)
  }, [isSignedIn])
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  // The same value as `remembered`, readable straight away by code that runs before the next render.
  const rememberedRef = useRef<RememberedScan | null>(null)

  /** Keeps the tab's memory of its free scan in step with sessionStorage. Null forgets it. */
  const rememberScan = useCallback((scan: RememberedScan | null) => {
    rememberedRef.current = scan
    setRemembered(scan)
    try {
      if (scan) window.sessionStorage.setItem(LAST_SCAN_STORAGE_KEY, serializeRememberedScan(scan))
      else window.sessionStorage.removeItem(LAST_SCAN_STORAGE_KEY)
    } catch {
      // Storage can be blocked. The scan still shows; it just will not survive a refresh.
    }
  }, [])

  useEffect(() => {
    const check = () => {
      const access = hasUnlimitedAccess()
      setUnlimitedAccess(access)
      if (access) setRemainingTime(getUnlimitedAccessRemainingTime())
    }
    check()
    const interval = setInterval(check, 60_000)
    return () => clearInterval(interval)
  }, [])

  const loadHistory = async () => {
    setHistoryLoading(true)
    try {
      const { getAuditHistory } = await import("@/app/actions/url-accessibility-auditor-actions")
      setHistory(await getAuditHistory())
    } catch (err) {
      console.error("Failed to load audit history:", err)
    } finally {
      setHistoryLoading(false)
    }
  }

  useEffect(() => {
    if (isSignedIn) void loadHistory()
  }, [isSignedIn])

  // Move focus to the report heading once it is on the page. Done from an effect keyed on the
  // result, because focusing straight after the await runs before React has rendered it. A report
  // put back quietly after a refresh is announced but does not take focus: nobody asked for it.
  const focusKey = audit?.status === "completed" ? audit.auditId : null
  useEffect(() => {
    if (!focusKey) return
    if (quietAuditId.current === focusKey) {
      quietAuditId.current = null
      return
    }
    headingRef.current?.focus()
  }, [focusKey])

  const startAudit = async (rawUrl: string, source: "form" | "handoff" | "recheck") => {
    const normalized = normalizeInputUrl(rawUrl)
    if (!normalized) {
      setError("Enter a full public address, for example https://example.com")
      setRefusal(null)
      return
    }
    const target = normalized.toString()
    const run = ++activity.current
    const startedAt = Date.now()
    setUrl(target)
    setRunningUrl(target)
    setIsRunning(true)
    setRestoring(null)
    setError(null)
    setRefusal(null)
    setNotice(null)
    setAudit(null)
    setTab("audit")
    setAnnouncement(`Auditing ${target}. This usually takes 30 to 60 seconds.`)
    capture("scan_started", { source, is_signed_in: Boolean(isSignedIn) })

    // An anonymous scan is the visitor's one free scan of the day, and its result exists only in
    // this request's answer. Send a random reference with it and note it in the tab first, so the
    // result can be found again if the page is refreshed or closed before the scan finishes.
    const isFreeScan = !isSignedIn && !unlimitedAccess
    const ref = isFreeScan && typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : undefined
    // What the tab remembered before this run. If the run is refused (the free scan is already
    // used, say) that earlier scan must still be there to reopen.
    const before = rememberedRef.current
    if (ref) rememberScan({ url: target, startedAt, ref })

    try {
      const { runUrlAccessibilityAudit } = await import("@/app/actions/url-accessibility-auditor-actions")
      const result = await runUrlAccessibilityAudit(target, unlimitedAccess, ref ? { clientRef: ref } : {})
      if (run !== activity.current) return

      if (result.status === "failed") {
        // Returned, not thrown: the reason reaches the page in production.
        const message = result.errorMessage || "The audit failed. Please try again."
        if (ref) rememberScan(before)
        setError(message)
        setRefusal(result.refusal ?? null)
        // A refusal is shown in its own alert, which announces itself along with the next step.
        setAnnouncement(result.refusal ? "" : `The audit failed. ${message}`)
        capture("scan_failed", { source, is_signed_in: Boolean(isSignedIn), refusal: result.refusal?.code ?? null })
        if (isSignedIn) refreshCredits()
        return
      }

      // From here the scan can be read back by its id (the reference has done its job).
      if (result.scanId) rememberScan({ url: target, startedAt, scanId: result.scanId })
      else if (ref) rememberScan(before)

      setAudit(result)
      setAnnouncement(
        `Audit complete. Score ${result.overallScore} out of 100, ${result.totalViolations ?? 0} failing rules and ${result.reviewCount ?? 0} items to review.`,
      )
      capture("scan_completed", {
        source,
        is_signed_in: Boolean(isSignedIn),
        is_preview: Boolean(result.preview),
        overall_score: result.overallScore,
        total_violations: result.totalViolations,
        review_count: result.reviewCount,
        locked_count: result.preview?.lockedCount ?? 0,
      })
      if (isSignedIn) {
        refreshCredits()
        void loadHistory()
      }
    } catch {
      if (run !== activity.current) return
      // The request itself failed (offline, or the connection dropped mid-scan). The scan may still
      // be running on the server, so the tab's note of it stays: a refresh will look for the result.
      const message = ref
        ? "The result did not arrive: the connection dropped, or the server stopped answering. If the scan finished, reloading this page will show it."
        : isSignedIn
          ? "The result did not arrive: the connection dropped, or the server stopped answering. If the audit finished it is in your History. If it did not, the credits held for it are returned the next time you start an audit, once 30 minutes have passed."
          : "The audit failed. Please try again."
      setError(message)
      setRefusal(null)
      setAnnouncement(`The audit failed. ${message}`)
      capture("scan_failed", { source, is_signed_in: Boolean(isSignedIn), refusal: null })
      if (isSignedIn) void loadHistory()
    } finally {
      if (run === activity.current) setIsRunning(false)
    }
  }

  /** Puts a stored free scan back on the page: from the emailed link, the tab's memory, or the Reopen button. */
  const restoreScan = async (scanId: string, origin: "link" | "session" | "reopen", knownUrl = "") => {
    const run = ++activity.current
    setIsRunning(false)
    setRestoring({ url: knownUrl, mode: "loading" })
    setError(null)
    setRefusal(null)
    setNotice(null)
    setTab("audit")
    if (origin !== "session") setAnnouncement("Loading your scan.")

    const reply = await fetchStoredScan({ scan: scanId })
    if (run !== activity.current || !mounted.current) return
    setRestoring(null)

    if (reply.kind === "found") {
      const restored = reply.audit
      // Back after a refresh: show it and say so, but leave focus where the browser put it.
      if (origin === "session") quietAuditId.current = restored.auditId
      rememberScan({ url: restored.url, startedAt: Date.now(), scanId })
      setUrl(restored.url)
      setAudit(restored)
      setAnnouncement(
        `Showing your scan of ${hostOf(restored.url)}. Score ${restored.overallScore} out of 100, ${restored.totalViolations ?? 0} failing rules${
          restored.preview ? `, with ${restored.preview.lockedCount} more findings locked` : ""
        }.`,
      )
      capture("scan_restored", { origin, is_preview: Boolean(restored.preview) })
      return
    }

    if (reply.kind === "unreachable") {
      // Keep the tab's note of the scan, so the Reopen button can try again.
      const message = "Your earlier scan could not be loaded just now. Check your connection and reopen it."
      if (origin === "session") setNotice(message)
      else setError(message)
      setAnnouncement(message)
      return
    }

    rememberScan(null)
    const message = reply.kind === "gone" ? reply.error : "This scan could not be found. Please run it again."
    if (origin === "session") setNotice(message)
    else setError(message)
    setAnnouncement(message)
  }

  /**
   * The page was left while a free scan was running. The scan carries on without the page, so ask
   * for its result by the reference sent with it until it arrives or the scan's time is up.
   */
  const waitForRunningScan = async (scan: RememberedScan) => {
    if (!scan.ref) return
    const run = ++activity.current
    const host = hostOf(scan.url)
    // Long after the scan's time limit there is nothing to wait for, but the scan may well have
    // finished after the page was left: it is always looked up at least once.
    const stillRunning = rememberedScanState(scan) === "in_flight"
    setUrl(scan.url)
    setRestoring({ url: scan.url, mode: stillRunning ? "waiting" : "loading" })
    setTab("audit")
    if (stillRunning) setAnnouncement(`Your scan of ${host} is still running. The result will appear here when it finishes.`)

    let unreachable = false
    for (;;) {
      const reply = await fetchStoredScan({ ref: scan.ref })
      if (run !== activity.current || !mounted.current) return
      if (signedInRef.current) {
        // A signed-in audit is saved to History, not to the free scan store: look there instead.
        rememberScan(null)
        setRestoring(null)
        setAnnouncement("")
        void loadHistory()
        return
      }
      if (reply.kind === "found") {
        const restored = reply.audit
        // Waited for on screen: treat it like a scan finishing, focus included. Found on a later
        // visit: put it back quietly.
        if (!stillRunning) quietAuditId.current = restored.auditId
        setRestoring(null)
        rememberScan({ url: restored.url, startedAt: scan.startedAt, scanId: restored.scanId ?? restored.auditId })
        setUrl(restored.url)
        setAudit(restored)
        setAnnouncement(
          stillRunning
            ? `Audit complete. Score ${restored.overallScore} out of 100, ${restored.totalViolations ?? 0} failing rules and ${restored.reviewCount ?? 0} items to review.`
            : `Showing your scan of ${hostOf(restored.url)}. Score ${restored.overallScore} out of 100, ${restored.totalViolations ?? 0} failing rules.`,
        )
        capture("scan_restored", { origin: stillRunning ? "in_flight" : "session", is_preview: Boolean(restored.preview) })
        return
      }
      unreachable = reply.kind === "unreachable"
      if (Date.now() - scan.startedAt > SCAN_IN_FLIGHT_MS) break
      await sleep(RESUME_POLL_MS)
      if (run !== activity.current || !mounted.current) return
    }

    setRestoring(null)
    if (unreachable) {
      // Nothing was learned, so the tab keeps its note: reloading the page looks again.
      const message = `Your scan of ${host} could not be looked up just now. Check your connection and reload this page.`
      setNotice(message)
      setAnnouncement(message)
      return
    }

    // It never reported back, so it failed. A failed scan gives the free scan back.
    rememberScan(null)
    const message = `The scan of ${host} that was running when this page was closed did not finish, so it has not used your free scan. You can run it again.`
    setNotice(message)
    setAnnouncement(message)
  }

  // Frees the form while a left-behind scan is still running. The tab keeps its note of the scan,
  // so reloading the page looks for the result again.
  const stopWaiting = () => {
    activity.current += 1
    setRestoring(null)
    const message = "Stopped waiting. If that scan finishes, reloading this page will show it."
    setNotice(message)
    setAnnouncement(message)
    requestAnimationFrame(() => formAreaRef.current?.querySelector<HTMLInputElement>("input")?.focus())
  }

  // What to do when the page opens, in order:
  //  1. A link to a stored scan (#scan=<id>, from the email sent after an unlock): show that scan.
  //     The id is then taken off the address bar; the tab remembers it instead.
  //  2. A URL handed over by another tool page through sessionStorage: the visitor already pressed
  //     "scan" there, so start straight away.
  //  3. A free scan this tab ran or was running before a refresh: put it back, or wait for it.
  // The ref stops React's development double-invoke from spending the one free scan twice.
  const openedOnce = useRef(false)
  useEffect(() => {
    if (openedOnce.current) return
    openedOnce.current = true

    // Read the tab's memory first, whatever happens next: a handed-over scan that is refused must
    // not wipe the earlier scan it would have replaced.
    let scan: RememberedScan | null = null
    try {
      const stored = window.sessionStorage.getItem(LAST_SCAN_STORAGE_KEY)
      scan = parseRememberedScan(stored)
      if (!scan && stored) window.sessionStorage.removeItem(LAST_SCAN_STORAGE_KEY)
    } catch {
      // Storage can be blocked; the form still works.
    }
    if (scan) {
      rememberedRef.current = scan
      setRemembered(scan)
    }

    const fragment = parseAuditorFragment(window.location.hash)
    if (fragment?.kind === "scan") {
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)
      void restoreScan(fragment.scanId, "link")
      return
    }

    let handedOver: string | null = null
    try {
      handedOver = window.sessionStorage.getItem(SCAN_HANDOFF_STORAGE_KEY)
      if (handedOver) window.sessionStorage.removeItem(SCAN_HANDOFF_STORAGE_KEY)
    } catch {
      // Storage blocked: nothing was handed over.
    }
    if (handedOver) {
      void startAudit(handedOver, "handoff")
      return
    }

    if (!scan) return
    if (scan.scanId) void restoreScan(scan.scanId, "session", scan.url)
    // Still running, or left long enough ago that it has finished or failed: either way the
    // server is asked, so a scan that completed after the page was closed is not thrown away.
    else void waitForRunningScan(scan)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // #history opens the History tab (the dashboard links to it). A new #scan= link pasted into an
  // open tab shows that scan. History exists only for signed-in users, so this waits for sign-in
  // to be known.
  useEffect(() => {
    const apply = () => {
      const fragment = parseAuditorFragment(window.location.hash)
      if (fragment?.kind === "history" && isSignedIn) setTab("history")
    }
    const onHashChange = () => {
      const fragment = parseAuditorFragment(window.location.hash)
      if (fragment?.kind === "scan") {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search)
        void restoreScan(fragment.scanId, "link")
      } else apply()
    }
    apply()
    window.addEventListener("hashchange", onHashChange)
    return () => window.removeEventListener("hashchange", onHashChange)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSignedIn])

  const openFromHistory = async (auditId: string) => {
    try {
      const { getAudit } = await import("@/app/actions/url-accessibility-auditor-actions")
      const saved = await getAudit(auditId)
      if (!saved) {
        toast.error("That audit could not be found.")
        return
      }
      setError(null)
      setRefusal(null)
      setNotice(null)
      setAudit(saved)
      setTab("audit")
    } catch (err) {
      console.error("Failed to load audit:", err)
      toast.error("The audit could not be opened.")
    }
  }

  const loadChanges = async (auditId: string) => {
    const { getAuditChanges } = await import("@/app/actions/url-accessibility-auditor-actions")
    return getAuditChanges(auditId)
  }

  /** Shown on every "Check again" button, because pressing one starts a run that can be charged. */
  const recheckCost = unlimitedAccess ? null : `${AUDIT_CREDITS} credits`
  const checkAgain = (pageUrl: string) => {
    if (!isRunning) void startAudit(pageUrl, "recheck")
    // The button leaves the page with the report or the tab, so focus goes to the address field.
    requestAnimationFrame(() => formAreaRef.current?.querySelector<HTMLInputElement>("input")?.focus())
  }

  /**
   * Deletes a saved audit for good. Only the History list calls this, after its confirmation
   * dialog. Resolves to whether the audit is gone, so the list knows where to send focus.
   */
  const deleteById = async (auditId: string, label: string): Promise<boolean> => {
    try {
      const { deleteAudit } = await import("@/app/actions/url-accessibility-auditor-actions")
      const outcome = await deleteAudit(auditId)
      if (!outcome.success) {
        const message = outcome.error || "The audit could not be deleted."
        toast.error(message)
        setAnnouncement(message)
        return false
      }
      if (audit?.auditId === auditId) setAudit(null)
      void loadHistory()
      toast.success("Audit deleted")
      setAnnouncement(`The audit of ${label} was deleted.`)
      return true
    } catch {
      toast.error("The audit could not be deleted.")
      setAnnouncement("The audit could not be deleted.")
      return false
    }
  }

  // Closing a report never deletes anything: a saved audit stays in History, and a free scan can be
  // reopened from the button under the form. The Close button leaves the page with the report, so
  // focus goes to the address field instead of being dropped.
  const closeCurrent = () => {
    if (!audit) return
    const closed = audit
    setAudit(null)
    setAnnouncement(
      closed.preview || closed.scanId
        ? `Closed the scan of ${hostOf(closed.url)}. You can reopen it from the button under the address field.`
        : isSignedIn
          ? `Closed the audit of ${hostOf(closed.url)}. It is still in your History.`
          : `Closed the audit of ${hostOf(closed.url)}.`,
    )
    requestAnimationFrame(() => formAreaRef.current?.querySelector<HTMLInputElement>("input")?.focus())
  }

  const onUnlocked = (findings: AuditFinding[], emailed?: string | null) => {
    setAudit((current) => (current ? { ...current, findings, preview: undefined } : current))
    const sent = emailed ? ` A link back to this report is on its way to ${emailed}.` : ""
    setAnnouncement(`All ${findings.length} findings are now shown.${sent}`)
    toast.success(emailed ? `All findings unlocked. A link to this report is on its way to ${emailed}.` : "All findings unlocked.")
    // The unlock form, which had focus, has just left the page: put focus on the findings it revealed.
    requestAnimationFrame(() => document.getElementById("audit-findings-title")?.focus())
  }

  const nextStep = refusal ? refusalNextStep(refusal) : null
  const canReopen = Boolean(remembered?.scanId) && !audit && !isRunning && !restoring

  const formHelp = isSignedIn ? (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Coins className="h-3.5 w-3.5" aria-hidden="true" />
      {unlimitedAccess
        ? "Unlimited access: no credits are used."
        : `${AUDIT_CREDITS} credits per audit, charged only when the audit finishes. Saved to your history.`}
    </span>
  ) : (
    <>
      One free scan a day without an account: the score, every check and the three most severe findings.{" "}
      <Link href="/sign-up" className="font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300">
        Create a free account
      </Link>{" "}
      for 100 credits and full results, or{" "}
      <Link href="/sign-in" className="font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300">
        sign in
      </Link>
      .
    </>
  )

  const refusalTitle = !refusal
    ? ""
    : refusal.code === "insufficient_credits"
      ? "You need more credits for this audit"
      : refusal.code === "free_use_spent"
        ? refusal.reason === "in_progress"
          ? "A scan from your connection is still running"
          : refusal.reason === "sign_in_required"
            ? "This needs an account"
            : "Your free scan is used for now"
        : refusal.code === "account"
          ? "There is a problem with your account"
          : "The audit did not start"

  const quietButton =
    "inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 dark:focus-visible:ring-offset-slate-950"

  const workspace = (
    <div className="space-y-8">
      <div ref={formAreaRef} className="space-y-3">
        <UrlCheckForm
          // Unboxed here: the page is the frame. The other URL tools keep the card.
          className="rounded-none border-0 bg-transparent p-0 shadow-none sm:p-0 dark:bg-transparent"
          value={url}
          onChange={setUrl}
          onSubmit={() => {
            if (url.trim()) void startAudit(url, "form")
            else {
              setRefusal(null)
              setError("Enter the address of the page to audit.")
            }
          }}
          loading={isRunning || restoring !== null}
          submitLabel={isSignedIn ? "Audit this page" : "Run my free audit"}
          loadingLabel={restoring?.mode === "loading" ? "Loading" : "Auditing"}
          label="Page address"
          help={formHelp}
          // A refusal is not a mistake in the address, so it gets its own panel with the next step.
          error={refusal ? null : error}
        />

        {/* A refusal with a way forward: what happened, the numbers, and a real link. */}
        {refusal && error && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100 sm:p-5"
          >
            <p className="text-base font-semibold">{refusalTitle}</p>
            <p className="mt-1">{error}</p>
            {nextStep && (
              <>
                {refusal.code !== "free_use_spent" && <p className="mt-1">{nextStep.detail}</p>}
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Link
                    href={nextStep.href}
                    className="inline-flex h-10 items-center rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
                  >
                    {nextStep.label}
                  </Link>
                  {refusal.code === "insufficient_credits" && (history?.audits.length ?? 0) > 0 && (
                    <span>Audits you have already run reopen from History at no cost.</span>
                  )}
                  {refusal.code === "free_use_spent" && refusal.reason !== "sign_in_required" && (
                    <Link href="/sign-in" className="font-semibold underline underline-offset-2 hover:decoration-2">
                      Sign in to an existing account
                    </Link>
                  )}
                </p>
              </>
            )}
          </div>
        )}

        {notice && (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            {notice}
          </p>
        )}

        {/* A closed free scan is not gone: it reopens from here for as long as the tab is open. */}
        {canReopen && remembered?.scanId && (
          <p>
            <button type="button" onClick={() => void restoreScan(remembered.scanId as string, "reopen", remembered.url)} className={quietButton}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reopen your scan of {hostOf(remembered.url)}
            </button>
          </p>
        )}
      </div>

      {isRunning && <AuditProgress url={runningUrl} />}

      {/* Progress is announced from the status region at the top of the page. */}
      {!isRunning && restoring && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
          <h2 className="font-serif text-xl font-semibold text-slate-900 dark:text-white">
            {restoring.mode === "waiting" ? `Still auditing ${hostOf(restoring.url)}` : "Loading your scan"}
          </h2>
          <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
            <Loader2 className="mt-1 h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            {restoring.mode === "waiting"
              ? "The scan kept running after this page was reloaded. Its result will appear here when it finishes, usually within a minute. Keep this tab open."
              : "Fetching the saved result."}
          </p>
          {restoring.mode === "waiting" && (
            <p className="mt-4">
              <button type="button" onClick={stopWaiting} className={quietButton}>
                Stop waiting
              </button>
            </p>
          )}
        </div>
      )}

      {!isRunning && !restoring && audit?.status === "completed" && (
        <>
          <AuditReport
            ref={headingRef}
            audit={audit}
            // A saved audit stays in History and a stored free scan reopens from the button above, so
            // those close. Only a result that exists nowhere else is "cleared".
            closeLabel={isSignedIn || audit.scanId ? "Close" : "Clear result"}
            onClose={closeCurrent}
            onUnlocked={onUnlocked}
            changes={
              isSignedIn && !audit.scanId && audit.auditId ? (
                <AuditChanges
                  key={audit.auditId}
                  auditId={audit.auditId}
                  load={loadChanges}
                  onOpen={openFromHistory}
                  checkAgain={{ onClick: () => checkAgain(audit.url), cost: recheckCost }}
                />
              ) : undefined
            }
          />
          {/* The only mention of monitoring here. It has its own area under /dashboard/monitoring. */}
          {MONITORING_ON && <MonitorCta key={audit.url} url={audit.url} signedIn={Boolean(isSignedIn)} />}
        </>
      )}
    </div>
  )

  return (
    <div className="container-wide py-10 sm:py-14">
      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {unlimitedAccess && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
          <span className="flex items-center gap-2 font-medium">
            <Zap className="h-4 w-4" aria-hidden="true" />
            Unlimited access is on. Expires in {formatRemainingTime(remainingTime)}.
          </span>
          <Link href="/unlimitedaccess" className="font-medium underline underline-offset-2">
            Manage access
          </Link>
        </div>
      )}

      {/* One grid: on wide screens the checks sit beside the title; on phones they move below the
          tool, so the address field comes straight after the introduction. They hold nothing
          focusable, so the reading order is unaffected. */}
      <div className="grid gap-x-12 lg:grid-cols-12">
        <header className="lg:col-span-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-800 dark:text-teal-300">WCAG 2.2 page audit</p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl">URL Accessibility Auditor</h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-700 dark:text-slate-300">
            Most scanners stop at axe-core. This one also presses Tab through your page, narrows it to a phone&apos;s width, stretches the text spacing and checks patterns axe-core skips, then maps every result to WCAG 2.2 and tells you what is left to test by hand.
          </p>
        </header>
        <div className="order-last mt-12 border-t border-slate-200 pt-6 dark:border-slate-800 lg:order-none lg:col-span-4 lg:mt-0 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <p id="audit-checks-heading" className="text-sm font-semibold text-slate-900 dark:text-white">What the audit checks</p>
          <ul aria-labelledby="audit-checks-heading" className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-slate-700 dark:text-slate-300 lg:grid lg:grid-cols-1 lg:gap-y-2">
            {WHAT_WE_CHECK.map((item) => (
              <li key={item} className="flex items-start gap-1.5 lg:gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      {/* id="history": a link to #history scrolls here, and the effect above opens the History tab. */}
      <div id="history" className="mt-10 scroll-mt-28 lg:col-span-12 lg:mt-12">
        {isSignedIn ? (
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className={auditorTabList}>
              <TabsTrigger value="audit" className={auditorTabTrigger}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Audit
              </TabsTrigger>
              <TabsTrigger value="history" className={auditorTabTrigger}>
                <History className="h-4 w-4" aria-hidden="true" />
                History
                {history ? <span className="tabular-nums text-slate-600 dark:text-slate-400">{history.audits.length}</span> : null}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="audit" className="mt-8">
              {workspace}
            </TabsContent>
            <TabsContent value="history" className="mt-8">
              <AuditHistoryList history={history} loading={historyLoading} onOpen={openFromHistory} onDelete={deleteById} onStartAudit={() => setTab("audit")} onCheckAgain={checkAgain} checkCost={recheckCost} busy={isRunning} />
            </TabsContent>
          </Tabs>
        ) : (
          workspace
        )}
      </div>
      </div>
    </div>
  )
}
