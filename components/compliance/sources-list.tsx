import Link from "next/link"
import { cn } from "@/lib/utils"
import type { PageSource } from "@/lib/data/sources"

interface SourcesListProps {
  /** Build these with the helpers in lib/data/sources.ts so no URL is retyped. */
  sources: readonly PageSource[]
  /** Must be unique on the page. */
  headingId?: string
  title?: string
  as?: "h2" | "h3"
  /** One sentence above the list, for example what was checked and when. */
  intro?: string
  className?: string
}

const linkClass =
  "font-medium text-blue-700 underline decoration-blue-700/40 underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm dark:text-blue-300 dark:decoration-blue-300/40"

/**
 * A plain "Sources" list for guide, compliance and industry pages.
 *
 * Server component. It renders its own heading and list and nothing else, so it
 * can sit inside any page layout. Links to other sites are ordinary links that
 * open in the same tab.
 */
export function SourcesList({
  sources,
  headingId = "sources-heading",
  title = "Sources",
  as = "h2",
  intro,
  className,
}: SourcesListProps) {
  if (sources.length === 0) return null

  const Heading = as

  return (
    <section aria-labelledby={headingId} className={cn("not-prose", className)}>
      <Heading id={headingId} className="text-2xl font-bold text-slate-900 dark:text-white">
        {title}
      </Heading>
      {intro ? <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{intro}</p> : null}
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {sources.map((source) => (
          <li key={`${source.href}-${source.label}`}>
            {source.href.startsWith("/") ? (
              <Link href={source.href} className={linkClass}>
                {source.label}
              </Link>
            ) : (
              <a href={source.href} className={linkClass}>
                {source.label}
              </a>
            )}
            {source.note ? <span>. {source.note}</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
