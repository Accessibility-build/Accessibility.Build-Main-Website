import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/lib/utils"
import {
  BROWSERS,
  BROWSER_NAME,
  OUTCOME_LABEL,
  allBrowsers,
  browserList,
  cellGroups,
  checksByPattern,
  data,
  demoName,
  findings,
  isTested,
  libraries,
  patternById,
  targetFor,
  type CellGroup,
  type Check,
  type Finding,
  type Library,
  type Outcome,
} from "./data"

// Server-rendered parts of the component library study.
//
// Every outcome is a word. The small mark beside it has its own shape as well as
// its own colour and is hidden from assistive technology, so nothing depends on
// colour (WCAG 1.4.1). There are no hover tooltips (WCAG 1.4.13). Wide tables sit
// in a focusable, named scroll region.

export const BENCH_CSS = `
.clb{--c-pass:#14996a;--c-fail:#be123c;--c-dev:#256abf;--c-warn:#b45309;--c-mute:#64748b}
.dark .clb{--c-pass:#199e70;--c-fail:#fb7185;--c-dev:#6da7ec;--c-warn:#d97706;--c-mute:#94a3b8}
@media (forced-colors: active){.clb-mark{forced-color-adjust:none}}
`

export const linkCls = "font-medium text-teal-700 underline underline-offset-2 dark:text-teal-300"
export const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/60 sm:p-8"
const regionCls =
  "relative overflow-x-auto rounded-2xl border border-slate-200 bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-800 dark:bg-slate-900/60 dark:focus-visible:outline-blue-400"
const th = "border-b border-slate-200 bg-slate-50 px-3 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
const td = "border-b border-slate-100 px-3 py-2.5 align-top dark:border-slate-800"

const MARK: Record<Outcome, CSSProperties> = {
  pass: { background: "var(--c-pass)", borderRadius: "9999px" },
  fail: { background: "var(--c-fail)" },
  "documented deviation": { background: "linear-gradient(to top, var(--c-dev) 50%, transparent 50%)", boxShadow: "inset 0 0 0 1.5px var(--c-dev)" },
  inconsistent: { background: "repeating-linear-gradient(45deg, var(--c-warn) 0 2px, transparent 2px 4px)", boxShadow: "inset 0 0 0 1.5px var(--c-warn)" },
  "could not test": { background: "transparent", boxShadow: "inset 0 0 0 1.5px var(--c-mute)" },
  "not applicable": { background: "transparent", boxShadow: "inset 0 0 0 1.5px var(--c-mute)", borderRadius: "9999px" },
}
const TONE: Record<Outcome, string> = {
  pass: "bg-emerald-50 text-emerald-900 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:ring-emerald-900",
  fail: "bg-rose-50 text-rose-900 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-200 dark:ring-rose-900",
  "documented deviation": "bg-blue-50 text-blue-900 ring-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:ring-blue-900",
  inconsistent: "bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-900",
  "could not test": "bg-slate-100 text-slate-800 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
  "not applicable": "bg-slate-100 text-slate-800 ring-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700",
}

export function OutcomeBadge({ outcome, className }: { outcome: Outcome; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm px-2 py-0.5 text-xs font-semibold ring-1", TONE[outcome], className)}>
      <span aria-hidden="true" className="clb-mark inline-block h-2.5 w-2.5 shrink-0 rounded-[2px]" style={MARK[outcome]} />
      {OUTCOME_LABEL[outcome]}
    </span>
  )
}

export function BasisTag({ check }: { check: Check }) {
  return check.basis === "WCAG" && check.criterion ? (
    <a href={check.criterion.url} className="inline-flex min-h-6 items-center whitespace-nowrap rounded-sm bg-slate-900 px-1.5 text-xs font-semibold text-white underline-offset-2 hover:underline dark:bg-white dark:text-slate-900">
      WCAG {check.criterion.sc}
    </a>
  ) : (
    <a href={check.source} className="inline-flex min-h-6 items-center whitespace-nowrap rounded-sm px-1.5 text-xs font-semibold text-slate-800 underline-offset-2 ring-1 ring-slate-400 hover:underline dark:text-slate-200 dark:ring-slate-500">
      APG
    </a>
  )
}

/** A cell: one outcome word, or one per group of browsers when the browsers differ. */
function Cell({ groups }: { groups: CellGroup[] }) {
  if (groups.length === 1) return <OutcomeBadge outcome={groups[0].outcome} />
  return (
    <ul className="space-y-1.5">
      {groups.map((g) => (
        <li key={g.outcome + g.browsers.join("")}>
          <OutcomeBadge outcome={g.outcome} />
          <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-400">{g.browsers.map((b) => BROWSER_NAME[b]).join(", ")}</span>
        </li>
      ))}
    </ul>
  )
}

/** Checks down the side, libraries (alphabetical) across the top, a text outcome in every cell. */
export function PatternTable({ pattern }: { pattern: string }) {
  const p = patternById.get(pattern)!
  const checks = checksByPattern(pattern)
  const caption = `${p.name}: outcome of each check for each library's documentation demo`
  return (
    <div tabIndex={0} role="region" aria-label={caption} className={regionCls}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(th, "min-w-[15rem]")}>Check</th>
            <th scope="col" className={th}>Basis</th>
            {libraries.map((l) => {
              const t = targetFor(l.id, pattern)
              return (
                <th key={l.id} scope="col" className={cn(th, "min-w-[7.5rem]")}>
                  {l.name}
                  {isTested(t) ? <span className="mt-0.5 block font-normal normal-case tracking-normal">{t.component} demo</span> : null}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="text-slate-700 dark:text-slate-300">
          {checks.map((c) => (
            <tr key={c.id} className="even:bg-slate-50/60 dark:even:bg-slate-900/40">
              <th scope="row" className={cn(td, "text-left font-medium text-slate-900 dark:text-white")}>{c.label}</th>
              <td className={td}><BasisTag check={c} /></td>
              {libraries.map((l) => {
                const t = targetFor(l.id, pattern)
                return (
                  <td key={l.id} className={td}>
                    {isTested(t) ? (
                      <Cell groups={cellGroups(t.results[c.id])} />
                    ) : (
                      <span className="text-xs text-slate-600 dark:text-slate-400">{t?.status === "could not test" ? "Demo not tested" : "No such component"}</span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Observation({ f }: { f: Pick<Finding, "observation" | "link" | "outcome"> }) {
  return (
    <>
      {f.observation}
      {f.link ? (
        <>
          {" "}
          <a href={f.link} className={linkCls}>The library&apos;s documentation on this behaviour</a>.
        </>
      ) : null}
    </>
  )
}

/** What was written down for every result in a pattern that was not a pass. */
export function PatternNotes({ pattern }: { pattern: string }) {
  const list = findings.filter((f) => f.check.pattern === pattern)
  const untested = libraries.map((l) => ({ l, t: targetFor(l.id, pattern) })).filter((x) => x.t && !isTested(x.t))
  if (list.length === 0 && untested.length === 0)
    return <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400">Every check passed in {allBrowsers} for every demo tested.</p>
  return (
    <ul className="mt-5 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
      {list.map((f) => (
        <li key={f.library.id + f.check.id + f.outcome + f.browsers.join("")} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <strong className="font-semibold text-slate-900 dark:text-white">{demoName(f.target)}</strong>
            <span>{f.check.label}</span>
            <OutcomeBadge outcome={f.outcome} />
            <span className="text-slate-600 dark:text-slate-400">in {browserList(f.browsers)}</span>
          </p>
          <p className="mt-1.5"><Observation f={f} /></p>
        </li>
      ))}
      {untested.map(({ l, t }) => (
        <li key={l.id} className="rounded-xl border border-dashed border-slate-300 p-4 dark:border-slate-700">
          <strong className="font-semibold text-slate-900 dark:text-white">
            {l.name}{t!.component ? ` ${t!.component} demo` : ""}:
          </strong>{" "}
          {t!.status === "no such component" ? "no such component. " : "not tested. "}
          {(t as { note: string }).note}
        </li>
      ))}
    </ul>
  )
}

/** One library: what was tested, on which versions, and what was observed. No totals, no score. */
export function LibrarySummary({ library, headingLevel = "h3" }: { library: Library; headingLevel?: "h3" | "h4" }) {
  const H = headingLevel
  const rows = data.patterns.map((p) => ({ p, t: targetFor(library.id, p.id) }))
  const mine = findings.filter((f) => f.library.id === library.id)
  return (
    <li className={card}>
      <H className="text-xl font-semibold text-slate-900 dark:text-white">{library.name}</H>
      <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm text-slate-700 dark:text-slate-300 sm:grid-cols-2">
        <div className="flex gap-2">
          <dt className="text-slate-600 dark:text-slate-400">npm package</dt>
          <dd><code className="font-mono text-xs">{library.npm}</code>, latest {library.npmLatest}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-slate-600 dark:text-slate-400">Version shown in the documentation</dt>
          <dd>{library.docsVersionShown ?? "not shown on the pages tested"}</dd>
        </div>
      </dl>
      <ul className="mt-5 space-y-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
        {rows.map(({ p, t }) => {
          const list = mine.filter((f) => f.check.pattern === p.id)
          return (
            <li key={p.id}>
              <p>
                <strong className="font-semibold text-slate-900 dark:text-white">{p.name}:</strong>{" "}
                {isTested(t) ? (
                  <>
                    <a href={t.url} className={linkCls}>{library.name} {t.component} demo</a>
                    {list.length === 0
                      ? `. Every check passed in ${allBrowsers}.`
                      : ". The results below were not a pass. Every other check passed in " + allBrowsers + "."}
                  </>
                ) : (
                  <>{t?.status === "no such component" ? "no such component. " : `${t?.component ? `the ${t.component} demo was ` : ""}not tested. `}{(t as { note?: string } | undefined)?.note}</>
                )}
              </p>
              {isTested(t) && t.choice ? <p className="mt-1 text-slate-600 dark:text-slate-400">Why this component: {t.choice}</p> : null}
              {list.length > 0 ? (
                <ul className="mt-2 space-y-2 border-l-2 border-slate-200 pl-4 dark:border-slate-700">
                  {list.map((f) => (
                    <li key={f.check.id + f.outcome + f.browsers.join("")}>
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-medium text-slate-900 dark:text-white">{f.check.label}</span>
                        <BasisTag check={f.check} />
                        <OutcomeBadge outcome={f.outcome} />
                        <span className="text-slate-600 dark:text-slate-400">in {browserList(f.browsers)}</span>
                      </span>
                      <span className="mt-1 block"><Observation f={f} /></span>
                    </li>
                  ))}
                </ul>
              ) : null}
              {isTested(t) && t.activation ? (
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  {t.activation === "automatic" ? "A tab was selected as soon as it received focus." : `A focused tab was selected with ${t.activation.includes("Space") ? "Space" : "Enter"}, not on focus.`} The APG allows both.
                </p>
              ) : null}
              {isTested(t) && t.notes?.length ? <p className="mt-1 text-slate-600 dark:text-slate-400">{t.notes.join(" ")}</p> : null}
            </li>
          )
        })}
      </ul>
    </li>
  )
}

/** A plain two or more column table in a named scroll region. */
export function SimpleTable({ caption, head, rows, className }: { caption: string; head: string[]; rows: { key: string; cells: ReactNode[] }[]; className?: string }) {
  return (
    <div tabIndex={0} role="region" aria-label={caption} className={cn(regionCls, className)}>
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col" className={th}>{h}</th>)}</tr>
        </thead>
        <tbody className="text-slate-700 dark:text-slate-300">
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className={cn(td, "text-left font-medium text-slate-900 dark:text-white")}>{c}</th>
                ) : (
                  <td key={i} className={td}>{c}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export { BROWSERS }
