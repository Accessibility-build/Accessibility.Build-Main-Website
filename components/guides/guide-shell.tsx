import Link from "next/link"
import type { ReactNode } from "react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { FaqSection, type FaqItem } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { NextStep, type NextStepLink } from "@/components/next-step"
import { GuideAfter, GuideBody, GuideHero, guideContainer, type GuideGlance } from "@/components/guides/guide-page"
import { createMetadata } from "@/lib/metadata"
import { getRouteDate } from "@/lib/site-routes"
import { cn } from "@/lib/utils"

/**
 * Shared frame for long-form guides: breadcrumb (visible + schema), hero with byline,
 * the "on this page" rail, a prose body, a FAQ rendered and emitted as schema from one
 * array, and related links. Each guide supplies only its content. Same layout as the
 * guides built from guide-page.tsx: text keeps a readable measure, the rest goes wide.
 */

export interface GuideSection {
  id: string
  title: string
}

export function guideMetadata(opts: {
  route: string
  title: string
  description: string
  keywords: string[]
  datePublished: string
}) {
  return createMetadata({
    title: opts.title,
    description: opts.description,
    path: opts.route,
    keywords: opts.keywords,
    type: "article",
    publishedTime: opts.datePublished,
    modifiedTime: getRouteDate(opts.route) ?? opts.datePublished,
  })
}

interface GuideShellProps {
  route: string
  /** Short label for the breadcrumb trail. */
  crumb: string
  /** Section of the site the guide belongs to. Defaults to Guides. */
  parent?: { name: string; href: string }
  badge: string
  title: string
  h1: string
  intro: ReactNode
  description: string
  datePublished: string
  sections: GuideSection[]
  faqs: FaqItem[]
  relatedContent: string
  /** The "At a glance" card beside the title. */
  glance?: GuideGlance
  /** Set when the guide has a live demo at #try-it. */
  demo?: boolean
  /** Id of the guide's checklist heading, when it has one. */
  checklistId?: string
  /**
   * The strip after the guide body: the free page scan, plus one contextual link when a guide
   * passes one (the tool the guide is about, or one service or product with its real price).
   * Defaults to the scan alone. Pass false for a guide where scanning a web page is not the
   * next step, such as one about documents.
   */
  nextStep?: false | { heading?: string; body?: string; link?: NextStepLink | NextStepLink[] }
  children: ReactNode
}

export function GuideShell({
  route,
  crumb,
  parent = { name: "Guides", href: "/guides" },
  badge,
  title,
  h1,
  intro,
  description,
  datePublished,
  sections,
  faqs,
  relatedContent,
  glance,
  demo,
  checklistId,
  nextStep,
  children,
}: GuideShellProps) {
  const base = "https://accessibility.build"
  const toc = [
    ...sections.map((s) => ({ id: s.id, label: s.title })),
    ...(faqs.length > 0 ? [{ id: "faq", label: "FAQ" }] : []),
  ]
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: base },
          { name: parent.name, url: `${base}${parent.href}` },
          { name: crumb, url: `${base}${route}` },
        ]}
      />
      <GuideArticleSchema route={route} title={title} description={description} datePublished={datePublished} />

      <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
        <div className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
          <div className={cn(guideContainer, "py-3")}>
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                <li>
                  <Link href="/" className="underline-offset-4 hover:text-blue-700 hover:underline dark:hover:text-blue-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href={parent.href} className="underline-offset-4 hover:text-blue-700 hover:underline dark:hover:text-blue-300">
                    {parent.name}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <span aria-current="page" className="font-medium text-slate-900 dark:text-white">
                    {crumb}
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero route={route} badge={badge} title={h1} glance={glance} demo={demo} checklistId={checklistId} leadAs="div">
            {intro}
          </GuideHero>

          <GuideBody toc={toc}>
              <div
                className={cn(
                  "prose prose-slate max-w-none dark:prose-invert prose-headings:scroll-mt-28 prose-a:text-blue-700 prose-a:underline-offset-4 prose-code:before:content-none prose-code:after:content-none dark:prose-a:text-blue-300 prose-table:text-sm prose-th:text-left",
                  "[&>:is(p,ul,ol,dl,h2,h3,h4,blockquote)]:max-w-3xl [&>div:has(>p)]:max-w-3xl [&>h2:first-child]:mt-0",
                )}
              >
                {children}
              </div>

              {nextStep !== false ? (
                <NextStep
                  source="guide"
                  className="mt-12"
                  heading={nextStep?.heading}
                  body={nextStep?.body}
                  link={nextStep?.link}
                />
              ) : null}

              {faqs.length > 0 ? (
                <div id="faq" className="scroll-mt-24 pt-12">
                  <FaqSection faqs={faqs} />
                </div>
              ) : null}
          </GuideBody>
        </article>

        <GuideAfter>
          <RelatedContent excludeUrl={route} content={relatedContent} title="Related guides and tools" maxItems={6} />
        </GuideAfter>
      </div>
    </>
  )
}

/** A table that scrolls on its own at narrow widths instead of widening the page. */
export function GuideTable({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className="not-prose my-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-slate-700">
      <table className="w-full min-w-[36rem] border-collapse text-left text-sm text-slate-700 dark:text-slate-300 [&_td]:border-t [&_td]:border-slate-200 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top dark:[&_td]:border-slate-700 [&_th]:bg-slate-50 [&_th]:px-4 [&_th]:py-3 [&_th]:font-semibold [&_th]:text-slate-900 dark:[&_th]:bg-slate-900 dark:[&_th]:text-white">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}

/** Fenced code block that keeps prose styling out of the way. */
export function GuideCode({ children, label }: { children: string; label: string }) {
  return (
    <pre role="group" aria-label={label} tabIndex={0} className="not-prose my-5 overflow-x-auto rounded-lg bg-slate-900 p-4 text-sm leading-relaxed text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
      <code>{children}</code>
    </pre>
  )
}
