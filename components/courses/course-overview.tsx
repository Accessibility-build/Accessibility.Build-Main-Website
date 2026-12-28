import Link from "next/link"
import { ArrowRight, Award, BookOpen, ChartNoAxesCombined, CheckCircle2, Circle, ClipboardCheck, Layers, ListChecks, Timer, Users } from "lucide-react"
import { CourseShell } from "@/components/courses/course-shell"
import { RefreshOnReturn } from "@/components/courses/refresh-on-return"
import { PreviewNotice } from "@/components/courses/preview-notice"
import { StudyPlan } from "@/components/courses/study-plan"
import type { CourseConfig } from "@/lib/courses/config"
import { buildOutline, formatMinutes, practiceSummary } from "@/lib/courses/outline"
import { certificateProgress, formatCertificateDate, formatUtcMoment } from "@/lib/courses/certificate-rules"
import type { ExamStanding } from "@/lib/courses/exam"
import type { CourseMeta, CourseProgressData } from "@/lib/courses/types"
import { cn } from "@/lib/utils"

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
const primaryBtn = cn("inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800", ring)

/** What a learner who has read every lesson can do next, and where that is. */
function nextStep(standing: ExamStanding | null, activitiesLeft: number): { text: string; path: string; label: string } {
  const certificate = { path: "/certificate", label: "Go to your certificate" }
  const exam = { path: "/exam", label: "Go to the final exam" }
  const left = activitiesLeft === 1 ? "design activity" : `${activitiesLeft} design activities`
  const held = standing?.certificate
  if (standing?.open?.timeUp) return { text: `Time is up on your ${standing.open.kind === "renewal" ? "update" : "final"} exam. Open it to have your saved answers marked and see your result.`, path: standing.open.kind === "renewal" ? "/exam?mode=renewal" : "/exam", label: "See your result" }
  if (standing?.open?.kind === "renewal") return { text: `You have an update exam in progress. It is open until ${formatUtcMoment(standing.open.expiresAt)}.`, path: "/exam?mode=renewal", label: "Go to the update exam" }
  if (standing?.open) return { text: `You have a final exam in progress. It is open until ${formatUtcMoment(standing.open.expiresAt)}.`, ...exam }
  if (held?.state === "valid") return { text: `You hold the certificate for this course${held.currentAsOf ? `, current as of ${formatCertificateDate(held.currentAsOf)}` : ""}.${activitiesLeft ? ` ${activitiesLeft === 1 ? "1 design activity is" : `${activitiesLeft} design activities are`} not complete in this edition. Doing ${activitiesLeft === 1 ? "it" : "them"} is optional and does not affect your certificate.` : ""}`, ...certificate }
  if (held?.state === "revoked") return { text: "Your certificate is no longer active. Your certificate page says more.", ...certificate }
  if (standing?.passed) return activitiesLeft ? { text: `You passed the final exam, and that result is kept. Finish the remaining ${left} to claim your certificate.`, path: "/certificate", label: "See what is left" } : { text: "You passed the final exam. Your certificate is ready.", ...certificate }
  if (activitiesLeft) return { text: `Finish the remaining ${left} to open the final exam.${standing?.cooldownUntil ? ` You can take it again from ${formatUtcMoment(standing.cooldownUntil)}.` : ""}`, path: "/certificate", label: "See what is left" }
  if (standing?.cooldownUntil) return { text: `Every lesson and activity is complete. You can take the final exam again from ${formatUtcMoment(standing.cooldownUntil)}.`, ...exam }
  return { text: "Every lesson and activity is complete. Take the final exam to earn your certificate.", ...exam }
}

/** The final exam's tile: one word, and what it means now. */
function examTile(standing: ExamStanding | null, eligible: boolean): { value: string; note: string } {
  if (standing?.passed) return { value: "Passed", note: standing.certificate ? { valid: "See your certificate", revoked: "Your certificate is no longer active" }[standing.certificate.state] : eligible ? "Claim your certificate" : "Your result is kept" }
  if (standing?.open?.kind === "final" && standing.open.timeUp) return { value: "Time is up", note: "Open the exam to see your result" }
  if (standing?.open?.kind === "final") return { value: "In progress", note: `Open until ${formatUtcMoment(standing.open.expiresAt)}` }
  if (standing?.cooldownUntil) return { value: "Waiting", note: `Opens again on ${formatUtcMoment(standing.cooldownUntil)}${eligible ? "" : ", once every lesson and activity is complete"}` }
  return eligible ? { value: "Open", note: "You can take the final exam now" } : { value: "Locked", note: "Opens when every lesson and activity is complete" }
}

export function CourseOverview({ course, meta, progress, firstName, teamLicence, userId, standing = null, managedSeat = false, previewUntil = null }: {
  /** Null for a course without a final exam, and for a guest preview. */
  standing?: ExamStanding | null
  /** Set when the viewer reads the course through a guest preview link. */
  previewUntil?: Date | null
  /** The viewer's seat belongs to someone else's Team licence, whose owner can see completion. */
  managedSeat?: boolean
  course: CourseConfig
  meta: CourseMeta
  progress: CourseProgressData
  firstName: string | null
  teamLicence: { seats: number } | null
  userId: string
}) {
  const outline = buildOutline(meta, progress)
  const skills = course.kind === "skills"
  const mockLabel = course.exam.mockLabel ?? "Mock Exam"
  const mockPlural = skills ? "final assessments" : "mock exams"
  const practice = practiceSummary(progress, mockLabel)
  const cert = skills ? certificateProgress(meta, progress) : null
  const next = outline.next
  const resuming = Boolean(next && progress.study?.lastLocation?.chapterKey === next.key)
  const step = skills ? nextStep(standing, cert?.remainingActivities.length ?? 0) : null
  const holds = standing?.certificate?.state === "valid"
  const nextPart = next ? outline.parts.find((p) => p.lessons.some((l) => l.key === next.key)) : null
  const mockTotal = course.exam.mock.reduce((a, b) => a + b, 0)
  const pct = (v: number | null) => (v === null ? "Not taken" : `${v}%`)

  return (
    <CourseShell title={course.title} homeRoute={course.homeRoute} outline={outline} view="overview" hasTeam={Boolean(teamLicence)}>
      <div className="mx-auto w-full max-w-6xl">
      <RefreshOnReturn />
      <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Course overview</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white md:text-4xl">
        {firstName ? `${progress.study?.lastLocation || outline.doneCount ? "Welcome back" : "Welcome"}, ${firstName}` : `Welcome to ${skills ? "" : "the "}${course.title}`}
      </h1>
      <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">
        {skills ? <>{outline.total} lessons{outline.totalMinutes ? ` (about ${formatMinutes(outline.totalMinutes)} of reading)` : ""}, {meta.activityCount ?? 0} design activities and interactive tools to try each idea. {holds ? "" : "Finish every lesson and activity, then pass the final exam to earn your certificate. "}Edition {meta.edition}.</> : <>{outline.total} lessons{outline.totalMinutes ? ` (about ${formatMinutes(outline.totalMinutes)} of reading)` : ""}, {meta.questionCount} questions including two {mockTotal}-question {mockPlural}, {meta.flashcardCount} flashcards{meta.activityCount ? ` and ${meta.activityCount} guided ${skills ? "design activities" : "cases and labs"}` : ""}. Edition {meta.edition}.</>}
      </p>
      {previewUntil ? <PreviewNotice until={previewUntil} className="mt-6" /> : null}
      {standing?.roundFailed && next ? (
        <p role="note" className="mt-6 max-w-3xl rounded-xl border-2 border-amber-600 bg-amber-50 p-5 text-amber-950 dark:border-amber-500 dark:bg-amber-950 dark:text-amber-100">
          You used your attempts at the final exam without a pass. The lessons on the topics you missed are marked as unread, so read them again. The rest of your progress, your notes and your written work are kept. You can take the exam again {standing.cooldownUntil ? `from ${formatUtcMoment(standing.cooldownUntil)}, ` : ""}once every lesson and activity is complete.
        </p>
      ) : null}

      <section aria-labelledby="continue-heading" className="mt-8 rounded-xl border border-blue-200 border-l-4 border-l-blue-700 bg-blue-50/60 p-5 dark:border-blue-900 dark:border-l-blue-400 dark:bg-blue-950/30 sm:p-6">
        <h2 id="continue-heading" className="flex items-center gap-2 text-sm font-semibold text-blue-800 dark:text-blue-200">
          {next ? <BookOpen aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0" /> : <CheckCircle2 aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0" />}
          {next ? (resuming ? "Continue where you left off" : "Next unread lesson") : "All lessons read"}
        </h2>
        {next ? (
          <>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Lesson {next.number}: {next.title}</p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">
              {nextPart?.title}
              {next.readingMinutes ? ` · about ${formatMinutes(next.readingMinutes)}` : ""}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={`${course.homeRoute}/chapters/${next.key}${resuming && progress.study?.lastLocation?.anchor ? `#${encodeURIComponent(progress.study.lastLocation.anchor)}` : ""}`} className={primaryBtn}>
                <BookOpen aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" />
                {resuming ? `Continue lesson ${next.number}` : `Start lesson ${next.number}`}
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white">You have completed every lesson.</p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{step ? step.text : "Sit a mock exam under exam conditions, then work through the questions you missed."}</p>
            <div className="mt-5">
              <Link href={`${course.homeRoute}${step ? step.path : "/practice"}`} className={primaryBtn}>
                {step && !step.path.startsWith("/exam") ? <Award aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" /> : <Timer aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" />}
                {step ? step.label : `Go to the ${mockPlural}`}
              </Link>
            </div>
          </>
        )}
      </section>

{skills ? (
      <section aria-labelledby="glance-heading" className="mt-10">
        <h2 id="glance-heading" className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-white"><ChartNoAxesCombined aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />Your progress at a glance</h2>
        <dl className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-4">
          {[
            { icon: BookOpen, label: "Lessons completed", value: `${cert?.lessonsDone ?? 0} of ${cert?.lessonsTotal ?? 0}`, note: "Press Lesson read at the end of each lesson" },
            { icon: ListChecks, label: "Design activities completed", value: `${cert?.activitiesDone ?? 0} of ${cert?.activitiesTotal ?? 0}`, note: "Work through each activity and record it" },
            { icon: Award, label: "Final exam", ...examTile(standing, Boolean(cert?.eligible)) },
          ].map((t) => (
            <div key={t.label} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-900/40">
              <dt className="flex items-start gap-2 text-sm font-medium text-slate-700 dark:text-slate-300"><t.icon aria-hidden="true" focusable="false" strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />{t.label}</dt>
              <dd className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">{t.value}</dd>
              <dd className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.note}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4"><Link href={`${course.homeRoute}/certificate`} className={cn("inline-flex min-h-[44px] items-center gap-2 font-semibold text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300", ring)}>{standing?.certificate ? "See your certificate" : standing?.passed && cert?.eligible ? "Claim your certificate" : "See what is left for your certificate"}<ArrowRight aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" /></Link></p>
      </section>
      ) : (
      <>
      <section aria-labelledby="glance-heading" className="mt-10 [container-type:inline-size]">
        <h2 id="glance-heading" className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-white"><ChartNoAxesCombined aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />Your progress at a glance</h2>
        <dl className="mt-4 grid gap-4 [@container_(min-width:28rem)]:grid-cols-2 [@container_(min-width:48rem)]:grid-cols-4">
          {[
            { icon: BookOpen, label: "Lessons marked read", value: `${outline.doneCount} of ${outline.total}`, note: "Reading progress; practice is tracked separately" },
            { icon: ClipboardCheck, label: `Best recent practice score, ${skills ? "Assessment" : "Mock"} A`, value: pct(practice.bestMock.A), note: "From the latest 60 summaries; includes repeats and all timing settings" },
            { icon: ClipboardCheck, label: `Best recent practice score, ${skills ? "Assessment" : "Mock"} B`, value: pct(practice.bestMock.B), note: "From the latest 60 summaries; includes repeats and all timing settings" },
            { icon: Layers, label: "Flashcards recalled", value: `${practice.cardsKnown} of ${meta.flashcardCount}`, note: "Keep revisiting cards after a delay" },
          ].map((t) => (
            <div key={t.label} className="rounded-xl border border-slate-200 bg-slate-50/60 p-5 dark:border-slate-800 dark:bg-slate-900/40">
              <dt className="flex items-start gap-2 text-sm font-medium text-slate-700 dark:text-slate-300"><t.icon aria-hidden="true" focusable="false" strokeWidth={1.75} className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" /><span className="min-w-0 break-words">{t.label}</span></dt>
              <dd className="mt-3 text-3xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">{t.value}</dd>
              <dd className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{t.note}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          {skills ? "As a rule of thumb, revisit the lessons for any part where you score under 80%." : "IAAP does not publish the percentage needed to pass. As our own rule of thumb, keep practicing any domain where you score under 80%."}
        </p>
      </section>

      <section aria-labelledby="practice-heading" className="mt-10">
        <h2 id="practice-heading" className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-white"><ClipboardCheck aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />Practice</h2>
        <ul className="mt-4 grid gap-4 md:grid-cols-3" role="list">
          {[
            skills ? { icon: Timer, title: "Final assessments", body: `Two ${mockTotal}-question assessments across all three parts of the course, with an optional timer and a full review.`, href: `${course.homeRoute}/practice`, cta: "Open final assessments" } : { icon: Timer, title: "Full practice exams", body: `Two mock exams and a mixed exam that draws a new paper each time, all with ${mockTotal} questions in the published weighting. Sit them under exam conditions or as open practice.`, href: `${course.homeRoute}/practice`, cta: "Open practice exams" },
            { icon: ClipboardCheck, title: "Topic practice", body: skills ? "Pick topics from the course and see the answer and explanation after each question." : "Pick sections of the Body of Knowledge and see the answer and explanation after each question.", href: `${course.homeRoute}/practice?view=topics`, cta: "Practice by topic" },
            { icon: Layers, title: "Flashcards", body: `${meta.flashcardCount} cards for the terms, numbers and ${skills ? "thresholds" : "lists"} you need to recall.`, href: `${course.homeRoute}/practice?view=flashcards`, cta: "Open flashcards" },
          ].map((c) => (
            <li key={c.title} className="relative flex flex-col rounded-xl border border-slate-200 p-5 focus-within:ring-2 focus-within:ring-blue-600 hover:border-blue-700 dark:border-slate-800 dark:focus-within:ring-blue-300 dark:hover:border-blue-400">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-950"><c.icon aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 text-blue-700 dark:text-blue-300" /></span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                <Link href={c.href} className="after:absolute after:inset-0 focus-visible:outline-none">{c.title}</Link>
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{c.body}</p>
              <p aria-hidden="true" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-800 dark:text-blue-300">
                {c.cta}<ArrowRight aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" />
              </p>
            </li>
          ))}
        </ul>
      </section>
      </>
      )}

      {course.slug === "was-crash-course" ? <p className="mt-6 rounded-lg border border-slate-300 p-4 text-sm dark:border-slate-700">WAS requires documented practical accessibility experience. Course activities help you practise; they do not replace IAAP’s eligibility requirements. <a href="https://www.accessibilityassociation.org/was-exam" className="font-medium text-blue-800 underline dark:text-blue-300">Check IAAP’s current eligibility guidance</a>.</p> : null}
      {skills ? null : <StudyPlan key={`${userId}:${course.slug}`} slug={course.slug} userId={userId} meta={meta} progress={progress} />}

      <section aria-labelledby="curriculum-heading" className="mt-10">
        <h2 id="curriculum-heading" className="flex items-center gap-2.5 text-xl font-bold text-slate-900 dark:text-white"><ListChecks aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />Curriculum</h2>
        <div className="mt-4 space-y-4">
          {outline.parts.map((part, pi) => {
            const partId = `part-${pi}`
            return (
              <div key={part.title} className="rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-800 dark:bg-slate-900/50">
                  <h3 id={partId} className="font-semibold text-slate-900 dark:text-white">{part.title}</h3>
                  <div className="w-full sm:w-48">
                    <p id={`${partId}-p`} className="text-sm text-slate-700 dark:text-slate-300">{part.doneCount} of {part.lessons.length} complete</p>
                    <progress aria-labelledby={`${partId} ${partId}-p`} max={part.lessons.length} value={part.doneCount} className="course-progress mt-1 h-2 w-full" />
                  </div>
                </div>
                <ol className="divide-y divide-slate-200 dark:divide-slate-800" role="list" aria-labelledby={partId}>
                  {part.lessons.map((l) => (
                    <li key={l.key}>
                      <Link
                        href={`${course.homeRoute}/chapters/${l.key}`}
                        className="flex min-h-[52px] flex-wrap items-center gap-3 px-5 py-4 text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 dark:focus-visible:ring-blue-300 dark:text-slate-200 dark:hover:bg-slate-900"
                      >
                        {l.done
                          ? <CheckCircle2 aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                          : <Circle aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />}
                        <span className="min-w-0 flex-1 break-words">
                          <span className="font-medium">Lesson {l.number}: {l.title}</span>
                          {l.bokPages ? <span className="block text-sm text-slate-600 dark:text-slate-400">Body of Knowledge pages {l.bokPages}</span> : null}
                        </span>
                        {l.readingMinutes ? <span className="hidden text-sm text-slate-600 dark:text-slate-400 sm:inline">{formatMinutes(l.readingMinutes)}</span> : null}
                        <span className={cn(l.done ? "rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" : "sr-only")}>{l.done ? "Completed" : "Not completed"}</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            )
          })}
        </div>
      </section>

      {skills && meta.releaseNotes?.length ? (
        <section aria-labelledby="changes-heading" className="mt-10">
          <h2 id="changes-heading" className="text-xl font-bold text-slate-900 dark:text-white">What changed in each edition</h2>
          <p className="mt-2 text-slate-700 dark:text-slate-300">You are reading edition {meta.edition}.</p>
          <ul className="mt-3 max-w-[46rem] list-disc space-y-3 pl-6 leading-relaxed text-slate-700 marker:text-slate-500 dark:text-slate-300 dark:marker:text-slate-400">
            {meta.releaseNotes.map((note) => <li key={note}>{note}</li>)}
          </ul>
        </section>
      ) : null}

      {teamLicence ? (
        <section aria-labelledby="team-heading" className="mt-10 rounded-xl border border-slate-200 p-5 dark:border-slate-800">
          <h2 id="team-heading" className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <Users aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5 text-blue-700 dark:text-blue-300" />
            Your team
          </h2>
          <p className="mt-1 text-slate-700 dark:text-slate-300">Your Team licence covers {teamLicence.seats} people. Add colleagues by email; each gets their own progress.</p>
          <Link href={`${course.homeRoute}/team`} className={cn("mt-3 inline-flex min-h-[44px] items-center gap-2 font-semibold text-blue-800 underline underline-offset-2 hover:decoration-2 dark:text-blue-300", ring)}>
            Manage your team<ArrowRight aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" />
          </Link>
        </section>
      ) : null}

      {managedSeat ? (
        <p className="mt-12 max-w-3xl rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <strong className="font-semibold">Your seat is part of a team licence.</strong> The person who manages it can see how many lessons and activities you have completed{skills ? ", whether you have passed the final exam, and your certificate" : ""}. Your notes, your answers and your exam scores are never shared.
        </p>
      ) : null}
      <p className={cn(managedSeat ? "mt-4" : "mt-12", "text-sm text-slate-600 dark:text-slate-400")}>
        {skills ? "Course content is written by Accessibility.build and mapped to WCAG 2.2. It explains the guidelines; it is not legal advice." : <>Independent study course. Not affiliated with, approved by or endorsed by IAAP. {course.certName} is a certification of the International Association of Accessibility Professionals.</>} Found an error?{" "}
        <Link href="/contact" className="underline underline-offset-2 hover:decoration-2">Tell us</Link>.
      </p>
      </div>
    </CourseShell>
  )
}
