import { Fragment, type ReactNode } from "react"
import { AlertTriangle, CalendarClock, Check, Lightbulb, MousePointerClick, PenLine, Target, X, type LucideIcon } from "lucide-react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { Drawing } from "@/components/courses/drawing"
import { drawingScale } from "@/lib/courses/drawing-scale"
import { CourseWidget } from "@/components/courses/widgets/course-widget"

const LessonVideo = dynamic(() => import("@/components/courses/lesson-video").then((m) => m.LessonVideo), { loading: () => <p className="text-sm">Loading the video…</p> })
const DesignAudit = dynamic(() => import("@/components/courses/design-audit").then((m) => m.DesignAudit), { loading: () => <p className="text-sm">Loading the design audit…</p> })
import { cn } from "@/lib/utils"
import type { CourseBlock } from "@/lib/courses/types"

const URL_RE = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])/g

/** Inline markup used in course text: **bold**, `code`, bare URLs and [[href|lesson title]] links. Everything else is plain text. */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = []
  text.split(/(\*\*[^*]+\*\*|`[^`\n]+`|\[\[[^|\]]+\|[^\]]+\]\])/g).forEach((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      out.push(<strong key={i} className="font-semibold text-slate-900 dark:text-white"><Inline text={part.slice(2, -2)} /></strong>)
      return
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      out.push(<code key={i} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] text-slate-900 [overflow-wrap:anywhere] dark:bg-slate-800 dark:text-slate-100">{part.slice(1, -1)}</code>)
      return
    }
    const lesson = /^\[\[([^|\]]+)\|([^\]]+)\]\]$/.exec(part)
    if (lesson) {
      out.push(<Link key={i} href={lesson[1]} className="underline underline-offset-2 text-blue-700 hover:decoration-2 dark:text-blue-400">{lesson[2]}</Link>)
      return
    }
    part.split(URL_RE).forEach((seg, j) => {
      if (/^https?:\/\//.test(seg)) {
        out.push(
          <a key={`${i}-${j}`} href={seg} className="underline underline-offset-2 break-words text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300" rel="noopener noreferrer">
            {seg.replace(/^https?:\/\//, "").replace(/\/$/, "")}
          </a>
        )
      } else if (seg) out.push(<Fragment key={`${i}-${j}`}>{seg}</Fragment>)
    })
  })
  return <>{out}</>
}

/** Shown under "From the author" notes in the skills course. */
const AUTHOR_SIGNATURE = "Khushwant Parihar, CPACC"

const CALLOUT: Record<string, { label: string; cls: string; icon: LucideIcon; iconCls: string }> = {
  "exam-focus": { label: "Study focus", icon: Target, cls: "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/60", iconCls: "text-blue-700 dark:text-blue-300" },
  "memory-aid": { label: "Memory aid", icon: Lightbulb, cls: "border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/60", iconCls: "text-emerald-700 dark:text-emerald-300" },
  "watch-out": { label: "Watch out", icon: AlertTriangle, cls: "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/60", iconCls: "text-amber-800 dark:text-amber-300" },
  today: { label: "Since the Body of Knowledge was written", icon: CalendarClock, cls: "border-purple-300 bg-purple-50 dark:border-purple-800 dark:bg-purple-950/60", iconCls: "text-purple-700 dark:text-purple-300" },
}

/** Text keeps a comfortable line length; figures, tables, tools and audits use the full column. */
const MEASURE = "max-w-[46rem]"

/** `owner` is the signed-in reader, for what an exercise keeps in this browser. */
export function ChapterBlocks({ blocks, idPrefix, startIndex = 0, skills = false, owner }: { blocks: CourseBlock[]; idPrefix: string; startIndex?: number; skills?: boolean; owner?: string }) {
  return (
    <div className="space-y-5 text-[1.0625rem] leading-[1.75] text-slate-800 dark:text-slate-200">
      {blocks.map((b, i) => {
        const id = `${idPrefix}-${i + startIndex}`
        switch (b.type) {
          case "p":
            return <p key={i} className={MEASURE}><Inline text={b.text} /></p>
          case "h2":
            return <h2 key={i} id={id} className="max-w-[46rem] scroll-mt-4 border-t border-slate-200 pt-8 text-2xl font-bold tracking-tight text-slate-900 first:border-t-0 first:pt-0 dark:border-slate-800 dark:text-white"><Inline text={b.text} /></h2>
          case "h3":
            return <h3 key={i} id={id} className="max-w-[46rem] scroll-mt-4 pt-2 text-xl font-semibold text-slate-900 dark:text-white"><Inline text={b.text} /></h3>
          case "bullets":
            return <ul key={i} className="max-w-[46rem] list-disc space-y-2 pl-6 marker:text-slate-500 dark:marker:text-slate-400">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>
          case "numbered":
            return <ol key={i} className="max-w-[46rem] list-decimal space-y-2 pl-6 marker:font-semibold marker:text-slate-600 dark:marker:text-slate-400">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>
          case "table":
            return (
              <div key={i} className="[container-type:inline-size]">
              {/* Phones, and larger text in a narrow column: each row becomes a card of labelled values, so nothing hides off to the side. */}
              <section aria-labelledby={`${id}-cards`} className="space-y-3 md:[@container_(min-width:36rem)]:hidden">
                <p id={`${id}-cards`} className="text-base font-semibold text-slate-900 dark:text-white"><Inline text={b.caption} /></p>
                <ul role="list" className="space-y-3">
                  {b.rows.map((r, j) => (
                    <li key={j} className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
                      <p className="font-semibold text-slate-900 dark:text-white"><Inline text={r[0]} /></p>
                      <dl className="mt-2 space-y-2 text-base">
                        {/* A cell left empty in the table has nothing to label here. */}
                        {r.slice(1).map((c, k) => (c.trim() ? (
                          <div key={k}>
                            <dt className="text-sm font-semibold text-slate-600 dark:text-slate-400"><Inline text={b.headers[k + 1]} /></dt>
                            <dd><Inline text={c} /></dd>
                          </div>
                        ) : null))}
                      </dl>
                    </li>
                  ))}
                </ul>
              </section>
              <div role="region" aria-labelledby={`${id}-cap`} tabIndex={0} className="hidden max-w-[72rem] overflow-x-auto rounded-lg md:[@container_(min-width:36rem)]:block border border-slate-300 dark:border-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                <table className="w-full text-left text-sm">
                  <caption id={`${id}-cap`} className="px-3 py-2 text-left font-semibold text-slate-900 dark:text-white"><Inline text={b.caption} /></caption>
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white">
                    <tr>{b.headers.map((h, j) => <th key={j} scope="col" className="border-t border-slate-300 dark:border-slate-700 p-3 align-bottom"><Inline text={h} /></th>)}</tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-t border-slate-200 dark:border-slate-800 align-top">
                        {r.map((c, k) => k === 0
                          ? <th key={k} scope="row" className="p-3 font-semibold text-slate-900 dark:text-white min-w-[8rem]"><Inline text={c} /></th>
                          : <td key={k} className={cn("p-3", skills && r.length >= 5 ? "min-w-[7rem]" : "min-w-[10rem]")}><Inline text={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              </div>
            )
          case "keyterms":
            return (
              <section key={i} aria-labelledby={id} className="max-w-[72rem] border-t border-slate-200 pt-8 dark:border-slate-800">
                <h2 id={id} className="scroll-mt-4 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Key terms</h2>
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                  {b.items.map((t, j) => (
                    <div key={j} className="min-w-0 break-words rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                      <dt className="font-semibold text-slate-900 dark:text-white"><Inline text={t.term} /></dt>
                      <dd className="mt-1 text-base leading-relaxed text-slate-700 dark:text-slate-300"><Inline text={t.def} /></dd>
                    </div>
                  ))}
                </dl>
              </section>
            )
          case "callout": {
            if (b.kind === "author") {
              return (
                <aside key={i} aria-labelledby={id} className="max-w-[46rem] border-l-4 border-amber-600 bg-amber-50/60 py-4 pl-5 pr-4 dark:border-amber-500 dark:bg-amber-950/30">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                    <PenLine aria-hidden="true" className="h-4 w-4" />
                    From the author
                  </p>
                  <p id={id} className="mt-1.5 font-serif text-lg font-semibold text-slate-900 dark:text-white"><Inline text={b.title} /></p>
                  {b.text.split("\n").filter(Boolean).map((t, j) => <p key={j} className="mt-2 font-serif text-base leading-relaxed text-slate-800 dark:text-slate-200"><Inline text={t} /></p>)}
                  <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">{AUTHOR_SIGNATURE}</p>
                </aside>
              )
            }
            const base = b.kind === "exam-focus" && skills ? { ...CALLOUT["exam-focus"], label: "What you'll learn" } : CALLOUT[b.kind]
            const c = b.kind === "today" && skills ? { ...CALLOUT.today, label: "Current note" } : base ?? CALLOUT["watch-out"]
            const Icon = c.icon
            return (
              <div key={i} role="note" aria-labelledby={id} className={cn("max-w-[46rem] rounded-xl border p-5", c.cls)}>
                <p aria-hidden="true" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                  <Icon aria-hidden="true" className={cn("h-4 w-4", c.iconCls)} />
                  {c.label}
                </p>
                <p id={id} className="mt-1.5 font-semibold text-slate-900 dark:text-white">
                  <span className="sr-only">{c.label}: </span><Inline text={b.title} />
                </p>
                {b.text.split("\n").filter(Boolean).map((t, j) => <p key={j} className="mt-2 text-base leading-relaxed"><Inline text={t} /></p>)}
              </div>
            )
          }
          case "code":
            // The skills course's samples are short CSS and plain sentences, which lose nothing by wrapping, so
            // nobody has to scroll sideways to read them (1.4.10). Exam prep code keeps its lines and scrolls.
            if (skills) {
              return (
                <figure key={i} className="max-w-[72rem] space-y-2">
                  <figcaption className="text-sm font-semibold text-slate-900 dark:text-white"><Inline text={b.caption} /></figcaption>
                  <pre className="whitespace-pre-wrap rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 [overflow-wrap:anywhere] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"><code>{b.text}</code></pre>
                </figure>
              )
            }
            return (
              <figure key={i} className="max-w-[72rem] space-y-2">
                <figcaption id={`${id}-cap`} className="text-sm font-semibold text-slate-900 dark:text-white"><Inline text={b.caption} /></figcaption>
                <pre
                  tabIndex={0}
                  role="region"
                  aria-labelledby={`${id}-cap`}
                  className="overflow-x-auto rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm leading-relaxed text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                ><code>{b.text}</code></pre>
              </figure>
            )
          case "figure":
            return (
              <figure key={i} className="max-w-[72rem] overflow-hidden rounded-xl border border-slate-300 dark:border-slate-700">
                <Drawing svg={b.svg} alt={b.alt} label={b.caption} className="bg-white p-3 sm:p-5 [&>svg]:mx-auto [&>svg]:block [&>svg]:h-auto [&>svg]:w-full [&>svg]:max-w-4xl" />
                <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-base leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"><Inline text={b.caption} /></figcaption>
              </figure>
            )
          case "compare": {
            // Wide drawings go one under the other: side by side, their smallest words would fall under 9 px.
            const wide = b.items.some((item) => drawingScale(item.svg).width > 480)
            return (
              <figure key={i} aria-labelledby={`${id}-cap`} className={cn("space-y-3", wide ? "max-w-[46rem]" : "max-w-[72rem]")}>
                <figcaption id={`${id}-cap`} className="text-base font-semibold text-slate-900 dark:text-white"><Inline text={b.caption} /></figcaption>
                <ul role="list" className={cn("grid gap-4", b.items.length > 1 && !wide && "grid-cols-[repeat(auto-fit,minmax(min(100%,max(17rem,calc(50%_-_0.5rem))),1fr))]")}>
                  {b.items.map((item, j) => {
                    const avoid = item.verdict === "avoid"
                    const Icon = avoid ? X : Check
                    return (
                      <li key={j} className={cn("flex flex-col overflow-hidden rounded-xl border-2", avoid ? "border-red-700 dark:border-red-400" : "border-emerald-700 dark:border-emerald-400")}>
                        <p className={cn("flex items-center gap-2 px-4 py-2 text-sm font-bold", avoid ? "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200" : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200")}>
                          <Icon aria-hidden="true" focusable="false" strokeWidth={2.5} className="h-4 w-4 shrink-0" />
                          <span>{avoid ? "Avoid" : "Prefer"}<span className="font-semibold">: <Inline text={item.label} /></span></span>
                        </p>
                        <Drawing svg={item.svg} alt={item.alt} label={`${avoid ? "Avoid" : "Prefer"}: ${item.label}`} className="bg-white p-3 [&>svg]:block [&>svg]:h-auto [&>svg]:w-full" />
                        <p className="flex-1 border-t border-slate-200 px-4 py-3 text-base leading-relaxed dark:border-slate-800"><Inline text={item.note} /></p>
                      </li>
                    )
                  })}
                </ul>
              </figure>
            )
          }
          case "widget":
            return (
              <section key={i} aria-labelledby={id} className="max-w-[72rem] rounded-xl border border-blue-300 bg-blue-50/40 p-4 dark:border-blue-800 dark:bg-blue-950/30 sm:p-6">
                <p aria-hidden="true" className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-800 dark:text-blue-200">
                  <MousePointerClick aria-hidden="true" focusable="false" className="h-4 w-4" />Try it
                </p>
                <h3 id={id} className="mt-1 scroll-mt-4 text-xl font-semibold text-slate-900 dark:text-white"><span className="sr-only">Interactive: </span><Inline text={b.title} /></h3>
                <p className="mt-2 max-w-[46rem] text-base leading-relaxed"><Inline text={b.intro} /></p>
                <div className="mt-4"><CourseWidget widget={b.widget} preset={b.preset} idPrefix={id} /></div>
              </section>
            )
          case "video":
            return <LessonVideo key={i} headingId={id} title={b.title} videoId={b.videoId} duration={b.duration} credit={b.credit} license={b.license} url={b.url} sourceUrl={b.sourceUrl} summary={b.summary} />
          case "audit":
            return <DesignAudit key={i} headingId={id} title={b.title} intro={b.intro} alt={b.alt} canvas={b.canvas} elements={b.elements} owner={owner} />
          default:
            return null
        }
      })}
    </div>
  )
}
