import Link from "next/link"
import { getRelatedLinks } from "@/lib/internal-linking"

// A server component on purpose. It used to be a client component only so it could read the
// pathname, which shipped the whole internal-link index (over 100 KB) to the browser on some 270
// pages. Callers now say which page they are on with `excludeUrl`, and the matching runs on the
// server. Do not add "use client" here.

interface RelatedLink {
  url: string
  title: string
  description: string
  type: "tool" | "article" | "resource" | "checklist" | "guide"
}

interface RelatedContentProps {
  /** Text describing the page; related links are matched against it. */
  content?: string
  /** Hand-picked links, used when `content` is not given. */
  links?: RelatedLink[]
  /** Heading shown above the links. */
  title?: string
  maxItems?: number
  showDescriptions?: boolean
  /**
   * Path of the page this block sits on, for example "/guides/skip-links", so the page is never
   * suggested as related to itself. Always pass it.
   */
  excludeUrl?: string
}

const typeLabels: Record<RelatedLink["type"], string> = {
  tool: "Tool",
  article: "Article",
  resource: "Resource",
  checklist: "Checklist",
  guide: "Guide",
}

export function RelatedContent({
  content,
  links,
  title = "Related resources",
  maxItems = 3,
  showDescriptions = true,
  excludeUrl,
}: RelatedContentProps) {
  const relatedItems: RelatedLink[] = content
    ? getRelatedLinks(content, maxItems, excludeUrl).map((match) => match.link)
    : (links || []).filter((link) => link.url !== excludeUrl).slice(0, maxItems)

  if (relatedItems.length === 0) {
    return null
  }

  return (
    <section aria-label={title} className="mt-12 border-t border-slate-200 pt-10 dark:border-slate-800">
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h2>
      <ul className="mt-6 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 lg:grid-cols-3">
        {relatedItems.map((item) => (
          <li
            key={item.url}
            className="min-w-0 rounded-lg border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
              {typeLabels[item.type] ?? "Resource"}
            </p>
            <h3 className="mt-2 text-base font-semibold leading-snug">
              <Link
                href={item.url}
                prefetch={false}
                className="text-blue-700 underline underline-offset-2 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200"
              >
                {item.title}
              </Link>
            </h3>
            {showDescriptions && item.description ? (
              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{item.description}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
