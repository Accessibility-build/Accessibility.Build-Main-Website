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
import { TwoClocks } from "@/components/cases/case-charts"
import { ArchivePair } from "@/components/cases/case-evidence"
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

const CASE_SLUG = "maguire-v-socog"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "Maguire v. SOCOG: The Sydney Olympics Website Case"
const pageDescription =
  "A sourced account of Maguire v SOCOG, the 2000 Australian decision that the Sydney Olympics website discriminated against a blind man: the three barriers, the 368-day estimate, and the A$20,000 that followed."

const sources = {
  decision2:
    "https://web.archive.org/web/20250528095959id_/http://www6.austlii.edu.au/au/cases/cth/HREOCA/2000/31.rtf",
  decision2Hreoc:
    "https://web.archive.org/web/20030110153204/http://www.hreoc.gov.au:80/disability_rights/decisions/comdec/2000/DD000120.htm",
  decision3:
    "https://web.archive.org/web/20250527003552id_/https://www.austlii.edu.au/au/cases/cth/HREOCA/2000/49.rtf",
  decision1999:
    "https://web.archive.org/web/20240605062947id_/http://www.austlii.edu.au/au/cases/cth/HREOCA/1999/26.rtf",
  federalCourt:
    "https://web.archive.org/web/20250528202409id_/https://www.austlii.edu.au/au/cases/cth/FCA/2000/1112.rtf",
  austlii2000: "https://www.austlii.edu.au/au/cases/cth/HREOCA/2000/31.html",
  advisory31:
    "https://web.archive.org/web/19991105063055/http://www.hreoc.gov.au:80/disability_rights/standards/www_3/www_3.html",
  advisory40:
    "https://web.archive.org/web/20101202221048/http://www.humanrights.gov.au/disability_rights/standards/www_3/www_3.html",
  // Read on 28 December 2026. Chapter 1 carries a summary of Maguire (No 2) [2000] HREOCA 31.
  guidelines2025:
    "https://humanrights.gov.au/resource-hub/by-resource-type/guidelines-and-standards/guides-and-standards-disability-rights/guidelines-equal-access-digital-goods-and-services",
  guidelines2025Ch1:
    "https://humanrights.gov.au/resource-hub/by-resource-type/pages-missing-assets/chapter-1-legal-and-human-rights-obligations",
  wcag10: "https://www.w3.org/TR/WAI-WEBCONTENT/",
  sportsJune: "https://web.archive.org/web/20000618123340/http://www.olympics.com:80/eng/sports/home.html",
  sportsOctober: "https://web.archive.org/web/20001008023322/http://www.olympics.com:80/eng/sports/home.html",
  homeMarch: "https://web.archive.org/web/20000303210131/http://www.olympics.com:80/eng/home.html",
  homeJune: "https://web.archive.org/web/20000622085537/http://www.olympics.com:80/eng/home.html",
  homeOctober: "https://web.archive.org/web/20001003184417/http://www.olympics.com:80/eng/home.html",
  scheduleJune: "https://web.archive.org/web/20000621035319/http://www.olympics.com:80/eng/schedule/home.html",
  scheduleOctober: "https://web.archive.org/web/20001012235318/http://www.olympics.com:80/eng/schedule/home.html",
  results:
    "https://web.archive.org/web/20001017143527/http://www.olympics.com:80/eng/sports/SW/SWM010/result_SWM0101uu.html",
  worthington: "https://tomw.net.au/2001/bat2001f.html",
  joeClark: "https://contenu.joeclark.org/socog.html",
  jec: "https://jec.org.au/impact/our-record/beating-discrimination-at-the-sydney-olympics/",
  w3cCaseStudy: "https://www.w3.org/WAI/business-case/archive/socog-case-study",
}

const ogImage = `/api/og?title=${encodeURIComponent("Maguire v. SOCOG")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "Maguire v SOCOG",
    "Sydney Olympics website accessibility",
    "Bruce Maguire",
    "Disability Discrimination Act website",
    "first web accessibility case",
    "HREOC website decision 2000",
    "Australia web accessibility law",
    "unjustifiable hardship website",
    "olympics.com accessibility",
    "W3C guidelines 2000",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "Maguire v. SOCOG case study" }],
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
  { name: "Maguire v. SOCOG", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "barriers", label: "The three barriers" },
  { id: "timeline", label: "Seventeen months, step by step" },
  { id: "defence", label: "How SOCOG defended it" },
  { id: "decision", label: "What the Commission decided" },
  { id: "deadline", label: "The deadline and the Games" },
  { id: "archive", label: "What the archive shows" },
  { id: "lessons", label: "What it means for site owners" },
  { id: "record", label: "Correcting the record" },
  { id: "after", label: "What came after" },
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

export default async function MaguireSocogCasePage() {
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
                  Maguire v. SOCOG
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Outside the United States
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              Maguire v. Sydney Organising Committee for the Olympic Games
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              Three weeks before the Sydney Olympics, a blind man won a ruling that the Games website broke
              Australian discrimination law. The organisers said fixing it would take one person 368 working
              days. The experts he called said four weeks for a small team, and under two hours for the page
              that blocked him most. The Games came and went with the results still unreadable to him.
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
                    Providing information to the public through a website is a service under section 24 of
                    Australia&apos;s Disability Discrimination Act 1992, and SOCOG&apos;s site discriminated against
                    a blind user by being to a significant extent inaccessible to him.
                  </>,
                  <>
                    SOCOG could not shift responsibility to IBM, the contractor that built the site.
                  </>,
                  <>
                    The unjustifiable hardship defence failed: the cost and time evidence was unconvincing, and a
                    respondent cannot rely on difficulties created by its own delay.
                  </>,
                  <>
                    SOCOG complied only in part, and in November 2000 the Commission declared it should pay
                    Maguire A$20,000 in compensation.
                  </>,
                ]}
                notEstablished={[
                  <>
                    That websites must conform to WCAG. The W3C guidelines were discussed and Level A was the
                    benchmark in evidence, but the declarations named three specific fixes.
                  </>,
                  <>
                    A binding court precedent. This was a decision of the Human Rights and Equal Opportunity
                    Commission, a tribunal, in the form of declarations.
                  </>,
                  <>
                    That it was the first case of its kind anywhere. It is the earliest decided case we know of; a
                    US complaint against AOL filed later in 1999 was withdrawn without a ruling.
                  </>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    Bruce Lindsay Maguire had been blind since birth. He used the web with a refreshable braille
                    display and a browser, and the Commission described him as a competent computer user. On 31
                    May 1999 he asked the Sydney Organising Committee for the Olympic Games for its ticket book in
                    braille. On 7 June SOCOG told him it would not provide one. When staff told him that blind
                    people could find the information on the internet, he answered that SOCOG&apos;s website did
                    not comply with the guidelines for accessibility, so much of it was closed to him.
                  </p>
                  <p>
                    He complained to the Human Rights and Equal Opportunity Commission the same day, on three
                    counts: no braille ticket book, no braille souvenir programme, and an inaccessible website.
                    The ticket book came first and he won it in September 1999. The programme was resolved in
                    March 2000 when SOCOG said it would produce a braille edition. The website went to a hearing
                    in August 2000, after SOCOG had tried to stop the inquiry on jurisdiction grounds and then
                    dropped the attempt.
                  </p>
                  <p>
                    The site was olympics.com, built and hosted by IBM. SOCOG said it held about 6,000 pages and
                    would generate about 55,000 more during the Games. On 24 August 2000 Commissioner William Carter
                    QC found that it discriminated against Maguire, rejected SOCOG&apos;s claim of unjustifiable
                    hardship, and declared that by 15 September, the day the Games were due to open, SOCOG must add
                    alternative text to all images and image map links, let him reach the Index of Sports from the
                    Schedule page, and make the Results Tables accessible.
                  </p>
                  <p>
                    SOCOG did part of the first and none of the third. On 6 November 2000, after the Games, the
                    Commission found the compliance partial and declared that SOCOG should pay Maguire A$20,000 for
                    the hurt, humiliation and rejection he had suffered.
                  </p>
                </CaseProse>

                <CourtPathDiagram
                  stops={[
                    { court: "HREOC", year: "1999", outcome: "Ticket book: discrimination", tone: "plaintiff" },
                    { court: "Federal Court", year: "2000", outcome: "Side dispute; SOCOG pays costs", tone: "plaintiff" },
                    { court: "HREOC", year: "2000", outcome: "Website: discrimination", tone: "plaintiff" },
                    { court: "HREOC", year: "2000", outcome: "A$20,000 compensation", tone: "plaintiff" },
                  ]}
                  duration="1 year, 5 months"
                />

                <CasePhoto
                  src="/images/cases/stadium-australia-2000.webp"
                  alt="A long night exposure outside Stadium Australia during the Sydney 2000 Games: the floodlit blue steel frame of the stadium on the right, the lit cauldron on its tower, and swirling streaks of coloured light from moving people across a wet paved plaza."
                  caption="Outside Stadium Australia on 25 September 2000, ten days into the Games. By then the Commission's deadline for the website had passed, and the results tables the declaration covered were being published every day in a form Maguire could not read."
                  credit="TSgt Robert Whitehead, U.S. Air Force. Public domain."
                  creditHref="https://commons.wikimedia.org/wiki/File:Stadium_Australia_after_rainstorm_during_2000_Summer_Olympics_2000-09-25.JPEG"
                  width={1400}
                  height={908}
                  priority
                />
              </CaseSection>

              <CaseSection id="barriers" title="The three barriers">
                <CaseProse>
                  <p>
                    In April 2000 Maguire set out exactly what he wanted, and the case was decided on those three
                    requests. Each is still among the most common failures on the web.
                  </p>
                </CaseProse>

                <CaseTable caption="The barriers in the declarations, the Commission's finding, and the WCAG 2.2 criteria they map to today (our mapping)">
                  <thead>
                    <tr>
                      <CaseTh>Barrier</CaseTh>
                      <CaseTh>What the Commission found</CaseTh>
                      <CaseTh>WCAG 2.2 today</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Images and image map links without alternative text</CaseTd>
                      <CaseTd>Some alt text had been added, but it remained incomplete; one expert said new graphics had made it worse</CaseTd>
                      <CaseTd>1.1.1 Non-text Content (A); 2.4.4 Link Purpose (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>No route from the Schedule page to the Index of Sports</CaseTd>
                      <CaseTd>SOCOG&apos;s workaround, typing each sport&apos;s address, was unorthodox and cumbersome and need not be used by a sighted person</CaseTd>
                      <CaseTd>2.1.1 Keyboard (A); 3.2.2 On Input (A); 4.1.2 Name, Role, Value (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Results tables that a screen reader or braille display could not follow</CaseTd>
                      <CaseTd>SOCOG conceded they would be inaccessible and argued hardship; its offer of radio and print instead was significantly less favourable</CaseTd>
                      <CaseTd>1.3.1 Info and Relationships (A); 1.3.2 Meaningful Sequence (A)</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    SOCOG&apos;s answer to the second barrier is the one people remember. Its solicitor wrote in
                    July 2000 that the sport pages could be reached by typing their web addresses, and supplied the
                    addresses. The Commissioner observed that this assumed knowing the address for each sport, and
                    recorded Maguire&apos;s reply:
                  </p>
                </CaseProse>
                <CaseQuote source="Bruce Maguire, as quoted in Maguire v SOCOG (No 2) [2000] HREOCA 31, section 3.1">
                  &ldquo;that is not the way that people use web pages&rdquo;
                </CaseQuote>
                <CaseSourceLinks
                  ariaLabel="Sources for the barriers"
                  sources={[
                    { label: "Decision of 24 August 2000 (AustLII, archived)", href: sources.decision2 },
                    { label: "HREOC's own copy (archived)", href: sources.decision2Hreoc },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Seventeen months, step by step">
                <CaseTimeline
                  entries={[
                    {
                      date: "5 May 1999",
                      title: "WCAG 1.0 published",
                      body: "The W3C makes the Web Content Accessibility Guidelines 1.0 a Recommendation, a month before the complaint.",
                    },
                    {
                      date: "7 Jun 1999",
                      title: "Complaint lodged",
                      body: "Three grounds: the ticket book, the souvenir programme and the website. That afternoon SOCOG had refused braille ticketing information, citing, in Maguire's account, costs and percentages.",
                    },
                    {
                      date: "18 Jun 1999",
                      title: "SOCOG replies",
                      body: "It tells the Commission the W3C guidelines were of recent origin and appeared after the planning and substantial implementation of its site.",
                    },
                    {
                      date: "30 Sep 1999",
                      title: "Ticket book decision",
                      body: "Unlawful discrimination. A braille edition would have cost about A$17,250 for 200 copies, against A$7.18 million for the print book. No compensation is assessed.",
                      emphasis: "pivot",
                    },
                    {
                      date: "29 Nov 1999",
                      title: "Conciliation fails",
                      body: "The programme and website complaints go back to the Commission for inquiry.",
                    },
                    {
                      date: "27 Mar 2000",
                      title: "Programme resolved; website set down",
                      body: "SOCOG indicates the souvenir programme will be available in braille. The website hearing is fixed for 3 and 4 July.",
                    },
                    {
                      date: "1 May 2000",
                      title: "Three requests",
                      body: "Maguire's statement asks for alt text on all images and image map links, access to the Index of Sports from the Schedule page, and accessible results tables during the Games.",
                    },
                    {
                      date: "3 Jul 2000",
                      title: "Hearing opens and stops",
                      body: "SOCOG argues the Commission lost jurisdiction under a law change of 13 April. The Commission disagrees; SOCOG says it will seek review and the hearing is adjourned.",
                    },
                    {
                      date: "17 Jul 2000",
                      title: "SOCOG drops the challenge",
                      body: "On 3 August the Federal Court dismisses the side proceeding as academic and orders SOCOG to pay the costs.",
                    },
                    {
                      date: "4 Aug 2000",
                      title: "Source code refused",
                      body: "SOCOG declines to provide the results pages' HTML as highly commercially sensitive, a label the Commission notes was never used during months of directions.",
                    },
                    {
                      date: "8 and 11 Aug 2000",
                      title: "The hearing",
                      body: "Tom Worthington and Jutta Treviranus for Maguire; two consultants engaged days earlier for SOCOG. IBM's unsworn letter is tendered.",
                    },
                    {
                      date: "24 Aug 2000",
                      title: "Decision",
                      body: "Direct discrimination under section 24. Hardship rejected. Three fixes declared, due by 15 September.",
                      emphasis: "pivot",
                    },
                    {
                      date: "15 Sep 2000",
                      title: "Deadline; the Games open",
                      body: "The results tables are not made accessible. Maguire, given SOCOG's public response, sees little point in checking until 24 September.",
                    },
                    {
                      date: "6 Nov 2000",
                      title: "Compensation",
                      body: "Compliance found partial, none on the results tables. The Commission declares SOCOG should pay A$20,000. Written reasons follow on 18 November.",
                      emphasis: "resolution",
                    },
                  ]}
                />
              </CaseSection>

              <CaseSection id="defence" title="How SOCOG defended it">
                <CaseProse>
                  <p>
                    SOCOG ran six arguments. Every one failed, and several of them are still made today.
                  </p>
                  <ol>
                    <li>
                      <strong>It is only a promotional site.</strong> The Commission held that providing information
                      through the site was a service related to the entertainment SOCOG would provide to the world.
                    </li>
                    <li>
                      <strong>He was not treated less favourably.</strong> Rejected in a sentence.
                    </li>
                    <li>
                      <strong>The guidelines were too new.</strong> SOCOG&apos;s first response in June 1999 said
                      following the W3C guidelines would mean retraining staff and redrawing its entire development
                      methodology, an unjustifiable financial imposition.
                    </li>
                    <li>
                      <strong>It was IBM&apos;s fault.</strong> SOCOG argued any discrimination was its
                      contractor&apos;s, and nobody had complained about IBM. The Commission: hiring a consultancy
                      did not change the fact that it was SOCOG&apos;s site.
                    </li>
                    <li>
                      <strong>The code was commercially sensitive.</strong> Raised for the first time four days
                      before the hearing.
                    </li>
                    <li>
                      <strong>Unjustifiable hardship.</strong> The main defence, and the one with numbers.
                    </li>
                  </ol>
                  <p>
                    The hardship evidence came through two Sydney consultants, a Mr Brand and a Mr Smeal, engaged in
                    the days before the hearing. Their figures came from Max Judd of IBM and Dr Ian Reinecke,
                    SOCOG&apos;s chief information officer, neither of whom gave evidence. The case they presented:
                    37 sports, about 35 result templates each, 1,295 templates in all, and an expected six billion
                    hits. Making the site accessible would in effect mean building a separate site.
                  </p>
                </CaseProse>

                <CaseTable caption="The two sides' estimates, as recorded in the decision of 24 August 2000">
                  <thead>
                    <tr>
                      <CaseTh>Question</CaseTh>
                      <CaseTh>SOCOG&apos;s evidence</CaseTh>
                      <CaseTh>Maguire&apos;s experts</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Time</CaseTd>
                      <CaseTd>One person working 8-hour business days would need 368 days</CaseTd>
                      <CaseTd>One experienced developer with 5 to 10 assistants could reach Level A in 4 weeks</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Infrastructure</CaseTd>
                      <CaseTd>A$2.2 million of additional infrastructure to host separate accessible results designs</CaseTd>
                      <CaseTd>No new infrastructure needed</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Templates</CaseTd>
                      <CaseTd>1,295 result templates, at about 2 hours each</CaseTd>
                      <CaseTd>Significantly fewer (357 estimated for 28 sports), at about 10 minutes each</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>The Schedule page</CaseTd>
                      <CaseTd>Part of a task put at 25 business days</CaseTd>
                      <CaseTd>A very simple change taking less than 1.5 hours</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>If done from the start</CaseTd>
                      <CaseTd>Not addressed</CaseTd>
                      <CaseTd>Less than 1 percent of the time spent developing the site</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseNote title="Where the A$2.2 million comes from">
                  Retellings often say IBM estimated A$2.2 million to make the site accessible. In the decision it is
                  SOCOG&apos;s evidence, relayed by its consultants from information supplied by IBM and its own
                  CIO, and it is a figure for extra hosting infrastructure for separate accessible results pages.
                  The 368 days is a separate claim. IBM was not a witness.
                </CaseNote>

                <CaseSourceLinks
                  ariaLabel="Sources for the defence"
                  sources={[
                    { label: "Decision of 24 August 2000, section 3.2", href: sources.decision2 },
                    { label: "Federal Court, [2000] FCA 1112", href: sources.federalCourt },
                  ]}
                />
              </CaseSection>

              <CaseSection id="decision" title="What the Commission decided">
                <CaseProse>
                  <p>
                    Commissioner Carter preferred Maguire&apos;s experts. Tom Worthington had been the first web
                    master of the Australian Department of Defence and an architect of the Commonwealth&apos;s web
                    strategy. Jutta Treviranus ran the Adaptive Technology Resource Centre at the University of
                    Toronto and chaired the W3C&apos;s authoring tool guidelines group. He called their evidence
                    impressive and convincing, especially hers. SOCOG&apos;s consultants, he said, presented as
                    honourable witnesses but gave evidence from a position of relative disadvantage, unable to
                    confirm what they had been told.
                  </p>
                  <p>His conclusion on why SOCOG was where it was:</p>
                </CaseProse>
                <CaseQuote source="Maguire v SOCOG (No 2) [2000] HREOCA 31, section 3.2, Commissioner Carter">
                  &ldquo;the clear inference can be drawn from the facts and circumstances that the respondent never
                  seriously considered the issue and only when the hearing was imminent did it attempt to support
                  its rejection of the complainant&apos;s complaint by resort to a process which was both inadequate
                  and unconvincing.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    He weighed the benefit to blind users as very considerable, noted that SOCOG was a major agency
                    with government funding, and held that even at that late stage four weeks would bring the site to
                    Level A. He added an alternative ground that has aged well: a respondent that has discriminated
                    cannot delay a complaint and then rely on the consequences of that delay to say it is too late to
                    fix. He listed seven instances of delay.
                  </p>
                  <p>
                    The discrimination was direct: the site was made accessible to sighted people and not to blind
                    people. In the alternative it was indirect, through a condition that users be able to read
                    print. The declaration read:
                  </p>
                </CaseProse>
                <CaseQuote source="Maguire v SOCOG (No 2) [2000] HREOCA 31, section 4">
                  &ldquo;A declaration that the respondent do all that is necessary to render its web site accessible
                  to the complainant by 15 September 2000 by: including ALT text on all images and image map links on
                  its web site; providing access to the Index of Sports from the Schedule page; and providing access
                  to the Results Tables to be used on the web site during the Sydney Olympic Games.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    The decision never cites WCAG 1.0 by name. It refers to the W3C guidelines, notes that they had
                    been developing since at least 5 May 1999, and uses their conformance language, Level A, as the
                    benchmark in the evidence. But what it declared was three concrete repairs. That is a useful model
                    of how a tribunal can avoid the &ldquo;which standard?&rdquo; argument that consumed{" "}
                    <Link href="/cases/robles-v-dominos">Domino&apos;s</Link> two decades later: it simply named the
                    defects.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="deadline" title="The deadline and the Games">
                <TwoClocks
                  title="Twenty-two days to comply"
                  lede="The decision gave SOCOG until the opening day. The Games then ran for sixteen days, with results published continuously in the tables the declaration covered."
                  from="2000-08-15"
                  to="2000-11-15"
                  bars={[
                    { label: "Time to comply", start: "2000-08-24", end: "2000-09-15", tone: "injunction" },
                    { label: "The Games", start: "2000-09-15", end: "2000-10-01", tone: "appeal" },
                  ]}
                  markers={[
                    { label: "Decision 24 Aug", date: "2000-08-24" },
                    { label: "Deadline 15 Sep", date: "2000-09-15" },
                    { label: "Compensation 6 Nov", date: "2000-11-06" },
                  ]}
                  summary="The deadline coincided with the opening of the Games. No archived copy of the main site survives from the Games themselves; the November decision records partial compliance on alt text and none on the results tables."
                />
                <CaseProse>
                  <p>
                    SOCOG&apos;s solicitors wrote on 30 August that it intended to add alt text to all images and image
                    map links, and asked Maguire to identify which ones lacked it. SOCOG also made public statements
                    justifying non-compliance which, the Commission later said, included material it had specifically
                    rejected. A headline of the time, relayed on the W3C&apos;s accessibility mailing list, read
                    &ldquo;SOCOG won&apos;t change Games site&rdquo;.
                  </p>
                  <p>
                    At the relief hearing on 6 November SOCOG&apos;s counsel accepted that the Commission could find no
                    compliance on the results tables. Jutta Treviranus gave evidence that important alt text was
                    missing or inaccurate and that access needed obscure tricks. The Commission declared that SOCOG
                    should pay A$20,000. It was compensation for hurt, humiliation and rejection, not a fine, and it
                    could not include legal costs.
                  </p>
                </CaseProse>
                <CaseNote title="Ordered, or declared?">
                  The Commission&apos;s decisions were declarations, and both the repair and the compensation are
                  worded that way; that is why this page avoids saying SOCOG was ordered or fined. We have not found a primary record of payment; Tom Worthington wrote in 2001 that SOCOG
                  paid, and Joe Clark reported Maguire telling him the same.
                </CaseNote>
                <CaseSourceLinks
                  ariaLabel="Sources for compliance and compensation"
                  sources={[
                    { label: "Decision of 6 November 2000, [2000] HREOCA 49", href: sources.decision3 },
                    { label: "Worthington, 2001 (secondary)", href: sources.worthington },
                  ]}
                />
              </CaseSection>

              <CaseSection id="archive" title="What the archive shows">
                <CaseProse>
                  <p>
                    The Wayback Machine holds captures of olympics.com from before and after the Games, though none of
                    the main pages from between early July and early October 2000. We fetched the raw archived HTML for
                    each capture below and counted image and image map elements with and without an alt attribute
                    (an empty alt counts as present). The counts describe markup, not conformance, and archived pages
                    may not reproduce everything the live site did.
                  </p>
                </CaseProse>

                <CaseTable caption="Archived olympics.com pages, counted from the raw HTML (alt attribute present or absent)">
                  <thead>
                    <tr>
                      <CaseTh>Capture</CaseTh>
                      <CaseTh>Page</CaseTh>
                      <CaseTh numeric>Images without alt</CaseTh>
                      <CaseTh numeric>Map links without alt</CaseTh>
                      <CaseTh>Notes</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd><Ext href={sources.homeMarch}>3 Mar 2000</Ext></CaseTd>
                      <CaseTd>Home</CaseTd>
                      <CaseTd numeric>5 of 23</CaseTd>
                      <CaseTd numeric>0 of 19</CaseTd>
                      <CaseTd>The main navigation image map itself had no alt</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.homeJune}>22 Jun 2000</Ext></CaseTd>
                      <CaseTd>Home</CaseTd>
                      <CaseTd numeric>0 of 28</CaseTd>
                      <CaseTd numeric>0 of 19</CaseTd>
                      <CaseTd>Images fixed by June</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.sportsJune}>18 Jun 2000</Ext></CaseTd>
                      <CaseTd>Every Sport</CaseTd>
                      <CaseTd numeric>2 of 25</CaseTd>
                      <CaseTd numeric>38 of 57</CaseTd>
                      <CaseTd>The sport chooser map was the only route to the 37 sport pages</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.scheduleJune}>21 Jun 2000</Ext></CaseTd>
                      <CaseTd>Schedule</CaseTd>
                      <CaseTd numeric>9 of 30</CaseTd>
                      <CaseTd numeric>n/a</CaseTd>
                      <CaseTd>All 9 are spacers; sports reached only by script-driven select menus with no submit button</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.homeOctober}>3 Oct 2000</Ext></CaseTd>
                      <CaseTd>Home</CaseTd>
                      <CaseTd numeric>0 of 39</CaseTd>
                      <CaseTd numeric>38 of 74</CaseTd>
                      <CaseTd>The unlabelled sport chooser had been added to the home page</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.sportsOctober}>8 Oct 2000</Ext></CaseTd>
                      <CaseTd>Every Sport</CaseTd>
                      <CaseTd numeric>0 of 28</CaseTd>
                      <CaseTd numeric>38 of 57</CaseTd>
                      <CaseTd>Images now labelled; the 38 chooser links still not</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.scheduleOctober}>12 Oct 2000</Ext></CaseTd>
                      <CaseTd>Schedule</CaseTd>
                      <CaseTd numeric>8 of 35</CaseTd>
                      <CaseTd numeric>n/a</CaseTd>
                      <CaseTd>Same select-menu navigation, no fallback links</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd><Ext href={sources.results}>17 Oct 2000</Ext></CaseTd>
                      <CaseTd>Results: men&apos;s 50m freestyle final</CaseTd>
                      <CaseTd numeric>44 of 116</CaseTd>
                      <CaseTd numeric>n/a</CaseTd>
                      <CaseTd>All 44 are spacers. 22 header cells, none associated with data; headers split across two rows</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <ArchivePair
                  title="The sport chooser, before the hearing and after the Games"
                  lede="The same page captured on 18 June and 8 October 2000. The pictures acquired labels; the links did not."
                  captures={[
                    {
                      date: "18 June 2000",
                      label: "Seven weeks before the hearing",
                      address: "olympics.com/eng/sports/home.html",
                      href: sources.sportsJune,
                      tone: "before",
                      body: (
                        <p>
                          An image map of 38 clickable areas leads to the sport pages, and none of the areas has alt
                          text. The toggle image that opens the chooser has none either. There are no plain text links
                          to the sports.
                        </p>
                      ),
                    },
                    {
                      date: "8 October 2000",
                      label: "A week after the Games",
                      address: "olympics.com/eng/sports/home.html",
                      href: sources.sportsOctober,
                      tone: "after",
                      body: (
                        <p>
                          The toggle image now reads &ldquo;Sport Chooser&rdquo; and the chooser image has an empty alt.
                          The 38 links inside the map still have no alt text, so a screen reader had nothing but the link
                          addresses to announce.
                        </p>
                      ),
                    },
                  ]}
                  note="Method: each capture fetched in its raw form (the id_ URL) and parsed for img and area elements; images written by script were checked separately. This is consistent with the November 2000 finding of partial compliance on alt text, but it is our measurement, not the Commission's."
                />
              </CaseSection>

              <CaseSection id="lessons" title="What it means for site owners">
                <CaseProse>
                  <p>
                    Twenty-six years on, the three barriers are still the commonest, and the arguments SOCOG made are
                    still the ones organisations reach for. The record shows where the cost of this dispute was set.
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="Build it in, 1998 to 1999"
                      cost={
                        <>
                          What it would have taken, on the expert evidence:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            under 1% of the development time.
                          </b>
                        </>
                      }
                    >
                      The Commission accepted that the work would have been easily absorbed had it been planned in
                      from the start. SOCOG instead told the Commission the guidelines were too new.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="Fix the cheapest barrier, mid 2000"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            less than an hour and a half for the Schedule page.
                          </b>
                        </>
                      }
                    >
                      One of the three declared repairs was, on the evidence, a very simple change. A sighted user had
                      a menu; a blind user was told to type addresses.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="Own the contractor's work"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            liability anyway, and evidence nobody would swear to.
                          </b>
                        </>
                      }
                    >
                      SOCOG relied on IBM&apos;s figures without calling IBM. Accessibility requirements belong in the
                      contract and the acceptance tests, because the organisation whose site it is answers for it.
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    The cheapest place to start is the first barrier. The{" "}
                    <Link href="/tools/alt-text-checker">alt text checker</Link> finds images and image map areas with
                    no text alternative, and the{" "}
                    <Link href="/tools/url-accessibility-auditor">URL accessibility auditor</Link> covers data tables and
                    keyboard access.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="record" title="Correcting the record">
                <CaseCorrections>
                  <CaseCorrection
                    claim="The website decision is [2000] HREOCA 26."
                    record="It is Maguire v SOCOG (No 2) [2000] HREOCA 31, decided 24 August 2000. [2000] HREOCA 26 is a different case."
                  />
                  <CaseCorrection
                    claim="IBM estimated A$2.2 million to make the site accessible."
                    record="The figure was SOCOG's evidence, relayed from IBM and SOCOG's CIO by consultants, for extra infrastructure to host separate accessible results pages. The 368 days was a separate claim. IBM gave no evidence."
                  />
                  <CaseCorrection
                    claim="SOCOG was fined A$20,000."
                    record="The Commission declared on 6 November 2000 that SOCOG should pay A$20,000 compensation for hurt, humiliation and rejection. It was not a fine, and it came after the Games, not in the August decision."
                  />
                  <CaseCorrection
                    claim="SOCOG was ordered to comply with WCAG."
                    record="The declarations named three repairs. WCAG Level A appears in the evidence and reasons, not in the orders."
                  />
                  <CaseCorrection
                    claim="The complaint was filed in July 1999."
                    record="It was lodged on 7 June 1999 and referred for inquiry on 5 July 1999."
                  />
                  <CaseCorrection
                    claim="The Commission found the sport pages unreachable."
                    record="SOCOG showed they could be reached by typing each address. The Commission found that workaround unorthodox and cumbersome, and not one a sighted user had to rely on."
                  />
                  <CaseCorrection
                    claim="It was the first web accessibility case in the world."
                    record="It is the earliest decided case we know of. Even the solicitors who brought it describe it as one of the first complaints worldwide."
                  />
                </CaseCorrections>
              </CaseSection>

              <CaseSection id="after" title="What came after">
                <CaseProse>
                  <p>
                    The Commission had published advisory notes on web accessibility since at least 1998; version 3.1,
                    dated May 1999, noted that the W3C had formalised WCAG 1.0 but said there was not yet a single
                    standard against which accessibility could be measured. Later versions endorsed WCAG more clearly in
                    2002, and version 4.0 in October 2010 recommended WCAG 2.0 Level AA and described the
                    government&apos;s National Transition Strategy, which required federal, state and territory sites to
                    reach WCAG 2.0 Level A by the end of 2012. None of the versions of the notes we read mentions the
                    Olympics case. Their successor does. In April 2025 the Commission published its{" "}
                    <Ext href={sources.guidelines2025}>Guidelines on equal access to digital goods and services</Ext>,
                    which it describes as an update of version 4.1 of the notes (2014) and as not legally binding.{" "}
                    <Ext href={sources.guidelines2025Ch1}>Chapter 1</Ext> summarises Maguire (No 2): providing
                    information on the website was a service under the Act, SOCOG discriminated directly, and its
                    claim of unjustifiable hardship failed.
                  </p>
                  <p>
                    Compare the American cases on this site. In the{" "}
                    <Link href="/cases/nfb-v-target">Target</Link> case six years later, the argument was whether a
                    website could be covered at all; in Sydney that question took one paragraph, because the Australian
                    statute speaks of services, not places. What the two systems share is the defence: that fixing it
                    would cost too much, made with numbers that did not survive scrutiny. In{" "}
                    <Link href="/cases/gil-v-winn-dixie">Winn-Dixie</Link> the only remediation estimate given in
                    evidence was US$37,000 or less. In Sydney it was four weeks of work against a claim of 368 days.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    The three Commission decisions and the Federal Court judgment were read in full in December 2026 as
                    archived copies of the AustLII texts, because AustLII blocks automated access; HREOC&apos;s own copy
                    of the August 2000 decision matches. The decisions have no paragraph numbers, so quotations are
                    located by section.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Decisions</h3>
                  <ul>
                    <li><Ext href={sources.decision2}>Maguire v SOCOG (No 2) [2000] HREOCA 31, 24 August 2000 (AustLII text, archived)</Ext></li>
                    <li><Ext href={sources.decision2Hreoc}>The same decision, HREOC&apos;s own copy (archived 2003)</Ext></li>
                    <li><Ext href={sources.austlii2000}>The same decision on AustLII (live page)</Ext></li>
                    <li><Ext href={sources.decision3}>Maguire v SOCOG (No 3) [2000] HREOCA 49, 6 and 18 November 2000</Ext></li>
                    <li><Ext href={sources.decision1999}>Maguire v SOCOG [1999] HREOCA 26, ticket book, 30 September and 18 October 1999</Ext></li>
                    <li><Ext href={sources.federalCourt}>Maguire v SOCOG [2000] FCA 1112, Hely J, 3 August 2000</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Guidance and standards</h3>
                  <ul>
                    <li><Ext href={sources.wcag10}>W3C, Web Content Accessibility Guidelines 1.0 (5 May 1999)</Ext></li>
                    <li><Ext href={sources.advisory31}>HREOC, World Wide Web Access: DDA Advisory Notes, version 3.1 (May 1999, archived)</Ext></li>
                    <li><Ext href={sources.advisory40}>Advisory Notes, version 4.0 (October 2010, archived)</Ext></li>
                    <li><Ext href={sources.guidelines2025}>Australian Human Rights Commission, Guidelines on equal access to digital goods and services (April 2025)</Ext></li>
                    <li><Ext href={sources.guidelines2025Ch1}>The same Guidelines, Chapter 1: Legal and human rights obligations</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Archive</h3>
                  <ul>
                    <li>olympics.com captures listed in the table above, Wayback Machine</li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Accounts by participants and others</h3>
                  <ul>
                    <li><Ext href={sources.worthington}>Tom Worthington, paper for INET 2001 (expert witness for the complainant)</Ext></li>
                    <li><Ext href={sources.joeClark}>Joe Clark, reader&apos;s guide to the decision</Ext></li>
                    <li><Ext href={sources.jec}>Justice and Equity Centre (formerly PIAC, the complainant&apos;s solicitors)</Ext></li>
                    <li><Ext href={sources.w3cCaseStudy}>W3C WAI, SOCOG case study (archived; contains errors noted above)</Ext></li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments caseSlug={CASE_SLUG} caseTitle="Maguire v. SOCOG" initialComments={comments} />

              <RelatedContent excludeUrl="/cases/maguire-v-socog"
                content="alt text image map data tables screen reader braille disability discrimination website Australia"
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
