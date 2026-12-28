import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import Link from "next/link"
import { createMetadata } from "@/lib/metadata"
import { siteRoutes } from "@/lib/site-routes"
import { getToolBySlug, getToolHref, type ToolCatalogItem } from "@/lib/tool-catalog"
import { AUTOMATED_COVERAGE } from "@/lib/data/site-facts"

export const metadata = createMetadata({
  title: "Accessibility Resources Hub: Tools & Guidelines",
  path: "/resources",
  description: "Accessibility resources by job: our tool for each task, then an outside alternative. Contrast, page scans, alt text, PDFs, screen readers, law and WCAG.",
  keywords: [
    "accessibility resources",
    "WCAG guidelines", 
    "accessibility tools",
    "inclusive design",
    "a11y resources",
    "web accessibility",
    "accessibility testing",
    "accessibility training"
  ],
  image: "/og-image.png",
})

// This page is organised by the job a visitor needs done. For each job it shows
// the tool on this site first, then an outside alternative.
//
// - Site tools are read from lib/tool-catalog.ts by slug, and site pages from
//   lib/site-routes.ts by route, so names, descriptions and costs are never
//   retyped and a renamed slug or a removed route fails the build.
// - Every outside URL below was already on this page before the December 2026
//   rebuild. Do not add an outside product without checking its page first, and
//   do not describe one beyond what its own site says.
// - No "verified", "curated", popularity or rating labels: nothing on the site
//   records a link check or a ranking, so the page must not claim one.

type ExternalCost = "Free" | "Free and paid plans" | "Paid" | "Open source"

interface ExternalResource {
  name: string
  url: string
  description: string
  cost: ExternalCost
}

const external = {
  wcag22: {
    name: "WCAG 2.2",
    url: "https://www.w3.org/TR/WCAG22/",
    description: "The Web Content Accessibility Guidelines 2.2 from W3C: the standard itself, with every success criterion.",
    cost: "Free",
  },
  understandingWcag: {
    name: "Understanding WCAG 2.2",
    url: "https://www.w3.org/WAI/WCAG22/Understanding/",
    description: "W3C's explanation of each success criterion, with examples.",
    cost: "Free",
  },
  wcagQuickRef: {
    name: "WCAG 2.2 Quick Reference",
    url: "https://www.w3.org/WAI/WCAG22/quickref/",
    description: "Every success criterion with its techniques, in one interactive reference.",
    cost: "Free",
  },
  ariaPractices: {
    name: "WAI-ARIA Authoring Practices",
    url: "https://www.w3.org/WAI/ARIA/apg/",
    description: "W3C patterns and examples for building widgets with WAI-ARIA.",
    cost: "Free",
  },
  section508: {
    name: "Section508.gov",
    url: "https://www.section508.gov/",
    description: "The US federal site for the Section 508 standards, for agencies and the vendors that sell to them.",
    cost: "Free",
  },
  axeDevTools: {
    name: "axe DevTools",
    url: "https://www.deque.com/axe/devtools/",
    description: "Browser extension that finds accessibility issues on a page and gives remediation guidance.",
    cost: "Free and paid plans",
  },
  wave: {
    name: "WAVE",
    url: "https://wave.webaim.org/",
    description: "Evaluator that marks errors, alerts and accessibility features directly on the page.",
    cost: "Free",
  },
  lighthouse: {
    name: "Lighthouse",
    url: "https://developers.google.com/web/tools/lighthouse",
    description: "The accessibility audit built into Chrome DevTools.",
    cost: "Free",
  },
  ibmEqualAccess: {
    name: "IBM Equal Access Checker",
    url: "https://www.ibm.com/able/toolkit/tools/",
    description: "Checker that runs inside the browser's developer tools.",
    cost: "Open source",
  },
  pa11y: {
    name: "Pa11y",
    url: "https://pa11y.org/",
    description: "Command line accessibility testing for build and deployment pipelines.",
    cost: "Open source",
  },
  htmlValidator: {
    name: "W3C Markup Validation Service",
    url: "https://validator.w3.org/",
    description: "Checks HTML for markup errors that can affect accessibility and browser compatibility.",
    cost: "Free",
  },
  headingsMap: {
    name: "HeadingsMap",
    url: "https://chrome.google.com/webstore/detail/headingsmap/flbjommegcjonpdmenkdiocclhjacmbi",
    description: "Browser extension that shows a page's heading structure and document outline.",
    cost: "Free",
  },
  contrastAnalyser: {
    name: "Colour Contrast Analyser",
    url: "https://www.tpgi.com/color-contrast-checker/",
    description: "Desktop application for Windows and macOS that checks color contrast ratios.",
    cost: "Free",
  },
  stark: {
    name: "Stark",
    url: "https://www.getstark.co/",
    description: "Figma and Sketch plugin that checks color contrast and simulates color blindness.",
    cost: "Free and paid plans",
  },
  nvda: {
    name: "NVDA",
    url: "https://www.nvaccess.org/",
    description: "Open source screen reader for Windows.",
    cost: "Free",
  },
  jaws: {
    name: "JAWS",
    url: "https://www.freedomscientific.com/products/software/jaws/",
    description: "Commercial screen reader.",
    cost: "Paid",
  },
  andi: {
    name: "ANDI",
    url: "https://www.ssa.gov/accessibility/andi/help/install.html",
    description: "Accessible Name and Description Inspector, a government-developed bookmarklet.",
    cost: "Free",
  },
  webaim: {
    name: "WebAIM",
    url: "https://webaim.org/",
    description: "Training material on screen readers, WCAG and testing techniques.",
    cost: "Free",
  },
  mdnAccessibility: {
    name: "MDN accessibility guide",
    url: "https://developer.mozilla.org/en-US/docs/Web/Accessibility",
    description: "Mozilla's guide to accessibility in HTML, CSS, JavaScript and ARIA, with code examples.",
    cost: "Free",
  },
  a11yProject: {
    name: "The A11Y Project",
    url: "https://www.a11yproject.com/",
    description: "Community-driven guides and checklists, written as a starting point for beginners.",
    cost: "Free",
  },
  dequeUniversity: {
    name: "Deque University",
    url: "https://dequeuniversity.com/",
    description: "Courses for developers, designers, testers and content authors.",
    cost: "Paid",
  },
  inclusiveDesignPrinciples: {
    name: "Inclusive Design Principles",
    url: "https://inclusivedesignprinciples.org/",
    description: "A set of principles for inclusive design, written for designers and product teams.",
    cost: "Free",
  },
  webaimList: {
    name: "WebAIM discussion list",
    url: "https://webaim.org/discussion/",
    description: "Email list where accessibility practitioners ask and answer questions.",
    cost: "Free",
  },
} satisfies Record<string, ExternalResource>

interface SitePage {
  href: string
  label: string
}

/** A page on this site, by route. Throws at build time if the route is gone. */
function sitePage(route: string, label?: string): SitePage {
  const match = siteRoutes.find((r) => r.route === route)
  if (!match) throw new Error(`/resources: no route "${route}" in lib/site-routes.ts`)
  return { href: route, label: label ?? match.label }
}

/** A tool on this site, by slug. Throws at build time if the slug is gone. */
function siteTool(slug: string): ToolCatalogItem {
  const match = getToolBySlug(slug)
  if (!match) throw new Error(`/resources: no tool "${slug}" in lib/tool-catalog.ts`)
  return match
}

/** "Free", "2 credits", or the catalogue's own wording, as on /tools. */
function creditsLabel(tool: ToolCatalogItem): string {
  if (tool.creditsNote) return tool.creditsNote
  if (tool.credits === 0) return "Free"
  return `${tool.credits} ${tool.credits === 1 ? "credit" : "credits"}`
}

interface Job {
  id: string
  title: string
  /** One sentence on what the job is. */
  summary: string
  /** Optional second sentence: a caveat or a figure from the site's own data. */
  note?: string
  tools: ToolCatalogItem[]
  pages: SitePage[]
  external: ExternalResource[]
}

interface JobGroup {
  id: string
  title: string
  jobs: Job[]
}

const jobGroups: JobGroup[] = [
  {
    id: "test-a-page",
    title: "Test a page",
    jobs: [
      {
        id: "scan-a-page",
        title: "Scan a page for WCAG failures",
        summary: "Run an automated scan to find the failures a machine can detect, then test the rest by hand.",
        note: AUTOMATED_COVERAGE.sentence,
        tools: [siteTool("url-accessibility-auditor"), siteTool("accessibility-audit-helper")],
        pages: [
          sitePage(AUTOMATED_COVERAGE.benchmarkRoute),
          sitePage("/guides/automated-vs-manual-accessibility-testing"),
          sitePage("/guides/axe-vs-wave"),
        ],
        external: [external.axeDevTools, external.wave, external.lighthouse, external.ibmEqualAccess],
      },
      {
        id: "check-headings",
        title: "Check heading structure",
        summary: "See the heading outline of a page and find skipped or missing levels.",
        tools: [siteTool("heading-analyzer")],
        pages: [],
        external: [external.headingsMap],
      },
      {
        id: "check-keyboard-and-targets",
        title: "Check keyboard focus and target size",
        summary: "Tab through a page to check focus order and visible focus, and measure the size of its touch targets.",
        tools: [siteTool("focus-order-checker"), siteTool("target-size-checker"), siteTool("mobile-accessibility-checker")],
        pages: [sitePage("/guides/keyboard-accessibility"), sitePage("/guides/mobile-accessibility")],
        external: [],
      },
      {
        id: "test-in-ci",
        title: "Run checks in a build pipeline",
        summary: "Run automated checks on every build so a regression is caught before release.",
        tools: [],
        pages: [sitePage("/guides/accessibility-testing-ci-cd")],
        external: [external.pa11y],
      },
      {
        id: "validate-html",
        title: "Validate HTML",
        summary: "Check that the markup itself is valid.",
        tools: [],
        pages: [],
        external: [external.htmlValidator],
      },
    ],
  },
  {
    id: "color-and-design",
    title: "Color and design",
    jobs: [
      {
        id: "check-contrast",
        title: "Check color contrast",
        summary: "Measure text and background colors against the WCAG contrast requirements.",
        tools: [
          siteTool("contrast-checker"),
          siteTool("text-over-image-contrast-checker"),
          siteTool("dark-mode-contrast-checker"),
        ],
        pages: [sitePage("/guides/fix-brand-colors-wcag")],
        external: [external.contrastAnalyser],
      },
      {
        id: "build-a-palette",
        title: "Build a palette and check it for color blindness",
        summary: "Choose colors that keep their contrast, and see a design with simulated color vision deficiency.",
        tools: [
          siteTool("color-palette-generator"),
          siteTool("accessible-palette-studio"),
          siteTool("website-vision-simulator"),
        ],
        pages: [sitePage("/guides/accessible-color-palettes"), sitePage("/guides/color-blind-friendly-design")],
        external: [external.stark],
      },
    ],
  },
  {
    id: "content-and-documents",
    title: "Content and documents",
    jobs: [
      {
        id: "write-alt-text",
        title: "Write and check alt text",
        summary: "Write text alternatives for images and check the ones already on a page.",
        tools: [siteTool("alt-text-generator"), siteTool("alt-text-checker")],
        pages: [sitePage("/guides/how-to-write-alt-text")],
        external: [],
      },
      {
        id: "check-a-document",
        title: "Check a PDF, Word or PowerPoint file",
        summary: "Check a document for tags, headings, alt text, language and reading order.",
        tools: [siteTool("pdf-accessibility-checker"), siteTool("word-powerpoint-accessibility-checker")],
        pages: [sitePage("/guides/pdf-accessibility"), sitePage("/guides/accessible-word-documents")],
        external: [],
      },
      {
        id: "check-readability",
        title: "Check readability and type",
        summary: "Check how hard a text is to read, and build a type scale that stays readable.",
        tools: [siteTool("readability-checker"), siteTool("accessible-typography-studio")],
        pages: [],
        external: [],
      },
    ],
  },
  {
    id: "screen-readers-and-aria",
    title: "Screen readers and ARIA",
    jobs: [
      {
        id: "test-with-a-screen-reader",
        title: "Test with a screen reader",
        summary: "Find out what a screen reader user gets from a page.",
        note: "The simulator lists what a screen reader would come across. Test with a real screen reader before release.",
        tools: [siteTool("screen-reader-simulator")],
        pages: [sitePage("/guides/screen-reader-testing"), sitePage("/guides/nvda-vs-jaws")],
        external: [external.nvda, external.jaws],
      },
      {
        id: "check-names-and-aria",
        title: "Check accessible names and ARIA",
        summary: "Check the accessible name and role of each control, and look up how a widget should be built.",
        tools: [siteTool("accessible-name-previewer")],
        pages: [sitePage("/reference/aria"), sitePage("/guides/using-aria")],
        external: [external.andi, external.ariaPractices],
      },
    ],
  },
  {
    id: "law-and-planning",
    title: "Law, statements and planning",
    jobs: [
      {
        id: "find-the-law",
        title: "Find out which law applies",
        summary: "Work out which accessibility laws cover your organisation and which dates apply.",
        tools: [siteTool("eaa-scope-checker"), siteTool("ada-compliance-risks")],
        pages: [sitePage("/compliance"), sitePage("/compliance/deadlines"), sitePage("/research/accessibility-laws")],
        external: [external.section508],
      },
      {
        id: "accessibility-statement",
        title: "Write or check an accessibility statement",
        summary: "Write a statement, or check an existing one for the parts the law requires.",
        tools: [siteTool("accessibility-statement-generator"), siteTool("accessibility-statement-checker")],
        pages: [sitePage("/guides/how-to-write-an-accessibility-statement")],
        external: [],
      },
      {
        id: "plan-an-audit",
        title: "Plan an audit and report it",
        summary: "Decide what an audit should cover, then turn the findings into a report.",
        tools: [
          siteTool("scope-checker"),
          siteTool("accessibility-report-generator"),
          siteTool("accessibility-maturity-assessment"),
        ],
        pages: [
          sitePage("/guides/how-to-audit-website-accessibility"),
          sitePage("/guides/what-to-expect-accessibility-audit"),
          sitePage("/guides/accessibility-audit-report"),
        ],
        external: [],
      },
    ],
  },
  {
    id: "standards-and-learning",
    title: "Standards, learning and community",
    jobs: [
      {
        id: "read-the-standard",
        title: "Read the standard",
        summary: "Read the WCAG success criteria and what each one asks for.",
        tools: [],
        pages: [
          sitePage("/wcag"),
          sitePage("/checklists/wcag-2-2"),
          sitePage("/guides/wcag-2-2-aa-requirements"),
          sitePage("/resources/wcag-data"),
        ],
        external: [external.wcag22, external.understandingWcag, external.wcagQuickRef],
      },
      {
        id: "learn-accessibility",
        title: "Learn accessibility",
        summary: "Learn the subject from the start, or look up a term.",
        tools: [],
        pages: [sitePage("/guides"), sitePage("/learn"), sitePage("/glossary")],
        external: [
          external.webaim,
          external.mdnAccessibility,
          external.a11yProject,
          external.dequeUniversity,
          external.inclusiveDesignPrinciples,
        ],
      },
      {
        id: "plan-the-year",
        title: "Find conferences and awareness days",
        summary: "See the year's accessibility conferences, awareness days and legal deadlines in date order.",
        tools: [],
        pages: [sitePage("/resources/accessibility-calendar-2027"), sitePage("/compliance/deadlines")],
        external: [],
      },
      {
        id: "ask-practitioners",
        title: "Ask other practitioners",
        summary: "Put a question to people who do this work.",
        tools: [],
        pages: [],
        external: [external.webaimList],
      },
    ],
  },
]

const allJobs = jobGroups.flatMap((group) => group.jobs)
const siteToolCount = new Set(allJobs.flatMap((job) => job.tools.map((tool) => tool.slug))).size
const externalCount = new Set(allJobs.flatMap((job) => job.external.map((resource) => resource.url))).size

const linkClass =
  "font-medium text-blue-700 underline decoration-blue-700/40 underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm dark:text-blue-300 dark:decoration-blue-300/40"

const columnLabelClass = "text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400"

const costClass =
  "ml-2 inline-block whitespace-nowrap rounded-full border border-slate-300 px-2 py-0.5 align-middle text-xs font-medium text-slate-700 dark:border-slate-600 dark:text-slate-300"

const descriptionClass = "mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400"

function JobCard({ job }: { job: Job }) {
  const hasSiteContent = job.tools.length > 0 || job.pages.length > 0

  return (
    <div
      id={job.id}
      className="scroll-mt-24 rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
    >
      <h3 className="text-xl font-semibold text-slate-900 dark:text-white">{job.title}</h3>
      <p className="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">{job.summary}</p>
      {job.note ? <p className={descriptionClass}>{job.note}</p> : null}

      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div>
          <p className={columnLabelClass}>On this site</p>
          {job.tools.length > 0 ? (
            <ul aria-label={`Tools on this site: ${job.title}`} className="mt-3 space-y-4">
              {job.tools.map((tool) => (
                <li key={tool.slug}>
                  <Link href={getToolHref(tool)} className={linkClass}>
                    {tool.title}
                  </Link>
                  <span className={costClass}>{creditsLabel(tool)}</span>
                  <p className={descriptionClass}>{tool.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {job.pages.length > 0
                ? "We have no tool for this job. These pages cover it:"
                : "We have no tool or page for this job."}
            </p>
          )}
          {job.pages.length > 0 ? (
            <ul
              aria-label={`Pages on this site: ${job.title}`}
              className={`space-y-2 text-sm ${job.tools.length > 0 ? "mt-4 border-t border-slate-200 pt-4 dark:border-slate-800" : "mt-3"}`}
            >
              {job.pages.map((page) => (
                <li key={page.href}>
                  <Link href={page.href} className={linkClass}>
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div>
          <p className={columnLabelClass}>Elsewhere</p>
          {job.external.length > 0 ? (
            <ul aria-label={`Outside resources: ${job.title}`} className="mt-3 space-y-4">
              {job.external.map((resource) => (
                <li key={resource.url}>
                  <a href={resource.url} className={linkClass}>
                    {resource.name}
                  </a>
                  <span className={costClass}>{resource.cost}</span>
                  <p className={descriptionClass}>{resource.description}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {hasSiteContent
                ? "We list no outside resource for this job."
                : "We list nothing for this job yet."}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default function ResourcesPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Resources", url: "https://accessibility.build/resources" }]} />
      <div className="min-h-screen bg-white dark:bg-slate-950">
        <div className="container-wide py-12 md:py-16">
          <div className="mx-auto max-w-5xl">
            <header className="mb-10 max-w-3xl">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white md:text-5xl">
                Accessibility resources, by job
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-slate-700 dark:text-slate-300">
                Pick the job you need done. For each one we show the tool on this site first, with what it
                costs, and then an outside alternative. Where we have no tool, we say so.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {allJobs.length} jobs, {siteToolCount} tools on this site and {externalCount} outside resources.
                Outside links go to sites we do not run.
              </p>
            </header>

            <nav
              aria-label="Jobs on this page"
              className="mb-12 rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {allJobs.map((job) => (
                  <li key={job.id}>
                    <a href={`#${job.id}`} className={linkClass}>
                      {job.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {jobGroups.map((group) => (
              <section key={group.id} aria-labelledby={`${group.id}-heading`} className="mb-14">
                <h2
                  id={`${group.id}-heading`}
                  className="scroll-mt-24 text-2xl font-bold text-slate-900 dark:text-white md:text-3xl"
                >
                  {group.title}
                </h2>
                <div className="mt-6 space-y-6">
                  {group.jobs.map((job) => (
                    <JobCard key={job.id} job={job} />
                  ))}
                </div>
              </section>
            ))}

            <section
              aria-labelledby="more-heading"
              className="rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 id="more-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
                Not on this list?
              </h2>
              <p className="mt-3 leading-relaxed text-slate-700 dark:text-slate-300">
                Every tool we run is on the{" "}
                <Link href="/tools" className={linkClass}>
                  tools page
                </Link>
                . If a link here is broken, or you know a resource that does one of these jobs better,{" "}
                <Link href="/contact" className={linkClass}>
                  tell us through the contact page
                </Link>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </>
  )
}
