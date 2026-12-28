import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Logo } from "@/components/logo"
import { Inline } from "@/components/courses/chapter-blocks"
import { getCourse } from "@/lib/courses/config"
import { getCourseChapter } from "@/lib/courses/content"
import { cn } from "@/lib/utils"
import { verifyToolkitToken } from "@/lib/courses/toolkit-token"

export const dynamic = "force-dynamic"

/** Result, Check, Success criterion, When, How to check: the same widths in every table, with the last taking the rest. */
const COLUMNS = ["25mm", "60mm", "36mm", "22mm", "auto"]
/** One of these is marked in every row. "Needs build" is for what a design file cannot show. */
const RESULTS = ["Pass", "Fail", "Needs build"]

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  return { title: { absolute: `Design review checklist: ${getCourse(slug)?.title ?? "Accessibility.build"}` }, robots: { index: false, follow: false } }
}

/**
 * Print render target for the checklist PDF. Buyer-only course content: reachable only with a
 * short-lived signed token that the download route creates after checking course access.
 */
export default async function ChecklistPrintPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ slug }, { t }] = await Promise.all([params, searchParams])
  const course = getCourse(slug)
  if (!course || !verifyToolkitToken(slug, t)) notFound()
  const chapter = await getCourseChapter(slug, "design-review-checklist")
  if (!chapter) notFound()
  const intro = chapter.blocks.find((b) => b.type === "p")
  // The lesson says how often to run each kind of row and what to write in the Result column.
  const how = chapter.blocks.find((b) => b.type === "callout" && b.kind === "exam-focus")
  return (
    <div className="bg-white px-px text-[#0f172a]" style={{ fontSize: 12 }}>
      <style>{"@page { size: A4; margin: 14mm 12mm 16mm; } html, body { background: #fff; margin: 0; } table { page-break-inside: auto; } tr, section { page-break-inside: avoid; } h2, thead { break-after: avoid; } tbody tr:first-child { break-before: avoid; }"}</style>
      <header className="flex items-center justify-between border-b-2 border-[#1e3a8a] pb-3">
        <p className="flex items-center gap-2 text-[15px] font-bold"><Logo className="h-7 w-7" foreground="#1e3a8a" background="#ffffff" />Accessibility.build</p>
        <p className="text-[11px] text-[#3f4a63]">{course.title}</p>
      </header>
      <h1 className="mt-5 text-[24px] font-extrabold tracking-tight">Design review checklist</h1>
      {intro && intro.type === "p" ? <p className="mt-2 max-w-[160mm] leading-relaxed text-[#3f4a63]"><Inline text={intro.text} /></p> : null}
      {how && how.type === "callout" ? (
        <section className="mt-3 rounded border-2 border-[#1e3a8a] bg-[#eef2ff] px-3 py-2">
          <h2 className="text-[13px] font-bold text-[#1e3a8a]">{how.title}</h2>
          {how.text.split("\n").filter(Boolean).map((t, i) => <p key={i} className="mt-1 leading-relaxed"><Inline text={t} /></p>)}
        </section>
      ) : null}
      {chapter.blocks.map((b, i) => {
        if (b.type === "h2") return <h2 key={i} className="mt-6 border-b border-[#c7d2fe] pb-1 text-[16px] font-bold text-[#1e3a8a]">{b.text}</h2>
        if (b.type !== "table") return null
        return (
          <table key={i} className={cn("mt-2 w-[calc(100%-2px)] border-collapse text-left", b.headers.length === COLUMNS.length - 1 && "table-fixed")}>
            <caption className="sr-only">{b.caption}</caption>
            {b.headers.length === COLUMNS.length - 1 ? <colgroup>{COLUMNS.map((w, k) => <col key={k} style={{ width: w }} />)}</colgroup> : null}
            <thead><tr className="bg-[#eef2ff]"><th scope="col" className="border border-[#c7d2fe] p-1.5">Result</th>{b.headers.map((h) => <th key={h} scope="col" className="border border-[#c7d2fe] p-1.5">{h}</th>)}</tr></thead>
            <tbody>
              {b.rows.map((r, j) => (
                <tr key={j} className="align-top">
                  <td className="border border-[#c7d2fe] p-1.5">
                    <ul role="list" className="space-y-0.5 text-[10px] leading-tight">
                      {RESULTS.map((r) => <li key={r} className="flex items-center gap-1.5 whitespace-nowrap"><span role="img" aria-label="Empty box:" className="inline-block h-3 w-3 shrink-0 border-2 border-[#1e3a8a]" />{r}</li>)}
                    </ul>
                  </td>
                  {r.map((c, k) => k === 0 ? <th key={k} scope="row" className="border border-[#c7d2fe] p-1.5 font-semibold"><Inline text={c} /></th> : <td key={k} className="border border-[#c7d2fe] p-1.5"><Inline text={c} /></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )
      })}
      <footer className="mt-6 border-t border-[#c7d2fe] pt-2 text-[10px] text-[#3f4a63]">For course participants of {course.title}. A design review covers what a design can show; confirm the built product with developers and testing.</footer>
    </div>
  )
}
