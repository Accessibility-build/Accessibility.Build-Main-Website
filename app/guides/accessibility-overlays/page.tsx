import type { Metadata } from "next"
import {
  ArticleStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  AlertTriangle,
  ShieldX,
  Brain,
  MonitorX,
  Users,
  Search,
  GraduationCap,
  Settings,
  UserCheck,
  Palette,
  Gavel,
  ArrowRight,
} from "lucide-react"
import { getRouteDate } from "@/lib/site-routes"
import { clampDescription } from "@/lib/metadata"
import { SourcesList } from "@/components/compliance/sources-list"
import { AUDIT_MARKET_PRICE, AUTOMATED_COVERAGE } from "@/lib/data/site-facts"
import { keyRulings, may2026RegulatorySnapshot } from "@/lib/data/lawsuit-statistics"
import { lawSource, rulingSource, siteSource, SHARED_SOURCES, type PageSource } from "@/lib/data/sources"
import { serviceStartingPrices } from "@/lib/service-pricing"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

// Facts on this page come from the site's own trackers, so they follow the data:
// - FTC order: the "FTC final order against accessiBe" row of keyRulings in
//   lib/data/lawsuit-statistics.ts (proposed 3 January 2025, approved 22 April
//   2025, $1 million).
// - Widget counts: the UsableNet items of may2026RegulatorySnapshot in the same
//   file, printed as written there.
// - UserWay class action: our 26 May 2026 article
//   (scripts/blog-new/overlay-lawsuits-2026-userway-class-action.mjs) and the two
//   sources it cites. Nothing later than that article is in the repo.
// - State government overlay study and the UsableNet tracker link: the evidence
//   list on /tools/overlay-detector.
const ftcOrderRow = keyRulings.find((ruling) => ruling.caseName.includes("accessiBe"))
if (!ftcOrderRow) {
  throw new Error('accessibility-overlays: no "accessiBe" row in keyRulings (lib/data/lawsuit-statistics.ts)')
}
// Re-bound after the guard so the narrowed type holds inside the page component.
const ftcOrder = ftcOrderRow
const ftcOrderDate = new Date(`${ftcOrder.date}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})
const FTC_ORDER_PROPOSED = "3 January 2025"

const trackerCheckedOn = new Date(`${may2026RegulatorySnapshot.asOfDate}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})
const usableNetMonthly = may2026RegulatorySnapshot.items.find((item) => item.label.startsWith("UsableNet counted"))
// The "roughly 20%" mid-year widget share printed below is from the item
// "UsableNet projects roughly 6,000+ combined filings for 2026" in the same snapshot.

const USABLENET_TRACKER_URL = "https://info.usablenet.com/ada-website-compliance-lawsuit-tracker"
const STATE_OVERLAY_STUDY_URL = "https://www.lflegal.com/2026/10/guest-article-overlays/"
const USERWAY_LFLEGAL_URL = "https://www.lflegal.com/2025/02/userway-overlay-lawsuit/"
const USERWAY_TITLE2_URL = "https://title2.info/article/the-userway-overlay-lawsuit/"
const USERWAY_ARTICLE_ROUTE = "/blog/overlay-lawsuits-2026-userway-class-action"

const ownAuditFrom = `$${serviceStartingPrices.audits.toLocaleString("en-US")}`
const ownRemediationFrom = `$${serviceStartingPrices.remediation.toLocaleString("en-US")}`

const textLink = "text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"

const pageSources: PageSource[] = [
  rulingSource("accessiBe", `FTC approves final order requiring accessiBe to pay $1 million (FTC press release, ${ftcOrderDate})`),
  {
    label: "UsableNet, ADA website compliance lawsuit tracker",
    href: USABLENET_TRACKER_URL,
    note: "Monthly filing counts, including defendants that were running a third-party widget",
  },
  SHARED_SOURCES.usableNetMidYear2026,
  {
    label: "Why Accessibility Overlays Don't Work: Findings from U.S. State Government Websites (Law Office of Lainey Feingold, guest article, 28 October 2026)",
    href: STATE_OVERLAY_STUDY_URL,
  },
  { label: "Law Office of Lainey Feingold, on the UserWay overlay lawsuit", href: USERWAY_LFLEGAL_URL },
  { label: "Title2.info, the UserWay overlay lawsuit", href: USERWAY_TITLE2_URL },
  siteSource(USERWAY_ARTICLE_ROUTE, "The UserWay class action, our article of 26 May 2026 (Accessibility.build)"),
  lawSource("section-508", "Section508.gov", "The Revised 508 Standards incorporate WCAG 2.0 Level AA"),
  SHARED_SOURCES.toolsBenchmark,
  SHARED_SOURCES.dequeCoverageStudy,
  siteSource("/cases/robles-v-dominos", "Robles v. Domino's Pizza case study (Accessibility.build)"),
  SHARED_SOURCES.lawsuitTracker,
  SHARED_SOURCES.auditCostGuide,
]

export const metadata: Metadata = {
  title:
    "Accessibility Overlays: Why They Fail & What To Do Instead",
  description:
    clampDescription("Learn why accessibility overlays like accessiBe, UserWay, and AudioEye don't work. Understand the legal risks, technical limitations, and better alternatives for WCAG compliance."),
  keywords: [
    "accessibility overlay",
    "accessibe alternative",
    "userway alternative",
    "overlay widget",
    "do accessibility overlays work",
    "overlay compliance",
    "accessibility widget problems",
    "wcag overlay",
    "ada overlay",
    "accessibility overlay lawsuit",
  ],
  alternates: {
    canonical: "https://accessibility.build/guides/accessibility-overlays",
  },
  openGraph: {
    title:
      "Accessibility Overlays: What They Are, Why They Fail & What To Do Instead",
    description:
      "Learn why accessibility overlays like accessiBe, UserWay, and AudioEye don't work. Understand the legal risks, technical limitations, and better alternatives for WCAG compliance.",
    url: "https://accessibility.build/guides/accessibility-overlays",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "Accessibility Overlays: What They Are, Why They Fail & What To Do Instead",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Accessibility Overlays: What They Are, Why They Fail & What To Do Instead",
    description:
      "Learn why accessibility overlays like accessiBe, UserWay, and AudioEye don't work. Understand the legal risks, technical limitations, and better alternatives for WCAG compliance.",
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "Accessibility Overlays",
    url: "https://accessibility.build/guides/accessibility-overlays",
  },
]

const faqItems = [
  {
    question: "Are all accessibility overlays bad?",
    answer:
      "Most accessibility professionals agree that overlay widgets that claim to automatically fix accessibility issues are ineffective and can cause harm. They cannot replace proper remediation. Some vendors offer useful supplementary tools such as monitoring dashboards, but the auto-fix widget approach has been widely criticized by disability advocacy organizations, including the National Federation of the Blind.",
  },
  {
    question: "Can I get sued for using an overlay?",
    answer: `Yes. An overlay leaves the barriers in the page, so it leaves the legal exposure too, and no product can guarantee that a website is immune from a lawsuit. UsableNet's lawsuit tracker reports each month how many newly sued defendants were running a third-party accessibility widget; the latest count is in the legal risks section of this guide. Regulators have acted against the marketing as well: on ${ftcOrderDate} the US Federal Trade Commission approved a final order requiring overlay vendor accessiBe to pay $1 million over claims that its AI tool could make any website WCAG compliant. In February 2026 a federal magistrate judge recommended that key parts of a customer's class action against UserWay proceed.`,
  },
  {
    question: "How do I remove an overlay from my site?",
    answer:
      "Removing an overlay typically involves deleting the vendor's JavaScript snippet from your site's HTML or tag manager configuration. Check your theme files, CMS plugins, or Google Tag Manager for the overlay script. After removal, conduct a thorough accessibility audit to identify and fix the underlying issues the overlay was masking.",
  },
  {
    question: "What is the Overlay Fact Sheet?",
    answer:
      "The Overlay Fact Sheet (overlayfactsheet.com) is a joint statement signed by hundreds of accessibility practitioners, disability advocates, and organizations. It documents the technical limitations of overlays, the harm they cause to disabled users, and why they should not be used as a substitute for genuine accessibility remediation.",
  },
  {
    question: "Do overlays help with Section 508 compliance?",
    answer:
      "No. Section 508 requires federal agencies and their contractors to meet specific technical standards based on WCAG 2.0 Level AA. Overlays cannot satisfy these requirements because they do not modify the underlying source code or fix structural accessibility issues. Federal agencies have been specifically advised against relying on overlay solutions.",
  },
  {
    question: "How much does real accessibility remediation cost?",
    answer: `It starts with an audit, and audit prices are published. ${AUDIT_MARKET_PRICE.sentence} Our own fixed-price WCAG 2.2 AA audits start at ${ownAuditFrom}. Remediation is priced separately because it depends on what the audit finds: our remediation support starts at ${ownRemediationFrom}, and we know of no reliable published market range for remediation, so this guide does not quote one. Each published audit price and its source is listed in our audit cost guide at accessibility.build/guides/accessibility-audit-cost.`,
  },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What works instead",
      items: [
        "A proper accessibility audit",
        "Training developers on WCAG 2.2",
        "Automated tests in CI/CD",
        "Testing with people who use assistive technology",
        "Accessibility built into the design system",
      ],
    },
    {
      kind: "todo",
      title: "What a widget leaves you with",
      items: [
        "The barriers in your own code",
        "The legal duty, which stays with you",
        "The risk of a claim: sites with widgets are still sued",
      ],
    },
  ],
}

const tocEntries: GuideTocEntry[] = [
  { id: "what-are-accessibility-overlays", label: "What overlays are" },
  { id: "why-overlays-cannot-fix-accessibility", label: "Why they cannot fix it" },
  { id: "legal-risks", label: "Legal risks" },
  { id: "what-to-do-instead", label: "What to do instead" },
  { id: "faq", label: "FAQ" },
]

export default function AccessibilityOverlaysGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <ArticleStructuredData
        headline="Accessibility Overlays: What They Are, Why They Fail, and What To Do Instead"
        description="Learn why accessibility overlays like accessiBe, UserWay, and AudioEye don't work. Understand the legal risks, technical limitations, and better alternatives for WCAG compliance."
        author={{
          name: "Khushwant Parihar",
          url: "https://accessibility.build/about",
        }}
        publisher={{
          name: "Accessibility.build",
          logo: "https://accessibility.build/android-chrome-512x512.png",
        }}
        datePublished="2025-03-30"
        dateModified={getRouteDate("/guides/accessibility-overlays") ?? "2025-03-30"}
        image="https://accessibility.build/og-image.png"
        url="https://accessibility.build/guides/accessibility-overlays"
        wordCount={2500}
        keywords={[
          "accessibility overlay",
          "accessibe alternative",
          "userway alternative",
          "overlay widget",
          "wcag overlay",
          "ada overlay",
          "accessibility overlay lawsuit",
          "overlay compliance",
        ]}
      />

      {/* FAQ Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }),
        }}
      />

      <div className="min-h-screen pt-12 bg-gradient-to-br from-amber-50/50 via-background to-red-50/50 dark:from-amber-950/10 dark:via-background dark:to-red-950/10">
        {/* Breadcrumb Navigation */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className={cn(guideContainer, "py-3")}>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link
                    href="/"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">
                  /
                </li>
                <li>
                  <Link
                    href="/guides"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Guides
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">
                  /
                </li>
                <li>
                  <span className="text-slate-900 dark:text-white font-medium">
                    Accessibility Overlays
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        {/* Hero Section */}
        <article>
          <GuideHero
            route="/guides/accessibility-overlays"
            badge="Expert Guide"
            title="Accessibility Overlays: What They Are, Why They Fail, and What To Do Instead"
            glance={glance}
          >
            Accessibility overlay widgets promise one-click WCAG compliance,
            but the reality is far more complicated. This guide explains
            what overlays are, why they fail, the legal risks they carry,
            and what you should do instead.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* What Are Accessibility Overlays? */}
            <GuideSection id="what-are-accessibility-overlays">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                What Are Accessibility Overlays?
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Accessibility overlays are third-party JavaScript widgets that
                  get injected into a website with the promise of automatically
                  detecting and fixing accessibility issues. They typically
                  appear as a small toolbar icon (often a wheelchair symbol or
                  person icon) in the corner of a webpage, offering features
                  like text resizing, contrast adjustments, and cursor
                  enlargement.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Common overlay vendors include{" "}
                  <strong>accessiBe</strong>,{" "}
                  <strong>UserWay</strong>,{" "}
                  <strong>AudioEye</strong>,{" "}
                  <strong>EqualWeb</strong>, and{" "}
                  <strong>Recite Me</strong>. These products are typically sold
                  as SaaS subscriptions and marketed as a quick, low-cost
                  solution to meet ADA, WCAG, and other accessibility
                  requirements.
                </p>
                <p className="text-muted-foreground leading-relaxed">
                  Overlay vendors claim their AI-powered technology can
                  automatically scan, detect, and remediate accessibility
                  barriers without requiring changes to the underlying source
                  code. In reality, these claims do not hold up under scrutiny.
                  Overlays attempt to patch the front end at runtime using
                  JavaScript, but they cannot address the structural, semantic,
                  and content-level issues that make a website inaccessible.
                </p>
              </div>
            </GuideSection>

            {/* Why Overlays Cannot Fix Accessibility */}
            <GuideSection id="why-overlays-cannot-fix-accessibility">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Why Overlays Cannot Fix Accessibility
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                There are fundamental technical and practical reasons why
                overlay widgets cannot deliver on their promises. Here are the
                four most critical limitations.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2">
                      <Search className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <CardTitle className="text-lg">
                      Limited Detection Capability
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      An overlay can only repair what software can detect,
                      and automated detection finds part of the problem.{" "}
                      {AUTOMATED_COVERAGE.sentence}{" "}
                      {AUTOMATED_COVERAGE.byVolumeCaveat} Reading order,
                      meaningful alternative text and logical content
                      structure are among the things a person has to check.
                      See the{" "}
                      <Link href={AUTOMATED_COVERAGE.benchmarkRoute} className={textLink}>
                        testing tools benchmark
                      </Link>{" "}
                      and{" "}
                      <a href={AUTOMATED_COVERAGE.dequeUrl} className={textLink}>
                        Deque&apos;s study
                      </a>
                      .
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-red-100 dark:bg-red-900/30 p-2">
                      <Brain className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                    <CardTitle className="text-lg">
                      No Content Understanding
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Overlays cannot understand the context or meaning of your
                      content. They cannot write accurate alt text for images,
                      determine if link text is descriptive, or ensure that form
                      labels make sense in context. These tasks require human
                      comprehension.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-orange-100 dark:bg-orange-900/30 p-2">
                      <MonitorX className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                    </div>
                    <CardTitle className="text-lg">
                      Introduces New Barriers
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Overlays frequently introduce new accessibility problems
                      including focus traps, screen reader conflicts, keyboard
                      navigation issues, and performance degradation. The widget
                      itself can become an obstacle for the very users it claims
                      to help.
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2">
                      <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <CardTitle className="text-lg">
                      One-Size-Fits-All Fails
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Disabled users have diverse needs. A blind screen reader
                      user, a person with low vision, someone with motor
                      disabilities, and a person with cognitive differences all
                      interact with the web differently. A single widget cannot
                      address this spectrum of needs.
                    </p>
                  </CardContent>
                </Card>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-8">
                The new barriers are documented. A{" "}
                <a href={STATE_OVERLAY_STUDY_URL} className={textLink}>
                  study of US state government websites
                </a>
                , published on 28 October 2026 as a guest article on Lainey
                Feingold&apos;s site by Alison Walden and Matt Vitale of
                Publicis Sapient, found seven states using overlays from five
                companies. When the authors tested the overlay features,
                several made things worse: a low-vision mode sometimes reduced
                contrast, enlarged text covered other controls, a
                &ldquo;simplify page&rdquo; mode kept link text but stopped
                the links working, one overlay could not be operated by
                keyboard, and one &ldquo;blind&rdquo; profile started reading
                aloud over the user&apos;s own screen reader.
              </p>
            </GuideSection>

            {/* Legal Risks */}
            <GuideSection id="legal-risks">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Gavel className="h-7 w-7 text-red-600 dark:text-red-400" />
                Legal Risks of Using Overlays
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  An overlay does not protect an organization from an
                  accessibility lawsuit. No product can guarantee that a
                  website is accessible or immune from a claim, and three
                  things on the public record show how that plays out: sites
                  running widgets are still sued, a regulator has acted
                  against a vendor&apos;s compliance claims, and a customer is
                  suing a vendor over its legal protection promise.
                </p>

                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">
                  Sites with widgets are still sued
                </h3>
                {usableNetMonthly ? (
                  <p className="text-muted-foreground leading-relaxed mb-4">
                    From our{" "}
                    <Link href="/research/accessibility-lawsuits" className={textLink}>
                      lawsuit tracker
                    </Link>
                    , checked on {trackerCheckedOn}: {usableNetMonthly.detail} The counts
                    come from{" "}
                    <a href={USABLENET_TRACKER_URL} className={textLink}>
                      UsableNet&apos;s tracker
                    </a>
                    .
                  </p>
                ) : null}
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The half-year picture is similar.{" "}
                  <a href={SHARED_SOURCES.usableNetMidYear2026.href} className={textLink}>
                    UsableNet&apos;s mid-year 2026 report
                  </a>{" "}
                  found that roughly 20% of the companies sued for digital
                  accessibility had an accessibility widget or overlay
                  installed.
                </p>

                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">
                  The FTC order against accessiBe
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  On {ftcOrderDate} the US Federal Trade Commission{" "}
                  <a href={ftcOrder.sourceUrl} className={textLink}>
                    approved a final order
                  </a>{" "}
                  requiring overlay vendor accessiBe to pay $1 million. The
                  order, first proposed on {FTC_ORDER_PROPOSED}, followed
                  claims that the company&apos;s AI tool could make any
                  website WCAG compliant, and reviews that were presented as
                  independent. It bars accessiBe from claiming that its
                  automated products can make a website WCAG compliant, or
                  keep it compliant, without evidence to support the claim. Our{" "}
                  <Link href="/cases/ftc-accessibe-order" className={textLink}>
                    case study of the order
                  </Link>{" "}
                  goes through the complaint and what the order leaves open.
                </p>

                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">
                  The UserWay class action
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Bloomsybox, a small online flower delivery business, filed a
                  class action against overlay vendor UserWay. According to
                  the complaint, Bloomsybox subscribed to the overlay in 2023
                  and was served with an ADA website accessibility lawsuit
                  about six months later. The complaint says the overlay had
                  not fixed problems such as missing alternative text and
                  broken keyboard navigation, and that the advertised
                  &ldquo;$1 million legal protection&rdquo; did not stop the
                  business being sued. It claims breach of contract,
                  violation of the Delaware Consumer Fraud Act, violation of
                  the Magnuson-Moss Warranty Act and negligent
                  misrepresentation.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  In February 2026, after UserWay moved to dismiss, a federal
                  magistrate judge recommended that key parts of the case
                  proceed. A recommendation of that kind does not decide the
                  merits, and these are allegations, not findings. That was
                  the position when we covered the case on 26 May 2026 in{" "}
                  <Link href={USERWAY_ARTICLE_ROUTE} className={textLink}>
                    our article on the UserWay class action
                  </Link>
                  ; the accounts by{" "}
                  <a href={USERWAY_LFLEGAL_URL} className={textLink}>
                    Lainey Feingold
                  </a>{" "}
                  and{" "}
                  <a href={USERWAY_TITLE2_URL} className={textLink}>
                    Title2.info
                  </a>{" "}
                  have the detail.
                </p>

                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mt-8 mb-3">
                  Where the duty comes from
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The duty to make a website usable does not depend on which
                  tools are installed. In{" "}
                  <Link href="/cases/robles-v-dominos" className={textLink}>
                    Robles v. Domino&apos;s Pizza
                  </Link>
                  , the Ninth Circuit ruled in 2019 that the ADA applies to
                  Domino&apos;s website and mobile app. A widget does not
                  change the code that assistive technology reads, and that
                  code is what a tester or a claimant will look at.
                </p>
                <div className="rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/20 p-4 mt-6">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-red-800 dark:text-red-300 leading-relaxed">
                      <strong>Important:</strong> Overlay vendor contracts
                      often disclaim liability for accessibility lawsuits. If
                      you are sued, the overlay vendor is unlikely to cover
                      your legal costs or settlement. Your organization bears
                      full legal responsibility.
                    </p>
                  </div>
                </div>
              </div>
            </GuideSection>

            {/* What To Do Instead */}
            <GuideSection id="what-to-do-instead">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                What To Do Instead
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                Genuine accessibility requires integrating inclusive design and
                development practices into your workflow. Here are five
                effective alternatives to overlay widgets.
              </p>
              <ol className="space-y-6">
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    1
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Search className="h-4 w-4" />
                      Conduct Proper Accessibility Audits
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-1">
                      Hire qualified accessibility professionals to perform a
                      comprehensive audit combining automated scanning with
                      manual expert testing. A thorough audit identifies the
                      full range of barriers, not just the subset that tools
                      can detect. Published prices for a small business site
                      run from roughly {AUDIT_MARKET_PRICE.smallSiteRange};
                      our{" "}
                      <Link href={AUDIT_MARKET_PRICE.sourceRoute} className={textLink}>
                        audit cost guide
                      </Link>{" "}
                      lists each one with its source, and our own{" "}
                      <Link href="/services/accessibility-audits" className={textLink}>
                        fixed-price audits
                      </Link>{" "}
                      start at {ownAuditFrom}.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    2
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <GraduationCap className="h-4 w-4" />
                      Train Your Development Team on WCAG 2.2
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-1">
                      Invest in training your designers, developers, and
                      content creators on WCAG 2.2 guidelines. Teams that
                      understand accessibility build it in from the start,
                      which is far cheaper and more effective than trying to
                      bolt it on after the fact.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    3
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Integrate Automated Testing into CI/CD
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-1">
                      Use tools like axe-core, Pa11y, or Lighthouse in your
                      continuous integration pipeline to catch regressions
                      early. Automated tests work best as a safety net alongside
                      manual testing, not as a replacement for it.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    4
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <UserCheck className="h-4 w-4" />
                      Test with Real Assistive Technology Users
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-1">
                      Include people with disabilities in your usability
                      testing. Screen reader users, keyboard-only users, and
                      people with cognitive disabilities provide insights that
                      no automated tool or overlay can replicate.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    5
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      <Palette className="h-4 w-4" />
                      Build Accessibility into Your Design System
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-1">
                      Create reusable, accessible components in your design
                      system. When buttons, forms, modals, and navigation
                      components are accessible by default, every page built
                      with them inherits those qualities automatically.
                    </p>
                  </div>
                </li>
              </ol>
            </GuideSection>

            {/* CTA Section */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <div className="flex justify-center mb-4">
                  <div className="rounded-full bg-amber-100 dark:bg-amber-900/40 p-3">
                    <ShieldX className="h-8 w-8 text-amber-600 dark:text-amber-400" />
                  </div>
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Check If Your Site Uses an Overlay
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  Use our free Overlay Detector tool to scan any website for
                  overlay widgets. See which vendor is installed and discover
                  real WCAG violations the overlay fails to fix.
                </p>
                <Button asChild size="lg" className="gap-2">
                  <Link href="/tools/overlay-detector">
                    Scan Your Site Now
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </GuideSection>

            {/* FAQ Section */}
            <GuideSection id="faq" wide>
              <h2 className="text-2xl sm:text-3xl font-bold mb-6 text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
                {faqItems.map((item, i) => (
                  <details
                    key={i}
                    className="group border rounded-lg p-4 bg-card"
                  >
                    <summary className="cursor-pointer font-medium list-none flex items-center justify-between">
                      {item.question}
                      <span className="ml-2 text-muted-foreground group-open:rotate-180 transition-transform">
                        &#9662;
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </GuideSection>

          {/* Sources */}
          <div className="pb-12 px-4 sm:px-6">
            <div className="container mx-auto max-w-4xl">
              <SourcesList
                sources={pageSources}
                intro={`Lawsuit and enforcement figures are the ones in our lawsuit tracker, last checked on ${trackerCheckedOn}. The UserWay case is as we reported it on 26 May 2026.`}
              />
            </div>
          </div>
          </GuideBody>

          <GuideAfter>
            <RelatedContent excludeUrl="/guides/accessibility-overlays"
              content="accessibility overlay audit compliance alternative"
              title="Related Tools & Resources"
              maxItems={6}
              showDescriptions={true}
            />
          </GuideAfter>
        </article>
      </div>
    </>
  )
}
