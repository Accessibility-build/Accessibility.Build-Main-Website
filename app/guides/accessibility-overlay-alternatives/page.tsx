import type { Metadata } from "next"
import Link from "next/link"
import {
  BreadcrumbStructuredData,
  FAQStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertTriangle,
  ArrowRight,
  Code2,
  FileCheck,
  Gavel,
  GraduationCap,
  Search,
  Settings,
  ShieldCheck,
  Wrench,
} from "lucide-react"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { clampDescription } from "@/lib/metadata"
import { SourcesList } from "@/components/compliance/sources-list"
import { AUDIT_MARKET_PRICE, AUTOMATED_COVERAGE } from "@/lib/data/site-facts"
import { keyRulings } from "@/lib/data/lawsuit-statistics"
import { rulingSource, siteSource, SHARED_SOURCES, type PageSource } from "@/lib/data/sources"
import { serviceStartingPrices } from "@/lib/service-pricing"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

// Where the figures on this page come from:
// - FTC order: the "FTC final order against accessiBe" row of keyRulings in
//   lib/data/lawsuit-statistics.ts (proposed 3 January 2025, approved 22 April
//   2025, $1 million; the order's terms as summarised on /tools/overlay-detector).
// - Widget share of sued companies: UsableNet's mid-year 2026 report, as recorded
//   in may2026RegulatorySnapshot in the same file ("roughly 20%").
// - Overlay list prices: the Overlays section of /guides/accessibility-tool-pricing
//   (accessiBe $490, $1,490 and $3,990 a year; UserWay widget plans from $490).
// - Audit prices: AUDIT_MARKET_PRICE (lib/data/site-facts.ts) and our own
//   starting prices in lib/service-pricing.ts.
const ftcOrderRow = keyRulings.find((ruling) => ruling.caseName.includes("accessiBe"))
if (!ftcOrderRow) {
  throw new Error('accessibility-overlay-alternatives: no "accessiBe" row in keyRulings (lib/data/lawsuit-statistics.ts)')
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

const OVERLAY_PLAN_FROM = "$490"
const ownAuditFrom = `$${serviceStartingPrices.audits.toLocaleString("en-US")}`
const ownRemediationFrom = `$${serviceStartingPrices.remediation.toLocaleString("en-US")}`

const textLink = "text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"

const pageSources: PageSource[] = [
  rulingSource("accessiBe", `FTC approves final order requiring accessiBe to pay $1 million (FTC press release, ${ftcOrderDate})`),
  SHARED_SOURCES.usableNetMidYear2026,
  {
    label: "UsableNet, ADA website compliance lawsuit tracker",
    href: "https://info.usablenet.com/ada-website-compliance-lawsuit-tracker",
    note: "Monthly filing counts, including defendants that were running a third-party widget",
  },
  SHARED_SOURCES.toolsBenchmark,
  SHARED_SOURCES.dequeCoverageStudy,
  siteSource("/guides/accessibility-tool-pricing", "Accessibility tool pricing, including overlay list prices (Accessibility.build)"),
  SHARED_SOURCES.auditCostGuide,
  SHARED_SOURCES.lawsuitTracker,
]

// Search Console, Nov 2026: position 6 with a 0.28% click rate, and "can an accessibility
// overlay pass a wcag audit?" at position 2.6 with no clicks. The title now answers the
// question people bring, and names the products they are trying to replace.
const pageTitle = "Accessibility Overlay Alternatives That Pass an Audit"
const pageDescription =
  "No overlay passes a WCAG audit. Compare what replaces accessiBe, UserWay or AudioEye: audits, code fixes, CI testing and training, with costs and legal risk."

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "accessibility overlay alternatives",
    "accessibe alternative",
    "userway alternative",
    "audioeye alternative",
    "overlay replacement",
    "remove accessibility overlay",
    "wcag remediation",
    "accessibility audit vs overlay",
    "ada compliance without overlay",
  ],
  alternates: {
    canonical: "/guides/accessibility-overlay-alternatives",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/guides/accessibility-overlay-alternatives",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Guide`,
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Guide`,
        width: 1200,
        height: 630,
      },
    ],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "Accessibility Overlay Alternatives",
    url: "https://accessibility.build/guides/accessibility-overlay-alternatives",
  },
]

const faqs = [
  {
    question: "Can an accessibility overlay pass a WCAG audit?",
    answer:
      "No. An audit tests the page as people receive it, with screen readers, keyboard only and zoom, against every WCAG success criterion. Overlays cannot write meaningful alt text for complex images, rebuild custom widgets that trap keyboard focus, fix the reading order of the source, or supply accessible names that match what a control does. Their automated repairs are guesses that auditors routinely find wrong, and the widget's own toolbar often fails criteria such as 2.4.11 Focus Not Obscured. Many auditors also test with the widget switched off, because most disabled people use their own assistive technology and never open it. Expect the same findings with or without the overlay.",
  },
  {
    question: "Do accessibility overlays make you compliant?",
    answer: `No. Overlays inject JavaScript that adjusts presentation at runtime, but WCAG conformance depends on the underlying code: semantic structure, accessible names, keyboard operability, focus management, and meaningful alternative text. Automated detection, which overlays rely on, finds only part of the problem. ${AUTOMATED_COVERAGE.sentence} No widget can rewrite broken markup into conformant markup, and the US Federal Trade Commission's final order of ${ftcOrderDate} bars overlay vendor accessiBe from claiming that its automated products can make a website WCAG compliant without evidence to support the claim.`,
  },
  {
    question: "Are overlays ADA compliant?",
    answer: `The ADA does not certify products, so no tool can be 'ADA compliant' on its own. What matters is whether people with disabilities can actually use your site. Sites using overlays continue to be named in ADA lawsuits: UsableNet's mid-year 2026 report found that roughly 20% of the companies sued for digital accessibility had an accessibility widget or overlay installed. On ${ftcOrderDate} the FTC also approved a final order, first proposed on ${FTC_ORDER_PROPOSED}, requiring overlay vendor accessiBe to pay $1 million over claims that its AI tool could make any website WCAG compliant.`,
  },
  {
    question: "What is the lawsuit risk of keeping an overlay installed?",
    answer:
      "Installing an overlay does not reduce your exposure, and several accessibility attorneys argue it can increase it: the widget signals awareness of accessibility obligations while the underlying barriers remain detectable by the same automated scanners plaintiffs' firms use. Overlay vendor contracts also commonly disclaim liability for legal claims, so if you are sued, your organization bears the cost. The durable risk reduction comes from fixing the barriers in your code.",
  },
  {
    question: "What should I do first after removing an overlay?",
    answer:
      "Run an automated scan and a keyboard-only pass to establish a baseline, then commission a professional audit that combines automated and manual testing. Prioritize fixes by user impact: keyboard access, form labels, accessible names, focus visibility, and alt text usually top the list. Our overlay detector tool can confirm the widget is fully removed, including copies loaded through tag managers.",
  },
  {
    question: "Is remediation more expensive than an overlay subscription?",
    answer: `Upfront, usually yes. Published overlay plans start at about ${OVERLAY_PLAN_FROM} a year: accessiBe lists $490, $1,490 and $3,990 a year, and UserWay lists widget plans from $490. ${AUDIT_MARKET_PRICE.sentence} Our own fixed-price audits start at ${ownAuditFrom} and our remediation support at ${ownRemediationFrom}; what remediation costs in total depends on what the audit finds. The difference is what you keep. Remediation changes your codebase, so fixed components stay fixed and your team learns the patterns. An overlay is a subscription that leaves every underlying barrier, and the lawsuit risk that goes with it, in place.`,
  },
  {
    question: "Can I keep an overlay while I remediate?",
    answer:
      "You can, but be aware of the tradeoffs. Overlays can interfere with assistive technology, add page weight, and complicate testing because the widget mutates the DOM you are trying to fix. Many teams remove the overlay at the start of remediation so audits reflect the real user experience. If you keep it temporarily, make sure auditors test with the widget disabled so findings map to your source code.",
  },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What works instead",
      items: [
        "Fixing code, guided by a professional audit",
        "Semantic HTML and design-system fixes",
        "Automated tests in CI",
        "An audit with a VPAT or ACR",
        "Training the team",
      ],
    },
    {
      kind: "todo",
      title: "Before you remove the overlay",
      items: [
        "Compare cost, effort and legal risk for each option",
        "Plan the move in stages, starting with key journeys",
      ],
    },
  ],
}

const tocEntries: GuideTocEntry[] = [
  { id: "why-teams-look-for-alternatives", label: "Why teams are moving away" },
  { id: "the-real-alternatives", label: "The five alternatives" },
  { id: "cost-benefit-comparison-table", label: "Cost and benefit compared" },
  { id: "migration-path", label: "Moving off an overlay" },
  { id: "faq", label: "FAQ" },
]

export default function OverlayAlternativesGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route="/guides/accessibility-overlay-alternatives" title={pageTitle} description={pageDescription} datePublished="2026-07-09" />
      <FAQStructuredData faqs={faqs} />

      <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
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
                    Overlay Alternatives
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero
            route="/guides/accessibility-overlay-alternatives"
            badge="Comparison Guide"
            title="Accessibility Overlay Alternatives That Pass an Audit"
            glance={glance}
          >
            If you are questioning your overlay subscription, you are in
            good company. This guide compares the proven alternatives —
            audits, code remediation, CI testing, and training — by cost,
            effort, and how much legal risk each one actually removes.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* Why teams look for alternatives */}
            <GuideSection id="why-teams-look-for-alternatives">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Why Teams Are Moving Away From Overlays
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Accessibility overlays are third-party JavaScript widgets that
                promise automated ADA and WCAG compliance. We cover how they
                work — and why they fall short technically — in depth in our{" "}
                <Link
                  href="/guides/accessibility-overlays"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2 font-medium"
                >
                  accessibility overlays guide
                </Link>
                . This page focuses on the practical question that follows:
                what should you do instead? Three developments have pushed that
                question to the top of many teams&apos; agendas.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-2">
                      <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <CardTitle className="text-lg">
                      Technical Limits Are Real
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      A runtime JavaScript widget cannot rewrite inaccessible
                      source code into conformant code. It cannot author
                      meaningful alt text, restructure heading hierarchies, fix
                      reading order, or make a custom widget keyboard-operable.
                      The barriers stay in the page for assistive technology
                      users.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-red-100 dark:bg-red-900/30 p-2">
                      <Gavel className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                    <CardTitle className="text-lg">
                      Overlay Sites Still Get Sued
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      <a href={SHARED_SOURCES.usableNetMidYear2026.href} className={textLink}>
                        UsableNet&apos;s mid-year 2026 report
                      </a>{" "}
                      found that roughly 20% of the companies sued for
                      digital accessibility had an accessibility widget or
                      overlay installed. Its monthly tracker keeps counting
                      them, and the latest figure is on our{" "}
                      <Link href="/research/accessibility-lawsuits" className={textLink}>
                        lawsuit tracker
                      </Link>
                      . The widget is not a legal shield.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2">
                      <ShieldCheck className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <CardTitle className="text-lg">
                      Regulators Have Acted
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      On {ftcOrderDate} the FTC{" "}
                      <a href={ftcOrder.sourceUrl} className={textLink}>
                        approved a final order
                      </a>
                      , first proposed on {FTC_ORDER_PROPOSED}, requiring
                      overlay vendor accessiBe to pay $1 million over claims
                      that its AI tool could make any website WCAG compliant.
                      The order also covers reviews and endorsers presented
                      as independent when they were not.
                    </p>
                  </CardContent>
                </Card>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-8">
                Add to that the long-standing criticism from the accessibility
                community itself — the Overlay Fact Sheet has been signed by
                hundreds of practitioners and disability advocates, and the
                National Federation of the Blind has publicly criticized
                overlay marketing — and the case for a different approach is
                straightforward. Not sure whether your site currently runs an
                overlay? Our free{" "}
                <Link
                  href="/tools/overlay-detector"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2 font-medium"
                >
                  overlay detector
                </Link>{" "}
                identifies installed widgets and the vendor behind them.
              </p>
            </GuideSection>

            {/* The real alternatives */}
            <GuideSection id="the-real-alternatives">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                The 5 Real Alternatives, Ranked by Effort and Impact
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-8">
                None of these are as cheap as pasting a script tag — and all of
                them, unlike an overlay, actually change what assistive
                technology users experience. They are listed roughly in the
                order most teams should adopt them.
              </p>
              <ol className="space-y-8">
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    1
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <Search className="h-4 w-4" />
                      Manual Remediation Guided by a Professional Audit
                      <Badge variant="secondary">High impact</Badge>
                      <Badge variant="outline">Medium–high effort</Badge>
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-2">
                      The gold standard. A qualified auditor combines automated
                      scanning with manual keyboard and screen reader testing,
                      produces a prioritized findings report mapped to WCAG 2.2
                      success criteria, and your team (or a remediation
                      partner) fixes the issues in source code. This is the
                      only approach that directly removes the barriers a
                      lawsuit would cite. See our{" "}
                      <Link
                        href="/services/accessibility-audits"
                        className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                      >
                        accessibility audit services
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/services/remediation-support"
                        className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                      >
                        remediation support
                      </Link>
                      .
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    2
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <Code2 className="h-4 w-4" />
                      Semantic HTML and Design-System Fixes
                      <Badge variant="secondary">High impact</Badge>
                      <Badge variant="outline">Medium effort</Badge>
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-2">
                      A large share of common WCAG failures — unlabeled form
                      fields, div-based buttons, missing landmarks, broken
                      heading order — trace back to a handful of shared
                      components. Fixing your design system&apos;s buttons,
                      inputs, modals, and navigation once propagates the fix to
                      every page that uses them. This is the highest-leverage
                      engineering work in accessibility: semantic HTML gives
                      you keyboard support, accessible names, and screen reader
                      behavior for free.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    3
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <Settings className="h-4 w-4" />
                      Automated Testing in CI with axe-core
                      <Badge variant="secondary">Medium impact</Badge>
                      <Badge variant="outline">Low effort</Badge>
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-2">
                      Add axe-core (via jest-axe, Playwright, or Cypress
                      integrations) or Pa11y to your continuous integration
                      pipeline so accessibility regressions fail the build
                      before they ship. Automated checks only catch a portion
                      of WCAG issues, but they catch them on every commit for
                      near-zero marginal cost — the opposite economics of an
                      overlay, which charges annually while fixing nothing in
                      your code. Read our{" "}
                      <Link
                        href="/guides/automated-vs-manual-accessibility-testing"
                        className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                      >
                        automated vs manual testing guide
                      </Link>{" "}
                      for where automation genuinely helps.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    4
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <FileCheck className="h-4 w-4" />
                      Professional Audit Plus VPAT / ACR Documentation
                      <Badge variant="secondary">Medium–high impact</Badge>
                      <Badge variant="outline">Medium effort</Badge>
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-2">
                      If you sell to enterprises, education, or government
                      buyers, a Voluntary Product Accessibility Template
                      (VPAT), completed as an Accessibility Conformance Report,
                      documents your actual WCAG and Section 508 conformance.
                      Unlike an overlay badge, an ACR is produced from real
                      testing evidence, holds up in procurement reviews, and
                      demonstrates the documented good-faith effort that
                      matters in legal contexts.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-4">
                  <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-bold text-lg">
                    5
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 flex-wrap">
                      <GraduationCap className="h-4 w-4" />
                      Team Training
                      <Badge variant="secondary">
                        Compounding impact
                      </Badge>
                      <Badge variant="outline">Low–medium effort</Badge>
                    </h3>
                    <p className="text-muted-foreground leading-relaxed mt-2">
                      Training designers, developers, and content authors on
                      WCAG 2.2 changes the cost curve permanently: teams that
                      understand accessibility stop introducing new barriers,
                      so every future feature ships accessible by default. A
                      practical starting point is working through the{" "}
                      <Link
                        href="/checklists/wcag-2-2"
                        className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                      >
                        WCAG 2.2 checklist
                      </Link>{" "}
                      against a real page your team owns.
                    </p>
                  </div>
                </li>
              </ol>
            </GuideSection>

            {/* Cost/benefit comparison table */}
            <GuideSection id="cost-benefit-comparison-table">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-4">
                Cost and Benefit: Overlay vs Remediation vs Audit +
                Remediation
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Prices below are published list prices, listed with their
                sources in our{" "}
                <Link href="/guides/accessibility-tool-pricing" className={textLink}>
                  tool pricing guide
                </Link>{" "}
                and{" "}
                <Link href={AUDIT_MARKET_PRICE.sourceRoute} className={textLink}>
                  audit cost guide
                </Link>
                ; complex applications cost more. Price does not decide it.
                What decides it is whether the approach removes barriers from
                your code.
              </p>
              <div tabIndex={0} role="region" aria-label="Comparison of accessibility overlay, DIY remediation, and professional audit plus remediation by cost, coverage, and..." className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Comparison of accessibility overlay, DIY remediation, and
                    professional audit plus remediation by cost, coverage, and
                    legal risk
                  </caption>
                  <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-900 dark:text-white">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Factor
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Overlay widget
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        In-house remediation
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Audit + remediation
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Typical cost
                      </th>
                      <td className="px-4 py-3">
                        From about {OVERLAY_PLAN_FROM} a year on published
                        plans, for as long as the widget stays installed
                      </td>
                      <td className="px-4 py-3">
                        Engineering time (varies widely)
                      </td>
                      <td className="px-4 py-3">
                        Audit: published prices of{" "}
                        {AUDIT_MARKET_PRICE.smallSiteRange} for a small
                        business site (ours start at {ownAuditFrom}).
                        Remediation is priced on what the audit finds (our
                        support starts at {ownRemediationFrom}).
                      </td>
                    </tr>
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Fixes source code
                      </th>
                      <td className="px-4 py-3">No</td>
                      <td className="px-4 py-3">Yes</td>
                      <td className="px-4 py-3">Yes</td>
                    </tr>
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Issue coverage
                      </th>
                      <td className="px-4 py-3">
                        Cosmetic adjustments only; automated detection finds
                        part of the problem ({AUTOMATED_COVERAGE.short})
                      </td>
                      <td className="px-4 py-3">
                        Good for known patterns; risks blind spots without
                        expert review
                      </td>
                      <td className="px-4 py-3">
                        Full WCAG 2.2 coverage including manual-only issues
                      </td>
                    </tr>
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Lawsuit risk reduction
                      </th>
                      <td className="px-4 py-3">
                        Minimal — overlay-equipped sites are sued regularly
                      </td>
                      <td className="px-4 py-3">
                        Substantial, proportional to what you fix
                      </td>
                      <td className="px-4 py-3">
                        Strongest — barriers removed and documented
                      </td>
                    </tr>
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Benefit to disabled users
                      </th>
                      <td className="px-4 py-3">
                        Little; widgets can conflict with assistive tech users
                        already have configured
                      </td>
                      <td className="px-4 py-3">Real and permanent</td>
                      <td className="px-4 py-3">Real, permanent, verified</td>
                    </tr>
                    <tr>
                      <th
                        scope="row"
                        className="px-4 py-3 font-medium text-slate-900 dark:text-white"
                      >
                        Long-term value
                      </th>
                      <td className="px-4 py-3">
                        None retained if you cancel the subscription
                      </td>
                      <td className="px-4 py-3">
                        Compounds — fixed components stay fixed
                      </td>
                      <td className="px-4 py-3">
                        Compounds, plus VPAT/ACR evidence for procurement
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </GuideSection>

            {/* Migration path */}
            <GuideSection id="migration-path">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-3">
                <Wrench className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                A Practical Migration Path Off an Overlay
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  You do not need to do everything at once. A realistic
                  sequence for most teams looks like this:
                </p>
              </div>
              <ul className="space-y-3 text-muted-foreground leading-relaxed list-disc pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">
                    Week 1:
                  </strong>{" "}
                  Confirm what is installed with the{" "}
                  <Link
                    href="/tools/overlay-detector"
                    className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                  >
                    overlay detector
                  </Link>
                  , check your contract&apos;s renewal date and cancellation
                  terms, and run a baseline automated scan.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">
                    Weeks 2–4:
                  </strong>{" "}
                  Commission a professional{" "}
                  <Link
                    href="/services/accessibility-audits"
                    className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                  >
                    accessibility audit
                  </Link>{" "}
                  covering your key user journeys, tested with the overlay
                  disabled so findings map to your real code.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">
                    Months 1–3:
                  </strong>{" "}
                  Remediate in priority order — critical keyboard and form
                  barriers first, then names/labels/alt text, then contrast and
                  structure. Fix shared components before individual pages.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">
                    Ongoing:
                  </strong>{" "}
                  Add axe-core checks to CI, remove the overlay script (check
                  tag managers and CMS plugins), publish an accessibility
                  statement, and schedule periodic re-audits.
                </li>
              </ul>
            </GuideSection>

            {/* CTA */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Find Out What Your Overlay Is Hiding
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  Scan any URL with our free overlay detector to identify the
                  installed widget and surface the WCAG violations that remain
                  underneath it.
                </p>
                <div className="flex flex-wrap gap-3 md:col-start-2 md:row-span-2 md:row-start-1 md:flex-col md:items-stretch">
                  <Button asChild size="lg" className="gap-2">
                    <Link href="/tools/overlay-detector">
                      Run the Overlay Detector
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="gap-2">
                    <Link href="/services/remediation-support">
                      Get Remediation Support
                    </Link>
                  </Button>
                </div>
              </div>
            </GuideSection>

            {/* FAQ */}
            <GuideSection id="faq" wide>
              <h2 className="text-2xl sm:text-3xl font-bold mb-6 text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
                {faqs.map((item, i) => (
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
              <SourcesList sources={pageSources} />
            </div>
          </div>
          </GuideBody>

          <GuideAfter>
            <RelatedContent excludeUrl="/guides/accessibility-overlay-alternatives"
              content="accessibility overlay alternative audit remediation wcag compliance testing"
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
