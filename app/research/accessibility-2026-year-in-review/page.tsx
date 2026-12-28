import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { PageByline } from "@/components/seo/page-byline"
import { RelatedContent } from "@/components/seo/related-content"
import { NextStep } from "@/components/next-step"
import { clampDescription } from "@/lib/metadata"
import { cn } from "@/lib/utils"
import { DEADLINE_STATUS_META } from "@/lib/data/compliance-deadlines"
import {
  CASE_STUDIES_PUBLISHED,
  CORRECTIONS,
  DEADLINES_NEXT_YEAR,
  DEADLINES_NEXT_YEAR_SUMMARY,
  NEXT_YEAR,
  PUBLISHED_ELSEWHERE,
  PUBLISHED_ISO,
  REVIEW_YEAR,
  SOURCES_REREAD_ISO,
  STATUS,
  STUDIES,
  TIMELINE,
  TIMELINE_LEFT_OUT,
  TITLE_II_UPCOMING,
  WEBAIM_NOTICE,
  YEAR_IN_REVIEW_ROUTE,
  longDate,
} from "@/lib/research/year-in-review-2026"

// Annual review, published 30 December 2026. The page restates what this site
// measured and recorded in the year. It measures nothing itself: every figure,
// date and label below is read from the data file behind the page it links to,
// through lib/research/year-in-review-2026.ts. Do not type a number into this
// file. If a study is corrected in its data file, this page follows.

const ROUTE = YEAR_IN_REVIEW_ROUTE
const pageTitle = `Accessibility in ${REVIEW_YEAR}: Year in Review`
const pageDescription = `What we measured and recorded in ${REVIEW_YEAR}: ${STUDIES.length} studies with samples, dates and methods, the year's law and standards timeline, and the dates set for ${NEXT_YEAR}. Every figure links to the study it comes from.`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    `accessibility ${REVIEW_YEAR} year in review`,
    `web accessibility statistics ${REVIEW_YEAR}`,
    `accessibility research ${REVIEW_YEAR}`,
    `accessibility law ${REVIEW_YEAR} timeline`,
    `accessibility deadlines ${NEXT_YEAR}`,
    "WCAG 2.2 study",
    "ADA Title II deadline",
    "European Accessibility Act",
  ],
  alternates: { canonical: ROUTE },
  openGraph: {
    title: `Accessibility in ${REVIEW_YEAR}: What We Measured and Recorded`,
    description: pageDescription,
    url: ROUTE,
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent(`Accessibility in ${REVIEW_YEAR}: Year in Review`)}&section=Research`,
        width: 1200,
        height: 630,
        alt: `Accessibility in ${REVIEW_YEAR}, the year in review`,
      },
    ],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Research", url: "https://accessibility.build/research" },
  { name: `Accessibility in ${REVIEW_YEAR}`, url: `https://accessibility.build${ROUTE}` },
]

const linkCls = "font-medium text-teal-700 underline underline-offset-2 dark:text-teal-300"
const card = "min-w-0 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900/60 sm:p-8"
const thCls =
  "border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
const regionCls =
  "relative overflow-x-auto rounded-2xl border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800"

const monthYear = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" })

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-300">{children}</p>
}

function SectionHead({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 id={id} className="mt-2 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl">
        {title}
      </h2>
      {children ? <div className="mt-4 space-y-4 text-lg leading-8 text-slate-600 dark:text-slate-300">{children}</div> : null}
    </div>
  )
}

function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>
}

function DateText({ iso }: { iso: string }) {
  return <time dateTime={iso}>{longDate(iso)}</time>
}

/** A link to this site uses the router; anything else is a plain anchor. */
function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return href.startsWith("/") ? (
    <Link href={href} className={linkCls}>
      {children}
    </Link>
  ) : (
    <a href={href} className={linkCls}>
      {children}
    </a>
  )
}

const SECTIONS = [
  { href: "#key-facts", label: "Key facts" },
  { href: "#studies", label: `What we measured in ${REVIEW_YEAR}` },
  { href: "#published-elsewhere", label: "What others published" },
  { href: "#timeline", label: `The law and standards in ${REVIEW_YEAR}` },
  { href: "#corrections", label: "What we corrected" },
  { href: "#next-year", label: `Dated for ${NEXT_YEAR}` },
  { href: "#method", label: "Method and limits" },
]

const AT_A_GLANCE = [
  { value: STUDIES.length, label: "studies and registers restated", href: "#studies" },
  { value: TIMELINE.length, label: `dated law and standards events in ${REVIEW_YEAR}`, href: "#timeline" },
  { value: DEADLINES_NEXT_YEAR.length, label: `dates already set for ${NEXT_YEAR}`, href: "#next-year" },
  { value: CORRECTIONS.count, label: "corrections logged", href: "#corrections" },
]

const leftOutOfTimeline = TIMELINE_LEFT_OUT.unverified + TIMELINE_LEFT_OUT.expected + TIMELINE_LEFT_OUT.notReread
const caseYears = CASE_STUDIES_PUBLISHED.map((study) => study.rulingYear)
const hasWebaimRows = PUBLISHED_ELSEWHERE.some((row) => row.webaim)

export default function YearInReviewPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route={ROUTE} title={pageTitle} description={pageDescription} datePublished={PUBLISHED_ISO} section="Research" />

      <article className="bg-white pb-24 dark:bg-slate-950">
        {/* Hero */}
        <header className="border-b border-slate-200 bg-slate-50 pt-12 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="container-wide grid items-start gap-12 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-14">
            <div>
              <nav aria-label="Breadcrumb" className="mb-6">
                <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <li><Link href="/" className="inline-flex min-h-6 items-center hover:text-teal-700 dark:hover:text-teal-300">Home</Link></li>
                  <li aria-hidden="true">/</li>
                  <li><Link href="/research" className="inline-flex min-h-6 items-center hover:text-teal-700 dark:hover:text-teal-300">Research</Link></li>
                  <li aria-hidden="true">/</li>
                  <li className="text-slate-900 dark:text-white" aria-current="page">{`Accessibility in ${REVIEW_YEAR}`}</li>
                </ol>
              </nav>
              <Eyebrow>{`Research · Annual review · ${monthYear(PUBLISHED_ISO)}`}</Eyebrow>
              <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
                {`Accessibility in ${REVIEW_YEAR}: what we measured and recorded`}
              </h1>
              <p className="mt-6 max-w-[58ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
                {`One page for the year. It restates the headline figures of the ${STUDIES.length} studies and registers we published in ${REVIEW_YEAR}, each with its sample, date and method, then lists the law and standards events our dated files record and what is already dated for ${NEXT_YEAR}.`}{" "}
                <Strong>Nothing here was measured again</Strong>, and no outside figure appears that our own pages do
                not already publish with its source.
              </p>
              <p className="mt-6 text-sm text-slate-600 dark:text-slate-400">
                Published <DateText iso={PUBLISHED_ISO} />
              </p>
              <div className="mt-2">
                <PageByline route={ROUTE} />
              </div>
            </div>

            <div className={`${card} mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end`}>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">This page at a glance</h2>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
                {AT_A_GLANCE.map((item) => (
                  <div key={item.href} className="flex flex-col-reverse justify-end">
                    <dt className="mt-1 text-sm leading-5 text-slate-600 dark:text-slate-400">{item.label}</dt>
                    <dd className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <nav aria-label="On this page" className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                <ul className="space-y-1.5 text-sm">
                  {SECTIONS.map((section) => (
                    <li key={section.href}>
                      <a href={section.href} className={`${linkCls} inline-flex min-h-6 items-center`}>
                        {section.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>
          </div>
        </header>

        <div className="container-wide">
          {/* Key facts */}
          <section id="key-facts" aria-labelledby="key-facts-heading" className="scroll-mt-28 pt-16">
            <SectionHead id="key-facts-heading" eyebrow="Key facts" title="One figure from each study">
              <p>
                Each figure has its own sample, method and date, shown underneath it. They describe different things,
                so do not set one against another.
              </p>
            </SectionHead>
            <ul className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 sm:grid-cols-2">
              {STUDIES.map((study, index) => (
                <li
                  key={study.id}
                  className={cn(
                    "flex flex-col bg-white p-6 dark:bg-slate-900",
                    // An odd number of studies leaves the last cell alone on its row: let it span both columns.
                    STUDIES.length % 2 === 1 && index === STUDIES.length - 1 && "sm:col-span-2",
                  )}
                >
                  <p className="font-mono text-4xl font-semibold tabular-nums text-slate-900 dark:text-white">{study.keyFact.value}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{study.keyFact.label}</p>
                  <p className="mt-auto pt-4 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    <Link href={study.route} className={linkCls}>
                      {study.title}
                    </Link>
                    {`, ${study.dateLabel.toLowerCase()} `}
                    <DateText iso={study.dateIso} />
                  </p>
                </li>
              ))}
            </ul>
          </section>

          {/* Studies */}
          <section id="studies" aria-labelledby="studies-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="studies-heading" eyebrow="Our own work" title={`What we measured in ${REVIEW_YEAR}`}>
              <p>
                {`The ${STUDIES.length} studies and registers below are in date order, newest first. For each one: who or what was in the sample, when it was measured, how, and the figures the study leads with. The full method, the limits and the data are on the study page.`}
              </p>
            </SectionHead>
            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              {STUDIES.map((study) => (
                <article key={study.id} id={study.id} aria-labelledby={`${study.id}-title`} className={`${card} scroll-mt-28`}>
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600 dark:text-slate-400">
                    {`${study.kind} · ${study.dateLabel} `}
                    <DateText iso={study.dateIso} />
                  </p>
                  <h3 id={`${study.id}-title`} className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                    <Link href={study.route} className="underline decoration-teal-700 underline-offset-4 hover:no-underline dark:decoration-teal-300">
                      {study.title}
                    </Link>
                  </h3>
                  <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
                    {study.figures.map((figure) => (
                      <div key={figure.label} className="flex flex-col-reverse justify-end">
                        <dt className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{figure.label}</dt>
                        <dd className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white sm:text-3xl">{figure.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <dl className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm leading-6 dark:border-slate-800">
                    <div>
                      <dt className="font-semibold text-slate-900 dark:text-white">Sample</dt>
                      <dd className="text-slate-700 dark:text-slate-300">{study.sample}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-900 dark:text-white">Method</dt>
                      <dd className="text-slate-700 dark:text-slate-300">{study.method}</dd>
                    </div>
                    {study.dateNote ? (
                      <div>
                        <dt className="font-semibold text-slate-900 dark:text-white">Note</dt>
                        <dd className="text-slate-700 dark:text-slate-300">{study.dateNote}</dd>
                      </div>
                    ) : null}
                  </dl>
                  <p className="mt-5 text-sm">
                    <Link href={study.route} className={linkCls}>
                      {`Read the study: ${study.title}`}
                    </Link>
                  </p>
                </article>
              ))}
            </div>
          </section>

          {/* What others published */}
          <section id="published-elsewhere" aria-labelledby="published-elsewhere-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="published-elsewhere-heading" eyebrow="Not our measurements" title={`What others published in ${REVIEW_YEAR}`}>
              <p>
                These figures belong to the organisations named. We repeat them only as our own pages already hold
                them, with the publisher linked. They use different samples and methods from our studies and from
                each other.
              </p>
            </SectionHead>
            <div tabIndex={0} role="region" aria-label={`Figures published by others in ${REVIEW_YEAR}, as held on our pages`} className={`${regionCls} mt-10`}>
              <table className="w-full min-w-[44rem] border-collapse text-sm">
                <caption className="sr-only">{`Figures published by others in ${REVIEW_YEAR}, as held on our pages`}</caption>
                <thead>
                  <tr>
                    {["Published work", "Figure", "Where we hold it"].map((heading) => (
                      <th key={heading} scope="col" className={thCls}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-300">
                  {PUBLISHED_ELSEWHERE.map((row) => (
                    <tr key={row.key} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800/70">
                      <th scope="row" className="px-4 py-3 text-left font-medium text-slate-900 dark:text-white">
                        <a href={row.workHref} className={linkCls}>{row.work}</a>{" "}
                        {row.webaim ? <span className="mt-1 block text-xs font-normal text-slate-600 dark:text-slate-400">© WebAIM</span> : null}
                      </th>
                      <td className="px-4 py-3 leading-6">
                        <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">{row.value}</span>{" "}
                        {row.text}
                        {row.note ? <span className="mt-1 block text-slate-600 dark:text-slate-400">{row.note}</span> : null}
                      </td>
                      <td className="px-4 py-3 leading-6">
                        <Link href={row.ourPage.href} className={linkCls}>{row.ourPage.label}</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasWebaimRows ? (
              <p className="mt-4 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                The WebAIM figures above are © WebAIM. They are reproduced at no cost, with full credit and a link to
                webaim.org, under the{" "}
                <a href={WEBAIM_NOTICE.url} className={linkCls}>WebAIM copyright and terms of use</a>.
              </p>
            ) : null}
          </section>

          {/* Timeline */}
          <section id="timeline" aria-labelledby="timeline-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="timeline-heading" eyebrow="Law and standards" title={`The law and standards in ${REVIEW_YEAR}`}>
              <p>
                {`${TIMELINE.length} dated events from the files behind our deadline calendar, our ADA Title II hub, our lawsuit tracker and our European Accessibility Act tracker. Each row keeps the wording and the source its file records. This is what our files hold, not a complete record of the year, and it is not legal advice.`}
              </p>
            </SectionHead>
            <div tabIndex={0} role="region" aria-label={`Dated law and standards events in ${REVIEW_YEAR}`} className={`${regionCls} mt-10`}>
              <table className="w-full min-w-[52rem] border-collapse text-sm">
                <caption className="sr-only">{`Dated law and standards events in ${REVIEW_YEAR}, oldest first`}</caption>
                <thead>
                  <tr>
                    {["Date", "What happened", "Where", "Source"].map((heading) => (
                      <th key={heading} scope="col" className={thCls}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-300">
                  {TIMELINE.map((entry) => (
                    <tr key={entry.key} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800/70">
                      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-900 dark:text-white">
                        <DateText iso={entry.iso} />
                      </th>
                      <td className="px-4 py-3 leading-6">
                        <span className="font-medium text-slate-900 dark:text-white">{entry.title}</span>
                        {entry.detail ? <span className="mt-1 block">{entry.detail}</span> : null}
                        {entry.related ? (
                          <span className="mt-1 block">
                            <Link href={entry.related.href} className={linkCls}>{entry.related.label}</Link>
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 leading-6">{entry.where}</td>
                      <td className="px-4 py-3 leading-6">
                        <SourceLink href={entry.sourceHref}>{entry.sourceLabel}</SourceLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="mt-14 text-xl font-semibold text-slate-900 dark:text-white">Where open questions stood</h3>
            <p className="mt-2 max-w-3xl leading-7 text-slate-700 dark:text-slate-300">
              These statuses can change. Each is shown as its file records it, with the date that file was last
              checked. Read the linked page for the current position.
            </p>
            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <div className={card}>
                <h4 className="text-lg font-semibold text-slate-900 dark:text-white">EN 301 549 V4.1.1 and the Official Journal</h4>
                <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{STATUS.en301549.sentence}</p>
                <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{STATUS.en301549.effect}</p>
                <p className="mt-4 text-sm">
                  <Link href="/compliance/en-301-549-v4" className={linkCls}>EN 301 549 V4.1.1, clause by clause</Link>
                </p>
              </div>
              <div className={card}>
                <h4 className="text-lg font-semibold text-slate-900 dark:text-white">The ADA Title II web rule</h4>
                {STATUS.titleII.title && STATUS.titleII.detail ? (
                  <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    <Strong>{`${STATUS.titleII.title}.`}</Strong> {STATUS.titleII.detail}
                  </p>
                ) : null}
                <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {TITLE_II_UPCOMING.map((event) => (
                    <li key={event.iso}>
                      <Strong><DateText iso={event.iso} /></Strong>
                      {`: ${event.title}. ${event.detail}`}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{`Reviewed ${STATUS.titleII.reviewedOn}.`}</p>
                <p className="mt-4 text-sm">
                  <Link href={STATUS.titleII.route} className={linkCls}>ADA Title II hub and deadline checker</Link>
                </p>
              </div>
              <div className={card}>
                <h4 className="text-lg font-semibold text-slate-900 dark:text-white">National measures for the European Accessibility Act</h4>
                <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  <Strong>{STATUS.eaaTransposition.measures}</Strong>
                  {` national measures communicated by ${STATUS.eaaTransposition.memberStates} Member States, as listed on `}
                  <a href={STATUS.eaaTransposition.sourceUrl} className={linkCls}>EUR-Lex</a>
                  {" on "}
                  <DateText iso={STATUS.eaaTransposition.asOfIso} />.
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{STATUS.eaaTransposition.caveat}</p>
                <p className="mt-4 text-sm">
                  <Link href="/research/european-accessibility-act" className={linkCls}>European Accessibility Act tracker</Link>
                </p>
              </div>
            </div>

            <div className="mt-10 max-w-3xl space-y-4 leading-7 text-slate-700 dark:text-slate-300">
              <p>
                Court orders, regulator findings and Commission steps under the European Accessibility Act are not in
                the table above. They are traced to their sources in the{" "}
                <Link href="/research/eaa-penalties#actions" className={linkCls}>actions section of the EAA penalties register</Link>.
              </p>
              <p>
                {`Our `}
                <Link href="/research/accessibility-laws" className={linkCls}>accessibility laws tracker</Link>
                {` holds ${STATUS.lawsTracker.laws} laws across ${STATUS.lawsTracker.jurisdictions} jurisdictions. Of those rows, ${STATUS.lawsTracker.enactedInYear} carry ${REVIEW_YEAR} as the year of enactment.`}
              </p>
              {CASE_STUDIES_PUBLISHED.length > 0 ? (
                <p>
                  {`We also published ${CASE_STUDIES_PUBLISHED.length} `}
                  <Link href="/cases" className={linkCls}>case studies</Link>
                  {` in ${REVIEW_YEAR}. The decisions they cover date from ${Math.min(...caseYears)} to ${Math.max(...caseYears)}: `}
                  {CASE_STUDIES_PUBLISHED.map((study, index) => (
                    <span key={study.slug}>
                      {index > 0 ? ", " : ""}
                      <Link href={`/cases/${study.slug}`} className={linkCls}>{study.shortTitle}</Link>
                    </span>
                  ))}
                  .
                </p>
              ) : null}
            </div>
          </section>

          {/* Corrections */}
          <section id="corrections" aria-labelledby="corrections-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="corrections-heading" eyebrow="Our own errors" title="What we corrected">
              <p>
                {`We logged `}
                <Strong>{`${CORRECTIONS.count} corrections`}</Strong>
                {` on ${CORRECTIONS.pages} pages in ${REVIEW_YEAR}.`}
                {CORRECTIONS.firstIso && CORRECTIONS.lastIso ? (
                  <>
                    {` They were made on ${CORRECTIONS.days} days between `}
                    <DateText iso={CORRECTIONS.firstIso} />
                    {" and "}
                    <DateText iso={CORRECTIONS.lastIso} />.
                  </>
                ) : null}
              </p>
              {CORRECTIONS.logStartIso ? (
                <p>
                  The public log starts on <DateText iso={CORRECTIONS.logStartIso} />, so the count covers only the
                  part of the year after that date. Each entry says what the page said and what it says now. Read them
                  in the <Link href="/corrections-policy#corrections-log" className={linkCls}>corrections log</Link>.
                </p>
              ) : null}
            </SectionHead>
          </section>

          {/* Next year */}
          <section id="next-year" aria-labelledby="next-year-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="next-year-heading" eyebrow="Looking ahead" title={`Dated for ${NEXT_YEAR}`}>
              <p>
                {`${DEADLINES_NEXT_YEAR_SUMMARY.count} dates in ${NEXT_YEAR} from our `}
                <Link href="/compliance/deadlines" className={linkCls}>compliance deadlines calendar</Link>
                {`, in date order. ${DEADLINES_NEXT_YEAR_SUMMARY.challenged} rest on rules that are being challenged in court, and ${DEADLINES_NEXT_YEAR_SUMMARY.computed} are worked out from a cycle the law sets and are not printed in the law itself. The calendar file was last reviewed on ${DEADLINES_NEXT_YEAR_SUMMARY.reviewedOn}. This is not legal advice: check the source and ask a lawyer how a date applies to you.`}
              </p>
            </SectionHead>
            <div tabIndex={0} role="region" aria-label={`Accessibility dates set for ${NEXT_YEAR}`} className={`${regionCls} mt-10`}>
              <table className="w-full min-w-[56rem] border-collapse text-sm">
                <caption className="sr-only">{`Accessibility dates set for ${NEXT_YEAR}, in date order`}</caption>
                <thead>
                  <tr>
                    {["Date", "What is dated", "Where", "Status"].map((heading) => (
                      <th key={heading} scope="col" className={thCls}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-300">
                  {DEADLINES_NEXT_YEAR.map((row) => (
                    <tr key={row.id} className="border-b border-slate-100 align-top last:border-0 dark:border-slate-800/70">
                      <th scope="row" className="whitespace-nowrap px-4 py-3 text-left font-medium text-slate-900 dark:text-white">
                        {row.dateApprox ? "About " : ""}
                        <DateText iso={row.date} />
                      </th>
                      <td className="px-4 py-3 leading-6">
                        <Link href={`/compliance/deadlines#${row.id}`} className={linkCls}>{row.title}</Link>
                        <span className="mt-1 block">{row.description}</span>
                        {row.cadence ? <span className="mt-1 block text-slate-600 dark:text-slate-400">{`Cycle: ${row.cadence}`}</span> : null}
                        {row.note ? <span className="mt-1 block text-slate-600 dark:text-slate-400">{row.note}</span> : null}
                      </td>
                      <td className="px-4 py-3 leading-6">{row.jurisdiction}</td>
                      <td className="px-4 py-3 leading-6">
                        {DEADLINE_STATUS_META[row.status].label}
                        {row.challenged ? <span className="mt-1 block font-medium text-slate-900 dark:text-white">Challenged in court</span> : null}
                        <span className="mt-1 block">
                          <a href={row.sourceUrl} className={linkCls}>{row.sourceLabel}</a>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Method */}
          <section id="method" aria-labelledby="method-heading" className="scroll-mt-28 pt-20">
            <SectionHead id="method-heading" eyebrow="Method" title="Method and limits" />
            <ul className="mt-6 max-w-3xl list-disc space-y-3 pl-5 leading-7 text-slate-700 dark:text-slate-300">
              <li>
                <Strong>This page restates; it does not measure.</Strong> Every figure comes from a study or register
                already published on this site, and is read from the same data file as the page it links to. If a
                study is corrected, the figure here changes with it.
              </li>
              <li>
                <Strong>The studies cannot be compared with each other.</Strong> Each has its own sample, its own
                method and its own date. A share of government PDFs, a share of online shops and a share of seeded
                defects measure different things. This page gives no combined score, no ranking across studies and
                no average.
              </li>
              <li>
                <Strong>Automated results are a floor.</Strong> Most of the measurements rely on automated checks,
                which find only part of what WCAG covers. A page that passes them can still shut people out, and none
                of these studies is a conformance audit of any organisation.
              </li>
              <li>
                <Strong>Each measurement is a snapshot.</Strong> Websites and documents change. The date on each
                block is the day of measurement, not today.
              </li>
              <li>
                <Strong>We restate part of one study.</Strong> From the accessibility statements study this page
                carries the UK council sample only.
              </li>
              <li>
                <Strong>The timeline shows what our files hold.</Strong>{" "}
                {`Dates and labels are taken from the files behind the pages linked in each row. Every date in the timeline and in the ${NEXT_YEAR} table was checked again against the law, rule, court document or publisher's page it comes from on `}
                <DateText iso={SOURCES_REREAD_ISO} />
                {`. Left out of the timeline are ${leftOutOfTimeline} dated rows of our deadlines file: rows the file marks as not re-confirmed (${TIMELINE_LEFT_OUT.unverified}), dates that were expectations and not events (${TIMELINE_LEFT_OUT.expected}), and rows whose source could not be opened that day (${TIMELINE_LEFT_OUT.notReread}).`}
              </li>
              <li>
                <Strong>Statuses carry their own dates.</Strong> Where something could have changed since a file was
                last checked, such as a pending court case or a standard waiting for citation, the text says when it
                was checked. Nothing on this page is legal advice.
              </li>
              <li>
                <Strong>Figures from other publishers</Strong> appear only where our own pages already hold them with
                a source, and stay credited to the publisher.
              </li>
              <li>
                Found an error? Tell us through the{" "}
                <Link href="/contact" className={linkCls}>contact page</Link>. Our{" "}
                <Link href="/corrections-policy" className={linkCls}>corrections policy</Link> says what happens next.
              </li>
            </ul>
          </section>

          <NextStep
            source="research_year_in_review"
            className="mt-20 max-w-4xl"
            heading="Check a page of your own"
            body="Paste the address of a live page to see which WCAG failures an automated scan finds on it. As the studies above show, automated checks cover only part of WCAG, so read a clean result as a starting point."
            link={{
              label: "Compliance deadlines calendar",
              href: "/compliance/deadlines",
              description: "Every dated accessibility deadline we track, with its source, its status and a calendar feed.",
            }}
          />

          <div className="pt-16">
            <RelatedContent
              content={`accessibility research ${REVIEW_YEAR} statistics studies WCAG law deadlines year in review`}
              title="Related reading"
              maxItems={4}
              showDescriptions
              excludeUrl={ROUTE}
            />
          </div>
        </div>
      </article>
    </>
  )
}
