import "server-only"
import { sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { getToolPerformanceMetrics } from "@/lib/admin-utils"
import { listEnquiryTimes } from "@/lib/contact/queries"

// Data for the charts on the admin dashboard. Days and weeks are counted in India time, the same
// clock the dashboard's "this month" revenue uses. Every series covers every day or week in its
// window, with zeros where nothing happened, so a quiet day shows as a gap rather than vanishing.

export const CHART_DAYS = 30
export const CHART_WEEKS = 12
const TIME_ZONE = "Asia/Kolkata"

export type DailyPoint = {
  /** YYYY-MM-DD in India time. */
  day: string
  /** Tool runs by signed-in users (tool_usage), including failed ones. */
  signedIn: number
  /** Free runs without an account (trial_usage, successful only: failures are never stored). */
  free: number
  /** New accounts. */
  signups: number
}

export type WeeklyPoint = {
  /** YYYY-MM-DD of the Monday the week starts on, in India time. */
  weekStart: string
  enquiries: number
}

export type ToolPoint = { tool: string; runs: number }

export type DashboardCharts = {
  daily: DailyPoint[]
  weekly: WeeklyPoint[]
  topTools: ToolPoint[]
}

type DailyRow = { day: string; signed_in: number | string; free: number | string; signups: number | string }

async function dailyActivity(): Promise<DailyPoint[]> {
  // created_at columns are timestamps without a zone, written in UTC.
  const query = sql`
    with days as (
      select generate_series(
        (now() at time zone ${TIME_ZONE})::date - ${CHART_DAYS - 1}::int,
        (now() at time zone ${TIME_ZONE})::date,
        interval '1 day'
      )::date as day
    ),
    signed as (
      select ((created_at at time zone 'UTC') at time zone ${TIME_ZONE})::date as day, count(*)::int as n
      from tool_usage where created_at >= now() - interval '32 days' group by 1
    ),
    free as (
      select ((created_at at time zone 'UTC') at time zone ${TIME_ZONE})::date as day, coalesce(sum(usage_count), 0)::int as n
      from trial_usage where success = true and created_at >= now() - interval '32 days' group by 1
    ),
    signups as (
      select ((created_at at time zone 'UTC') at time zone ${TIME_ZONE})::date as day, count(*)::int as n
      from users where created_at >= now() - interval '32 days' group by 1
    )
    select to_char(d.day, 'YYYY-MM-DD') as day,
      coalesce(s.n, 0) as signed_in, coalesce(f.n, 0) as free, coalesce(u.n, 0) as signups
    from days d
    left join signed s on s.day = d.day
    left join free f on f.day = d.day
    left join signups u on u.day = d.day
    order by d.day
  `
  const rows = [...((await db.execute(query)) as unknown as DailyRow[])]
  return rows.map((row) => ({
    day: row.day,
    signedIn: Number(row.signed_in),
    free: Number(row.free),
    signups: Number(row.signups),
  }))
}

/** YYYY-MM-DD of a moment's calendar day in India time. */
function indiaDay(moment: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(moment)
}

/** The Monday on or before a YYYY-MM-DD day. */
function mondayOf(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`)
  const offset = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - offset)
  return date.toISOString().slice(0, 10)
}

export function weeklyCounts(times: readonly string[], now: Date, weeks = CHART_WEEKS): WeeklyPoint[] {
  const thisWeek = mondayOf(indiaDay(now))
  const starts: string[] = []
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const date = new Date(`${thisWeek}T00:00:00.000Z`)
    date.setUTCDate(date.getUTCDate() - i * 7)
    starts.push(date.toISOString().slice(0, 10))
  }
  const counts = new Map(starts.map((start) => [start, 0]))
  for (const time of times) {
    const moment = new Date(time)
    if (Number.isNaN(moment.getTime())) continue
    const start = mondayOf(indiaDay(moment))
    if (counts.has(start)) counts.set(start, (counts.get(start) ?? 0) + 1)
  }
  return starts.map((weekStart) => ({ weekStart, enquiries: counts.get(weekStart) ?? 0 }))
}

const ACRONYMS = new Set(["url", "pdf", "ai", "aria", "wcag", "vpat", "seo", "api", "ui"])

/** "url_accessibility_auditor" becomes "URL accessibility auditor". */
function toolName(tool: string): string {
  const words = tool.split("_").filter(Boolean)
  return words
    .map((word, index) => {
      if (ACRONYMS.has(word.toLowerCase())) return word.toUpperCase()
      return index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word.toLowerCase()
    })
    .join(" ")
}

export async function getDashboardCharts(now = new Date()): Promise<DashboardCharts> {
  const [daily, times, tools] = await Promise.all([
    dailyActivity(),
    listEnquiryTimes(),
    getToolPerformanceMetrics(CHART_DAYS),
  ])
  const topTools = tools
    .filter((tool) => tool.totalUsage > 0)
    .sort((a, b) => b.totalUsage - a.totalUsage)
    .slice(0, 8)
    .map((tool) => ({ tool: toolName(tool.tool), runs: tool.totalUsage }))
  return { daily, weekly: weeklyCounts(times, now), topTools }
}
