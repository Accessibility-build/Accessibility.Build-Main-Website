"use client"

import { useEffect, useState } from "react"
import { ListTree } from "lucide-react"
import { cn } from "@/lib/utils"

export interface GuideTocEntry {
  /** id of the section (or its heading) on the page. */
  id: string
  label: string
  /** Shown after the label, such as the number of guides in a section. */
  count?: number
}

// A section counts as the one being read once its top has scrolled past this
// line: below the sticky site header, with some room to spare.
const READING_LINE = 140

/**
 * "On this page" for long guides. From lg up it is a sticky rail beside the
 * content; below that it is a native disclosure above the content, so it costs
 * no space until opened. Only one of the two is ever rendered visibly, so
 * assistive technology meets one navigation landmark, not two.
 *
 * The section being read carries aria-current="location", so the highlight is
 * exposed and not only painted.
 */
export function GuideToc({ entries, heading = "On this page" }: { entries: GuideTocEntry[]; heading?: string }) {
  const [activeId, setActiveId] = useState(entries[0]?.id ?? "")

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = entries[0]?.id ?? ""
      for (const entry of entries) {
        const el = document.getElementById(entry.id)
        if (el && el.getBoundingClientRect().top <= READING_LINE) current = entry.id
      }
      // At the very bottom the last sections may never reach the line.
      const doc = document.documentElement
      if (doc.scrollTop + doc.clientHeight >= doc.scrollHeight - 4) {
        const last = entries[entries.length - 1]
        const lastEl = last && document.getElementById(last.id)
        if (lastEl && lastEl.getBoundingClientRect().top < doc.clientHeight) current = last.id
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [entries])

  const list = (compact: boolean) => (
    <ol className={cn("text-sm", compact ? "mt-3 space-y-1" : "mt-4 border-l border-slate-200 dark:border-slate-800")}>
      {entries.map((entry) => {
        const active = entry.id === activeId
        return (
          <li key={entry.id}>
            <a
              href={`#${entry.id}`}
              aria-current={active ? "location" : undefined}
              className={cn(
                "block rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400",
                compact
                  ? "py-1 text-blue-700 underline underline-offset-2 dark:text-blue-300"
                  : cn(
                      "-ml-px border-l-2 py-1.5 pl-4 leading-snug",
                      active
                        ? "border-blue-600 font-semibold text-slate-900 dark:border-blue-400 dark:text-white"
                        : "border-transparent text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-white",
                    ),
              )}
            >
              {entry.label}
              {entry.count !== undefined ? (
                <span className="ml-1.5 font-normal tabular-nums text-slate-600 dark:text-slate-400">
                  <span className="sr-only">, </span>
                  {entry.count}
                  <span className="sr-only">{entry.count === 1 ? " guide" : " guides"}</span>
                </span>
              ) : null}
            </a>
          </li>
        )
      })}
    </ol>
  )

  return (
    <>
      {/* Narrow screens: a disclosure above the content. */}
      <nav aria-label={heading} className="mb-10 lg:hidden">
        <details className="group rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-white dark:focus-visible:outline-blue-400 [&::-webkit-details-marker]:hidden">
            <ListTree className="h-4 w-4 shrink-0" aria-hidden="true" />
            {heading}
            <span aria-hidden="true" className="ml-auto text-slate-600 transition-transform group-open:rotate-180 motion-reduce:transition-none dark:text-slate-400">
              &#9662;
            </span>
          </summary>
          <div className="border-t border-slate-200 px-4 pb-4 dark:border-slate-700">{list(true)}</div>
        </details>
      </nav>

      {/* Wide screens: a sticky rail beside the content. Its list scrolls on its
          own if the window is too short to show it all; the links inside keep
          it reachable by keyboard. */}
      <nav aria-labelledby="guide-toc-heading" className="hidden lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pb-6 pr-2">
          <p
            id="guide-toc-heading"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400"
          >
            <ListTree className="h-4 w-4 shrink-0" aria-hidden="true" />
            {heading}
          </p>
          {list(false)}
        </div>
      </nav>
    </>
  )
}
