import type { Metadata } from "next"
import Link from "next/link"
import {
  ArticleStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/structured-data"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { SourcesList } from "@/components/compliance/sources-list"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { DATES, EXCEPTIONS, RULE_STATUS, WHAT_COULD_CHANGE } from "@/lib/title-ii/data"
import { wcagCriteria } from "@/lib/wcag-data"
import { keyRulings, may2026RegulatorySnapshot } from "@/lib/data/lawsuit-statistics"
import { FEDERAL_WEBSITE_LAWSUITS, US_DISABILITY } from "@/lib/data/site-facts"
import { SHARED_SOURCES, deadlineSource, lawSource, rulingSource } from "@/lib/data/sources"

// Every date and docket fact on this page is read from a data file, so the page
// follows the Title II hub and the lawsuit tracker when they are restamped:
// - compliance dates, the rule timeline and "what could change": lib/title-ii/data.ts
// - the current state of NFB v. DOJ: the NFB entry in keyRulings
//   (lib/data/lawsuit-statistics.ts), which is re-verified more often than the hub
// Do not retype a date or a docket entry into the copy below.

const ROUTE = "/guides/doj-title-ii-deadline-extension"
const PAGE_URL = `https://accessibility.build${ROUTE}`

const pageTitle = "DOJ Title II Deadline Extension: Dates and Court Status"
const pageDescription = `DOJ's April 2026 interim rule moved the ADA Title II web deadlines to ${DATES.large.label} and ${DATES.small.label}. What changed and where NFB v. DOJ stands.`

// The dates in the 2024 rule, before the interim final rule. Source: the first
// RULE_STATUS entry in lib/title-ii/data.ts ("The original dates were 24 April
// 2026 and 26 April 2027").
const ORIGINAL_DATES = { large: "24 April 2026", small: "26 April 2027" } as const

function requireRuling(nameIncludes: string) {
  const ruling = keyRulings.find((entry) => entry.caseName.includes(nameIncludes))
  if (!ruling) {
    throw new Error(`doj-title-ii-deadline-extension: no "${nameIncludes}" entry in keyRulings`)
  }
  return ruling
}

const nfbCase = requireRuling("NFB challenges")

/** "12 December 2026", the date the lawsuit tracker was last re-verified. */
const trackerCheckedOn = new Date(`${may2026RegulatorySnapshot.asOfDate}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const ruleEvents = RULE_STATUS.filter((event) => event.state === "done")

// Level A and AA success criteria that WCAG 2.2 added, from lib/wcag-data.ts.
const newInWcag22 = wcagCriteria.filter((criterion) => criterion.introduced === "2.2" && criterion.level !== "AAA")

const coloradoSource = lawSource("colorado-hb21-1110", "Colorado HB21-1110, accessibility of online services (Colorado General Assembly)")
const newYorkSource = deadlineSource("ny-stl-103d")
const nfbCoverage = rulingSource("NFB challenges", "Seyfarth Shaw, summary of the NFB complaint (June 2026)")

const pageSources = [
  SHARED_SOURCES.titleIIInterimRule,
  SHARED_SOURCES.titleIIDates,
  SHARED_SOURCES.titleIIExceptions,
  SHARED_SOURCES.titleIIFactSheet,
  SHARED_SOURCES.hhsInterimRule,
  SHARED_SOURCES.hhs8484,
  SHARED_SOURCES.nfbComplaint,
  nfbCoverage,
  SHARED_SOURCES.dojUnifiedAgenda,
  SHARED_SOURCES.seyfarth2025,
  SHARED_SOURCES.cdcDisabilityData,
  coloradoSource,
  newYorkSource,
  SHARED_SOURCES.titleIIHub,
  SHARED_SOURCES.lawsuitTracker,
  SHARED_SOURCES.deadlinesCalendar,
]

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "Title II deadline extension",
    "DOJ Title II extension",
    "ADA Title II deadline 2027",
    "Title II web accessibility deadline",
    "DOJ Interim Final Rule April 2026",
    "ADA web compliance deadline",
    "WCAG 2.1 AA Title II",
    "state local government accessibility deadline",
    "Title II compliance extended",
    "public entity web accessibility deadline",
    "ADA Title II rule extension",
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: PAGE_URL,
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "DOJ Title II deadline extension: the dates and the court challenge",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
  },
}

const faqs = [
  {
    question: "What did the DOJ's interim final rule of 20 April 2026 do?",
    answer: `It moved both compliance dates in the 2024 Title II web rule back by one year. Public entities with a total population of 50,000 or more now have until ${DATES.large.label} (${DATES.large.cite}). Smaller public entities and every special district government have until ${DATES.small.label} (${DATES.small.cite}). The rule took effect on publication. Only the dates changed: the standard, the scope and the exceptions are the same as in 2024.`,
  },
  {
    question: "Did the WCAG 2.1 Level AA standard change?",
    answer:
      "No. The rule still requires WCAG 2.1 Level A and Level AA for web content and mobile apps. Meeting WCAG 2.2 AA also meets 2.1 AA, because 2.2 includes every 2.1 success criterion except 4.1.1, which was removed as obsolete.",
  },
  {
    question: "Could the dates change again?",
    answer: `Yes. The dates rest on an interim final rule that is being challenged in court, and no final rule has followed. This is the entry in our lawsuit tracker, last checked on ${trackerCheckedOn}: ${nfbCase.summary} Both interim rules say each extension is severable, so a ruling could change one date and not the other.`,
  },
  {
    question: "Does the extension apply to private businesses?",
    answer: `No. Title II covers state and local governments. Private businesses fall under Title III of the ADA, which has no web regulation: courts and settlements commonly use WCAG 2.1 AA as the benchmark, but it is not a binding Title III standard. The extension does not pause private Title III litigation. Seyfarth Shaw counted ${FEDERAL_WEBSITE_LAWSUITS.countLabel} federal website accessibility lawsuits in ${FEDERAL_WEBSITE_LAWSUITS.year}, ${FEDERAL_WEBSITE_LAWSUITS.changePercent}% more than the year before.`,
  },
  {
    question: "Does the extension apply to organizations that receive HHS funding?",
    answer: `Not this one. Recipients of HHS funding, such as public health departments and public hospitals, have a separate web and mobile app rule under Section 504 (45 CFR 84.84). HHS moved its own dates on 11 May 2026, to ${DATES.hhsLarge.label} for recipients with 15 or more employees and ${DATES.hhsSmall.label} for smaller recipients. The same lawsuit challenges that extension. A body covered by both rules has to meet each rule's date, so the earlier one sets its plan.`,
  },
  {
    question: "What should public entities do now?",
    answer: `Confirm which date applies to you, keep remediation on its current schedule, and watch the court case. The dates in force are ${DATES.large.label} and ${DATES.small.label}. The National Federation of the Blind has asked the court to restore the 2024 dates, the first of which (${ORIGINAL_DATES.large}) has already passed, so an entity that stopped work would have no slack if the extension were set aside. The ADA Title II hub on this site has a deadline checker and follows the docket.`,
  },
  {
    question: "Do state laws have their own dates?",
    answer:
      "Yes. The interim final rule changed only the federal compliance dates in 28 CFR 35.200(b). State requirements keep their own timelines. For example, Colorado's HB21-1110 has applied to public entities and state agencies since 1 July 2024, and New York State Technology Law 103-d applies to state agency websites created or modified after 1 January 2027. Check the law of your own state.",
  },
]

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "DOJ Title II Deadline Extension",
    url: "https://accessibility.build/guides/doj-title-ii-deadline-extension",
  },
]

export default function TitleIIExtensionPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ArticleStructuredData
        headline={pageTitle}
        description={pageDescription}
        author={{
          name: "Accessibility.build Editorial",
          url: "https://accessibility.build/about",
        }}
        publisher={{
          name: "Accessibility.build",
          logo: "https://accessibility.build/android-chrome-512x512.png",
        }}
        datePublished="2026-05-18"
        dateModified={getRouteDate(ROUTE) ?? "2026-05-18"}
        image="https://accessibility.build/og-image.png"
        url={PAGE_URL}
        wordCount={2400}
        keywords={[
          "Title II deadline extension",
          "DOJ Title II extension",
          "ADA Title II deadline 2027",
          "Title II web accessibility deadline",
        ]}
      />

      <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="hover:text-blue-600 transition-colors">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">/</li>
                <li>
                  <Link href="/guides" className="hover:text-blue-600 transition-colors">
                    Guides
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">/</li>
                <li>
                  <span className="text-slate-900 dark:text-white font-medium">
                    Title II Deadline Extension
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <header className="mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
              The Title II web deadline extension: what changed and where the court challenge stands
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              On 20 April 2026, four days before the first compliance date, the
              U.S. Department of Justice published an interim final rule that
              moved its ADA Title II web and mobile app dates back by one year.
              Larger public entities now have until {DATES.large.label}. Smaller
              entities and special districts have until {DATES.small.label}. The
              standard did not change, and a federal lawsuit asks the court to
              undo the extension. This page sets out what changed, what did
              not, and where that case stands.
            </p>
            <PageByline
              route={ROUTE}
              variant="hero"
              source={{ label: "91 FR 20902, the interim final rule", href: SHARED_SOURCES.titleIIInterimRule.href }}
            />
          </header>

          <section
            aria-labelledby="dates-in-force-heading"
            className="mb-10 rounded-xl border-2 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6"
          >
            <h2
              id="dates-in-force-heading"
              className="text-sm font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200 mb-3"
            >
              The dates in force
            </h2>
            <p className="text-lg text-slate-900 dark:text-white leading-relaxed mb-3">
              <strong>{DATES.large.label}</strong> for public entities with a
              total population of 50,000 or more, and{" "}
              <strong>{DATES.small.label}</strong> for smaller public entities
              and every special district government ({DATES.large.cite} and{" "}
              {DATES.small.cite}).
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
              These are the dates the regulation prints today, and they are the
              dates used across this site, in the{" "}
              <Link href="/compliance/title-ii" className="font-medium underline underline-offset-2 hover:decoration-2">
                ADA Title II hub
              </Link>{" "}
              and the{" "}
              <Link href="/compliance/deadlines" className="font-medium underline underline-offset-2 hover:decoration-2">
                compliance deadlines calendar
              </Link>
              . They rest on an interim rule that is being challenged in
              court, so they could still move.
            </p>
          </section>

          <section className="prose prose-slate dark:prose-invert max-w-none mb-12">
            <h2>What the extension changed</h2>
            <p>
              The 2024 rule added subpart H to 28 CFR part 35 and adopted WCAG
              2.1 Level A and AA as the technical standard for state and local
              government web content and mobile apps, with two compliance
              dates. The{" "}
              <a href={SHARED_SOURCES.titleIIInterimRule.href}>
                interim final rule of 20 April 2026
              </a>{" "}
              took effect on publication and moved both dates back by one
              year. It changed nothing else.
            </p>

            <div className="not-prose rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  ADA Title II web rule compliance dates before and after the interim final rule of 20 April 2026
                </caption>
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th scope="col" className="text-left p-4 font-semibold">
                      Entity
                    </th>
                    <th scope="col" className="text-left p-4 font-semibold">
                      Date in the 2024 rule
                    </th>
                    <th scope="col" className="text-left p-4 font-semibold">
                      Date in force now
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-200 dark:border-slate-800">
                    <th scope="row" className="text-left p-4 font-medium">
                      Public entities other than special districts with a total population of 50,000 or more
                    </th>
                    <td className="p-4 text-slate-600 dark:text-slate-400">
                      {ORIGINAL_DATES.large} (replaced)
                    </td>
                    <td className="p-4 font-semibold text-slate-900 dark:text-white">
                      {DATES.large.label}
                      <span className="block font-normal text-slate-600 dark:text-slate-400">{DATES.large.cite}</span>
                    </td>
                  </tr>
                  <tr className="border-t border-slate-200 dark:border-slate-800">
                    <th scope="row" className="text-left p-4 font-medium">
                      Public entities with a total population under 50,000, and all special district governments
                    </th>
                    <td className="p-4 text-slate-600 dark:text-slate-400">
                      {ORIGINAL_DATES.small} (replaced)
                    </td>
                    <td className="p-4 font-semibold text-slate-900 dark:text-white">
                      {DATES.small.label}
                      <span className="block font-normal text-slate-600 dark:text-slate-400">{DATES.small.cite}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p>
              Which population figure counts is set by the rule itself (28 CFR
              35.104). To find which date applies to your entity, use the
              deadline checker on the{" "}
              <Link href="/compliance/title-ii">ADA Title II hub</Link>.
            </p>

            <h3>The sequence so far</h3>
            <ul>
              {ruleEvents.map((event) => (
                <li key={`${event.iso}-${event.title}`}>
                  <strong>{event.label}.</strong> {event.title}. {event.detail}
                  {event.source ? (
                    <>
                      {" "}
                      (<a href={event.source.href}>{event.source.label}</a>)
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
            <h2>What the extension did not change</h2>
            <ul>
              <li>
                <strong>The standard is still WCAG 2.1 Level A and AA.</strong>{" "}
                The interim rule did not adopt WCAG 2.2. Meeting WCAG 2.2 AA
                also meets 2.1 AA, because 2.2 includes every 2.1 success
                criterion except 4.1.1, which was removed as obsolete.
              </li>
              <li>
                <strong>The scope is the same.</strong> The rule covers web
                content and mobile apps that a public entity provides or makes
                available, directly or through contractual, licensing or other
                arrangements.
              </li>
              <li>
                <strong>The five exceptions are the same.</strong> They are in{" "}
                <a href={SHARED_SOURCES.titleIIExceptions.href}>28 CFR 35.201</a>:{" "}
                {EXCEPTIONS.map((exception) => exception.title.charAt(0).toLowerCase() + exception.title.slice(1)).join("; ")}.
                Each one has conditions, which the{" "}
                <Link href="/compliance/title-ii">ADA Title II hub</Link> sets
                out.
              </li>
              <li>
                <strong>Section 504 has its own dates.</strong> Recipients of
                HHS funding are covered by a separate rule, which HHS moved to{" "}
                {DATES.hhsLarge.label} ({DATES.hhsLarge.cite}) and{" "}
                {DATES.hhsSmall.label} ({DATES.hhsSmall.cite}).{" "}
                <Link href="/guides/section-504-web-accessibility-deadline">
                  See the Section 504 guide
                </Link>
                .
              </li>
              <li>
                <strong>State requirements keep their own dates.</strong> The
                interim rule amended only the federal dates. For example,{" "}
                <a href={coloradoSource.href}>Colorado&apos;s HB21-1110</a> has
                applied to public entities and state agencies since 1 July
                2024, and{" "}
                <a href={newYorkSource.href}>New York State Technology Law 103-d</a>{" "}
                applies to state agency websites created or modified after 1
                January 2027.
              </li>
              <li>
                <strong>Private lawsuits are not paused.</strong> Title II
                covers governments. Businesses fall under Title III, which has
                no web regulation, and the extension does not pause Title III
                litigation.{" "}
                <a href={FEDERAL_WEBSITE_LAWSUITS.sourceUrl}>Seyfarth Shaw</a>{" "}
                counted {FEDERAL_WEBSITE_LAWSUITS.countLabel} federal website
                accessibility lawsuits in {FEDERAL_WEBSITE_LAWSUITS.year},{" "}
                {FEDERAL_WEBSITE_LAWSUITS.changePercent}% more than the year
                before. The{" "}
                <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>{" "}
                has the series.
              </li>
            </ul>

            <h2>Where NFB v. DOJ stands</h2>
            <p>
              On 21 May 2026 the National Federation of the Blind sued in the
              U.S. District Court for the District of Maryland to undo both
              the DOJ and the HHS extensions (
              <a href={SHARED_SOURCES.nfbComplaint.href}>complaint</a>). This
              is the entry in our{" "}
              <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>
              , last checked on {trackerCheckedOn}:
            </p>
            <blockquote>
              <p>{nfbCase.summary}</p>
            </blockquote>
            <p>
              This page reads that entry from the tracker, so it changes when
              the tracker is updated. For background on the claims, see{" "}
              <a href={nfbCoverage.href}>Seyfarth Shaw&apos;s summary of the complaint</a>.
            </p>

            <h2>What could change the dates</h2>
            <ul>
              {WHAT_COULD_CHANGE.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}.</strong> {item.text}
                </li>
              ))}
            </ul>
            <p>
              The possible new rule is listed in DOJ&apos;s{" "}
              <a href={SHARED_SOURCES.dojUnifiedAgenda.href}>regulatory agenda entry for RIN 1190-AA82</a>
              , with no date.
            </p>

            <h2>What to do now</h2>
            <ol>
              <li>
                <strong>Confirm your date.</strong> Use the deadline checker
                on the <Link href="/compliance/title-ii">ADA Title II hub</Link>{" "}
                and put the date in front of everyone who publishes content.
              </li>
              <li>
                <strong>Keep remediation on its current schedule.</strong> The
                NFB is asking the court to restore the 2024 dates, and the
                first of those ({ORIGINAL_DATES.large}) has already passed. An
                entity that stopped work when the extension was published
                would have no slack if the court set it aside. The standard is
                the same under either outcome, so work done now is not wasted.
              </li>
              <li>
                <strong>Test against WCAG 2.1 AA at least.</strong> That is
                what the rule requires. Testing against WCAG 2.2 AA covers it
                and adds {newInWcag22.length} Level A and AA success criteria:{" "}
                {newInWcag22.map((criterion, index) => (
                  <span key={criterion.number}>
                    {index > 0 ? ", " : ""}
                    <Link href={`/wcag/${criterion.number.replace(/\./g, "-")}`}>
                      {criterion.number} {criterion.title}
                    </Link>
                  </span>
                ))}
                . The{" "}
                <Link href="/guides/wcag-2-1-vs-2-2">WCAG 2.1 vs 2.2 guide</Link>{" "}
                explains the differences.
              </li>
              <li>
                <strong>Publish an accurate accessibility statement.</strong>{" "}
                The Title II web rule does not require one, but it tells
                people how to report a barrier and get information another
                way. State what conforms, what does not yet, and when you
                expect to fix it. The{" "}
                <Link href="/tools/accessibility-statement-generator">
                  accessibility statement generator
                </Link>{" "}
                drafts one.
              </li>
              <li>
                <strong>Check your documents.</strong> PDFs and office files
                that people still use to apply for or take part in a service
                are covered even if they were posted before your compliance
                date. The hub has a PDF check that runs in your browser.
              </li>
            </ol>

            <h2>Our view</h2>
            <p>
              This section is opinion. The rest of the page reports what the
              rule and the docket say.
            </p>
            <p>
              {US_DISABILITY.sentence} The figure is from our{" "}
              <Link href={US_DISABILITY.sourceRoute}>disability statistics</Link>{" "}
              page. We think a one-year delay published four days before the
              first compliance date was the wrong call for the people who
              depend on accessible government services, and that public
              entities should keep their accessibility work moving whatever
              the court decides.
            </p>
          </section>

          <section className="mb-16">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Tools and guides for the work
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                The dates moved and the standard did not, so the audit and
                remediation work is the same as it was before the extension.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/tools/accessibility-audit-helper"
                  className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  AI Audit Helper
                </Link>
                <Link
                  href="/guides/how-to-audit-website-accessibility"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  WCAG Audit Guide
                </Link>
                <Link
                  href="/guides/section-504-web-accessibility-deadline"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Section 504 Deadline
                </Link>
                <Link
                  href="/research/accessibility-lawsuits"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Lawsuit Tracker
                </Link>
              </div>
            </div>
          </section>

          <FaqSection faqs={faqs} title="Frequently asked questions" className="mb-12" />

          <SourcesList
            sources={pageSources}
            className="mb-12"
            intro={`Compliance dates and the rule timeline follow the ADA Title II hub's data. The state of the court case follows the lawsuit tracker, last checked on ${trackerCheckedOn}.`}
          />

          <section aria-labelledby="kit-heading" className="mt-12 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 id="kit-heading" className="text-xl font-bold text-slate-900 dark:text-white mb-2">Templates for the work ahead</h2>
            <p className="text-slate-700 dark:text-slate-300">
              Our{" "}
              <Link href="/templates/title-ii-compliance-kit" className="text-blue-700 dark:text-blue-300 underline underline-offset-2">
                ADA Title II Web Accessibility Compliance Kit
              </Link>{" "}
              has a policy, accessibility statement, notice and grievance language, procurement clauses, vendor letters and a planning workbook, all written to the current dates.
            </p>
          </section>
        </article>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <RelatedContent excludeUrl="/guides/doj-title-ii-deadline-extension"
            content="ADA Title II Section 504 WCAG 2.1 AA public entity government accessibility deadline lawsuit"
            maxItems={6}
          />
        </section>
      </div>
    </>
  )
}
