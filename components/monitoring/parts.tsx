import type { ReactNode } from "react"
import Link from "next/link"
import { AlertTriangle, ChevronRight, CircleCheck, Clock, PauseCircle, SearchCheck } from "lucide-react"
import { stateOf, type MonitoredPage, type PageState } from "@/lib/monitoring/view"
import { cn } from "@/lib/utils"
import { focus } from "./styles"

export function Screen({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-7xl px-4 py-8 text-slate-900 dark:text-slate-100 sm:px-6 sm:py-10 lg:px-8">{children}</div>
}

/** The way back up. The current page is the heading that follows, so it is not repeated here. */
export function Trail({ items }: { items: { label: string; href: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol role="list" className="flex flex-wrap items-center gap-x-1 text-sm">
        {items.map((item) => (
          <li key={item.href} className="flex min-w-0 items-center gap-1">
            <Link href={item.href} className={cn("inline-flex min-h-11 items-center break-words rounded-md font-medium text-slate-600 underline-offset-4 hover:text-slate-950 hover:underline dark:text-slate-400 dark:hover:text-white", focus)}>{item.label}</Link>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          </li>
        ))}
      </ol>
    </nav>
  )
}

const STATES: Record<PageState, { label: string; icon: typeof Clock; look: string }> = {
  needs_you: { label: "Needs you", icon: AlertTriangle, look: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200" },
  checking: { label: "Checking again", icon: SearchCheck, look: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200" },
  starting: { label: "Audit on its way", icon: Clock, look: "border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200" },
  on: { label: "Monitoring", icon: CircleCheck, look: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200" },
  paused: { label: "Paused", icon: PauseCircle, look: "border-slate-300 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300" },
}

export function StateBadge({ page }: { page: MonitoredPage }) {
  const { label, icon: Icon, look } = STATES[stateOf(page)]
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-5", look)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  )
}

/** One figure in a summary strip. `words` is for a date or a phrase, which are set smaller than a number. */
export function Figure({ label, children, note, words }: { label: string; children: ReactNode; note?: ReactNode; words?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-sm text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className={cn("font-semibold text-slate-950 dark:text-white", words ? "mt-2 text-base leading-snug" : "mt-1 text-2xl tracking-tight")}>{children}</dd>
      {note ? <dd className="mt-1 text-sm text-slate-600 dark:text-slate-400">{note}</dd> : null}
    </div>
  )
}
