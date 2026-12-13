import type { Metadata } from "next"
import Link from "next/link"
import { BreadcrumbStructuredData, FAQStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { SourcesList } from "@/components/compliance/sources-list"
import { complianceDeadlines } from "@/lib/data/compliance-deadlines"
import { lawsuitsByIndustry, lawsuitSummary, topStates } from "@/lib/data/lawsuit-statistics"
import { FEDERAL_WEBSITE_LAWSUITS } from "@/lib/data/site-facts"
import { SHARED_SOURCES, deadlineSource, lawSource } from "@/lib/data/sources"
import { DATES as TITLE_II_DATES } from "@/lib/title-ii/data"

// Filing counts come from the lawsuit tracker (Seyfarth Shaw's federal series
// and UsableNet's 2025 industry shares) so this page cannot drift from it.
const newYorkFilings = topStates.find((s) => s.abbreviation === "NY")
if (!newYorkFilings) throw new Error("new-york page: no NY row in topStates")
const nyCount = newYorkFilings.count.toLocaleString("en-US")
const nationalCount = FEDERAL_WEBSITE_LAWSUITS.countLabel
const filingYear = FEDERAL_WEBSITE_LAWSUITS.year
const ecommerceShare = lawsuitSummary.mostTargetedIndustryShare
const industryShare = (industry: string) => {
  const row = lawsuitsByIndustry.find((i) => i.industry === industry)
  if (!row) throw new Error(`new-york page: no "${industry}" row in lawsuitsByIndustry`)
  return row.percentage
}

// N.Y. State Technology Law 103-d, from the deadlines calendar.
const deadlineRow = (id: string) => {
  const row = complianceDeadlines.find((d) => d.id === id)
  if (!row) throw new Error(`new-york page: no "${id}" row in compliance-deadlines.ts`)
  return row
}
const stl103d = deadlineRow("ny-stl-103d")
const stl103dEffective = new Date(`${stl103d.date}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const inlineLink = "text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"

// The report behind lawsuitsByIndustry, as linked from the lawsuit tracker
// (USABLENET_2025_URL in app/research/accessibility-lawsuits/LawsuitTrackerClient.tsx).
const usableNet2025Url = "https://info.usablenet.com/2025-year-end-report-on-web-accessibility-lawsuits"

const sources = [
  deadlineSource("ny-stl-103d", "N.Y. State Technology Law 103-d (New York State Senate)", `State agency websites, effective ${stl103dEffective}`),
  { ...SHARED_SOURCES.seyfarth2025, note: `Source of the ${filingYear} federal filing counts, nationally and by state` },
  {
    label: "UsableNet, 2025 year-end report on web accessibility lawsuits",
    href: usableNet2025Url,
    note: "Source of the industry shares, which count federal and state courts together",
  },
  lawSource("ada-title-iii", "ADA.gov, introduction to the ADA"),
  SHARED_SOURCES.titleIIRule,
  SHARED_SOURCES.lawsuitTracker,
  SHARED_SOURCES.deadlinesCalendar,
]

const ogTitle = encodeURIComponent("New York Website Accessibility Lawsuits & Laws")

export const metadata: Metadata = {
  title: "New York Website Accessibility Lawsuits & Laws",
  description:
    clampDescription("Why New York is the top venue for ADA website lawsuits: SDNY/EDNY case law, the State and City Human Rights Laws, serial-plaintiff dynamics, and practical steps."),
  keywords: [
    "new york website accessibility lawsuit",
    "nyshrl website accessibility",
    "nychrl website",
    "sdny ada website lawsuit",
    "new york ada compliance",
    "serial plaintiff ada new york",
    "website accessibility law new york",
  ],
  alternates: {
    canonical: "/compliance/new-york",
  },
  openGraph: {
    title: "New York Website Accessibility Lawsuits & Laws",
    description:
      "Why New York is the top venue for ADA website lawsuits: SDNY/EDNY case law, the State and City Human Rights Laws, serial-plaintiff dynamics, and practical steps.",
    url: "/compliance/new-york",
    type: "article",
    images: [
      {
        url: `/api/og?title=${ogTitle}&section=Compliance`,
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "New York Website Accessibility Lawsuits & Laws",
    description:
      "SDNY and EDNY lead the nation in ADA website filings. How New York's courts and Human Rights Laws shape web accessibility risk, and what to do about it.",
    images: [
      {
        url: `/api/og?title=${ogTitle}&section=Compliance`,
        width: 1200,
        height: 630,
      },
    ],
  },
}

const faqs = [
  {
    question: "Why are so many ADA website lawsuits filed in New York?",
    answer:
      `Three reinforcing reasons. First, favorable case law: many decisions from the Southern and Eastern Districts of New York treat websites as covered by ADA Title III even without a tie to a physical store, so online-only businesses can be sued there. Second, damages: the New York State and New York City Human Rights Laws add compensatory damages (and under the City law, punitive damages and civil penalties) to an ADA claim that alone would yield only an injunction and fees. Third, infrastructure: an established group of plaintiffs' firms and repeat plaintiffs files hundreds of near-identical complaints per year. In ${filingYear}, New York led all states with ${nyCount} of the ${nationalCount} federal website accessibility filings Seyfarth Shaw counted.`,
  },
  {
    question: "Do New York's Human Rights Laws apply to websites?",
    answer:
      "Yes. The New York State Human Rights Law (NYSHRL) and the New York City Human Rights Law (NYCHRL) both prohibit disability discrimination in places of public accommodation, and courts have applied them to websites. The NYCHRL is by statute construed liberally — more broadly than its federal counterpart — and covers businesses serving New York City residents. These claims are routinely pleaded alongside ADA counts, converting a fees-and-injunction case into one with damages exposure.",
  },
  {
    question: "Does New York have a web accessibility law for state agency websites?",
    answer: `Yes. New York State Technology Law 103-d takes effect on ${stl103dEffective}. State agency websites created or modified after that date must conform to the most current WCAG Level AA to the extent practicable, or the agency posts a written progress report and updates it every year. The statute names no version number; state ITS policy NYS-P08-005 names WCAG 2.2. State agencies also fall under the federal ADA Title II web rule, which requires WCAG 2.1 Level AA by ${TITLE_II_DATES.large.label}.`,
  },
  {
    question: "Can an online-only business be sued in New York over its website?",
    answer:
      "Yes. Unlike the Ninth Circuit's nexus requirement and California state case law, many SDNY and EDNY decisions have held that a website can itself be a place of public accommodation under ADA Title III — Andrews v. Blick Art Materials (EDNY 2017) is a frequently cited example. That is precisely why plaintiffs targeting e-commerce companies with no physical stores overwhelmingly choose New York federal courts. An out-of-state company that ships to New York customers should assume it can be named there.",
  },
  {
    question: "What do serial plaintiffs typically allege in New York website cases?",
    answer:
      "The complaints are highly standardized. A plaintiff who is blind and uses a screen reader (JAWS, NVDA, or VoiceOver) alleges they attempted to browse or purchase from the defendant's website and encountered WCAG failures: images without alt text, unlabeled buttons and form fields, inaccessible dropdown menus, missing skip links, keyboard traps in carousels or checkout. The complaint seeks an injunction requiring WCAG conformance, damages under the State and City Human Rights Laws, and attorney's fees. Many firms file dozens of these against different defendants in a single month.",
  },
  {
    question: "Which industries get sued most in New York?",
    answer:
      `E-commerce and retail dominate. Nationally they accounted for about ${ecommerceShare}% of 2025 digital accessibility lawsuits in UsableNet's count, which covers federal and state courts together. Apparel, beauty, food and beverage brands, and consumer packaged goods are especially common targets because their sites are transactional and their customer bases are national. Food and beverage is second at ${industryShare("Food & Beverage")}%, and healthcare (${industryShare("Healthcare")}%), entertainment (${industryShare("Entertainment")}%) and banking and finance (${industryShare("Banking & Finance")}%) are far behind. Companies with high-revenue consumer sites and frequent template changes, which reintroduce accessibility regressions, face the greatest repeat exposure: nearly half of recent federal defendants had been sued before.`,
  },
  {
    question: "What damages are available under New York law that the ADA doesn't provide?",
    answer:
      "The ADA itself allows only injunctive relief and attorney's fees in private suits. The NYSHRL adds compensatory damages for proven harm, and the NYCHRL goes further, allowing compensatory damages, punitive damages, and civil penalties, with a liberal construction mandate. In practice, most cases settle before damages are tested — typical settlements combine a monetary payment (commonly in the five figures once fees are included) with a remediation agreement specifying WCAG 2.1 AA conformance on a timeline.",
  },
  {
    question: "How can businesses reduce their New York lawsuit risk?",
    answer:
      "Remediate to WCAG 2.1/2.2 Level AA with priority on the flows plaintiffs actually test: home page, product listing and detail pages, cart, checkout, and account creation, verified with screen readers and keyboard-only navigation. Publish an accessibility statement with a monitored contact channel, fix reported issues quickly, and retest after site redesigns — regressions after a settlement invite follow-on suits from new plaintiffs, which no prior settlement bars. An independent audit provides both the fix list and documentation of good-faith effort.",
  },
]

export default function NewYorkCompliancePage() {
  return (
    <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Compliance", url: "https://accessibility.build/compliance" },
          { name: "New York", url: "https://accessibility.build/compliance/new-york" },
        ]}
      />
      <FAQStructuredData faqs={faqs} />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <ol className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/compliance" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Compliance
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="font-medium text-slate-900 dark:text-white" aria-current="page">
                New York
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* Hero */}
      <header className="bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="max-w-4xl">
            <p className="text-blue-300 font-semibold text-sm tracking-wider uppercase mb-4">
              Compliance Guide &bull; New York State &amp; City Law
            </p>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
              New York Website Accessibility{" "}
              <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Lawsuits &amp; Laws
              </span>
            </h1>
            <PageByline route="/compliance/new-york" variant="hero" tone="inverse" className="mt-0 mb-5" />
            <p className="text-lg md:text-xl text-slate-300 mb-10 max-w-2xl">
              New York is the epicenter of federal website accessibility litigation. Plaintiff-
              friendly case law in the Southern and Eastern Districts, damages under the State and
              City Human Rights Laws, and an industrialized serial-plaintiff bar make it the venue
              every consumer-facing website has to plan around.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 mt-8">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/10">
              <p className="text-slate-400 text-sm font-medium mb-1">{filingYear} Federal Filings (NY)</p>
              <p className="text-2xl md:text-3xl font-bold text-white">{nyCount}</p>
              <p className="text-slate-400 text-xs mt-1">#1 state in the nation</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/10">
              <p className="text-slate-400 text-sm font-medium mb-1">Key Venues</p>
              <p className="text-2xl md:text-3xl font-bold text-white">SDNY / EDNY</p>
              <p className="text-slate-400 text-xs mt-1">Manhattan &amp; Brooklyn federal courts</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/10">
              <p className="text-slate-400 text-sm font-medium mb-1">Top Target Industry</p>
              <p className="text-2xl md:text-3xl font-bold text-white">E-Commerce</p>
              <p className="text-slate-400 text-xs mt-1">About {ecommerceShare}% of 2025 filings nationally (UsableNet)</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-5 border border-white/10">
              <p className="text-slate-400 text-sm font-medium mb-1">State/City Law Damages</p>
              <p className="text-2xl md:text-3xl font-bold text-white">Yes</p>
              <p className="text-slate-400 text-xs mt-1">NYSHRL &amp; NYCHRL add exposure</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="max-w-3xl mx-auto space-y-16">
          {/* Why NY is the top venue */}
          <section aria-labelledby="venue-heading">
            <h2 id="venue-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Why New York Is the Nation&apos;s Top Filing Venue
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              In {filingYear}, New York federal courts recorded{" "}
              <strong>{nyCount} website accessibility lawsuits</strong>, more than any other state
              and roughly a third of the national federal total of {nationalCount} (
              <a href={SHARED_SOURCES.seyfarth2025.href} className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                Seyfarth Shaw&apos;s count
              </a>
              ). The vast majority land in the Southern District of New York (Manhattan) and the
              Eastern District of New York (Brooklyn). Three structural factors drive the
              concentration:
            </p>
            <ul className="space-y-4 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong className="text-slate-900 dark:text-white">Favorable case law on standalone websites.</strong>{" "}
                While some circuits require a nexus to a physical location, many SDNY and EDNY
                decisions have held that a website can itself be a &ldquo;place of public
                accommodation&rdquo; under ADA Title III — <em>Andrews v. Blick Art Materials</em>{" "}
                (EDNY 2017) is a leading example. Online-only retailers that would face the Ninth
                Circuit&apos;s nexus requirement can be sued in New York.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Damages under state and city law.</strong>{" "}
                ADA Title III provides no damages, but plaintiffs plead the New York State and New
                York City Human Rights Laws alongside it, adding compensatory damages — and under
                the City law, punitive damages and civil penalties — to the settlement calculus.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">An industrialized plaintiffs&apos; bar.</strong>{" "}
                A compact group of firms and repeat plaintiffs files complaints from shared
                templates at scale, keeping per-case costs low and volume high.
              </li>
            </ul>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              For where New York fits in the broader federal picture — including the circuit split
              and the DOJ&apos;s Title II web rule — see our{" "}
              <Link href="/compliance/ada" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                ADA website compliance guide
              </Link>
              . Year-by-year and state-by-state data lives in the{" "}
              <Link href="/research/accessibility-lawsuits" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                accessibility lawsuit tracker
              </Link>
              .
            </p>
          </section>

          {/* NYSHRL / NYCHRL */}
          <section aria-labelledby="hrl-heading">
            <h2 id="hrl-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              The State and City Human Rights Laws Applied to Websites
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              New York layers two anti-discrimination statutes on top of the ADA, and both have
              been applied to websites:
            </p>
            <div className="grid md:grid-cols-2 gap-6 my-8">
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">
                  NYSHRL — State Human Rights Law
                </h3>
                <ul className="space-y-2 text-slate-600 dark:text-slate-400 text-sm leading-relaxed list-disc pl-5">
                  <li>Prohibits disability discrimination in places of public accommodation statewide.</li>
                  <li>Courts have applied it to commercial websites serving New York residents.</li>
                  <li>Adds compensatory damages to what would otherwise be an injunction-and-fees ADA case.</li>
                  <li>Enforceable through private suits and the State Division of Human Rights.</li>
                </ul>
              </div>
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl p-6">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-3">
                  NYCHRL — City Human Rights Law
                </h3>
                <ul className="space-y-2 text-slate-600 dark:text-slate-400 text-sm leading-relaxed list-disc pl-5">
                  <li>Covers businesses serving New York City residents; by statute construed <em>more liberally</em> than federal and state analogues.</li>
                  <li>Allows compensatory damages, punitive damages, and civil penalties.</li>
                  <li>Routinely pleaded in SDNY/EDNY website complaints alongside ADA and NYSHRL counts.</li>
                  <li>Also enforceable through the NYC Commission on Human Rights.</li>
                </ul>
              </div>
            </div>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              State agency websites have their own statute, covered in the next section. How New
              York&apos;s requirements compare with other jurisdictions is mapped in our{" "}
              <Link href="/research/accessibility-laws" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                accessibility laws tracker
              </Link>
              .
            </p>
          </section>

          {/* State Technology Law 103-d */}
          <section aria-labelledby="stl-heading">
            <h2 id="stl-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              State Agency Websites: State Technology Law 103-d
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              New York state agencies have a statute of their own.{" "}
              <a href={stl103d.sourceUrl} className={inlineLink}>
                State Technology Law 103-d
              </a>{" "}
              takes effect on <strong>{stl103dEffective}</strong>. It sets three things:
            </p>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong className="text-slate-900 dark:text-white">Which sites.</strong>{" "}
                State agency websites created or modified after the effective date.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Which standard.</strong>{" "}
                The most current WCAG Level AA, to the extent practicable. The statute names no
                version number; state ITS policy NYS-P08-005 names WCAG 2.2.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">What happens otherwise.</strong>{" "}
                An agency whose site does not conform posts a written progress report and updates
                it every year.
              </li>
            </ul>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              The federal rule applies as well. Under the DOJ&apos;s{" "}
              <Link href="/compliance/title-ii" className={inlineLink}>
                ADA Title II web rule
              </Link>
              , state agencies must meet WCAG 2.1 Level AA by {TITLE_II_DATES.large.label}, and local
              governments by {TITLE_II_DATES.large.label} or {TITLE_II_DATES.small.label} depending
              on population. Both dates sit with every other dated duty in the{" "}
              <Link href="/compliance/deadlines" className={inlineLink}>
                compliance deadlines calendar
              </Link>
              .
            </p>
          </section>

          {/* Serial plaintiff dynamics */}
          <section aria-labelledby="serial-heading">
            <h2 id="serial-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Serial-Plaintiff Dynamics: How the Volume Machine Works
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              New York&apos;s filing volume is not thousands of unrelated grievances — it is a
              repeatable litigation model. Individual plaintiffs frequently appear in dozens or
              even hundreds of cases, represented by the same firms, using complaints that differ
              mainly in the defendant&apos;s name and the screenshot exhibits. Nationally, nearly
              half of recent federal defendants had been sued before, and a growing share of
              filings are drafted with the help of automated scanners and generative AI, which has
              pushed filing costs toward zero.
            </p>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              The standard playbook: run an automated scan of a consumer site, confirm a handful of
              WCAG failures with a screen reader, file in SDNY or EDNY pleading ADA, NYSHRL, and
              NYCHRL counts, and settle for a payment plus a remediation agreement. Because
              settlements with one plaintiff do not bind the next, businesses that settle without
              actually fixing their sites are frequently sued again — repeat-defendant suits are
              among the fastest-growing categories.
            </p>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Courts have shown intermittent skepticism — dismissals for lack of standing where a
              plaintiff cannot plausibly allege an intent to return to the site, and scrutiny of
              boilerplate pleading — but no development to date has meaningfully slowed the volume.
              Settlement economics and defense costs are detailed in our{" "}
              <Link href="/guides/ada-website-lawsuit-cost" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                lawsuit cost guide
              </Link>
              .
            </p>
          </section>

          {/* Industry patterns */}
          <section aria-labelledby="industry-heading">
            <h2 id="industry-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Industry Patterns: E-Commerce Bears the Brunt
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              E-commerce and retail accounted for about{" "}
              <strong>{ecommerceShare}% of 2025 digital accessibility lawsuits</strong> nationally
              in{" "}
              <a href={usableNet2025Url} className={inlineLink}>
                UsableNet&apos;s year-end count
              </a>
              , which covers federal and state courts together. New York&apos;s case law reaches
              online-only businesses, so online sellers are sued there whether or not they have
              stores. Recurring defendant profiles:
            </p>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 mb-4">
              <li>
                <strong>Apparel, beauty, and consumer brands</strong> with transactional sites —
                product grids, variant pickers, and checkout flows are where automated scans find
                the most failures.
              </li>
              <li>
                <strong>Food and beverage</strong>: the second-largest category nationally at{" "}
                {industryShare("Food & Beverage")}%, from CPG brands to restaurant groups with
                online ordering.
              </li>
              <li>
                <strong>Healthcare, entertainment, and banking and finance</strong>: much smaller
                shares ({industryShare("Healthcare")}%, {industryShare("Entertainment")}% and{" "}
                {industryShare("Banking & Finance")}% of 2025 filings). Healthcare providers that
                receive HHS funding also have a separate federal web rule under Section 504, with
                a first compliance date of {TITLE_II_DATES.hhsLarge.label}; see the{" "}
                <Link href="/guides/section-504-web-accessibility-deadline" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  Section 504 deadline guide
                </Link>
                .
              </li>
            </ul>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              The common thread is not industry but architecture: template-driven consumer sites
              where one inaccessible component — an unlabeled icon button, a keyboard-trapped
              carousel — repeats across thousands of pages and shows up instantly in a scan. Gauge
              your own site&apos;s red flags with the{" "}
              <Link href="/tools/ada-compliance-risks" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                ADA compliance risk checker
              </Link>
              .
            </p>
          </section>

          {/* Practical steps */}
          <section aria-labelledby="steps-heading">
            <h2 id="steps-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-6">
              Practical Steps for Businesses Serving New York
            </h2>
            <ol className="space-y-4 text-slate-600 dark:text-slate-400 leading-relaxed list-decimal pl-5">
              <li>
                <strong className="text-slate-900 dark:text-white">Assume New York reach.</strong>{" "}
                If your site sells or serves nationally, plaintiffs can and will pick New York as
                the forum. Plan to the standard its courts apply: WCAG 2.1/2.2 Level AA — see our{" "}
                <Link href="/wcag" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG guide
                </Link>
                .
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Audit the flows plaintiffs test.</strong>{" "}
                Home page, search, product pages, cart, checkout, and account signup — with a
                screen reader and keyboard only. A professional{" "}
                <Link href="/services/accessibility-audits" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  accessibility audit
                </Link>{" "}
                should cover exactly these paths first.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Work the checklist.</strong>{" "}
                The failures in New York complaints are predictable: missing alt text, unlabeled
                controls, inaccessible menus, missing focus indicators, keyboard traps. Our{" "}
                <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 checklist
                </Link>{" "}
                covers each with testing guidance.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Fix, don&apos;t mask.</strong>{" "}
                Overlay widgets do not stop New York filings — a substantial share of suits target
                sites that already run one. Remediate components and templates at the source.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Guard against regressions.</strong>{" "}
                Repeat suits follow redesigns. Add automated accessibility checks to CI, retest
                after major releases, and keep an audit trail — post-settlement regressions are a
                fast route to becoming a repeat defendant.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Respond to notices immediately.</strong>{" "}
                Whether it is a user complaint, a demand letter, or a filed complaint, early
                engagement with experienced counsel plus a credible remediation plan consistently
                produces better outcomes than silence.
              </li>
            </ol>
          </section>

          {/* FAQ */}
          <section aria-labelledby="faq-heading">
            <h2 id="faq-heading" className="text-3xl font-bold text-slate-900 dark:text-white mb-10">
              Frequently Asked Questions
            </h2>
            <div className="space-y-6">
              {faqs.map((faq) => (
                <div key={faq.question} className="border border-slate-200 dark:border-slate-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
                    {faq.question}
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>

          <SourcesList
            sources={sources}
            intro="Filing counts and industry shares are read from the site's lawsuit tracker, which holds the figures from the two reports below."
          />

          {/* Disclaimer */}
          <section aria-label="Disclaimer">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Educational Content — Not Legal Advice
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                This page is provided for general educational purposes only and does not constitute
                legal advice. New York case law on website accessibility — including standing
                doctrine and the scope of the State and City Human Rights Laws — continues to
                develop. For advice about your specific situation, consult an attorney experienced
                in digital accessibility litigation.
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Related Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <RelatedContent excludeUrl="/compliance/new-york"
          content="New York website accessibility lawsuits SDNY EDNY human rights law serial plaintiffs ADA WCAG compliance"
          title="Related Resources"
          maxItems={3}
        />
      </section>
    </div>
  )
}
