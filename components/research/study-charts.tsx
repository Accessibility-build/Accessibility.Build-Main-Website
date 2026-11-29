// Server-rendered chart tables shared by the research studies.
//
// Accessibility choices, as on the other research pages:
// - Every chart is a real <table> with a caption, column headers and row headers.
//   The bar is decoration (aria-hidden); the value is always printed beside it,
//   so nothing depends on colour or shape (WCAG 1.4.1).
// - No hover tooltips, so there is no hover-only content (WCAG 1.4.13).
// - Bars keep 3:1 against the page (WCAG 1.4.11) and keep their colour in
//   forced-colors mode. The colour comes from STUDY_CHART_CSS.

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Put this in a <style> tag on the page, and the class "rstudy" on an ancestor. */
export const STUDY_CHART_CSS = `
.rstudy{--rs-bar:#2a78d6;--rs-bar2:#14996a}
.dark .rstudy{--rs-bar:#3987e5;--rs-bar2:#199e70}
@media (forced-colors: active){.rstudy-mark{forced-color-adjust:none}}
`

export interface BarColumn {
  header: string
  align?: "left" | "right"
}

/**
 * A data table whose last column is charted: the value is printed with `format`,
 * and a bar beside it shows its size against `max`. The first cell is the row header.
 */
export function ValueBarTable({
  caption,
  columns,
  valueHeader,
  rows,
  max = 100,
  format = (v) => `${v}%`,
}: {
  caption: string
  columns: BarColumn[]
  valueHeader: string
  rows: { key: string; cells: ReactNode[]; value: number | null }[]
  max?: number
  format?: (v: number) => string
}) {
  const th = "border-b border-slate-200 px-3 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:text-slate-400"
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption}
      className="relative overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
    >
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className={cn(th, c.align === "right" ? "text-right" : "text-left")}>
                {c.header}
              </th>
            ))}
            <th scope="col" className={cn(th, "min-w-[11rem] text-left")}>{valueHeader}</th>
          </tr>
        </thead>
        <tbody className="text-slate-700 dark:text-slate-300">
          {rows.map((r) => (
            <tr key={r.key} className="border-b border-slate-100 last:border-0 dark:border-slate-800/70">
              {r.cells.map((c, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-3 py-2.5 text-left font-medium text-slate-900 dark:text-white">{c}</th>
                ) : (
                  <td key={i} className={cn("px-3 py-2.5", columns[i]?.align === "right" && "text-right font-mono tabular-nums")}>{c}</td>
                ),
              )}
              <td className="px-3 py-2.5">
                <span className="flex items-center gap-3">
                  <span className="w-14 shrink-0 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                    {r.value === null ? "n/a" : format(r.value)}
                  </span>
                  <span aria-hidden="true" className="h-2.5 flex-1">
                    <span className="rstudy-mark block h-full rounded-r-[3px]" style={{ width: `${Math.max(1, Math.min(100, ((r.value ?? 0) / max) * 100))}%`, background: "var(--rs-bar)" }} />
                  </span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
