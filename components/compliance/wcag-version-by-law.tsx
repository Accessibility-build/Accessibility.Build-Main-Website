import Link from "next/link"
import { cn } from "@/lib/utils"
import {
  getWcagVersionRows,
  type WcagVersionRegion,
  type WcagVersionRow,
} from "@/lib/data/wcag-version-by-law"

interface WcagVersionByLawProps {
  /** Row ids from lib/data/wcag-version-by-law.ts. Omit to show every row. */
  ids?: readonly string[]
  /** Visible table caption. */
  caption?: string
  className?: string
}

const REGION_ORDER: WcagVersionRegion[] = [
  "United States",
  "US states",
  "European Union",
  "United Kingdom",
  "Canada",
  "Other",
]

const DEFAULT_CAPTION =
  "The WCAG version each law names, with the source for each. Laws that name no version are marked as such."

const linkClass =
  "underline decoration-slate-400 underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"

const cellClass = "border-b border-slate-200 px-4 py-3 align-top dark:border-slate-800"

/**
 * The single table for "which WCAG version does each law require".
 *
 * Server component. Every cell comes from lib/data/wcag-version-by-law.ts, which
 * in turn reads the laws tracker and the deadlines calendar, so this table can
 * not drift from them. Use it instead of writing the versions into page copy.
 */
export function WcagVersionByLaw({ ids, caption = DEFAULT_CAPTION, className }: WcagVersionByLawProps) {
  const rows = getWcagVersionRows(ids)
  const groups = REGION_ORDER.map((region) => ({
    region,
    rows: rows.filter((row) => row.region === region),
  })).filter((group) => group.rows.length > 0)

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={caption}
      className={cn(
        "relative overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800",
        className,
      )}
    >
      <table className="w-full border-collapse text-sm">
        <caption className="px-4 py-3 text-left text-sm text-slate-600 dark:text-slate-400">{caption}</caption>
        <thead>
          <tr>
            {["Law or rule", "WCAG version named", "What that means", "Source"].map((heading) => (
              <th
                key={heading}
                scope="col"
                className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map((group) => (
          <tbody key={group.region} className="text-slate-700 dark:text-slate-300">
            <tr>
              <th
                scope="rowgroup"
                colSpan={4}
                className="border-b border-slate-200 bg-slate-50/60 px-4 py-2 text-left text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300"
              >
                {group.region}
              </th>
            </tr>
            {group.rows.map((row) => (
              <WcagVersionTableRow key={row.id} row={row} />
            ))}
          </tbody>
        ))}
      </table>
    </div>
  )
}

function WcagVersionTableRow({ row }: { row: WcagVersionRow }) {
  return (
    <tr>
      <th
        scope="row"
        className={cn(cellClass, "min-w-[14rem] text-left font-medium text-slate-900 dark:text-white")}
      >
        {row.page ? (
          <Link href={row.page.href} className={linkClass}>
            {row.law}
          </Link>
        ) : (
          row.law
        )}
      </th>
      <td className={cn(cellClass, "min-w-[11rem] font-medium text-slate-900 dark:text-white")}>{row.version}</td>
      <td className={cn(cellClass, "min-w-[18rem]")}>{row.note}</td>
      <td className={cn(cellClass, "min-w-[12rem]")}>
        <a href={row.sourceUrl} className={linkClass}>
          {row.sourceLabel}
        </a>
      </td>
    </tr>
  )
}
