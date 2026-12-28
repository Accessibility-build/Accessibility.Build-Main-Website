import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowRight,
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Download,
  FileJson,
  Laptop,
  ShieldCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { WEBAIM_LICENCE } from "@/lib/data/webaim-licence"
import { WCAG_DATA_PAGE_PATH, WCAG_DOWNLOAD_FILES } from "@/lib/wcag-download"
import { DEADLINES_CALENDAR_PATH } from "@/lib/data/compliance-deadlines"

// The public research datasets, as served by app/api/research/[dataset]/route.ts.
// A route file cannot export its dataset map, so this list repeats the slugs,
// names and pages from it (lib/llms.ts holds another copy). When a dataset is
// added or renamed there, change it here in the same commit.
// `webaim` marks datasets the route serves under WebAIM's terms instead of CC BY 4.0.
const CC_BY_URL = "https://creativecommons.org/licenses/by/4.0/"

const researchDatasets: { slug: string; name: string; page: string; webaim?: boolean }[] = [
  { slug: "lawsuits", name: "US website accessibility lawsuits", page: "/research/accessibility-lawsuits" },
  { slug: "laws", name: "Accessibility laws by jurisdiction", page: "/research/accessibility-laws" },
  { slug: "state-of-accessibility", name: "State of web accessibility (WebAIM Million synthesis)", page: "/research/state-of-accessibility", webaim: true },
  { slug: "disability-statistics", name: "US disability prevalence (CDC BRFSS)", page: "/research/disability-statistics" },
  { slug: "european-accessibility-act", name: "European Accessibility Act tracker", page: "/research/european-accessibility-act" },
  { slug: "eaa-penalties", name: "EAA penalties by Member State", page: "/research/eaa-penalties" },
  { slug: "section-508", name: "Section 508 federal agency assessment", page: "/research/section-508-assessment" },
  { slug: "salary", name: "Digital accessibility salary survey", page: "/research/accessibility-salary", webaim: true },
  { slug: "by-industry", name: "Accessibility errors by industry (WebAIM Million)", page: "/research/accessibility-by-industry", webaim: true },
  { slug: "by-technology", name: "Accessibility errors by technology stack (WebAIM Million)", page: "/research/accessibility-by-technology", webaim: true },
  { slug: "agent-readiness", name: "AI agent readiness of UK home pages, 2026", page: "/research/ai-agent-readiness" },
  { slug: "screen-reader-survey", name: "WebAIM Screen Reader User Survey #11 (2026) compared with #10 (2024)", page: "/research/screen-reader-survey-2026", webaim: true },
  { slug: "government-pdfs", name: "Accessibility of PDFs on US state and local government websites, 2026", page: "/research/government-pdf-accessibility-2026" },
  { slug: "sebi-accessibility", name: "Accessibility of SEBI-regulated entities' websites, November 2026", page: "/research/sebi-digital-accessibility-2026" },
  { slug: "eu-retail-wcag22", name: "WCAG 2.2 checks on EU online retailers, November 2026", page: "/research/wcag-2-2-eu-retail-2026" },
  { slug: "wad-monitoring", name: "Web Accessibility Directive national monitoring reports, 2022 to 2024", page: "/research/wad-monitoring-2022-2024" },
  { slug: "accessibility-statements", name: "Accessibility statements of UK councils and FTSE 100 company websites, 2026", page: "/research/accessibility-statements-2026" },
]

// The three iframe widgets under app/embed, and the page that offers each one's embed code.
const embedWidgets: { name: string; embedPath: string; codePage: string; codePageLabel: string }[] = [
  { name: "Contrast checker", embedPath: "/embed/contrast-checker", codePage: "/tools/contrast-checker", codePageLabel: "contrast checker tool" },
  { name: "Lawsuit tracker chart", embedPath: "/embed/lawsuit-tracker", codePage: "/research/accessibility-lawsuits", codePageLabel: "lawsuit tracker" },
  { name: "Upcoming compliance deadlines", embedPath: "/embed/compliance-deadlines", codePage: "/research/accessibility-laws", codePageLabel: "accessibility laws tracker" },
]

const docLinkClass = "font-medium text-primary underline underline-offset-4 hover:decoration-2"
const codeClass = "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-slate-900 dark:bg-slate-800 dark:text-slate-100"

export const metadata: Metadata = {
  title: "Developer Resources | Accessibility.build",
  description:
    "Practical Accessibility.build resources for accessible frontend development, local tools, WCAG testing, structured exports, and the macOS desktop app.",
  alternates: { canonical: "/docs" },
}

const resources = [
  {
    title: "React accessibility guide",
    description: "Semantic JSX, forms, focus management, modal behavior, live regions, and automated testing.",
    href: "/guides/react-accessibility",
    icon: Code2,
    action: "Read the React guide",
  },
  {
    title: "WCAG 2.2 implementation guides",
    description: "Requirements, examples, testing methods, and common failures for every WCAG 2.2 success criterion.",
    href: "/wcag",
    icon: BookOpen,
    action: "Browse WCAG guides",
  },
  {
    title: "Accessible component patterns",
    description: "Working examples for modals, tables, carousels, pagination, and search interfaces.",
    href: "/learn",
    icon: Braces,
    action: "Explore patterns",
  },
  {
    title: "Structured tool exports",
    description: "Create JSON, CSV, spreadsheet, PDF, HTML, Markdown, and design-token outputs where each tool supports them.",
    href: "/tools",
    icon: FileJson,
    action: "Open the tools",
  },
  {
    title: "WCAG checklist downloads",
    description: "Use the interactive checklist or download a spreadsheet for implementation and review work.",
    href: "/checklists/wcag-2-2",
    icon: Download,
    action: "Open the checklist",
  },
  {
    title: "macOS app",
    description: "A free Mac App Store app for WCAG 2.2 and APCA contrast checks and color-vision simulation anywhere on screen. Runs locally.",
    href: "/desktop",
    icon: Laptop,
    action: "Get the Mac app",
  },
]

export default function DeveloperResourcesPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Developer Resources", url: "https://accessibility.build/docs" }]} />
    <div className="bg-background">
      <header className="border-b bg-slate-950 text-white">
        <div className="container-wide py-16 lg:py-20">
          <p className="text-sm font-semibold uppercase text-teal-300">Developer resources</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">
            Build and verify accessible interfaces
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-300">
            Use implementation guides, working patterns, local utilities, checklists, and structured exports without depending on a proprietary integration.
          </p>
        </div>
      </header>

      <div className="container-wide py-14 lg:py-20">
        <section aria-labelledby="availability-heading" className="border-b pb-12">
          <div className="flex max-w-4xl items-start gap-4 border border-slate-300 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-900">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
            <div>
              <h2 id="availability-heading" className="text-xl font-semibold">What you can and cannot call from code</h2>
              <p className="mt-2 leading-7 text-muted-foreground">
                There is no general API: no endpoint runs an audit or a tool for you, and there are no API keys or official SDKs. What is public is read-only data. The research datasets are served as JSON and CSV, the WCAG 2.2 success criteria are downloadable as files, the compliance deadlines are a calendar feed, and three widgets can be embedded by iframe. Each is described below.
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="datasets-heading" className="border-b py-12">
          <div className="max-w-3xl">
            <h2 id="datasets-heading" className="text-3xl font-semibold">Research datasets as JSON and CSV</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              The numbers behind the research pages are served at <code className={codeClass}>/api/research/&lt;dataset&gt;</code>. The endpoints answer GET requests only and need no key or sign-up.
            </p>
            <ul className="mt-5 list-disc space-y-3 pl-5 leading-7 text-muted-foreground">
              <li>
                <code className={codeClass}>/api/research/&lt;dataset&gt;</code> returns the whole dataset as JSON, with its name, the page it belongs to, its last-updated date, its licence, the attribution to use and a list of its tables.
              </li>
              <li>
                <code className={codeClass}>/api/research/&lt;dataset&gt;?table=&lt;name&gt;</code> returns one table as JSON.
              </li>
              <li>
                <code className={codeClass}>/api/research/&lt;dataset&gt;?table=&lt;name&gt;&amp;format=csv</code> returns the same table as a CSV file.
              </li>
            </ul>
            <h3 className="mt-8 text-xl font-semibold">Before you rely on them</h3>
            <ul className="mt-3 list-disc space-y-3 pl-5 leading-7 text-muted-foreground">
              <li>
                <strong className="text-foreground">Licence.</strong> Our own datasets are published under{" "}
                <a href={CC_BY_URL} className={docLinkClass}>Creative Commons Attribution 4.0</a>. Datasets built on WebAIM figures stay under{" "}
                <a href={WEBAIM_LICENCE.url} className={docLinkClass}>WebAIM&apos;s terms</a>. Every JSON response names its licence, and CSV responses carry it in an <code className={codeClass}>X-Licence</code> header.
              </li>
              <li>
                <strong className="text-foreground">No versioning.</strong> The URLs carry no version number. Table names and fields can change when a study is revised, so read the <code className={codeClass}>lastUpdated</code> field and do not assume a fixed schema.
              </li>
              <li>
                <strong className="text-foreground">Caching.</strong> Responses may be cached for up to a day, so a correction on a research page can take that long to reach the endpoint.
              </li>
              <li>
                <strong className="text-foreground">Finding names.</strong> A request for a dataset name that does not exist returns a 404 whose body lists every available endpoint, and a request for a table that does not exist lists that dataset&apos;s tables.
              </li>
            </ul>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="Research datasets and their endpoints"
            className="relative mt-8 overflow-x-auto border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <table className="w-full border-collapse text-sm">
              <caption className="px-4 py-3 text-left text-sm text-muted-foreground">
                The {researchDatasets.length} research datasets, the endpoint for each, and its licence.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="border-b bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-900">Dataset</th>
                  <th scope="col" className="border-b bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-900">JSON endpoint</th>
                  <th scope="col" className="border-b bg-slate-50 px-4 py-3 text-left font-semibold dark:bg-slate-900">Licence</th>
                </tr>
              </thead>
              <tbody>
                {researchDatasets.map((dataset) => (
                  <tr key={dataset.slug} className="align-top">
                    <th scope="row" className="min-w-[16rem] border-b px-4 py-3 text-left font-medium">
                      <Link href={dataset.page} className={docLinkClass}>{dataset.name}</Link>
                    </th>
                    <td className="min-w-[14rem] border-b px-4 py-3">
                      <a href={`/api/research/${dataset.slug}`} className={docLinkClass}>
                        <code className="font-mono text-sm">/api/research/{dataset.slug}</code>
                      </a>
                    </td>
                    <td className="min-w-[8rem] border-b px-4 py-3 text-muted-foreground">
                      {dataset.webaim ? "WebAIM terms" : "CC BY 4.0"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="other-data-heading" className="border-b py-12">
          <div className="max-w-3xl">
            <h2 id="other-data-heading" className="text-3xl font-semibold">Other data and widgets</h2>
            <h3 className="mt-6 text-xl font-semibold">WCAG 2.2 success criteria as files</h3>
            <p className="mt-2 leading-7 text-muted-foreground">
              The{" "}
              <Link href={WCAG_DATA_PAGE_PATH} className={docLinkClass}>WCAG 2.2 data download</Link>{" "}
              page has every WCAG 2.2 success criterion as{" "}
              <a href={WCAG_DOWNLOAD_FILES.csv.path} className={docLinkClass}>CSV</a>,{" "}
              <a href={WCAG_DOWNLOAD_FILES.xlsx.path} className={docLinkClass}>Excel</a> and{" "}
              <a href={WCAG_DOWNLOAD_FILES.json.path} className={docLinkClass}>JSON</a>, built from W3C&apos;s machine-readable file. The page sets out W3C&apos;s attribution and licence terms for reusing them.
            </p>
            <h3 className="mt-8 text-xl font-semibold">Compliance deadlines as a calendar feed</h3>
            <p className="mt-2 leading-7 text-muted-foreground">
              The deadlines on the{" "}
              <Link href="/compliance/deadlines" className={docLinkClass}>compliance deadlines calendar</Link>{" "}
              that have not passed are published as an iCalendar feed at{" "}
              <a href={DEADLINES_CALENDAR_PATH} className={docLinkClass}>
                <code className="font-mono text-sm">{DEADLINES_CALENDAR_PATH}</code>
              </a>
              . Add <code className={codeClass}>?region=</code> for one region group.
            </p>
            <h3 className="mt-8 text-xl font-semibold">Widgets you can embed</h3>
            <p className="mt-2 leading-7 text-muted-foreground">
              Three widgets load in an iframe. Copy the embed code from the page named beside each one.
            </p>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-muted-foreground">
              {embedWidgets.map((widget) => (
                <li key={widget.embedPath}>
                  <strong className="text-foreground">{widget.name}</strong> (<code className={codeClass}>{widget.embedPath}</code>): embed code on the{" "}
                  <Link href={widget.codePage} className={docLinkClass}>{widget.codePageLabel}</Link> page.
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="resources-heading" className="py-12">
          <div className="max-w-3xl">
            <h2 id="resources-heading" className="text-3xl font-semibold">Resources available now</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Each destination below is maintained as part of the current website or desktop release.
            </p>
          </div>
          <div className="mt-8 grid gap-px border bg-border md:grid-cols-2 lg:grid-cols-3">
            {resources.map((resource) => {
              const Icon = resource.icon
              return (
                <article key={resource.href} className="flex min-h-64 flex-col bg-background p-6">
                  <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h3 className="mt-5 text-xl font-semibold">{resource.title}</h3>
                  <p className="mt-3 flex-1 leading-7 text-muted-foreground">{resource.description}</p>
                  <Link href={resource.href} className="mt-6 inline-flex items-center font-semibold text-primary underline-offset-4 hover:underline">
                    {resource.action} <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              )
            })}
          </div>
        </section>

        <section className="border-t pt-12" aria-labelledby="workflow-heading">
          <h2 id="workflow-heading" className="text-3xl font-semibold">A practical workflow</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              ["1", "Check", "Use automated tools to identify detectable issues and collect reproducible evidence."],
              ["2", "Verify", "Test keyboard behavior, screen-reader output, zoom, reflow, and relevant manual requirements."],
              ["3", "Document", "Export findings in the format your implementation or procurement process can use."],
            ].map(([number, title, description]) => (
              <li key={number} className="border-t pt-5">
                <span className="text-sm font-semibold text-primary">Step {number}</span>
                <h3 className="mt-2 text-xl font-semibold">{title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">{description}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/tools"><CheckCircle2 className="mr-2 h-4 w-4" />Choose a tool</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/contact">Discuss implementation support</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
    </>
  )
}
