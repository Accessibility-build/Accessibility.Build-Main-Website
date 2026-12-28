"use client"

import { useMemo, useState, type RefObject } from "react"
import Link from "next/link"
import { AlertTriangle, CalendarPlus, ClipboardCopy, Pencil, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  NEXT_DATE_CAVEAT,
  NEXT_DATE_LABEL,
  PAST_DATE_LABEL,
  buildCalendarFile,
  buildSummaryText,
  calendarDeadlines,
  enforcementSentence,
  statusLabel,
  type ResultGroup,
  type ResultRow,
} from "@/lib/law-finder/results"
import type { FinderData, Group } from "@/lib/law-finder/types"
import { linkClass, primaryButtonClass, secondaryButtonClass } from "./fields"

// The results screen. Three groups, in a fixed order, each a list of laws. The
// group is always written out in the heading, never shown by colour alone.
//
// On a wide screen each law is one row: what it is and why on the left, the
// standard, date and enforcement on the right, so the same fact is in the same
// place down the list. The laws that do not appear to apply sit two to a row.

const GROUP_INTRO: Record<Group, string> = {
  likely: "The text of the law, or its regulator's guidance, covers an organisation that gave your answers.",
  may: "One of your answers leaves a condition open, or the law's reach to websites or to organisations based elsewhere is decided by courts rather than its text. Each one says what to check.",
  not: "From what you told us, you do not appear to fall within the scope each of these laws states. A different answer would change the result, and laws we do not cover may still apply.",
}

const GROUP_BORDER: Record<Group, string> = {
  likely: "border-l-blue-700 dark:border-l-blue-300",
  may: "border-l-amber-600 dark:border-l-amber-300",
  not: "border-l-slate-500 dark:border-l-slate-400",
}

const dtClass = "text-sm font-semibold text-slate-900 dark:text-white"
const ddClass = "mt-1 text-slate-700 dark:text-slate-300 leading-relaxed"
const tagClass = "inline-block rounded border border-slate-500 dark:border-slate-400 px-2 py-0.5 text-xs font-semibold text-slate-800 dark:text-slate-200"

function Tags({ row }: { row: ResultRow }) {
  const status = statusLabel(row.card.status)
  if (!status && row.card.kind !== "protection") return null
  return (
    <p className="mt-2 flex flex-wrap gap-2">
      {status ? <span className={tagClass}>Status: {status}</span> : null}
      {row.card.kind === "protection" ? <span className={tagClass}>A protection for defendants, not an accessibility duty</span> : null}
    </p>
  )
}

function LawDetail({ row }: { row: ResultRow }) {
  const { card, outcome } = row
  return (
    <li className={cn("rounded-lg border border-slate-300 dark:border-slate-700 border-l-4 p-5 xl:p-6", GROUP_BORDER[outcome.group])}>
      <div className="grid gap-6 xl:grid-cols-2 xl:gap-10">
        <div className="min-w-0">
          <h4 className="text-lg font-semibold text-slate-900 dark:text-white">{card.name}</h4>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {card.jurisdiction}
            {card.citation && row.showDetail ? `. ${card.citation}` : ""}
          </p>
          {row.showDetail ? <Tags row={row} /> : null}
          {row.showDetail && card.statusNote && statusLabel(card.status) ? (
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{card.statusNote}</p>
          ) : null}
          <dl className="mt-4">
            <div>
              <dt className={dtClass}>Why</dt>
              <dd className={ddClass}>
                {outcome.reason}
                {outcome.note ? <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{outcome.note}</span> : null}
              </dd>
            </div>
          </dl>
          <p className="mt-4">
            <Link href={card.href} className={linkClass}>
              {card.hrefLabel}
              <span className="sr-only">: more on {card.name}</span>
            </Link>
          </p>
        </div>
        {row.showDetail ? (
          <dl className="min-w-0 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-700 xl:border-l xl:border-t-0 xl:pl-10 xl:pt-0">
            <div>
              <dt className={dtClass}>Standard the law names</dt>
              <dd className={ddClass}>
                {row.standard.version}
                {row.standard.note ? <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">{row.standard.note}</span> : null}
              </dd>
            </div>
            {row.pastKeyDate ? (
              <div>
                <dt className={dtClass}>{PAST_DATE_LABEL}</dt>
                <dd className={ddClass}>{row.pastKeyDate}</dd>
              </div>
            ) : null}
            <div>
              <dt className={dtClass}>{NEXT_DATE_LABEL}</dt>
              <dd className={ddClass}>
                {row.deadlineText}
                {row.upcoming[0] ? (
                  <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">Applies to: {row.upcoming[0].appliesTo}</span>
                ) : null}
                {row.upcoming.length > 1 ? (
                  <span className="mt-1 block text-sm text-slate-600 dark:text-slate-400">
                    {row.upcoming.length - 1 === 1 ? "1 later date is" : `${row.upcoming.length - 1} later dates are`} in the calendar file below.
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className={dtClass}>Penalty or enforcement</dt>
              <dd className={ddClass}>
                {enforcementSentence(card)} {card.penalty}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="min-w-0 border-t border-slate-200 pt-5 text-sm leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-400 xl:border-l xl:border-t-0 xl:pl-10 xl:pt-0">
            We do not show a standard, date or penalty for this law here, because we could not confirm its scope in its own text.
          </p>
        )}
      </div>
    </li>
  )
}

function LawBrief({ row }: { row: ResultRow }) {
  const { card, outcome } = row
  return (
    <li className={cn("rounded-lg border border-slate-300 dark:border-slate-700 border-l-4 p-4", GROUP_BORDER.not)}>
      <h4 className="font-semibold text-slate-900 dark:text-white">
        {card.name} <span className="font-normal text-slate-600 dark:text-slate-400">({card.jurisdiction})</span>
      </h4>
      <p className="mt-1 text-slate-700 dark:text-slate-300 leading-relaxed">{outcome.reason}</p>
      {outcome.note ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{outcome.note}</p> : null}
      <p className="mt-2 text-sm">
        <Link href={card.href} className={linkClass}>
          {card.hrefLabel}
          <span className="sr-only">: more on {card.name}</span>
        </Link>
      </p>
    </li>
  )
}

interface Props {
  data: FinderData
  groups: ResultGroup[]
  /** ISO date the results were worked out on. */
  today: string
  headingRef: RefObject<HTMLHeadingElement | null>
  onChangeAnswers: () => void
  onReset: () => void
}

export default function LawFinderResults({ data, groups, today, headingRef, onChangeAnswers, onReset }: Props) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle")
  const summary = useMemo(() => buildSummaryText(groups, today), [groups, today])
  const deadlines = useMemo(() => calendarDeadlines(groups), [groups])
  const count = (group: Group) => groups.find((g) => g.group === group)?.rows.length ?? 0

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(summary)
      setCopyState("copied")
    } catch {
      setCopyState("failed")
    }
  }

  const download = () => {
    const blob = new Blob([buildCalendarFile(data, deadlines)], { type: "text/calendar;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = url
    anchor.download = "accessibility-law-deadlines.ics"
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <section aria-labelledby="finder-step-heading">
      <h2 id="finder-step-heading" ref={headingRef} tabIndex={-1} className="scroll-mt-28 text-2xl font-bold text-slate-900 dark:text-white outline-none">
        Your results
      </h2>
      <p className="mt-3 max-w-3xl text-slate-700 dark:text-slate-300 leading-relaxed">
        From your answers, {count("likely")} {count("likely") === 1 ? "law" : "laws"} likely {count("likely") === 1 ? "applies" : "apply"}, {count("may")}{" "}
        may apply and {count("not")} {count("not") === 1 ? "does" : "do"} not appear to apply, out of the {data.laws.length} we cover.
      </p>
      <ul className="mt-6 grid list-none gap-4 p-0 sm:grid-cols-3">
        {groups.map((group) => (
          <li key={group.group}>
            <a
              href={`#finder-group-${group.group}`}
              className={cn(
                "flex h-full flex-col rounded-lg border border-l-4 border-slate-300 p-4 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300",
                GROUP_BORDER[group.group],
              )}
            >
              <span className="text-sm font-semibold text-slate-900 underline decoration-slate-400 underline-offset-4 dark:text-white">{group.label}</span>
              <span className="mt-2 text-slate-700 dark:text-slate-300">
                <span className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{group.rows.length}</span>{" "}
                {group.rows.length === 1 ? "law" : "laws"}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-start gap-3 rounded-lg border border-slate-400 dark:border-slate-500 bg-slate-50 dark:bg-slate-900 p-4 text-slate-800 dark:text-slate-200 leading-relaxed">
        <AlertTriangle className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
        <span className="max-w-4xl">
          This is guidance, not legal advice. The text of each law decides whether it applies to you, and a lawyer who knows your facts is the person to
          confirm it. Dates and penalties come from our laws tracker and deadlines list (deadlines last reviewed {data.deadlinesReviewedOn}).{" "}
          {NEXT_DATE_CAVEAT}
        </span>
      </p>

      <div className="mt-10 space-y-12">
        {groups.map((group) => (
          <section key={group.group} aria-labelledby={`finder-group-${group.group}`}>
            <h3 id={`finder-group-${group.group}`} tabIndex={-1} className="scroll-mt-36 text-xl font-bold text-slate-900 outline-none dark:text-white">
              {group.label} <span className="font-normal text-slate-600 dark:text-slate-400">({group.rows.length})</span>
            </h3>
            <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{GROUP_INTRO[group.group]}</p>
            {group.rows.length === 0 ? (
              <p className="mt-4 text-slate-700 dark:text-slate-300">None of the laws we cover fell in this group.</p>
            ) : (
              <ul className={cn("mt-4 grid list-none gap-4 p-0", group.group === "not" && "md:grid-cols-2")}>
                {group.rows.map((row) => (group.group === "not" ? <LawBrief key={row.card.id} row={row} /> : <LawDetail key={row.card.id} row={row} />))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <section aria-labelledby="finder-keep-heading" className="mt-12 border-t border-slate-200 dark:border-slate-700 pt-8">
        <h3 id="finder-keep-heading" tabIndex={-1} className="scroll-mt-36 text-xl font-bold text-slate-900 outline-none dark:text-white">
          Keep these results
        </h3>
        <div className="mt-1 grid gap-6 xl:grid-cols-2 xl:gap-10">
        <div className="min-w-0">
        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          Nothing is saved when you leave this page. Copy the summary, or add the dates to your calendar. Both are made in your browser.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={copy} className={primaryButtonClass}>
            <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
            Copy summary
          </button>
          {deadlines.length > 0 ? (
            <button type="button" onClick={download} className={secondaryButtonClass}>
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              Download {deadlines.length === 1 ? "1 deadline" : `${deadlines.length} deadlines`} (.ics)
            </button>
          ) : null}
        </div>
        <p role="status" className="mt-3 min-h-6 text-sm text-slate-700 dark:text-slate-300">
          {copyState === "copied" ? "Summary copied to the clipboard." : null}
          {copyState === "failed" ? "Your browser blocked the copy. Select the text in the box below and copy it from there." : null}
        </p>
        {deadlines.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">
            None of the laws in the first two groups has an upcoming date in our deadlines list, so there is no calendar file to download. See every date
            we track on the{" "}
            <Link href="/compliance/deadlines" className={linkClass}>
              compliance deadlines page
            </Link>
            .
          </p>
        ) : (
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            The calendar file uses the same event ids as our{" "}
            <Link href="/compliance/deadlines" className={linkClass}>
              compliance deadlines feed
            </Link>
            , so a calendar that also subscribes to the feed shows each date once.
          </p>
        )}
        </div>
        <div className="min-w-0">
          <label htmlFor="finder-plain-text" className="block text-sm font-semibold text-slate-900 dark:text-white">
            Results as plain text
          </label>
          <textarea
            id="finder-plain-text"
            readOnly
            rows={12}
            value={summary}
            className="mt-2 block w-full rounded-lg border border-slate-500 dark:border-slate-400 bg-white dark:bg-slate-900 p-3 font-mono text-sm text-slate-900 dark:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"
          />
        </div>
        </div>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 dark:border-slate-700 pt-6">
        <button type="button" onClick={onChangeAnswers} className={secondaryButtonClass}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Change my answers
        </button>
        <button type="button" onClick={onReset} className={secondaryButtonClass}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Start again
        </button>
      </div>
    </section>
  )
}
