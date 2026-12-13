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
import { accessibilityLaws } from "@/lib/data/accessibility-laws"
import {
  keyRulings,
  lawsuitSummary,
  may2026RegulatorySnapshot,
  settlementData,
} from "@/lib/data/lawsuit-statistics"
import { AUDIT_MARKET_PRICE, AUTOMATED_COVERAGE, US_DISABILITY } from "@/lib/data/site-facts"
import { SHARED_SOURCES, lawSource, rulingSource, siteSource, type PageSource } from "@/lib/data/sources"

// This page tracks a case that is not finished. The status, the amount and the
// terms are read from the Fashion Nova entry in keyRulings and from
// lawsuitSummary (lib/data/lawsuit-statistics.ts), so the page follows the
// lawsuit tracker when it is re-verified. Never write "settled for": the
// settlement is proposed, and the court has not approved it. When the court
// rules, update keyRulings and lawsuitSummary first, then the badge, the lead
// paragraph and the "Where the settlement stands" section here.

const ROUTE = "/guides/fashion-nova-accessibility-settlement"
const PAGE_URL = `https://accessibility.build${ROUTE}`

/** Fails the build, instead of printing a stale page, if a row this page reads is removed. */
function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(`fashion-nova-accessibility-settlement: ${what} is missing from the data files`)
  }
  return value
}

const fashionNova = required(
  keyRulings.find((ruling) => ruling.caseName.includes("Fashion Nova")),
  "the Fashion Nova entry in keyRulings",
)

const usd = (amount: number) => `$${amount.toLocaleString("en-US")}`

const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

/** "$5.15 million", from lawsuitSummary.largestSettlement2025. */
const proposedAmount = `$${(lawsuitSummary.largestSettlement2025 / 1_000_000).toFixed(2)} million`
/** "$5.15M" */
const proposedAmountShort = `$${(lawsuitSummary.largestSettlement2025 / 1_000_000).toFixed(2)}M`

/** "12 December 2026", the date the lawsuit tracker was last re-verified. */
const trackerCheckedOn = longDate(may2026RegulatorySnapshot.asOfDate)

// The Justice Department's statement of interest is not in the data file. The
// date, the fee figure and the objections below are as stated, with this press
// release as the source, on /cases/robles-v-dominos ("What has happened since")
// and in the 2 February 2026 entry on /research/web-accessibility-statistics.
// The inaccessible claims website objection is from
// /blog/doj-opposes-website-accessibility-class-settlement-2026.
const DOJ_STATEMENT = {
  /** The date of the Justice Department's announcement, as given on the two pages named above. */
  announcedOn: "2 February 2026",
  feesOpposed: "$2.52 million",
  pressReleaseUrl:
    "https://www.justice.gov/opa/pr/department-justice-opposes-unfair-class-action-settlement-involving-accessibility-website",
  blogRoute: "/blog/doj-opposes-website-accessibility-class-settlement-2026",
} as const

// NFB v. Target: a $6 million fund for California claimants, announced on
// 27 August 2008. Source: /cases/nfb-v-target.
const TARGET_SETTLEMENT = { fund: "$6 million", announced: "August 2008", route: "/cases/nfb-v-target" } as const

const outOfCourt = required(
  settlementData.find((row) => row.category === "Out-of-Court Settlement"),
  "the out-of-court row in settlementData",
)
const unruh = required(
  accessibilityLaws.find((law) => law.id === "california-unruh"),
  "the california-unruh row in accessibilityLaws",
)
const ftcOrder = required(
  keyRulings.find((ruling) => ruling.caseName.includes("accessiBe")),
  "the accessiBe entry in keyRulings",
)
/** "$4,000", the Unruh statutory minimum per violation (Civ. Code 52(a)). */
const unruhMinimum = usd(unruh.penalties.maxFineNumeric)
/** "22 April 2025", the date of the FTC's final order. The $1 million figure is in the same keyRulings entry. */
const ftcOrderDate = longDate(ftcOrder.date)

const pageTitle = `Fashion Nova's Proposed ${proposedAmountShort} Accessibility Settlement`
const pageDescription = `Alcazar v. Fashion Nova is a proposed ${proposedAmount} class settlement that the court has not approved. The Justice Department opposed it in February 2026.`

const pageSources: PageSource[] = [
  rulingSource("Fashion Nova", "Alcazar v. Fashion Nova settlement website"),
  {
    label: "US Department of Justice, statement opposing the proposed class settlement (2 February 2026)",
    href: DOJ_STATEMENT.pressReleaseUrl,
  },
  siteSource(DOJ_STATEMENT.blogRoute, "The Justice Department opposes a website accessibility class settlement (Accessibility.build)"),
  rulingSource("accessiBe", "Federal Trade Commission, final order against accessiBe (22 April 2025)"),
  lawSource("california-unruh", "California Civil Code section 51, Unruh Civil Rights Act (leginfo)"),
  lawSource("ada-title-iii", "ADA.gov, introduction to the ADA"),
  SHARED_SOURCES.usableNetMidYear2026,
  SHARED_SOURCES.cdcDisabilityData,
  siteSource(TARGET_SETTLEMENT.route, "NFB v. Target case study (Accessibility.build)"),
  SHARED_SOURCES.lawsuitTracker,
  SHARED_SOURCES.auditCostGuide,
  SHARED_SOURCES.toolsBenchmark,
]

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "Fashion Nova settlement",
    "Fashion Nova accessibility lawsuit",
    "Alcazar v Fashion Nova",
    "Fashion Nova proposed settlement status",
    "web accessibility class action",
    "ADA website settlement",
    "Unruh Act website lawsuit",
    "ecommerce accessibility lawsuit",
    "screen reader lawsuit",
    "DOJ statement of interest accessibility settlement",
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
        alt: "Fashion Nova's proposed web accessibility class settlement: status and terms",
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
    question: "What is the Fashion Nova accessibility lawsuit about?",
    answer: `Alcazar v. Fashion Nova is a class action in the ${fashionNova.court} over claims that Fashion Nova's website was inaccessible to blind shoppers using screen readers. Fashion Nova denies wrongdoing, and the proposed settlement is not an admission of liability.`,
  },
  {
    question: `Did Fashion Nova pay ${proposedAmount}?`,
    answer: `No payment has been approved. The status in our lawsuit tracker, last re-verified on ${trackerCheckedOn}, is: ${lawsuitSummary.largestSettlementStatus}. ${fashionNova.summary}`,
  },
  {
    question: "Why did the Justice Department oppose the settlement?",
    answer: `In a statement of interest announced on ${DOJ_STATEMENT.announcedOn}, the Department of Justice objected that the injunctive relief set out no concrete steps, that monitoring was optional, and that ${DOJ_STATEMENT.feesOpposed} in fees was disproportionate to what class members received. It also noted that the settlement's own claims website was not accessible to blind users, and recorded that the same counsel had filed substantially the same lawsuit more than 500 times between 2019 and 2023.`,
  },
  {
    question: "Who would be eligible for a payment?",
    answer: `Under the proposal, eligible California class members could receive up to ${unruhMinimum} each. The class definitions and claim terms are on the settlement website. Nothing is payable unless the court approves the settlement.`,
  },
  {
    question: "Why are California class members the ones offered money?",
    answer: `The federal ADA gives private plaintiffs no damages under Title III, only injunctive relief and attorney fees. California's Unruh Civil Rights Act is different: it provides actual damages plus a statutory amount of up to three times actual damages, and never less than ${unruhMinimum} per violation (Civil Code section 52(a)), plus attorney fees. The ${unruhMinimum} ceiling on payments in this proposal is the same figure as that statutory minimum.`,
  },
  {
    question: "What should online retailers take from this case?",
    answer: `Three things. A signed settlement is not the end: a court has to approve a class settlement, and here the Justice Department argued that the deal did not deliver access. An overlay is not a defense: the FTC's final order of ${ftcOrderDate} required accessiBe to pay $1 million over claims that its AI tool could make any website WCAG compliant. And an audit costs far less than a class case: published prices run from ${AUDIT_MARKET_PRICE.smallSiteRange} for a small business site to ${AUDIT_MARKET_PRICE.enterprise} for large enterprise work, before the cost of fixing what the audit finds.`,
  },
]

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "Fashion Nova Accessibility Settlement",
    url: "https://accessibility.build/guides/fashion-nova-accessibility-settlement",
  },
]

export default function FashionNovaSettlementPage() {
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
        datePublished="2026-07-09"
        dateModified={getRouteDate(ROUTE) ?? "2026-07-09"}
        image="https://accessibility.build/og-image.png"
        url={PAGE_URL}
        wordCount={1900}
        keywords={[
          "Fashion Nova settlement",
          "web accessibility class action",
          "Unruh Act website lawsuit",
          "ecommerce accessibility lawsuit",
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
                    Fashion Nova Settlement
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <header className="mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-100 dark:bg-red-950/40 text-red-800 dark:text-red-200 text-xs font-semibold uppercase tracking-wide mb-5">
              <span aria-hidden="true">●</span>
              Case status: proposed, not approved
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
              Fashion Nova&apos;s proposed {proposedAmount} accessibility settlement: where it stands
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              In 2025 the online retailer Fashion Nova agreed to a proposed{" "}
              <strong>{proposedAmount}</strong> class settlement of claims that
              its website was inaccessible to blind shoppers using screen
              readers. The court has not approved it. The Department of Justice
              opposed the deal in February 2026, and no final approval had been
              reported when our lawsuit tracker was last checked. This page
              follows the status and sets out what the proposal contains.
            </p>
            <PageByline
              route={ROUTE}
              variant="hero"
              source={{ label: "Lawsuit tracker", href: "/research/accessibility-lawsuits" }}
            />
          </header>

          <section aria-label="The proposal at a glance" className="mb-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{proposedAmountShort}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Proposed class settlement</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">Status</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{lawsuitSummary.largestSettlementStatus}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{unruhMinimum}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Most an eligible California class member could receive</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">Feb 2026</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Justice Department opposed the deal</p>
            </div>
          </section>

          <section className="prose prose-slate dark:prose-invert max-w-none mb-12">
            <h2>Where the settlement stands</h2>
            <p>
              <strong>{lawsuitSummary.largestSettlementStatus}.</strong> A class
              settlement takes effect only if the court approves it, and this
              one has been contested. Our{" "}
              <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>{" "}
              was last re-verified on {trackerCheckedOn}. Its entry for the
              case reads:
            </p>
            <blockquote>
              <p>{fashionNova.summary}</p>
            </blockquote>
            <p>
              The case is <em>Alcazar v. Fashion Nova</em>, in the{" "}
              {fashionNova.court}. Until there is an approval order, describe
              the {proposedAmount} as a proposed settlement. It is not a
              judgment and not a paid award.
            </p>

            <h2>What the proposal contains</h2>
            <ul>
              <li>
                <strong>A {proposedAmount} class settlement.</strong> Fashion
                Nova denies wrongdoing, and the agreement is not an admission
                of liability.
              </li>
              <li>
                <strong>Injunctive relief.</strong> The proposal includes
                commitments about the website as well as money. The Justice
                Department&apos;s objection, below, is that those commitments
                set out no concrete steps.
              </li>
              <li>
                <strong>Payments of up to {unruhMinimum}</strong> for eligible
                California class members.
              </li>
            </ul>
            <p>
              The class definitions, claim terms and notices are on the{" "}
              <a href={fashionNova.sourceUrl}>settlement website</a>. We do not
              repeat them here, because they can change before approval.
            </p>

            <h2>Why the Justice Department opposed it</h2>
            <p>
              In February 2026 the Department of Justice filed a{" "}
              <a href={DOJ_STATEMENT.pressReleaseUrl}>statement of interest</a>
              , announced on {DOJ_STATEMENT.announcedOn}, asking the court not
              to approve the deal as structured. That is
              unusual: the government was objecting to a settlement the
              plaintiffs had agreed to. Its objections were:
            </p>
            <ul>
              <li>
                The injunctive relief set out no concrete steps, and monitoring
                was optional.
              </li>
              <li>
                {DOJ_STATEMENT.feesOpposed} in fees was disproportionate to
                what class members would receive.
              </li>
              <li>
                The settlement&apos;s own claims website was not accessible to
                blind users.
              </li>
              <li>
                The same counsel had filed substantially the same lawsuit more
                than 500 times between 2019 and 2023, mostly resolving in
                undisclosed individual settlements.
              </li>
            </ul>
            <p>
              We covered the filing in{" "}
              <Link href={DOJ_STATEMENT.blogRoute}>
                the Justice Department opposes a website accessibility class
                settlement
              </Link>
              , and the{" "}
              <Link href="/cases/robles-v-dominos">Robles v. Domino&apos;s case study</Link>{" "}
              sets it in the longer argument about serial filing.
            </p>

            <div className="not-prose rounded-xl border-2 border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6 my-8">
              <h3 className="text-sm font-bold uppercase tracking-wide text-amber-800 dark:text-amber-200 mb-3">
                Why California class members are the ones offered money
              </h3>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                Under Title III of the ADA a private plaintiff can win
                injunctive relief and attorney fees, but no damages.
                California&apos;s{" "}
                <a href={unruh.sourceUrl} className="font-medium underline underline-offset-2 hover:decoration-2">
                  Unruh Civil Rights Act
                </a>{" "}
                is different. It provides actual damages plus a statutory
                amount of up to three times actual damages, and never less than{" "}
                {unruhMinimum} per violation (Civil Code section 52(a)), plus
                attorney fees. The {unruhMinimum} ceiling on payments in this
                proposal is the same figure as that statutory minimum.
              </p>
            </div>

            <h2>How it compares</h2>
            <p>
              Our tracker describes the proposed amount as one of the largest
              publicly reported resolutions involving website accessibility.
              The best-known comparison is{" "}
              <Link href={TARGET_SETTLEMENT.route}>
                <em>National Federation of the Blind v. Target</em>
              </Link>
              , which settled in {TARGET_SETTLEMENT.announced} with a{" "}
              {TARGET_SETTLEMENT.fund} fund for California claimants. Unlike
              Target, the Fashion Nova figure has not been approved by a
              court.
            </p>
            <p>
              Most cases are far smaller. UsableNet counted{" "}
              {lawsuitSummary.combinedFederalStateTotal2025.toLocaleString("en-US")}{" "}
              digital accessibility lawsuits in 2025 across federal courts and
              the New York and California state courts, and the cost table in
              our{" "}
              <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>{" "}
              puts out-of-court settlements at a median of{" "}
              {usd(outOfCourt.medianCost)} and an average of{" "}
              {usd(outOfCourt.averageCost)}. A class case under a law with
              statutory damages is a different order of exposure.
            </p>

            <h2>Three things retailers can take from it</h2>
            <h3>1. A signed settlement is not the end</h3>
            <p>
              A class settlement needs court approval, and the government can
              tell the court whether it serves the class. Here it said the deal
              paid lawyers and left the barrier in place. Resolving a lawsuit
              and fixing a website are separate jobs, and a settlement that
              does only the first can draw further scrutiny.
            </p>
            <h3>2. An overlay is not a defense</h3>
            <p>
              On {ftcOrderDate} the Federal Trade Commission approved a{" "}
              <a href={ftcOrder.sourceUrl}>final order</a> requiring the
              overlay vendor accessiBe to pay $1 million over claims that its
              AI tool could make any website WCAG compliant. UsableNet&apos;s{" "}
              <a href={SHARED_SOURCES.usableNetMidYear2026.href}>mid-year 2026 report</a>{" "}
              found that roughly 20% of sued companies were running an
              accessibility widget or overlay. Read the{" "}
              <Link href="/guides/accessibility-overlays">
                guide to accessibility overlays
              </Link>{" "}
              and check your own site with the{" "}
              <Link href="/tools/overlay-detector">overlay detector</Link>.
            </p>
            <h3>3. An audit costs far less than a class case</h3>
            <p>
              Published prices for a website accessibility audit run from{" "}
              {AUDIT_MARKET_PRICE.smallSiteRange} for a small business site to{" "}
              {AUDIT_MARKET_PRICE.enterprise} for large enterprise work (
              <Link href={AUDIT_MARKET_PRICE.sourceRoute}>audit cost guide</Link>
              ). Fixing what the audit finds costs more and depends on the
              site, but the work also removes the barrier for the{" "}
              {US_DISABILITY.percentLabel} of US adults, about{" "}
              {US_DISABILITY.adultsLabel} people, who report a disability (
              <Link href={US_DISABILITY.sourceRoute}>disability statistics</Link>
              ). The{" "}
              <Link href="/guides/how-to-audit-website-accessibility">
                audit guide
              </Link>{" "}
              explains the process, and the{" "}
              <Link href="/tools/accessibility-roi-calculator">
                ROI calculator
              </Link>{" "}
              lets you put your own numbers in.
            </p>

            <h2>What to do on your own site</h2>
            <ol>
              <li>
                <strong>Test your checkout and product pages with a screen
                reader.</strong>{" "}They are where a barrier stops a purchase.
                See the{" "}
                <Link href="/guides/screen-reader-testing">
                  screen reader testing guide
                </Link>
                .
              </li>
              <li>
                <strong>Run an automated scan, and know its limits.</strong>{" "}
                The{" "}
                <Link href="/tools/url-accessibility-auditor">
                  URL accessibility auditor
                </Link>{" "}
                finds detectable failures such as missing alt text, empty
                links and unlabeled buttons. {AUTOMATED_COVERAGE.sentence} The
                rest needs manual testing (
                <Link href={AUTOMATED_COVERAGE.benchmarkRoute}>benchmark</Link>
                ).
              </li>
              <li>
                <strong>Publish an accurate accessibility statement</strong>{" "}
                with a working feedback channel, so a customer who meets a
                barrier has a way to report it and get help.
              </li>
              <li>
                <strong>Budget for fixing the site, not only for defending a
                claim.</strong>{" "}The Justice Department&apos;s objection in
                this case was to a settlement that, in its view, did not
                deliver access.
              </li>
            </ol>
          </section>

          <section className="mb-16">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Check your own store
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                Scan a page for detectable barriers, follow the case in the
                lawsuit tracker, or see what these cases cost.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/tools/url-accessibility-auditor"
                  className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Scan Your Site
                </Link>
                <Link
                  href="/research/accessibility-lawsuits"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Lawsuit Tracker
                </Link>
                <Link
                  href="/guides/ada-website-lawsuit-cost"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  What Lawsuits Cost
                </Link>
              </div>
            </div>
          </section>

          <FaqSection faqs={faqs} title="Frequently asked questions" className="mb-12" />

          <SourcesList
            sources={pageSources}
            className="mb-12"
            intro={`The status of the case follows our lawsuit tracker, last re-verified on ${trackerCheckedOn}. The Justice Department's objections are as reported in its statement of ${DOJ_STATEMENT.announcedOn}.`}
          />
        </article>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <RelatedContent excludeUrl="/guides/fashion-nova-accessibility-settlement"
            content="accessibility lawsuit ecommerce settlement cost ADA Unruh Act overlay WCAG audit litigation"
            maxItems={6}
          />
        </section>
      </div>
    </>
  )
}
