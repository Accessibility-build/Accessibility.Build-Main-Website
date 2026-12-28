"use client"

import Link from "next/link"
import { useId, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import { StatusMark } from "./status-mark"
import { OUTCOME_TEXT, STATUS_TEXT, type MatrixEngine, type MatrixRow, type MatrixRule, type WcagLevel } from "./types"

// The filterable matrix on /research/wcag-automation-coverage.
//
// It is a real table: one <tbody> per criterion, holding the row of statuses and a second row
// with a native <details> that lists the rule ids. <details> keeps every rule id in the served
// HTML and works with the keyboard without any script. The criterion is a row header
// (scope="row"), and the cell that holds the rule lists points back at it with `headers`.
//
// The rows and engines arrive as props from the server page; this file never imports the dataset.

// Plain CSS for the parts that repeat hundreds of times, so the markup does not carry a long class
// list on every rule id. The scrolling region is a size container; each rule panel is sticky and as
// wide as the region (100cqw), not as wide as the table, with a viewport-based width as fallback.
// So on a narrow screen the rule lists stay in view and only the status columns scroll sideways.
const MATRIX_CSS = `
.wac-scroll{container-type:inline-size}
.wac-panel{position:sticky;left:.75rem;display:block;width:calc(100vw - 4rem);max-width:100%}
@supports (width:1cqw){.wac-panel{width:calc(100cqw - 1.5rem)}}
.wac-rules li{overflow-wrap:anywhere}
.wac-rules code{border-radius:.25rem;background:#fff;padding:.125rem .25rem;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:.8125rem;color:#0f172a;box-shadow:0 0 0 1px #e2e8f0}
.dark .wac-rules code{background:#020617;color:#fff;box-shadow:0 0 0 1px #334155}
`

const LEVELS: WcagLevel[] = ["A", "AA", "AAA"]

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-300"
const checkboxClass = cn("h-6 w-6 shrink-0 rounded border-slate-500 accent-teal-700 dark:accent-teal-400", focusRing)
const optionLabel = "inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-slate-200"
const legendClass = "text-sm font-semibold text-slate-900 dark:text-white"
const linkClass = cn("rounded-sm font-medium text-teal-800 underline underline-offset-2 hover:no-underline dark:text-teal-300", focusRing)
const subLine = "block text-xs leading-5 text-slate-600 dark:text-slate-400"
const headCell = "border-b border-slate-300 bg-slate-100 px-2 py-3 align-bottom font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
// This site's own auditor is the last column and is set apart from the engines other people publish.
const ownEdge = "border-l-2 border-slate-400 dark:border-slate-500"

function describeRule(rule: MatrixRule): string {
  const parts = [rule.says]
  if (rule.deprecated) parts.push("deprecated, not counted")
  else {
    if (rule.off) parts.push(`not in the default output: ${rule.off}`)
    if (rule.outcome === "none") parts.push(OUTCOME_TEXT.none)
  }
  return `${parts.join("; ")}.${rule.note ? ` ${rule.note}` : ""}`
}

interface CoverageMatrixProps {
  engines: MatrixEngine[]
  rows: MatrixRow[]
  principles: string[]
  caption: string
}

export function CoverageMatrix({ engines, rows, principles, caption }: CoverageMatrixProps) {
  const baseId = useId()
  const [levels, setLevels] = useState<WcagLevel[]>(LEVELS)
  const [principle, setPrinciple] = useState("all")
  const [shown, setShown] = useState<string[]>(() => engines.map((engine) => engine.id))
  const [onlyNoFailure, setOnlyNoFailure] = useState(false)

  const visibleEngines = useMemo(
    () => engines.map((engine, index) => ({ engine, index })).filter(({ engine }) => shown.includes(engine.id)),
    [engines, shown],
  )

  const visibleRows = useMemo(
    () =>
      rows.filter(
        (row) =>
          levels.includes(row.level) &&
          (principle === "all" || row.principle === principle) &&
          (!onlyNoFailure || !visibleEngines.some(({ index }) => row.cells[index].status === "fail")),
      ),
    [rows, levels, principle, onlyNoFailure, visibleEngines],
  )

  const filtered = levels.length !== LEVELS.length || principle !== "all" || shown.length !== engines.length || onlyNoFailure
  const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value])
  const reset = () => {
    setLevels(LEVELS)
    setPrinciple("all")
    setShown(engines.map((engine) => engine.id))
    setOnlyNoFailure(false)
  }

  return (
    <div>
      <style>{MATRIX_CSS}</style>
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:p-5">
        <div className="grid gap-5 lg:grid-cols-[auto_auto_1fr]">
          <fieldset>
            <legend className={legendClass}>Level</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {LEVELS.map((level) => (
                <label key={level} className={optionLabel}>
                  <input type="checkbox" className={checkboxClass} checked={levels.includes(level)} onChange={() => setLevels((current) => toggle(current, level))} />
                  {level}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor={`${baseId}-principle`} className={cn(legendClass, "block")}>
              Principle
            </label>
            <select
              id={`${baseId}-principle`}
              value={principle}
              onChange={(event) => setPrinciple(event.target.value)}
              className={cn("mt-2 h-10 w-full min-w-[12rem] rounded-md border border-slate-500 bg-white px-3 text-sm text-slate-900 dark:border-slate-400 dark:bg-slate-950 dark:text-white", focusRing)}
            >
              <option value="all">All four principles</option>
              {principles.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <fieldset>
            <legend className={legendClass}>Engines shown</legend>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
              {engines.map((engine) => (
                <label key={engine.id} className={optionLabel}>
                  <input type="checkbox" className={checkboxClass} checked={shown.includes(engine.id)} onChange={() => setShown((current) => toggle(current, engine.id))} />
                  {engine.label}
                  {engine.own ? " (this site)" : ""}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <label className={optionLabel}>
            <input type="checkbox" className={checkboxClass} checked={onlyNoFailure} onChange={(event) => setOnlyNoFailure(event.target.checked)} />
            Only criteria where none of the engines shown has a default failure rule
          </label>
          <button
            type="button"
            onClick={reset}
            disabled={!filtered}
            className={cn(
              "inline-flex min-h-9 items-center rounded-md border border-slate-500 bg-white px-3 text-sm font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-500 dark:border-slate-400 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-800 dark:disabled:border-slate-700 dark:disabled:text-slate-400",
              focusRing,
            )}
          >
            Reset filters
          </button>
        </div>

        <p role="status" className="mt-4 text-sm text-slate-700 dark:text-slate-300">
          Showing {visibleRows.length} of {rows.length} criteria and {visibleEngines.length} of {engines.length} engines.
          {visibleEngines.length === 0 ? " No engine is selected, so only the criteria and the ACT column are shown." : ""}
        </p>
      </div>

      {visibleRows.length === 0 ? (
        <p className="mt-6 rounded-lg border border-slate-200 p-5 text-slate-700 dark:border-slate-800 dark:text-slate-300">
          No criteria match these filters. Use Reset filters to see the whole table.
        </p>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label={caption}
          className="wac-scroll relative mt-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-slate-800 dark:focus-visible:ring-teal-300"
        >
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-20 w-28 min-w-28 border-b border-slate-300 bg-slate-100 px-3 py-3 align-bottom text-xs font-semibold uppercase tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 sm:w-48 sm:min-w-48"
                >
                  Success criterion
                </th>
                {visibleEngines.map(({ engine }) => (
                  <th key={engine.id} scope="col" className={cn(headCell, "min-w-[6.75rem]", engine.own && ownEdge)}>
                    {engine.label}
                    <span className="mt-0.5 block text-xs font-normal text-slate-700 dark:text-slate-300">{engine.versionLabel}</span>
                  </th>
                ))}
                <th scope="col" className={cn(headCell, "min-w-[5.5rem]", ownEdge)}>
                  ACT rules
                  <span className="mt-0.5 block text-xs font-normal text-slate-700 dark:text-slate-300">W3C, approved</span>
                </th>
              </tr>
            </thead>
            {visibleRows.map((row) => {
              const rowId = `${baseId}-sc-${row.number.replace(/\./g, "-")}`
              const listed = visibleEngines.filter(({ index }) => row.cells[index].rules.length > 0)
              const hasAct = row.act.approved.length + row.act.secondary.length + row.act.proposed > 0
              return (
                <tbody key={row.number} className="border-t border-slate-200 dark:border-slate-800">
                  <tr>
                    <th
                      scope="row"
                      id={rowId}
                      className="sticky left-0 z-10 w-28 min-w-28 bg-white px-3 pb-1 pt-3 align-top font-normal dark:bg-slate-950 sm:w-48 sm:min-w-48"
                    >
                      <Link href={row.href} className={cn(linkClass, "inline-block min-h-6")}>
                        <span className="font-semibold">{row.number}</span> <span className="[overflow-wrap:anywhere]">{row.title}</span>
                      </Link>
                      <span className={cn(subLine, "mt-0.5")}>Level {row.level}</span>
                    </th>
                    {visibleEngines.map(({ engine, index }) => {
                      const cell = row.cells[index]
                      const uncounted = cell.rules.length - cell.counted
                      return (
                        <td key={engine.id} className={cn("px-2 pb-1 pt-3 align-top", engine.own && ownEdge)}>
                          <span
                            className={cn(
                              "inline-flex items-start gap-1.5",
                              cell.status === "none" ? "text-slate-600 dark:text-slate-400" : "font-semibold text-slate-900 dark:text-white",
                            )}
                          >
                            <StatusMark status={cell.status} className="mt-1" />
                            {STATUS_TEXT[cell.status].label}
                          </span>
                          {cell.counted > 0 ? (
                            <span className={subLine}>
                              {cell.counted} {cell.counted === 1 ? "rule" : "rules"}
                              {cell.why ? `: ${cell.why}` : ""}
                            </span>
                          ) : uncounted > 0 ? (
                            <span className={subLine}>{uncounted} listed, not counted</span>
                          ) : null}
                        </td>
                      )
                    })}
                    <td className={cn("px-2 pb-1 pt-3 align-top text-slate-700 dark:text-slate-300", ownEdge)}>
                      {row.act.approved.length > 0 ? (
                        <>
                          <span className="font-semibold text-slate-900 dark:text-white">{row.act.approved.length}</span>{" "}
                          {row.act.approved.length === 1 ? "rule" : "rules"}
                        </>
                      ) : (
                        <span className="text-slate-600 dark:text-slate-400">None</span>
                      )}
                      {row.act.secondary.length > 0 ? <span className={subLine}>{row.act.secondary.length} secondary</span> : null}
                    </td>
                  </tr>
                  <tr>
                    <td headers={rowId} colSpan={visibleEngines.length + 2} className="px-3 pb-3 pt-0">
                      <details className="wac-panel group">
                        <summary
                          className={cn(
                            "inline-flex min-h-6 cursor-pointer list-none items-center gap-1.5 rounded-sm text-xs font-medium text-teal-800 underline underline-offset-2 hover:no-underline dark:text-teal-300 [&::-webkit-details-marker]:hidden",
                            focusRing,
                          )}
                        >
                          <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none">
                            &#9656;
                          </span>
                          Rules for {row.number}
                          <span className="sr-only"> {row.title}</span>
                        </summary>
                        <div className="wac-rules mt-3 grid grid-cols-1 gap-x-6 gap-y-4 rounded-md border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60 sm:grid-cols-2 lg:grid-cols-3">
                          {listed.length === 0 && !hasAct ? (
                            <p className="text-sm text-slate-700 dark:text-slate-300">
                              None of the engines shown maps a rule to this criterion, and no ACT rule names it.
                            </p>
                          ) : null}
                          {listed.map(({ engine, index }) => {
                            const cell = row.cells[index]
                            return (
                              <div key={engine.id} className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                  {engine.name}
                                  <span className="font-normal text-slate-700 dark:text-slate-300">: {STATUS_TEXT[cell.status].label.toLowerCase()}</span>
                                </p>
                                <ul className="mt-1.5 space-y-1 text-xs leading-5 text-slate-700 dark:text-slate-300">
                                  {cell.rules.map((rule, position) => (
                                    <li key={`${rule.id}-${rule.says}-${position}`}>
                                      <code>{rule.id}</code> {describeRule(rule)}
                                    </li>
                                  ))}
                                </ul>
                                {engine.docsUrl ? (
                                  <p className="mt-1.5 text-xs leading-5 text-slate-700 dark:text-slate-300">
                                    Item names are WebAIM&apos;s. See{" "}
                                    <a href={engine.docsUrl} className={cn(linkClass, "inline-flex min-h-6 items-center")}>
                                      {engine.name}&apos;s own documentation<span className="sr-only"> of the items for {row.number}</span>
                                    </a>
                                    .
                                  </p>
                                ) : null}
                              </div>
                            )
                          })}
                          {hasAct ? (
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 dark:text-white">W3C ACT rules</p>
                              <ul className="mt-1.5 space-y-1 text-xs leading-5 text-slate-700 dark:text-slate-300">
                                {row.act.approved.length > 0 ? (
                                  <li>
                                    Approved:{" "}
                                    {row.act.approved.map((rule, position) => (
                                      <span key={rule.id}>
                                        {position > 0 ? ", " : ""}
                                        <a href={rule.url} className={cn(linkClass, "inline-flex min-h-6 items-center font-mono")}>
                                          {rule.id}
                                        </a>
                                      </span>
                                    ))}
                                  </li>
                                ) : null}
                                {row.act.secondary.length > 0 ? (
                                  <li>
                                    Approved, with this criterion as a secondary requirement:{" "}
                                    {row.act.secondary.map((rule, position) => (
                                      <span key={rule.id}>
                                        {position > 0 ? ", " : ""}
                                        <a href={rule.url} className={cn(linkClass, "inline-flex min-h-6 items-center font-mono")}>
                                          {rule.id}
                                        </a>
                                      </span>
                                    ))}
                                  </li>
                                ) : null}
                                {row.act.proposed > 0 ? (
                                  <li>
                                    Proposed, not yet approved: {row.act.proposed} {row.act.proposed === 1 ? "rule" : "rules"}
                                  </li>
                                ) : null}
                              </ul>
                            </div>
                          ) : null}
                        </div>
                      </details>
                    </td>
                  </tr>
                </tbody>
              )
            })}
          </table>
        </div>
      )}
    </div>
  )
}
