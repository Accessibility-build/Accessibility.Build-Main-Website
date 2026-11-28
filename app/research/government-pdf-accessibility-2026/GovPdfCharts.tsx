// Server-rendered charts for the government PDF study.
//
// Accessibility choices, as on the other research pages:
// - Every bar chart is a real <table> with a caption, column headers and row
//   headers. The bar is decoration (aria-hidden); the value is always printed
//   as text beside it, so nothing depends on colour or shape (WCAG 1.4.1).
// - No hover tooltips, so there is no hover-only content (WCAG 1.4.13).
// - The 100-square chart has a text alternative and a visible legend with
//   counts; its groups are contiguous and the untagged squares carry a stripe.
// - Marks keep 3:1 against the page (WCAG 1.4.11) and keep their colours in
//   forced-colors mode. Colours are CSS custom properties set on .gpdf.

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

const STRIPE = "repeating-linear-gradient(45deg, transparent 0 3px, rgba(255,255,255,0.45) 3px 4.5px)"

export function DocumentWaffle({ groups, caption }: { groups: { key: string; label: string; n: number; color: string; stripe?: boolean }[]; caption: string }) {
  const cells = groups.flatMap((g) => Array.from({ length: g.n }, () => g))
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <div aria-hidden="true" className="gpdf-mark grid grid-cols-10 gap-1">
        {cells.map((c, idx) => (
          <div key={idx} className="aspect-square rounded-[3px]" style={{ background: c.stripe ? `${STRIPE}, ${c.color}` : c.color }} />
        ))}
      </div>
      <ul aria-hidden="true" className="mt-5 space-y-2 text-sm">
        {groups.map((g) => (
          <li key={g.key} className="flex items-center gap-3">
            <span className="gpdf-mark h-3.5 w-3.5 shrink-0 rounded-[3px]" style={{ background: g.stripe ? `${STRIPE}, ${g.color}` : g.color }} />
            <span className="w-7 font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{g.n}</span>
            <span className="text-slate-600 dark:text-slate-300">{g.label}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

export interface BarColumn {
  header: string
  align?: "left" | "right"
}

/**
 * A data table whose last column is the charted percentage: the number is
 * printed with a % sign, and a bar beside it shows its size on a 0 to 100 scale.
 * `cells` holds the other columns; the first cell is the row header.
 */
export function PercentBarTable({
  caption,
  columns,
  valueHeader,
  rows,
}: {
  caption: string
  columns: BarColumn[]
  valueHeader: string
  rows: { key: string; cells: ReactNode[]; value: number | null }[]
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
            <th scope="col" className={cn(th, "min-w-[12rem] text-left")}>{valueHeader}</th>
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
                    {r.value === null ? "n/a" : `${r.value}%`}
                  </span>
                  <span aria-hidden="true" className="h-2.5 flex-1">
                    <span className="gpdf-mark block h-full rounded-r-[3px]" style={{ width: `${Math.max(1, r.value ?? 0)}%`, background: "var(--g-s1)" }} />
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
