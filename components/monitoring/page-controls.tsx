"use client"

import { useEffect, useId, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertTriangle, Loader2, Pause, Play, RefreshCw, ScanLine } from "lucide-react"
import { auditNow, checkAgain, stopMonitor, updateMonitor } from "@/app/actions/page-monitor-actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { capture } from "@/lib/analytics/capture"
import { CADENCES, type Cadence } from "@/lib/monitoring/rules"
import { MONITORING_PATH, outOfReach, standing, stateOf, type MonitorReply, type PageDetail } from "@/lib/monitoring/view"
import { cn } from "@/lib/utils"
import { AllowBot } from "./allow-bot"
import { attempt } from "./attempt"
import { StateBadge } from "./parts"
import { focus, inlineLink, muted, plural, primaryButton, quietButton } from "./styles"

/** Runs a change and then reloads the page's data. The message stays when the button that caused it goes. */
function useChange() {
  const router = useRouter()
  const [refreshing, startRefresh] = useTransition()
  const [sending, setSending] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null)
  const change = async (name: string, action: () => Promise<MonitorReply>, done: string) => {
    if (sending || refreshing) return false
    setSending(name)
    setMessage(null)
    const reply = await attempt(action())
    setSending(null)
    setMessage(reply.ok ? { text: done } : { text: reply.error, bad: true })
    // After a refusal too: looking again can change why a page is out of reach.
    startRefresh(() => router.refresh())
    return reply.ok
  }
  return { change, sending, message }
}

function Message({ message }: { message: { text: string; bad?: boolean } | null }) {
  return (
    <div role="status">
      {message && <p className={cn("mt-3 text-sm font-medium leading-relaxed", message.bad ? "text-red-700 dark:text-red-300" : "text-slate-950 dark:text-white")}>{message.text}</p>}
    </div>
  )
}

/** Where the page stands, and the buttons that change it. */
export function PageControls({ detail }: { detail: PageDetail }) {
  const { page, prices, credits } = detail
  const router = useRouter()
  const { change, sending, message } = useChange()
  const standingRef = useRef<HTMLDivElement>(null)
  const state = stateOf(page)
  const paused = page.status === "paused"
  const coming = page.requested || !page.lastAuditId
  const stuck = outOfReach(page)

  // An audit that is on its way changes this page without anyone pressing anything.
  useEffect(() => {
    if (state !== "starting" && state !== "checking") return
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh()
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [state, router])

  const resume = () => change("resume", () => updateMonitor(page.id, { status: "active" }), "Monitoring is on again. The next check runs within about 15 minutes.")

  const look = () =>
    change("look", () => checkAgain(page.id), "We can open the page again. Monitoring is on, and the next check runs within about 15 minutes.").then((ok) => {
      // The button and the steps go when we get in, so focus moves to the box they were in.
      if (ok) standingRef.current?.focus()
    })

  return (
    <div className="mt-6">
      <div ref={standingRef} tabIndex={-1} className={cn("rounded-xl border p-5 focus:outline-none sm:p-6", focus, state === "needs_you" ? "border-amber-600 bg-amber-50 dark:border-amber-500 dark:bg-amber-950/30" : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50")}>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
          <div className="min-w-0 flex-1 basis-72">
            <StateBadge page={page} />
            <p className="mt-2 flex items-start gap-2 leading-relaxed text-slate-900 dark:text-slate-100">
              {state === "on" && page.problem ? <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" /> : null}
              {standing(page)}
            </p>
            {page.pauseReason === "no_credits" && <p className={cn(muted, "mt-1")}>You have {plural(credits, "credit")}. <Link href="/pricing" className={inlineLink}>Add credits</Link>, then resume. Every page that stopped for this reason starts again with it.</p>}
          </div>
          <div className="flex flex-wrap gap-3">
            {stuck && (
              <button type="button" aria-disabled={sending !== null || undefined} onClick={() => void look()} className={primaryButton}>
                {sending === "look" ? <Spinner /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />}
                {sending === "look" ? "Opening the page" : "Check again"}
              </button>
            )}
            {!paused && !stuck && (
              <button
                type="button"
                aria-disabled={coming || sending !== null || undefined}
                onClick={() => {
                  if (coming) return
                  void change("audit", () => auditNow(page.id), "Asked for. The audit runs within about 15 minutes and is charged only if it finishes.").then((ok) => ok && capture("page_monitor_audit_requested"))
                }}
                className={coming ? cn(quietButton, "text-slate-600 dark:text-slate-400") : primaryButton}
              >
                {sending === "audit" ? <Spinner /> : <ScanLine className="h-4 w-4" aria-hidden="true" />}
                {coming ? "Audit on its way" : "Audit now"}
                {!coming && <span className="font-normal">{plural(prices.audit, "credit")}</span>}
              </button>
            )}
            {!(paused && stuck) && (
              <button
                type="button"
                aria-disabled={sending !== null || undefined}
                onClick={() => void (paused ? resume() : change("pause", () => updateMonitor(page.id, { status: "paused" }), "Paused. Nothing is checked or charged until you resume."))}
                className={paused ? primaryButton : quietButton}
              >
                {sending === "pause" || sending === "resume" ? <Spinner /> : paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
                {paused ? "Resume" : "Pause"}
              </button>
            )}
          </div>
        </div>
        <Message message={message} />
        {stuck && page.blockedBy && (
          <div className="mt-5 border-t border-amber-600/40 pt-5">
            <h2 className="font-semibold text-slate-950 dark:text-white">How to let our bot in</h2>
            <p className={cn(muted, "mb-5 mt-1 text-slate-700 dark:text-slate-300")}>Change this on the site, then press Check again.</p>
            <AllowBot block={page.blockedBy} url={page.url} />
          </div>
        )}
        {stuck && !page.blockedBy && (
          <details className="mt-4">
            <summary className={cn("w-fit cursor-pointer rounded-sm py-2.5 text-sm font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300", focus)}>If the page opens for you, the site may be blocking our bot</summary>
            <div className="mt-4">
              <AllowBot block="firewall" url={page.url} level={2} />
            </div>
          </details>
        )}
      </div>
    </div>
  )
}

function Spinner() {
  return <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
}

/** How often to audit, where alerts go, and stopping for good. */
export function PageSettings({ detail }: { detail: PageDetail }) {
  const { page, email } = detail
  const id = useId()
  const router = useRouter()
  const { change, sending, message } = useChange()
  const [cadence, setCadence] = useState<Cadence>(page.cadence)
  const [stopping, setStopping] = useState(false)
  const [stopError, setStopError] = useState<string | null>(null)

  const choose = async (next: Cadence) => {
    if (sending || next === cadence) return
    const before = cadence
    setCadence(next)
    if (!(await change("cadence", () => updateMonitor(page.id, { cadence: next }), "Saved."))) setCadence(before)
  }

  const stop = async () => {
    if (stopping) return
    setStopping(true)
    setStopError(null)
    const reply = await attempt(stopMonitor(page.id))
    if (reply.ok) {
      router.push(MONITORING_PATH)
      router.refresh()
      return
    }
    setStopping(false)
    setStopError(reply.error)
  }

  return (
    <section aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">Settings</h2>
      <fieldset className="mt-3">
        <legend className="text-sm font-medium text-slate-950 dark:text-white">Full audits when the page changes</legend>
        <div className="mt-1">
          {(Object.keys(CADENCES) as Cadence[]).map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-slate-800 dark:text-slate-200">
              <input type="radio" name={`${id}-cadence`} value={key} checked={cadence === key} onChange={() => void choose(key)} className={cn("h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-300", focus)} />
              {CADENCES[key].label}
            </label>
          ))}
        </div>
      </fieldset>
      <Message message={message} />
      <dl className="mt-4 space-y-4 border-t border-slate-200 pt-4 text-sm leading-relaxed dark:border-slate-800">
        <div>
          <dt className="font-medium text-slate-950 dark:text-white">Alerts go to</dt>
          <dd className="break-all text-slate-600 dark:text-slate-400">{email ?? "Nowhere. Your account has no email address."}</dd>
        </div>
      </dl>
      <AlertDialog>
        <AlertDialogTrigger className={cn(quietButton, "mt-5 text-red-700 dark:text-red-300")}>Stop monitoring</AlertDialogTrigger>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-lg sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Stop monitoring this page?</AlertDialogTitle>
            <AlertDialogDescription className="leading-relaxed text-slate-700 dark:text-slate-300">
              We stop checking <span className="break-all font-medium text-slate-950 dark:text-white">{page.url}</span> and delete its activity log. Its audits stay in your account, in the History of the website audit tool.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div role="alert">{stopError && <p className="text-sm font-medium text-red-700 dark:text-red-300">{stopError}</p>}</div>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11">Keep monitoring</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault()
                void stop()
              }}
              aria-disabled={stopping || undefined}
              className="h-11 bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-700 dark:bg-red-700 dark:text-white dark:hover:bg-red-800"
            >
              {stopping ? "Stopping" : "Stop monitoring"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
