import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { PageByline } from "@/components/seo/page-byline"
import { CaseIndexBrowser, type CaseIndexEntry } from "@/components/cases/case-index-browser"
import { clampDescription } from "@/lib/metadata"
import { caseStudies, caseThemes, type CaseStudy } from "@/lib/case-studies"

const pageTitle = "Accessibility Case Studies: Courts and Regulators"
const pageDescription =
  "Long-form, sourced studies of accessibility cases, from the Sydney Olympics to the Supreme Court and the FTC: what was alleged, what courts and regulators decided, and what the record leaves unknown."

const ogImage = `/api/og?title=${encodeURIComponent("Accessibility Case Studies")}&section=Case studies`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "accessibility case studies",
    "web accessibility lawsuits",
    "ADA website case law",
    "accessibility litigation analysis",
    "Robles v Domino's",
    "NAD v Netflix",
    "Acheson Hotels v Laufer",
    "Maguire v SOCOG",
    "FTC accessiBe order",
    "UC Berkeley consent decree",
    "HelsaMi Norway",
    "digital accessibility legal cases",
  ],
  alternates: { canonical: "/cases" },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/cases",
    type: "website",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "Accessibility case studies" }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: clampDescription(pageDescription),
    images: [ogImage],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Case Studies", url: "https://accessibility.build/cases" },
]

// The study shown large at the top. Falls back to the most recently published.
const FEATURED_SLUG = "acheson-hotels-v-laufer"

function pickFeatured(studies: CaseStudy[]): CaseStudy {
  return (
    studies.find((s) => s.slug === FEATURED_SLUG) ??
    [...studies].sort((a, b) => b.datePublished.localeCompare(a.datePublished))[0]
  )
}

function toEntry(s: CaseStudy): CaseIndexEntry {
  return {
    slug: s.slug,
    title: s.title,
    citation: s.citation,
    summary: s.summary,
    court: s.court,
    year: s.year,
    rulingDate: s.rulingDate,
    keyRuling: s.keyRuling,
    standard: s.standard,
    money: s.money,
    endedBy: s.endedBy,
    country: s.country,
    readingMinutes: s.readingMinutes,
    themes: s.themes,
  }
}

export default function CaseStudiesIndexPage() {
  const featured = pickFeatured(caseStudies)
  const chronological = [...caseStudies].sort((a, b) => a.year - b.year)
  const newestFirst = [...chronological].reverse()
  const firstYear = chronological[0]?.year
  const lastYear = chronological[chronological.length - 1]?.year
  const countries = new Set(caseStudies.map((s) => s.country)).size
  const totalMinutes = caseStudies.reduce((sum, s) => sum + s.readingMinutes, 0)

  const collectionSchema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Accessibility Case Studies",
    description: pageDescription,
    url: "https://accessibility.build/cases",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: caseStudies.length,
      itemListElement: newestFirst.map((study, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `https://accessibility.build/cases/${study.slug}`,
        name: study.title,
      })),
    },
  }

  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema).replace(/</g, "\\u003c") }}
      />

      <div className="bg-white pb-20 dark:bg-slate-950">
        {/* Masthead */}
        <header className="bg-[#f7f5f0] pt-12 dark:bg-slate-900/50">
          <div className="container-wide pb-12 pt-10 lg:pb-16">
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="underline-offset-2 hover:text-teal-800 hover:underline dark:hover:text-teal-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-slate-900 dark:text-white">
                  Case studies
                </li>
              </ol>
            </nav>

            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-y-2 border-slate-900 py-2.5 dark:border-slate-200">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-800 dark:text-slate-200">
                The case files
              </p>
              <p className="text-xs uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
                Accessibility litigation and enforcement, read from the record
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-end">
              <div className="min-w-0">
                <h1 className="text-wrap-balance max-w-4xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
                  What accessibility cases actually decided
                </h1>
                <p className="mt-6 max-w-[62ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
                  Most write-ups of accessibility litigation repeat each other, and a surprising number of
                  the details they repeat are wrong. These studies are built from the filings, the judgments
                  and the regulators&apos; own papers: what was alleged, what was decided, how each claim was
                  answered, and what the record does not say.
                </p>
                {/* Said plainly, because "case study" often means a supplier's account of its own client work. */}
                <p className="mt-4 max-w-[62ch] leading-7 text-slate-700 dark:text-slate-300">
                  Every study here is an analysis of a court case or a regulator&apos;s decision, written from
                  the public record. None of them is a client case study or an account of work we did for a
                  client.
                </p>
                <div className="mt-6">
                  <PageByline route="/cases" />
                </div>
              </div>

              <dl className="grid grid-cols-2 border-t border-slate-300 dark:border-slate-700 lg:grid-cols-1">
                <GlanceStat label="Studies" value={String(caseStudies.length)} />
                <GlanceStat label="Decisions from" value={`${firstYear} to ${lastYear}`} />
                <GlanceStat label="Countries" value={String(countries)} />
                <GlanceStat label="Reading time" value={`${Math.round(totalMinutes / 6) / 10} hours`} />
              </dl>
            </div>
          </div>
        </header>

        {/* Featured study */}
        <section aria-labelledby="featured-heading" className="border-b border-slate-200 dark:border-slate-800">
          <div className="container-wide py-14 lg:py-20">
            <h2
              id="featured-heading"
              className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-600 dark:text-slate-400"
            >
              Featured study
            </h2>
            <article
              aria-labelledby="featured-title"
              className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14"
            >
              <figure className="min-w-0 lg:order-2">
                <div className="overflow-hidden border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                  <Image
                    src={featured.image.src}
                    alt={featured.image.alt}
                    width={featured.image.width}
                    height={featured.image.height}
                    priority
                    sizes="(min-width: 1024px) 560px, 100vw"
                    className="aspect-[4/3] h-auto w-full object-cover"
                  />
                </div>
                <figcaption className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                  <a
                    href={featured.image.creditHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-slate-400 underline-offset-2 hover:decoration-slate-700 dark:decoration-slate-500 dark:hover:decoration-slate-300"
                  >
                    {featured.image.credit}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </figcaption>
              </figure>

              <div className="min-w-0 lg:order-1">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {featured.court} &middot; {featured.year}
                </p>
                <h3
                  id="featured-title"
                  className="text-wrap-balance mt-3 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-5xl"
                >
                  <Link
                    href={`/cases/${featured.slug}`}
                    className="decoration-teal-700/50 underline-offset-[6px] hover:text-teal-800 hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:decoration-teal-300/50 dark:hover:text-teal-300 dark:focus-visible:ring-offset-slate-950"
                  >
                    {featured.title}
                  </Link>
                </h3>
                <p className="mt-3 break-words font-mono text-xs leading-5 text-slate-600 dark:text-slate-400">
                  {featured.citation}
                </p>

                <div className="mt-7 border-y border-slate-900 py-5 dark:border-slate-200">
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
                    What the court held, {featured.rulingDate}
                  </p>
                  <p className="mt-2 font-serif text-xl leading-8 text-slate-900 dark:text-slate-100 sm:text-2xl sm:leading-9">
                    {featured.keyRuling}
                  </p>
                </div>

                <p className="mt-6 max-w-[62ch] leading-7 text-slate-700 dark:text-slate-300">{featured.summary}</p>

                <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                      How it ended
                    </dt>
                    <dd className="mt-1 text-slate-900 dark:text-slate-100">{featured.endedBy}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 dark:text-slate-400">
                      Money on the record
                    </dt>
                    <dd className="mt-1 text-slate-900 dark:text-slate-100">{featured.money}</dd>
                  </div>
                </dl>

                <p className="mt-8">
                  <Link
                    href={`/cases/${featured.slug}`}
                    aria-describedby="featured-title"
                    className="group inline-flex min-h-[2.75rem] items-center gap-2 bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-teal-200 dark:focus-visible:ring-offset-slate-950"
                  >
                    Read the study, {featured.readingMinutes} minutes
                    <ArrowRight
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </Link>
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Chronology */}
        <section aria-labelledby="chronology-heading" className="border-b border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/30">
          <div className="container-wide py-14 lg:py-16">
            <div className="max-w-[62ch]">
              <h2
                id="chronology-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
              >
                The cases in order
              </h2>
              <p className="mt-3 leading-7 text-slate-700 dark:text-slate-300">
                Each study turns on one decision. Read in sequence, they show the questions moving: from
                whether a website can discriminate at all, to which websites a law reaches, to who is
                allowed to bring the claim, to what a government agency can make an organisation do.
              </p>
            </div>

            <ol
              className="relative mt-10 grid gap-8 border-l-2 border-slate-300 pl-6 md:grid-cols-3 md:gap-x-0 md:gap-y-10 md:border-l-0 md:pl-0 xl:grid-cols-5 dark:border-slate-700"
            >
              {chronological.map((study) => (
                <li
                  key={study.slug}
                  className="relative md:border-t-2 md:border-slate-300 md:pr-6 md:pt-8 dark:md:border-slate-700"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[1.95rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-teal-700 ring-1 ring-teal-700 md:-top-[0.45rem] md:left-0 dark:border-slate-950 dark:bg-teal-400 dark:ring-teal-400"
                  />
                  <p className="font-serif text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">
                    {study.year}
                  </p>
                  <p className="mt-1 text-sm font-semibold">
                    <Link
                      href={`/cases/${study.slug}`}
                      className="text-teal-800 underline decoration-teal-800/30 underline-offset-2 hover:decoration-teal-800 focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300 dark:decoration-teal-300/30 dark:hover:decoration-teal-300"
                    >
                      {study.shortTitle}
                    </Link>
                  </p>
                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{study.court}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Browse */}
        <section aria-labelledby="browse-heading">
          <div className="container-wide pt-14 lg:pt-20">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
              <h2
                id="browse-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
              >
                Every study
              </h2>
              <p className="max-w-[60ch] leading-7 text-slate-700 dark:text-slate-300">
                Filter by the question you came with. Each entry gives the decision in one sentence, the
                standard it named, and what was actually paid, so you can tell before opening a study
                whether it answers your question.
              </p>
            </div>
            <div className="mt-8">
              <CaseIndexBrowser entries={newestFirst.map(toEntry)} themes={caseThemes} />
            </div>
          </div>
        </section>

        {/* Comparison */}
        <section aria-labelledby="compare-heading" className="border-t border-slate-200 dark:border-slate-800">
          <div className="container-wide py-14 lg:py-16">
            <div className="max-w-[62ch]">
              <h2
                id="compare-heading"
                className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
              >
                Side by side
              </h2>
              <p className="mt-3 leading-7 text-slate-700 dark:text-slate-300">
                The same four questions asked of every case. The answers are summaries of each study;
                the studies give the sources.
              </p>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Comparison table of every case, scrollable"
              className="relative mt-8 overflow-x-auto border-y-2 border-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-200"
            >
              <table className="w-full min-w-[56rem] border-collapse text-left text-sm">
                <caption className="sr-only">
                  Each case study compared by the body and date of its key decision, the standard named, the
                  money on the public record, and how the matter ended
                </caption>
                <thead>
                  <tr className="border-b border-slate-300 dark:border-slate-700">
                    {["Case", "Key decision", "Standard named", "Money on the record", "How it ended"].map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-3 py-3 text-xs font-semibold uppercase tracking-[0.08em] text-slate-600 first:pl-0 dark:text-slate-400"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chronological.map((study) => (
                    <tr key={study.slug} className="border-b border-slate-200 last:border-b-0 dark:border-slate-800">
                      <th scope="row" className="py-4 pl-0 pr-3 align-top font-normal">
                        <Link
                          href={`/cases/${study.slug}`}
                          className="font-serif text-base font-semibold text-slate-900 underline decoration-slate-400 underline-offset-2 hover:text-teal-800 hover:decoration-teal-800 dark:text-white dark:decoration-slate-500 dark:hover:text-teal-300"
                        >
                          {study.shortTitle}
                        </Link>
                        <span className="mt-0.5 block text-slate-600 dark:text-slate-400">{study.country}</span>
                      </th>
                      <td className="px-3 py-4 align-top text-slate-700 dark:text-slate-300">
                        <span className="block font-medium text-slate-900 dark:text-white">{study.court}</span>
                        {study.rulingDate}
                      </td>
                      <td className="px-3 py-4 align-top text-slate-700 dark:text-slate-300">{study.standard}</td>
                      <td className="px-3 py-4 align-top text-slate-700 dark:text-slate-300">{study.money}</td>
                      <td className="px-3 py-4 align-top text-slate-700 dark:text-slate-300">{study.endedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Method */}
        <section aria-labelledby="method-heading" className="border-t border-slate-200 dark:border-slate-800">
          <div className="container-wide grid grid-cols-1 gap-10 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:py-16">
            <h2
              id="method-heading"
              className="font-serif text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-4xl"
            >
              How these are written
            </h2>
            <div className="max-w-[65ch] space-y-4 leading-7 text-slate-700 dark:text-slate-300">
              <p>
                Every claim comes from a filing, a judgment, a docket, an agency&apos;s own documents or a
                named public statement, and each
                study links its sources inline. Where a figure is widely repeated but cannot be traced to the
                record, the study says so instead of passing it on. Where a case is commonly misdescribed,
                there is a section setting the claim against what the record holds.
              </p>
              <p>
                Mappings from alleged barriers to WCAG success criteria are ours unless the study says
                otherwise: no court in these cases matched defects to individual criteria, but two agencies
                did, the FTC in its complaint and Norway&apos;s regulator in its inspection report.
                Photographs are public domain or openly licensed and credited; diagrams are drawn from the
                record.
              </p>
              <p>
                These pages are analysis, not legal advice. For current filing numbers see the{" "}
                <Link
                  href="/research/accessibility-lawsuits"
                  className="font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300"
                >
                  accessibility lawsuit tracker
                </Link>
                , for every circuit&apos;s position the{" "}
                <Link
                  href="/reference/ada-website-case-law"
                  className="font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300"
                >
                  ADA website case law reference
                </Link>
                , and for the law by jurisdiction the{" "}
                <Link href="/compliance" className="font-medium text-teal-800 underline underline-offset-2 dark:text-teal-300">
                  compliance guides
                </Link>
                .
              </p>
            </div>
          </div>
        </section>

        <div className="container-wide">
          <div className="mx-auto max-w-5xl">
            <RelatedContent excludeUrl="/cases"
              content="accessibility lawsuit litigation ADA compliance legal risk audit"
              title="Related reading"
              maxItems={4}
              showDescriptions
            />
          </div>
        </div>
      </div>
    </>
  )
}

function GlanceStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-slate-300 py-3 pr-4 dark:border-slate-700">
      <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 font-serif text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{value}</dd>
    </div>
  )
}
