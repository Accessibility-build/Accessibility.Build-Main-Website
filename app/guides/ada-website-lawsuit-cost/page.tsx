import type { Metadata } from "next"
import Link from "next/link"
import {
  ArticleStructuredData,
  FAQStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { SourcesList } from "@/components/compliance/sources-list"
import { keyRulings, lawsuitSummary, settlementData, topStates } from "@/lib/data/lawsuit-statistics"
import { AUDIT_MARKET_PRICE, US_DISABILITY } from "@/lib/data/site-facts"
import { SHARED_SOURCES, lawSource, rulingSource, siteSource, type PageSource } from "@/lib/data/sources"
import { serviceStartingPrices } from "@/lib/service-pricing"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"

// Figures in the prose are read from the lawsuit tracker's data
// (lib/data/lawsuit-statistics.ts) so they match the table on this page.
// The Fashion Nova figure is a PROPOSED class settlement that the court has not
// approved: never write that the case "settled for" it.

/** Fails the build, instead of printing a stale page, if a row this page reads is removed. */
function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(`ada-website-lawsuit-cost: ${what} is missing from the data files`)
  }
  return value
}

const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`

const costRow = (category: string) =>
  required(
    settlementData.find((row) => row.category === category),
    `the "${category}" row in settlementData`,
  )

const demandLetter = costRow("Demand Letter Settlement")
const outOfCourt = costRow("Out-of-Court Settlement")
const defense = costRow("Legal Defense (No Damages)")

/** "$5.15 million", the proposed Fashion Nova class settlement. */
const fashionNovaProposed = `$${(lawsuitSummary.largestSettlement2025 / 1_000_000).toFixed(2)} million`
/** 46 */
const repeatShare = lawsuitSummary.repeatDefendantFederalShare2025
/** 36 */
const largeCompanyShare = lawsuitSummary.companiesOver25MRevenueShare2025
/** "$950", the site's own starting audit price. */
const ownAuditFrom = usd(serviceStartingPrices.audits)

const stateCount = (abbreviation: string) =>
  required(
    topStates.find((state) => state.abbreviation === abbreviation),
    `the ${abbreviation} row in topStates`,
  ).count.toLocaleString("en-US")

const ftcOrder = required(
  keyRulings.find((ruling) => ruling.caseName.includes("accessiBe")),
  "the accessiBe entry in keyRulings",
)
/** "22 April 2025" */
const ftcOrderDate = new Date(`${ftcOrder.date}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const pageSources: PageSource[] = [
  SHARED_SOURCES.lawsuitTracker,
  siteSource("/research/web-accessibility-statistics", "Web accessibility statistics, with a source for each figure (Accessibility.build)"),
  SHARED_SOURCES.seyfarth2025,
  lawSource("ada-title-iii", "ADA.gov, introduction to the ADA"),
  lawSource("california-unruh", "California Civil Code section 51, Unruh Civil Rights Act (leginfo)"),
  rulingSource("Fashion Nova", "Alcazar v. Fashion Nova settlement website"),
  rulingSource("accessiBe", "Federal Trade Commission, final order against accessiBe (22 April 2025)"),
  SHARED_SOURCES.usableNetMidYear2026,
  SHARED_SOURCES.cdcDisabilityData,
  SHARED_SOURCES.auditCostGuide,
]

export const metadata: Metadata = {
  title: "How Much Does an ADA Website Lawsuit Cost? (2026 Data)",
  description:
    clampDescription("A data-backed breakdown of what a web accessibility lawsuit actually costs in 2026 — demand-letter settlements ($1K–$25K), out-of-court settlements (~$30K), court judgments (~$85K), class actions (into the millions), and legal-defense fees. Plus how to cut your risk for a fraction of the price."),
  keywords: [
    "ADA website lawsuit cost",
    "accessibility lawsuit settlement amount",
    "how much does an ADA lawsuit cost",
    "web accessibility settlement cost",
    "ADA demand letter cost",
    "accessibility lawsuit defense cost",
    "average ADA settlement",
    "website accessibility lawsuit damages",
    "ADA compliance cost vs lawsuit",
  ],
  alternates: {
    canonical: "https://accessibility.build/guides/ada-website-lawsuit-cost",
  },
  openGraph: {
    title: "How Much Does an ADA Website Lawsuit Cost? (2026 Data)",
    description:
      "Demand letters, settlements, judgments, and class actions — what a web accessibility lawsuit really costs in 2026, and how to cut your risk for far less.",
    url: "https://accessibility.build/guides/ada-website-lawsuit-cost",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "The cost of an ADA website accessibility lawsuit in 2026",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How Much Does an ADA Website Lawsuit Cost? (2026 Data)",
    description:
      "From $1K demand letters to multimillion-dollar class actions — the real cost of a web accessibility lawsuit, and how to spend far less avoiding one.",
  },
}

const faqs = [
  {
    question: "What is the average cost of an ADA website lawsuit?",
    answer: `In our lawsuit tracker's cost table, out-of-court settlements average about ${usd(outOfCourt.averageCost)}, within a range of ${usd(outOfCourt.range.min)} to ${usd(outOfCourt.range.max)}. Demand letters that never reach court resolve for ${usd(demandLetter.range.min)} to ${usd(demandLetter.range.max)}. Class actions are far larger: in 2025 Fashion Nova agreed to a proposed ${fashionNovaProposed} class settlement, which the court has not approved. Winning costs money too: defending a case with no damages award runs ${usd(defense.range.min)} to ${usd(defense.range.max)} in legal fees.`,
  },
  {
    question: "Do I have to pay damages under the ADA?",
    answer:
      "Under federal ADA Title III, private plaintiffs cannot recover money damages. They can get injunctive relief (an order to fix the site) plus their attorney's fees and costs. The money in most settlements is really the plaintiff's legal fees and a negotiated payment to make the case go away. Damages enter the picture through state laws: California's Unruh Act sets a minimum of $4,000 per violation, and New York's human rights laws allow compensatory and punitive damages, which is why cases linked to California and New York cost more.",
  },
  {
    question: "How much does it cost to just defend and win?",
    answer:
      "Even a meritless case is expensive to fight. Retaining counsel, responding to the complaint, and negotiating typically costs $5,000 to $125,000 depending on how far the case goes. Because that defense cost often exceeds a quick settlement, many defendants settle even when they believe they would win — which is exactly what plaintiff's firms count on. The only durable way out is to remediate the site so future plaintiffs have nothing to allege.",
  },
  {
    question: "Is it cheaper to fix my site or risk a lawsuit?",
    answer: `Usually fixing it. Published audit prices run from ${AUDIT_MARKET_PRICE.smallSiteRange} for a small business site, and an audit plus remediation removes the barriers a claim would rest on. A settlement pays to end one case and leaves the site as it was. In 2025, ${repeatShare}% of federal website cases were filed against a company that had already been sued at least once, so paying a settlement without fixing the site can mean paying again.`,
  },
  {
    question: "What drives the price of a settlement up or down?",
    answer: `Key factors: whether a state law with damages (California, New York) applies; whether it is a single plaintiff or a class action; the size of the business (in 2025, ${largeCompanyShare}% of sued companies had revenue over $25 million); whether you have a prior lawsuit on record; how serious and well documented the barriers are; and how quickly you engage counsel and show a remediation plan.`,
  },
]

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "ADA Website Lawsuit Cost",
    url: "https://accessibility.build/guides/ada-website-lawsuit-cost",
  },
]

function formatUSD(value: number): string {
  if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`
  if (value >= 1000) return `$${(value / 1000).toLocaleString()}K`
  return `$${value.toLocaleString()}`
}

export default function ADALawsuitCostPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ArticleStructuredData
        headline="How Much Does an ADA Website Lawsuit Cost? (2026 Settlement & Defense Data)"
        description="A data-backed breakdown of web accessibility lawsuit costs in 2026 — demand letters, settlements, judgments, class actions, and defense fees — and how proactive WCAG remediation costs far less."
        author={{
          name: "Accessibility.build Editorial",
          url: "https://accessibility.build/about",
        }}
        publisher={{
          name: "Accessibility.build",
          logo: "https://accessibility.build/android-chrome-512x512.png",
        }}
        datePublished="2026-07-09"
        dateModified={getRouteDate("/guides/ada-website-lawsuit-cost") ?? "2026-07-09"}
        image="https://accessibility.build/og-image.png"
        url="https://accessibility.build/guides/ada-website-lawsuit-cost"
        wordCount={2000}
        keywords={[
          "ADA website lawsuit cost",
          "accessibility lawsuit settlement amount",
          "web accessibility settlement cost",
          "accessibility lawsuit defense cost",
        ]}
      />
      <FAQStructuredData faqs={faqs} />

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
                    ADA Website Lawsuit Cost
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <header className="mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-xs font-semibold uppercase tracking-wide mb-5">
              <span aria-hidden="true">●</span>
              Guide
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
              How Much Does an ADA Website Lawsuit Actually Cost?
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              Anywhere from a {usd(demandLetter.range.min)} demand letter to a
              multimillion-dollar class case, such as the proposed{" "}
              {fashionNovaProposed} Fashion Nova settlement, which the court
              has not approved. Out-of-court settlements in our tracker average
              about {usd(outOfCourt.averageCost)}. Below is the full range by
              resolution type, what drives the number up or down, and why
              fixing the site first usually costs less.
            </p>
            <p className="mt-4 text-base text-slate-600 dark:text-slate-300">
              Already holding a letter?{" "}
              <Link href="/guides/ada-demand-letter" className="font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300">
                Here is what to do in the first 72 hours
              </Link>
              .
            </p>
            <PageByline route="/guides/ada-website-lawsuit-cost" variant="hero" />
          </header>

          <section className="mb-12">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
              Cost by resolution type (2026)
            </h2>
            <div tabIndex={0} role="region" aria-label="Cost by resolution type (2026)" className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800">
                  <tr>
                    <th scope="col" className="text-left p-4 font-semibold">Resolution type</th>
                    <th scope="col" className="text-right p-4 font-semibold">Average</th>
                    <th scope="col" className="text-right p-4 font-semibold">Typical range</th>
                  </tr>
                </thead>
                <tbody>
                  {settlementData.map((row) => (
                    <tr key={row.category} className="border-t border-slate-200 dark:border-slate-800">
                      <th scope="row" className="text-left p-4 font-medium text-slate-900 dark:text-white">
                        {row.category}
                      </th>
                      <td className="p-4 text-right tabular-nums text-slate-900 dark:text-white font-semibold">
                        {formatUSD(row.averageCost)}
                      </td>
                      <td className="p-4 text-right tabular-nums text-slate-500 dark:text-slate-400">
                        {formatUSD(row.range.min)} – {formatUSD(row.range.max)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
              Source: Accessibility.build{" "}
              <Link href="/research/accessibility-lawsuits" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                Lawsuit Tracker
              </Link>
              , from public court records and legal-industry reports. Figures are
              indicative ranges, not legal advice.
            </p>
          </section>

          <section className="prose prose-slate dark:prose-invert max-w-none mb-12">
            <h2>The counter-intuitive part: the ADA has no damages</h2>
            <p>
              Here is what surprises most business owners. Under federal ADA
              Title III, a private plaintiff <strong>cannot win money
              damages</strong>{" "}— the statute only lets a court order you to fix
              the website and pay the plaintiff&apos;s attorney&apos;s fees. So
              where does the money in a &ldquo;settlement&rdquo; come from? Two
              places:
            </p>
            <ol>
              <li>
                <strong>Attorney&apos;s fees.</strong>{" "}The plaintiff&apos;s
                lawyer is entitled to reasonable fees, and a negotiated payment
                to resolve those fees is the bulk of most settlements.
              </li>
              <li>
                <strong>State statutory damages.</strong>{" "}This is the real
                multiplier. California&apos;s Unruh Civil Rights Act treats an
                ADA violation as an automatic state violation carrying{" "}
                <strong>$4,000 minimum per violation</strong>, with no need to
                prove actual harm. New York and a handful of other states have
                their own damages regimes. This is why a case tied to
                California or New York routinely costs several times more than
                the same barriers would in a state without such a law.
              </li>
            </ol>

            <h2>What pushes your number up</h2>
            <ul>
              <li>
                <strong>A state law with damages.</strong> California (Unruh)
                and New York add damages that the federal ADA does not. In
                2025 most federal website filings were in New York (
                {stateCount("NY")}), Florida ({stateCount("FL")}) and Illinois
                ({stateCount("IL")}), with {stateCount("CA")} in California
                federal courts, by{" "}
                <a href={SHARED_SOURCES.seyfarth2025.href}>Seyfarth Shaw&apos;s count</a>.
              </li>
              <li>
                <strong>Class-action structure.</strong> A single plaintiff
                recovers their own fees and, in California, their own
                statutory damages. A class multiplies statutory damages across
                its members. The largest 2025 figure in our tracker is the{" "}
                <Link href="/guides/fashion-nova-accessibility-settlement">
                  proposed {fashionNovaProposed} Fashion Nova settlement
                </Link>
                , which the court has not approved.
              </li>
              <li>
                <strong>Company size.</strong> In 2025, {largeCompanyShare}% of
                sued companies had revenue over $25 million.
              </li>
              <li>
                <strong>A prior lawsuit on record.</strong>{" "}In 2025,{" "}
                {repeatShare}% of federal website cases were filed against a
                company that had already been sued at least once.
              </li>
              <li>
                <strong>Egregious, well-documented barriers.</strong> A broken
                checkout or an inaccessible core flow is worth more to a
                plaintiff than a cosmetic issue on a rarely visited page.
              </li>
            </ul>

            <h2>What brings it down</h2>
            <ul>
              <li>
                <strong>A visible, in-progress accessibility program.</strong>{" "}
                Audit records, a remediation backlog, and a published{" "}
                accessibility statement signal good faith and weaken a
                plaintiff&apos;s leverage.
              </li>
              <li>
                <strong>Fast engagement.</strong> Responding quickly and
                credibly, with a remediation timeline, often resolves a case
                before fees balloon.
              </li>
              <li>
                <strong>Actually fixing the site.</strong> The single most
                effective cost control, because it removes the basis for the
                next claim.
              </li>
            </ul>

            <div className="not-prose rounded-xl border-2 border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-6 my-8">
              <p className="text-sm font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-200 mb-3">
                The math usually favors fixing the site
              </p>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                An out-of-court settlement averages about{" "}
                {usd(outOfCourt.averageCost)} in our tracker and does not fix
                your site. An audit and remediation removes the barriers a
                claim rests on, and it opens the site to the{" "}
                {US_DISABILITY.percentLabel} of US adults, about{" "}
                {US_DISABILITY.adultsLabel} people, who report a disability (
                <Link href={US_DISABILITY.sourceRoute} className="font-semibold text-emerald-900 underline underline-offset-2 dark:text-emerald-200">
                  disability statistics
                </Link>
                ). With {repeatShare}% of 2025 federal website cases filed
                against a company that had been sued before, settling without
                fixing the site can mean paying twice.
              </p>
              <p className="mt-4 text-slate-800 dark:text-slate-200 leading-relaxed">
                Published audit prices run from about{" "}
                {AUDIT_MARKET_PRICE.smallSiteRange} for a small site (see{" "}
                <Link href={AUDIT_MARKET_PRICE.sourceRoute} className="font-semibold text-emerald-900 underline underline-offset-2 dark:text-emerald-200">
                  what an accessibility audit costs
                </Link>
                ); our fixed-price WCAG 2.2 AA audits start at {ownAuditFrom}.{" "}
                <Link href="/contact?service=audit" className="font-semibold text-emerald-900 underline underline-offset-2 dark:text-emerald-200">
                  Get a fixed audit quote
                </Link>
                .
              </p>
            </div>

            <h2>Don&apos;t forget the overlay trap</h2>
            <p>
              Businesses often buy an accessibility overlay widget expecting it
              to cap this risk. It does not. UsableNet&apos;s{" "}
              <a href={SHARED_SOURCES.usableNetMidYear2026.href}>mid-year 2026 report</a>{" "}
              found that roughly 20% of sued companies were running an
              accessibility widget or overlay, and on {ftcOrderDate} the
              Federal Trade Commission approved a{" "}
              <a href={ftcOrder.sourceUrl}>final order</a> requiring the
              overlay vendor accessiBe to pay $1 million over claims that its
              AI tool could make any website WCAG compliant. A widget
              subscription is a cost on top of the risk, not a cap on it. See{" "}
              <Link href="/guides/accessibility-overlays">
                why overlays fail
              </Link>
              .
            </p>
          </section>

          <section className="mb-16">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Put real numbers on your own risk
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                Estimate your lawsuit exposure and the ROI of fixing it before
                you spend a dollar on defense.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/tools/accessibility-roi-calculator"
                  className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  ROI Calculator
                </Link>
                <Link
                  href="/services/accessibility-audits"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Fixed-Price Audits from {ownAuditFrom}
                </Link>
                <Link
                  href="/tools/url-accessibility-auditor"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Scan Your Site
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

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Frequently asked questions
            </h2>
            <div className="space-y-4">
              {faqs.map((faq) => (
                <details
                  key={faq.question}
                  className="group rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6"
                >
                  <summary className="cursor-pointer text-lg font-semibold text-slate-900 dark:text-white list-none flex justify-between items-start gap-4">
                    <span>{faq.question}</span>
                    <span aria-hidden="true" className="text-slate-400 group-open:rotate-180 transition-transform flex-shrink-0">
                      ▾
                    </span>
                  </summary>
                  <p className="mt-4 text-slate-600 dark:text-slate-300 leading-relaxed">
                    {faq.answer}
                  </p>
                </details>
              ))}
            </div>
          </section>

          <SourcesList
            sources={pageSources}
            className="mb-12"
            intro="Cost ranges are the lawsuit tracker's and are indicative. Filing counts are Seyfarth Shaw's federal series. This page is general information, not legal advice."
          />
        </article>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <RelatedContent excludeUrl="/guides/ada-website-lawsuit-cost"
            content="accessibility lawsuit settlement cost ADA compliance ROI audit litigation Unruh Act remediation"
            maxItems={6}
          />
        </section>
      </div>
    </>
  )
}
