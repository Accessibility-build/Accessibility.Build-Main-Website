"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  SCREEN_READER_COMMANDS_CHECKED_LABEL,
  cellStatusLabels,
  commandCategories,
  commandRows,
  getScreenReader,
  keysToText,
  parseKeys,
  plainText,
  screenReaderIds,
  screenReaders,
  vendorDocuments,
  type CommandCategoryId,
  type CommandCell,
  type CommandLine,
  type CommandRow,
  type ScreenReaderId,
} from "@/lib/data/screen-reader-commands"

// ---------------------------------------------------------------------------
// Types and constants
// ---------------------------------------------------------------------------

type Layout = "desktop" | "laptop" | "both"
type CategoryFilter = "all" | CommandCategoryId

const LAYOUTS: { value: Layout; label: string }[] = [
  { value: "desktop", label: "Desktop" },
  { value: "laptop", label: "Laptop" },
  { value: "both", label: "Both" },
]

const TABLE_CAPTION = "Screen reader commands by task"

const fieldClass =
  "h-10 rounded-md border border-slate-400 bg-white px-3 text-sm text-slate-900 dark:border-slate-500 dark:bg-slate-900 dark:text-white"
const choiceClass =
  "inline-flex min-h-8 cursor-pointer items-center gap-2 rounded px-1.5 text-sm text-slate-900 dark:text-slate-100"
const legendClass = "mb-1.5 text-sm font-semibold text-slate-900 dark:text-white"
const hintClass = "text-xs text-slate-600 dark:text-slate-400"

// ---------------------------------------------------------------------------
// Search text, built once
// ---------------------------------------------------------------------------

function lineSearchText(line: CommandLine): string {
  const notations = [line.keys, line.desktop, line.laptop].filter((value): value is string => Boolean(value))
  const keyWords = notations.map((notation) => {
    const text = keysToText(notation)
    // "nvda+f7" and "nvda f7" should both match.
    return `${text} ${text.replace(/\+/g, " ")}`
  })
  return [line.label, ...keyWords, line.gesture, line.steps, line.when]
    .filter((value): value is string => Boolean(value))
    .map(plainText)
    .join(" ")
}

function cellSearchText(cell: CommandCell): string {
  const status = cell.status === "documented" ? "" : cellStatusLabels[cell.status]
  return [status, ...cell.lines.map(lineSearchText), cell.note ? plainText(cell.note) : ""].filter(Boolean).join(" ").toLowerCase()
}

const categoryLabels = Object.fromEntries(commandCategories.map((category) => [category.id, category.label])) as Record<
  CommandCategoryId,
  string
>

const searchIndex: Record<string, { base: string; cells: Record<ScreenReaderId, string> }> = Object.fromEntries(
  commandRows.map((row) => [
    row.id,
    {
      base: [row.task, ...row.keywords, categoryLabels[row.category]].join(" ").toLowerCase(),
      cells: Object.fromEntries(screenReaderIds.map((id) => [id, cellSearchText(row.cells[id])])) as Record<
        ScreenReaderId,
        string
      >,
    },
  ]),
)

function rowMatches(row: CommandRow, terms: string[], columns: ScreenReaderId[]): boolean {
  if (terms.length === 0) return true
  const entry = searchIndex[row.id]
  const haystack = [entry.base, ...columns.map((id) => entry.cells[id])].join(" ")
  return terms.every((term) => haystack.includes(term))
}

// ---------------------------------------------------------------------------
// State in the URL hash (never a query string)
// ---------------------------------------------------------------------------

interface FinderState {
  query: string
  category: CategoryFilter
  selected: ScreenReaderId[]
  layout: Layout
  pair: [ScreenReaderId, ScreenReaderId] | null
}

const DEFAULT_STATE: FinderState = {
  query: "",
  category: "all",
  selected: screenReaderIds,
  layout: "desktop",
  pair: null,
}

const isReader = (value: string): value is ScreenReaderId => (screenReaderIds as string[]).includes(value)
const isLayout = (value: string): value is Layout => LAYOUTS.some((layout) => layout.value === value)
const isCategory = (value: string): value is CommandCategoryId => commandCategories.some((category) => category.id === value)

function readHash(hash: string): FinderState | null {
  const raw = hash.replace(/^#/, "")
  // A plain anchor such as #sources is not finder state.
  if (!raw.includes("=")) return null
  const params = new URLSearchParams(raw)
  const selected = (params.get("sr") ?? "").split(",").filter(isReader)
  const from = params.get("from") ?? ""
  const to = params.get("to") ?? ""
  const pair: FinderState["pair"] = isReader(from) && isReader(to) && from !== to ? [from, to] : null
  const layout = params.get("layout") ?? ""
  const category = params.get("cat") ?? ""
  return {
    query: params.get("q") ?? "",
    category: isCategory(category) ? category : "all",
    selected: pair ?? (selected.length > 0 ? screenReaderIds.filter((id) => selected.includes(id)) : screenReaderIds),
    layout: isLayout(layout) ? layout : "desktop",
    pair,
  }
}

function writeHash(state: FinderState): string {
  const params = new URLSearchParams()
  if (state.query.trim()) params.set("q", state.query.trim())
  if (state.category !== "all") params.set("cat", state.category)
  if (state.pair) {
    params.set("from", state.pair[0])
    params.set("to", state.pair[1])
  } else if (state.selected.length !== screenReaderIds.length) {
    params.set("sr", state.selected.join(","))
  }
  if (state.layout !== "desktop") params.set("layout", state.layout)
  return params.toString()
}

// ---------------------------------------------------------------------------
// Keys, lines and cells
// ---------------------------------------------------------------------------

function Key({ children }: { children: string }) {
  return (
    <kbd className="inline-block whitespace-nowrap rounded border border-slate-500 bg-slate-50 px-1.5 py-0.5 font-mono text-[0.93em] font-normal leading-tight text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 print:border-slate-600 print:bg-white print:px-1 print:py-0">
      {children}
    </kbd>
  )
}

/** Key notation as one kbd per key, with the plus signs, "then" and "or" as text. */
export function Keys({ notation }: { notation: string }) {
  const alternatives = parseKeys(notation)
  return (
    <span>
      {alternatives.map((sequence, alternativeIndex) => (
        <span key={alternativeIndex}>
          {alternativeIndex > 0 ? " or " : null}
          {sequence.map((step, stepIndex) => (
            <span key={stepIndex}>
              {stepIndex > 0 ? ", then " : null}
              {step.keys.map((key, keyIndex) => {
                const body =
                  typeof key === "string" ? (
                    <Key>{key}</Key>
                  ) : (
                    <>
                      <Key>{key.from}</Key> to <Key>{key.to}</Key>
                    </>
                  )
                // The plus sign stays with the key before it, so a wrapped chord never starts a line with a plus.
                return keyIndex === step.keys.length - 1 ? (
                  <span key={keyIndex}>{body}</span>
                ) : (
                  <span key={keyIndex}>
                    <span className="whitespace-nowrap">{body} +</span>{" "}
                  </span>
                )
              })}
              {step.suffix ? ` ${step.suffix}` : null}
            </span>
          ))}
        </span>
      ))}
    </span>
  )
}

/** Prose from the data file, with each [[notation]] mark rendered as keys. */
export function Rich({ text }: { text: string }) {
  // split() with a capturing group puts the marked notations at the odd positions.
  const parts = text.split(/\[\[(.+?)\]\]/g)
  return (
    <>
      {parts.map((part, index) => (index % 2 === 1 ? <Keys key={index} notation={part} /> : part))}
    </>
  )
}

function LineBody({ line, layout }: { line: CommandLine; layout: Layout }) {
  if (line.keys) return <Keys notation={line.keys} />
  if (line.desktop && line.laptop) {
    // Both layouts are always in the HTML. The switch only hides one of them.
    return (
      <>
        <span hidden={layout === "laptop"} data-layout="desktop">
          {layout === "both" ? <span className="text-slate-700 dark:text-slate-300">Desktop: </span> : null}
          <Keys notation={line.desktop} />
        </span>
        {layout === "both" ? <br /> : null}
        <span hidden={layout === "desktop"} data-layout="laptop">
          {layout === "both" ? <span className="text-slate-700 dark:text-slate-300">Laptop: </span> : null}
          <Keys notation={line.laptop} />
        </span>
      </>
    )
  }
  return (
    <span>
      <Rich text={line.gesture ?? line.steps ?? ""} />
    </span>
  )
}

function Cell({ cell, layout, showSources }: { cell: CommandCell; layout: Layout; showSources: boolean }) {
  return (
    <>
      {cell.status !== "documented" ? (
        <p className="font-semibold text-slate-900 dark:text-white">{cellStatusLabels[cell.status]}</p>
      ) : null}
      {cell.lines.length > 0 ? (
        <ul className={cn("space-y-1.5 leading-7 print:space-y-0.5 print:leading-normal", cell.status !== "documented" && "mt-1")}>
          {cell.lines.map((line, index) => (
            <li key={index}>
              {line.label ? (
                <span className="font-medium text-slate-900 dark:text-white">
                  <Rich text={line.label} />:{" "}
                </span>
              ) : null}
              <LineBody line={line} layout={layout} />
              {line.when ? <span className="block text-xs leading-5 text-slate-600 dark:text-slate-400 print:text-[8px] print:leading-normal">{line.when}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {cell.note ? (
        <p className="mt-1.5 text-xs leading-6 text-slate-600 dark:text-slate-400 print:mt-0.5 print:text-[8px] print:leading-normal">
          <Rich text={cell.note} />
        </p>
      ) : null}
      {showSources ? (
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 print:mt-0.5 print:text-[8px]">
          Source: {cell.sources.map((id) => vendorDocuments[id].title).join("; ")}
        </p>
      ) : null}
    </>
  )
}

// ---------------------------------------------------------------------------
// The finder
// ---------------------------------------------------------------------------

export function ScreenReaderCommandsClient() {
  const [state, setState] = useState<FinderState>(DEFAULT_STATE)
  const [known, setKnown] = useState<ScreenReaderId>("nvda")
  const [learning, setLearning] = useState<ScreenReaderId>("voiceover-mac")
  const [showSources, setShowSources] = useState(false)
  const hashReady = useRef(false)
  const ids = useId()

  // Read the hash once after mount, and again when the visitor goes back or forward.
  useEffect(() => {
    const apply = () => {
      const fromHash = readHash(window.location.hash)
      if (!fromHash) return
      setState(fromHash)
      if (fromHash.pair) {
        setKnown(fromHash.pair[0])
        setLearning(fromHash.pair[1])
      }
    }
    apply()
    window.addEventListener("hashchange", apply)
    return () => window.removeEventListener("hashchange", apply)
  }, [])

  // Keep the hash in step with the controls. Never touches the query string.
  useEffect(() => {
    // The first run is the mount: the hash has just been read, so there is nothing to write yet.
    if (!hashReady.current) {
      hashReady.current = true
      return
    }
    const next = writeHash(state)
    const current = window.location.hash.replace(/^#/, "")
    if (next === current) return
    // Leave a plain anchor (#sources) alone while the finder is untouched.
    if (!next && !current.includes("=")) return
    const url = next ? `#${next}` : `${window.location.pathname}${window.location.search}`
    window.history.replaceState(null, "", url)
  }, [state])

  const columns: ScreenReaderId[] = useMemo(
    () => state.pair ?? screenReaderIds.filter((id) => state.selected.includes(id)),
    [state.pair, state.selected],
  )
  const terms = useMemo(() => state.query.toLowerCase().split(/\s+/).filter(Boolean), [state.query])

  const visibleIds = useMemo(() => {
    const visible = new Set<string>()
    for (const row of commandRows) {
      if (state.category !== "all" && row.category !== state.category) continue
      if (rowMatches(row, terms, columns)) visible.add(row.id)
    }
    return visible
  }, [terms, state.category, columns])

  const layoutMatters = columns.some((id) => getScreenReader(id).hasLayouts)
  const sameReader = known === learning

  const toggleReader = (id: ScreenReaderId, checked: boolean) => {
    setState((previous) => {
      const base = previous.pair ? [...previous.pair] : previous.selected
      const next = checked ? [...base, id] : base.filter((entry) => entry !== id)
      return { ...previous, pair: null, selected: screenReaderIds.filter((entry) => next.includes(entry)) }
    })
  }

  const showPair = () => {
    if (sameReader) return
    setState((previous) => ({ ...previous, pair: [known, learning], selected: [known, learning] }))
  }

  const statusText =
    columns.length === 0
      ? "Choose at least one screen reader to see commands."
      : visibleIds.size === 0
        ? "No tasks match. Clear the search or choose another category."
        : `Showing ${visibleIds.size} of ${commandRows.length} tasks for ${columns.length} of ${screenReaders.length} screen readers.`

  const caption = state.pair
    ? `${TABLE_CAPTION}: ${getScreenReader(state.pair[0]).name} next to ${getScreenReader(state.pair[1]).name}.`
    : `${TABLE_CAPTION}.`

  return (
    <div className="space-y-6">
      {/* Controls. Hidden on paper so the table prints as a clean reference. */}
      <div className="space-y-5 rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:p-6 print:hidden">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <label htmlFor={`${ids}-search`} className={cn(legendClass, "block")}>
              Search tasks and keys
            </label>
            <div className="relative">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600 dark:text-slate-400" />
              <Input
                id={`${ids}-search`}
                type="search"
                value={state.query}
                onChange={(event) => setState((previous) => ({ ...previous, query: event.target.value }))}
                aria-describedby={`${ids}-search-hint`}
                autoComplete="off"
                className="h-11 border-slate-400 pl-9 text-base dark:border-slate-500"
              />
            </div>
            <p id={`${ids}-search-hint`} className={cn(hintClass, "mt-1")}>
              Try a task (heading, table, rate) or a key (F7, Insert, swipe). Every word you type must match.
            </p>
          </div>
          <div>
            <label htmlFor={`${ids}-category`} className={cn(legendClass, "block")}>
              Category
            </label>
            <select
              id={`${ids}-category`}
              value={state.category}
              onChange={(event) => {
                const value = event.target.value
                setState((previous) => ({ ...previous, category: isCategory(value) ? value : "all" }))
              }}
              className={cn(fieldClass, "h-11 w-full")}
            >
              <option value="all">All categories</option>
              {commandCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <fieldset>
          <legend className={legendClass}>Screen readers to show</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {screenReaders.map((reader) => (
              <label key={reader.id} className={choiceClass}>
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-blue-700"
                  checked={columns.includes(reader.id)}
                  onChange={(event) => toggleReader(reader.id, event.target.checked)}
                />
                {reader.name}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <fieldset>
            <legend className={legendClass}>Keyboard layout for NVDA and JAWS</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {LAYOUTS.map((option) => (
                <label key={option.value} className={choiceClass}>
                  <input
                    type="radio"
                    name={`${ids}-layout`}
                    className="h-4 w-4 accent-blue-700"
                    value={option.value}
                    checked={state.layout === option.value}
                    onChange={() => setState((previous) => ({ ...previous, layout: option.value }))}
                  />
                  {option.label}
                </label>
              ))}
            </div>
            <p className={cn(hintClass, "mt-1")}>
              {layoutMatters
                ? "Changes only the cells where the vendor documents two layouts."
                : "None of the screen readers shown has a second layout."}
            </p>
          </fieldset>

          <fieldset>
            <legend className={legendClass}>Translate between two screen readers</legend>
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor={`${ids}-known`} className="mb-1 block text-sm text-slate-900 dark:text-slate-100">
                  I know
                </label>
                <select
                  id={`${ids}-known`}
                  value={known}
                  onChange={(event) => isReader(event.target.value) && setKnown(event.target.value)}
                  className={fieldClass}
                >
                  {screenReaders.map((reader) => (
                    <option key={reader.id} value={reader.id}>
                      {reader.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={`${ids}-learning`} className="mb-1 block text-sm text-slate-900 dark:text-slate-100">
                  I am learning
                </label>
                <select
                  id={`${ids}-learning`}
                  value={learning}
                  onChange={(event) => isReader(event.target.value) && setLearning(event.target.value)}
                  className={fieldClass}
                >
                  {screenReaders.map((reader) => (
                    <option key={reader.id} value={reader.id}>
                      {reader.name}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                onClick={showPair}
                aria-disabled={sameReader}
                aria-describedby={`${ids}-pair-hint`}
                className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
              >
                Show these two
              </Button>
            </div>
            <p id={`${ids}-pair-hint`} className={cn(hintClass, "mt-1")}>
              {sameReader
                ? "Choose two different screen readers to compare."
                : "Puts the one you know first and the one you are learning beside it."}
            </p>
          </fieldset>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-200 pt-4 dark:border-slate-700">
          <label className={choiceClass}>
            <input
              type="checkbox"
              className="h-4 w-4 accent-blue-700"
              checked={showSources}
              onChange={(event) => setShowSources(event.target.checked)}
            />
            Name the source document in each cell
          </label>
          <Button
            type="button"
            variant="outline"
            onClick={() => setState(DEFAULT_STATE)}
            className="border-slate-400 dark:border-slate-500"
          >
            Reset to all six
          </Button>
          <Button type="button" variant="outline" onClick={() => window.print()} className="border-slate-400 dark:border-slate-500">
            Print this table
          </Button>
        </div>
      </div>

      {/* Always in the page, so screen readers hear the count change. */}
      <p role="status" className="text-sm font-medium text-slate-900 dark:text-white print:hidden">
        {statusText}
      </p>

      {/* Wide table: a focusable scroll region, so the page itself never scrolls sideways. */}
      <div
        tabIndex={0}
        role="region"
        aria-label={TABLE_CAPTION}
        className="relative overflow-x-auto rounded-lg border border-slate-300 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-700 dark:bg-slate-950 print:overflow-visible print:rounded-none print:border-0"
      >
        <table className="w-full border-collapse text-left text-sm text-slate-800 dark:text-slate-200 print:text-[9px]">
          <caption className="caption-top border-b border-slate-300 px-3 py-3 text-left text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300 print:px-0 print:text-[10px]">
            {/* Stays at the left edge of the scroll region, so it can be read without scrolling sideways. */}
            <span className="sticky left-3 inline-block max-w-[17rem] sm:max-w-[34rem] lg:max-w-none print:static print:max-w-none">
              {caption} Checked against vendor documentation on {SCREEN_READER_COMMANDS_CHECKED_LABEL}.
            </span>
          </caption>
          <thead>
            <tr className="bg-slate-100 dark:bg-slate-800 print:bg-white">
              <th
                scope="col"
                className="sticky left-0 z-10 w-[7rem] min-w-[7rem] max-w-[13rem] border-b border-r border-slate-300 bg-slate-100 px-2 py-2.5 align-bottom font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-[11rem] sm:min-w-[9.5rem] sm:px-3 print:static print:w-auto print:min-w-0 print:px-1 print:py-1"
              >
                Task
              </th>
              {columns.map((id) => {
                const reader = getScreenReader(id)
                return (
                  <th
                    key={id}
                    scope="col"
                    className="min-w-[10.5rem] border-b border-slate-300 px-2 py-2.5 align-bottom font-semibold text-slate-900 dark:border-slate-700 dark:text-white sm:min-w-[13rem] sm:px-3 print:min-w-0 print:px-1 print:py-1"
                  >
                    {reader.name}
                    <span className="block text-xs font-normal text-slate-700 dark:text-slate-300 print:text-[8px]">{reader.versionChecked}</span>
                  </th>
                )
              })}
            </tr>
          </thead>
          {commandCategories.map((category) => {
            const rows = commandRows.filter((row) => row.category === category.id)
            const anyVisible = rows.some((row) => visibleIds.has(row.id))
            return (
              <tbody key={category.id} hidden={!anyVisible}>
                <tr className="bg-slate-50 dark:bg-slate-900 print:bg-white print:break-after-avoid">
                  <th
                    scope="rowgroup"
                    colSpan={columns.length + 1}
                    className="border-b border-t border-slate-300 px-3 py-2 text-left text-sm font-bold text-slate-900 dark:border-slate-700 dark:text-white print:px-1 print:py-1 print:text-[10px]"
                  >
                    <span className="sticky left-3 print:static">{category.label}</span>
                  </th>
                </tr>
                {rows.map((row) => (
                  <tr key={row.id} hidden={!visibleIds.has(row.id)} className="print:break-inside-avoid">
                    <th
                      scope="row"
                      className="sticky left-0 z-10 border-b border-r border-slate-200 bg-white px-2 py-3 align-top font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white sm:px-3 print:static print:px-1 print:py-1"
                    >
                      {row.task}
                    </th>
                    {columns.map((id) => (
                      <td key={id} className="border-b border-slate-200 px-2 py-3 align-top dark:border-slate-800 sm:px-3 print:px-1 print:py-1">
                        <Cell cell={row.cells[id]} layout={state.layout} showSources={showSources} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )
          })}
        </table>
      </div>
    </div>
  )
}
