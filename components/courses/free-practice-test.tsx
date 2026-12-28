"use client"

import { useEffect, useId, useRef, useState, type Ref } from "react"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Check, Flag, RotateCcw, Timer } from "lucide-react"
import { capture } from "@/lib/analytics/capture"
import { BAND_TEXT, domainBand, percent } from "@/lib/courses/exam-simulation"
import type { FreeTest, FreeTestQuestion } from "@/lib/courses/free-tests/types"
import { shuffle } from "@/lib/courses/practice-state"
import { cn } from "@/lib/utils"

type Phase = "start" | "question" | "finish" | "time-up" | "results"
interface TopicLink { href: string; label: string }
interface CourseOffer { route: string; name: string; price: string; pitch: string }

const focus = "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"
const primary = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800", focus)
const quiet = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-500 bg-white px-4 py-2.5 font-medium text-slate-900 hover:border-blue-700 hover:bg-slate-50 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-blue-300 dark:hover:bg-slate-900", focus)
const link = cn("rounded-sm font-semibold text-blue-700 underline underline-offset-4 hover:decoration-2 dark:text-blue-300", focus)
const headingClass = "text-2xl font-bold tracking-tight text-slate-950 focus:outline-none dark:text-white"
const panel = "rounded-2xl border border-slate-300 bg-white p-5 sm:p-8 dark:border-slate-700 dark:bg-slate-950"
const WARN_AT = [600, 300, 60]
const secondsFromNow = (seconds: number) => Date.now() + seconds * 1000

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
const pages = (page: string) => `${page.includes(",") ? "pages" : "page"} ${page.replace(/, (?=\S+$)/, " and ")}`
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/**
 * The free practice test: one question at a time, in a new order on each run, with a timer that can be
 * lengthened or turned off. Answers stay in the page and are sent nowhere, so no account is needed.
 */
export function FreePracticeTest({ test, topicLinks, course }: { test: FreeTest; topicLinks: Record<string, TopicLink>; course: CourseOffer }) {
  const total = test.questions.length
  const [phase, setPhase] = useState<Phase>("start")
  const [paper, setPaper] = useState<FreeTestQuestion[]>(test.questions)
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [flags, setFlags] = useState<Record<string, boolean>>({})
  const [timing, setTiming] = useState("1")
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [left, setLeft] = useState(0)
  const [said, setSaid] = useState("")
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const id = useId()
  const answered = paper.filter((q) => answers[q.id] !== undefined).length
  const open = total - answered
  const running = phase === "question" || phase === "finish"

  // Each new screen starts at its heading, for the keyboard and for screen readers.
  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: "nearest" })
  }, [phase, index])

  useEffect(() => {
    if (!running || endsAt === null) return
    const timer = window.setInterval(() => {
      const next = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
      setLeft(next)
      if (WARN_AT.includes(next)) setSaid(next === 60 ? "1 minute left" : `${next / 60} minutes left`)
      if (next === 0) { moved.current = true; setEndsAt(null); setPhase("time-up") }
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running, endsAt])

  // Nothing is stored, so the browser asks before a reload or a closed tab loses the answers.
  useEffect(() => {
    if (!running) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [running])

  function go(next: Phase, at = index) { moved.current = true; setSaid(""); setPhase(next); setIndex(at) }
  function begin() {
    const seconds = Math.round(test.minutes * 60 * Number(timing))
    setPaper(shuffle(test.questions)); setAnswers({}); setFlags({})
    setLeft(seconds); setEndsAt(seconds ? secondsFromNow(seconds) : null)
    capture("practice_test_started", { exam: test.exam })
    go("question", 0)
  }
  function finish() { setEndsAt(null); capture("practice_test_finished", { exam: test.exam }); go("results", 0) }

  const time = endsAt === null
    ? <span>No timer</span>
    : <span className="inline-flex items-center gap-2"><Timer aria-hidden="true" className="h-4 w-4" />Time left: <span role="timer" aria-live="off" className="font-bold tabular-nums">{clock(left)}</span></span>

  if (phase === "start") {
    const options = [["1", `Standard: ${test.minutes} minutes`, "The pace of the real exam."], ["1.5", `Time and a half: ${test.minutes * 1.5} minutes`, "If you will have extra time as an accommodation."], ["2", `Double time: ${test.minutes * 2} minutes`, ""], ["0", "No timer", "Take as long as you like."]]
    return (
      <section aria-labelledby={`${id}-h`} className={panel}>
        <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className={headingClass}>Start the test</h2>
        <p className="mt-3 max-w-[46rem] text-slate-700 dark:text-slate-300">You see one question at a time and no answers until you finish. You can go back, change an answer and flag a question for later. Your answers stay on this page and are not sent to us, so finish in one sitting.</p>
        <fieldset className="mt-6">
          <legend className="font-semibold text-slate-900 dark:text-white">How much time do you want?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {options.map(([value, label, note]) => (
              <label key={value} className="flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-slate-500 p-4 hover:border-blue-700 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50 dark:hover:border-blue-300 dark:has-[:checked]:border-blue-300 dark:has-[:checked]:bg-blue-950">
                <input type="radio" name={`${id}-time`} value={value} checked={timing === value} onChange={() => setTiming(value)} className={cn("mt-0.5 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-300", focus)} />
                <span className="min-w-0 break-words"><span className="block font-medium text-slate-900 dark:text-white">{label}</span>{note ? <span className="mt-0.5 block text-sm text-slate-600 dark:text-slate-300">{note}</span> : null}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="mt-6"><button type="button" onClick={begin} className={primary}>Start the {total} questions<ArrowRight aria-hidden="true" className="h-4 w-4" /></button></p>
      </section>
    )
  }

  if (phase === "results") return <TestResults test={test} paper={paper} answers={answers} topicLinks={topicLinks} course={course} headingId={`${id}-h`} headingRef={heading} onAgain={() => go("start", 0)} />

  const q = paper[index]
  const list = (
    <nav aria-label="Questions in this test" className="rounded-2xl border border-slate-300 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900">
      <p className="font-semibold text-slate-900 dark:text-white">{answered} of {total} answered</p>
      <ol className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
        {paper.map((item, k) => {
          const done = answers[item.id] !== undefined
          return (
            <li key={item.id}>
              <button type="button" onClick={() => go("question", k)} aria-current={phase === "question" && k === index ? "true" : undefined} aria-label={`Question ${k + 1}, ${done ? "answered" : "not answered"}${flags[item.id] ? ", flagged" : ""}`}
                className={cn("relative flex min-h-11 w-full items-center justify-center rounded-lg border text-sm font-semibold tabular-nums hover:border-blue-700 dark:hover:border-blue-300", done ? "border-blue-700 bg-blue-700 text-white dark:border-blue-300 dark:bg-blue-300 dark:text-slate-950" : "border-slate-500 bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100", phase === "question" && k === index && "ring-2 ring-slate-900 ring-offset-2 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-900", focus)}>
                {k + 1}{flags[item.id] ? <Flag aria-hidden="true" className="absolute right-0.5 top-0.5 h-3 w-3" fill="currentColor" /> : null}
              </button>
            </li>
          )
        })}
      </ol>
      {phase === "question" ? <p className="mt-4"><button type="button" onClick={() => go("finish")} className={cn(quiet, "w-full")}>Finish the test</button></p> : null}
    </nav>
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <p role="status" className="sr-only">{said}</p>
      <section aria-labelledby={`${id}-h`} className={panel}>
        {phase === "question" ? (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className={headingClass}>Question {index + 1} of {total}</h2>
              <p className="text-slate-700 dark:text-slate-300">{time}</p>
            </div>
            {/* A new fieldset for each question, so the browser never carries a choice over. */}
            <fieldset key={q.id} className="mt-5 min-w-0">
              <legend className="text-lg font-semibold leading-relaxed text-slate-900 dark:text-white">{q.stem}</legend>
              {q.code ? <Code code={q.code} label={`Code for question ${index + 1}`} /> : null}
              <div className="mt-4 grid gap-3">
                {q.options.map((option, k) => (
                  <label key={option} className="flex min-h-12 min-w-0 cursor-pointer items-start gap-3 rounded-xl border border-slate-500 px-4 py-3 text-slate-900 hover:border-blue-700 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50 dark:text-slate-100 dark:hover:border-blue-300 dark:has-[:checked]:border-blue-300 dark:has-[:checked]:bg-blue-950">
                    <input type="radio" name={`${id}-${q.id}`} value={k} checked={answers[q.id] === k} onChange={() => setAnswers((a) => ({ ...a, [q.id]: k }))} className={cn("mt-0.5 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-300", focus)} />
                    <span className="min-w-0 break-words">{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 flex flex-wrap gap-3">
              {index > 0 ? <button type="button" onClick={() => go("question", index - 1)} className={quiet}><ArrowLeft aria-hidden="true" className="h-4 w-4" />Previous</button> : null}
              {index < total - 1 ? <button type="button" onClick={() => go("question", index + 1)} className={primary}>Next<ArrowRight aria-hidden="true" className="h-4 w-4" /></button> : <button type="button" onClick={() => go("finish")} className={primary}>Finish the test</button>}
              <button type="button" aria-pressed={Boolean(flags[q.id])} onClick={() => setFlags((f) => ({ ...f, [q.id]: !f[q.id] }))} className={cn(quiet, "aria-pressed:border-amber-800 aria-pressed:bg-amber-50 aria-pressed:text-amber-900 dark:aria-pressed:border-amber-200 dark:aria-pressed:bg-amber-950 dark:aria-pressed:text-amber-100")}><Flag aria-hidden="true" className="h-4 w-4" fill={flags[q.id] ? "currentColor" : "none"} />Flag for review</button>
            </div>
          </>
        ) : (
          <>
            <h2 id={`${id}-h`} ref={heading} tabIndex={-1} className={headingClass}>{phase === "time-up" ? "Time is up" : "Finish the test?"}</h2>
            <p className="mt-3 max-w-[46rem] text-slate-700 dark:text-slate-300">
              {open ? `${count(open, "question has", "questions have")} no answer, and will count as wrong. ` : "Every question has an answer. "}
              {phase === "time-up" ? "In the real exam this is the end. Here you can also go on without the timer." : `${paper.some((item) => flags[item.id]) ? `${count(paper.filter((item) => flags[item.id]).length, "question is", "questions are")} flagged. ` : ""}Choose a question from the list to go back to it.`}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" onClick={finish} className={primary}>See my result</button>
              <button type="button" onClick={() => go("question", phase === "time-up" ? Math.max(0, paper.findIndex((item) => answers[item.id] === undefined)) : index)} className={quiet}>{phase === "time-up" ? "Go on without the timer" : `Back to question ${index + 1}`}</button>
            </div>
          </>
        )}
      </section>
      {phase === "time-up" ? null : list}
    </div>
  )
}

interface ResultsProps {
  test: FreeTest
  paper: FreeTestQuestion[]
  answers: Record<string, number>
  topicLinks: Record<string, TopicLink>
  course: CourseOffer
  headingId: string
  headingRef: Ref<HTMLHeadingElement>
  onAgain: () => void
}

function TestResults({ test, paper, answers, topicLinks, course, headingId, headingRef, onAgain }: ResultsProps) {
  const [showAll, setShowAll] = useState(false)
  const total = paper.length
  const right = (item: FreeTestQuestion) => answers[item.id] === item.answer
  const correct = paper.filter(right).length
  const wrong = paper.filter((item) => !right(item))
  // In the order of the syllabus, not of this run.
  const topics = [...new Map(test.questions.filter((item) => !right(item)).map((item) => [item.topic, item])).values()]
  return (
    <section aria-labelledby={headingId} className={panel}>
      <h2 id={headingId} ref={headingRef} tabIndex={-1} className={headingClass}>Your result: {correct} of {total} correct ({percent(correct, total)}%)</h2>
      <p className="mt-3 max-w-[46rem] text-slate-700 dark:text-slate-300">With {total} questions, one answer moves this score by {100 / total} points, so read it as a rough guide to what to study. It does not predict whether you would pass: IAAP does not publish the share of questions you need.</p>
      <h3 className="mt-8 text-lg font-bold text-slate-900 dark:text-white">Score by domain</h3>
      <ul className="mt-3 grid gap-4 lg:grid-cols-3">
        {([1, 2, 3] as const).map((d) => {
          const mine = paper.filter((item) => item.d === d)
          const n = mine.filter(right).length
          return (
            <li key={d} className="min-w-0 rounded-xl border border-slate-300 p-5 text-slate-700 dark:border-slate-700 dark:text-slate-300">
              <strong className="block text-slate-900 dark:text-white">{test.domains[d]}</strong>
              <span className="mt-2 block">{n} of {mine.length} correct. {BAND_TEXT[domainBand(n, mine.length)]}.</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">The bands are our own, not IAAP&apos;s.</p>
      <h3 className="mt-8 text-lg font-bold text-slate-900 dark:text-white">Topics to go back to</h3>
      {topics.length ? (
        <ul className="mt-3 grid gap-x-10 border-t border-slate-200 lg:grid-cols-2 dark:border-slate-800">
          {topics.map((item) => (
            <li key={item.topic} className="min-w-0 border-b border-slate-200 py-3 text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">{item.topic}</strong> ({item.ref}, {pages(item.page)})
              {topicLinks[item.topic] ? <span className="mt-1 block">Free to read here: <Link href={topicLinks[item.topic].href} className={link}>{topicLinks[item.topic].label}</Link></span> : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-3 text-slate-700 dark:text-slate-300">None. Every answer was right, so try longer practice at exam length next.</p>}
      <div className="mt-8 rounded-xl bg-slate-100 p-5 sm:p-6 dark:bg-slate-900">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Ready for a full-length exam?</h3>
        <p className="mt-2 max-w-[46rem] text-slate-700 dark:text-slate-300">{course.pitch}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href={course.route} className={primary}>See the {course.name}, from {course.price}</Link>
          <button type="button" onClick={onAgain} className={quiet}><RotateCcw aria-hidden="true" className="h-4 w-4" />Take this test again</button>
        </div>
      </div>
      <h3 className="mt-10 text-lg font-bold text-slate-900 dark:text-white">Answers and explanations</h3>
      {wrong.length && wrong.length < total ? <p className="mt-3"><button type="button" aria-pressed={showAll} onClick={() => setShowAll((all) => !all)} className={cn(quiet, "aria-pressed:border-blue-700 aria-pressed:bg-blue-50 dark:aria-pressed:border-blue-300 dark:aria-pressed:bg-blue-950")}>Include the questions I got right</button></p> : null}
      <ol className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {paper.map((item, k) => (wrong.length && !showAll && right(item)) ? null : (
          <li key={item.id} className="py-6">
            <h4 className="font-semibold text-slate-900 dark:text-white">Question {k + 1}: {right(item) ? "correct" : answers[item.id] === undefined ? "not answered" : "incorrect"}</h4>
            <p className="mt-2 max-w-[52rem] text-slate-900 dark:text-slate-100">{item.stem}</p>
            {item.code ? <Code code={item.code} label={`Code for question ${k + 1}`} /> : null}
            <FreeTestAnswer question={item} chosen={answers[item.id]} />
          </li>
        ))}
      </ol>
    </section>
  )
}

function Code({ code, label }: { code: string; label: string }) {
  return <pre role="region" aria-label={label} tabIndex={0} className={cn("mt-4 overflow-x-auto rounded-lg border border-slate-400 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100", focus)}><code>{code}</code></pre>
}

/** The options with the right one marked, why it is right, and where to read about it. */
export function FreeTestAnswer({ question, chosen }: { question: FreeTestQuestion; chosen?: number }) {
  return (
    <div className="max-w-[52rem]">
      <ul className="mt-3 space-y-2">
        {question.options.map((option, k) => (
          <li key={option} className="flex items-start gap-3 text-slate-700 dark:text-slate-300">
            {k === question.answer ? <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" /> : <span aria-hidden="true" className="w-4 shrink-0" />}
            <span className="min-w-0 break-words">{option}{k === question.answer ? <strong className="text-emerald-800 dark:text-emerald-300"> (right answer)</strong> : null}{k === chosen ? <strong className="text-slate-900 dark:text-white"> (your answer)</strong> : null}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-slate-700 dark:text-slate-300">{question.exp}</p>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        IAAP Body of Knowledge: {question.ref}, {pages(question.page)}.
        {question.sources?.length ? <> Also: {question.sources.map((source, k) => <span key={source.url}>{k ? ", " : ""}<a href={source.url} className={link}>{source.title}</a></span>)}.</> : null}
      </p>
    </div>
  )
}
