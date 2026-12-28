"use client"
import { useEffect, useRef, useState, useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Award, CheckCircle2, Circle } from "lucide-react"
import { COURSE_REFUND } from "@/lib/courses/config"
import { cn } from "@/lib/utils"
import { CredentialPage } from "@/components/courses/credential-page"
import { certificateState, formatCertificateDate, formatUtcMoment, type CertificateProgress } from "@/lib/courses/certificate-rules"
import { RefreshOnReturn } from "./refresh-on-return"
import { SteadyButton } from "./steady-button"

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
const btn = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-500 bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-50 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800", ring)
const primary = cn(btn, "border-blue-700 bg-blue-700 text-white hover:bg-blue-800 dark:border-blue-400 dark:bg-blue-400 dark:text-slate-950 dark:hover:bg-blue-300")

interface Props {
  slug: string
  homeRoute: string
  courseTitle: string
  status: CertificateProgress
  suggestedName: string
  examPassed: boolean
  /** Set while the wait after the last attempt is running. */
  examOpensAt: string | null
  /** The optional update exam. Null without a certificate. */
  renewal: { attemptsLeft: number; open: { expiresAt: string; timed: boolean; timeUp: boolean } | null; opens: { at: string; now: boolean }; priceUsd: number; attemptsPerPurchase: number; questions: number } | null
  certificate: { code: string; recipientName: string; issuedAt: string; revokedAt: string | null; currentAsOf: string | null; summary: string; skills: string[] } | null
}

function Meter({ id, label, done, total }: { id: string; label: string; done: number; total: number }) {
  return (
    <div className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
      <p id={id} className="text-sm font-semibold text-slate-700 dark:text-slate-300">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{done} of {total}</p>
      <progress aria-labelledby={id} max={total || 1} value={done} className="course-progress mt-3 h-2 w-full" />
    </div>
  )
}

export function CertificateClaim({ slug, homeRoute, courseTitle, status, suggestedName, certificate, examPassed, examOpensAt, renewal }: Props) {
  const router = useRouter()
  const [name, setName] = useState(suggestedName)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [refreshing, startRefresh] = useTransition()
  const inputRef = useRef<HTMLInputElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  /** Set when the learner has just asked for the certificate: focus then follows to it, because the form is gone. */
  const asked = useRef(false)
  useEffect(() => { if (certificate && asked.current) { asked.current = false; headingRef.current?.focus() } }, [certificate])

  async function claim(e: React.FormEvent) {
    e.preventDefault()
    if (busy || refreshing) return
    setError("")
    if (name.trim().length < 2) { setError("Enter your name as you want it to appear on the certificate."); inputRef.current?.focus(); return }
    setBusy(true)
    const res = await fetch(`/api/courses/${slug}/certificate`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : { error: "Could not reach the server. Check your connection and try again." }
    setBusy(false)
    if (!res?.ok) { setError(data.error || "Your certificate could not be issued. Try again."); inputRef.current?.focus(); return }
    asked.current = true
    startRefresh(() => router.refresh())
  }

  if (certificate) {
    const state = certificateState(certificate)
    return (
      <div className="mx-auto max-w-5xl space-y-8">
        <RefreshOnReturn />
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Your certificate</p>
          <h1 ref={headingRef} tabIndex={-1} className="mt-2 text-3xl font-bold tracking-tight text-slate-900 focus-visible:outline-none dark:text-white">{state === "revoked" ? "This certificate has been revoked" : "Congratulations, you completed the course"}</h1>
          <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{state === "revoked" ? "Contact us if you think this is a mistake." : "Your certificate does not expire. Download it as a PDF, share your verification page or add it to LinkedIn."}</p>
        </div>
        <CredentialPage headingLevel={2} data={{ code: certificate.code, recipientName: certificate.recipientName, courseTitle, courseRoute: `/courses/${slug}`, summary: certificate.summary, skills: certificate.skills, issuedAt: certificate.issuedAt, revokedAt: certificate.revokedAt, currentAsOf: certificate.currentAsOf }} />
        {state === "valid" && renewal ? <UpdateExamPanel slug={slug} homeRoute={homeRoute} currentAsOf={certificate.currentAsOf} renewal={renewal} /> : null}
        <p className="text-sm text-slate-600 dark:text-slate-400">
          <Link href={`/certificates/${certificate.code}`} className="font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-300">Open your public verification page</Link>. Name spelled wrong? <Link href="/contact" className="underline underline-offset-2">Contact us</Link> with your credential ID ({certificate.code}) and we will correct it.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <RefreshOnReturn />
      <div>
        <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Your certificate</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">{status.eligible && examPassed ? "Your certificate is ready" : examPassed ? "You passed the final exam" : "Earn your certificate"}</h1>
        <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">{!examPassed ? `Three steps: complete every lesson, complete every design activity, then pass the final exam.${examOpensAt ? ` You have used your attempts for now.${status.lessonsDone < status.lessonsTotal ? " Read again the lessons on the topics you missed; the rest of your progress is kept." : ""} You can take the exam again from ${formatUtcMoment(examOpensAt)}.` : ""}` : status.eligible ? "You have completed the course and passed the final exam." : "Your exam result is kept, and you do not have to take the exam again. To claim your certificate, complete what is listed below. A new edition of the course can open an activity again."}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Meter id="cert-lessons" label="Lessons completed" done={status.lessonsDone} total={status.lessonsTotal} />
        <Meter id="cert-activities" label="Design activities completed" done={status.activitiesDone} total={status.activitiesTotal} />
      </div>

      {status.eligible && !examPassed ? (
        <div className="rounded-xl border-2 border-blue-700 bg-blue-50 p-5 dark:border-blue-400 dark:bg-blue-950 sm:p-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Next: pass the final exam</h2>
          <p className="mt-2 text-slate-700 dark:text-slate-300">You have completed the course. {examOpensAt ? `You can take the final exam again from ${formatUtcMoment(examOpensAt)}.` : "Pass the final exam to issue your certificate."}</p>
          <Link href={`${homeRoute}/exam`} className={cn(primary, "mt-4")}>Go to the final exam</Link>
        </div>
      ) : status.eligible ? (
        <form onSubmit={claim} noValidate className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-5 dark:border-emerald-800 dark:bg-emerald-950/30 sm:p-6">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Issue your certificate</h2>
          <label htmlFor="cert-name" className="mt-4 block font-semibold text-slate-900 dark:text-white">Name on your certificate</label>
          <p id="cert-name-hint" className="text-sm text-slate-600 dark:text-slate-400">Exactly as you want it to appear. To change it later, contact us.</p>
          <input ref={inputRef} id="cert-name" name="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-describedby={error ? "cert-name-hint cert-name-error" : "cert-name-hint"} aria-invalid={Boolean(error)}
            className={cn("mt-2 block min-h-11 w-full max-w-md rounded-lg border border-slate-500 bg-white px-3 py-2 text-base text-slate-950 dark:bg-slate-900 dark:text-white", ring)} />
          {error ? <p id="cert-name-error" className="mt-2 text-sm font-medium text-red-800 dark:text-red-300">{error}</p> : null}
          <SteadyButton type="submit" off={busy || refreshing} className={cn(primary, "mt-4 aria-disabled:opacity-60")}><Award aria-hidden="true" className="h-4 w-4" />{busy || refreshing ? "Issuing your certificate…" : "Issue my certificate"}</SteadyButton>
        </form>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="left-lessons" className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
            <h2 id="left-lessons" className="text-lg font-bold text-slate-900 dark:text-white">Lessons still to complete ({status.remainingLessons.length})</h2>
            {status.remainingLessons.length ? (
              <ul role="list" className="mt-3 space-y-1">
                {status.remainingLessons.map((l) => <li key={l.key}><Link href={`${homeRoute}/chapters/${l.key}`} className={cn("flex min-h-11 items-center gap-2 rounded-md px-2 text-slate-800 underline-offset-2 hover:underline dark:text-slate-200", ring)}><Circle aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />Lesson {l.number}: {l.title}</Link></li>)}
              </ul>
            ) : <p className="mt-3 flex items-center gap-2 text-slate-700 dark:text-slate-300"><CheckCircle2 aria-hidden="true" className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />All lessons complete.</p>}
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Press the “Lesson read” button at the end of each lesson.</p>
          </section>
          <section aria-labelledby="left-activities" className="rounded-xl border border-slate-200 p-5 dark:border-slate-800">
            <h2 id="left-activities" className="text-lg font-bold text-slate-900 dark:text-white">Design activities still to complete ({status.remainingActivities.length})</h2>
            {status.remainingActivities.length ? (
              <ul role="list" className="mt-3 space-y-1">
                {status.remainingActivities.map((a) => <li key={a.id}><Link href={`${homeRoute}/chapters/${a.chapterKey}`} className={cn("flex min-h-11 items-center gap-2 rounded-md px-2 text-slate-800 underline-offset-2 hover:underline dark:text-slate-200", ring)}><Circle aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-500" />Activity in lesson {a.chapterNumber}: {a.chapterTitle}</Link></li>)}
              </ul>
            ) : <p className="mt-3 flex items-center gap-2 text-slate-700 dark:text-slate-300"><CheckCircle2 aria-hidden="true" className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />All activities complete.</p>}
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">Finish each activity with “Record completed practice”.</p>
          </section>
        </div>
      )}
    </div>
  )
}

/** The optional update exam: from when it can be taken, buying it, and taking it. */
function UpdateExamPanel({ slug, homeRoute, currentAsOf, renewal }: { slug: string; homeRoute: string; currentAsOf: string | null; renewal: NonNullable<Props["renewal"]> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function buy() {
    setBusy(true); setError("")
    const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ item: `renewal:${slug}` }) }).catch(() => null)
    const data = res ? await res.json().catch(() => ({})) : { error: "Could not reach the server. Check your connection and try again." }
    if (res?.status === 409 && data.redirect) { window.location.href = data.redirect; return }
    if (!res?.ok || !data.url) { setError(data.error || "Could not open checkout. Try again."); setBusy(false); return }
    window.location.href = data.url
  }
  const price = `$${renewal.priceUsd}`
  const { attemptsLeft, open, opens } = renewal
  const attempts = `${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"}`
  const text = "mt-2 max-w-[46rem] text-slate-700 dark:text-slate-300"
  return (
    <section aria-labelledby="update-heading" className="rounded-xl border border-slate-200 p-5 dark:border-slate-800 sm:p-6">
      <h2 id="update-heading" className="text-xl font-bold text-slate-900 dark:text-white">Optional: show that your knowledge is current</h2>
      <p className={text}>
        {currentAsOf ? <>Your certificate says <strong>Current as of {formatCertificateDate(currentAsOf)}</strong>. You can bring that date up to date by passing the update exam again.</> : <>Your certificate shows the date it was issued. If you also want it to say “Current as of” with a later date, pass the update exam.</>} It has {renewal.questions} questions from the edition of the course that is current when you take it. If you do nothing, or do not pass, your certificate stays as it is.
      </p>
      {open ? (
        <>
          <p className={text}>{open.timeUp ? "Time is up on your update exam. Open it to have your saved answers marked and see your result." : <>You have an update exam in progress. {open.timed ? "It ends on" : "It has no timer and stays open until"} {formatUtcMoment(open.expiresAt)}.</>}</p>
          <Link href={`${homeRoute}/exam?mode=renewal`} className={cn(primary, "mt-4")}>{open.timeUp ? "See your result" : "Resume the update exam"}</Link>
        </>
      ) : !opens.now ? (
        <p className={text}>You can take it from <strong>{formatCertificateDate(opens.at)}</strong>, a year after your {currentAsOf ? "last update" : "certificate was issued"}.{attemptsLeft ? ` You have ${attempts} left, kept for then.` : ` It costs ${price}.`}</p>
      ) : attemptsLeft ? (
        <>
          <p className={text}>You have {attempts}.</p>
          <Link href={`${homeRoute}/exam?mode=renewal`} className={cn(primary, "mt-4")}>Take the update exam</Link>
        </>
      ) : (
        <>
          <p className={text}><strong>{price}</strong> covers up to {renewal.attemptsPerPurchase} attempts and one new date. If you pass before you have used them all, the others end. You can have a full refund within {COURSE_REFUND.days} days if you have not started an attempt (see our <Link href="/refund#courses" className="font-semibold text-blue-800 underline underline-offset-2 dark:text-blue-300">refund policy</Link>).</p>
          <SteadyButton type="button" off={busy} onClick={buy} className={cn(primary, "mt-4 aria-disabled:opacity-60")}>{busy ? "Opening secure checkout…" : `Buy the update exam for ${price}`}</SteadyButton>
          {error ? <p role="alert" className="mt-2 text-sm font-medium text-red-800 dark:text-red-300">{error}</p> : null}
        </>
      )}
    </section>
  )
}
