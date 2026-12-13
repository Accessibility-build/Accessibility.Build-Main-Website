"use client"

import { useId, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type { CaseTheme } from "@/lib/case-studies"

// The browsable list on /cases. It receives plain data from the server page so
// the full list is in the HTML before hydration; the theme buttons only narrow
// what is already there. Without JavaScript every study is still listed.

export interface CaseIndexEntry {
  slug: string
  title: string
  citation: string
  summary: string
  court: string
  year: number
  rulingDate: string
  keyRuling: string
  standard: string
  money: string
  endedBy: string
  country: string
  readingMinutes: number
  themes: CaseTheme[]
}

export interface CaseIndexTheme {
  id: CaseTheme
  label: string
  question: string
}

export function CaseIndexBrowser({
  entries,
  themes,
}: {
  entries: CaseIndexEntry[]
  themes: CaseIndexTheme[]
}) {
  const [active, setActive] = useState<CaseTheme | "all">("all")
  const groupLabelId = useId()

  const visible = useMemo(
    () => (active === "all" ? entries : entries.filter((e) => e.themes.includes(active))),
    [active, entries],
  )
  const activeTheme = themes.find((t) => t.id === active)
  const themeLabel = (id: CaseTheme) => themes.find((t) => t.id === id)?.label ?? id

  return (
    <div>
      <div className="border-y border-slate-200 py-5 dark:border-slate-800">
        <p
          id={groupLabelId}
          className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400"
        >
          Filter by question
        </p>
        <div role="group" aria-labelledby={groupLabelId} className="mt-3 flex flex-wrap gap-2">
          <FilterButton pressed={active === "all"} onClick={() => setActive("all")} count={entries.length}>
            All studies
          </FilterButton>
          {themes.map((theme) => {
            const count = entries.filter((e) => e.themes.includes(theme.id)).length
            if (count === 0) return null
            return (
              <FilterButton
                key={theme.id}
                pressed={active === theme.id}
                onClick={() => setActive(theme.id)}
                count={count}
              >
                {theme.label}
              </FilterButton>
            )
          })}
        </div>
        <p
          aria-live="polite"
          className="mt-4 max-w-[70ch] text-sm leading-6 text-slate-600 dark:text-slate-400"
        >
          {activeTheme ? (
            <>
              <span className="font-semibold text-slate-900 dark:text-white">
                {visible.length} of {entries.length} studies.
              </span>{" "}
              {activeTheme.question}
            </>
          ) : (
            <>
              <span className="font-semibold text-slate-900 dark:text-white">
                All {entries.length} studies,
              </span>{" "}
              newest ruling first.
            </>
          )}
        </p>
      </div>

      <ol className="divide-y divide-slate-200 dark:divide-slate-800">
        {visible.map((entry) => (
          <li key={entry.slug}>
            <article
              aria-labelledby={`case-${entry.slug}`}
              className="grid grid-cols-1 gap-x-10 gap-y-5 py-10 md:grid-cols-[6.5rem_minmax(0,1fr)] xl:grid-cols-[6.5rem_minmax(0,1fr)_17rem]"
            >
              <div className="flex items-baseline gap-3 md:block">
                <p className="font-serif text-4xl font-semibold tabular-nums leading-none text-slate-900 dark:text-white">
                  {entry.year}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400 md:mt-2">{entry.country}</p>
              </div>

              <div className="min-w-0">
                <h3
                  id={`case-${entry.slug}`}
                  className="text-wrap-balance font-serif text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl"
                >
                  <Link
                    href={`/cases/${entry.slug}`}
                    className="decoration-teal-700/50 underline-offset-4 hover:text-teal-800 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:decoration-teal-300/50 dark:hover:text-teal-300 dark:focus-visible:ring-offset-slate-950"
                  >
                    {entry.title}
                  </Link>
                </h3>
                <p className="mt-2 break-words font-mono text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {entry.citation}
                </p>

                <div className="mt-5 border-l-2 border-teal-700 pl-4 dark:border-teal-400">
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                    {entry.court}, {entry.rulingDate}
                  </p>
                  <p className="mt-1.5 max-w-[62ch] text-[1.0625rem] font-medium leading-7 text-slate-900 dark:text-slate-100">
                    {entry.keyRuling}
                  </p>
                </div>

                <p className="mt-4 max-w-[64ch] leading-7 text-slate-700 dark:text-slate-300">
                  {entry.summary}
                </p>

                <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                  <span className="sr-only">Themes: </span>
                  {entry.themes.map((t, i) => (
                    <span key={t}>
                      {i > 0 ? <span aria-hidden="true"> &middot; </span> : null}
                      {i > 0 ? <span className="sr-only">, </span> : null}
                      {themeLabel(t)}
                    </span>
                  ))}
                </p>

                <p className="mt-5">
                  <Link
                    href={`/cases/${entry.slug}`}
                    aria-describedby={`case-${entry.slug}`}
                    className="group inline-flex items-center gap-1.5 text-sm font-semibold text-teal-800 underline decoration-teal-800/30 underline-offset-4 hover:decoration-teal-800 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:text-teal-300 dark:decoration-teal-300/30 dark:hover:decoration-teal-300 dark:focus-visible:ring-offset-slate-950"
                  >
                    Read the study, {entry.readingMinutes} minutes
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </Link>
                </p>
              </div>

              <dl className="grid grid-cols-1 content-start gap-x-6 gap-y-4 self-start border-t border-slate-200 pt-5 text-sm sm:grid-cols-3 md:col-start-2 xl:col-start-auto xl:grid-cols-1 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0 dark:border-slate-800">
                <IndexFact label="Standard named" value={entry.standard} />
                <IndexFact label="Money on the record" value={entry.money} />
                <IndexFact label="How it ended" value={entry.endedBy} />
              </dl>
            </article>
          </li>
        ))}
      </ol>
    </div>
  )
}

function FilterButton({
  pressed,
  onClick,
  count,
  children,
}: {
  pressed: boolean
  onClick: () => void
  count: number
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-[2.75rem] items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors motion-reduce:transition-none",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950",
        pressed
          ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
          : "border-slate-300 bg-white text-slate-800 hover:border-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:border-slate-500",
      )}
    >
      {children}
      <span
        className={cn(
          "rounded-full px-1.5 text-xs tabular-nums",
          pressed
            ? "bg-white/20 text-white dark:bg-slate-900/15 dark:text-slate-900"
            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
        )}
      >
        <span className="sr-only">(</span>
        {count}
        <span className="sr-only"> studies)</span>
      </span>
    </button>
  )
}

function IndexFact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 leading-6 text-slate-900 dark:text-slate-100">{value}</dd>
    </div>
  )
}
