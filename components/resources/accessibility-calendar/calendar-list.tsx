"use client"

import { Fragment, useId, useMemo, useRef, useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  CalendarEventType,
  CalendarFormat,
  CalendarRegion,
  CalendarRow,
} from "@/lib/data/accessibility-events-2027"

/**
 * The calendar: a year at a glance, three filters and the list of entries.
 *
 * Every row is in the server-rendered HTML. A filter only hides rows, so the
 * page reads in full without JavaScript. Only types are imported from the data
 * file, so the data itself reaches the browser once, as props.
 *
 * The year view is a set of real month tables. A day on which something starts
 * is a link to that entry in the list, and its accessible name says what it is.
 * Below the `sm` breakpoint the day cells would be smaller than 24 CSS px, so
 * the month tables give way to a row of month links that do the same job.
 */

interface FilterOption<T extends string> {
  slug: T
  label: string
  count: number
}

interface CalendarListProps {
  rows: CalendarRow[]
  /** The calendar year the month tables are drawn for. */
  year: number
  /** Today's date as the server saw it, ISO. Rows that ended before it read as passed. */
  today: string
  types: FilterOption<CalendarEventType>[]
  regions: FilterOption<CalendarRegion>[]
  formats: FilterOption<CalendarFormat>[]
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]
const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
// Weeks start on Monday (ISO 8601).
const WEEKDAYS = [
  { short: "Mo", long: "Monday" },
  { short: "Tu", long: "Tuesday" },
  { short: "We", long: "Wednesday" },
  { short: "Th", long: "Thursday" },
  { short: "Fr", long: "Friday" },
  { short: "Sa", long: "Saturday" },
  { short: "Su", long: "Sunday" },
]
const WEEKDAY_BY_UTC_DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

// Decorative only: the type is always written out next to the dot.
const TYPE_DOT: Record<CalendarEventType, string> = {
  conference: "bg-blue-600 dark:bg-blue-400",
  awareness: "bg-violet-600 dark:bg-violet-400",
  legal: "bg-emerald-600 dark:bg-emerald-400",
  standards: "bg-amber-600 dark:bg-amber-400",
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"

const linkClass = cn(
  "rounded-sm text-slate-900 underline decoration-slate-400 underline-offset-4 hover:decoration-slate-900 dark:text-white dark:decoration-slate-500 dark:hover:decoration-white",
  focusRing,
)

const mutedText = "text-slate-600 dark:text-slate-400"
const sectionLabel = "text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400"
const badgeClass =
  "inline-flex items-center rounded border border-slate-500 px-1.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-400 dark:text-slate-300"

const selectClass = cn(
  "h-10 w-full rounded-md border border-slate-500 bg-white px-3 text-base text-slate-900 disabled:cursor-not-allowed dark:border-slate-500 dark:bg-slate-950 dark:text-white sm:text-sm",
  focusRing,
)

const dtClass = "font-medium text-slate-900 dark:text-white"
const ddClass = mutedText

// True in the browser once React has hydrated, false in the server HTML. The
// filters are disabled until then, so they never look usable when they are not.
const subscribe = () => () => {}
const onClient = () => true
const onServer = () => false

// ---------- date helpers (UTC, so server and browser always agree) ----------

const pad = (value: number) => String(value).padStart(2, "0")
const isoOf = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`)
const dayOfMonth = (iso: string) => Number(iso.slice(8, 10))
const monthOf = (iso: string) => Number(iso.slice(5, 7)) - 1
const weekdayOf = (iso: string) => WEEKDAY_BY_UTC_DAY[utc(iso).getUTCDay()]
const daysBetween = (start: string, end: string) => Math.round((utc(end).getTime() - utc(start).getTime()) / 86400000)

/** The weeks of a month, Monday first. Null is a blank cell. */
function weeksOf(year: number, month: number): (number | null)[][] {
  const lead = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  const cells: (number | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: days }, (_, index) => index + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (number | null)[][] = []
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7))
  return weeks
}

interface DayMark {
  /** Entries that start on this day. */
  starts: CalendarRow[]
  /** Entries of up to a week that began earlier and are still running. */
  during: CalendarRow[]
}

const entryCount = (count: number) => `${count} ${count === 1 ? "entry" : "entries"}`

// ---------- year at a glance ----------

const dayBase = "relative mx-auto flex aspect-square w-full max-w-9 items-center justify-center rounded-full text-sm tabular-nums"

function DayCell({
  day,
  monthName,
  mark,
  isToday,
}: {
  day: number
  monthName: string
  mark: DayMark | undefined
  isToday: boolean
}) {
  const current = isToday ? ("date" as const) : undefined
  if (mark && mark.starts.length > 0) {
    const first = mark.starts[0]
    const label =
      mark.starts.length === 1
        ? `${day} ${monthName}: ${first.name}`
        : `${day} ${monthName}: ${entryCount(mark.starts.length)}, first ${first.name}`
    return (
      <td className="p-px">
        <a
          href={`#${first.id}`}
          aria-label={label}
          aria-current={current}
          className={cn(
            dayBase,
            "bg-slate-900 font-semibold text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-300",
            focusRing,
          )}
        >
          {day}
        </a>
      </td>
    )
  }
  if (mark && mark.during.length > 0) {
    return (
      <td className="p-px">
        <span aria-current={current} className={cn(dayBase, "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white")}>
          {day}
          <span className="sr-only">, {mark.during[0].name} continues</span>
        </span>
      </td>
    )
  }
  return (
    <td className="p-px">
      <span
        aria-current={current}
        className={cn(dayBase, mutedText, isToday && "ring-1 ring-inset ring-slate-900 dark:ring-white")}
      >
        {day}
      </span>
    </td>
  )
}

function MonthTable({
  year,
  month,
  count,
  marks,
  today,
}: {
  year: number
  month: number
  count: number
  marks: Map<string, DayMark>
  today: string
}) {
  const monthName = MONTH_NAMES[month]
  const monthKey = `${year}-${pad(month + 1)}`
  return (
    <table className="w-full table-fixed border-collapse text-center">
      <caption className="mb-2 text-left text-sm font-semibold text-slate-900 dark:text-white">
        {count > 0 ? (
          <a href={`#month-${monthKey}`} className={cn("rounded-sm hover:underline hover:underline-offset-4", focusRing)}>
            {monthName}
            <span className="sr-only">, {entryCount(count)}</span>
          </a>
        ) : (
          <>
            {monthName}
            <span className="sr-only">, no entries</span>
          </>
        )}
        {count > 0 ? (
          <span aria-hidden="true" className={cn("ml-2 font-normal tabular-nums", mutedText)}>
            {count}
          </span>
        ) : null}
      </caption>
      <thead>
        <tr>
          {WEEKDAYS.map((weekday) => (
            <th key={weekday.long} scope="col" abbr={weekday.long} className={cn("pb-1 text-xs font-medium", mutedText)}>
              <span aria-hidden="true">{weekday.short}</span>
              <span className="sr-only">{weekday.long}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeksOf(year, month).map((week, weekIndex) => (
          <tr key={weekIndex}>
            {week.map((day, dayIndex) => {
              if (day === null) return <td key={dayIndex} className="p-px" />
              const iso = isoOf(year, month, day)
              return <DayCell key={dayIndex} day={day} monthName={monthName} mark={marks.get(iso)} isToday={iso === today} />
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

// ---------- one entry in the list ----------

function EntryDetails({ row }: { row: CalendarRow }) {
  const dateText = row.endLabel ? `${row.startLabel} to ${row.endLabel}` : row.startLabel
  return (
    <div className="mt-3 max-w-2xl">
      {row.summary ? <p className={cn("mb-3 leading-relaxed", mutedText)}>{row.summary}</p> : null}
      <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[9rem_1fr]">
        <dt className={dtClass}>{row.byLabel}</dt>
        <dd className={ddClass}>{row.byValue}</dd>
        {row.formatLabel ? (
          <>
            <dt className={dtClass}>Format</dt>
            <dd className={ddClass}>{row.formatLabel}</dd>
          </>
        ) : null}
        {row.cost ? (
          <>
            <dt className={dtClass}>Cost</dt>
            <dd className={ddClass}>{row.cost}</dd>
          </>
        ) : null}
        {row.keyDates.map((key) => (
          <Fragment key={key.label}>
            <dt className={dtClass}>{key.label}</dt>
            <dd className={ddClass}>
              <time dateTime={key.date}>{key.dateLabel}</time>
            </dd>
          </Fragment>
        ))}
        {row.what ? (
          <>
            <dt className={dtClass}>What</dt>
            <dd className={ddClass}>{row.what}</dd>
          </>
        ) : null}
        {row.standard ? (
          <>
            <dt className={dtClass}>Standard</dt>
            <dd className={ddClass}>{row.standard}</dd>
          </>
        ) : null}
        {row.status ? (
          <>
            <dt className={dtClass}>Status</dt>
            <dd className={ddClass}>{row.status}</dd>
          </>
        ) : null}
        {row.rule ? (
          <>
            <dt className={dtClass}>How the date is set</dt>
            <dd className={ddClass}>{row.rule}</dd>
          </>
        ) : null}
        {row.note ? (
          <>
            <dt className={dtClass}>Note</dt>
            <dd className={ddClass}>{row.note}</dd>
          </>
        ) : null}
        <dt className={dtClass}>Date check</dt>
        <dd className={ddClass}>
          {row.confidenceLabel}. Checked on <time dateTime={row.verifiedOn}>{row.verifiedOnLabel}</time>.
        </dd>
        {row.sourceUrl !== row.url ? (
          <>
            <dt className={dtClass}>Source</dt>
            <dd className={ddClass}>
              <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {row.sourceLabel}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </dd>
          </>
        ) : null}
      </dl>
      {row.icsHref || row.detailsHref ? (
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {row.icsHref ? (
            <a href={row.icsHref} className={linkClass}>
              Add to calendar (.ics)
              <span className="sr-only">
                : {row.name}, {dateText}
              </span>
            </a>
          ) : null}
          {row.detailsHref ? (
            <Link href={row.detailsHref} className={linkClass}>
              Full entry on the deadlines calendar
              <span className="sr-only">: {row.name}</span>
            </Link>
          ) : null}
        </p>
      ) : null}
    </div>
  )
}

function CalendarEntry({ row, today }: { row: CalendarRow; today: string }) {
  const passed = row.end < today
  const sameMonth = monthOf(row.start) === monthOf(row.end)
  return (
    <>
      {/* The date, set like a calendar tile. The full date is there for screen readers. */}
      <p className="text-slate-900 dark:text-white">
        {row.approx ? <span className={cn("block text-xs", mutedText)}>About</span> : null}
        <time dateTime={row.start}>
          <span aria-hidden="true" className={cn("block text-xs font-medium uppercase tracking-wide", mutedText)}>
            {weekdayOf(row.start)}
          </span>
          <span aria-hidden="true" className="block text-2xl font-semibold tabular-nums leading-tight sm:text-3xl">
            {dayOfMonth(row.start)}
          </span>
          <span className="sr-only">{row.startLabel}</span>
        </time>
        {row.endLabel ? (
          <span className={cn("mt-0.5 block text-xs", mutedText)}>
            to{" "}
            <time dateTime={row.end}>
              <span aria-hidden="true">
                {dayOfMonth(row.end)}
                {sameMonth ? "" : ` ${MONTH_SHORT[monthOf(row.end)]}`}
              </span>
              <span className="sr-only">{row.endLabel}</span>
            </time>
          </span>
        ) : null}
      </p>

      <div className="min-w-0">
        <h4 className="text-base font-semibold leading-snug text-slate-900 dark:text-white sm:text-lg">
          <a href={row.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {row.name}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </h4>
        <p className={cn("mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm", mutedText)}>
          <span className="inline-flex items-center gap-1.5 font-medium text-slate-900 dark:text-white">
            <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", TYPE_DOT[row.type])} />
            <span className="sr-only">Type: </span>
            {row.typeLabel}
          </span>
          <span aria-hidden="true">/</span>
          <span>{row.place}</span>
          {passed ? <span className={badgeClass}>Passed</span> : null}
          {row.challenged && !passed ? (
            <span className={cn(badgeClass, "border-red-700 text-red-800 dark:border-red-400 dark:text-red-300")}>
              Challenged in court
            </span>
          ) : null}
        </p>
        <details className="group mt-2">
          <summary
            className={cn(
              "inline-flex min-h-6 cursor-pointer list-none items-center gap-1 rounded-sm text-sm font-medium text-slate-700 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white [&::-webkit-details-marker]:hidden",
              focusRing,
            )}
          >
            <ChevronRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform group-open:rotate-90 motion-reduce:transition-none"
            />
            Details
            <span className="sr-only">: {row.name}</span>
          </summary>
          <EntryDetails row={row} />
        </details>
      </div>
    </>
  )
}

// ---------- the calendar ----------

export function CalendarList({ rows, year, today, types, regions, formats }: CalendarListProps) {
  const [type, setType] = useState<CalendarEventType | "">("")
  const [region, setRegion] = useState<CalendarRegion | "">("")
  const [format, setFormat] = useState<CalendarFormat | "">("")
  const ready = useSyncExternalStore(subscribe, onClient, onServer)
  const allTypesRef = useRef<HTMLInputElement>(null)
  const typeName = useId()
  const regionId = useId()
  const formatId = useId()
  const formatHintId = useId()

  const visibleIds = useMemo(() => {
    const ids = new Set<string>()
    for (const row of rows) {
      if (type && row.type !== type) continue
      if (region && row.region !== region) continue
      if (format && row.format !== format) continue
      ids.add(row.id)
    }
    return ids
  }, [rows, type, region, format])

  const months = useMemo(() => {
    const grouped = new Map<string, { label: string; rows: CalendarRow[] }>()
    for (const row of rows) {
      if (!grouped.has(row.monthKey)) grouped.set(row.monthKey, { label: row.monthLabel, rows: [] })
      grouped.get(row.monthKey)!.rows.push(row)
    }
    return Array.from(grouped.entries())
  }, [rows])

  // What the year view marks: the visible entries, by the day they start, and
  // the following days of anything that runs for up to a week.
  const { marks, monthCounts } = useMemo(() => {
    const byDay = new Map<string, DayMark>()
    const counts = Array.from({ length: 12 }, () => 0)
    const at = (iso: string) => {
      let mark = byDay.get(iso)
      if (!mark) {
        mark = { starts: [], during: [] }
        byDay.set(iso, mark)
      }
      return mark
    }
    for (const row of rows) {
      if (!visibleIds.has(row.id)) continue
      if (Number(row.start.slice(0, 4)) === year) counts[monthOf(row.start)] += 1
      at(row.start).starts.push(row)
      const length = daysBetween(row.start, row.end)
      if (length >= 1 && length <= 6) {
        const cursor = utc(row.start)
        for (let step = 1; step <= length; step += 1) {
          cursor.setUTCDate(cursor.getUTCDate() + 1)
          at(cursor.toISOString().slice(0, 10)).during.push(row)
        }
      }
    }
    return { marks: byDay, monthCounts: counts }
  }, [rows, visibleIds, year])

  const total = rows.length
  const shown = visibleIds.size
  const filtered = Boolean(type || region || format)

  const clear = () => {
    setType("")
    setRegion("")
    setFormat("")
    // The button that was pressed disappears, so put focus somewhere useful.
    allTypesRef.current?.focus()
  }

  const typeChoices: { slug: CalendarEventType | ""; label: string; count: number }[] = [
    { slug: "", label: "All", count: total },
    ...types,
  ]

  return (
    <div>
      {/* Year at a glance */}
      <section aria-labelledby="calendar" className="scroll-mt-24">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="calendar" className={sectionLabel}>
            {year} at a glance
          </h2>
          <p className={cn("hidden items-center gap-x-5 gap-y-1 text-sm sm:flex sm:flex-wrap", mutedText)}>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-4 w-4 rounded-full bg-slate-900 dark:bg-white" />
              Something starts
            </span>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className="h-4 w-4 rounded-full bg-slate-200 dark:bg-slate-800" />
              It continues
            </span>
          </p>
        </div>
        <a
          href="#calendar-list"
          className={cn(
            "sr-only rounded-md bg-white px-3 py-2 text-sm font-medium text-slate-900 focus-visible:not-sr-only focus-visible:mb-4 focus-visible:inline-block dark:bg-slate-950 dark:text-white",
            focusRing,
          )}
        >
          Skip the year view and go to the list
        </a>

        {/* Month tables, from the sm breakpoint up */}
        <div className="hidden items-start gap-x-8 gap-y-8 sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {MONTH_NAMES.map((name, month) => (
            <MonthTable key={name} year={year} month={month} count={monthCounts[month]} marks={marks} today={today} />
          ))}
        </div>

        {/* Month links, on small screens where a day cell would be too small to press */}
        <ul className="grid grid-cols-4 gap-2 sm:hidden">
          {MONTH_NAMES.map((name, month) => {
            const count = monthCounts[month]
            const cell = "flex min-h-14 flex-col items-center justify-center rounded-lg border text-sm"
            return (
              <li key={name}>
                {count > 0 ? (
                  <a
                    href={`#month-${year}-${pad(month + 1)}`}
                    className={cn(
                      cell,
                      "border-slate-300 font-semibold text-slate-900 hover:border-slate-900 dark:border-slate-700 dark:text-white dark:hover:border-white",
                      focusRing,
                    )}
                  >
                    <span aria-hidden="true">{MONTH_SHORT[month]}</span>
                    <span aria-hidden="true" className={cn("text-xs font-normal tabular-nums", mutedText)}>
                      {count}
                    </span>
                    <span className="sr-only">
                      {name}, {entryCount(count)}
                    </span>
                  </a>
                ) : (
                  <span className={cn(cell, "border-dashed border-slate-300 dark:border-slate-700", mutedText)}>
                    <span aria-hidden="true">{MONTH_SHORT[month]}</span>
                    <span className="sr-only">{name}, no entries</span>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* Filters */}
      <form
        aria-label="Filter the calendar"
        onSubmit={(event) => event.preventDefault()}
        className="mt-10 border-t border-slate-200 pt-6 dark:border-slate-800"
      >
        <fieldset disabled={!ready} className="min-w-0">
          <legend className="sr-only">Filter the calendar</legend>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
            <fieldset className="min-w-0">
              <legend className="mb-2 text-sm font-medium text-slate-900 dark:text-white">Type</legend>
              <div className="flex flex-wrap gap-2">
                {typeChoices.map((choice) => (
                  <label key={choice.slug || "all"} className="relative">
                    <input
                      ref={choice.slug === "" ? allTypesRef : undefined}
                      type="radio"
                      name={typeName}
                      value={choice.slug}
                      checked={type === choice.slug}
                      onChange={() => setType(choice.slug)}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border border-slate-400 px-3.5 text-sm font-medium text-slate-900 hover:border-slate-900 dark:border-slate-600 dark:text-white dark:hover:border-white",
                        "peer-checked:border-slate-900 peer-checked:bg-slate-900 peer-checked:text-white dark:peer-checked:border-white dark:peer-checked:bg-white dark:peer-checked:text-slate-900",
                        "peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-2 dark:peer-focus-visible:ring-offset-slate-950",
                        "peer-disabled:cursor-not-allowed",
                      )}
                    >
                      {choice.slug ? (
                        <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", TYPE_DOT[choice.slug])} />
                      ) : null}
                      {choice.label}
                      <span className="font-normal tabular-nums">
                        <span className="sr-only">, </span>
                        {choice.count}
                        <span className="sr-only"> {choice.count === 1 ? "entry" : "entries"}</span>
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
              <div className="sm:w-52">
                <label htmlFor={regionId} className="mb-2 block text-sm font-medium text-slate-900 dark:text-white">
                  Region
                </label>
                <select
                  id={regionId}
                  value={region}
                  onChange={(event) => setRegion(event.target.value as CalendarRegion | "")}
                  className={selectClass}
                >
                  <option value="">All regions</option>
                  {regions.map((option) => (
                    <option key={option.slug} value={option.slug}>
                      {option.label} ({option.count})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:w-44">
                <label htmlFor={formatId} className="mb-2 block text-sm font-medium text-slate-900 dark:text-white">
                  Format
                </label>
                <select
                  id={formatId}
                  value={format}
                  onChange={(event) => setFormat(event.target.value as CalendarFormat | "")}
                  aria-describedby={formatHintId}
                  className={selectClass}
                >
                  <option value="">Any format</option>
                  {formats.map((option) => (
                    <option key={option.slug} value={option.slug}>
                      {option.label} ({option.count})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <p id={formatHintId} className={cn("mt-3 text-xs leading-relaxed", mutedText)}>
            A format is shown only where the organiser states it. Choosing one hides awareness days, deadlines
            and events whose organiser does not say.
          </p>
        </fieldset>
        <noscript>
          <p className={cn("mt-3 text-sm", mutedText)}>The filters need JavaScript. The full calendar is listed below.</p>
        </noscript>
      </form>

      <div className={cn("mt-4 flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2 text-sm", mutedText)}>
        <p role="status">
          {filtered
            ? shown === 0
              ? "No entries match these filters."
              : `Showing ${shown} of ${total} entries.`
            : `Showing all ${total} entries.`}
        </p>
        {filtered ? (
          <button
            type="button"
            onClick={clear}
            className={cn(
              "inline-flex min-h-8 items-center rounded-full border border-slate-400 px-3 text-sm font-medium text-slate-900 hover:border-slate-900 dark:border-slate-600 dark:text-white dark:hover:border-white",
              focusRing,
            )}
          >
            Clear filters
          </button>
        ) : null}
      </div>

      {/* The list */}
      <section aria-labelledby="calendar-list" className="mt-10">
        <h2 id="calendar-list" className={cn(sectionLabel, "scroll-mt-24")}>
          Month by month
        </h2>
        <div className="mt-6 space-y-12">
          {months.map(([monthKey, month]) => {
            const monthShown = month.rows.filter((row) => visibleIds.has(row.id)).length
            return (
              <section
                key={monthKey}
                aria-labelledby={`month-${monthKey}`}
                hidden={monthShown === 0}
                className={cn(monthShown === 0 && "hidden")}
              >
                <div className="flex items-baseline justify-between gap-4 border-b border-slate-900 pb-2 dark:border-white">
                  <h3
                    id={`month-${monthKey}`}
                    className="scroll-mt-24 text-xl font-semibold text-slate-900 dark:text-white"
                  >
                    {month.label}
                  </h3>
                  <p className={cn("text-sm tabular-nums", mutedText)}>{entryCount(monthShown)}</p>
                </div>
                <ol className="divide-y divide-slate-200 dark:divide-slate-800">
                  {month.rows.map((row) => {
                    const visible = visibleIds.has(row.id)
                    return (
                      <li
                        key={row.id}
                        id={row.id}
                        hidden={!visible}
                        data-type={row.type}
                        data-region={row.region}
                        data-format={row.format ?? undefined}
                        className={cn(
                          "grid scroll-mt-24 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 target:bg-slate-50 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-6 sm:px-3 dark:target:bg-slate-900",
                          !visible && "hidden",
                        )}
                      >
                        <CalendarEntry row={row} today={today} />
                      </li>
                    )
                  })}
                </ol>
              </section>
            )
          })}
        </div>

        {shown === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-300 p-6 dark:border-slate-700">
            <p className="font-semibold text-slate-900 dark:text-white">Nothing in the calendar matches all three filters.</p>
            <p className={cn("mt-1 text-sm leading-relaxed", mutedText)}>
              Set one of them back to its first option, or clear the filters.
            </p>
          </div>
        ) : null}
      </section>
    </div>
  )
}
