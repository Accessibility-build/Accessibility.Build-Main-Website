"use client"

import { CartesianGrid, LabelList, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import type { PageAudit } from "@/lib/monitoring/view"

// The score in each audit of one page. The blue is the first slot of the pair validated for the admin
// charts, with its own dark step. The audits table under it holds the same numbers.
const THEME =
  "[--series-1:#257de0] [--grid:#e2e8f0] [--axis:#cbd5e1] [--ink:#0f172a] [--ink-2:#475569] [--surface:#ffffff] dark:[--series-1:#338ced] dark:[--grid:#1e293b] dark:[--axis:#475569] dark:[--ink:#ffffff] dark:[--ink-2:#94a3b8] dark:[--surface:#020617]"
const tick = { fill: "var(--ink-2)", fontSize: 12 }
const day = (at: number, year = false) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) })

export function ScoreChart({ audits }: { audits: PageAudit[] }) {
  const data = [...audits].reverse().map((audit) => ({ at: Date.parse(audit.at), score: audit.score, severe: audit.critical + audit.serious }))
  const [first, last] = [data[0], data[data.length - 1]]
  const summary = `${first.score} on ${day(first.at)}, ${last.score} on ${day(last.at)}, over ${data.length} audits.`
  return (
    <div className={`${THEME} [&_.recharts-surface:focus-visible]:rounded-md [&_.recharts-surface:focus-visible]:outline [&_.recharts-surface:focus-visible]:outline-2 [&_.recharts-surface:focus-visible]:outline-offset-2 [&_.recharts-surface:focus-visible]:outline-blue-700 dark:[&_.recharts-surface:focus-visible]:outline-blue-300`}>
      <p className="text-sm text-slate-600 dark:text-slate-400">{summary}</p>
      <div className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 20, right: 24, bottom: 0, left: -20 }} accessibilityLayer title="Score in each audit" desc={summary}>
            <CartesianGrid vertical={false} stroke="var(--grid)" />
            <XAxis dataKey="at" type="number" scale="time" domain={["dataMin", "dataMax"]} ticks={ticksFor(data.map((point) => point.at))} tickFormatter={(at: number) => day(at)} tick={tick} tickLine={false} axisLine={{ stroke: "var(--axis)" }} minTickGap={24} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={tick} tickLine={false} axisLine={false} width={48} />
            <Tooltip
              cursor={{ stroke: "var(--axis)" }}
              content={({ active, payload }) => {
                const point = active && (payload?.[0]?.payload as (typeof data)[number] | undefined)
                if (!point) return null
                return (
                  <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                    <p className="font-medium text-slate-700 dark:text-slate-300">{day(point.at, true)}</p>
                    <p className="mt-1 text-slate-600 dark:text-slate-400"><span className="font-semibold tabular-nums text-slate-950 dark:text-white">{point.score}</span> score</p>
                    <p className="text-slate-600 dark:text-slate-400"><span className="font-semibold tabular-nums text-slate-950 dark:text-white">{point.severe}</span> critical or serious</p>
                  </div>
                )
              }}
            />
            <Line dataKey="score" type="linear" stroke="var(--series-1)" strokeWidth={2} dot={{ r: 4, fill: "var(--series-1)", stroke: "var(--surface)", strokeWidth: 2 }} activeDot={{ r: 6, fill: "var(--series-1)", stroke: "var(--surface)", strokeWidth: 2 }} isAnimationActive={false}>
              <LabelList dataKey="score" content={(props) => <EndLabel {...(props as LabelProps)} last={data.length - 1} />} />
            </Line>
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

/** At most five dates, always the first and last. */
function ticksFor(times: number[]): number[] {
  if (times.length <= 5) return times
  return [0, 1, 2, 3, 4].map((step) => times[Math.round((step * (times.length - 1)) / 4)])
}

type LabelProps = { x?: number; y?: number; index?: number; value?: number }

/** Only the latest score is written on the line; the rest are in the tooltip and the table. */
function EndLabel({ x = 0, y = 0, index, value, last }: LabelProps & { last: number }) {
  if (index !== last) return null
  return <text x={x} y={y - 12} textAnchor="middle" fontSize={13} fontWeight={600} fill="var(--ink)">{value}</text>
}
