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
import { CountSteps } from "@/components/cases/case-charts"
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

// Source rule for this study: government documents only. The regulator's
// report and notices (uutilsynet.no), its 2026 sector report, the act and
// regulation on lovdata.no, the state's register of accessibility statements
// (uustatus.no) and one parliamentary committee report. The originals are in
// Norwegian; translations are ours and are marked as such. Lovdata publishes an
// English translation of the act, marked unofficial; its term "coercive fine"
// is used. The operator's own notices are used for its side only, and labelled.
//
// The counts per criterion come from the numbered entries in report 2025:4.
// They add up to 120; the regulator's notices say 119. The page says so.

const CASE_SLUG = "helsami-daily-fine"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "HelsaMi: Norway's Daily Fine for a Patient Portal"
const pageDescription =
  "In December 2025 Norway's accessibility regulator fined the operator of a patient portal 50,000 kroner a day. What it tested, what it found, and why the fine ran for only two days."

const sources = {
  report: "https://www.uutilsynet.no/tilsynsrapportar/tilsynsrapport-helsami-helseplattformen/3004",
  notice9Dec: "https://www.uutilsynet.no/tilsyn/pressemelding-helseplattformen-risikerer-dagboter/3102",
  notice22Dec: "https://www.uutilsynet.no/tilsyn/helseplattformen-far-dagbot-etter-tilsyn/3122",
  notice23Dec: "https://www.uutilsynet.no/tilsyn/tilsyn-med-helseplattformen-vert-avslutta/3123",
  sectorReport: "https://www.uutilsynet.no/media/2621/download",
  howWeInspect: "https://www.uutilsynet.no/tilsyn/slik-forer-vi-tilsyn-med-nettsteder-og-apper/84",
  ruleExplained: "https://www.uutilsynet.no/regelverk/kva-seier-forskrifta/153",
  actEnglish: "https://lovdata.no/dokument/NLE/lov/2017-06-16-51",
  regulation: "https://lovdata.no/dokument/SF/forskrift/2013-06-21-732",
  statement: "https://uustatus.no/nb/erklaringer/publisert/42aab28b-4493-435c-8875-fe7d7d1b7262",
  operatorDecision: "https://www.helseplattformen.no/nyheter/tilsyn-av-universell-utforming-av-ikt/",
  operatorClosed: "https://www.helseplattformen.no/nyheter/uu-tilsynet-avsluttet/",
  newsArchive: "https://www.uutilsynet.no/om-oss/nyheitsarkiv/269",
  parliament:
    "https://www.stortinget.no/no/Saker-og-publikasjoner/Publikasjoner/Innstillinger/Stortinget/2025-2026/inns-202526-328s/?all=true",
}

const ogImage = `/api/og?title=${encodeURIComponent("HelsaMi: Norway's daily fine")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "HelsaMi",
    "Helseplattformen",
    "Uu-tilsynet",
    "Norway accessibility fine",
    "dagbot universell utforming",
    "health portal accessibility",
    "patient portal WCAG",
    "web accessibility enforcement Europe",
    "EN 301 549 enforcement",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "HelsaMi daily fine case study" }],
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
  { name: "HelsaMi, Norway", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "test", label: "How it was tested" },
  { id: "breaches", label: "What was broken" },
  { id: "statement", label: "The portal's own statement" },
  { id: "timeline", label: "Eight months, step by step" },
  { id: "fine", label: "How the fine works" },
  { id: "sector", label: "One of nineteen" },
  { id: "lessons", label: "What it means for operators" },
  { id: "record", label: "Easy to misread" },
  { id: "open", label: "Where it stands now" },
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

export default async function HelsamiCasePage() {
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
                  HelsaMi, Norway
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Outside the United States
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              The HelsaMi inspection
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              No lawsuit and no damages. A regulator tested 19 pages of a patient portal used
              by 425,000 people, listed what was broken, set a deadline, then set a second one with a price for
              every day after it. The price was charged for two days.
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
                title="What this inspection does and does not show"
                lede="This was an administrative inspection of a sample of pages by a national regulator, not a court case."
                establishedLabel="On the record"
                notEstablishedLabel="Not shown"
                established={[
                  <>
                    Norway&apos;s regulator found breaches of 12 of the 14 WCAG 2.1 criteria it tested on HelsaMi, a
                    patient portal run by Helseplattformen AS.
                  </>,
                  <>
                    When the deadline passed on 8 December 2025, 64 breaches remained. A daily fine of 50,000 kroner
                    ran from 20 December and ended after two days.
                  </>,
                  <>
                    A follow-up test on 23 December found the last of the reported breaches fixed, and the regulator
                    closed the inspection.
                  </>,
                ]}
                notEstablished={[
                  <>
                    That HelsaMi is now fully accessible. The regulator tested 14 of 48 required criteria on selected
                    pages, and its report says it is not a complete assessment.
                  </>,
                  <>
                    That any patient was denied treatment. The report describes barriers in web pages and documents;
                    it makes no finding about individual people.
                  </>,
                  <>
                    Anything about the HelsaMi mobile app, or about other products from the same supplier. The
                    inspection was of one website and one operator.
                  </>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    HelsaMi is where people in central Norway look up health information, prescriptions and test
                    results, manage appointments, and exchange messages with hospital and municipal health services.
                    They can also use it on behalf of a child or another relative. It is part of a regional patient record system run by Helseplattformen AS
                    on software from the American company Epic. The regulator puts its users at 425,000.
                  </p>
                  <p>
                    On 29 April 2025 the Norwegian Digitalisation Agency&apos;s accessibility regulator, known as
                    Uu-tilsynet, gave notice that it would inspect the website. It tested in June and sent a preliminary
                    report on 27 June. The published report is dated 19 August. Twelve of the fourteen
                    requirements it checked had been breached, with 119 individual errors by its count.
                  </p>
                  <p>
                    Helseplattformen was ordered to fix them and warned that a fine could follow. When time ran out on 8 December, a follow-up test found
                    64 still there. The regulator then decided on a fine of 50,000 kroner a day, to begin if the rest
                    were not fixed by noon on 19 December. On the 19th, six remained. The fine ran from the next day,
                    and on 23 December the regulator found everything fixed and closed the case.
                  </p>
                </CaseProse>

                <CountSteps
                  title="Errors still open at each test"
                  lede="The regulator's own counts, from its notices of 9, 22 and 23 December 2025."
                  unit="errors"
                  steps={[
                    { date: "June 2025", label: "Inspection", value: 119, note: "12 of 14 criteria breached" },
                    { date: "8 December 2025", label: "Deadline in the order", value: 64, note: "Daily fine decided" },
                    { date: "19 December 2025", label: "Second deadline, noon", value: 6, note: "3 criteria; fine starts next day" },
                    { date: "23 December 2025", label: "Final follow-up test", value: 0, note: "Inspection closed" },
                  ]}
                  note="By 8 December, 55 errors had been fixed. The next 58 were fixed in 11 days, after a daily amount had been decided. The comparison is ours."
                />

                <CasePhoto
                  src="/images/cases/st-olavs-hospital-trondheim.webp"
                  alt="St. Olavs hospital in Trondheim: modern pale brick and glass hospital buildings around a quiet street with young trees, hedges and a zebra crossing, under a deep blue sky."
                  caption="St. Olavs hospital in Trondheim, central Norway, where the patient record system behind HelsaMi has been introduced. The inspection was of the website, not of the hospital."
                  credit="Leonhard Lenz, Wikimedia Commons. CC0."
                  creditHref="https://commons.wikimedia.org/wiki/File:St._Olavs_hospital_Trondheim_2022-08-18_01.jpg"
                  width={1400}
                  height={937}
                  priority
                />

                <CaseSourceLinks
                  ariaLabel="Sources for what happened"
                  sources={[
                    { label: "Inspection report 2025:4", href: sources.report },
                    { label: "Notice of 9 December 2025", href: sources.notice9Dec },
                    { label: "Notice of 22 December 2025", href: sources.notice22Dec },
                    { label: "Notice of 23 December 2025", href: sources.notice23Dec },
                    { label: "Parliamentary committee report (Epic contract)", href: sources.parliament },
                  ]}
                />
              </CaseSection>

              <CaseSection id="test" title="How it was tested">
                <CaseProse>
                  <p>
                    Public bodies in Norway must meet 48 criteria from WCAG 2.1, through the European standard EN 301
                    549. The regulator does not test all of them every time. It picks criteria, pages and tasks that
                    matter for the service. For HelsaMi it used 22 test rules to check 14 criteria on 19 pages, both
                    open and behind the login: prescriptions, appointments, test results, the inbox, a questionnaire,
                    and the PDF letters that patients receive.
                  </p>
                  <p>
                    Its staff do the testing, with a mix of manual, semi-automatic and automatic checks. Most of the
                    requirements, the regulator says, still call for manual testing. The operator is told in advance,
                    is asked for documents, meets the inspectors at the start and end, and can comment on a
                    preliminary report.
                  </p>
                  <p>
                    Those comments can change the result. After talking to Helseplattformen, the regulator withdrew 10
                    of its 15 findings on status messages and updated the report.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the testing method"
                  sources={[
                    { label: "Inspection report, chapter 4", href: sources.report },
                    { label: "How the regulator inspects", href: sources.howWeInspect },
                    { label: "What the regulation requires", href: sources.ruleExplained },
                  ]}
                />
              </CaseSection>

              <CaseSection id="breaches" title="What was broken">
                <CaseProse>
                  <p>
                    The report lists every breach by page and element. Most are ordinary. Headings that only looked
                    like headings. Buttons whose names did not say what they did. Focus that vanished when
                    someone moved by keyboard to the button that removes a medicine from a list.
                  </p>
                </CaseProse>

                <CaseTable caption="The twelve breached criteria, with the number of entries we count in the published report">
                  <thead>
                    <tr>
                      <CaseTh>WCAG 2.1 criterion</CaseTh>
                      <CaseTh numeric>Entries</CaseTh>
                      <CaseTh>Example from the report (our summary in English)</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>1.3.1 Info and Relationships (A)</CaseTd>
                      <CaseTd numeric>31</CaseTd>
                      <CaseTd>Headings in a letter calling a patient in for admission, not coded as headings</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>4.1.2 Name, Role, Value (A)</CaseTd>
                      <CaseTd numeric>19</CaseTd>
                      <CaseTd>&ldquo;Edit&rdquo; buttons for medical and surgical history whose names did not say what they edit</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>1.4.3 Contrast (Minimum) (AA)</CaseTd>
                      <CaseTd numeric>16</CaseTd>
                      <CaseTd>Prescription details such as the quantity and who prescribed it, below 4.5:1</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>2.4.7 Focus Visible (AA)</CaseTd>
                      <CaseTd numeric>13</CaseTd>
                      <CaseTd>The button that confirms removing a medicine</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>1.1.1 Non-text Content (A)</CaseTd>
                      <CaseTd numeric>10</CaseTd>
                      <CaseTd>A warning triangle hidden from assistive technology</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>2.5.3 Label in Name (A)</CaseTd>
                      <CaseTd numeric>10</CaseTd>
                      <CaseTd>Visible labels in the inbox that did not match the names in the code</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>3.3.1 Error Identification (A)</CaseTd>
                      <CaseTd numeric>6</CaseTd>
                      <CaseTd>No text error when a message was sent with its required fields empty</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>3.3.2 Labels or Instructions (A)</CaseTd>
                      <CaseTd numeric>5</CaseTd>
                      <CaseTd>Required fields marked with a symbol that was never explained</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>4.1.3 Status Messages (AA)</CaseTd>
                      <CaseTd numeric>5</CaseTd>
                      <CaseTd>A loading spinner that screen readers were not told about</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>1.4.10 Reflow (AA)</CaseTd>
                      <CaseTd numeric>3</CaseTd>
                      <CaseTd>A health questionnaire that needed scrolling in two directions when enlarged</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>2.4.2 Page Titled (A)</CaseTd>
                      <CaseTd numeric>1</CaseTd>
                      <CaseTd>A PDF letter whose title did not describe it</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>3.1.1 Language of Page (A)</CaseTd>
                      <CaseTd numeric>1</CaseTd>
                      <CaseTd>A PDF with the wrong language set</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseNote title="119 or 120">
                  The regulator&apos;s notices say 119 errors. We count 120 numbered entries in the report as published
                  today, and the documents do not explain the difference. We use 119 in the text, because it is the
                  official figure, and our own count only in this table.
                </CaseNote>

                <CaseProse className="mt-8">
                  <p>
                    No breach was reported of the other two criteria tested, 2.1.1 Keyboard and 2.4.6 Headings and
                    Labels. The keyboard problem on record is a different one: people could reach the controls, but in
                    13 places they could not see that they had.
                  </p>
                  <p>
                    How bad was it? Of the 64 errors left in December, the regulator rated 17 as of moderate
                    importance and 3 as having serious consequences for the user. It gave no rating for the other 44,
                    and called the overall extent of the errors still large. Looking across all its health
                    inspections, it later wrote that few breaches shut a person out completely. Added together, they
                    can make some people give up or fail to finish what they came to do. In every case, it said, the
                    user misses important information or content, and the task takes longer and is harder than for
                    people without a disability.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the breaches"
                  sources={[
                    { label: "Inspection report, chapter 2", href: sources.report },
                    { label: "Notice of 9 December 2025", href: sources.notice9Dec },
                    { label: "Sector report 2026, page 54", href: sources.sectorReport },
                  ]}
                />
              </CaseSection>

              <CaseSection id="statement" title="The portal's own accessibility statement">
                <CaseProse>
                  <p>
                    Public bodies in Norway must publish an accessibility statement in a national register. The record
                    for HelsaMi says it was first created on 23 April 2025, six days before the inspection notice. The
                    requirement had applied since 1 February 2023.
                  </p>
                  <p>
                    The statement, updated on 8 May, after the notice, declared breaches of 13 of the 48 requirements.
                    It did not claim that fixing any of them would be a disproportionate burden. The inspectors
                    compared it with their own results. They confirmed breaches on eight of the requirements it had
                    declared, though not always the situation it described, and listed four more that it had not
                    declared: 1.3.1, 2.5.3, 4.1.2 and 4.1.3. Those four concern how a page
                    is understood by software, and they account for more than half of the entries in the report.
                  </p>
                </CaseProse>
                <CaseNote title="A gap in the report">
                  The eight confirmed requirements include 3.3.3 Error Suggestion, which is not among the 14 that the
                  report says were tested. And 3.1.1 Language of Page, which was tested and breached, appears on
                  neither list. The comparison therefore does not account for all twelve breached criteria, and the
                  report does not say why.
                </CaseNote>
                <CaseSourceLinks
                  ariaLabel="Sources for the accessibility statement"
                  sources={[
                    { label: "Inspection report, chapter 3", href: sources.report },
                    { label: "HelsaMi's statement in the national register", href: sources.statement },
                    { label: "When the duty began (regulator's guidance)", href: sources.ruleExplained },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Eight months, step by step">
                <CourtPathDiagram
                  stops={[
                    { court: "Regulator", year: "29 Apr 2025", outcome: "Gives notice", tone: "neutral" },
                    { court: "Regulator", year: "19 Aug 2025", outcome: "Report: 12 of 14 failed", tone: "plaintiff" },
                    { court: "Operator", year: "8 Dec 2025", outcome: "Deadline missed", tone: "defence" },
                    { court: "Regulator", year: "20 Dec 2025", outcome: "Daily fine runs", tone: "plaintiff" },
                    { court: "Regulator", year: "23 Dec 2025", outcome: "Closes case", tone: "neutral" },
                  ]}
                  duration="Just under 8 months"
                />
                <CaseTimeline
                  entries={[
                    {
                      date: "23 Apr 2025",
                      title: "Accessibility statement created",
                      body: "The national register shows this as the date HelsaMi's statement was first made.",
                    },
                    {
                      date: "29 Apr 2025",
                      title: "Notice of inspection",
                      body: "A first meeting follows on 8 May. The operator sends documents on 12 May.",
                    },
                    {
                      date: "June 2025",
                      title: "Testing",
                      body: "Nineteen pages are tested in weeks 23 and 24. The closing meeting is on 25 June and the preliminary report goes out on 27 June.",
                    },
                    {
                      date: "1 Aug 2025",
                      title: "The operator comments",
                      body: "The regulator confirms that it has received them. At some point after the dialogue, ten of fifteen findings on status messages are withdrawn.",
                    },
                    {
                      date: "19 Aug 2025",
                      title: "Final report, 2025:4",
                      body: "Breaches of 12 of 14 criteria. The operator is ordered to correct them by 8 December and warned of a coercive fine.",
                      emphasis: "pivot",
                    },
                    {
                      date: "8 Dec 2025",
                      title: "Deadline passes with 64 errors open",
                      body: "The regulator announces a coercive fine the next day: 50,000 kroner for each day from 20 December unless the rest are fixed by noon on the 19th.",
                      emphasis: "pivot",
                    },
                    {
                      date: "19 Dec 2025",
                      title: "Six errors left",
                      body: "They fall under three criteria. The fine starts the next day, with a 10 percent rise each month from 1 February 2026.",
                    },
                    {
                      date: "23 Dec 2025",
                      title: "Closed",
                      body: "A new test finds the last errors fixed. The regulator says the fine ended after two days.",
                      emphasis: "resolution",
                    },
                    {
                      date: "24 Sep 2026",
                      title: "The sector report",
                      body: "The regulator publishes its results for 19 digital health services, HelsaMi among them.",
                    },
                  ]}
                />
                <CaseSourceLinks
                  ariaLabel="Sources for the chronology"
                  sources={[
                    { label: "Inspection report, chapter 3 and section 4.6", href: sources.report },
                    { label: "Notice of 9 December 2025", href: sources.notice9Dec },
                    { label: "Notice of 22 December 2025", href: sources.notice22Dec },
                    { label: "Notice of 23 December 2025", href: sources.notice23Dec },
                    { label: "Sector report, September 2026", href: sources.sectorReport },
                    { label: "HelsaMi's statement", href: sources.statement },
                  ]}
                />
              </CaseSection>

              <CaseSection id="fine" title="How the fine works">
                <CaseProse>
                  <p>
                    Norwegian law calls it <i lang="no">tvangsmulkt</i>. The English translation of the act on
                    Lovdata, which is marked as unofficial, uses &ldquo;coercive fine.&rdquo; It is not a punishment for having had an inaccessible site. It
                    exists to get an order obeyed, and the regulation ties it to that purpose at every step.
                  </p>
                  <ol>
                    <li>
                      The regulator orders the operator to fix the breaches, and can set a deadline (section 6). The
                      order also warns that a fine may follow.
                    </li>
                    <li>Only when that deadline has passed can it decide on a fine (section 7).</li>
                    <li>
                      The fine starts to run only if a new deadline is missed as well, and it normally runs until the
                      order has been followed.
                    </li>
                    <li>
                      It may be used only where it is needed, and must be large enough to encourage the operator to
                      act.
                    </li>
                    <li>The decision can be appealed to the responsible ministry (section 8).</li>
                  </ol>
                  <p>
                    In its September 2026 report the regulator says that operators usually get eight weeks to correct
                    the errors, and then ten working days between the decision and the first day of the fine.
                    HelsaMi&apos;s deadline of 8 December was almost 16 weeks after the date on the report. The
                    documents do not say why. The regulator announced its decision in direct terms:
                  </p>
                </CaseProse>
                <CaseQuote source="Uu-tilsynet, notice of 9 December 2025. Our translation from Norwegian.">
                  &ldquo;Helseplattformen AS has shown a lack of ability and will to correct the errors uncovered in the
                  inspection. That applies both to errors it can correct itself and to errors that the supplier must
                  correct.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    The operator published its own notice the next day. It did not mention that criticism. It said
                    that it had worked to fix every breach but had not managed it in time, and that it was responsible
                    for making sure its suppliers delivered too. Its chief executive, Siri Berg, added (our translation): &ldquo;We
                    have underestimated the complexity of the work.&rdquo; It later said the corrections had been under
                    way since August.
                  </p>
                  <p>
                    The regulator&apos;s second sentence is the important one for anyone who buys software. The regulator named Epic,
                    which it described as an international supplier with 3,300 hospitals as customers, but it fined
                    Helseplattformen. Its published guidance is plain that the body using a system in its contact with
                    the public is responsible for meeting the rules, even when a third party supplies it. What the
                    supplier owes is a matter for the contract between them.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the coercive fine"
                  sources={[
                    { label: "Regulation on universal design of ICT, sections 4b, 4e and 6 to 8", href: sources.regulation },
                    { label: "Equality and Anti-Discrimination Act, sections 18 and 36 (English)", href: sources.actEnglish },
                    { label: "How the regulator inspects", href: sources.howWeInspect },
                    { label: "Notice of 9 December 2025", href: sources.notice9Dec },
                    { label: "The operator's notice, 10 December 2025", href: sources.operatorDecision },
                    { label: "The operator's notice, 23 December 2025", href: sources.operatorClosed },
                    { label: "Guidance on third-party systems", href: sources.ruleExplained },
                    { label: "Sector report 2026, pages 54 and 55", href: sources.sectorReport },
                  ]}
                />
              </CaseSection>

              <CaseSection id="sector" title="One of nineteen">
                <CaseProse>
                  <p>
                    HelsaMi was part of a wider inspection of digital health services in 2025 and 2026. The regulator
                    published the results on 24 September 2026. It had tested 19 services, from the national portal to
                    private clinics and pharmacies, and not one met the requirements.
                  </p>
                </CaseProse>

                <CaseTable caption="Uu-tilsynet's health sector inspection, 2025 to 2026">
                  <thead>
                    <tr>
                      <CaseTh>Measure</CaseTh>
                      <CaseTh numeric>Result</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Services tested</CaseTd>
                      <CaseTd numeric>19</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Services that met the requirements</CaseTd>
                      <CaseTd numeric>0</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Elements tested</CaseTd>
                      <CaseTd numeric>3,565</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Breaches found</CaseTd>
                      <CaseTd numeric>1,080</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Average score out of 100</CaseTd>
                      <CaseTd numeric>67</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Cases where the errors were fixed by the first deadline</CaseTd>
                      <CaseTd numeric>58%</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Cases where a coercive fine was decided</CaseTd>
                      <CaseTd numeric>42%</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Cases where a fine actually started to run</CaseTd>
                      <CaseTd numeric>1</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    The report does not name that one case. HelsaMi is one of the nineteen and its fine is on record as
                    having run, so it must be this one, but the conclusion is ours. The pattern is worth noticing:
                    every operator was ordered to fix its errors and warned of a fine, fewer than half of the cases
                    went as far as a decision, and only one operator let the second deadline go by.
                  </p>
                  <p>
                    The regulator also compared results with what operators had said about themselves. HelsaMi scored
                    21 percentage points lower in the inspection than in its own statement for the same requirements.
                    Five other services had a gap of more than 20 points too. The regulator cautions that the two
                    tests rarely look at exactly the same things.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the sector results"
                  sources={[
                    { label: "Sector report 2026, pages 5 and 46 to 55 (PDF, Norwegian)", href: sources.sectorReport },
                    { label: "How the regulator inspects", href: sources.howWeInspect },
                    { label: "Regulator's news archive", href: sources.newsArchive },
                  ]}
                />
              </CaseSection>

              <CaseSection id="lessons" title="What it means for operators">
                <CaseProse>
                  <p>
                    Helseplattformen had warning. We see three stages where the outcome might have been different.
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="Before anyone inspects"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a fuller test of its own, and fixing what it found.
                          </b>
                        </>
                      }
                    >
                      The operator&apos;s statement declared breaches of 13 requirements, but the four that the
                      inspectors added made up more than half of the entries in the report. Declaring a breach does not
                      excuse it either; the regulator follows it up like any other.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="When the software is bought"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            named criteria, test rights and repair times in the contract.
                          </b>
                        </>
                      }
                    >
                      The regulator held the operator responsible for errors that only the supplier could fix. A buyer
                      with no contractual deadline for repairs carries that risk alone. The contract with Epic was
                      made by the regional health authority in 2019. We have not seen its terms, so this is a general
                      lesson and not a finding about that contract. Our{" "}
                      <Link href="/guides/accessibility-rfp-clauses">RFP clauses guide</Link> has wording for this.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="Between August and December"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            58 errors fixed in 11 days, and six after the second deadline.
                          </b>
                        </>
                      }
                    >
                      The report named every page and element. The speed at the end suggests that more of the list could
                      have been cleared sooner. The operator says that work had been going on since August, so some of
                      it may simply have been finished then.
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    The same standard reaches much further than Norway. EU countries apply EN 301 549 to their public
                    bodies through the Web Accessibility Directive, and our study of{" "}
                    <Link href="/research/wad-monitoring-2022-2024">how those countries monitor it</Link> shows how
                    much the results vary. For what private companies face under the newer European Accessibility Act,
                    see the <Link href="/research/eaa-penalties">penalties by country</Link>.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the lessons"
                  sources={[
                    { label: "How the regulator inspects", href: sources.howWeInspect },
                    { label: "Inspection report, chapters 2 and 3", href: sources.report },
                    { label: "Parliamentary committee report (Epic contract)", href: sources.parliament },
                    { label: "The operator's notice, 23 December 2025", href: sources.operatorClosed },
                    { label: "Notice of 9 December 2025", href: sources.notice9Dec },
                    { label: "Notice of 22 December 2025", href: sources.notice22Dec },
                    { label: "Guidance on third-party systems", href: sources.ruleExplained },
                  ]}
                />
              </CaseSection>

              <CaseSection id="record" title="Easy to misread">
                <CaseCorrections>
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="HelsaMi was fined for having 119 accessibility errors."
                    record="The fine was for not correcting them in time. At the test on the day before it began, six were left."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The fine came to 100,000 kroner."
                    record="That is what two days at 50,000 kroner would make. The regulator says the fine ended after two days but gives no total, and the regulation allows a fine to be reduced or waived for special reasons."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="HelsaMi now meets WCAG."
                    record="The breaches listed in the report were fixed. The operator's own statement, updated on 26 January 2026, still declares breaches of 2 of 48 requirements."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="Epic was fined."
                    record="The order and the fine were addressed to Helseplattformen AS, which runs the service. The regulator mentioned Epic as its supplier."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="A court decided this."
                    record="It was an administrative decision under the Equality and Anti-Discrimination Act. It could have been appealed to the responsible ministry. The regulator's notices mention no appeal."
                  />
                </CaseCorrections>
                <CaseSourceLinks
                  ariaLabel="Sources for the corrections"
                  sources={[
                    { label: "Notice of 22 December 2025", href: sources.notice22Dec },
                    { label: "Notice of 23 December 2025", href: sources.notice23Dec },
                    { label: "Regulation, sections 7 and 8", href: sources.regulation },
                    { label: "HelsaMi's statement", href: sources.statement },
                  ]}
                />
              </CaseSection>

              <CaseSection id="open" title="Where it stands now">
                <CaseProse>
                  <p>
                    The inspection is closed. We checked the regulator&apos;s news archive up to 17 December 2026 and
                    found nothing further on HelsaMi apart from its place in the September sector report.
                  </p>
                  <p>
                    The operator&apos;s own statement is more revealing. As of its last update, on 26 January 2026, it
                    declares two breaches: some visual headings not coded as headings (1.3.1), and a form for municipal
                    care services that does not show which fields are required, does not explain errors well enough
                    and gives the user no chance to correct them (3.3.1).
                    It planned fixes in March and June 2026, and gave no end date for part of the work. We have not
                    tested whether they were made.
                  </p>
                  <p>
                    The headings it describes are on the appointments page, the cancellation page and the front page
                    for health information. The inspection had reported uncoded headings on those same pages. The
                    regulator&apos;s follow-up tests are limited to the breaches documented in the report. The
                    documents do not say whether these are the same headings or others.
                  </p>
                  <p>
                    For an older case outside the United States that turned on whether a fix could be done in time, see{" "}
                    <Link href="/cases/maguire-v-socog">Maguire v. SOCOG</Link>. For a public body that agreed to a
                    court-enforced plan with outside audits, see{" "}
                    <Link href="/cases/us-v-regents-uc-berkeley">the UC Berkeley decree</Link>.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  label="Checked"
                  ariaLabel="Pages checked for later events"
                  sources={[
                    { label: "Regulator's news archive, 17 December 2026", href: sources.newsArchive },
                    { label: "HelsaMi's statement, updated 26 January 2026", href: sources.statement },
                    { label: "Sector report, September 2026", href: sources.sectorReport },
                  ]}
                />
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    The text of this study uses the regulator&apos;s documents, the law, the state&apos;s register of
                    accessibility statements and one parliamentary report, read in Norwegian in December 2026.
                    Translations are ours unless the source is marked as English. The regulator
                    applied to Helseplattformen AS the 48 criteria and the statement duty that the regulation sets for
                    public bodies (sections 4b and 4e), although its report cites section 4. The operator&apos;s
                    statement and its two notices are its own account, and we use
                    them only for its side of the matter. The parliamentary report is cited only for background on the
                    record system; it concerns a separate proposal for a plan to end the Epic contract and phase the
                    system out.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">
                    Uu-tilsynet, the regulator
                  </h3>
                  <ul>
                    <li><Ext href={sources.report}><span lang="no">Tilsynsrapport HelsaMi, Helseplattformen AS</span>, report 2025:4, 19 August 2025</Ext></li>
                    <li><Ext href={sources.notice9Dec}>Press release: Helseplattformen AS risks daily fines, 9 December 2025</Ext></li>
                    <li><Ext href={sources.notice22Dec}>Helseplattformen AS fined after inspection, 22 December 2025</Ext></li>
                    <li><Ext href={sources.notice23Dec}>Inspection of Helseplattformen AS closed, 23 December 2025</Ext></li>
                    <li><Ext href={sources.sectorReport}>Sector report: Are digital health services accessible to everyone? September 2026 (PDF)</Ext></li>
                    <li><Ext href={sources.howWeInspect}>How we inspect websites and apps, last changed 10 March 2026</Ext></li>
                    <li><Ext href={sources.ruleExplained}>What the regulation says, last changed 10 June 2026</Ext></li>
                    <li><Ext href={sources.newsArchive}>News archive</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Law and public registers</h3>
                  <ul>
                    <li><Ext href={sources.actEnglish}>Equality and Anti-Discrimination Act, unofficial English translation (Lovdata)</Ext></li>
                    <li><Ext href={sources.regulation}>Regulation on universal design of ICT solutions, FOR-2013-06-21-732 (Lovdata, Norwegian)</Ext></li>
                    <li><Ext href={sources.statement}>Accessibility statement for HelsaMi, national register</Ext></li>
                    <li><Ext href={sources.parliament}>Storting health committee, Innst. 328 S (2025 to 2026), on Helseplattformen</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">The operator&apos;s account</h3>
                  <ul>
                    <li><Ext href={sources.operatorDecision}>Helseplattformen AS, decision after the HelsaMi inspection, 10 December 2025</Ext></li>
                    <li><Ext href={sources.operatorClosed}>Helseplattformen AS, inspection closed, 23 December 2025</Ext></li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments caseSlug={CASE_SLUG} caseTitle="HelsaMi, Norway" initialComments={comments} />

              <RelatedContent
                excludeUrl={`/cases/${CASE_SLUG}`}
                content="health portal accessibility Europe EN 301 549 regulator monitoring penalties procurement accessibility statement"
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
