import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { GuidesLibrary } from "@/components/guides/guides-library"
import { GuideAfter, guideContainer } from "@/components/guides/guide-page"
import { allGuides, guideCategories, guidesWithDemo } from "@/lib/guides/catalog"
import { createMetadata } from "@/lib/metadata"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  ...createMetadata({
    title: "Accessibility Guides & Interactive References",
    path: "/guides",
    description: `${allGuides.length} in-depth web accessibility guides with copy-ready code mapped to WCAG 2.2. ${guidesWithDemo.length} have a live demo you can try with a keyboard or screen reader.`,
    keywords: [
      "accessibility guides",
      "keyboard accessibility guide",
      "screen reader guide",
      "accessibility reference",
      "wcag implementation guides",
    ],
    type: "website",
  }),
}

const popularDemos = [
  { label: "Modal dialog", href: "/guides/accessible-dialog" },
  { label: "Combobox", href: "/guides/accessible-combobox" },
  { label: "Tabs", href: "/guides/accessible-tabs" },
  { label: "Menu button", href: "/guides/accessible-menu" },
  { label: "Form errors", href: "/guides/accessible-form-validation" },
  { label: "Data tables", href: "/guides/accessible-data-tables" },
  { label: "Alt text", href: "/guides/how-to-write-alt-text" },
  { label: "Color vision", href: "/guides/color-blind-friendly-design" },
]

const startingPoints = [
  {
    need: "I am building a component",
    label: "Component patterns",
    href: "#patterns",
    detail: "Dialogs, tabs, menus and more, each with a live demo.",
  },
  {
    need: "I am testing a website",
    label: "How to audit a website",
    href: "/guides/how-to-audit-website-accessibility",
    detail: "A nine-step process for a WCAG 2.2 AA audit.",
  },
  {
    need: "I am hiring an auditor",
    label: "What to expect from an audit",
    href: "/guides/what-to-expect-accessibility-audit",
    detail: "Scoping, timelines, findings and retests.",
  },
  {
    need: "I received a demand letter",
    label: "What to do first",
    href: "/guides/ada-demand-letter",
    detail: "The first steps after an ADA website letter.",
  },
]

export default function GuidesPage() {
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Guides", url: "https://accessibility.build/guides" },
        ]}
      />

      <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
        <div className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50">
          <div className={cn(guideContainer, "py-3")}>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="transition-colors hover:text-blue-700 dark:hover:text-blue-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <span aria-current="page" className="font-medium text-slate-900 dark:text-white">
                    Guides
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <header className={cn(guideContainer, "pb-12 pt-10 lg:pt-14")}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_27rem] xl:gap-16">
            <div>
              <h1 className="max-w-3xl text-balance text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
                Accessibility Guides
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
                Practical guides to building, testing and buying accessible websites, with real code mapped to WCAG
                2.2. Many have a live demo: try the right build and the common broken one side by side, with your own
                keyboard or screen reader.
              </p>
              <h2 className="mt-8 text-sm font-semibold text-slate-900 dark:text-white">Try a demo now</h2>
              <ul className="mt-3 flex max-w-2xl flex-wrap gap-2">
                {popularDemos.map((demo) => (
                  <li key={demo.href}>
                    <Link
                      href={`${demo.href}#try-it`}
                      className="inline-flex min-h-10 items-center rounded-full border border-slate-500 bg-white px-4 py-1.5 text-sm font-medium text-slate-900 transition-colors hover:border-blue-700 hover:bg-blue-50 hover:text-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-slate-950 dark:text-white dark:hover:border-blue-300 dark:hover:bg-blue-950 dark:hover:text-blue-100 dark:focus-visible:outline-blue-400"
                    >
                      {demo.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-300 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-900">
              <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
                Where to start
              </h2>
              <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-700">
                {startingPoints.map((item) => (
                  <li key={item.href} className="py-3.5 last:pb-0">
                    <p className="text-sm text-slate-700 dark:text-slate-300">{item.need}</p>
                    <Link
                      href={item.href}
                      className="group mt-0.5 inline-flex min-h-6 items-center gap-1.5 rounded-sm font-semibold text-blue-700 underline underline-offset-4 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-blue-300 dark:focus-visible:outline-blue-400"
                    >
                      {item.label}
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                    <p className="text-sm text-muted-foreground">{item.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </header>

        <div className={cn(guideContainer, "pb-16")}>
          <div className="border-t border-slate-200 pt-12 dark:border-slate-800">
            <GuidesLibrary categories={guideCategories} />
          </div>
        </div>

        <GuideAfter>
          <RelatedContent
            excludeUrl="/guides"
            links={[
              {
                url: "/research",
                title: "Accessibility Research & Reports",
                description: "Original data-driven research on web accessibility trends.",
                type: "article",
              },
              {
                url: "/checklists",
                title: "WCAG Checklists",
                description: "Step-by-step checklists for WCAG 2.2 compliance.",
                type: "checklist",
              },
              {
                url: "/tools",
                title: "Accessibility Testing Tools",
                description: "Test your site with our free accessibility scanning tools.",
                type: "tool",
              },
            ]}
          />
        </GuideAfter>
      </div>
    </>
  )
}
