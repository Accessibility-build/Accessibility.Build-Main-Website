"use client"

import { useId, type ReactNode } from "react"
import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis, ResponsiveContainer } from "recharts"
import type { DashboardCharts as ChartsData } from "@/lib/admin/dashboard-charts"
import { cn } from "@/lib/utils"

// Charts on the admin dashboard. Colours are the validated two-slot categorical pair (blue, then
// orange) with their own dark steps; text never wears a series colour. Every chart has a legend
// where it has two series, a keyboard-reachable tooltip, and a table of its numbers, because the
// orange sits just under 3:1 on white and a value must never depend on hovering.

const CHART_THEME =
  "[--series-1:#257de0] [--series-2:#f47230] [--grid:#e7e7e7] [--axis:#c2c2c2] [--ink-2:#475569] [--surface:#ffffff] dark:[--series-1:#338ced] dark:[--series-2:#e76624] dark:[--grid:#303030] dark:[--axis:#475569] dark:[--ink-2:#94a3b8] dark:[--surface:#0f172a]"

const DAY_LABEL = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
const DAY_LONG = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })

function dayLabel(day: string) {
  return DAY_LABEL.format(new Date(`${day}T00:00:00.000Z`))
}

function dayLong(day: string) {
  return DAY_LONG.format(new Date(`${day}T00:00:00.000Z`))
}

const number = (value: number) => value.toLocaleString("en-US")

/** A rectangle with 4px rounded top corners and a square base (the data end is the top). */
function topRoundedPath(x: number, y: number, width: number, height: number, radius = 4) {
  if (height <= 0 || width <= 0) return ""
  const r = Math.min(radius, width / 2, height)
  return `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${x + width},${y} ${x + width},${y + r} L${x + width},${y + height} Z`
}

type BarShapeProps = { x?: number; y?: number; width?: number; height?: number; fill?: string; payload?: Record<string, number> }

/** The lower segment of the stack: rounded only when nothing sits on top of it that day. */
function lowerSegment(topKey: string) {
  return function LowerSegment({ x = 0, y = 0, width = 0, height = 0, fill, payload }: BarShapeProps) {
    const rounded = !payload || !payload[topKey]
    const d = rounded ? topRoundedPath(x, y, width, height) : `M${x},${y} h${width} v${height} h${-width} Z`
    return <path d={d} fill={fill} stroke="var(--surface)" strokeWidth={2} />
  }
}

function UpperSegment({ x = 0, y = 0, width = 0, height = 0, fill }: BarShapeProps) {
  return <path d={topRoundedPath(x, y, width, height)} fill={fill} stroke="var(--surface)" strokeWidth={2} />
}

const axisTick = { fill: "var(--ink-2)", fontSize: 12 }

type TooltipRow = { label: string; value: number; color?: string }

/** Values lead, names follow; each series keyed by a short line of its colour. */
function TooltipCard({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="min-w-40 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-1 font-medium text-slate-700 dark:text-slate-300">{title}</p>
      <ul className="space-y-1">
        {rows.map((row) => (
          <li key={row.label} className="flex items-center gap-2">
            {row.color ? <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ background: row.color }} /> : null}
            <span className="font-semibold tabular-nums text-slate-950 dark:text-white">{number(row.value)}</span>
            <span className="text-slate-600 dark:text-slate-400">{row.label}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function LegendItem({ color, children }: { color: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <span aria-hidden="true" className="h-3 w-3 rounded-sm" style={{ background: color }} />
      {children}
    </li>
  )
}

/** A chart card: heading, one-line summary, the chart, and its numbers behind a disclosure. */
function ChartCard({
  title,
  summary,
  legend,
  table,
  className,
  children,
}: {
  title: string
  summary: string
  legend?: ReactNode
  table: ReactNode
  className?: string
  children: ReactNode
}) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={headingId}
      className={cn("rounded-md border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900", CHART_THEME, className)}
    >
      <h2 id={headingId} className="text-lg font-semibold text-slate-950 dark:text-white">
        {title}
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{summary}</p>
      {legend ? <ul className="mt-3 flex flex-wrap gap-4 text-sm text-slate-700 dark:text-slate-300">{legend}</ul> : null}
      <div className="mt-4 [&_.recharts-surface:focus-visible]:rounded-sm [&_.recharts-surface:focus-visible]:outline [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-teal-700 dark:[&_.recharts-surface:focus-visible]:outline-teal-300">{children}</div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer rounded-sm font-medium text-slate-700 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:text-slate-300">
          Show the numbers
        </summary>
        <div
          role="region"
          aria-label={`${title}, as a table`}
          tabIndex={0}
          className="mt-3 max-h-72 overflow-auto rounded-md border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-slate-800"
        >
          {table}
        </div>
      </details>
    </section>
  )
}

const TH = "sticky top-0 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-700 dark:bg-slate-950 dark:text-slate-300"
const TD = "px-3 py-1.5 text-slate-700 dark:text-slate-300"
const TD_NUM = cn(TD, "text-right tabular-nums")

function ToolRunsChart({ daily }: { daily: ChartsData["daily"] }) {
  const free = daily.reduce((total, day) => total + day.free, 0)
  const signedIn = daily.reduce((total, day) => total + day.signedIn, 0)
  const busiest = daily.reduce((best, day) => (day.free + day.signedIn > best.free + best.signedIn ? day : best), daily[0])
  const data = daily.map((day) => ({ ...day, label: dayLabel(day.day) }))
  const summary =
    free + signedIn === 0
      ? "No tool runs in the last 30 days."
      : `${number(free + signedIn)} runs in the last 30 days: ${number(free)} free and ${number(signedIn)} signed in. Busiest day ${dayLong(busiest.day)}, ${number(busiest.free + busiest.signedIn)} runs.`

  return (
    <ChartCard
      title="Tool runs per day, last 30 days"
      summary={summary}
      className="xl:col-span-2"
      legend={
        <>
          <LegendItem color="var(--series-1)">Free runs, no account</LegendItem>
          <LegendItem color="var(--series-2)">Signed-in runs</LegendItem>
        </>
      }
      table={
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={TH}>Day</th>
              <th scope="col" className={cn(TH, "text-right")}>Free</th>
              <th scope="col" className={cn(TH, "text-right")}>Signed in</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {daily.map((day) => (
              <tr key={day.day}>
                <th scope="row" className={cn(TD, "font-normal")}>{dayLong(day.day)}</th>
                <td className={TD_NUM}>{number(day.free)}</td>
                <td className={TD_NUM}>{number(day.signedIn)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} accessibilityLayer title="Tool runs per day" desc={summary}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} interval={4} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              cursor={{ fill: "var(--grid)", opacity: 0.6 }}
              content={({ active, payload }) => {
                const point = active && payload?.[0]?.payload
                if (!point) return null
                return (
                  <TooltipCard
                    title={dayLong(point.day)}
                    rows={[
                      { label: "free", value: point.free, color: "var(--series-1)" },
                      { label: "signed in", value: point.signedIn, color: "var(--series-2)" },
                    ]}
                  />
                )
              }}
            />
            <Bar dataKey="free" name="Free runs" stackId="runs" fill="var(--series-1)" maxBarSize={24} shape={lowerSegment("signedIn")} isAnimationActive={false} />
            <Bar dataKey="signedIn" name="Signed-in runs" stackId="runs" fill="var(--series-2)" maxBarSize={24} shape={UpperSegment} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

function TopToolsChart({ tools }: { tools: ChartsData["topTools"] }) {
  const total = tools.reduce((sum, tool) => sum + tool.runs, 0)
  const summary = tools.length
    ? `${tools[0].tool} leads with ${number(tools[0].runs)} of ${number(total)} runs across the top ${tools.length} tools.`
    : "No tool runs in the last 30 days."

  return (
    <ChartCard
      title="Most used tools, last 30 days"
      summary={summary}
      table={
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={TH}>Tool</th>
              <th scope="col" className={cn(TH, "text-right")}>Runs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {tools.map((tool) => (
              <tr key={tool.tool}>
                <th scope="row" className={cn(TD, "font-normal")}>{tool.tool}</th>
                <td className={TD_NUM}>{number(tool.runs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      {tools.length ? (
        <div style={{ height: Math.max(160, tools.length * 36 + 16) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tools} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} accessibilityLayer title="Most used tools" desc={summary}>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis type="category" dataKey="tool" width={210} tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} />
              <Tooltip
                cursor={{ fill: "var(--grid)", opacity: 0.6 }}
                content={({ active, payload }) => {
                  const point = active && payload?.[0]?.payload
                  if (!point) return null
                  return <TooltipCard title={point.tool} rows={[{ label: "runs", value: point.runs }]} />
                }}
              />
              <Bar dataKey="runs" name="Runs" fill="var(--series-1)" maxBarSize={20} radius={[0, 4, 4, 0]} isAnimationActive={false}>
                <LabelList dataKey="runs" position="right" fill="var(--ink-2)" fontSize={12} formatter={(value: number) => number(value)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : null}
    </ChartCard>
  )
}

function SignupsChart({ daily }: { daily: ChartsData["daily"] }) {
  const total = daily.reduce((sum, day) => sum + day.signups, 0)
  const days = daily.filter((day) => day.signups > 0).length
  const data = daily.map((day) => ({ ...day, label: dayLabel(day.day) }))
  const summary = total === 0 ? "No new accounts in the last 30 days." : `${number(total)} new accounts in the last 30 days, on ${days} of the 30 days.`

  return (
    <ChartCard
      title="New accounts per day"
      summary={summary}
      table={
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={TH}>Day</th>
              <th scope="col" className={cn(TH, "text-right")}>New accounts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {daily.map((day) => (
              <tr key={day.day}>
                <th scope="row" className={cn(TD, "font-normal")}>{dayLong(day.day)}</th>
                <td className={TD_NUM}>{number(day.signups)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }} accessibilityLayer title="New accounts per day" desc={summary}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} interval={6} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              cursor={{ fill: "var(--grid)", opacity: 0.6 }}
              content={({ active, payload }) => {
                const point = active && payload?.[0]?.payload
                if (!point) return null
                return <TooltipCard title={dayLong(point.day)} rows={[{ label: "new accounts", value: point.signups }]} />
              }}
            />
            <Bar dataKey="signups" name="New accounts" fill="var(--series-1)" maxBarSize={24} shape={UpperSegment} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

function EnquiriesChart({ weekly }: { weekly: ChartsData["weekly"] }) {
  const total = weekly.reduce((sum, week) => sum + week.enquiries, 0)
  const thisWeek = weekly.at(-1)?.enquiries ?? 0
  const data = weekly.map((week) => ({ ...week, label: dayLabel(week.weekStart) }))
  const summary =
    total === 0
      ? "No enquiries in the last 12 weeks."
      : `${number(total)} enquiries in the last 12 weeks, ${number(thisWeek)} of them this week. Contact form, free scan unlocks and Curb.`

  return (
    <ChartCard
      title="Enquiries per week"
      summary={summary}
      table={
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={TH}>Week starting</th>
              <th scope="col" className={cn(TH, "text-right")}>Enquiries</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {weekly.map((week) => (
              <tr key={week.weekStart}>
                <th scope="row" className={cn(TD, "font-normal")}>{dayLong(week.weekStart)}</th>
                <td className={TD_NUM}>{number(week.enquiries)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      }
    >
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 20, right: 8, bottom: 0, left: -20 }} accessibilityLayer title="Enquiries per week" desc={summary}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} interval={1} />
            <YAxis allowDecimals={false} tick={axisTick} tickLine={false} axisLine={false} width={44} />
            <Tooltip
              cursor={{ fill: "var(--grid)", opacity: 0.6 }}
              content={({ active, payload }) => {
                const point = active && payload?.[0]?.payload
                if (!point) return null
                return <TooltipCard title={`Week of ${dayLong(point.weekStart)}`} rows={[{ label: "enquiries", value: point.enquiries }]} />
              }}
            />
            <Bar dataKey="enquiries" name="Enquiries" fill="var(--series-1)" maxBarSize={24} shape={UpperSegment} isAnimationActive={false}>
              <LabelList
                dataKey="enquiries"
                position="top"
                fill="var(--ink-2)"
                fontSize={12}
                formatter={(value: number) => (value > 0 ? number(value) : "")}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  )
}

export function DashboardCharts({ charts }: { charts: ChartsData }) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-3">
        <ToolRunsChart daily={charts.daily} />
        <TopToolsChart tools={charts.topTools} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <SignupsChart daily={charts.daily} />
        <EnquiriesChart weekly={charts.weekly} />
      </div>
    </div>
  )
}
