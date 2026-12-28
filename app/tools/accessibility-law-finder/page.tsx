import type { Metadata } from "next"
import Link from "next/link"
import { ListChecks, LockKeyhole, Scale } from "lucide-react"
import LawFinder from "@/components/tools/accessibility-law-finder/law-finder"
import { AccessibilityToolStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { NextStep } from "@/components/next-step"
import { clampDescription } from "@/lib/metadata"
import { accessibilityLaws } from "@/lib/data/accessibility-laws"
import { DEADLINES_REVIEWED_ON } from "@/lib/data/compliance-deadlines"
import { getFinderData, getLawsByRegion } from "@/lib/law-finder/catalog"
import { ARCHIVE_ONLY_LAW_IDS, COURTESY_COPY_LAW_IDS, SUPPLEMENTARY_LAW_IDS, UNVERIFIED_LAW_IDS } from "@/lib/law-finder/rules"
import { GROUP_LABELS } from "@/lib/law-finder/types"

// Accessibility Law Finder. The applicability rules are in
// lib/law-finder/rules.ts, written from each law's text on the date below and
// then checked by a second, independent read. How each law was read (official
// site, archive capture, or not at all) is HOW_READ in that file and is printed
// law by law on this page, so the page never claims more than was done.
// Everything shown about a law (name, citation, standard, deadline, penalty) is
// read from lib/data when the page renders, so a correction there reaches this
// page without an edit here.
const RULES_REVIEWED_ON = "28 December 2026"

const ROUTE = "/tools/accessibility-law-finder"
const SITE = "https://accessibility.build"
const pageTitle = "Accessibility Law Finder: Which Laws Apply to You?"
const pageDescription =
  "Free tool: answer a few questions about your organisation to see which digital accessibility laws likely apply, which may apply, and why. Runs in your browser."
const ogTitle = encodeURIComponent(pageTitle)

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "which accessibility laws apply to me",
    "accessibility law finder",
    "does the ada apply to my website",
    "web accessibility laws by country",
    "accessibility compliance requirements",
    "ada section 508 eaa aoda which applies",
    "digital accessibility law checker",
    "accessibility law applicability",
  ],
  alternates: {
    canonical: ROUTE,
  },
  openGraph: {
    title: pageTitle,
    description:
      "Answer a few questions about where you are, who you serve and what you offer. Each law is sorted into likely applies, may apply or does not appear to apply, with the reason.",
    url: ROUTE,
    type: "website",
    images: [
      {
        url: `/api/og?title=${ogTitle}&section=Tools`,
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Accessibility Law Finder",
    description: "A few questions to see which digital accessibility laws likely apply to your organisation, and why.",
    images: [
      {
        url: `/api/og?title=${ogTitle}&section=Tools`,
        width: 1200,
        height: 630,
      },
    ],
  },
}

const linkClass = "text-blue-700 dark:text-blue-300 underline underline-offset-2 hover:decoration-2"

function list(items: string[]): string {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}

export default function AccessibilityLawFinderPage() {
  const data = getFinderData()
  const regions = getLawsByRegion()
  const lawCount = data.laws.length
  const name = (id: string) => data.laws.find((law) => law.id === id)?.name ?? id
  const unverified = UNVERIFIED_LAW_IDS.map(name)
  const supplementary = SUPPLEMENTARY_LAW_IDS.map(name)
  const protections = data.laws.filter((law) => law.kind === "protection").map((law) => law.jurisdiction)
  const archived = ARCHIVE_ONLY_LAW_IDS
  const courtesy = COURTESY_COPY_LAW_IDS

  const faqs = [
    {
      question: "Which accessibility laws does the finder cover?",
      answer: `It covers ${lawCount} laws and rules: the ${accessibilityLaws.length} in our accessibility laws tracker, plus ${supplementary.length} public sector rules that our WCAG version table already tracks (${list(supplementary)}). The full list is on this page under "What the finder covers". A law that is not on the list is not checked, so a result here never means no other law applies.`,
    },
    {
      question: `What is the difference between "${GROUP_LABELS.likely}" and "${GROUP_LABELS.may}"?`,
      answer: `A law is shown under "${GROUP_LABELS.likely}" when its own text, or its regulator's guidance, covers an organisation that gave your answers. It is shown under "${GROUP_LABELS.may}" when one of your answers leaves a condition open, or when the law's reach to websites or to organisations based in another place is decided by courts rather than by its text. The finder never gives a stronger verdict than those two.`,
    },
    {
      question: "Is this legal advice?",
      answer:
        "No. The finder applies a small number of scope questions to what you tell it. The text of each law decides whether it applies to you, and laws have exceptions, defences and transitional rules that a questionnaire cannot weigh. Use the result to decide what to read and what to ask a lawyer.",
    },
    {
      question: "Does the finder store or send my answers?",
      answer:
        "No. It runs entirely in your browser. Your answers are not stored, sent to a server, put in the page address or logged, and they are gone when you leave or reload the page. The summary and the calendar file are also made in your browser.",
    },
    {
      question: "Why does ADA Title III show as may apply for a business with no premises?",
      answer:
        "Title III is written around places of public accommodation, and there is no Title III regulation that sets a website standard. The Department of Justice's guidance says the ADA covers what public accommodations offer on the web. For an organisation with no physical place open to the public, the text does not settle the question, so the finder says may apply and points to our ADA page, which explains how courts have ruled.",
    },
    {
      question: "How does the European Accessibility Act step decide?",
      answer:
        "It follows Article 2 of Directive (EU) 2019/882. Products the Directive lists, such as self-service terminals, consumer computers and e-readers, are covered when they are placed on the EU market, whoever buys them, so the finder asks about them even if you sell only to businesses. Services the Directive lists are covered when they are provided to consumers, so the finder asks whether you serve consumers in the EU and does not assume it. A microenterprise that only provides services is exempt: that means fewer than 10 people and either a turnover or a balance sheet total of no more than 2 million euro. The exemption never covers products. Our EAA Scope Checker asks about the same lists of products and services, so the two tools give the same answer.",
    },
    {
      question: "Why do some laws say the scope could not be reduced to a yes or no question?",
      answer: `For ${list(unverified)} we could not confirm the scope test in the law's own text when the rules were written, so the finder does not guess. Each of those laws appears under "${GROUP_LABELS.may}" whenever you are established in, or serve people in, the place concerned, with a link to what we do hold on it.`,
    },
    {
      question: "Where do the dates and penalties come from?",
      answer: `From the same data files as our accessibility laws tracker and our compliance deadlines page, read when this page is built. The deadlines list was last reviewed on ${DEADLINES_REVIEWED_ON}. Each result shows the next date in that list for your answers, picked on the day you use the finder, so a date that has passed is never shown as upcoming. The list does not hold every reporting or compliance date a law sets, so "none" there does not mean the law sets no date.`,
    },
  ]

  return (
    <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: SITE },
          { name: "Tools", url: `${SITE}/tools` },
          { name: "Accessibility Law Finder", url: `${SITE}${ROUTE}` },
        ]}
      />
      <AccessibilityToolStructuredData
        name="Accessibility Law Finder"
        description="Questionnaire that sorts digital accessibility laws into likely applies, may apply or does not appear to apply for an organisation, with the reason, the standard each law names, the next date in our deadlines list and how it is enforced."
        url={`${SITE}${ROUTE}`}
        applicationCategory="BusinessApplication"
        operatingSystem="Web Browser"
        offers={{ price: "0", priceCurrency: "USD" }}
        featureList={["Runs in the browser with no account", "Reason shown for every law", "Plain text summary", "Calendar file of deadlines"]}
      />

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
              <Link href="/tools" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Tools
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="font-medium text-slate-900 dark:text-white" aria-current="page">
                Accessibility Law Finder
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* Header: light and short, so the questions start on the first screen */}
      <header className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-12">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-end lg:gap-16">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300">Free tool</p>
              <h1 className="mt-3 text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
                Which accessibility laws apply to you?
              </h1>
              <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">
                Answer a few questions about where your organisation is, who it serves and what it offers. The finder sorts {lawCount} laws into
                likely applies, may apply and does not appear to apply, and gives the reason for each one.
              </p>
            </div>
            <ul className="list-none space-y-3 p-0 text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-3">
                <ListChecks className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                {lawCount} laws and rules checked, each with its reason
              </li>
              <li className="flex items-start gap-3">
                <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                Nothing you enter leaves your browser
              </li>
              <li className="flex items-start gap-3">
                <Scale className="mt-0.5 h-5 w-5 shrink-0 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                Guidance, not legal advice
              </li>
            </ul>
          </div>
        </div>
      </header>

      {/* The finder: steps beside the questions on a wide screen */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-14">
        <LawFinder data={data} />
      </div>

      <div className="border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16 space-y-16">
          {/* How this works and its limits */}
          <section aria-labelledby="how-it-works-heading">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-7">
                <h2 id="how-it-works-heading" className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
                  How this works and its limits
                </h2>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  Each law has a short scope test: who it covers, where, and any size threshold or exemption. We wrote each test as a rule that
                  takes your answers, working from the law&apos;s text or its regulator&apos;s guidance on {RULES_REVIEWED_ON}, and a second,
                  independent read then checked every rule against the same sources. We could not read every law on its official site:{" "}
                  {archived.length} were read in archived copies because the official site did not answer, {courtesy.length} in a
                  regulator&apos;s courtesy copy, and {unverified.length} could not be read at all. The list under{" "}
                  <a href="#finder-covers-heading" className={linkClass}>
                    What the finder covers
                  </a>{" "}
                  says how each law was read. A result that rests on a section of a law names that section, so you can check it.
                </p>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                  The standard, the dates and the penalty shown with a law are read from our{" "}
                  <Link href="/research/accessibility-laws" className={linkClass}>
                    accessibility laws tracker
                  </Link>{" "}
                  and{" "}
                  <Link href="/compliance/deadlines" className={linkClass}>
                    compliance deadlines list
                  </Link>
                  , which carry their own sources and review dates. The deadlines list does not hold every reporting or compliance date a law
                  sets.
                </p>
              </div>
              <div className="lg:col-span-5">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-4">What the three groups mean</h3>
                <dl className="space-y-5 text-slate-600 dark:text-slate-400 leading-relaxed">
                  <div className="border-l-4 border-blue-700 dark:border-blue-300 pl-4">
                    <dt className="font-semibold text-slate-900 dark:text-white">{GROUP_LABELS.likely}</dt>
                    <dd className="mt-1">The text of the law, or its regulator&apos;s guidance, covers an organisation that gave your answers.</dd>
                  </div>
                  <div className="border-l-4 border-amber-600 dark:border-amber-300 pl-4">
                    <dt className="font-semibold text-slate-900 dark:text-white">{GROUP_LABELS.may}</dt>
                    <dd className="mt-1">
                      An answer leaves a condition open, or the law&apos;s reach to websites or to organisations based elsewhere is decided by
                      courts rather than by its text. Most general state civil rights statutes in the United States are here, because the
                      sections we read name no website standard.
                    </dd>
                  </div>
                  <div className="border-l-4 border-slate-500 dark:border-slate-400 pl-4">
                    <dt className="font-semibold text-slate-900 dark:text-white">{GROUP_LABELS.not}</dt>
                    <dd className="mt-1">
                      An answer you gave puts you outside the scope the law states. The finder says this only on an answer you actually gave and
                      a section that says so. Change an answer and the result can change.
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-12 mb-4">Limits you should know about</h3>
            <ul className="text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5 md:columns-2 md:gap-x-16 [&>li]:mb-3 [&>li]:break-inside-avoid">
              <li>
                It checks only the {lawCount} laws listed below. Other countries, other US states and sector rules outside the list are not checked.
              </li>
              <li>
                It asks about the organisation as a whole. A law can apply to one product, service or funded programme and not to the rest.
              </li>
              <li>
                It does not weigh exceptions and defences such as undue burden, disproportionate burden or transitional periods. Those decide what a
                law requires of you, not whether it applies.
              </li>
              <li>
                For {list(unverified)} we could not confirm the scope test in the law&apos;s own text, so the finder says may apply whenever the
                place matches and does not guess further.
              </li>
              <li>
                {protections.length} US state laws in the list ({list(protections)}) protect defendants against abusive website lawsuits. They
                add no accessibility duty, and the results mark them as protections.
              </li>
              <li>
                The European step follows Article 2 of Directive (EU) 2019/882: listed products count whoever buys them, listed services count
                when they are provided to consumers, and the microenterprise exemption covers services only.
              </li>
              <li>
                The date shown with a law is the next one in our deadlines list for your answers. Laws also set reporting and planning dates
                that the list does not hold, so work those out from the law itself.
              </li>
            </ul>

            <h3 id="finder-covers-heading" className="scroll-mt-28 text-xl font-semibold text-slate-900 dark:text-white mt-12 mb-3">
              What the finder covers
            </h3>
            <p className="max-w-3xl text-slate-600 dark:text-slate-400 leading-relaxed">
              {lawCount} laws and rules, in {regions.length} groups. Names are as they appear in our tracker. Under each one is what its rule
              rests on and how we read it on {RULES_REVIEWED_ON}. &ldquo;Read live&rdquo; means on the official site itself.
            </p>
            <div className="mt-8 space-y-10">
              {regions.map((region) => (
                <div key={region.region}>
                  <h4 className="border-b border-slate-300 dark:border-slate-700 pb-2 font-semibold text-slate-900 dark:text-white">
                    {region.label} ({region.laws.length})
                  </h4>
                  <ul className="mt-5 grid list-none gap-x-12 gap-y-6 p-0 text-slate-600 dark:text-slate-400 leading-relaxed md:grid-cols-2 xl:grid-cols-3">
                    {region.laws.map((law) => (
                      <li key={law.id}>
                        <span className="font-medium text-slate-900 dark:text-white">{law.name}</span>
                        {law.jurisdiction && !law.name.includes(law.jurisdiction) ? ` (${law.jurisdiction})` : ""}
                        {law.href !== "/research/accessibility-laws" ? (
                          <>
                            {": "}
                            <Link href={law.href} className={linkClass}>
                              {law.hrefLabel}
                              <span className="sr-only"> for {law.name}</span>
                            </Link>
                          </>
                        ) : null}
                        {law.unverified ? null : <span className="mt-1 block text-sm">Rule rests on: {law.basis}.</span>}
                        <span className="mt-1 block text-sm">How we read it: {law.howRead}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ, with the disclaimer beside it on a wide screen */}
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-16">
            <FaqSection faqs={faqs} className="lg:col-span-8" />
            <section aria-label="Disclaimer" className="lg:col-span-4 lg:self-start">
              <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                  Educational Tool, Not Legal Advice
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  This finder gives a structured indication from a few scope questions. It cannot account for every business model, exception,
                  defence, transitional arrangement or court decision, and laws change. The text of the law decides. For a decision you intend
                  to rely on, consult a lawyer who knows the law concerned and your facts.
                </p>
              </div>
            </section>
          </div>

          <NextStep
            source="tool_law_finder"
            link={{
              label: "Compliance deadlines calendar",
              href: "/compliance/deadlines",
              description: "Every dated accessibility deadline we track, with its source, its status and a calendar feed.",
            }}
          />
        </div>
      </div>

      {/* Related Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <RelatedContent
          excludeUrl={ROUTE}
          content="accessibility laws by country ADA Section 508 European Accessibility Act AODA Equality Act compliance deadlines which law applies"
          title="Related Resources"
          maxItems={3}
        />
      </section>
    </div>
  )
}
