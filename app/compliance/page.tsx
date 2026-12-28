import type { Metadata } from "next"
import Link from "next/link"
import {
  FAQStructuredData,
  BreadcrumbStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { clampDescription } from "@/lib/metadata"
import { WcagVersionByLaw } from "@/components/compliance/wcag-version-by-law"
import { lawsSummary } from "@/lib/data/accessibility-laws"

const pageTitle = "Accessibility Compliance Guides: ADA, EAA, 508"

export const metadata: Metadata = {
  title: pageTitle,
  description:
    clampDescription("Plain-English guides to web accessibility law: the ADA, European Accessibility Act, Section 508, EN 301 549, and California and New York state requirements: deadlines, standards, penalties."),
  keywords: [
    "accessibility compliance",
    "web accessibility laws",
    "ADA compliance guide",
    "european accessibility act",
    "section 508",
    "EN 301 549",
    "california accessibility law",
    "new york accessibility law",
    "canada accessibility law",
    "ai accessibility law",
    "accessibility compliance deadlines",
    "WCAG legal requirements",
  ],
  alternates: {
    canonical: "/compliance",
  },
  openGraph: {
    title: pageTitle,
    description:
      "Jurisdiction-by-jurisdiction guides to accessibility law: ADA, EAA, Section 508, EN 301 549, California, and New York: what applies to you and what to do about it.",
    url: "/compliance",
    type: "website",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Compliance`,
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description:
      "Which accessibility laws apply to you? Guides to the ADA, EAA, Section 508, EN 301 549, and key US state laws: standards, deadlines, and penalties.",
    images: [`/api/og?title=${encodeURIComponent(pageTitle)}&section=Compliance`],
  },
}

const faqs = [
  {
    question: "Which accessibility law applies to my website?",
    answer:
      "Usually more than one. A US business open to the public falls under ADA Title III; if it has customers or operations in California or New York, state laws like the Unruh Act add statutory damages on top. Selling products or covered services to EU consumers brings the European Accessibility Act into play, and selling to the US federal government triggers Section 508 procurement requirements. The practical convergence point is WCAG: conforming to WCAG 2.1/2.2 Level AA addresses the technical core of every major regime at once.",
  },
  {
    question: "What technical standard should I build to?",
    answer:
      "WCAG 2.2 Level AA is the safest single target today. The DOJ's ADA Title II rule requires WCAG 2.1 AA, the EU's EN 301 549 incorporates WCAG 2.1 AA, and Section 508 formally requires WCAG 2.0 AA. Because WCAG 2.x versions are backwards-compatible, content that meets 2.2 AA satisfies all three baselines. Building to 2.2 AA also covers the criteria newer laws and procurement requirements are starting to reference.",
  },
  {
    question: "What is the difference between a law and a standard like EN 301 549 or WCAG?",
    answer:
      "Laws (the ADA, the European Accessibility Act, Section 508, state statutes) create the legal obligation and the enforcement mechanism: lawsuits, regulators, procurement rules. Standards (WCAG, EN 301 549) define the technical test for what 'accessible' means. Laws point at standards: the EAA points at EN 301 549, which points at WCAG 2.1 AA; the ADA Title II rule points directly at WCAG 2.1 AA. You comply with a law by conforming to the standard it references and meeting its process duties, such as accessibility statements and feedback channels.",
  },
  {
    question: "Where do I start if I'm not compliant with any of these?",
    answer:
      "Start with an audit of your highest-traffic user journeys against WCAG 2.2 AA; that tells you your real exposure under every regime at once. Fix blocking barriers in core flows first (navigation, forms, checkout, login), publish an accessibility statement, and add automated checks to your development pipeline so regressions get caught. Then work through the jurisdiction-specific duties (VPATs for federal sales, EAA service information for EU markets) from a foundation that is already solid.",
  },
]

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Compliance", url: "https://accessibility.build/compliance" },
]

const guides = [
  {
    href: "/compliance/deadlines",
    region: "All jurisdictions · Calendar",
    title: "Compliance Deadlines Calendar",
    subtitle: "Every dated deadline, 2026 to 2030",
    description:
      "Every dated digital accessibility deadline across the US, EU, UK, Ireland and Canada, each with its primary source and status, filterable by region and downloadable as .ics calendar files.",
    facts: ["Primary source on every row", "Subscribe or download as .ics"],
  },
  {
    href: "/compliance/title-ii",
    region: "United States · State and local government",
    title: "ADA Title II",
    subtitle: "The 2024 web rule, with free tools",
    description:
      "Find your compliance date (26 April 2027 or 2028), follow the court challenge to the extension, see the five exceptions, and check PDFs privately in your browser.",
    facts: ["Deadline checker + rule tracker", "Free PDF check, nothing uploaded"],
  },
  {
    href: "/compliance/ada",
    region: "United States",
    title: "ADA",
    subtitle: "Americans with Disabilities Act",
    description:
      "The US law behind thousands of website lawsuits a year. Titles II and III, the WCAG 2.1 AA rule for state and local governments, and what private businesses must do.",
    facts: ["Private lawsuits + DOJ enforcement", "Title II: WCAG 2.1 AA required"],
  },
  {
    href: "/compliance/section-508",
    region: "United States · Federal",
    title: "Section 508",
    subtitle: "Rehabilitation Act",
    description:
      "Binding on federal agencies and every vendor that sells them technology. The 2017 refresh, WCAG 2.0 AA baseline, and how VPATs and ACRs work in procurement.",
    facts: ["Federal agencies + vendors", "WCAG 2.0 AA baseline · VPAT/ACR"],
  },
  {
    href: "/compliance/eaa",
    region: "European Union",
    title: "EAA",
    subtitle: "European Accessibility Act",
    description:
      "The EU law covering e-commerce, banking, e-books, transport, and consumer devices, including non-EU companies selling into the EU. Applies since June 28, 2025.",
    facts: ["Applied June 28, 2025", "Reaches non-EU sellers"],
  },
  {
    href: "/compliance/en-301-549",
    region: "European Union · Standard",
    title: "EN 301 549",
    subtitle: "Harmonized ICT accessibility standard",
    description:
      "The technical standard behind EU accessibility law. Chapter structure for web, documents, and software, WCAG incorporation, and version history from v1.1.2 to v4.1.1.",
    facts: ["v3.2.1 cited for the WAD only", "v4.1.1 published, EAA citation pending"],
  },
  {
    href: "/compliance/en-301-549-v4",
    region: "European Union · Standard",
    title: "EN 301 549 V4.1.1",
    subtitle: "The 2026 edition, clause by clause",
    description:
      "What changed from v3.2.1: six WCAG 2.2 criteria, the user-preferences rework, total conversation and real-time text, Annex ZB and the A.2 conformance tables, a migration list, and the legal status until the Official Journal citation.",
    facts: ["WCAG 2.2 AA in clauses 9 to 11", "Built for the EAA; not yet cited in the Official Journal"],
  },
  {
    href: "/compliance/uk",
    region: "United Kingdom",
    title: "United Kingdom",
    subtitle: "Equality Act 2010 & PSBAR",
    description:
      "The outcome-based UK regime: the Equality Act's anticipatory reasonable-adjustments duty for every service provider, PSBAR's mandatory statements for the public sector, and the new statutory Services Code of Practice in force since August 2026.",
    facts: ["Anticipatory duty, no named standard", "GDS monitors against WCAG 2.2 AA"],
  },
  {
    href: "/compliance/eaa-ireland",
    region: "Ireland",
    title: "Ireland",
    subtitle: "EAA via S.I. No. 636/2023",
    description:
      "Ireland enforces the European Accessibility Act with criminal penalties: fines up to EUR 60,000 and up to 18 months imprisonment on indictment, six sectoral regulators, and personal liability for company officers.",
    facts: ["Criminal offence + officer liability", "Six regulators, CCPC to Central Bank"],
  },
  {
    href: "/compliance/india",
    region: "India",
    title: "India",
    subtitle: "RPwD Act 2016 & IS 17802",
    description:
      "India mandates IS 17802, its adoption of EN 301 549 with WCAG 2.1 AA inside, and draft 2026 rules would add turnover-based deadlines, public machine-readable conformance reports, grievance officers and licence sanctions, reaching businesses abroad that serve Indian users.",
    facts: ["IS 17802 mandatory since May 2023", "Draft 2026 rules: ACRs and deadlines, not yet notified"],
  },
  {
    href: "/compliance/canada",
    region: "Canada",
    title: "Canada",
    subtitle: "Accessible Canada Act & SOR/2025-255",
    description:
      "The 2025 digital rules are final law: federally regulated organisations must make new and updated web content meet CAN/ASC-EN 301 549 from 5 December 2027 or 2028, alongside Ontario's AODA, Manitoba and Quebec.",
    facts: ["Final law, in force from Dec 2027", "WCAG 2.1 AA via CAN/ASC-EN 301 549"],
  },
  {
    href: "/compliance/australia",
    region: "Australia",
    title: "Australia",
    subtitle: "Disability Discrimination Act 1992 & AHRC Guidelines",
    description:
      "No Act names a web standard: section 24 of the Disability Discrimination Act makes discrimination in services unlawful and is enforced by complaint, the Human Rights Commission's 2025 guidelines recommend WCAG 2.2 AA without binding force, and a few binding instruments name WCAG for sectors such as public transport and telecommunications.",
    facts: ["Complaint-based; the Act names no standard", "WCAG 2.1 AA binding for new transport digital services"],
  },
  {
    href: "/compliance/ai",
    region: "EU · US · Canada",
    title: "AI and Accessibility Law",
    subtitle: "EU AI Act, Colorado & California",
    description:
      "EU AI Act Article 50(5) and 16(l), Colorado's WCAG 2.2 draft rule, California ADMT notices and AI hiring accommodation rules in one table, with a checklist for accessible AI notices and chat.",
    facts: ["Article 50(5) applies since Aug 2026", "Colorado names WCAG 2.2 (draft)"],
  },
  {
    href: "/compliance/california",
    region: "United States · California",
    title: "California",
    subtitle: "Unruh Act & state requirements",
    description:
      "The most expensive US jurisdiction for accessibility claims: statutory damages of $4,000 minimum per violation under the Unruh Civil Rights Act, plus state-sector rules.",
    facts: ["$4,000 min. per violation", "Top litigation jurisdiction"],
  },
  {
    href: "/compliance/new-york",
    region: "United States · New York",
    title: "New York",
    subtitle: "State & city human rights laws",
    description:
      "The busiest venue for federal web accessibility filings, with state and city human rights laws that extend protections beyond the federal ADA baseline.",
    facts: ["Most federal filings of any state", "State + NYC human rights laws"],
  },
]

export default function ComplianceHubPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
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
                  <span className="text-slate-900 dark:text-white font-medium">
                    Compliance
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <header className="max-w-3xl mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-xs font-semibold uppercase tracking-wide mb-5">
              <span aria-hidden="true">●</span>
              Compliance Guides · Updated November 2026
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight mb-6 leading-tight">
              Accessibility Compliance, Jurisdiction by Jurisdiction
            </h1>
            <p className="text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
              Web accessibility is regulated by overlapping laws on both sides
              of the Atlantic, and most organizations answer to more than one.
              These guides explain each regime in plain English: who it
              applies to, which technical standard it references, how it is
              enforced, and what to do about it. The good news: they all
              converge on WCAG, so one solid remediation program addresses
              them together.
            </p>
          </header>

          <div
            className="max-w-3xl rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 mb-12"
            role="note"
          >
            <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
              <strong>Not legal advice.</strong> These guides are educational
              information about accessibility laws and standards, not legal
              advice. Obligations depend on your jurisdiction, sector, and
              specific facts, so consult a qualified lawyer before making
              compliance decisions.
            </p>
          </div>

          <p className="max-w-3xl mb-12 text-slate-700 dark:text-slate-300 leading-relaxed">
            Not sure which of these laws covers you? The{" "}
            <Link href="/tools/accessibility-law-finder" className="text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
              Accessibility Law Finder
            </Link>{" "}
            sorts them for your organisation in a few questions, with the reason for each.
          </p>

          <section aria-labelledby="guides-heading" className="mb-16">
            <h2 id="guides-heading" className="sr-only">
              Compliance guides
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {guides.map((guide) => (
                <Link
                  key={guide.href}
                  href={guide.href}
                  className="group flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-md transition-all"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-2">
                    {guide.region}
                  </p>
                  <h3 className="text-2xl font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {guide.title}
                  </h3>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-3">
                    {guide.subtitle}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4 flex-grow">
                    {guide.description}
                  </p>
                  <ul className="space-y-1.5 mb-4">
                    {guide.facts.map((fact) => (
                      <li
                        key={fact}
                        className="text-xs text-slate-500 dark:text-slate-400 flex items-start gap-2"
                      >
                        <span aria-hidden="true" className="text-blue-500 mt-0.5">
                          ✓
                        </span>
                        {fact}
                      </li>
                    ))}
                  </ul>
                  <span className="text-sm font-medium text-blue-600 dark:text-blue-400">
                    Read the guide{" "}
                    <span aria-hidden="true" className="inline-block group-hover:translate-x-0.5 transition-transform">
                      →
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </section>

          <section className="max-w-3xl mb-16">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              One standard underneath them all
            </h2>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              Every regime above ultimately points at the Web Content
              Accessibility Guidelines. The ADA Title II rule requires{" "}
              <Link href="/wcag" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                WCAG
              </Link>{" "}
              2.1 AA, EN 301 549 incorporates WCAG 2.1 AA for the EU, and
              Section 508 incorporates WCAG 2.0 AA. Because WCAG versions are
              backwards-compatible, conforming to the{" "}
              <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                WCAG 2.2 AA checklist
              </Link>{" "}
              puts you at or ahead of the technical baseline in every
              jurisdiction on this page.
            </p>
            <div tabIndex={0} role="region" aria-label="The nine regimes side by side. Eight were last reviewed on 11 November 2026 and Australia on 28 December 2026. Each links to its full guide." className="mt-8 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
              <table className="w-full border-collapse text-sm">
                <caption className="px-4 py-3 text-left text-sm text-slate-600 dark:text-slate-400">
                  The nine regimes side by side. Eight were last reviewed on 11 November 2026 and Australia on 28 December 2026. Each links to its full guide.
                </caption>
                <thead>
                  <tr>
                    {["Regime", "Who it covers", "Technical standard", "Key date", "How it is enforced"].map((h) => (
                      <th key={h} scope="col" className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="text-slate-700 dark:text-slate-300">
                  {[
                    ["/compliance/title-ii", "ADA Title II (US)", "State and local government, including public schools and universities", "WCAG 2.1 AA, in regulation since April 2024", "26 April 2027 for bodies serving 50,000 or more; 26 April 2028 for smaller bodies", "Department of Justice, complaints and private lawsuits"],
                    ["/compliance/ada", "ADA Title III (US)", "Businesses open to the public; websites where courts find a connection to the business", "None in regulation; courts and settlements name WCAG 2.0 or 2.1 AA", "In force since 1992; no web deadline", "Private lawsuits (injunction and fees, no damages) and DOJ; state laws such as California's Unruh Act add damages"],
                    ["/compliance/section-508", "Section 508 (US)", "Federal agencies and the technology they buy or build", "WCAG 2.0 AA via the Revised 508 Standards", "In force since 18 January 2018", "Complaints, annual agency assessment, procurement"],
                    ["/compliance/eaa", "European Accessibility Act (EU)", "In-scope products and services: e-commerce, banking, transport, e-books, telecoms, computers and their operating systems", "EN 301 549, which incorporates WCAG 2.1 AA; v4.1.1 will point at WCAG 2.2", "Applies from 28 June 2025; some existing service contracts run to 2030", "National market surveillance authorities; penalties set by each member state"],
                    ["/compliance/uk", "Public Sector Bodies Accessibility Regulations 2018 (UK)", "Public sector websites and mobile apps", "WCAG 2.2 AA for monitoring, plus a mandatory accessibility statement", "23 September 2020 for websites; 23 June 2021 for apps", "GDS monitoring; enforcement by the Cabinet Office and the Equality and Human Rights Commission"],
                    ["/compliance/uk", "Equality Act 2010 (UK)", "Every service provider, public or private", "None named; the duty is to make reasonable adjustments, and it is anticipatory", "In force since 1 October 2010", "Claims in the county court or sheriff court; damages including injury to feelings"],
                    ["/compliance/canada", "Accessible Canada Act and SOR/2025-255 (Canada)", "Federally regulated organisations: the federal public sector and federally regulated businesses with 100 or more employees, such as banks; broadcasters, telecoms and transport providers are carved out of the public-facing web duties", "CAN/ASC-EN 301 549, the Canadian adoption of EN 301 549 V3.2.1, so WCAG 2.1 AA for web", "5 December 2027 for the federal public sector; 5 December 2028 for businesses; final law, not yet in force", "Accessibility Commissioner, CRTC and CTA; administrative penalties, with each day a separate violation"],
                    ["/compliance/australia", "Disability Discrimination Act 1992 (Australia)", "Anyone who provides goods or services or makes facilities available, public or private, with no size threshold", "None named in the Act; the Human Rights Commission's 2025 guidelines, which are not legally binding, recommend WCAG 2.2 AA; sector instruments name WCAG, such as WCAG 2.1 AA for public transport operators' online information", "Section 24 in force since 1 March 1993; transport rule applies to new or substantially altered digital services from 13 October 2026; review of the Act under way, no outcome published as of 28 December 2026", "Complaint to the Australian Human Rights Commission and conciliation, then the Federal Court or the Federal Circuit and Family Court of Australia (Division 2); no fine for breaching section 24"],
                    ["/compliance/india", "RPwD Act 2016 and rule 15 (India)", "Every establishment, in India or abroad, that makes websites, apps, software, documents or ICT hardware available to persons in India", "IS 17802 (Parts 1 and 2), the Indian adoption of EN 301 549 V3.2.1, so WCAG 2.1 AA for web", "IS 17802 mandatory since 11 May 2023; draft 2026 rules, not yet notified, add 1 year, 18 month and 2 year deadlines from final publication", "Chief and State Commissioners for Persons with Disabilities; section 89 fines up to ₹5 lakh; the draft adds public ACRs, 90-day remediation orders and licence suspension"],
                  ].map(([href, regime, who, standard, date, enforcement]) => (
                    <tr key={regime} className="align-top">
                      <th scope="row" className="min-w-[12rem] border-b border-slate-200 px-4 py-3 text-left font-medium text-slate-900 dark:border-slate-800 dark:text-white">
                        <Link href={href} className="underline decoration-slate-300 underline-offset-2 hover:decoration-slate-600">{regime}</Link>
                      </th>
                      <td className="min-w-[14rem] border-b border-slate-200 px-4 py-3 dark:border-slate-800">{who}</td>
                      <td className="min-w-[14rem] border-b border-slate-200 px-4 py-3 dark:border-slate-800">{standard}</td>
                      <td className="min-w-[12rem] border-b border-slate-200 px-4 py-3 dark:border-slate-800">{date}</td>
                      <td className="min-w-[14rem] border-b border-slate-200 px-4 py-3 dark:border-slate-800">{enforcement}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 id="wcag-version-by-law" className="mt-10 mb-3 text-xl font-bold text-slate-900 dark:text-white">
              Which WCAG version each law names
            </h3>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
              The laws do not all name the same version, and some name none.
              This table is drawn from the laws tracker and the deadlines
              calendar, so it changes when they do. Each row links to the
              text it was read from.
            </p>
            <WcagVersionByLaw className="mb-8" />

            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              For the raw data behind these guides (statutes, penalties, and
              deadlines across {lawsSummary.totalJurisdictions} jurisdictions, plus US litigation trends),
              see the{" "}
              <Link href="/research/accessibility-laws" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                global accessibility laws tracker
              </Link>{" "}
              and the{" "}
              <Link href="/research/accessibility-lawsuits" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                accessibility lawsuit tracker
              </Link>
              .
            </p>
          </section>

          <section className="mb-16">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-8 max-w-3xl">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
                Find out where you stand
              </h2>
              <p className="text-slate-600 dark:text-slate-300 mb-6">
                A WCAG 2.2 AA audit tells you your exposure under every one of
                these laws at once, and gives you the remediation roadmap.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/services/accessibility-audits"
                  className="inline-flex items-center px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
                >
                  Professional Accessibility Audit
                </Link>
                <Link
                  href="/tools/url-accessibility-auditor"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  Scan Your Site Free
                </Link>
                <Link
                  href="/tools/ada-compliance-risks"
                  className="inline-flex items-center px-5 py-2.5 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg font-medium border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
                >
                  ADA Risk Checker
                </Link>
              </div>
            </div>
          </section>

          <section className="max-w-3xl mb-12">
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
                    <span
                      aria-hidden="true"
                      className="text-slate-400 group-open:rotate-180 transition-transform flex-shrink-0"
                    >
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
        </div>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <RelatedContent excludeUrl="/compliance"
            content="accessibility compliance laws ADA EAA section 508 EN 301 549 WCAG legal requirements audit"
            maxItems={6}
          />
        </section>
      </div>
    </>
  )
}
