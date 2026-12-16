import type { Metadata } from "next"
import Link from "next/link"
import { asc, and, eq } from "drizzle-orm"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { PageByline } from "@/components/seo/page-byline"
import { RelatedContent } from "@/components/seo/related-content"
import { clampDescription } from "@/lib/metadata"
import { getCaseStudy } from "@/lib/case-studies"
import { db } from "@/lib/db"
import { caseComments } from "@/lib/db/schema"
import { ownerUserIds, toPublicComment } from "@/lib/case-comments-server"
import type { PublicComment } from "@/lib/case-comments"
import { CaseComments } from "@/components/cases/case-comments"
import { CaseToc } from "@/components/cases/case-toc"
import { CasePhoto } from "@/components/cases/case-photo"
import { KeptAndCut } from "@/components/cases/case-charts"
import { CourtPathDiagram } from "@/components/cases/case-illustrations"
import {
  CaseCorrection,
  CaseCorrections,
  CaseExitRamp,
  CaseFacts,
  CaseNote,
  CaseProse,
  CaseQuote,
  CaseScopeSummary,
  CaseSection,
  CaseSourceLinks,
  CaseTable,
  CaseTd,
  CaseTh,
  CaseTimeline,
} from "@/components/cases/case-primitives"

// Source rule for this study: government documents only. Every statement was
// read in the FTC's own papers or the Federal Register; nothing here rests on
// press coverage, vendor statements or law firm notes. Paragraph numbers (¶)
// are to the complaint as issued on 21 April 2025, not the January draft.

const CASE_SLUG = "ftc-accessibe-order"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "FTC and accessiBe: The $1 Million Overlay Order"
const pageDescription =
  "What the FTC alleged about accessiBe's accessWidget, what the 2025 consent order forbids for 20 years, and what it leaves open. Told only from US government documents."

const sources = {
  casePage: "https://www.ftc.gov/legal-library/browse/cases-proceedings/2223156-accessibe-inc",
  complaint:
    "https://www.ftc.gov/system/files/ftc_gov/pdf/complaint.222_3156_-_accessibe_final_consent_package_without_signatures.pdf",
  order:
    "https://www.ftc.gov/system/files/ftc_gov/pdf/d-o.222_3156_-_accessibe_final_consent_package_without_signatures-2.pdf",
  letters:
    "https://www.ftc.gov/system/files/ftc_gov/pdf/letters.222_3156_-_accessibe_final_consent_package_without_signatures-3.pdf",
  federalRegister:
    "https://www.federalregister.gov/documents/2025/01/06/2024-31765/accessibe-analysis-of-proposed-consent-order-to-aid-public-comment",
  federalRegisterPdf: "https://www.govinfo.gov/content/pkg/FR-2025-01-06/pdf/2024-31765.pdf",
  pressJanuary:
    "https://www.ftc.gov/news-events/news/press-releases/2025/01/ftc-order-requires-online-marketer-pay-1-million-deceptive-claims-its-ai-product-could-make-websites",
  pressApril:
    "https://www.ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million",
  businessBlog:
    "https://www.ftc.gov/business-guidance/blog/2025/04/million-dollar-blunder-how-ftcs-settlement-software-provider-accessibe-can-help-your-business-avoid",
  refunds: "https://www.ftc.gov/enforcement/refunds",
  titleTwoRule: "https://www.govinfo.gov/content/pkg/FR-2024-04-24/pdf/2024-07758.pdf",
  titleTwoExtension:
    "https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web",
}

const ogImage = `/api/og?title=${encodeURIComponent("The FTC's accessiBe order")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "FTC accessiBe",
    "accessiBe order",
    "accessiBe FTC complaint",
    "accessWidget FTC",
    "accessibility overlay FTC",
    "FTC Docket C-4817",
    "overlay WCAG compliance claims",
    "accessibility widget deceptive advertising",
    "AI accessibility claims",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "The FTC's accessiBe order, case study" }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: clampDescription(pageDescription),
    images: [ogImage],
  },
}

export const revalidate = 300

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Case Studies", url: "https://accessibility.build/cases" },
  { name: "FTC and accessiBe", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "claims", label: "What the ads promised" },
  { id: "allegations", label: "What the FTC alleged" },
  { id: "reviews", label: "The disputed reviews" },
  { id: "timeline", label: "Step by step" },
  { id: "order", label: "What the order requires" },
  { id: "comments", label: "What the public asked for" },
  { id: "lessons", label: "What it means in practice" },
  { id: "record", label: "Easy to misread" },
  { id: "open", label: "What is still open" },
  { id: "sources", label: "Sources" },
  { id: "discussion", label: "Discussion" },
]

async function loadComments(): Promise<PublicComment[]> {
  try {
    const rows = await db
      .select()
      .from(caseComments)
      .where(and(eq(caseComments.caseSlug, CASE_SLUG), eq(caseComments.status, "approved")))
      .orderBy(asc(caseComments.createdAt))
    const owners = ownerUserIds()
    return rows.map((row) => toPublicComment(row, owners))
  } catch (error) {
    console.error("Case comments could not be loaded:", error)
    return []
  }
}

function Ext({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  )
}

export default async function FtcAccessibeCasePage() {
  const comments = await loadComments()

  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema
        route={`/cases/${CASE_SLUG}`}
        title={pageTitle}
        description={pageDescription}
        datePublished={study.datePublished}
        section="Case study"
      />

      <article className="bg-white pb-20 dark:bg-slate-950">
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
                  <Link href="/cases" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Case studies
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li aria-current="page" className="text-slate-900 dark:text-white">
                  FTC and accessiBe
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Regulators and enforcement
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              In the Matter of accessiBe
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              A company said one line of code would make a website meet WCAG within 48 hours. The US Federal Trade
              Commission alleged that the promise was false, misleading or unsubstantiated, and that some of the
              favourable reviews had been paid for.
            </p>

            <div className="mt-7">
              <PageByline route={`/cases/${CASE_SLUG}`} />
            </div>

            <CaseFacts facts={study.facts} />
          </div>
        </header>

        <div className="container-wide">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-x-12 py-14 lg:grid-cols-[13rem_minmax(0,1fr)]">
            <CaseToc entries={TOC} />
            <div className="min-w-0 space-y-14">
              <CaseScopeSummary
                title="What this order does and does not settle"
                lede="This is an agreed order from a consumer protection agency. It is about advertising, not about whether any website breaks the ADA."
                establishedLabel="In the order"
                notEstablishedLabel="Not decided"
                established={[
                  <>
                    accessiBe may not say that its automated products can make any website WCAG compliant, or keep
                    it compliant as content changes, or make any claim about their benefits or performance, unless
                    it holds and relies on competent and reliable evidence that the claim is true.
                  </>,
                  <>
                    It must pay the FTC $1,000,000, disclose paid connections with reviewers, and tell buyers
                    before they pay that the product does not fix third-party domains or subdomains that do not
                    also use it.
                  </>,
                  <>The order was issued on 21 April 2025 and runs for at least 20 years.</>,
                ]}
                notEstablished={[
                  <>
                    Whether the allegations were proved. accessiBe neither admitted nor denied them, except as the
                    order states and apart from the facts needed for jurisdiction. No court heard the evidence.
                  </>,
                  <>
                    Whether a website running a widget violates the ADA. The order is made under the FTC Act, and
                    two of the Commissioners who approved the complaint said their vote took no position on what
                    the ADA requires for third-party content.
                  </>,
                  <>
                    Anything about other overlay companies. The order binds the two accessiBe companies, their
                    successors, and people acting with them who have notice of it.
                  </>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    accessiBe Ltd. was founded in Israel in 2018, and since 2019 it has sold accessWidget, a
                    plug-in that the FTC calls a website &ldquo;overlay.&rdquo; An overlay, in the FTC&apos;s
                    description, is not intended to change a site&apos;s code permanently. It lets a visitor make
                    temporary changes to the interface, such as colour contrast or text size.
                  </p>
                  <p>
                    The company advertised something larger. Its website, videos and social media said the product
                    used artificial intelligence to make a website compliant with the Web Content Accessibility
                    Guidelines within 48 hours, and to keep it compliant by scanning it again every day.
                  </p>
                  <p>
                    In November 2022 the Federal Trade Commission told the company it was under investigation. On
                    3 January 2025 the agency announced a complaint and a proposed order that accessiBe had agreed
                    to. The complaint alleges that the compliance claims were false, misleading or unsubstantiated;
                    that reviews on third-party sites were advertisements made to look independent; and that
                    accessiBe did not disclose that it had paid for them.
                  </p>
                  <p>
                    After a public comment period the Commission issued the complaint and the final order on 21
                    April 2025 and published them the next day. accessiBe must pay $1 million. The complaint
                    remains a set of allegations: the company settled without admitting or denying them, and they
                    were never tested at a hearing. The order does say that if the FTC later has to go to court to
                    collect the payment, the facts alleged will be taken as true for that purpose.
                  </p>
                </CaseProse>

                <CourtPathDiagram
                  stops={[
                    { court: "FTC", year: "Nov 2022", outcome: "Gives notice", tone: "neutral" },
                    { court: "Commission", year: "3 Jan 2025", outcome: "Proposed order", tone: "plaintiff" },
                    { court: "Public", year: "to 5 Feb 2025", outcome: "Comment period", tone: "neutral" },
                    { court: "Commission", year: "21 Apr 2025", outcome: "Final order", tone: "plaintiff" },
                  ]}
                  duration="About 2 years, 5 months from notice to final order"
                />

                <CasePhoto
                  src="/images/cases/ftc-man-controlling-trade.webp"
                  alt="A large limestone sculpture of a muscular man straining to hold back a rearing horse, beside the curved corner of a stone government building in Washington, with a white-blossomed tree against a deep blue sky."
                  caption="Man Controlling Trade, one of the sculptures outside the Federal Trade Commission building in Washington. The FTC polices deceptive advertising; it does not enforce the ADA."
                  credit="Carol M. Highsmith, Library of Congress. Public domain."
                  creditHref="https://commons.wikimedia.org/wiki/File:Man_Controlling_Trade_statue,_FTC_Building,_Washington,_D.C_LCCN2011630575.tif"
                  width={1400}
                  height={1077}
                  priority
                />

                <CaseSourceLinks
                  ariaLabel="Sources for what happened"
                  sources={[
                    { label: "Complaint, ¶¶ 4, 7, 19, 76 and 89 to 96", href: sources.complaint },
                    { label: "FTC announcement, 3 January 2025", href: sources.pressJanuary },
                    { label: "Federal Register, 6 January 2025", href: sources.federalRegister },
                    { label: "Decision and Order, 21 April 2025", href: sources.order },
                    { label: "FTC announcement, 22 April 2025", href: sources.pressApril },
                  ]}
                />
              </CaseSection>

              <CaseSection id="claims" title="What the ads promised">
                <CaseProse>
                  <p>
                    The complaint quotes accessiBe&apos;s advertising at length, with exhibits. The pitch divided
                    WCAG into two parts. A visible panel of display settings was said to cover about 30 percent of
                    the requirements at once. An AI process was said to handle the other 70 percent, including
                    screen reader and keyboard support, within 48 hours.
                  </p>
                </CaseProse>

                <CaseTable caption="Claims quoted in the FTC complaint">
                  <thead>
                    <tr>
                      <CaseTh>Where it appeared</CaseTh>
                      <CaseTh>What it said</CaseTh>
                      <CaseTh>Complaint</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>30-second video</CaseTd>
                      <CaseTd>
                        &ldquo;the first and only AI-automated web accessibility solution that allows every business
                        to meet ADA and WCAG compliance in 48 hours for only $490 per year&rdquo;
                      </CaseTd>
                      <CaseTd>¶ 37</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>3-minute demo video</CaseTd>
                      <CaseTd>
                        &ldquo;always ensuring compliance by re-scanning and re-analyzing your website every 24
                        hours&rdquo;
                      </CaseTd>
                      <CaseTd>¶ 44</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Facebook post, March 2020</CaseTd>
                      <CaseTd>&ldquo;Automatically comply with the WCAG 2.1 at the AA level.&rdquo;</CaseTd>
                      <CaseTd>¶ 49</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Tweet, November 2020</CaseTd>
                      <CaseTd>
                        &ldquo;The #1 Fully Automated Web Accessibility Solution for ADA &amp; WCAG
                        Compliance.&rdquo;
                      </CaseTd>
                      <CaseTd>¶ 50</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    Most subscriptions were for the Standard plan, for sites under 1,000 pages, at $49 a month or
                    $490 a year. Larger plans were listed at $1,490 and $3,490 a year, with an enterprise tier
                    priced on request. Each subscription covered one web domain. Agencies and web designers could
                    resell the product at a 20 percent discount, which they could pass on or keep as commission.
                  </p>
                  <p>
                    The limits, the complaint says, were harder to find. It alleges that unless the customer bought
                    additional services, accessWidget did not make documents, PDFs, audio, video, certain image files
                    or embedded content accessible, and that it did nothing for third-party domains or subdomains
                    unless they also used the product. Where accessiBe said so at all, it adds, the statement was
                    buried in its terms of service, blog posts or other sub-pages (¶ 86).
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the advertising claims and prices"
                  sources={[
                    { label: "Complaint, ¶¶ 7, 20 to 24, 28 to 51, 86", href: sources.complaint },
                  ]}
                />
              </CaseSection>

              <CaseSection id="allegations" title="What the FTC alleged about the product">
                <CaseProse>
                  <p>
                    The complaint sets out its test first. Level AA, which includes every Level A criterion, is
                    widely used in accessibility standards around the world, it says, so a website that fails a
                    relevant A or AA criterion is not WCAG compliant (¶¶ 16 to 18). It then says that websites running accessWidget were tested by hand,
                    across e-commerce, banking, medicine, property, restaurants, education and other sectors, and
                    that in a number of instances they failed or had failed those criteria. It does not say how many
                    sites were tested or how many failed.
                  </p>
                  <p>
                    The complaint names the success criteria itself. The mapping below is the FTC&apos;s, not
                    ours.
                  </p>
                </CaseProse>

                <CaseTable caption="Barriers the FTC alleged on sites running accessWidget, with the criteria it cited">
                  <thead>
                    <tr>
                      <CaseTh>Area</CaseTh>
                      <CaseTh>What the complaint describes</CaseTh>
                      <CaseTh>Criteria cited by the FTC</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Images (¶ 79)</CaseTd>
                      <CaseTd>
                        Alt text missing for every image on a gallery page; strings the FTC called essentially
                        gibberish; &ldquo;Brown
                        bread on white ceramic plate&rdquo; or &ldquo;gluten-free item&rdquo; for images of filet
                        mignon and bison filets
                      </CaseTd>
                      <CaseTd>1.1.1 (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Keyboard and pop-ups (¶ 80)</CaseTd>
                      <CaseTd>
                        Keyboard traps in a reservation form and a search box; missing focus indicators; pop-ups not
                        announced to screen readers
                      </CaseTd>
                      <CaseTd>2.1.1, 2.4.3, 1.1.1, 1.3.1 (A); 2.4.7, 4.1.3 (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Navigation, forms and filters (¶ 81)</CaseTd>
                      <CaseTd>
                        A tab announced as selected when it was not; a 5-star rating read as a
                        &ldquo;previous&rdquo; button; no announcement when an item was added to a cart; a price
                        slider that could not be moved by keyboard
                      </CaseTd>
                      <CaseTd>2.1.1, 1.1.1, 1.3.1, 3.3.1, 2.4.3 (A); 4.1.3, 2.4.7 (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Tables (¶ 82)</CaseTd>
                      <CaseTd>Headers coded so that cells were not read with the heading they belong to</CaseTd>
                      <CaseTd>1.3.1 (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Audio and video (¶ 83)</CaseTd>
                      <CaseTd>Linked media without adequate transcripts or captions</CaseTd>
                      <CaseTd>1.2.1, 1.2.2 (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>PDFs and third-party pages (¶¶ 84 and 85)</CaseTd>
                      <CaseTd>
                        PDF files that were not accessible; checkout or reservation pages on other domains where the
                        product was not installed
                      </CaseTd>
                      <CaseTd>All relevant criteria, for PDFs</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseNote title="On keyboard traps">
                  Specialists will expect 2.1.2 No Keyboard Trap beside the traps in the second row. The complaint
                  cites 2.1.1 Keyboard instead, and the table reports what it says.
                </CaseNote>

                <CaseProse className="mt-8">
                  <p>
                    Two paragraphs matter beyond this case. The complaint states, citing the W3C and the Utah State
                    University institute behind the WAVE tool, that{" "}
                    <strong>
                      &ldquo;no automated testing tool alone can determine if a website meets accessibility
                      standards. Rather, manual human testing is required.&rdquo;
                    </strong>{" "}
                    (¶ 78). And it says the barriers were consistent with what the company&apos;s own people had
                    found:
                  </p>
                </CaseProse>
                <CaseQuote source="FTC complaint, In the Matter of accessiBe Inc., ¶ 88. An allegation, not a finding.">
                  &ldquo;During these manual tests of websites with accessWidget, accessiBe&apos;s own testers
                  identified errors on nearly all websites tested.&rdquo;
                </CaseQuote>
                <CaseSourceLinks
                  ariaLabel="Sources for the product allegations"
                  sources={[{ label: "Complaint, ¶¶ 14 to 18 and 77 to 90", href: sources.complaint }]}
                />
              </CaseSection>

              <CaseSection id="reviews" title="The reviews the FTC called advertisements">
                <CaseProse>
                  <p>
                    Another large part of the complaint is not about code. It alleges a campaign to place
                    advertising &ldquo;disguised as impartial third-party reviews and articles&rdquo; (¶ 26), and it
                    gives names, dates and prices. It also alleges that in some instances accessiBe, or people
                    working for it, asked the publisher to leave out or remove the word &ldquo;sponsored&rdquo; or
                    any other sign that the review was paid for (¶¶ 53 and 70).
                  </p>
                  <ul>
                    <li>
                      <strong>$1,900</strong> for a review on Webdesigner Depot dated 25 September 2020, which
                      accessiBe approved before it ran. The publisher had also received accessWidget on four websites
                      in exchange for more advertising. The review did not at first disclose the relationship. A
                      line saying it was &ldquo;published in partnership with our web accessibility partner,
                      accessiBe&rdquo; was added, in small print at the end, after readers complained (¶¶ 64 and
                      65).
                    </li>
                    <li>
                      <strong>$850</strong> for a &ldquo;review&rdquo; dated 1 September 2020 on uxplanet.org, which
                      also received accessWidget free (¶ 72).
                    </li>
                    <li>
                      A marketing company hired to generate many similar reviews and to push criticism lower in
                      Google&apos;s results (¶ 67).
                    </li>
                  </ul>
                  <p>
                    The complaint also alleges that accessiBe knew. Employees or others had warned the company that
                    undisclosed payments were deceptive (¶ 69), and it had been tracking a critic&apos;s website
                    documenting paid articles since at least December 2021 (¶ 72). It ended its relationship with
                    some advertising agencies after a review in June 2022, but did not begin checking its third-party
                    reviews until April 2023, five months after the FTC&apos;s notice (¶¶ 73 and 76).
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the review allegations"
                  sources={[
                    { label: "Complaint, ¶¶ 26, 52 to 76 and 91 to 96", href: sources.complaint },
                    { label: "FTC business guidance, 23 April 2025", href: sources.businessBlog },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Step by step">
                <CaseTimeline
                  entries={[
                    {
                      date: "2018",
                      title: "accessiBe Ltd. is founded in Israel",
                      body: "Sales of accessWidget begin in 2019. A Delaware subsidiary, accessiBe Inc., follows in 2020.",
                    },
                    {
                      date: "Sep 2020",
                      title: "Two disputed reviews are published",
                      body: "The uxplanet.org article is dated 1 September and the Webdesigner Depot article 25 September, according to the complaint.",
                    },
                    {
                      date: "Nov 2022",
                      title: "The FTC gives notice",
                      body: "The agency tells the company it is investigating its claims about its products and its product reviews.",
                    },
                    {
                      date: "3 Jan 2025",
                      title: "Complaint and proposed order announced",
                      body: "The Commission votes 5-0 to accept the proposed consent order. Commissioners Ferguson and Holyoak issue a joint separate statement concurring.",
                      emphasis: "pivot",
                    },
                    {
                      date: "6 Jan 2025",
                      title: "Published for comment",
                      body: "The Federal Register carries the FTC's analysis. Comments are due by 5 February 2025.",
                    },
                    {
                      date: "21 Apr 2025",
                      title: "Complaint and final order issued",
                      body: "Docket No. C-4817. The Commission also answers those who commented and makes no changes to the order.",
                      emphasis: "resolution",
                    },
                    {
                      date: "22 Apr 2025",
                      title: "Published and announced",
                      body: "The FTC announces that the Commission voted 3-0 to approve. The order takes effect when it is published on ftc.gov, and payment is due within 8 days of that.",
                    },
                  ]}
                />
                <CaseNote title="Which April date is right">
                  Both. The order is stamped as issued on 21 April 2025. The FTC announced the approval on 22 April,
                  and that is the date on its press release and on other pages of this site.
                </CaseNote>
                <CaseSourceLinks
                  ariaLabel="Sources for the chronology"
                  sources={[
                    { label: "Complaint, ¶¶ 7, 19, 64, 72 and 76", href: sources.complaint },
                    { label: "FTC announcement, 3 January 2025", href: sources.pressJanuary },
                    { label: "Federal Register, 6 January 2025", href: sources.federalRegister },
                    { label: "Decision and Order", href: sources.order },
                    { label: "Letters to commenters", href: sources.letters },
                    { label: "FTC announcement, 22 April 2025", href: sources.pressApril },
                  ]}
                />
              </CaseSection>

              <CaseSection id="order" title="What the order requires">
                <CaseProse>
                  <p>
                    The order has thirteen provisions. Five of them restrict what accessiBe can say, two deal with
                    the money, one requires customer information so that refunds could be paid, and the rest cover
                    reporting, record keeping, monitoring and how long it lasts.
                  </p>
                </CaseProse>

                <KeptAndCut
                  title="Inside the order and outside it"
                  lede="The left column paraphrases the order's provisions. The right column is our reading of what is absent from its text."
                  keptHeading="The order requires"
                  cutHeading="The order does not"
                  kept={[
                    "Competent and reliable evidence before claiming that an automated product can make any website WCAG compliant or keep it compliant, or making any claim about its benefits or performance (Provision I)",
                    "No misrepresentation of any material fact about any product or service, including cost and limitations (II)",
                    "No passing off of paid reviews or endorsers as independent (III)",
                    "Clear disclosure, next to the claim, of any connection with an endorser that buyers would not expect (IV)",
                    "Telling buyers, before they pay, that third-party domains and subdomains are not fixed unless they also use the product (V)",
                    "Payment of $1,000,000 to the FTC (VI)",
                  ]}
                  cut={[
                    "Ban the sale of accessWidget or of overlays in general",
                    "Find that the product never helps any user",
                    "Order accessiBe to repair any customer's website",
                    "Say that a customer who installed the product broke the law",
                    "Name a WCAG version or conformance level that a customer's site must meet",
                    "Bind any other company selling a similar product",
                  ]}
                  note="Provision I covers any accessiBe product or service marketed as correcting accessibility barriers through automated tools, not only accessWidget."
                />

                <CaseProse>
                  <p>
                    The evidence standard is the part to read twice. Evidence means tests, analyses or studies that
                    qualified people carried out and judged objectively, using methods generally accepted in the
                    profession as accurate and reliable. The company must have it, and rely on it, when the claim is
                    made, not afterwards, and it has to be weighed against the entire body of relevant and reliable
                    evidence. A screenshot of a clean automated
                    scan would be hard to fit into that definition, though that is our view and not something the
                    order says.
                  </p>
                  <p>
                    Breaking a final FTC order has a price. The January 2025 announcement put it at up to $51,744
                    for each violation, as the figure then stood. The order lasts 20 years from its issue date. It can
                    last longer if the government goes to federal court alleging that it was broken, unless that
                    case fails.
                  </p>
                </CaseProse>
                <CaseQuote source="Samuel Levine, then Director of the FTC's Bureau of Consumer Protection, 3 January 2025">
                  &ldquo;Overstating a product&apos;s AI or other capabilities without adequate evidence is deceptive,
                  and the FTC will act to stop it.&rdquo;
                </CaseQuote>
                <CaseSourceLinks
                  ariaLabel="Sources for the order"
                  sources={[
                    { label: "Decision and Order, Provisions I to XIII", href: sources.order },
                    { label: "FTC announcement, 3 January 2025", href: sources.pressJanuary },
                  ]}
                />
              </CaseSection>

              <CaseSection id="comments" title="What the public asked for">
                <CaseProse>
                  <p>
                    The FTC published 50 letters replying to comments on the proposed order. Many of the commenters
                    supported the action. By our count about half questioned whether the payment was large enough.
                    One wanted accessiBe to have to say in its marketing that the product does not make sites
                    compliant and may introduce risks of violations instead. One urged the FTC to consider whether
                    enforcement against other overlay companies was appropriate. The Commission issued the order without changes. On the marketing request it answered that the ban on deceptive WCAG claims &ldquo;appropriately corresponds to the
                    scope of the challenged advertising claims.&rdquo;
                  </p>
                  <p>
                    A separate point had been made inside the Commission in January. Commissioner Andrew Ferguson, joined by Commissioner Melissa Holyoak, voted for the complaint but wrote separately
                    about third-party pages, such as a payment or booking service on another domain:
                  </p>
                </CaseProse>
                <CaseQuote source="Concurring statement of Commissioner Ferguson, joined by Commissioner Holyoak, 90 Fed. Reg. 649 (6 January 2025)">
                  &ldquo;My vote should not be taken as endorsing the position that the ADA, or the WCAG, require a
                  website operator to ensure that some or all of the third-party domains or subdomains with which it
                  integrates are accessible.&rdquo;
                </CaseQuote>
                <CaseSourceLinks
                  ariaLabel="Sources for the comments and the concurring statement"
                  sources={[
                    { label: "FTC letters to commenters, 21 April 2025", href: sources.letters },
                    { label: "Federal Register notice with the statement (PDF)", href: sources.federalRegisterPdf },
                  ]}
                />
              </CaseSection>

              <CaseSection id="lessons" title="What it means in practice">
                <CaseProse>
                  <p>
                    The order is addressed to one business. The rule behind it, section 5 of the FTC Act, covers unfair or
                    deceptive acts or practices in commerce generally. Anyone who sells accessibility products or
                    services in the United States can take three things from the record.
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="Hold the evidence before the claim"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            hand testing of customer sites, with the advertising matched to the result.
                          </b>
                        </>
                      }
                    >
                      The complaint says accessiBe ran manual tests and found errors on nearly all of the sites. If
                      that is right, the information needed to correct the claim was already inside the company.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="Put the limits where the promise is"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a clear statement, next to the claim, of what is not covered.
                          </b>
                        </>
                      }
                    >
                      The complaint says PDFs, video and third-party checkouts were outside what accessWidget itself
                      covered. The order now requires the domain limit to be disclosed clearly, and before the buyer owes
                      anything.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="Label paid praise"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            two separate counts in the FTC&apos;s complaint.
                          </b>
                        </>
                      }
                    >
                      The complaint says accessiBe paid $850 and $1,900 for two of the reviews. The FTC&apos;s position is that an advertisement made to look like an independent review is
                      deceptive even if what it says about the product is true (¶ 72).
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    For a buyer the questions follow from the same papers. Ask who tested the product on real
                    customer sites, by hand, and when. Ask which parts of WCAG it does not address. Ask what happens
                    on your booking, payment and PDF pages. Our guide to{" "}
                    <Link href="/guides/accessibility-overlays">accessibility overlays</Link> covers the technical
                    side, the <Link href="/guides/accessibility-overlay-alternatives">alternatives guide</Link>{" "}
                    covers what to do instead, and the{" "}
                    <Link href="/tools/overlay-detector">overlay detector</Link> shows whether a site is running one.
                  </p>
                  <p>
                    Public bodies get no shortcut here either. When the Justice Department adopted WCAG 2.1 Level AA
                    for state and local governments in April 2024, several comments raised concerns about public bodies
                    using overlays. The Department replied that the rule sets a technical standard and does not address the internal
                    policies or procedures an entity might use to meet it. Once the compliance dates arrive, in
                    April 2027 or April 2028 depending on the body, covered content has to meet the standard, subject
                    to the rule&apos;s exceptions. See our <Link href="/compliance/title-ii">Title II page</Link>.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the practical points"
                  sources={[
                    { label: "Complaint, ¶¶ 64, 72, 75, 86, 88 and 91 to 97", href: sources.complaint },
                    { label: "Decision and Order, Provision V", href: sources.order },
                    { label: "ADA Title II web rule, 89 Fed. Reg. at 31396 (PDF)", href: sources.titleTwoRule },
                    { label: "Title II dates extended, 91 Fed. Reg. 20902", href: sources.titleTwoExtension },
                  ]}
                />
              </CaseSection>

              <CaseSection id="record" title="Easy to misread">
                <CaseCorrections>
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The FTC fined accessiBe $1 million."
                    record="The order calls the payment monetary relief. It may go into a fund for refunds to customers, and whatever is not used goes to the US Treasury. Civil penalties are what the company would face for breaking the order later."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="A court found that the product does not work."
                    record="No court was involved. This was an administrative complaint settled by consent, and the company neither admitted nor denied the allegations, except as the order states and apart from the facts needed for jurisdiction."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The FTC banned accessibility overlays."
                    record="The order does not stop anyone selling or using an overlay. It stops one company from making compliance claims that it cannot support."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="accessiBe can never again say that its product makes a site compliant."
                    record="It can, if the statement is not misleading and it already holds and relies on competent and reliable evidence that it is true. The same test now applies to any claim about the product's benefits or performance."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="This was an ADA case."
                    record="It was brought under section 5 of the FTC Act, which covers deceptive practices. The complaint says nothing about whether any customer complied with the ADA."
                  />
                </CaseCorrections>
                <CaseSourceLinks
                  ariaLabel="Sources for the corrections"
                  sources={[
                    { label: "Decision and Order, p. 1 and Provisions I, VI and VII", href: sources.order },
                    { label: "FTC announcement, 3 January 2025", href: sources.pressJanuary },
                    { label: "Complaint, ¶¶ 89 to 97", href: sources.complaint },
                  ]}
                />
              </CaseSection>

              <CaseSection id="open" title="What is still open">
                <CaseProse>
                  <p>
                    <strong>Refunds.</strong> In April 2025 the FTC described the $1 million as money for consumers,
                    and the order requires accessiBe to hand over the customer details needed to pay them. The final
                    use is left to the Commission. When we checked on 17 December 2026, its list of active refund
                    programmes did not mention accessiBe, and we found no FTC announcement that refunds had been
                    sent.
                  </p>
                  <p>
                    <strong>Compliance.</strong> accessiBe had to file a sworn compliance report one year after the
                    order was issued, so by April 2026. We found no published report and no FTC announcement alleging
                    a breach. The FTC&apos;s case page was last updated on 22 April 2025 and still shows the case
                    status as pending; the final order is nonetheless in force.
                  </p>
                  <p>
                    <strong>Everyone else.</strong> An order against one company is not a rule for an industry. It
                    does show the FTC&apos;s reasoning in technical detail, and any seller of automated accessibility
                    products can read it. For private lawsuits over websites, which follow a different
                    law, see the <Link href="/cases/robles-v-dominos">Domino&apos;s</Link> and{" "}
                    <Link href="/cases/gil-v-winn-dixie">Winn-Dixie</Link> studies. For another case that a
                    government agency brought, see{" "}
                    <Link href="/cases/us-v-regents-uc-berkeley">the UC Berkeley consent decree</Link>.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  label="Checked"
                  ariaLabel="Pages checked for later events"
                  sources={[
                    { label: "Decision and Order, Provisions VII, VIII and X", href: sources.order },
                    { label: "FTC business guidance, 23 April 2025", href: sources.businessBlog },
                    { label: "FTC refund programmes, 17 December 2026", href: sources.refunds },
                    { label: "FTC case page, 17 December 2026", href: sources.casePage },
                  ]}
                />
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    The text of this study uses US government documents only. We read the complaint, the order and the Federal
                    Register notice in full in December 2026. The complaint&apos;s exhibits, which include the videos,
                    are on the FTC case page; we relied on the complaint&apos;s account of them.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">FTC record</h3>
                  <ul>
                    <li><Ext href={sources.casePage}>FTC case page, accessiBe Inc., File No. 222-3156</Ext></li>
                    <li><Ext href={sources.complaint}>Complaint, Docket No. C-4817, issued 21 April 2025 (PDF, 27 pages)</Ext></li>
                    <li><Ext href={sources.order}>Decision and Order, Docket No. C-4817, issued 21 April 2025 (PDF, 10 pages)</Ext></li>
                    <li><Ext href={sources.letters}>Letters to commenters, 21 April 2025 (PDF, 79 pages)</Ext></li>
                    <li><Ext href={sources.pressJanuary}>FTC press release, 3 January 2025</Ext></li>
                    <li><Ext href={sources.pressApril}>FTC press release, 22 April 2025</Ext></li>
                    <li><Ext href={sources.businessBlog}>FTC business guidance, 23 April 2025</Ext></li>
                    <li><Ext href={sources.refunds}>FTC list of refund programmes</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Federal Register</h3>
                  <ul>
                    <li>
                      <Ext href={sources.federalRegister}>
                        accessiBe; Analysis of Proposed Consent Order To Aid Public Comment, 90 Fed. Reg. 647 (6
                        January 2025), with the concurring statement
                      </Ext>
                    </li>
                    <li>
                      <Ext href={sources.titleTwoRule}>
                        ADA Title II web and mobile app rule, 89 Fed. Reg. 31320 (24 April 2024), discussion of
                        overlays at 31396
                      </Ext>
                    </li>
                    <li>
                      <Ext href={sources.titleTwoExtension}>
                        Extension of the Title II compliance dates, 91 Fed. Reg. 20902 (20 April 2026)
                      </Ext>
                    </li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments caseSlug={CASE_SLUG} caseTitle="FTC and accessiBe" initialComments={comments} />

              <RelatedContent
                excludeUrl={`/cases/${CASE_SLUG}`}
                content="accessibility overlay widget FTC accessiBe deceptive compliance claims automated testing"
                title="Related reading"
                maxItems={4}
                showDescriptions
              />
            </div>
          </div>
        </div>
      </article>
    </>
  )
}
