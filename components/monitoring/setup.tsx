"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Loader2 } from "lucide-react"
import { prepareMonitor, startMonitor } from "@/app/actions/page-monitor-actions"
import { Input } from "@/components/ui/input"
import { capture } from "@/lib/analytics/capture"
import type { BlockKind } from "@/lib/bot/allow"
import { CADENCES, costSentence, monthSentence, type Cadence, type Prices } from "@/lib/monitoring/rules"
import { MONITORING_PATH, monitorPath } from "@/lib/monitoring/view"
import { MONITOR_HANDOFF_STORAGE_KEY } from "@/lib/tools/auditor-session"
import { cn } from "@/lib/utils"
import { AllowBot } from "./allow-bot"
import { attempt } from "./attempt"
import { Screen, Trail } from "./parts"
import { card, focus, inlineLink, muted, plural, primaryButton, quietButton } from "./styles"
import { When } from "./when"

interface Chosen {
  url: string
  /** A recent audit that monitoring can start from, so the first one is not charged. */
  startsFrom: string | null
}

/** /dashboard/monitoring/new: the page, how often, start. A site that keeps our bot out is found at the first step. */
export function MonitorSetup({ credits, prices, email }: { credits: number; prices: Prices; email: string | null }) {
  const id = useId()
  const router = useRouter()
  const [url, setUrl] = useState("")
  const [chosen, setChosen] = useState<Chosen | null>(null)
  const [cadence, setCadence] = useState<Cadence>("weekly")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<{ text: string; monitorId?: string; block?: BlockKind; url?: string } | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const oftenRef = useRef<HTMLHeadingElement>(null)

  // The auditor's report hands its page over here. Read once, then forgotten.
  useEffect(() => {
    try {
      const handed = window.sessionStorage.getItem(MONITOR_HANDOFF_STORAGE_KEY)
      window.sessionStorage.removeItem(MONITOR_HANDOFF_STORAGE_KEY)
      if (handed) {
        setUrl((typed) => typed || handed)
        capture("page_monitor_cta_followed")
      }
    } catch {
      // Storage blocked: the field stays empty.
    }
  }, [])

  const choose = async () => {
    if (busy) return
    setBusy(true)
    setError(null)
    const reply = await attempt(prepareMonitor(url))
    setBusy(false)
    if (!reply.ok) {
      setError({ text: reply.error, monitorId: reply.monitorId, block: reply.block, url: reply.url })
      inputRef.current?.focus()
      return
    }
    setUrl(reply.url)
    setChosen({ url: reply.url, startsFrom: reply.startsFrom })
    requestAnimationFrame(() => oftenRef.current?.focus())
  }

  const start = async () => {
    if (busy || !chosen) return
    setBusy(true)
    setStartError(null)
    const reply = await attempt(startMonitor({ url: chosen.url, cadence }))
    if (!reply.ok) {
      setBusy(false)
      setStartError(reply.error)
      return
    }
    capture("page_monitor_started", { cadence })
    router.push(monitorPath(reply.id))
  }

  const short = Boolean(chosen && credits < (chosen.startsFrom ? prices.check : prices.audit))

  return (
    <Screen>
      <Trail items={[{ label: "Page monitoring", href: MONITORING_PATH }]} />
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">Monitor a page</h1>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ol role="list" className="min-w-0 space-y-4">
          <Step number={1} title="Page address" done={Boolean(chosen)} on>
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault()
                if (!chosen) void choose()
              }}
            >
              <label htmlFor={`${id}-url`} className="block text-sm font-medium text-slate-950 dark:text-white">Which page should we check?</label>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row">
                <Input
                  ref={inputRef}
                  id={`${id}-url`}
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  spellCheck={false}
                  placeholder="https://example.com/checkout"
                  value={url}
                  readOnly={Boolean(chosen)}
                  onChange={(event) => {
                    setUrl(event.target.value)
                    setError(null)
                  }}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${id}-error` : `${id}-hint`}
                  className="h-11 border-slate-400 bg-white text-base read-only:bg-slate-50 dark:border-slate-600 dark:bg-slate-950 dark:read-only:bg-slate-900 sm:flex-1"
                />
                {chosen ? (
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => {
                      setChosen(null)
                      setStartError(null)
                      requestAnimationFrame(() => inputRef.current?.focus())
                    }}
                  >
                    Change<span className="sr-only"> the page address</span>
                  </button>
                ) : (
                  <button type="submit" className={primaryButton} aria-disabled={busy || undefined}>
                    {busy && <Spinner />}
                    {busy ? "Opening the page" : error?.block ? "Check again" : "Continue"}
                  </button>
                )}
              </div>
              {!error && !chosen && <p id={`${id}-hint`} className={cn(muted, "mt-3")}>Any public page. We open it once now, to be sure the site lets us in.</p>}
              <div role="alert">
                {error && (
                  <p id={`${id}-error`} className="mt-3 text-sm font-medium text-red-700 dark:text-red-300">
                    {error.text}
                    {error.monitorId && <> <Link href={monitorPath(error.monitorId)} className={inlineLink}>Open it</Link></>}
                  </p>
                )}
              </div>
            </form>
            {error?.block && error.url && (
              <div className="mt-6 border-t border-slate-200 pt-6 dark:border-slate-800">
                <h3 className="font-semibold text-slate-950 dark:text-white">How to let our bot in</h3>
                <p className={cn(muted, "mb-5 mt-1")}>Change this on the site, then press Check again above.</p>
                <AllowBot block={error.block} url={error.url} level={4} />
              </div>
            )}
          </Step>

          <Step number={2} title="How often to audit" on={Boolean(chosen)} headingRef={oftenRef}>
            {chosen && (
              <>
                <fieldset>
                  <legend className={muted}>When the page changes, run a full audit:</legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {(Object.keys(CADENCES) as Cadence[]).map((key) => (
                      <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-950 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50 dark:border-slate-700 dark:text-white dark:has-[:checked]:border-blue-300 dark:has-[:checked]:bg-blue-950/40">
                        <input type="radio" name={`${id}-cadence`} value={key} checked={cadence === key} onChange={() => setCadence(key)} className={cn("h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-300", focus)} />
                        {CADENCES[key].label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <p className={cn(muted, "mt-4 max-w-3xl")}>
                  {chosen.startsFrom ? (
                    <>We start from your audit of <When at={chosen.startsFrom} day />, so you do not pay for a first one. The first daily check runs within about 15 minutes.</>
                  ) : (
                    `The first audit runs within about 15 minutes and uses ${prices.audit} credits.`
                  )}{" "}
                  {email ? <>Alerts go to <span className="break-all font-medium text-slate-950 dark:text-white">{email}</span>.</> : null}
                </p>
                <button type="button" onClick={() => void start()} aria-disabled={busy || undefined} className={cn(primaryButton, "mt-5")}>
                  {busy && <Spinner />}
                  {busy ? "Starting" : "Start monitoring"}
                </button>
                {short && <p className={cn(muted, "mt-3")}>You have {plural(credits, "credit")}. <Link href="/pricing" className={inlineLink}>Add credits</Link> first.</p>}
                <div role="alert">{startError && <p className="mt-3 text-sm font-medium leading-relaxed text-red-700 dark:text-red-300">{startError}</p>}</div>
              </>
            )}
          </Step>
        </ol>

        <aside aria-labelledby={`${id}-cost`} className="min-w-0 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/50 sm:p-6">
          <h2 id={`${id}-cost`} className="font-semibold text-slate-950 dark:text-white">What it costs</h2>
          <p className={cn(muted, "mt-2")}>{costSentence(cadence, prices)}</p>
          <p className={cn(muted, "mt-3")}>{monthSentence(cadence, prices)}</p>
          <p className={cn(muted, "mt-3")}>A check that fails is not charged. A second look at a new problem is part of the audit.</p>
          <p className={cn(muted, "mt-3")}>You have {plural(credits, "credit")}. We email you when they run low, and pause monitoring if they run out.</p>
          <h2 className="mt-6 font-semibold text-slate-950 dark:text-white">When we email you</h2>
          <p className={cn(muted, "mt-2")}>Only when a new critical or serious problem shows up in two checks in a row, when credits run low, or when monitoring has to stop.</p>
          <p className={cn(muted, "mt-3")}>Automated checks cover part of WCAG. No email does not mean the page is free of barriers.</p>
        </aside>
      </div>
    </Screen>
  )
}

function Spinner() {
  return <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
}

/** One numbered step. Steps still to come show only their title. */
function Step({ number, title, done, on, headingRef, children }: { number: number; title: string; done?: boolean; on?: boolean; headingRef?: React.Ref<HTMLHeadingElement>; children?: ReactNode }) {
  return (
    <li className={cn(card, !on && "bg-slate-50 dark:bg-slate-900/30")}>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums", done ? "border-emerald-700 bg-emerald-700 text-white dark:border-emerald-300 dark:bg-emerald-300 dark:text-slate-950" : on ? "border-blue-700 text-blue-700 dark:border-blue-300 dark:text-blue-300" : "border-slate-400 text-slate-600 dark:border-slate-600 dark:text-slate-400")}>
          {done ? <Check className="h-4 w-4" /> : number}
        </span>
        <h2 ref={headingRef} tabIndex={-1} className={cn("min-w-0 break-words rounded text-lg font-semibold tracking-tight focus:outline-none", on ? "text-slate-950 dark:text-white" : "text-slate-600 dark:text-slate-400", focus)}>
          <span className="sr-only">{done ? "Done: " : `Step ${number}: `}</span>
          {title}
        </h2>
      </div>
      {on && children ? <div className="mt-5 sm:pl-11">{children}</div> : null}
    </li>
  )
}
