"use client"

import { useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { STATUS_LABELS, type DisplayStatus } from "@/lib/invoices/model"

export const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950"
export const input = cn(
  "mt-1.5 block w-full min-h-[40px] rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400",
  ring,
)
export const labelCls = "block text-sm font-medium text-slate-800 dark:text-slate-200"
export const hint = "mt-1 text-xs text-slate-600 dark:text-slate-400"
export const btn = cn(
  "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900",
  ring,
)
export const primary = cn(
  "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200",
  ring,
)
export const dangerBtn = cn(
  "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-md border border-red-300 bg-white px-3.5 text-sm font-medium text-red-800 hover:bg-red-50 dark:border-red-900 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950",
  ring,
)
export const card = "rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
export const sectionTitle = "text-sm font-semibold text-slate-900 dark:text-white"

const tone: Record<DisplayStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-300 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700",
  sent: "bg-blue-50 text-blue-800 ring-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:ring-blue-900",
  partial: "bg-amber-50 text-amber-900 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900",
  overdue: "bg-red-50 text-red-800 ring-red-200 dark:bg-red-950 dark:text-red-200 dark:ring-red-900",
  paid: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900",
  void: "bg-slate-100 text-slate-600 ring-slate-300 line-through dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700",
}

export function StatusBadge({ status }: { status: DisplayStatus }) {
  return <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset", tone[status])}>{STATUS_LABELS[status]}</span>
}

/** Shows an invoice document scaled to the column width, like a sheet of paper. */
export function InvoicePaper({ html, title, busy }: { html: string; title: string; busy?: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.6)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setScale(Math.min(1, e.contentRect.width / 794)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-slate-200 dark:ring-slate-800" style={{ height: 1123 * scale }}>
      {html ? (
        <iframe
          title={title}
          srcDoc={html.replace("background: #e5e7eb", "background: #fff")}
          sandbox="allow-same-origin"
          className="absolute left-0 top-0 origin-top-left border-0"
          style={{ width: 794, height: 1123, transform: `scale(${scale})` }}
        />
      ) : null}
      {busy ? <span className="absolute right-2 top-2 rounded bg-slate-900/80 px-2 py-0.5 text-xs text-white">Updating…</span> : null}
    </div>
  )
}

/** A live region that is always in the page, so messages added later are announced. */
export function Notice({ kind, children }: { kind: "ok" | "error"; children: React.ReactNode }) {
  return (
    <div role={kind === "error" ? "alert" : "status"} aria-live={kind === "error" ? "assertive" : "polite"}>
      {children ? (
        <p
          className={cn(
            "rounded-md border px-3 py-2 text-sm",
            kind === "error" ? "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200" : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
          )}
        >
          {children}
        </p>
      ) : null}
    </div>
  )
}
