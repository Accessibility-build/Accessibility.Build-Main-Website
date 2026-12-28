"use client"
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertTriangle, ArrowLeft, ArrowRight, Award, CheckCircle2, Clock, Flag, ListChecks, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CourseFinalExam, CourseRenewal } from "@/lib/courses/config"
import type { ExamOverview, RenewalOverview } from "@/lib/courses/exam"
import { leftText } from "@/lib/courses/certificate-rules"
import { takeReturn } from "./refresh-on-return"
import { SteadyButton } from "./steady-button"

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
const OFFLINE = "Could not reach the server. Check your connection and try again."
const btn = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-500 bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800", ring)
const primary = cn(btn, "border-blue-700 bg-blue-700 text-white hover:bg-blue-800 dark:border-blue-400 dark:bg-blue-400 dark:text-slate-950 dark:hover:bg-blue-300")

interface Question { n: number; stem: string; code?: string; options: string[] }
interface Paper { id: string; kind?: "final" | "renewal"; attemptNo: number; expiresAt: string; now: string; timed: boolean; questions: Question[]; answers: Record<string, number> }
interface Result { kind?: "final" | "renewal"; currentAsOf?: string | null; percent: number; correct: number; total: number; passed: boolean; sections: Record<string, { correct: number; total: number }>; study?: Record<string, string[]>; roundFailed: boolean; endReason: string | null
  /** What is left after this attempt, from the server that marked it. */
  attemptsLeft: number; attemptsAllowed: number; renewalAttemptsLeft: number; cooldownUntil: string | null }

/** The lesson that teaches an exam topic, with the anchor of each of its headings. */
interface TopicLesson { title: string; href: string; anchors: Record<string, string> }

interface Props {
  slug: string
  homeRoute: string
  exam: CourseFinalExam
  /** Standard, time and a half, double time and untimed (0), in that order. */
  timeOptions: number[]
  /** How long an attempt without a timer stays open. */
  untimedDays: number
  sectionTitles: Record<string, string>
  /** The lesson that teaches each topic. */
  sectionLessons: Record<string, TopicLesson>
  questionCount: number
  courseComplete: boolean
  remaining: { lessons: number; activities: number }
  /** Set when the course has a readiness check to offer before an attempt. */
  readinessHref?: string
  initial: ExamOverview
  /** "renewal" is the optional update exam, which adds "Current as of" and a date to a certificate. */
  mode?: "final" | "renewal"
  renewal?: { overview: RenewalOverview; rules: CourseRenewal }
}

const dayIn = (iso: string, timeZone?: string) => new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone })
/** Certificate dates are the ones printed on the certificate, which are in UTC. */
const certificateDay = (iso: string) => dayIn(iso, "UTC")
const timeText = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`)
/** Named by position: a renewal's time and a half is rounded, so dividing by the standard time gives a long decimal. */
const timeLabel = (m: number, i: number, untimedDays: number) => (m === 0 ? `No timer (finish within ${untimedDays} days)` : `${timeText(m)} (${["standard", "time and a half", "double time"][i]})`)
const timeIn = (iso: string, timeZone?: string) => new Date(iso).toLocaleString("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone })
const noChanges = () => () => {}
/** Why answers are not saved: on the page, and as it is read out. */
const NOT_SAVED = {
  offline: ["Not saved yet. Check your connection.", "Your last answers are not saved yet. Check your connection and keep this page open. Saving will be tried again."],
  signedOut: ["Not saved yet. You are signed out: sign in again in another tab.", "You are signed out, so your last answers are not saved yet. Keep this page open and sign in again in another tab. Saving will then continue."],
  noAccess: ["Not saved. This account no longer has access to the course.", "This account no longer has access to the course, so your last answers are not saved. If that is a mistake, contact us."],
  refused: ["Not saved yet. Trying again.", "Your last answers are not saved yet. Keep this page open. Saving will be tried again."],
} as const
const SUBMIT_SIGNED_OUT = "You are signed out, so your exam could not be submitted yet. Keep this page open, sign in again in another tab, then submit again."
const SUBMIT_NO_ACCESS = "This account no longer has access to the course, so the exam could not be submitted. If that is a mistake, contact us."
const refusal = (res: Response | null): keyof typeof NOT_SAVED => !res ? "offline" : res.status === 401 ? "signedOut" : res.status === 403 ? "noAccess" : "refused"
const STARTED = "Your attempt has started and its time is running, but the questions did not load. Check your connection, then resume the exam."
function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60
  return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(sec).padStart(2, "0")}`
}

export function ExamApp(props: Props) {
  const { slug, homeRoute, exam, sectionTitles, sectionLessons } = props
  const router = useRouter()
  // The server does not know the learner's time zone, so times are written in UTC until the page is running in the browser.
  const zone = useSyncExternalStore(noChanges, () => undefined, () => "UTC")
  const dateText = (iso: string) => dayIn(iso, zone)
  const whenText = (iso: string) => timeIn(iso, zone)
  const [overview, setOverview] = useState(props.initial)
  const [paper, setPaper] = useState<Paper | null>(null)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [flags, setFlags] = useState<number[]>([])
  const [index, setIndex] = useState(0)
  const [reviewing, setReviewing] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [minutes, setMinutes] = useState(props.timeOptions[0])
  const [understood, setUnderstood] = useState(false)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [saveState, setSaveState] = useState("")
  const [now, setNow] = useState(() => Date.now())
  const [announce, setAnnounce] = useState("")
  const headingRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLHeadingElement>(null)
  /** Set when the form that had focus is about to be replaced on the same screen. */
  const toHeading = useRef(false)
  const confirmRef = useRef<HTMLDialogElement>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Answers chosen since the last save that reached the server. One save runs at a time, so an old one cannot land last. */
  const unsaved = useRef<Record<string, number>>({})
  /** The answers in the save that is running now, which the server has not confirmed yet. */
  const sending = useRef<Record<string, number>>({})
  const saving = useRef(false)
  const saveFailed = useRef<keyof typeof NOT_SAVED | null>(null)
  const flushRef = useRef<() => void>(() => {})
  /** The attempt on screen, so a reply that arrives after it has ended is ignored. */
  const openId = useRef<string | null>(null)
  /** How far the server's clock is ahead of this device's. The timer uses the server's. */
  const clockGap = useRef(0)
  const warned = useRef<Set<number>>(new Set())
  const submitting = useRef(false)
  const retryAt = useRef(0)
  const api = `/api/courses/${slug}/exam`
  const renewalMode = props.mode === "renewal" && props.renewal
  const [renewalOverview, setRenewalOverview] = useState(props.renewal?.overview)
  const barRef = useRef<HTMLDivElement>(null)
  const [barFixed, setBarFixed] = useState(true)

  const syncClock = (serverNow?: string) => {
    if (!serverNow) return
    clockGap.current = new Date(serverNow).getTime() - Date.now()
    setNow(new Date(serverNow).getTime())
  }

  const refresh = useCallback(async () => {
    const fresh = await fetch(renewalMode ? `${api}?mode=renewal` : api, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    if (fresh) { if (renewalMode) setRenewalOverview(fresh); else setOverview(fresh) }
    return fresh
  }, [api, renewalMode])

  const loadPaper = useCallback(async (id: string) => {
    setBusy(true); setError("")
    const res = await fetch(`${api}?attempt=${encodeURIComponent(id)}`, { cache: "no-store" }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : { error: OFFLINE }
    setBusy(false)
    if (!res?.ok) {
      setError(data.error || "The exam could not be loaded.")
      // It ended somewhere else, or was closed: stop offering to resume it.
      if (["VOIDED", "ENDED", "NOT_FOUND"].includes(data.code)) { toHeading.current = true; await refresh() }
      return data.code ? true : false
    }
    // Nothing from an earlier attempt carries over: not its flags, its save message, its warnings or the ticked box.
    openId.current = data.id; unsaved.current = {}; sending.current = {}; saveFailed.current = null; warned.current = new Set(); retryAt.current = 0
    syncClock(data.now)
    setFlags([]); setSaveState(""); setAnnounce(""); setUnderstood(false)
    setPaper(data); setAnswers(data.answers ?? {}); setIndex(0); setReviewing(false)
    return true
  }, [api, refresh])

  async function start(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    if (!understood) { setError("Confirm that you understand the attempt rules before you start."); return }
    setBusy(true); setError("")
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", minutes, ...(renewalMode ? { mode: "renewal" } : {}) }) }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : { error: OFFLINE }
    setBusy(false)
    if (res?.ok) {
      if (await loadPaper(data.id)) return
      // It counts and its clock is running although no question arrived, so say so and offer to resume it.
      const open = { id: data.id as string, expiresAt: new Date(Date.now() + (minutes || props.untimedDays * 24 * 60) * 60_000).toISOString(), timeUp: false, timed: minutes > 0, answered: 0, total: renewalMode ? props.renewal!.rules.questions : props.questionCount }
      if (renewalMode) setRenewalOverview((o) => o && { ...o, open: o.open ?? open }); else setOverview((o) => ({ ...o, open: o.open ?? open }))
      await refresh()
      toHeading.current = true
      setError(STARTED)
      return
    }
    // If the answer was lost on the way back, the attempt may exist: refreshing offers to resume it.
    const fresh = res ? null : await refresh()
    if (fresh?.open) toHeading.current = true
    setError(fresh?.open ? STARTED : data.error || "The exam could not be started.")
  }

  const flush = useCallback(async () => {
    const id = openId.current
    if (!id || saving.current || !Object.keys(unsaved.current).length) return
    const batch = unsaved.current
    unsaved.current = {}
    sending.current = batch
    saving.current = true
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", attemptId: id, answers: batch }) }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    saving.current = false
    sending.current = {}
    // Submitted, timed out or replaced meanwhile: the reply is about an attempt that is no longer on screen.
    if (openId.current !== id) return flushRef.current()
    if (res?.ok) {
      syncClock(data.now)
      if (Object.keys(unsaved.current).length) return flushRef.current()
      setSaveState("All answers saved")
      if (saveFailed.current) setAnnounce("All answers are saved again.")
      // Signed in again, or access is back: what a refused submission said about that is no longer true.
      setError((e) => (e === SUBMIT_SIGNED_OUT || e === SUBMIT_NO_ACCESS ? "" : e))
      saveFailed.current = null
      return
    }
    unsaved.current = { ...batch, ...unsaved.current }
    if (data.code === "ENDED" || data.code === "NOT_FOUND") { unsaved.current = {}; setSaveState("This attempt has ended"); setAnnounce("This attempt has ended. Submit it to see your result."); return }
    const why = refusal(res)
    setSaveState(NOT_SAVED[why][0])
    if (saveFailed.current !== why) setAnnounce(NOT_SAVED[why][1])
    saveFailed.current = why
    saveTimer.current = setTimeout(() => flushRef.current(), 10_000)
  }, [api])
  useEffect(() => { flushRef.current = () => { void flush() } }, [flush])

  function save(position: number, choice: number) {
    unsaved.current = { ...unsaved.current, [String(position)]: choice }
    if (saveTimer.current) clearTimeout(saveTimer.current)
    setSaveState("Saving…")
    saveTimer.current = setTimeout(() => flushRef.current(), 600)
  }

  // Closing or leaving the page sends what has not been saved yet, and the browser asks first while there is any.
  useEffect(() => {
    const waiting = () => openId.current !== null && Object.keys({ ...sending.current, ...unsaved.current }).length > 0
    const leave = () => {
      if (!waiting()) return
      void fetch(api, { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", attemptId: openId.current, answers: { ...sending.current, ...unsaved.current } }) }).catch(() => null)
    }
    const warn = (e: BeforeUnloadEvent) => { if (waiting()) { e.preventDefault(); e.returnValue = "" } }
    window.addEventListener("pagehide", leave)
    window.addEventListener("beforeunload", warn)
    return () => {
      window.removeEventListener("pagehide", leave); window.removeEventListener("beforeunload", warn); leave()
      // This page is gone. A retry of its own could replace a newer answer, given after the exam was resumed.
      if (saveTimer.current) clearTimeout(saveTimer.current)
      openId.current = null
    }
  }, [api])
  // Back shows this page as it was first loaded, which may be before an attempt was taken.
  useEffect(() => { if (takeReturn()) { router.refresh(); void refresh() } }, [router, refresh])

  const submit = useCallback(async (reason: "submitted" | "time") => {
    if (!paper || submitting.current) return
    submitting.current = true
    confirmRef.current?.close()
    setBusy(true)
    // A submission that repeats because time ran out keeps its message, so it is not read out again and again.
    if (reason === "submitted") setError("")
    if (saveTimer.current) clearTimeout(saveTimer.current)
    // Only answers the server has not confirmed. It adds them to the saved ones, which may be newer than this page's when
    // the exam is also open in another tab or on another device.
    const res = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit", attemptId: paper.id, answers: { ...sending.current, ...unsaved.current }, ...(reason === "time" ? { timeUp: true } : {}) }) }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : {}
    setBusy(false)
    submitting.current = false
    if (!res?.ok) {
      if (Object.keys(unsaved.current).length) saveTimer.current = setTimeout(() => flushRef.current(), 10_000)
      // The server's clock decides. If there is time left, only this device's clock was wrong.
      if (data.code === "NOT_YET") { setError(""); syncClock(data.now); return }
      retryAt.current = Date.now() + 15_000
      const why = refusal(res)
      setError(why === "noAccess" ? SUBMIT_NO_ACCESS
        : why === "signedOut" ? (reason === "time" ? "Time is up, but you are signed out, so your exam could not be submitted yet. Answers still on this page count only if they arrive within 2 minutes of the end. Sign in again in another tab; this page keeps trying." : SUBMIT_SIGNED_OUT)
        : data.error || (reason === "time" ? "Time is up, but your exam could not be submitted yet. Answers still on this page count only if they arrive within 2 minutes of the end. Check your connection; this page keeps trying." : "Your exam could not be submitted yet. Keep this page open, because your answers are still on it. Check your connection and submit again."))
      // Closed and given back: there is nothing left to submit, so return to the exam's start screen.
      if (data.code === "VOIDED") { openId.current = null; unsaved.current = {}; await refresh(); setPaper(null) }
      return
    }
    openId.current = null; unsaved.current = {}
    setResult(data)
    setPaper(null)
    // What is left comes with the result, so the overview behind it is right even if the request below is lost.
    if (data.kind === "renewal") setRenewalOverview((o) => o && { ...o, open: null, attemptsLeft: data.renewalAttemptsLeft })
    else setOverview((o) => ({ ...o, open: null, attemptsUsed: data.attemptsUsed, attemptsAllowed: data.attemptsAllowed, attemptsLeft: data.attemptsLeft, cooldownUntil: data.cooldownUntil }))
    // For the overview behind the results. The course outline is refreshed when the learner leaves them, so they are never lost.
    await refresh()
  }, [api, paper, refresh])

  // Timer: updates the visible clock every second, announces only at set points, submits at zero.
  useEffect(() => {
    if (!paper) return
    const t = setInterval(() => setNow(Date.now() + clockGap.current), paper.timed ? 1000 : 15_000)
    return () => clearInterval(t)
  }, [paper])
  useEffect(() => {
    if (!paper) return
    const left = new Date(paper.expiresAt).getTime() - now
    for (const mins of [10, 5, 1]) {
      if (paper.timed && left <= mins * 60_000 && left > (mins * 60_000) - 5000 && !warned.current.has(mins)) { warned.current.add(mins); setAnnounce(`${mins} ${mins === 1 ? "minute" : "minutes"} left.`) }
    }
    if (left <= 0 && Date.now() >= retryAt.current) submit("time")
  }, [now, paper, submit])

  // Each new screen starts at its heading: also when time runs out, which nobody pressed a button for.
  const screen = result ? "result" : paper ? `${paper.id}:${reviewing ? "review" : index}` : "start"
  const shown = useRef(screen)
  useEffect(() => {
    if (shown.current === screen && !toHeading.current) return
    shown.current = screen
    toHeading.current = false
    ;(resultRef.current ?? headingRef.current)?.focus()
  })

  // The bar stays in view only while it leaves room for the rest: with large text on a small screen it would cover the control in focus.
  useEffect(() => {
    const bar = barRef.current
    if (!paper || !bar || typeof ResizeObserver === "undefined") return
    const measure = () => setBarFixed(bar.offsetHeight <= window.innerHeight / 4)
    const watch = new ResizeObserver(measure)
    watch.observe(bar)
    window.addEventListener("resize", measure)
    return () => { watch.disconnect(); window.removeEventListener("resize", measure) }
  }, [paper])

  // ── Results ──
  if (result && result.kind === "renewal" && props.renewal) {
    const left = result.renewalAttemptsLeft
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Update exam result</p>
          <h1 ref={resultRef} tabIndex={-1} className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight text-slate-900 focus-visible:outline-none dark:text-white">
            {result.passed ? <CheckCircle2 aria-hidden="true" className="h-8 w-8 text-emerald-700 dark:text-emerald-400" /> : <XCircle aria-hidden="true" className="h-8 w-8 text-red-700 dark:text-red-400" />}
            {result.passed ? "You passed the update exam" : "You did not pass this time"}
          </h1>
          <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">You scored <strong>{result.percent}%</strong> ({result.correct} of {result.total} correct). The pass mark is {props.renewal.rules.passPercent}%.{result.endReason === "time_expired" ? " Time ran out, so the answers saved by then were marked." : ""}</p>
          {result.passed && result.currentAsOf ? <p className="mt-2 text-lg text-slate-700 dark:text-slate-300">Your certificate now says <strong>Current as of {certificateDay(result.currentAsOf)}</strong>, with the same credential ID. Download it again to have the new date on your copy.</p> : null}
          {result.passed && !result.currentAsOf ? <p className="mt-2 text-lg text-slate-700 dark:text-slate-300">The date was not added, because your certificate is no longer active. <Link href="/contact" className="font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-300">Contact us</Link> if you think this is a mistake.</p> : null}
        </div>
        {result.passed ? (
          <Link href={`${homeRoute}/certificate`} className={primary}><Award aria-hidden="true" className="h-4 w-4" />Go to your certificate</Link>
        ) : (
          <p className="text-slate-700 dark:text-slate-300">Your certificate stays as it was. {left ? `You have ${left} ${left === 1 ? "attempt" : "attempts"} left.` : "You have used all your attempts. You can buy the update exam again from your certificate page."}</p>
        )}
        <StudyList study={result.study} passed={result.passed} titles={sectionTitles} lessons={sectionLessons} />
        <SectionTable sections={result.sections} titles={sectionTitles} lessons={sectionLessons} caption="Your score by topic" />
        <p className="text-sm text-slate-600 dark:text-slate-400">To keep the exam fair for everyone, individual questions and answers are not shown after the exam.</p>
        {!result.passed ? <Link href={`${homeRoute}/certificate`} className={btn}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to your certificate</Link> : null}
      </div>
    )
  }

  if (result) {
    const left = result.attemptsLeft
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Final exam result</p>
          <h1 ref={resultRef} tabIndex={-1} className="mt-2 flex items-center gap-3 text-3xl font-bold tracking-tight text-slate-900 focus-visible:outline-none dark:text-white">
            {result.passed ? <CheckCircle2 aria-hidden="true" className="h-8 w-8 text-emerald-700 dark:text-emerald-400" /> : <XCircle aria-hidden="true" className="h-8 w-8 text-red-700 dark:text-red-400" />}
            {result.passed ? "You passed the final exam" : "You did not pass this time"}
          </h1>
          <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">You scored <strong>{result.percent}%</strong> ({result.correct} of {result.total} correct). The pass mark is {exam.passPercent}%.{result.endReason === "time_expired" ? " Time ran out, so the answers saved by then were marked." : ""}</p>
        </div>
        {result.passed ? (
          <Link href={`${homeRoute}/certificate`} className={primary}><Award aria-hidden="true" className="h-4 w-4" />Claim your certificate</Link>
        ) : result.roundFailed ? (
          <div role="note" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-5 text-amber-950 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100">
            <p className="font-bold">You have used all {result.attemptsAllowed} attempts for this round.</p>
            <p className="mt-2">The lessons listed below cover the topics you missed. They are marked as unread, so read them again. The rest of your progress, your notes and your written work are kept. {result.cooldownUntil ? `You can take the exam again from ${whenText(result.cooldownUntil)}, once every lesson and activity is complete.` : ""} There is no extra charge.</p>
          </div>
        ) : (
          <p className="text-slate-700 dark:text-slate-300">You have <strong>{left} {left === 1 ? "attempt" : "attempts"}</strong> left in this round. Work through the list below before trying again; each attempt draws new questions.</p>
        )}
        <StudyList study={result.study} passed={result.passed} titles={sectionTitles} lessons={sectionLessons} />
        <SectionTable sections={result.sections} titles={sectionTitles} lessons={sectionLessons} caption="Your score by topic" />
        <p className="text-sm text-slate-600 dark:text-slate-400">To keep the exam fair for everyone, individual questions and answers are not shown after the exam.</p>
        {!result.passed ? <button type="button" className={btn} onClick={() => { setResult(null); router.refresh() }}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to the exam overview</button> : null}
      </div>
    )
  }

  // ── Runner ──
  if (paper) {
    const q = paper.questions[index]
    const total = paper.questions.length
    const answered = Object.keys(answers).length
    const left = paper.timed ? new Date(paper.expiresAt).getTime() - now : null
    const choose = (i: number) => { setAnswers({ ...answers, [String(index)]: i }); save(index, i) }
    const flagged = flags.includes(index)
    const unanswered = paper.questions.filter((_, i) => answers[String(i)] === undefined).map((x) => x.n)
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div ref={barRef} className={cn(barFixed && "sticky top-0 z-10", "-mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95")}>
          <p className="font-semibold text-slate-900 dark:text-white">{paper.kind === "renewal" ? "Update exam" : "Final exam"} · attempt {paper.attemptNo}</p>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <span>{answered} of {total} answered</span>
            {left !== null ? <span className={cn("inline-flex items-center gap-1.5 font-semibold tabular-nums", left < 5 * 60_000 && "text-red-800 dark:text-red-300")}><Clock aria-hidden="true" className="h-4 w-4" /><span className="sr-only">Time left: </span>{clock(left)}</span> : <span className="inline-flex items-center gap-1.5"><Clock aria-hidden="true" className="h-4 w-4" />No timer. Open until {whenText(paper.expiresAt)}</span>}
            <span className="text-slate-600 dark:text-slate-400">{saveState}</span>
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{announce}</p>
        {error ? <p role="alert" className="font-medium text-red-800 dark:text-red-300">{error}</p> : null}

        {reviewing ? (
          <section aria-labelledby="exam-review" className="space-y-5">
            <h1 id="exam-review" ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-slate-900 focus-visible:outline-none dark:text-white">Review before you submit</h1>
            <p>{unanswered.length ? `${unanswered.length} ${unanswered.length === 1 ? "question is" : "questions are"} unanswered: ${unanswered.join(", ")}. Unanswered questions count as wrong.` : "Every question has an answer."} {flags.length ? `You flagged ${flags.length} for review.` : ""}</p>
            <QuestionMap total={total} answers={answers} flags={flags} current={-1} onPick={(i) => { setReviewing(false); setIndex(i) }} />
            <div className="flex flex-wrap gap-3">
              <button type="button" className={btn} onClick={() => setReviewing(false)}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Back to the questions</button>
              <SteadyButton type="button" className={primary} off={busy} onClick={() => confirmRef.current?.showModal()}>Submit exam</SteadyButton>
            </div>
          </section>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (index < total - 1) setIndex(index + 1); else setReviewing(true) }} className="max-w-3xl space-y-6">
            <fieldset>
              <legend className="w-full">
                <h1 ref={headingRef} tabIndex={-1} className="text-sm font-semibold uppercase tracking-wider text-blue-700 focus-visible:outline-none dark:text-blue-300">Question {q.n} of {total}{flagged ? " (flagged)" : ""}</h1>
                <span className="mt-3 block text-xl font-semibold leading-relaxed text-slate-900 dark:text-white">{q.stem}</span>
              </legend>
              {q.code ? <pre tabIndex={0} role="region" aria-label={`Code for question ${q.n}`} className={cn("mt-4 overflow-x-auto rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100", ring)}><code>{q.code}</code></pre> : null}
              <div className="mt-5 space-y-3">
                {q.options.map((o, i) => (
                  <label key={i} className={cn("flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border-2 p-4 text-base leading-relaxed", answers[String(index)] === i ? "border-blue-700 bg-blue-50 dark:border-blue-400 dark:bg-blue-950" : "border-slate-300 hover:border-slate-500 dark:border-slate-700")}>
                    <input type="radio" name={`q-${index}`} checked={answers[String(index)] === i} onChange={() => choose(i)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
                    <span className="min-w-0 break-words">{o}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <SteadyButton type="button" className={btn} off={index === 0} onClick={() => setIndex(index - 1)}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Previous</SteadyButton>
              <button type="submit" className={primary}>{index < total - 1 ? <>Next<ArrowRight aria-hidden="true" className="h-4 w-4" /></> : <>Review answers<ListChecks aria-hidden="true" className="h-4 w-4" /></>}</button>
              <button type="button" aria-pressed={flagged} className={cn(btn, flagged && "border-amber-700 bg-amber-50 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100")} onClick={() => setFlags(flagged ? flags.filter((f) => f !== index) : [...flags, index])}><Flag aria-hidden="true" className="h-4 w-4" />Flag for review</button>
              <button type="button" className={btn} onClick={() => setReviewing(true)}><ListChecks aria-hidden="true" className="h-4 w-4" />Review and submit</button>
            </div>
            <details className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
              <summary className={cn("cursor-pointer rounded font-semibold", ring)}>Go to a question</summary>
              <div className="mt-4"><QuestionMap total={total} answers={answers} flags={flags} current={index} onPick={setIndex} /></div>
            </details>
          </form>
        )}

        <dialog ref={confirmRef} aria-labelledby="exam-confirm-title" className="w-[min(32rem,calc(100vw-2rem))] rounded-xl border border-slate-300 bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/50 dark:border-slate-700 dark:bg-slate-900 dark:text-white">
          <h2 id="exam-confirm-title" className="text-xl font-bold">Submit your exam?</h2>
          <p className="mt-2">{unanswered.length ? `${unanswered.length} unanswered ${unanswered.length === 1 ? "question counts" : "questions count"} as wrong. ` : ""}You cannot change your answers after you submit.</p>
          <div className="mt-5 flex flex-wrap justify-end gap-3">
            <button type="button" className={btn} onClick={() => confirmRef.current?.close()}>Keep working</button>
            <SteadyButton type="button" className={primary} off={busy} onClick={() => { void submit("submitted") }}>{busy ? "Submitting…" : "Submit exam"}</SteadyButton>
          </div>
        </dialog>
      </div>
    )
  }

  // ── Overview: update exam ──
  if (renewalMode && renewalOverview && props.renewal) {
    const rules = props.renewal.rules
    const ro = renewalOverview
    const revoked = ro.certificate?.state === "revoked"
    const canStart = Boolean(ro.certificate && !revoked && ro.opens?.now && ro.attemptsLeft > 0 && !ro.open)
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Your certificate</p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-bold tracking-tight text-slate-900 focus-visible:outline-none dark:text-white">Update exam (optional)</h1>
          <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{revoked ? "Your certificate is no longer active, so this exam cannot be taken." : <>Your certificate does not expire, so you never have to take this exam. Pass it if you want your certificate to say “Current as of” with the date you pass.{ro.certificate?.currentAsOf ? ` It says “Current as of ${certificateDay(ro.certificate.currentAsOf)}” now.` : ""}</>}</p>
        </div>
        <section aria-labelledby="renewal-rules" className="max-w-3xl rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
          <h2 id="renewal-rules" className="text-lg font-bold text-slate-900 dark:text-white">How the update exam works</h2>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300">
            <li>{rules.questions} questions covering every topic, drawn at random from the current edition of the course. You need {rules.passPercent}% to pass.</li>
            <li>Standard time is {rules.minutes} minutes. Time and a half, double time and no timer (finish within {props.untimedDays} days) are available and do not affect your result.</li>
            <li>One payment covers up to {rules.attemptsPerPurchase} attempts and one new date. Starting an attempt uses it, even if you leave without submitting. If you pass before you have used them all, the others end.</li>
            <li>Passing adds “Current as of” and the date to your certificate and its public page. The issue date and the credential ID stay the same. If you do not pass, nothing on your certificate changes.</li>
            <OpenBookRule />
            <li>You will see your score and what to study, but not the individual questions or answers.</li>
          </ul>
        </section>
        {error ? <p role="alert" className="font-medium text-red-800 dark:text-red-300">{error}</p> : null}
        {ro.open ? (
          <div className="rounded-xl border-2 border-blue-700 bg-blue-50 p-5 dark:border-blue-400 dark:bg-blue-950">
            <p className="font-semibold text-blue-950 dark:text-blue-100">{ro.open.timeUp ? `Time is up on your update exam: ${ro.open.answered} of ${ro.open.total} answered. Open it to have your saved answers marked.` : `You have an update exam in progress: ${ro.open.answered} of ${ro.open.total} answered. ${ro.open.timed ? "It ends on" : "It has no timer and stays open until"} ${whenText(ro.open.expiresAt)}.`}</p>
            <SteadyButton type="button" className={cn(primary, "mt-4")} off={busy} onClick={() => { void loadPaper(ro.open!.id) }}>{ro.open.timeUp ? "See your result" : "Resume the update exam"}</SteadyButton>
          </div>
        ) : canStart ? (
          <form onSubmit={start} noValidate className="max-w-3xl space-y-5 rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Start an attempt ({ro.attemptsLeft} left)</h2>
            <fieldset>
              <legend className="font-semibold text-slate-900 dark:text-white">Time</legend>
              <div className="mt-2 space-y-1">
                {props.timeOptions.map((m, i) => <label key={m} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="minutes" checked={minutes === m} onChange={() => setMinutes(m)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />{timeLabel(m, i, props.untimedDays)}</label>)}
              </div>
            </fieldset>
            <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" /><span>I understand that starting uses one of my {ro.attemptsLeft} {ro.attemptsLeft === 1 ? "attempt" : "attempts"}.</span></label>
            <SteadyButton type="submit" className={primary} off={busy}>{busy ? "Preparing your exam…" : "Start the update exam"}</SteadyButton>
          </form>
        ) : (
          <div className="rounded-xl border border-slate-300 p-5 dark:border-slate-700">
            <p className="text-slate-800 dark:text-slate-200">{!ro.certificate ? "You need a certificate before you can take the update exam." : revoked ? "Contact us if you think this is a mistake." : ro.opens && !ro.opens.now ? `You can take it from ${certificateDay(ro.opens.at)}, a year after your ${ro.certificate.currentAsOf ? "last update" : "certificate was issued"}.${ro.attemptsLeft ? ` You have ${ro.attemptsLeft} ${ro.attemptsLeft === 1 ? "attempt" : "attempts"} left, kept for then.` : ""}` : "You can buy the update exam on your certificate page."}</p>
            <Link href={`${homeRoute}/certificate`} className={cn(btn, "mt-4")}>Go to your certificate</Link>
          </div>
        )}
      </div>
    )
  }

  // ── Overview ──
  const cooldown = overview.cooldownUntil
  const newRound = !cooldown && overview.attemptsLeft === 0
  const attemptsShown = newRound ? exam.attemptsPerRound : overview.attemptsLeft
  // The latest attempt that was marked; one closed because it came from an earlier edition has no score.
  const marked = overview.history.find((h) => h.sections)
  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Final exam</p>
        <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-bold tracking-tight text-slate-900 focus-visible:outline-none dark:text-white">{overview.passedAt ? "You passed the final exam" : "Final exam"}</h1>
        <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{overview.holds ? "You already hold the certificate for this course, so you do not need this exam. Passing it does not change your certificate." : "Pass the final exam to earn your certificate. It checks that you can apply what the course teaches to real design decisions."}</p>
      </div>

      <section aria-labelledby="exam-rules" className="max-w-3xl rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
        <h2 id="exam-rules" className="text-lg font-bold text-slate-900 dark:text-white">How the exam works</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-700 dark:text-slate-300">
          <li>{props.questionCount} questions drawn at random for every attempt, with every topic covered. Most are design scenarios; some ask you to work out a value.</li>
          <li>You need {exam.passPercent}% to pass. Each question has one best answer.</li>
          <li>Standard time is {exam.minutes} minutes. You can choose time and a half, double time or no timer (finish within {props.untimedDays} days); the choice does not affect your result.</li>
          <li>Answers save as you go. If you are disconnected, come back and resume. If time runs out, your saved answers are marked.</li>
          <li>You have {exam.attemptsPerRound} attempts. Starting an attempt uses it, even if you leave without submitting.</li>
          <li>If you use all {exam.attemptsPerRound} attempts without a pass, the lessons on the topics you missed in the last one are marked as unread. Read them again, and you can retake the exam after {exam.cooldownDays} days. The rest of your progress is kept, and there is no extra charge.</li>
          <OpenBookRule />
          <li>To keep the exam fair, you will see your score and what to study, but not the individual questions or answers.</li>
        </ul>
      </section>

      {props.readinessHref && !overview.passedAt && !overview.open ? (
        <section aria-labelledby="readiness-offer" className="max-w-3xl rounded-xl border border-blue-200 border-l-4 border-l-blue-700 bg-blue-50/60 p-5 dark:border-blue-900 dark:border-l-blue-400 dark:bg-blue-950/30 sm:p-6">
          <h2 id="readiness-offer" className="text-lg font-bold text-slate-900 dark:text-white">Not sure you are ready?</h2>
          <p className="mt-2 text-slate-700 dark:text-slate-300">Take the readiness check first: one question from every topic, with the answer and reasoning for each. It is optional and does not use an attempt.</p>
          <Link href={props.readinessHref} className={cn(btn, "mt-4")}>Take the readiness check</Link>
        </section>
      ) : null}

      {error ? <p role="alert" className="font-medium text-red-800 dark:text-red-300">{error}</p> : null}

      {overview.passedAt ? (
        <div className="rounded-xl border-2 border-emerald-700 bg-emerald-50 p-5 dark:border-emerald-400 dark:bg-emerald-950">
          <p className="font-semibold text-emerald-950 dark:text-emerald-100">Passed on {dateText(overview.passedAt)}.</p>
          <Link href={`${homeRoute}/certificate`} className={cn(primary, "mt-4")}><Award aria-hidden="true" className="h-4 w-4" />Go to your certificate</Link>
        </div>
      ) : overview.open ? (
        <div className="rounded-xl border-2 border-blue-700 bg-blue-50 p-5 dark:border-blue-400 dark:bg-blue-950">
          <p className="font-semibold text-blue-950 dark:text-blue-100">{overview.open.timeUp ? `Time is up on your attempt: ${overview.open.answered} of ${overview.open.total} answered. Open it to have your saved answers marked.` : <>You have an attempt in progress: {overview.open.answered} of {overview.open.total} answered.{` ${overview.open.timed ? "It ends" : "It has no timer and stays open until"} ${overview.open.timed ? "on " : ""}${whenText(overview.open.expiresAt)}.`}</>}</p>
          <SteadyButton type="button" className={cn(primary, "mt-4")} off={busy} onClick={() => { void loadPaper(overview.open!.id) }}>{overview.open.timeUp ? "See your result" : "Resume the exam"}</SteadyButton>
        </div>
      ) : cooldown ? (
        <div role="note" className="rounded-xl border-2 border-amber-600 bg-amber-50 p-5 text-amber-950 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100">
          <p className="font-semibold">You can take the exam again from {whenText(cooldown)}.</p>
          <p className="mt-2">{props.courseComplete ? "Every lesson and activity is complete, so there is nothing else you have to do before then." : <>Before then, read again the lessons on the topics you missed. {leftText(props.remaining)}. <Link href={`${homeRoute}/certificate`} className="font-semibold underline underline-offset-2">See what is left</Link>.</>}</p>
        </div>
      ) : !props.courseComplete ? (
        <div className="rounded-xl border border-slate-300 p-5 dark:border-slate-700">
          <p className="flex items-start gap-2 font-semibold text-slate-900 dark:text-white"><AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-amber-700 dark:text-amber-400" />The exam opens when you have completed every lesson and design activity.</p>
          <p className="mt-2 text-slate-700 dark:text-slate-300">{leftText(props.remaining)}. <Link href={`${homeRoute}/certificate`} className="font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-300">See what is left</Link>.</p>
        </div>
      ) : (
        <form onSubmit={start} noValidate className="max-w-3xl space-y-5 rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Start attempt {newRound ? 1 : overview.attemptsUsed + 1} of {newRound ? exam.attemptsPerRound : overview.attemptsAllowed}</h2>
          <fieldset>
            <legend className="font-semibold text-slate-900 dark:text-white">Time</legend>
            <div className="mt-2 space-y-1">
              {props.timeOptions.map((m, i) => (
                <label key={m} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="minutes" checked={minutes === m} onChange={() => setMinutes(m)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />{timeLabel(m, i, props.untimedDays)}</label>
              ))}
            </div>
          </fieldset>
          <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" aria-describedby={error ? "exam-start-error" : undefined} /><span>I understand that starting uses one of my {attemptsShown} remaining {attemptsShown === 1 ? "attempt" : "attempts"}.</span></label>
          {error ? <p id="exam-start-error" className="sr-only">{error}</p> : null}
          <SteadyButton type="submit" className={primary} off={busy}>{busy ? "Preparing your exam…" : "Start the exam"}</SteadyButton>
        </form>
      )}

      {overview.history.length ? (
        <section aria-labelledby="exam-history">
          <h2 id="exam-history" className="text-lg font-bold text-slate-900 dark:text-white">Your attempts</h2>
          <div role="region" aria-label="Table of your attempts" tabIndex={0} className={cn("mt-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800", ring)}>
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 dark:bg-slate-900"><tr>{["Attempt", "Date", "Score", "Result"].map((h) => <th key={h} scope="col" className="p-3">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {overview.history.map((h) => (
                  <tr key={h.id}>
                    <th scope="row" className="p-3 font-medium">Round {h.round}, attempt {h.attemptNo}</th>
                    <td className="p-3">{h.submittedAt ? dateText(h.submittedAt) : ""}</td>
                    <td className="p-3 tabular-nums">{h.endReason === "voided" ? "Not marked" : `${h.percent ?? 0}%${h.endReason === "time_expired" ? " (time ran out)" : ""}`}</td>
                    <td className="p-3 font-semibold">{h.endReason === "voided" ? "Not counted" : h.passed ? "Passed" : "Not passed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {marked?.sections ? <div className="mt-6 space-y-6"><StudyList study={marked.study} passed={Boolean(marked.passed)} titles={sectionTitles} lessons={sectionLessons} /><SectionTable sections={marked.sections} titles={sectionTitles} lessons={sectionLessons} caption="Your latest attempt by topic" /></div> : null}
        </section>
      ) : null}
    </div>
  )
}

function QuestionMap({ total, answers, flags, current, onPick }: { total: number; answers: Record<string, number>; flags: number[]; current: number; onPick: (i: number) => void }) {
  return (
    <ol role="list" className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-12" aria-label="Questions">
      {Array.from({ length: total }, (_, i) => {
        const done = answers[String(i)] !== undefined, flag = flags.includes(i)
        return (
          <li key={i}>
            <button type="button" onClick={() => onPick(i)} aria-current={i === current ? "step" : undefined} className={cn("relative flex h-11 w-full items-center justify-center rounded-md border-2 text-sm font-semibold", done ? "border-blue-700 bg-blue-700 text-white dark:border-blue-400 dark:bg-blue-400 dark:text-slate-950" : "border-slate-400 bg-white text-slate-900 dark:bg-slate-900 dark:text-white", i === current && "ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-950", ring)}>
              {i + 1}{flag ? <Flag aria-hidden="true" className="absolute -right-1 -top-1 h-4 w-4 rounded-sm bg-amber-300 p-0.5 text-amber-950" /> : null}
              <span className="sr-only">{done ? ", answered" : ", unanswered"}{flag ? ", flagged" : ""}</span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}

function OpenBookRule() {
  return <li>You may use your notes, the course and a <a href="/tools/contrast-checker" target="_blank" rel="noopener" className="font-medium text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300">contrast checker<span className="sr-only"> (opens in a new tab)</span></a>. Work on your own.</li>
}

/** What to reread after an attempt. With two or three questions per topic a score says little, so this names what was missed. */
function StudyList({ study, passed, titles, lessons }: { study?: Record<string, string[]>; passed: boolean; titles: Record<string, string>; lessons: Record<string, TopicLesson> }) {
  const id = useId()
  const rows = Object.entries(study ?? {}).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
  if (!rows.length) return null
  return (
    <section aria-labelledby={id} className="rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
      <h2 id={id} className="text-xl font-bold text-slate-900 dark:text-white">{passed ? "What you missed" : "What to study next"}</h2>
      <p className="mt-2 max-w-[46rem] text-slate-700 dark:text-slate-300">Each lesson below had at least one question you missed. The sections to reread are listed with it.</p>
      <ul role="list" className="mt-4 divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {rows.map(([sec, topics]) => (
          <li key={sec} className="grid gap-1 py-3 sm:grid-cols-2 sm:gap-6">
            {lessons[sec] ? <Link href={lessons[sec].href} className={cn("inline-flex min-h-6 items-center self-start rounded font-semibold text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300", ring)}>{lessons[sec].title}</Link> : <span className="font-semibold">{titles[sec] ?? sec}</span>}
            <ul className="list-disc space-y-1 pl-5 text-slate-700 dark:text-slate-300">
              {topics.map((topic) => {
                const anchor = lessons[sec]?.anchors[topic]
                return <li key={topic}>{anchor ? <Link href={`${lessons[sec].href}#${anchor}`} className={cn("inline-block min-h-6 rounded text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300", ring)}>{topic}</Link> : topic}</li>
              })}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SectionTable({ sections, titles, lessons, caption }: { sections: Record<string, { correct: number; total: number }>; titles: Record<string, string>; lessons: Record<string, TopicLesson>; caption: string }) {
  const rows = Object.entries(sections).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
  return (
    <div role="region" aria-label={caption} tabIndex={0} className={cn("overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800", ring)}>
      <table className="w-full text-left text-sm">
        <caption className="p-3 text-left font-semibold text-slate-900 dark:text-white">{caption}</caption>
        <thead className="bg-slate-100 dark:bg-slate-900"><tr><th scope="col" className="p-3">Topic</th><th scope="col" className="p-3">Correct</th></tr></thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {rows.map(([sec, s]) => <tr key={sec}><th scope="row" className="p-3 font-medium">{lessons[sec] ? <Link href={lessons[sec].href} className={cn("inline-flex min-h-6 items-center rounded text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300", ring)}>{titles[sec] ?? sec}</Link> : titles[sec] ?? sec}</th><td className="p-3 tabular-nums">{s.correct} of {s.total}</td></tr>)}
        </tbody>
      </table>
    </div>
  )
}
