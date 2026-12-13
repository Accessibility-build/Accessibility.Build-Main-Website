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
import { CourtPathDiagram } from "@/components/cases/case-illustrations"
import { ArchivePair, SplitBoard } from "@/components/cases/case-evidence"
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

const CASE_SLUG = "acheson-hotels-v-laufer"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "Acheson Hotels v. Laufer: The ADA Tester Case"
const pageDescription =
  "A sourced account of Acheson Hotels v. Laufer: the hotel booking-site rule, the tester who sued over 600 hotels, the circuit split, and why the Supreme Court decided only that nothing was left to decide."

const sources = {
  opinion: "https://www.supremecourt.gov/opinions/23pdf/22-429_h315.pdf",
  preliminaryPrint: "https://www.supremecourt.gov/opinions/23pdf/601us1r01_q86b.pdf",
  docket: "https://www.supremecourt.gov/search.aspx?filename=/docket/docketfiles/html/public/22-429.html",
  petition:
    "https://www.supremecourt.gov/DocketPDF/22/22-429/245794/20221104110538361_Acheson%20v.%20Laufer%20-%20cert.%20petition.pdf",
  usBrief:
    "https://www.supremecourt.gov/DocketPDF/22/22-429/268948/20230612182635037_22-429npacUnitedStates.pdf",
  suggestion:
    "https://www.supremecourt.gov/DocketPDF/22/22-429/272778/20230724163218108_No%2022-429%20Acheson%20Hotels%20v.%20Laufer%20Suggestion%20of%20Mootness%20Final%20For%20Filing.pdf",
  transcript: "https://www.supremecourt.gov/oral_arguments/argument_transcripts/2023/22-429_9klb.pdf",
  firstCircuit: "https://media.ca1.uscourts.gov/pdf.opinions/21-1410P-01A.pdf",
  district:
    "https://www.govinfo.gov/content/pkg/USCOURTS-med-2_20-cv-00344/pdf/USCOURTS-med-2_20-cv-00344-0.pdf",
  rule: "https://www.ecfr.gov/current/title-28/chapter-I/part-36/subpart-C/section-36.302",
  guidance: "https://www.ecfr.gov/current/title-28/chapter-I/part-36/appendix-Appendix%20A%20to%20Part%2036",
  disciplineReport: "https://www.adatitleiii.com/wp-content/uploads/sites/25/2023/07/21-mc-00014_doc13.pdf",
  disciplineOrder: "https://www.adatitleiii.com/wp-content/uploads/sites/25/2023/07/21-mc-00014_doc14.pdf",
  fourthCircuitGillespie: "https://www.ca4.uscourts.gov/opinions/231819.U.pdf",
  naranda: "https://www.ca4.uscourts.gov/opinions/202348.P.pdf",
  fda: "https://www.supremecourt.gov/opinions/23pdf/602us1r35_h3ci.pdf",
  waybackBefore: "https://web.archive.org/web/20200922113713/https://thecoastvillageinn.com/",
  waybackAfter: "https://web.archive.org/web/20201130082952/https://thecoastvillageinn.com/",
}

const ogImage = `/api/og?title=${encodeURIComponent("Acheson Hotels v. Laufer")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "Acheson Hotels v. Laufer",
    "Deborah Laufer",
    "ADA tester standing",
    "hotel reservation website ADA",
    "28 CFR 36.302(e)",
    "ADA reservation rule",
    "Supreme Court ADA website",
    "tester standing circuit split",
    "hotel accessibility information website",
    "Munsingwear vacatur",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "Acheson Hotels v. Laufer case study" }],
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
  { name: "Acheson Hotels v. Laufer", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "rule", label: "The rule she sued under" },
  { id: "timeline", label: "Three years, step by step" },
  { id: "lower-courts", label: "What the lower courts held" },
  { id: "supreme-court", label: "What the Supreme Court did" },
  { id: "dismissal", label: "Why the case disappeared" },
  { id: "lessons", label: "What it means for site owners" },
  { id: "record", label: "Correcting the record" },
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

export default async function AchesonLauferCasePage() {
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
                  Acheson Hotels v. Laufer
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Standing and mootness
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              Acheson Hotels v. Laufer
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              A woman who had sued hundreds of hotels over what their booking pages failed to say took the
              question of whether she was allowed to sue all the way to the Supreme Court. Then she dropped
              the case, and the Court decided only that there was nothing left to decide.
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
                established={[
                  <>
                    The case was moot once Deborah Laufer dismissed her suit against Acheson with prejudice in
                    July 2023. All nine justices agreed on that judgment.
                  </>,
                  <>
                    The First Circuit&apos;s 2022 decision that she had standing was vacated, so it no longer
                    binds anyone, including courts in the First Circuit.
                  </>,
                  <>
                    The federal reservation rule, 28 C.F.R. 36.302(e)(1), requires hotels to describe their
                    accessible features in the reservation service in enough detail for a disabled guest to
                    judge for themselves. Nobody in the case disputed that the rule exists or applies online.
                  </>,
                ]}
                notEstablished={[
                  <>
                    Whether a tester who never intends to stay at a hotel has standing to sue over its booking
                    page. Only Justice Thomas, writing for himself, answered that, and he said no.
                  </>,
                  <>
                    Anything about WCAG or the technical accessibility of websites. The claim was that
                    information was missing, not that the pages could not be used with assistive technology.
                  </>,
                  <>
                    That Laufer took a share of the money paid in her cases. The disciplinary panel expressly
                    left that unanswered, and the Supreme Court spoke only of a prospect.
                  </>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    The Coast Village Inn and Cottages is a small lodging business in Wells, on the southern
                    coast of Maine. Its owner was Acheson Hotels, LLC. On 24 September 2020 a Florida woman named
                    Deborah Laufer sued it in the federal court in Portland, one of seven suits she filed in the
                    District of Maine that day according to Acheson&apos;s later petition to the Supreme Court.
                  </p>
                  <p>
                    Laufer uses a wheelchair or a cane, has limited use of her hands and is vision impaired;
                    those are the First Circuit&apos;s words. She described herself as a tester. Her complaint
                    said that the inn&apos;s online reservation system, and a dozen or more third-party booking
                    sites that listed it, did not identify accessible rooms, gave no way to book one, and did not
                    say enough about whether the rooms or the hotel were accessible. A federal regulation
                    requires hotels to provide exactly that information. She did not allege that she had tried
                    to stay at the inn, or that she planned to. She did not allege that the booking pages were
                    unusable with assistive technology. Her injury, as the district court put it, was
                    informational.
                  </p>
                  <p>
                    She was not suing only this inn. By the time the case reached the Supreme Court, Justice
                    Thomas counted &ldquo;over 600 lawsuits against hotels&rdquo; in five years, and the
                    district court had recorded more than 650 similar cases. Most were brought by the same
                    small group of lawyers, and the hotels in them received a demand for corrective action and
                    payment of $10,000 in attorneys&apos; fees, according to a federal disciplinary panel in
                    Maryland. The courts of appeals split on whether she could sue at all, and the Supreme Court
                    agreed to settle it.
                  </p>
                  <p>
                    It never did. In July 2023, three months before argument, a federal court in Maryland
                    suspended one of Laufer&apos;s other lawyers, Tristan Gillespie, who had no role in this
                    case. Laufer responded by dismissing all of her pending suits with prejudice, including this
                    one, and told the Court she would bring no more. On 5 December 2023 the Court held the case
                    moot, vacated the First Circuit&apos;s decision in her favour, and wrote that the circuit
                    split was &ldquo;very much alive.&rdquo;
                  </p>
                </CaseProse>

                <CourtPathDiagram
                  stops={[
                    { court: "D. Maine", year: "2021", outcome: "Dismissed: no standing", tone: "defence" },
                    { court: "First Circuit", year: "2022", outcome: "Reversed: standing", tone: "plaintiff" },
                    { court: "Supreme Court", year: "2023", outcome: "Cert granted", tone: "neutral" },
                    { court: "Laufer", year: "2023", outcome: "Dismisses every suit", tone: "neutral" },
                    { court: "Supreme Court", year: "2023", outcome: "Moot; ruling vacated", tone: "neutral" },
                  ]}
                  duration="3 years, 2 months"
                />

                <CasePhoto
                  src="/images/cases/wells-beach-postcard.webp"
                  alt="A colour postcard titled Cottages along the waterfront, Wells Beach, Maine: a row of painted wooden cottages along a seafront road, a rowing boat on the sand and a 1940s car parked by the kerb."
                  caption="Wells Beach, Maine, on a postcard from the 1930s or 1940s. The Coast Village Inn and Cottages is a small cottage-style business in Wells; this is not a picture of it. The hotel's own photographs are not reproduced here."
                  credit="Tichnor Brothers, publisher. Boston Public Library, public domain."
                  creditHref="https://commons.wikimedia.org/wiki/File:Cottages_along_the_waterfront,_Wells_Beach,_Maine_(79420).jpg"
                  width={1400}
                  height={891}
                  priority
                />
              </CaseSection>

              <CaseSection id="rule" title="The rule she sued under">
                <CaseProse>
                  <p>
                    Most website accessibility cases in the United States are argued without any regulation
                    that mentions websites; that absence is what{" "}
                    <Link href="/cases/robles-v-dominos">Domino&apos;s</Link> spent six years fighting about.
                    This case was different. In September 2010 the Justice Department added a specific duty for
                    hotels to its ADA Title III regulations, and it reaches reservations &ldquo;made by any
                    means, including by telephone, in-person, or through a third party.&rdquo; It applies to
                    reservations made on or after 15 March 2012. A hotel&apos;s own booking page is in scope; so
                    is the information it supplies to online travel agencies.
                  </p>
                  <p>The rule has five parts. Paraphrased from the regulation, a hotel must:</p>
                </CaseProse>

                <CaseTable caption="What 28 C.F.R. 36.302(e)(1) requires of a hotel's reservation service (paraphrased)">
                  <thead>
                    <tr>
                      <CaseTh>Paragraph</CaseTh>
                      <CaseTh>Duty</CaseTh>
                      <CaseTh>What it means on a booking site</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>(i)</CaseTd>
                      <CaseTd>Let disabled guests book accessible rooms during the same hours and in the same manner as anyone else</CaseTd>
                      <CaseTd>Accessible rooms bookable online, not only by phone</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>(ii)</CaseTd>
                      <CaseTd>Identify and describe accessible features of the hotel and rooms in enough detail to let a guest assess independently whether they meet their needs</CaseTd>
                      <CaseTd>The paragraph Laufer sued under: a written description of features</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>(iii)</CaseTd>
                      <CaseTd>Hold accessible rooms back until other rooms of that type are gone</CaseTd>
                      <CaseTd>Inventory logic, not page content</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>(iv)</CaseTd>
                      <CaseTd>On request, reserve accessible rooms and block them in every reservation system</CaseTd>
                      <CaseTd>Sync with channel managers and travel agencies</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>(v)</CaseTd>
                      <CaseTd>Guarantee the specific accessible room booked</CaseTd>
                      <CaseTd>No silent substitution at check-in</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    How much detail is enough? The Department&apos;s 2010 guidance, published with the rule,
                    starts by lowering expectations: &ldquo;a reservations system is not intended to be an
                    accessibility survey.&rdquo; For a hotel built to the 1991 ADA Standards it says it may be
                    enough to say the hotel is accessible and, for each accessible room, give the type of room,
                    the size and number of beds, the type of accessible bathing facility, and the communications
                    features. For older buildings it asks for more: accessible entrances, the route to check-in
                    and to the room, and measurements of features that fall short, such as door widths.
                  </p>
                  <p>
                    The same guidance says the rule does not apply directly to third-party sites such as Expedia.
                    A hotel must make reasonable efforts to give them the information, and is not responsible if
                    they fail to publish it. That detail mattered here: the First Circuit kept the case alive
                    partly because the third-party listings had still not been corrected.
                  </p>
                </CaseProse>

                <CaseSourceLinks
                  ariaLabel="Sources for the reservation rule"
                  sources={[
                    { label: "28 C.F.R. 36.302 (eCFR)", href: sources.rule },
                    { label: "DOJ 2010 guidance, Appendix A to Part 36", href: sources.guidance },
                    { label: "U.S. amicus brief, 12 June 2023", href: sources.usBrief },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Three years, step by step">
                <CaseTimeline
                  entries={[
                    {
                      date: "15 Sep 2010",
                      title: "The reservation rule is published",
                      body: "The Justice Department's revised Title III regulations add 36.302(e), covering reservations made by any means. Compliance date: 15 March 2012.",
                    },
                    {
                      date: "22 Sep 2020",
                      title: "The inn's home page, as archived",
                      body: "A Wayback Machine capture two days before the suit shows no accessibility statement anywhere on the home page.",
                    },
                    {
                      date: "24 Sep 2020",
                      title: "Suit filed in Maine",
                      body: "Laufer v. Acheson Hotels, LLC, No. 2:20-cv-00344 (D. Me.), assigned to Judge George Z. Singal. Injunctive relief and fees only; Title III gives private plaintiffs no damages.",
                    },
                    {
                      date: "Nov 2020",
                      title: "A banner appears",
                      body: "By 30 November 2020 the archived home page carries a script-inserted notice that the inn does not have the capabilities to provide ADA compliant lodging.",
                    },
                    {
                      date: "18 May 2021",
                      title: "Dismissed for lack of standing",
                      body: "Judge Singal holds that a plaintiff must have a genuine plan to make a reservation, and that she cannot claim an injury from being unable to book an accessible room that apparently does not exist.",
                      emphasis: "pivot",
                    },
                    {
                      date: "5 Oct 2022",
                      title: "First Circuit reverses",
                      body: "Judge Thompson, for a panel with Judges Kayatta and Howard: an informational injury is enough, and Havens Realty binds the court unless the Supreme Court says otherwise. 50 F.4th 259.",
                      emphasis: "pivot",
                    },
                    {
                      date: "4 Nov 2022",
                      title: "Acheson petitions the Supreme Court",
                      body: "The petition counts the circuit split and says Laufer has filed over 600 federal suits since 2018. Laufer agrees review is warranted.",
                    },
                    {
                      date: "27 Mar 2023",
                      title: "Certiorari granted",
                      body: "Question: does a self-appointed tester have standing to challenge missing accessibility information on a hotel website without any intention of visiting?",
                    },
                    {
                      date: "12 Jun 2023",
                      title: "The United States files",
                      body: "Its brief supports neither party, but argues that Laufer lacked standing because she never intended to use the reservation service.",
                    },
                    {
                      date: "5 Jul 2023",
                      title: "A lawyer is suspended in Maryland",
                      body: "The District of Maryland suspends Tristan Gillespie for six months after a disciplinary panel's report of 30 June. He was not counsel in the Acheson case.",
                    },
                    {
                      date: "20 Jul 2023",
                      title: "Laufer dismisses her case",
                      body: "Notice of voluntary dismissal with prejudice, followed on 24 July by a suggestion of mootness asking the Court to dismiss and to vacate the First Circuit ruling she had won.",
                      emphasis: "pivot",
                    },
                    {
                      date: "10 Aug 2023",
                      title: "Mootness deferred",
                      body: "The Court refuses to dismiss at once and orders the question argued alongside standing.",
                    },
                    {
                      date: "4 Oct 2023",
                      title: "Argument",
                      body: "Adam Unikowsky for Acheson, Erica Ross for the United States, Kelsi Corkran for Laufer, who tells the Court she will not be bringing any more ADA suits.",
                    },
                    {
                      date: "14 Nov 2023",
                      title: "Suspension vacated",
                      body: "The Fourth Circuit vacates Gillespie's suspension on notice grounds and remands. Disciplinary proceedings continue.",
                    },
                    {
                      date: "5 Dec 2023",
                      title: "Decided: moot",
                      body: "Unanimous judgment. Justice Barrett for seven justices; Justices Thomas and Jackson concur in the judgment. The First Circuit judgment is vacated with instructions to dismiss. 601 U.S. 1.",
                      emphasis: "resolution",
                    },
                  ]}
                />

                <ArchivePair
                  title="What the inn's home page said, before and after the suit"
                  lede="Two Wayback Machine captures of thecoastvillageinn.com, both returned with status 200. We quote the text rather than reproduce the hotel's page and photographs."
                  captures={[
                    {
                      date: "22 September 2020",
                      label: "Two days before the suit",
                      address: "thecoastvillageinn.com",
                      href: sources.waybackBefore,
                      tone: "before",
                      body: (
                        <p>
                          No accessibility statement. The words &ldquo;ADA&rdquo; and
                          &ldquo;accessible&rdquo; do not appear in the page source. The guest rooms page of the
                          same date mentions an easy entry shower in some rooms, with nothing more.
                        </p>
                      ),
                    },
                    {
                      date: "30 November 2020",
                      label: "Two months after",
                      address: "thecoastvillageinn.com",
                      href: sources.waybackAfter,
                      tone: "after",
                      body: (
                        <p>
                          A notice reading: &ldquo;Please Note: Unfortunately, we do not have the capabilities
                          to provide ADA compliant lodging. We apologize for the inconvenience!&rdquo; It is
                          inserted by a script, so it is absent from the page for anything that reads the HTML
                          without running JavaScript.
                        </p>
                      ),
                    },
                  ]}
                  note="Method: we fetched the raw archived HTML for both timestamps and searched it for the strings ADA, accessible and Unfortunately. The banner first appears in captures between 24 October and 30 November 2020. When it was added, and why, is our inference from the archive, not a finding of any court."
                />
              </CaseSection>

              <CaseSection id="lower-courts" title="What the lower courts held">
                <CaseProse>
                  <h3 className="mt-2 text-xl font-semibold text-slate-900 dark:text-white">
                    The district court: no plan, no injury
                  </h3>
                  <p>
                    Judge Singal dismissed the case on 18 May 2021. Standing under Article III requires an
                    injury that is concrete and either actual or imminent. Laufer had disclaimed any intention
                    of staying at the inn, and the court did not believe the list of states she said she meant
                    to visit, finding it implausible that her wanderlust would turn into an imminent need for
                    hotels across the country. Without a plan to book, the missing information did her no
                    concrete harm:
                  </p>
                </CaseProse>
                <CaseQuote source="Order of dismissal, Laufer v. Acheson Hotels, LLC, D. Me., 18 May 2021 (Pet. App. 47a)">
                  &ldquo;In short, to plausibly allege concrete harm based on a violation of the Reservations
                  Rule, a plaintiff must have a genuine plan to make a reservation.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    By then the inn&apos;s site said it had no ADA compliant lodging, and the court read that
                    literally: she could not be injured by the lack of a way to book an accessible room that
                    apparently did not exist. The court also noted, in a footnote, the split between{" "}
                    <Link href="/cases/gil-v-winn-dixie">Gil v. Winn-Dixie</Link> and{" "}
                    <Link href="/cases/robles-v-dominos">Robles v. Domino&apos;s</Link> on whether websites are
                    covered at all, without needing to decide it: a hotel is a physical place of lodging, so the
                    usual website coverage fight never arose.
                  </p>

                  <h3 className="mt-10 text-xl font-semibold text-slate-900 dark:text-white">
                    The First Circuit: the statute defines the injury
                  </h3>
                  <p>
                    The First Circuit reversed on 5 October 2022. It relied on Havens Realty Corp. v. Coleman, a
                    1982 Supreme Court decision that gave standing to a fair-housing tester who was given false
                    information about available flats. The court held it was bound by Havens unless the Supreme
                    Court said that its 2021 decision in TransUnion v. Ramirez had overruled it. Laufer, it
                    added, was a person with disabilities, not just any one of the hundreds of millions of
                    Americans with a laptop.
                  </p>
                </CaseProse>
                <CaseQuote source="Laufer v. Acheson Hotels, LLC, 50 F.4th 259 (1st Cir. 2022), Thompson, J. (Pet. App. 19a)">
                  &ldquo;That Laufer had no intent to use the information for anything but a lawsuit
                  doesn&apos;t change things -- she was still injured in precisely the way the statute was
                  designed to protect.&rdquo;
                </CaseQuote>

                <SplitBoard
                  title="The split the Supreme Court agreed to resolve"
                  lede="Courts of appeals that had ruled on Laufer's own standing by the time of the decision, as the majority listed them. Every case is hers."
                  leftHeading="Found standing"
                  rightHeading="No standing"
                  left={[
                    {
                      who: "First Circuit",
                      name: "Laufer v. Acheson Hotels",
                      cite: "50 F.4th 259 (2022)",
                      later: "Vacated by the Supreme Court, 5 December 2023.",
                    },
                    {
                      who: "Fourth Circuit",
                      name: "Laufer v. Naranda Hotels",
                      cite: "No. 20-2348 (15 February 2023)",
                      later: "Appeal later dismissed; Laufer's counsel told the Court the opinion was not vacated.",
                    },
                    {
                      who: "Eleventh Circuit",
                      name: "Laufer v. Arpan LLC",
                      cite: "29 F.4th 1268 (2022)",
                      later: "Vacated in August 2023, per Laufer's counsel, because the defendant had dissolved.",
                    },
                  ]}
                  right={[
                    { who: "Second Circuit", name: "Harty v. West Point Realty", cite: "28 F.4th 435 (2022)" },
                    { who: "Fifth Circuit", name: "Laufer v. Mann Hospitality", cite: "996 F.3d 269 (2021)" },
                    { who: "Tenth Circuit", name: "Laufer v. Looper", cite: "22 F.4th 871 (2022)" },
                  ]}
                  note="Harty involved a different tester, Owen Harty, but the majority counted it in the split. The later history of Naranda and Arpan comes from a letter by Laufer's counsel to the Clerk dated 25 August 2023; we did not read the underlying orders."
                />

                <CaseSourceLinks
                  ariaLabel="Sources for the lower court rulings"
                  sources={[
                    { label: "District court order, 18 May 2021", href: sources.district },
                    { label: "First Circuit opinion, 5 October 2022", href: sources.firstCircuit },
                    { label: "Naranda, Fourth Circuit", href: sources.naranda },
                    { label: "Cert petition with appendix", href: sources.petition },
                  ]}
                />
              </CaseSection>

              <CaseSection id="supreme-court" title="What the Supreme Court did">
                <CaseProse>
                  <p>
                    The question the Court had agreed to answer was standing. The answer it gave was about
                    mootness. Justice Barrett, writing for seven justices, explained why: Laufer had dismissed
                    her case with prejudice, so there was no live dispute left. Acheson argued that she had
                    dropped the case to keep the Court from ruling against testers, and asked the justices to
                    decide standing anyway. The majority declined.
                  </p>
                </CaseProse>

                <CasePhoto
                  src="/images/cases/supreme-court-courtroom.webp"
                  alt="The courtroom of the United States Supreme Court: nine empty high-backed chairs behind a long mahogany bench, set between white marble columns and red velvet drapes, with a clock above and an American flag at the right."
                  caption="The courtroom of the Supreme Court. Acheson was argued here on 4 October 2023, the first day of the term; the question argued was standing, and the question decided was mootness."
                  credit="Carol M. Highsmith, Library of Congress. Public domain."
                  creditHref="https://commons.wikimedia.org/wiki/File:Supreme_Court_Interior,_Washington,_D.C_LCCN2011633631.tif"
                  width={1400}
                  height={1050}
                />

                <CaseQuote source="Acheson Hotels, LLC v. Laufer, 601 U.S. 1, 5 (2023), Barrett, J., for the Court">
                  &ldquo;We are not convinced, however, that Laufer abandoned her case in an effort to evade our
                  review.&rdquo;
                </CaseQuote>

                <CaseProse className="mt-6">
                  <p>
                    The majority also warned that it &ldquo;might exercise our discretion differently in a
                    future case.&rdquo; Having found the case moot, it applied its long-standing practice from
                    United States v. Munsingwear: when a case becomes moot on appeal through no fault of the
                    losing side, the lower court&apos;s judgment is vacated so that it cannot bind anyone. Laufer
                    herself had asked for that.
                  </p>

                  <h3 className="mt-10 text-xl font-semibold text-slate-900 dark:text-white">
                    Justice Thomas: decide it, and she loses
                  </h3>
                  <p>
                    Justice Thomas concurred in the judgment but would have reached standing and held that
                    Laufer had none. He thought the Court had the authority to decide, that the timing of the
                    dismissal was a tactic, and that the ADA prohibits discrimination without creating a
                    freestanding right to information:
                  </p>
                </CaseProse>
                <CaseQuote source="601 U.S., at 12 (Thomas, J., concurring in the judgment)">
                  &ldquo;Acheson Hotels&apos; failure to provide accessibility information on its website is
                  nothing to Laufer, because she disclaimed any intent to visit the hotel.&rdquo;
                </CaseQuote>

                <CaseProse className="mt-6">
                  <h3 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
                    Justice Jackson: moot, but vacatur should not be automatic
                  </h3>
                  <p>
                    Justice Jackson wrote about vacatur, not standing. Mootness and vacatur, she said, are
                    distinct questions, and there is nothing inherently unfair about a party losing the chance
                    to appeal. She would reconsider automatic vacatur, but concurred because the Court&apos;s
                    precedent treats a winning party&apos;s own dismissal as enough. She also agreed that
                    Laufer had dismissed for legitimate reasons.
                  </p>
                  <p>
                    The United States took a third position that has been less reported. Its brief said testers
                    can have standing where a statute gives a right to be free from discrimination, as in Havens,
                    but that the reservation rule protects the reservation service itself. Someone who looks at a
                    hotel&apos;s site without intending to book, it argued, lacks standing. Justice Thomas
                    reached the same result by a different route.
                  </p>
                </CaseProse>

                <CaseSourceLinks
                  ariaLabel="Sources for the Supreme Court decision"
                  sources={[
                    { label: "Slip opinion", href: sources.opinion },
                    { label: "Preliminary print, 601 U.S. 1", href: sources.preliminaryPrint },
                    { label: "Docket No. 22-429", href: sources.docket },
                    { label: "Argument transcript", href: sources.transcript },
                  ]}
                />
              </CaseSection>

              <CaseSection id="dismissal" title="Why the case disappeared">
                <CaseProse>
                  <p>
                    The dismissal traces to a disciplinary proceeding in the District of Maryland that began in
                    January 2021, when the court appointed an investigator to look at a run of ADA tester suits.
                    A three-judge panel of the court&apos;s disciplinary committee reported on 30 June 2023 that
                    the complaints across the cases were boilerplate with few changes apart from dates and
                    defendants, and that each defendant had received a demand for corrective action and $10,000
                    in fees. It found that Gillespie had breached his duties to keep clients informed, of candour
                    to the court, and of fairness to opposing counsel in settlement, and recommended a six-month
                    suspension. Chief Judge James Bredar ordered it on 5 July.
                  </p>
                  <p>
                    The panel also wrote about an investigator, Daniel Pezza, who it said had been paid several
                    hundred thousand dollars as the cases&apos; ADA expert while doing little or nothing, and who
                    was the father of Laufer&apos;s granddaughter. The Supreme Court repeated that the payments
                    raised &ldquo;the prospect that either Gillespie or Laufer (or both) got a cut of the
                    money.&rdquo; But the panel itself said it was leaving that question unanswered, and Laufer
                    declared under oath that she had never received payments for her federal ADA claims. The
                    record supports a prospect, not a finding.
                  </p>
                  <p>
                    Gillespie was not Laufer&apos;s lawyer in the Acheson case; the complaint there was filed by
                    a different attorney, and the appeal argued by Thomas Bacon, whom the panel described as
                    Gillespie&apos;s boss. Laufer said the allegations could distract from the merits of her
                    claims, and dismissed everything. On 14 November 2023, three weeks before the decision, the
                    Fourth Circuit vacated Gillespie&apos;s suspension because he had not been given proper
                    notice of one of the charges, and sent the matter back. The Supreme Court noted that the
                    proceedings remained pending. We found no later outcome.
                  </p>
                </CaseProse>

                <CaseNote title="Why vacatur matters more than it sounds">
                  The First Circuit decision was the strongest appellate support testers had for informational
                  standing in website cases. Vacating it did not reverse it; it erased it. District courts in
                  Maine, Massachusetts, New Hampshire, Rhode Island and Puerto Rico are back where they were
                  before October 2022, free to decide the question either way.
                </CaseNote>

                <CaseSourceLinks
                  ariaLabel="Sources for the disciplinary proceeding and dismissal"
                  sources={[
                    { label: "D. Md. panel report, 30 June 2023", href: sources.disciplineReport },
                    { label: "Suspension order, 5 July 2023", href: sources.disciplineOrder },
                    { label: "Fourth Circuit, 14 November 2023", href: sources.fourthCircuitGillespie },
                    { label: "Suggestion of mootness", href: sources.suggestion },
                  ]}
                />
                <p className="mt-3 max-w-[70ch] text-sm leading-6 text-slate-600 dark:text-slate-400">
                  The panel report and order are court filings bearing the court&apos;s headers, read from
                  copies hosted on a law firm&apos;s blog because the court&apos;s own copies sit behind PACER.
                </p>
              </CaseSection>

              <CaseSection id="lessons" title="What it means for site owners">
                <CaseProse>
                  <p>
                    For a hotel, none of the standing argument changes the duty. The reservation rule binds
                    whether or not a particular plaintiff can enforce it, the Justice Department can enforce it
                    itself, and a guest who actually wants to book has standing on any view. The record also
                    shows how cheaply this claim could have been closed.
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="Describe the rooms you have"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a short, truthful paragraph per room type.
                          </b>
                        </>
                      }
                    >
                      Bed sizes, bathing type, entrance and route, communication features, and measurements for
                      anything that falls short. The guidance does not ask for an accessibility survey.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="Send the same facts to every channel"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            one data field in the channel manager.
                          </b>
                        </>
                      }
                    >
                      The First Circuit kept the case alive because third-party listings still lacked the
                      information. The hotel is responsible for reasonable efforts to supply it.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="Put the statement in the HTML"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a notice that some readers never receive.
                          </b>
                        </>
                      }
                    >
                      The inn&apos;s eventual notice was injected by a script. Content that matters for access
                      belongs in the server-rendered page, where every browser, crawler and assistive technology
                      gets it.
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    The information also has to be usable. A complete room description inside a date picker that
                    a keyboard cannot reach helps nobody. The mapping below is ours, not the courts&apos;: the
                    case never reached the technical accessibility of the pages.
                  </p>
                </CaseProse>

                <CaseTable caption="A booking flow against WCAG 2.2 (our mapping, not a court finding)">
                  <thead>
                    <tr>
                      <CaseTh>Booking step</CaseTh>
                      <CaseTh>Typical failure</CaseTh>
                      <CaseTh>WCAG 2.2</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Room photos</CaseTd>
                      <CaseTd>A roll-in shower shown only in a photo with no text alternative</CaseTd>
                      <CaseTd>1.1.1 Non-text Content (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Feature lists and filters</CaseTd>
                      <CaseTd>Accessibility features styled as icons with no structure or names</CaseTd>
                      <CaseTd>1.3.1 Info and Relationships (A); 4.1.2 Name, Role, Value (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Date picker</CaseTd>
                      <CaseTd>Calendar that only responds to a mouse; focus lost behind a sticky bar</CaseTd>
                      <CaseTd>2.1.1 Keyboard (A); 2.4.11 Focus Not Obscured (Minimum) (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Accessible room request</CaseTd>
                      <CaseTd>Unlabelled checkbox or free-text field</CaseTd>
                      <CaseTd>3.3.2 Labels or Instructions (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Availability updates</CaseTd>
                      <CaseTd>Price or availability changes silently when an accessible room is chosen</CaseTd>
                      <CaseTd>4.1.3 Status Messages (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Checkout</CaseTd>
                      <CaseTd>Guest details asked for twice; a puzzle to sign in</CaseTd>
                      <CaseTd>3.3.7 Redundant Entry (A); 3.3.8 Accessible Authentication (Minimum) (AA)</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    To check a booking page quickly, run it through the{" "}
                    <Link href="/tools/url-accessibility-auditor">URL accessibility auditor</Link> and test the
                    date picker with a keyboard alone. If you need a statement that says what your property does
                    and does not offer, the{" "}
                    <Link href="/tools/accessibility-statement-generator">statement generator</Link> is a start;
                    the reservation rule still requires the room-level detail in the booking flow itself.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="record" title="Correcting the record">
                <CaseCorrections>
                  <CaseCorrection
                    claim="The Supreme Court ruled that testers cannot sue."
                    record="It decided only that the case was moot. Justice Thomas alone said Laufer lacked standing, and the syllabus says the split is very much alive."
                  />
                  <CaseCorrection
                    claim="The Supreme Court ruled that testers can sue."
                    record="The First Circuit decision that found standing was vacated. It binds no court now."
                  />
                  <CaseCorrection
                    claim="The Supreme Court decided a website accessibility case."
                    record="The claim was about missing information under the reservation rule. The district court noted she did not allege the booking system itself was inaccessible. WCAG is not mentioned in any of the opinions."
                  />
                  <CaseCorrection
                    claim="The Justice Department backed Laufer."
                    record="Its brief supported neither party and argued that she lacked standing. The official report lists the United States as urging reversal."
                  />
                  <CaseCorrection
                    claim="Justice Jackson dissented."
                    record="She concurred in the judgment. Her separate opinion questions automatic vacatur, not the outcome."
                  />
                  <CaseCorrection
                    claim="Laufer's lawyer in this case was disbarred."
                    record="Tristan Gillespie was not counsel in this case. He was suspended for six months in Maryland, and the Fourth Circuit vacated the suspension in November 2023."
                  />
                  <CaseCorrection
                    claim="Laufer was found to have taken kickbacks."
                    record="No court found that. The disciplinary panel said it left the question unanswered; the Supreme Court described a prospect."
                  />
                </CaseCorrections>
              </CaseSection>

              <CaseSection id="open" title="What is still open">
                <CaseProse>
                  <p>
                    The question the Court took the case to answer remains open: can someone who checks a
                    business&apos;s website for compliance, with no plan to use the business, sue over what the
                    site fails to provide? The parties fought it out between two Supreme Court decisions. Havens
                    Realty (1982) gave standing to a housing tester who was lied to. TransUnion v. Ramirez (2021)
                    held that a statutory violation alone is not a concrete injury.
                  </p>
                  <p>
                    One later signal points away from testers, though it came in a different setting. In FDA v.
                    Alliance for Hippocratic Medicine, decided on 13 June 2024, the Court called Havens
                    &ldquo;an unusual case&rdquo; that it has been careful not to extend. That case was about
                    organisational standing, not an individual tester, so it decides nothing here; it does show
                    how the Court regards the precedent Laufer relied on. We have not verified any court of
                    appeals decision on website tester standing since December 2023, and we do not report one.
                  </p>
                  <p>
                    Compare the other cases on this site. In{" "}
                    <Link href="/cases/gil-v-winn-dixie">Winn-Dixie</Link>, mootness erased an appellate ruling
                    against a disabled plaintiff; here it erased one in favour. In both, the most cited decision
                    of the litigation ended up binding nobody. For the circuits&apos; current positions on
                    whether websites are covered at all, see the{" "}
                    <Link href="/reference/ada-website-case-law">ADA website case law reference</Link>.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    Every fact on this page comes from the documents below, read in full in December 2026. Page
                    references for the Supreme Court are to the official preliminary print of 601 U.S.; references
                    to the lower courts are to the appendix of the cert petition, which reproduces both opinions.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Court record</h3>
                  <ul>
                    <li><Ext href={sources.preliminaryPrint}>Acheson Hotels, LLC v. Laufer, 601 U.S. 1 (2023), preliminary print</Ext></li>
                    <li><Ext href={sources.opinion}>Slip opinion, 5 December 2023</Ext></li>
                    <li><Ext href={sources.docket}>Supreme Court docket, No. 22-429</Ext></li>
                    <li><Ext href={sources.petition}>Petition for a writ of certiorari, with the district and First Circuit opinions in the appendix (4 November 2022)</Ext></li>
                    <li><Ext href={sources.usBrief}>Brief for the United States as amicus curiae supporting neither party (12 June 2023)</Ext></li>
                    <li><Ext href={sources.suggestion}>Respondent&apos;s suggestion of mootness (24 July 2023)</Ext></li>
                    <li><Ext href={sources.transcript}>Oral argument transcript (4 October 2023)</Ext></li>
                    <li><Ext href={sources.firstCircuit}>Laufer v. Acheson Hotels, LLC, No. 21-1410 (1st Cir. 5 October 2022)</Ext></li>
                    <li><Ext href={sources.district}>Order of dismissal, No. 2:20-cv-00344 (D. Me. 18 May 2021)</Ext></li>
                    <li><Ext href={sources.naranda}>Laufer v. Naranda Hotels, LLC, No. 20-2348 (4th Cir. 15 February 2023)</Ext></li>
                    <li><Ext href={sources.fourthCircuitGillespie}>In re Gillespie, No. 23-1819 (4th Cir. 14 November 2023)</Ext></li>
                    <li><Ext href={sources.disciplineReport}>In re Gillespie, No. 1:21-mc-00014 (D. Md.), panel report and recommendation (30 June 2023)</Ext></li>
                    <li><Ext href={sources.disciplineOrder}>In re Gillespie, suspension order (5 July 2023)</Ext></li>
                    <li><Ext href={sources.fda}>FDA v. Alliance for Hippocratic Medicine, 602 U.S. 367 (2024)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Regulation</h3>
                  <ul>
                    <li><Ext href={sources.rule}>28 C.F.R. 36.302(e), reservations made by places of lodging</Ext></li>
                    <li><Ext href={sources.guidance}>Appendix A to Part 36, Department of Justice guidance (2010)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Archive</h3>
                  <ul>
                    <li><Ext href={sources.waybackBefore}>thecoastvillageinn.com, Wayback Machine capture of 22 September 2020</Ext></li>
                    <li><Ext href={sources.waybackAfter}>thecoastvillageinn.com, Wayback Machine capture of 30 November 2020</Ext></li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments caseSlug={CASE_SLUG} caseTitle="Acheson Hotels v. Laufer" initialComments={comments} />

              <RelatedContent excludeUrl="/cases/acheson-hotels-v-laufer"
                content="ADA tester standing hotel reservation website accessibility Supreme Court mootness"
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
