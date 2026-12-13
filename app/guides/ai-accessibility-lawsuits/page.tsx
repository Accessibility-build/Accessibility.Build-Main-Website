import type { Metadata } from "next"
import Link from "next/link"
import {
  ArticleStructuredData,
  FAQStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { SourcesList } from "@/components/compliance/sources-list"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { lawsuitSummary } from "@/lib/data/lawsuit-statistics"
import { AUTOMATED_COVERAGE, FEDERAL_WEBSITE_LAWSUITS, USABLENET_2026_PROJECTION } from "@/lib/data/site-facts"
import { SHARED_SOURCES, siteSource, type PageSource } from "@/lib/data/sources"

// The litigation figures on this page are read from the lawsuit tracker's data
// (lib/data/lawsuit-statistics.ts, through lib/data/site-facts.ts). Two things
// the page used to get wrong, so do not reintroduce them:
// - Seyfarth Shaw's 40% is year-on-year GROWTH in federal pro se ADA Title III
//   filings (2025 over 2024, average monthly filings). It is not the share of
//   cases filed pro se.
// - The tracker holds no 2026 projection of federal filings. The only 2026
//   projection it holds is UsableNet's, for federal and state courts combined.

/** 40 */
const proSeGrowth = FEDERAL_WEBSITE_LAWSUITS.proSeGrowthPercent
/** "1,427" */
const repeatDefendants = lawsuitSummary.repeatDefendants2025.toLocaleString("en-US")
/** 46 */
const repeatShare = lawsuitSummary.repeatDefendantFederalShare2025

// Seyfarth Shaw's post on the 2025 rise in federal pro se filings and its AI
// attribution. The URL is the one cited for the same claim in the sources of
// /cases/robles-v-dominos.
const SEYFARTH_PRO_SE: PageSource = {
  label: "Seyfarth Shaw, federal pro se ADA Title III lawsuit numbers surge, likely powered by AI (October 2025)",
  href: "https://www.adatitleiii.com/2025/10/federal-pro-se-ada-title-iii-and-fha-lawsuit-numbers-surge-likely-powered-by-ai/",
}

const pageDescription = `Federal pro se ADA Title III filings grew about ${proSeGrowth}% in 2025, a rise Seyfarth Shaw links to AI drafting tools. What changed and how to protect your site.`

const pageSources: PageSource[] = [
  SEYFARTH_PRO_SE,
  SHARED_SOURCES.seyfarth2025,
  SHARED_SOURCES.usableNetMidYear2026,
  SHARED_SOURCES.dequeCoverageStudy,
  SHARED_SOURCES.toolsBenchmark,
  SHARED_SOURCES.lawsuitTracker,
  siteSource("/research/web-accessibility-statistics", "Web accessibility statistics, with a source for each figure (Accessibility.build)"),
  siteSource(
    "/blog/chatgpt-is-filing-ada-lawsuits-pro-se-surge-2026",
    "ChatGPT and the pro se ADA lawsuit surge (Accessibility.build)",
  ),
]

export const metadata: Metadata = {
  title: "How AI Is Fueling ADA Website Lawsuits in 2026",
  description: clampDescription(pageDescription),
  keywords: [
    "AI accessibility lawsuits",
    "AI generated ADA lawsuits",
    "pro se ADA lawsuits",
    "automated accessibility scanner lawsuits",
    "AI drafted legal complaints",
    "2026 accessibility litigation",
    "ADA website lawsuit trends 2026",
    "generative AI lawsuits",
    "accessibility lawsuit surge",
  ],
  alternates: {
    canonical: "https://accessibility.build/guides/ai-accessibility-lawsuits",
  },
  openGraph: {
    title: "How AI Is Fueling ADA Website Lawsuits in 2026",
    description: pageDescription,
    url: "https://accessibility.build/guides/ai-accessibility-lawsuits",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "How AI is fueling ADA website accessibility lawsuits in 2026",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How AI Is Fueling ADA Website Lawsuits in 2026",
    description: pageDescription,
  },
}

const faqs = [
  {
    question: "How is AI increasing accessibility lawsuits?",
    answer: `AI removes two barriers that used to slow filings: legal drafting and technical detection. A general-purpose AI tool can draft a complaint that cites the right statutes and describes specific barriers in minutes, so a plaintiff no longer needs a lawyer to get started. Free automated accessibility scanners flag technical violations like missing alt text and empty links without any expertise. Seyfarth Shaw, which tracks these filings, reported that federal pro se ADA Title III filings grew about ${proSeGrowth}% in 2025 over 2024 and described the rise as likely powered by AI.`,
  },
  {
    question: "What does 'pro se' mean and why does it matter?",
    answer: `Pro se means the plaintiff files without an attorney. It matters because it shows how cheap filing has become when a person can generate a complaint and identify violations with free tools. Federal pro se ADA Title III filings grew about ${proSeGrowth}% in 2025 over 2024, by Seyfarth Shaw's comparison of average monthly filings. That figure is growth, not the share of cases filed pro se. For 2026, the only projection our lawsuit tracker holds is UsableNet's: about ${USABLENET_2026_PROJECTION.combinedFilingsLabel} lawsuits across federal and state courts combined, which cannot be compared with a federal-only count.`,
  },
  {
    question: "Can AI scanners really find enough to sue over?",
    answer:
      "For a demand letter or an initial complaint, often yes. Automated tools reliably catch the most-cited violations — missing image alt text, empty or ambiguous links, unlabeled form fields, and low color contrast. They cannot judge the full user experience, but they do not need to: a handful of documented, screenshot-able failures is enough to support a filing. That said, automated scanners only detect a fraction of real WCAG issues, so passing a scan is necessary but not sufficient for genuine compliance.",
  },
  {
    question: "Does using AI to build my site increase my legal risk?",
    answer:
      "It can. AI code generators and website builders frequently produce inaccessible markup by default — unlabeled buttons, div-based controls with no roles, poor focus management, and images without alt text. If you ship AI-generated frontend code without an accessibility review, you may be manufacturing exactly the violations that AI-assisted plaintiffs are scanning for. Always run generated UI through an accessibility check before launch.",
  },
  {
    question: "How do I protect my site from AI-driven lawsuits?",
    answer:
      "Beat the scanners to the findings. Run the same class of automated tools plaintiffs use and fix everything they flag — alt text, link text, form labels, contrast, keyboard operability. Then go beyond automation with keyboard and screen-reader testing, because that is where real barriers live. Publish an accessibility statement with a feedback channel, and keep audit records to demonstrate good faith. Proactive WCAG 2.2 AA conformance is the only durable defense.",
  },
]

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "AI-Driven Accessibility Lawsuits",
    url: "https://accessibility.build/guides/ai-accessibility-lawsuits",
  },
]

export default function AILawsuitsPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ArticleStructuredData
        headline="How AI Is Fueling ADA Website Lawsuits in 2026 (Pro Se, Scanners & Complaints)"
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
        dateModified={getRouteDate("/guides/ai-accessibility-lawsuits") ?? "2026-07-09"}
        image="https://accessibility.build/og-image.png"
        url="https://accessibility.build/guides/ai-accessibility-lawsuits"
        wordCount={2000}
        keywords={[
          "AI accessibility lawsuits",
          "pro se ADA lawsuits",
          "automated accessibility scanner lawsuits",
          "2026 accessibility litigation",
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
                    AI-Driven Accessibility Lawsuits
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <header className="mb-12">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 text-xs font-semibold uppercase tracking-wide mb-5">
              <span aria-hidden="true">●</span>
              Trends
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
              AI Writes the Complaint. A Scanner Finds the Violations. You Get Sued.
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              Filing a web accessibility lawsuit used to need a lawyer to draft
              it and some expertise to spot the barriers. General-purpose AI
              tools and free scanners now do both. Seyfarth Shaw reported that{" "}
              <strong>
                federal pro se ADA Title III filings grew about {proSeGrowth}%
                in 2025
              </strong>{" "}
              over 2024 and called the rise likely powered by AI. That figure
              is growth in filings by people without a lawyer, not their share
              of all cases. Here is how the mechanism works and how to keep
              your site out of it.
            </p>
            <PageByline
              route="/guides/ai-accessibility-lawsuits"
              variant="hero"
              source={{ label: "Seyfarth Shaw on the pro se rise", href: SEYFARTH_PRO_SE.href }}
            />
          </header>

          <section aria-label="Key figures" className="mb-10 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">+{proSeGrowth}%</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Growth in federal pro se ADA Title III filings, 2025 over 2024 (Seyfarth Shaw)</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{FEDERAL_WEBSITE_LAWSUITS.countLabel}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Federal website accessibility lawsuits in {FEDERAL_WEBSITE_LAWSUITS.year}, up {FEDERAL_WEBSITE_LAWSUITS.changePercent}% (Seyfarth Shaw)</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{repeatShare}%</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">Of 2025 federal website cases were against a company sued before</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{USABLENET_2026_PROJECTION.combinedFilingsLabel}</p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">UsableNet&apos;s 2026 projection, federal and state courts combined</p>
            </div>
          </section>

          <section className="prose prose-slate dark:prose-invert max-w-none mb-12">
            <h2>The three ingredients AI removed</h2>
            <p>
              A web accessibility lawsuit used to need three things a typical
              individual did not have: a lawyer, technical knowledge of WCAG,
              and time. AI removed all three.
            </p>
            <ol>
              <li>
                <strong>Drafting.</strong> A general-purpose language model will
                produce a structured ADA Title III complaint on request — naming
                the statute, alleging denial of goods and services, and
                describing specific barriers in the language courts expect. What
                used to be billable attorney hours is now a prompt.
              </li>
              <li>
                <strong>Detection.</strong> Free browser-based accessibility
                scanners crawl a site and return a list of machine-detectable
                violations: images with no alt text, links with no discernible
                text, form fields with no label, insufficient color contrast.
                No expertise required to run them.
              </li>
              <li>
                <strong>Scale.</strong> Combine the two and one person can
                identify targets and generate filings in volume.{" "}
                <a href={SEYFARTH_PRO_SE.href}>Seyfarth Shaw</a> describes the
                2025 rise in federal pro se filings as likely powered by AI.
              </li>
            </ol>

            <h2>What the numbers do and do not say</h2>
            <ul>
              <li>
                <strong>About {proSeGrowth}% growth, not a {proSeGrowth}% share.</strong>{" "}
                Federal pro se ADA Title III filings grew about {proSeGrowth}%
                in 2025 over 2024, by Seyfarth Shaw&apos;s comparison of
                average monthly filings. The figure is for ADA Title III
                filings as a whole, not a count of website cases, and it does
                not say what share of cases are filed pro se.
              </li>
              <li>
                <strong>
                  {FEDERAL_WEBSITE_LAWSUITS.countLabel} federal website cases in{" "}
                  {FEDERAL_WEBSITE_LAWSUITS.year}.
                </strong>{" "}
                That is <a href={FEDERAL_WEBSITE_LAWSUITS.sourceUrl}>Seyfarth Shaw&apos;s count</a>,{" "}
                {FEDERAL_WEBSITE_LAWSUITS.changePercent}% more than the year
                before.
              </li>
              <li>
                <strong>No federal projection for 2026.</strong> Our{" "}
                <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>{" "}
                carries no 2026 count of federal website filings.{" "}
                {USABLENET_2026_PROJECTION.sentence} The source is the{" "}
                <a href={USABLENET_2026_PROJECTION.sourceUrl}>UsableNet mid-year report</a>
                .
              </li>
            </ul>

            <div className="not-prose rounded-xl border-2 border-purple-300 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/30 p-6 my-8">
              <p className="text-sm font-bold uppercase tracking-wide text-purple-800 dark:text-purple-200 mb-3">
                The double-edged sword
              </p>
              <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                The same AI that helps plaintiffs find your violations is often
                what created them. AI code generators and no-code builders
                routinely ship inaccessible markup — div-based buttons with no
                role, unlabeled inputs, images with no alt text, broken focus
                order. Teams that paste AI-generated UI straight to production
                are manufacturing the exact defects the plaintiff-side scanners
                are built to catch.
              </p>
            </div>

            <h2>What the scanners actually catch</h2>
            <p>
              Automated tools are good at a specific, high-frequency slice of
              WCAG. These are failures a scanner can document without any
              judgement:
            </p>
            <ul>
              <li>
                Missing or empty <Link href="/wcag/1-1-1">alt text</Link> on
                images (WCAG 1.1.1)
              </li>
              <li>
                Empty or ambiguous link text (WCAG 2.4.4)
              </li>
              <li>
                Form inputs with no associated{" "}
                <Link href="/wcag/3-3-2">label</Link> (WCAG 3.3.2)
              </li>
              <li>
                Insufficient <Link href="/tools/contrast-checker">color contrast</Link>{" "}
                (WCAG 1.4.3)
              </li>
              <li>
                Buttons and controls with no accessible{" "}
                <Link href="/wcag/4-1-2">name or role</Link> (WCAG 4.1.2)
              </li>
            </ul>
            <p>
              A caveat that cuts both ways: automated scanning finds only part
              of what is wrong. {AUTOMATED_COVERAGE.sentence}{" "}
              {AUTOMATED_COVERAGE.byVolumeCaveat} So a clean scan does not
              mean a page conforms, but the failures a scanner can find are
              also the ones you can remove fastest (
              <Link href={AUTOMATED_COVERAGE.benchmarkRoute}>benchmark</Link>,{" "}
              <a href={AUTOMATED_COVERAGE.dequeUrl}>Deque study</a>).
            </p>

            <h2>Why this compounds: repeat defendants</h2>
            <p>
              AI lowers the cost of the <em>first</em> filing, and a site that
              stays broken invites the next one. In 2025,{" "}
              <strong>{repeatShare}% of federal website cases</strong> were
              filed against a company that had already been sued at least
              once, and {repeatDefendants} defendants were repeat defendants.
              A settlement that does not fix the site leaves the same barriers
              for the next plaintiff to find. See the full picture on the{" "}
              <Link href="/research/accessibility-lawsuits">lawsuit tracker</Link>.
            </p>

            <h2>How to protect your site</h2>
            <p>
              The defense is straightforward, if not effortless: get to the
              findings before the plaintiffs do, then go past what automation
              can see.
            </p>
            <ol>
              <li>
                <strong>Scan like a plaintiff.</strong> Run the same class of
                automated tools against your own site and fix everything they
                flag. Our{" "}
                <Link href="/tools/url-accessibility-auditor">
                  URL accessibility auditor
                </Link>{" "}
                surfaces the machine-detectable issues first.
              </li>
              <li>
                <strong>Review AI-generated UI before shipping.</strong> Treat
                any code from an AI builder as untrusted for accessibility.
                Check names, roles, labels, and focus order.
              </li>
              <li>
                <strong>Test with a keyboard and a screen reader.</strong> This
                is where real barriers hide and where automation is blind. Use
                our{" "}
                <Link href="/guides/screen-reader-testing">
                  screen reader testing guide
                </Link>{" "}
                and{" "}
                <Link href="/guides/keyboard-accessibility">
                  keyboard accessibility guide
                </Link>
                .
              </li>
              <li>
                <strong>Don&apos;t rely on an overlay.</strong> UsableNet&apos;s{" "}
                <a href={SHARED_SOURCES.usableNetMidYear2026.href}>mid-year 2026 report</a>{" "}
                found that roughly 20% of sued companies were running an
                accessibility widget or overlay. Read{" "}
                <Link href="/guides/accessibility-overlays">why overlays fail</Link>.
              </li>
              <li>
                <strong>Document good faith.</strong> Keep audit records, a
                remediation backlog, and a published accessibility statement
                with a working feedback channel.
              </li>
            </ol>
          </section>

          <section className="mb-16">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Find the violations before an AI does
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                Run the same automated checks plaintiffs use, then fix what they
                would have flagged.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/tools/url-accessibility-auditor"
                  className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Scan Your Site
                </Link>
                <Link
                  href="/tools/overlay-detector"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Overlay Detector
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
            intro="Litigation figures follow our lawsuit tracker. Seyfarth Shaw counts federal filings only. UsableNet counts federal courts plus New York and California state courts, so the two series cannot be added or compared."
          />
        </article>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <RelatedContent excludeUrl="/guides/ai-accessibility-lawsuits"
            content="accessibility lawsuit AI automated scanner ADA compliance audit litigation pro se WCAG overlay"
            maxItems={6}
          />
        </section>
      </div>
    </>
  )
}
