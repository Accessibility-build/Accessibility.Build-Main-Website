import Link from "next/link"
import EaaBurdenWorksheet from "@/components/tools/eaa-burden-assessment/worksheet"
import { NextStep } from "@/components/next-step"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { BreadcrumbStructuredData, ToolStructuredData } from "@/components/seo/structured-data"
import {
  ANNEX_VI_COST_GROUPS,
  ANNEX_VI_CRITERIA,
  ANNEX_VI_ELEMENTS_INTRO,
  ANNEX_VI_INTRO,
  ANNEX_VI_NUMBER,
  ANNEX_VI_TITLE,
  ARTICLE_14,
  ARTICLE_14_TITLE,
  AUTHENTIC_TEXT_NOTE,
  COST_ELEMENTS,
  DIRECTIVE,
  RECITALS,
} from "@/lib/eaa-burden/directive"
import { TOOL_PATH, TOOL_URL } from "@/lib/eaa-burden/record"
import { createMetadata } from "@/lib/metadata"

const pageTitle = "EAA Disproportionate Burden Assessment Worksheet"
// Kept within the 155 characters lib/metadata.ts allows, so the snippet is never cut before "Not legal advice".
const pageDescription =
  "Free worksheet to document an EAA disproportionate burden assessment under Article 14 and Annex VI. Runs in your browser. Not legal advice."
// The longer description for the structured data, which has no such limit.
const toolDescription =
  "A free worksheet for documenting an assessment of disproportionate burden or fundamental alteration under Article 14 and Annex VI of the European Accessibility Act, Directive (EU) 2019/882. It follows the Directive step by step, works out the two ratios Annex VI names, and gives a dated record to print, an Excel file and a calendar reminder. It runs in the browser and is not legal advice."

// The day the Directive's text, the registers and the national example on this page were read.
const CHECKED = DIRECTIVE.textCheckedLabel
const IRELAND_SI_URL = "https://www.irishstatutebook.ie/eli/2023/si/636/made/en/print"
const IRELAND_DIRECTORY_URL = "https://www.irishstatutebook.ie/eli/isbc/si2023_601-650.html"
const ACCESSIBLE_EU_GUIDE_URL = "https://accessible-eu-centre.ec.europa.eu/getting-know-european-legislation-accessibility_en"
const YOUR_EUROPE_URL = "https://europa.eu/youreurope/business/selling-in-eu/selling-goods-services/accessibility/index_en.htm"

const LINK = "font-medium text-teal-800 underline underline-offset-2 hover:decoration-2 dark:text-teal-300"
const H2 = "font-serif text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl"
const PROSE = "mt-4 space-y-4 leading-7 text-slate-700 dark:text-slate-300"

export const metadata = createMetadata({
  title: pageTitle,
  path: TOOL_PATH,
  description: pageDescription,
  keywords: [
    "EAA disproportionate burden",
    "disproportionate burden assessment",
    "European Accessibility Act Article 14",
    "EAA Annex VI criteria",
    "disproportionate burden template",
    "EAA fundamental alteration",
    "Directive 2019/882 Article 14",
    "EAA microenterprise",
  ],
  image: `/api/og?title=${encodeURIComponent("EAA Disproportionate Burden Assessment")}&section=Free tool`,
})

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "EAA Disproportionate Burden Assessment", url: TOOL_URL },
]

const oneOff = ANNEX_VI_COST_GROUPS[0].elements.length
const onGoing = ANNEX_VI_COST_GROUPS[1].elements.length

const FAQS = [
  {
    question: "What is a disproportionate burden under the European Accessibility Act?",
    answer:
      "Article 14(1) of Directive (EU) 2019/882 says the accessibility requirements apply only to the extent that compliance does not require a significant change that fundamentally alters the basic nature of the product or service, and does not impose a disproportionate burden on the economic operator. Recital 66 describes a disproportionate burden as an additional excessive organisational or financial burden, weighed against the likely benefit for persons with disabilities. It is an exception for specific requirements. Recital 66 also says that requirements which are not found to impose such a burden apply fully, and that lack of priority, time or knowledge is not a legitimate reason.",
  },
  {
    question: "Is there a percentage at which a burden becomes disproportionate?",
    answer: `No. Annex VI names two ratios, net costs of compliance to overall costs and net costs of compliance to net turnover, but neither the Annex nor Article 14 gives a percentage or any other figure. Article 14(7) lets the Commission adopt delegated acts that specify the criteria further, and as of ${CHECKED} we found none. This worksheet shows your two ratios with the arithmetic and leaves the judgement to you.`,
  },
  {
    question: "What are the Annex VI criteria?",
    answer: `There are ${ANNEX_VI_CRITERIA.length}. Criterion 1 is the ratio of the net costs of compliance to the overall costs, meaning operating and capital expenditures, of manufacturing, distributing or importing the product or providing the service. Criterion 2 is the estimated costs and benefits for the operator, including production processes and investments, in relation to the estimated benefit for persons with disabilities, taking into account the amount and frequency of use of the product or service. Criterion 3 is the ratio of the net costs of compliance to the operator's net turnover. For the net costs, the Annex lists ${COST_ELEMENTS.length} elements: ${oneOff} one-off organisational costs, such as training and extra staff with accessibility expertise, and ${onGoing} on-going production and development costs, such as design, testing and documentation.`,
  },
  {
    question: "Who carries out the assessment, and must it be written down?",
    answer:
      "The economic operator does: Article 14(2) says economic operators shall carry out the assessment. Article 14(3) says they must document it, keep all relevant results for five years counted from the last making available of the product on the market or after the service was last provided, and give the authorities a copy when asked. Article 14(4) exempts microenterprises dealing with products from documenting the assessment, but if a market surveillance authority asks, a microenterprise that relied on the exception must provide the facts relevant to it.",
  },
  {
    question: "How often does the assessment have to be renewed?",
    answer:
      "Article 14(5) applies to service providers relying on disproportionate burden. With regard to each category or type of service, they renew the assessment: (a) when the service offered is altered; or (b) when requested to do so by the authorities responsible for checking compliance of services; and (c) in any event, at least every five years. Article 14 sets no renewal interval for an assessment that concerns a product. For a service provider that is not a microenterprise, the worksheet works out the date five years after the assessment date and gives it as a calendar file.",
  },
  {
    question: "Can I rely on disproportionate burden if I received funding to improve accessibility?",
    answer:
      "Article 14(6) says that where an economic operator receives funding from sources other than its own resources, public or private, that is provided for the purpose of improving accessibility, it shall not be entitled to rely on point (b) of Article 14(1), which is the disproportionate burden ground. The paragraph does not mention point (a), fundamental alteration. Whether a particular grant or subsidy was provided for that purpose is a question to settle with your adviser.",
  },
  {
    question: "Do I have to tell an authority that I am relying on the exception?",
    answer:
      "Yes, unless you are a microenterprise. Article 14(8) says an operator that relies on Article 14(1) for a specific product or service shall send information to that effect to the market surveillance authorities, or the authorities responsible for checking the compliance of services, of the Member State where the product is placed on the market or the service is provided. The same paragraph says this does not apply to microenterprises. Recital 68 adds that a copy of the assessment itself is provided only when the authorities ask for it. National law decides which authority that is, and it can add procedure or differ in substance.",
  },
  {
    question: "How does the Act treat microenterprises?",
    answer:
      "Article 3(23) defines a microenterprise as an enterprise which employs fewer than 10 persons and which has an annual turnover not exceeding EUR 2 million or an annual balance sheet total not exceeding EUR 2 million. Article 4(5) exempts microenterprises providing services from the accessibility requirements for services and the obligations relating to them. Microenterprises dealing with products are not exempt from the requirements, but Article 14(4) relieves them of documenting the assessment and Article 14(8) of sending information to the authorities. Recital 53 says an enterprise must genuinely fulfil Commission Recommendation 2003/361/EC to benefit, and the worksheet does not apply that Recommendation's rules on linked and partner enterprises.",
  },
  {
    question: "Does the worksheet decide whether my burden is disproportionate?",
    answer:
      "No. It is a worksheet for structuring and documenting your own assessment. It shows the provision behind each field, adds up the cost elements Annex VI lists, works out the two ratios and the dates, and points out parts you have left blank. The reasoning and the conclusion are yours, written in your own words. It is not legal advice, and using it is not a notification to any authority.",
  },
  {
    question: "Where are my answers stored?",
    answer:
      "In your browser's local storage on this device, and nowhere else. Nothing you type into the worksheet is sent to us or to anyone. The record, the Excel file and the calendar file are all made in your browser. Clearing your browser data, or using a private window, removes the answers, and the Clear my answers button removes them at once after asking you to confirm. Download the Excel file or save the PDF to keep a copy.",
  },
]

const STEP_PROVISIONS = [
  {
    step: "1. Who you are",
    provisions: "Article 3(4), Article 3(17) to (21), Article 3(23) and Article 3(24); Article 4(2) and Article 4(3) with Annex I",
    covers: "The five kinds of economic operator, the definitions of microenterprise and SME, and the sections of Annex I that hold the accessibility requirements.",
  },
  {
    step: "2. Before any calculation",
    provisions: "Article 14(1), Article 14(6) and Article 4(5), with Article 2(4) and Article 32 quoted for reference",
    covers: "The two grounds, the bar on relying on disproportionate burden where funding for accessibility comes from other sources, and the exemption for microenterprises providing services. Scope and transition are pointed to, not tested.",
  },
  {
    step: "3. Annex VI criteria",
    provisions: "Article 14(2) and Annex VI",
    covers: "The three criteria, the cost elements for the net costs of compliance, and the two ratios.",
  },
  {
    step: "4. Reasoning and conclusion",
    provisions: "Article 14(1) and (2), Article 19(2) and Article 23(1)(a), with Recital 64 and, for disproportionate burden, Recital 66",
    covers: "The operator's own assessment, and what the authorities check afterwards.",
  },
  {
    step: "5. Keeping the record",
    provisions: "Article 14(3), (4), (5) and (8), Article 16(1) and Annex IV, point 2",
    covers: "Documenting, the five-year retention period, renewal for services, informing the authorities, and what a product's declaration and technical documentation must show.",
  },
]

export default function EaaDisproportionateBurdenAssessmentPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ToolStructuredData
        name="EAA Disproportionate Burden Assessment Worksheet"
        description={toolDescription}
        url={TOOL_URL}
        applicationCategory="BusinessApplication"
        operatingSystem="Any"
        offers={{ price: "0", priceCurrency: "USD" }}
        featureList={[
          "Five steps that follow Article 14 and Annex VI of Directive (EU) 2019/882",
          "The two ratios Annex VI names, shown with the arithmetic",
          "Retention and renewal dates worked out from Article 14(3) and Article 14(5)",
          "A printable assessment record, an Excel export and a calendar reminder for the review date",
          "Runs in the browser, with answers saved only on the device",
        ]}
      />

      <div className="bg-white pb-20 dark:bg-slate-950 print:pb-0">
        <header className="border-b border-slate-200 bg-slate-50 pt-12 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="container-wide py-10 lg:py-14">
            <nav aria-label="Breadcrumb" className="mb-6">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/tools" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Tools
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-slate-900 dark:text-white">EAA Disproportionate Burden Assessment</li>
              </ol>
            </nav>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Free tool &middot; Runs in your browser &middot; European Accessibility Act
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Document a disproportionate burden assessment under the EAA
            </h1>
            <p className="mt-6 max-w-[66ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
              Article 14 of the European Accessibility Act limits an accessibility requirement where meeting it would
              impose a disproportionate burden, but only on the strength of an assessment against the criteria in
              Annex VI. This worksheet takes you through that assessment in the order of the Directive and gives you a
              dated record to keep. It also records the other ground in Article 14, fundamental alteration.
            </p>
            <p className="mt-4 max-w-[66ch] leading-7 text-slate-700 dark:text-slate-300">
              The worksheet runs entirely in your browser. Nothing you type into it is sent anywhere. Your answers are
              saved only in this browser, so you can come back to them, and the Clear my answers button removes them.
            </p>
          </div>
        </header>

        <div className="container-wide">
          <div className="mx-auto max-w-6xl py-12 print:py-0">
            <EaaBurdenWorksheet />

            <div className="print:hidden">
              <section aria-labelledby="is-and-is-not-heading" className="mt-14 max-w-[70ch]">
                <h2 id="is-and-is-not-heading" className={H2}>
                  What this worksheet is, and what it is not
                </h2>
                <div className={PROSE}>
                  <p>
                    It is a way to structure and document your own assessment. Each step follows a provision of
                    Directive (EU) 2019/882, each field says which provision it comes from, and the short quotations
                    are the Directive&apos;s own words. The worksheet adds up the cost elements Annex VI lists, works
                    out the two ratios the Annex names, and works out the dates in Article 14.
                  </p>
                </div>
                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                  <li>
                    It is not legal advice. For a decision you will rely on, ask a lawyer who knows the law of the
                    Member States where you sell.
                  </li>
                  <li>
                    It is not a decision. It never says that a burden is or is not disproportionate. The reasoning and
                    the conclusion are fields you write yourself.
                  </li>
                  <li>
                    It is not a notification. Nothing is sent to any authority. Where Article 14(8) requires you to
                    send information, you send it.
                  </li>
                  <li>
                    It is not an official form. The Directive sets criteria for the assessment and contains no form
                    for it. Check whether the authority in your Member State publishes one.
                  </li>
                  <li>
                    It does not test scope. Article 2 decides which products, services and content the Directive
                    covers, Article 2(4) leaves some website and app content outside it, and Article 32 has
                    transitional measures. Start with the{" "}
                    <Link href="/tools/eaa-scope-checker" className={LINK}>
                      EAA scope checker
                    </Link>{" "}
                    if you are not sure.
                  </li>
                  <li>
                    It does not check your figures or your reasoning. The completeness check only tells you which
                    parts are blank or cannot be read.
                  </li>
                </ul>
              </section>

              <section aria-labelledby="threshold-heading" className="mt-12 max-w-[70ch]">
                <h2 id="threshold-heading" className={H2}>
                  The Directive sets no threshold
                </h2>
                <div className={PROSE}>
                  <p>
                    Annex VI names two ratios: the net costs of compliance to the overall costs, and the net costs of
                    compliance to net turnover. Neither the Annex nor Article 14 gives a percentage, an amount or any
                    other figure at which a burden becomes disproportionate. A fixed percentage quoted as the EAA
                    threshold does not come from the Directive.
                  </p>
                  <p>What the Directive gives instead is a description, in a recital:</p>
                </div>
                <figure className="my-4 border-l-4 border-teal-700 bg-slate-50 py-3 pl-4 pr-3 dark:border-teal-400 dark:bg-slate-900/60">
                  <blockquote cite={DIRECTIVE.url} className="text-sm leading-6 text-slate-800 dark:text-slate-200">
                    <p>{RECITALS.excessiveBurden.text}</p>
                  </blockquote>
                  <figcaption className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
                    <a href={DIRECTIVE.url} rel="noopener" className={LINK}>
                      {RECITALS.excessiveBurden.ref}, Directive (EU) 2019/882
                    </a>
                  </figcaption>
                </figure>
                <div className={PROSE}>
                  <p>
                    So the worksheet shows your ratios with the arithmetic and stops there. The weight they carry,
                    next to the benefit for persons with disabilities under criterion 2, is for you to judge and for
                    the authorities to review.
                  </p>
                </div>
              </section>

              <section aria-labelledby="provisions-heading" className="mt-12">
                <h2 id="provisions-heading" className={H2}>
                  The provisions the worksheet follows
                </h2>
                <p className="mt-4 max-w-[70ch] leading-7 text-slate-700 dark:text-slate-300">
                  Every reference is to{" "}
                  <a href={DIRECTIVE.url} rel="noopener" className={LINK}>
                    {DIRECTIVE.name}
                  </a>{" "}
                  ({DIRECTIVE.officialJournal}), read on EUR-Lex on {CHECKED}. The five corrigenda published since 2019
                  concern other language versions, so the English text is unchanged.
                </p>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="The provisions each step of the worksheet follows"
                  className="mt-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-800"
                >
                  <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
                    <caption className="sr-only">The provisions each step of the worksheet follows</caption>
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
                        <th scope="col" className="p-3 font-semibold text-slate-900 dark:text-white">
                          Step
                        </th>
                        <th scope="col" className="p-3 font-semibold text-slate-900 dark:text-white">
                          Provisions
                        </th>
                        <th scope="col" className="p-3 font-semibold text-slate-900 dark:text-white">
                          What they cover
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {STEP_PROVISIONS.map((row) => (
                        <tr key={row.step} className="border-b border-slate-200 last:border-0 dark:border-slate-800">
                          <th scope="row" className="p-3 align-top font-medium text-slate-900 dark:text-white">
                            {row.step}
                          </th>
                          <td className="p-3 align-top text-slate-700 dark:text-slate-300">{row.provisions}</td>
                          <td className="p-3 align-top text-slate-700 dark:text-slate-300">{row.covers}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <details className="mt-6 max-w-[78ch] rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <summary className="cursor-pointer rounded-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white">
                    Article 14 in full
                  </summary>
                  <blockquote cite={DIRECTIVE.url} className="mt-4 space-y-3 text-sm leading-6 text-slate-800 dark:text-slate-200">
                    <p className="font-semibold">
                      Article 14
                      <br />
                      {ARTICLE_14_TITLE}
                    </p>
                    {ARTICLE_14.map((paragraph) => (
                      <div key={paragraph.number} className="space-y-2">
                        <p>
                          {paragraph.number}. {paragraph.text}
                        </p>
                        {paragraph.points ? (
                          <ul className="list-none space-y-1 pl-6">
                            {paragraph.points.map((point) => (
                              <li key={point.label}>
                                {point.label} {point.text}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {paragraph.subparagraphs?.map((subparagraph) => <p key={subparagraph}>{subparagraph}</p>)}
                      </div>
                    ))}
                  </blockquote>
                </details>

                <details className="mt-4 max-w-[78ch] rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <summary className="cursor-pointer rounded-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white">
                    Annex {ANNEX_VI_NUMBER} in full
                  </summary>
                  <blockquote cite={DIRECTIVE.url} className="mt-4 space-y-3 text-sm leading-6 text-slate-800 dark:text-slate-200">
                    <p className="font-semibold">
                      Annex {ANNEX_VI_NUMBER}
                      <br />
                      {ANNEX_VI_TITLE}
                    </p>
                    <p>{ANNEX_VI_INTRO}</p>
                    {ANNEX_VI_CRITERIA.map((criterion) => (
                      <div key={criterion.number} className="space-y-2">
                        <p>
                          {criterion.number}. {criterion.text}
                        </p>
                        {criterion.listsCostElements ? (
                          <div className="space-y-2 pl-6">
                            <p>{ANNEX_VI_ELEMENTS_INTRO}</p>
                            {ANNEX_VI_COST_GROUPS.map((group) => (
                              <div key={group.id}>
                                <p>
                                  {group.label} {group.text}
                                </p>
                                <ul className="mt-1 list-none space-y-1 pl-6">
                                  {group.elements.map((element) => (
                                    <li key={element.id}>
                                      {element.label}{" "}
                                      {criterion.number === 3 && element.textUnderCriterion3 ? element.textUnderCriterion3 : element.text}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </blockquote>
                </details>
                <p className="mt-4 max-w-[70ch] text-sm leading-6 text-slate-600 dark:text-slate-400">{AUTHENTIC_TEXT_NOTE}</p>
              </section>

              <section aria-labelledby="delegated-heading" className="mt-12 max-w-[70ch]">
                <h2 id="delegated-heading" className={H2}>
                  Delegated acts and Commission guidance
                </h2>
                <div className={PROSE}>
                  <p>
                    Article 14(7) empowers the Commission to adopt delegated acts that supplement Annex VI by further
                    specifying the criteria. None found as of {CHECKED}. For acts, we looked in three places:
                  </p>
                </div>
                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                  <li>
                    The Directive&apos;s page on EUR-Lex lists five corrigenda, each to a language version other than
                    English, and no act that amends or supplements it.
                  </li>
                  <li>
                    The Publications Office database links no delegated or implementing act to the Directive as its
                    basis.
                  </li>
                  <li>
                    The interinstitutional Register of delegated acts returns nothing for the Directive&apos;s number,
                    its title or the words &ldquo;disproportionate burden&rdquo;.
                  </li>
                </ul>
                <div className={PROSE}>
                  <p>
                    Commission guidance on how to carry out the assessment: none found as of {CHECKED} either. The
                    Commission&apos;s own page on the European Accessibility Act links none. Two EU pages do mention
                    Article 14, and you may come across them. Neither says how to apply the Annex VI criteria:
                  </p>
                </div>
                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                  <li>
                    The AccessibleEU guide{" "}
                    <a href={ACCESSIBLE_EU_GUIDE_URL} rel="noopener" className={LINK}>
                      Getting to know the European legislation on accessibility
                    </a>{" "}
                    summarises Article 14 in two paragraphs and does not mention Annex VI.
                  </li>
                  <li>
                    Your Europe, on its page{" "}
                    <a href={YOUR_EUROPE_URL} rel="noopener" className={LINK}>
                      Services, goods and their digital accessibility
                    </a>
                    , gives the exception one sentence, which says &ldquo;you must provide evidence, reviewed every 5
                    years&rdquo;. Article 14 itself is more exact about who documents, who renews and when a copy goes
                    to an authority, so read the article.
                  </li>
                </ul>
                <div className={PROSE}>
                  <p>
                    One proposal to amend the Directive is pending, and it does not touch any of this. COM(2026) 590
                    of 9 September 2026 is the proposed Public Procurement Act. Its Article 147(9) would delete
                    Article 24(1) of the Directive, on accessibility requirements in public procurement. It leaves
                    Article 14, Annex VI, Article 3 and Article 4 as they are. Our{" "}
                    <Link href="/research/european-accessibility-act" className={LINK}>
                      EAA tracker
                    </Link>{" "}
                    follows it. If a delegated act under Article 14(7) is ever adopted, step 3 of the worksheet will
                    need to change with it.
                  </p>
                </div>
              </section>

              <section aria-labelledby="national-heading" className="mt-12 max-w-[70ch]">
                <h2 id="national-heading" className={H2}>
                  National rules can add to this
                </h2>
                <div className={PROSE}>
                  <p>
                    The Directive is addressed to the Member States (Article 35), which had to adopt national measures
                    and apply them from 28 June 2025 (Article 31). That national law is what you deal with in
                    practice. It designates the authorities, it sets the penalties, which Article 30 leaves to Member
                    States, and it can add procedure to what Article 14 says or differ from it in substance. This
                    worksheet follows the Directive only.
                  </p>
                  <p>
                    One example, read in the official text on {CHECKED}. Ireland transposed Article 14 as Regulation
                    15 of the{" "}
                    <a href={IRELAND_SI_URL} rel="noopener" className={LINK}>
                      European Union (Accessibility Requirements of Products and Services) Regulations 2023 (S.I. No.
                      636 of 2023)
                    </a>
                    , with the Annex VI criteria in Schedule 4. Two of its paragraphs show what a national measure can
                    do:
                  </p>
                </div>
                <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                  <li>
                    Procedure added. Regulation 15(11) covers a step the Directive does not spell out. Where an
                    operator does not comply, within the time given, with an authority&apos;s request for a copy of
                    the assessment, or with a request to a microenterprise dealing with products for the facts
                    relevant to it, the authority may give a direction to provide the information or documentation.
                  </li>
                  <li>
                    Substance settled differently. Article 14(4) of the Directive exempts microenterprises dealing
                    with products from &ldquo;the requirement to document their assessment&rdquo; and says nothing
                    express about the five-year retention. Regulation 15(5) disapplies the whole of Regulation 15(4)
                    for them: documenting, keeping a written record for five years and providing a copy. Regulation
                    15(6) keeps the duty to give the facts when the market surveillance authority asks.
                  </li>
                </ul>
                <div className={PROSE}>
                  <p>
                    The Irish Statute Book&apos;s{" "}
                    <a href={IRELAND_DIRECTORY_URL} rel="noopener" className={LINK}>
                      Legislation Directory
                    </a>
                    , updated to 14 December 2026, lists the Regulations as &ldquo;Not affected&rdquo;, its entry for an
                    instrument that later legislation has not amended.
                  </p>
                  <p>
                    Before you rely on an assessment, read the national act of every Member State where you place the
                    product on the market or provide the service. Our page on{" "}
                    <Link href="/compliance/eaa-ireland" className={LINK}>
                      the EAA in Ireland
                    </Link>{" "}
                    covers the Irish regime, and{" "}
                    <Link href="/research/eaa-penalties" className={LINK}>
                      EAA penalties by Member State
                    </Link>{" "}
                    lists the transposing law and the penalties in each Member State. The{" "}
                    <Link href="/tools/eaa-scope-checker" className={LINK}>
                      EAA scope checker
                    </Link>{" "}
                    is the place to start if you are not yet sure the Act applies to you.
                  </p>
                </div>
              </section>

              <div className="mt-14 max-w-[70ch]">
                <FaqSection faqs={FAQS} />
              </div>

              <NextStep
                source="tool_eaa_burden"
                className="mt-14 max-w-4xl"
                heading="Find out which requirements you do not meet yet"
                body="Article 14 limits a requirement only to the extent that meeting it would fundamentally alter the product or service or impose a disproportionate burden, so an assessment starts with knowing which requirements you fall short of. Paste a page to see which WCAG failures an automated scan finds on it. Automated checks cover only part of WCAG, so read the result as a starting point."
                link={{
                  label: "EAA readiness checklist",
                  href: "/checklists/eaa",
                  description: "Every obligation in the Directive with its article or annex, the Article 14 rows included, with status tracking, notes and Excel export.",
                }}
              />

              <div className="mt-14">
                <RelatedContent
                  excludeUrl={TOOL_PATH}
                  content="European Accessibility Act EAA disproportionate burden Article 14 Annex VI microenterprise exemption accessibility statement compliance penalties"
                  title="Related reading"
                  maxItems={4}
                  showDescriptions
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
