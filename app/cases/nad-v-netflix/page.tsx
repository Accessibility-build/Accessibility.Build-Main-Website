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
import { CircuitPositions } from "@/components/cases/case-graphics"
import { KeptAndCut, PercentSteps } from "@/components/cases/case-charts"
import { ArchivePair, CaptionAnatomy } from "@/components/cases/case-evidence"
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

const CASE_SLUG = "nad-v-netflix"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "NAD v. Netflix: When a Website Was the Business"
const pageDescription =
  "A sourced account of National Association of the Deaf v. Netflix: the 2012 ruling that a streaming service with no premises can be covered by the ADA, the captioning consent decree, and how the Ninth Circuit went the other way."

const sources = {
  opinion:
    "https://www.govinfo.gov/content/pkg/USCOURTS-mad-3_11-cv-30168/pdf/USCOURTS-mad-3_11-cv-30168-2.pdf",
  opinionCap: "https://static.case.law/f-supp-2d/869/html/0196-01.html",
  stayOrder:
    "https://www.govinfo.gov/content/pkg/USCOURTS-mad-3_11-cv-30168/pdf/USCOURTS-mad-3_11-cv-30168-1.pdf",
  complaint: "https://dredf.org/wp-content/uploads/2011/06/NAD-et-al-v-Netflix-Complaint.pdf",
  netflixMotion: "https://archive.org/download/gov.uscourts.mad.137435/gov.uscourts.mad.137435.43.0.pdf",
  docket: "https://archive.org/download/gov.uscourts.mad.137435/gov.uscourts.mad.137435.docket.html",
  decreeSigned: "https://archive.org/download/gov.uscourts.mad.137435/gov.uscourts.mad.137435.88.0.pdf",
  decreeText: "https://dredf.org/wp-content/uploads/2011/06/netflix-consent-decree-10-10-12.pdf",
  doj2011: "https://archive.ada.gov/briefs/netflix_interest_br_10-3-11.pdf",
  doj2012: "https://archive.ada.gov/briefs/netflix_SOI.pdf",
  release2012: "https://dredf.org/nad-netflix-reach-historic-agreement/",
  nadRelease:
    "https://web.archive.org/web/20120620183850/http://www.nad.org/news/2012/6/landmark-precedent-nad-vs-netflix",
  carparts: "https://static.case.law/f3d/37/html/0012-01.html",
  cullenDistrict: "https://static.case.law/f-supp-2d/880/html/1017-01.html",
  cullenAppeal: "https://static.case.law/f-appx/600/html/0508-01.html",
  scribd: "https://static.case.law/f-supp-3d/97/html/0565-01.html",
  netflixHelp: "https://help.netflix.com/en/node/116022",
  netflixInclusion: "https://about.netflix.com/en/inclusion#accessibility",
  blog2011:
    "https://web.archive.org/web/20110228033953/http://blog.netflix.com:80/2011/02/30-of-netflix-streaming-content-has.html",
  help2014: "https://web.archive.org/web/20140810033844/https://help.netflix.com/en/node/372",
  wcagCaptions: "https://www.w3.org/WAI/WCAG22/Understanding/captions-prerecorded.html",
}

const ogImage = `/api/og?title=${encodeURIComponent("NAD v. Netflix")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "NAD v Netflix",
    "National Association of the Deaf v. Netflix",
    "Netflix captioning lawsuit",
    "ADA web-only business",
    "streaming captions ADA",
    "Carparts ADA website",
    "Netflix consent decree captions",
    "Cullen v Netflix",
    "WCAG 1.2.2 captions",
    "place of public accommodation website",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "NAD v. Netflix case study" }],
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
  { name: "NAD v. Netflix", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "alleged", label: "What the complaint alleged" },
  { id: "timeline", label: "Sixteen months, step by step" },
  { id: "defence", label: "How Netflix defended it" },
  { id: "ruling", label: "What the court held" },
  { id: "decree", label: "What the decree required" },
  { id: "west", label: "The same company, the other coast" },
  { id: "lessons", label: "What it means for site owners" },
  { id: "record", label: "Correcting the record" },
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

export default async function NadNetflixCasePage() {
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
                  NAD v. Netflix
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Who the law covers
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              National Association of the Deaf v. Netflix
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              Netflix had no shops for a website to be connected to. A federal judge in Springfield held that it
              did not need any: a service sold over the internet could be a public accommodation in its own
              right. Four months later Netflix agreed to caption everything it streamed.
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
                    A federal district court held in June 2012 that, under the First Circuit&apos;s Carparts
                    decision, Netflix&apos;s Watch Instantly website could be a place of public accommodation even
                    though Netflix has no physical premises open to the public.
                  </>,
                  <>
                    The ADA covers the services &ldquo;of&rdquo; a public accommodation, so watching at home does
                    not take a service outside the Act.
                  </>,
                  <>
                    The newer federal captioning law for internet video, the CVAA, complements the ADA rather than
                    replacing it.
                  </>,
                  <>
                    Netflix agreed to caption 100% of its streaming titles by 30 September 2014 and to pay $755,000
                    in fees, without admitting liability.
                  </>,
                ]}
                notEstablished={[
                  <>
                    That Netflix violated the ADA. The court only refused to throw the case out at the pleadings
                    stage; the merits were never tried.
                  </>,
                  <>
                    A rule for the whole country, or even the First Circuit. Netflix was refused an early appeal, so
                    this is one district judge&apos;s opinion, persuasive elsewhere and binding on no other court.
                  </>,
                  <>
                    Anything about WCAG. Neither the opinion nor the decree mentions it; the decree sets its own
                    captioning standard.
                  </>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    Netflix began streaming in about January 2008. By 2011 its Watch Instantly service cost $7.99 a
                    month, and most of what it streamed had no captions. Netflix had been saying for two years that
                    captions were coming. In February 2011 it announced that more than 3,500 titles had subtitles,
                    representing about 30% of viewing, and that it expected 80% by the end of the year. A demand
                    letter from deaf advocates that month was, in the complaint&apos;s words, ultimately rejected.
                  </p>
                  <p>
                    On 16 June 2011 the National Association of the Deaf, the Western Massachusetts Association of
                    the Deaf and Hearing Impaired, and Lee Nettles, who said he had never subscribed because of the
                    missing captions, sued in the federal court in Springfield.
                    It was not a class action and asked for no money: only a declaration, an order to caption, and
                    fees. Their lawyers were the Disability Rights Education and Defense Fund and the
                    California firm Lewis, Feinberg, Lee, Renaker &amp; Jackson. The case went to Judge Michael A.
                    Ponsor.
                  </p>
                  <p>
                    The obvious defence was that Netflix is not a place. Title III of the ADA covers places of
                    public accommodation, and the courts that would later shape website law, from{" "}
                    <Link href="/cases/nfb-v-target">Target</Link> to{" "}
                    <Link href="/cases/robles-v-dominos">Domino&apos;s</Link>, reached websites only through a
                    connection to a physical shop or restaurant. Netflix had neither. But Springfield is in the
                    First Circuit, which had held in 1994, in a case about an employer health plan, that public
                    accommodations are not limited to physical structures. On 19 June 2012 Judge Ponsor applied that
                    rule to Netflix and refused to dismiss.
                  </p>
                  <p>
                    Netflix asked to appeal at once and was refused. On 10 October 2012 the parties filed a consent
                    decree: 100% of streaming titles captioned by September 2014, new programmes captioned within
                    days of release, a searchable list of captioned titles in the meantime, a complaints channel,
                    reporting to the plaintiffs, and $755,000 in fees plus $40,000 to the NAD for monitoring. The
                    court entered it the next day and kept jurisdiction for four years.
                  </p>
                </CaseProse>

                <CourtPathDiagram
                  stops={[
                    { court: "D. Mass.", year: "2011", outcome: "Filed; case stayed for FCC", tone: "neutral" },
                    { court: "D. Mass.", year: "2012", outcome: "Netflix motion denied", tone: "plaintiff" },
                    { court: "D. Mass.", year: "2012", outcome: "Early appeal refused", tone: "plaintiff" },
                    { court: "Consent decree", year: "2012", outcome: "100% captions by 2014", tone: "neutral" },
                  ]}
                  duration="1 year, 4 months"
                />

                <CasePhoto
                  src="/images/cases/springfield-courthouse.webp"
                  alt="The United States Courthouse in Springfield, Massachusetts: a curved limestone building with a tall semicircular colonnade of white columns, broad steps and a brick plaza under a clear blue sky."
                  caption="The federal courthouse on State Street in Springfield, where the Western Division of the District of Massachusetts sits. Judge Ponsor, who took senior status two months after the case was filed, decided the Netflix motions here."
                  credit="Farragutful, Wikimedia Commons. CC BY-SA 4.0."
                  creditHref="https://commons.wikimedia.org/wiki/File:United_States_Courthouse_-_Springfield,_Massachusetts.jpg"
                  width={1400}
                  height={1050}
                  priority
                />
              </CaseSection>

              <CaseSection id="alleged" title="What the complaint alleged">
                <CaseProse>
                  <p>
                    The complaint named two barriers. The first was missing captions on most of the streaming
                    catalogue. The second was findability: captioned films were not identified or categorised the
                    way other films were, so a deaf subscriber could not use the personalised recommendations that
                    were the point of the service. It argued that Watch Instantly fitted four of the categories
                    Title III lists: a place of exhibition or entertainment, a place of recreation, a sales or rental
                    establishment, and a service establishment.
                  </p>
                  <p>
                    How much was captioned depends on what is counted, and the complaint was candid about that.
                    Netflix measured by share of viewing hours; the plaintiffs pointed to Netflix&apos;s own members
                    list, which showed 1,684 captioned streaming titles on 14 June 2011, and to two third-party
                    databases that counted titles differently and reached very different totals. The consent decree
                    would later switch from hours to titles for its final target, a change worth noticing: a
                    catalogue can be mostly captioned by viewing hours while most of its titles are not.
                  </p>
                </CaseProse>

                <CaseTable caption="What was alleged, and the WCAG 2.2 criterion it corresponds to (our mapping, not the court's)">
                  <thead>
                    <tr>
                      <CaseTh>Alleged barrier</CaseTh>
                      <CaseTh>Effect on a deaf subscriber</CaseTh>
                      <CaseTh>WCAG 2.2 today</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>No closed captions on most streamed films and episodes</CaseTd>
                      <CaseTd>Dialogue and sound unavailable; most of the catalogue unusable</CaseTd>
                      <CaseTd>1.2.2 Captions (Prerecorded) (Level A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Captions missing speakers, sound effects or music</CaseTd>
                      <CaseTd>Who is talking, and what the soundtrack tells the viewer, are lost</CaseTd>
                      <CaseTd>1.2.2, and failure F8 (captions omitting dialogue or important sounds)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Captioned titles not identified or filterable</CaseTd>
                      <CaseTd>Recommendations useless; finding a watchable film by trial and error</CaseTd>
                      <CaseTd>No direct criterion: an equal-service problem rather than a WCAG failure</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseSourceLinks
                  ariaLabel="Sources for the complaint"
                  sources={[
                    { label: "Complaint, 16 June 2011", href: sources.complaint },
                    { label: "Netflix blog, February 2011 (archived)", href: sources.blog2011 },
                    { label: "WCAG 2.2 Understanding 1.2.2", href: sources.wcagCaptions },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Sixteen months, step by step">
                <CaseTimeline
                  entries={[
                    {
                      date: "Jan 2008",
                      title: "Netflix starts streaming",
                      body: "About January 2008, as the complaint pleads. A June 2009 blog post expects captions sometime in 2010; in April 2010 about 100 titles have them.",
                    },
                    {
                      date: "24 Feb 2011",
                      title: "30% of viewing",
                      body: "Netflix announces subtitles on more than 3,500 titles, about 30% of viewing, with 80% expected by the end of 2011.",
                    },
                    {
                      date: "11 Mar 2011",
                      title: "A class action in California",
                      body: "Donald Cullen sues Netflix in the Northern District of California. He later drops his ADA claim after assurances that another plaintiff will pursue it.",
                    },
                    {
                      date: "16 Jun 2011",
                      title: "NAD sues in Springfield",
                      body: "Three plaintiffs, one claim under Title III, no damages sought. Assigned to Judge Michael A. Ponsor, who takes senior status on 15 August.",
                    },
                    {
                      date: "3 Oct 2011",
                      title: "First DOJ statement of interest",
                      body: "The Justice Department opposes dismissal: the CVAA does not displace the ADA, and the plaintiffs need not be subscribers to sue.",
                    },
                    {
                      date: "10 Nov 2011",
                      title: "Motion to dismiss denied, case stayed",
                      body: "The court rejects the primary jurisdiction, standing and first-filed arguments but pauses the case while the FCC writes its internet captioning rules.",
                    },
                    {
                      date: "13 Jan 2012",
                      title: "FCC rules issued",
                      body: "The FCC adopts its captioning regulations for internet video under the CVAA, effective 30 April 2012.",
                    },
                    {
                      date: "15 May 2012",
                      title: "Second DOJ statement of interest",
                      body: "Netflix is subject to Title III even with no physical structure, and it owns and operates the service, so it controls the captioning.",
                    },
                    {
                      date: "19 Jun 2012",
                      title: "Judgment on the pleadings denied",
                      body: "Judge Ponsor holds the site can be a place of public accommodation under Carparts and that the CVAA complements the ADA. 869 F. Supp. 2d 196.",
                      emphasis: "pivot",
                    },
                    {
                      date: "13 Jul 2012",
                      title: "Cullen dismissed in California",
                      body: "Bound by Ninth Circuit precedent, the Northern District of California holds that Netflix's website is not a place of public accommodation.",
                    },
                    {
                      date: "6 Aug 2012",
                      title: "Early appeal refused",
                      body: "The case does not present the exceptional circumstances justifying an interlocutory appeal. The First Circuit never hears it.",
                    },
                    {
                      date: "11 Oct 2012",
                      title: "Consent decree entered",
                      body: "Dated 9 October, filed 10 October, approved the next day. Netflix denies the allegations. The court retains jurisdiction for four years.",
                      emphasis: "resolution",
                    },
                    {
                      date: "30 Sep 2014",
                      title: "100% of titles",
                      body: "The decree's final catalogue target. New uncaptioned programmes then get a sliding deadline, reaching 7 days after launch by September 2016.",
                    },
                    {
                      date: "Oct 2016",
                      title: "Decree expires",
                      body: "Four years from entry. Only the parties could enforce it; we found no enforcement motion on the docket we could read.",
                    },
                  ]}
                />
              </CaseSection>

              <CaseSection id="defence" title="How Netflix defended it">
                <CaseProse>
                  <p>
                    Netflix, represented by Morrison &amp; Foerster, opened its motion for judgment on the pleadings
                    with an image: &ldquo;By bringing this action under the Americans with Disabilities Act,
                    Plaintiffs attempt to force a square peg into a round hole.&rdquo; Captioning, it said, is not
                    like dropping a ramp over a lawn. It made four arguments.
                  </p>
                  <ol>
                    <li>
                      <strong>No place of public accommodation.</strong> Not the argument most summaries give it.
                      Netflix&apos;s brief carried the heading &ldquo;The Issue Is Not Whether a Website Is a
                      &lsquo;Physical Place&rsquo;&rdquo; and argued instead that the twelve categories in Title
                      III are a closed list, that every example in them is a place outside the home, and that the
                      First Circuit had since confined Carparts to its unusual facts.
                    </li>
                    <li>
                      <strong>No control.</strong> Studios own the copyrights, and captioning a film is a
                      modification Netflix could not make without them.
                    </li>
                    <li>
                      <strong>The CVAA occupies the field.</strong> Congress passed the Twenty-First Century
                      Communications and Video Accessibility Act in 2010 and told the FCC to write captioning rules
                      for internet video. A later, more specific statute should govern.
                    </li>
                    <li>
                      <strong>Moot.</strong> The FCC&apos;s rules had taken effect, so there was nothing left for
                      an injunction to do.
                    </li>
                  </ol>
                  <p>
                    The Justice Department filed against Netflix twice, in October 2011 and May 2012, not as a party
                    but under a statute that lets it tell a court where the United States&apos; interests lie. Its
                    second statement put the coverage question in one line:
                  </p>
                </CaseProse>
                <CaseQuote source="Statement of Interest of the United States, 15 May 2012, at 4">
                  &ldquo;As such, Netflix is subject to title III of the ADA, even if it has no physical
                  structure.&rdquo;
                </CaseQuote>
                <CaseSourceLinks
                  ariaLabel="Sources for the defence"
                  sources={[
                    { label: "Netflix motion, 1 May 2012", href: sources.netflixMotion },
                    { label: "DOJ statement, 3 October 2011", href: sources.doj2011 },
                    { label: "DOJ statement, 15 May 2012", href: sources.doj2012 },
                  ]}
                />
              </CaseSection>

              <CaseSection id="ruling" title="What the court held">
                <CaseProse>
                  <p>
                    Judge Ponsor&apos;s 31-page memorandum of 19 June 2012 turns on a case that had nothing to do
                    with the internet. In Carparts Distribution Center v. Automotive Wholesaler&apos;s Association
                    (1994), the First Circuit considered an employer health plan that capped AIDS-related benefits.
                    Title III lists &ldquo;travel service&rdquo; among public accommodations, the court reasoned,
                    and travel agents often do business by phone or post, so Congress cannot have meant only
                    buildings. It would be irrational, the court wrote, to protect people who walk into an office to
                    buy a service but not those who buy the same service by telephone or mail.
                  </p>
                  <p>Judge Ponsor carried that reasoning forward eighteen years:</p>
                </CaseProse>
                <CaseQuote source="NAD v. Netflix, 869 F. Supp. 2d 196, 200 (D. Mass. 2012)">
                  &ldquo;Carparts&apos;s reasoning applies with equal force to services purchased over the Internet,
                  such as video programming offered through the Watch Instantly web site.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    On the closed-list argument he held that the site could fit three categories at once: a service
                    establishment, a place of exhibition or entertainment, and a rental establishment. On the
                    argument that watching at home is different, he pointed to the statute&apos;s wording:
                  </p>
                </CaseProse>
                <CaseQuote source="869 F. Supp. 2d at 201">
                  &ldquo;The ADA covers the services &ldquo;of&rdquo; a public accommodation, not services
                  &ldquo;at&rdquo; or &ldquo;in&rdquo; a public accommodation.&rdquo;
                </CaseQuote>

                <KeptAndCut
                  title="What the June 2012 ruling decided, and what it left for later"
                  lede="A denial of judgment on the pleadings assumes the complaint's facts are true. It decides whether the claim can go forward, not whether it wins."
                  keptHeading="Decided against Netflix"
                  cutHeading="Left open"
                  kept={[
                    "A website-only service can be a place of public accommodation in the First Circuit",
                    "Use at home does not defeat coverage: the Act reaches services of a public accommodation",
                    "The CVAA and the ADA do not conflict; one complements the other",
                    "The FCC's rules did not make the ADA claim moot",
                  ]}
                  cut={[
                    "Whether Netflix actually controls captioning, given studio copyrights: for summary judgment",
                    "Undue burden or any cost defence: never reached",
                    "Whether Netflix violated the ADA at all: never tried",
                    "What the First Circuit thinks: no appeal was allowed",
                  ]}
                />

                <CaseProse>
                  <p>
                    The CVAA argument took most of the opinion. The judge worked through four supposed conflicts
                    (who is responsible, timing, private enforcement and economic burden) and found none. He also
                    noticed a gap that made the carve-out reading untenable: the CVAA then covered only programming
                    that had been shown on television with captions. Reading it as replacing the ADA would have
                    left internet-only programming with no protection at all. In his words, &ldquo;the CVAA was
                    clearly intended to complement, not supplant, the ADA.&rdquo;
                  </p>
                </CaseProse>

                <CaseNote title="Who said &ldquo;irrational&rdquo;">
                  The NAD&apos;s press release of 19 June 2012 attributed the &ldquo;irrational to conclude&rdquo;
                  line to Judge Ponsor. It is the First Circuit&apos;s language from Carparts in 1994, which he
                  quoted. The distinction matters: the reasoning was the appeals court&apos;s, eighteen years
                  earlier, and that is why it bound him.
                </CaseNote>

                <CaseSourceLinks
                  ariaLabel="Sources for the ruling"
                  sources={[
                    { label: "Memorandum and order, 19 June 2012", href: sources.opinion },
                    { label: "Reported text, 869 F. Supp. 2d 196", href: sources.opinionCap },
                    { label: "Carparts, 37 F.3d 12", href: sources.carparts },
                    { label: "Order of 10 November 2011", href: sources.stayOrder },
                  ]}
                />
              </CaseSection>

              <CaseSection id="decree" title="What the decree required">
                <CaseProse>
                  <p>
                    The consent decree is more specific than most website settlements before or since, and it is
                    public. It defines &ldquo;Conforming Captions&rdquo; by reference to professional captioning
                    standards for completeness, accuracy and timing, and requires them to describe the audio
                    content of a programme, giving speaker identification, sound effects and music description as
                    examples. Foreign-language programmes need English subtitles.
                  </p>
                </CaseProse>

                <CaptionAnatomy
                  title="What a conforming caption has to carry"
                  lede="An illustration of the three kinds of audio information the decree names. The caption lines are invented examples, not a still from Netflix."
                  parts={[
                    {
                      cue: "MAYA: Did you hear that?",
                      label: "Speaker identification",
                      detail: "Who is talking, when the picture does not make it obvious.",
                    },
                    {
                      cue: "[DOOR CREAKS OPEN]",
                      label: "Sound effects",
                      detail: "Sounds that carry meaning, such as a door, a phone, a crash off screen.",
                    },
                    {
                      cue: "[TENSE MUSIC]",
                      label: "Music description",
                      detail: "What the score tells a hearing viewer about mood or what is coming.",
                    },
                  ]}
                  note="WCAG 1.2.2 asks for the same: its Understanding document says captions identify speakers and include meaningful sound effects."
                />

                <PercentSteps
                  title="The captioning schedule"
                  lede="The decree's targets, with the figure Netflix itself stated at entry. Note the change of measure: the 2012 and 2013 figures count hours streamed in the US, the 2014 target counts titles."
                  steps={[
                    {
                      date: "11 Oct 2012",
                      label: "At entry, as Netflix averred",
                      value: 82,
                      note: "Share of hours streamed with conforming captions or subtitles",
                      kind: "reported",
                    },
                    {
                      date: "30 Sep 2013",
                      label: "Hours streamed",
                      value: 90,
                      note: "At least 90% of hours streamed in the US",
                    },
                    {
                      date: "30 Sep 2014",
                      label: "Titles",
                      value: 100,
                      note: "All on-demand streaming content, measured by total titles",
                    },
                  ]}
                  note="After September 2014, new programmes without existing captions had to be captioned within an average of 30 days of launch, then 15 days by September 2015, then no later than 7 days by September 2016, with Netflix to strive for captions at launch. Source: consent decree, paragraph 3.b, checked against the signed copy entered on 11 October 2012."
                />

                <CaseProse>
                  <p>
                    Until October 2014 Netflix had to keep a list of captioned titles on its site, sortable by
                    title, year, rating and genre, which answered the findability complaint. Subscribers could
                    report missing, unreadable, out-of-sync or inaccurate captions through any customer service
                    channel. Netflix had to train its support staff, report to the plaintiffs under seal, and give
                    quarterly percentages if it missed a target. It paid $755,000 in fees and costs within fifteen
                    days, plus a separate $40,000 to the NAD to help monitor the decree. It denied the allegations.
                  </p>
                </CaseProse>

                <CaseQuote source="Neil Hunt, Netflix chief product officer, joint release, 10 October 2012">
                  &ldquo;We are pleased to have reached this agreement and hope it serves as a benchmark for other
                  providers of streaming video entertainment.&rdquo;
                </CaseQuote>

                <ArchivePair
                  title="What Netflix told customers, before and after"
                  lede="Two Wayback Machine captures of Netflix's own pages, both returned with status 200."
                  captures={[
                    {
                      date: "24 February 2011",
                      label: "Before the suit",
                      address: "blog.netflix.com/2011/02/30-of-netflix-streaming-content-has.html",
                      href: sources.blog2011,
                      tone: "before",
                      body: (
                        <p>
                          A blog post by Neil Hunt headed &ldquo;30% of Netflix Streaming Content Has Subtitles; 80%
                          By End of 2011&rdquo;. The figure is a share of viewing, not of titles. The list of
                          captioned titles was behind a member login, so no archived copy of it exists.
                        </p>
                      ),
                    },
                    {
                      date: "10 August 2014",
                      label: "Seven weeks before the 100% deadline",
                      address: "help.netflix.com/en/node/372",
                      href: sources.help2014,
                      tone: "after",
                      body: (
                        <p>
                          A standing help article on how to turn on subtitles, captions and alternate audio on each
                          device. Captions had become a documented product feature rather than an announcement.
                        </p>
                      ),
                    },
                  ]}
                />
                <CaseSourceLinks
                  ariaLabel="Sources for the consent decree"
                  sources={[
                    { label: "Signed decree, entered 11 October 2012", href: sources.decreeSigned },
                    { label: "Decree text (DREDF)", href: sources.decreeText },
                    { label: "Joint release, 10 October 2012", href: sources.release2012 },
                  ]}
                />
              </CaseSection>

              <CaseSection id="west" title="The same company, the other coast">
                <CaseProse>
                  <p>
                    Three months before the NAD sued, Donald Cullen had filed a class action
                    against Netflix in the Northern District of California over the same missing captions. A
                    footnote in that court&apos;s later ruling records that Cullen dropped his ADA claim after
                    being assured by the NAD and the Justice Department that another plaintiff would pursue it in a
                    separate proceeding. That other proceeding was this one, filed in a circuit whose precedent did
                    not tie public accommodations to buildings.
                  </p>
                  <p>
                    What was left of Cullen&apos;s case, state-law claims built on the ADA, failed. On 13 July 2012,
                    less than a month after Judge Ponsor&apos;s ruling, Judge Edward Davila acknowledged it and
                    declined to follow it: &ldquo;This court, however, must adhere to Ninth Circuit precedent,&rdquo;
                    and under that precedent Netflix&apos;s website was not an actual physical place. The Ninth
                    Circuit affirmed on 1 April 2015 in a two-page memorandum that is unpublished and, by the
                    court&apos;s own rule, not precedent.
                  </p>
                  <p>
                    So by mid-2012 the same company, offering the same service, was covered by the ADA in
                    Massachusetts and not in California. The split by geography has never been resolved, and it is
                    the clearest picture of what the nexus debate means in practice. Three years later a federal
                    court in Vermont, deciding whether the ADA reached the e-book service Scribd, found Judge
                    Ponsor&apos;s reasoning persuasive and followed it.
                  </p>
                </CaseProse>

                <CircuitPositions />

                <CaseSourceLinks
                  ariaLabel="Sources for the California litigation"
                  sources={[
                    { label: "Cullen, 880 F. Supp. 2d 1017", href: sources.cullenDistrict },
                    { label: "Cullen, 600 F. App'x 508", href: sources.cullenAppeal },
                    { label: "NFB v. Scribd, 97 F. Supp. 3d 565", href: sources.scribd },
                  ]}
                />
              </CaseSection>

              <CaseSection id="lessons" title="What it means for site owners">
                <CaseProse>
                  <p>
                    If you sell a service entirely online, this case is the reason you cannot assume the ADA stops
                    at the shop door, because you may not have one. Where you are sued still matters a great deal,
                    as the{" "}
                    <Link href="/reference/ada-website-case-law">case law reference</Link> sets out. The record
                    also shows three points where this dispute could have ended without a court.
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="Publish a dated plan, early 2011"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            the schedule Netflix later agreed to anyway.
                          </b>
                        </>
                      }
                    >
                      Netflix was already promising 80% by the end of 2011. The complaint pleaded that a demand for
                      a binding commitment was rejected; the decree that followed was mostly a dated version of
                      what it had announced.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="Make captioned content findable"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            one filter in the catalogue.
                          </b>
                        </>
                      }
                    >
                      Half of the complaint was about not being able to find what was captioned. A public,
                      filterable list fixed it, and the decree required exactly that.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="Treat captions as part of shipping"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a court-supervised deadline for every new release.
                          </b>
                        </>
                      }
                    >
                      The decree&apos;s sliding window for new titles, ending at seven days, is a release process
                      requirement. Building captions into publishing from the start costs less than catching up.
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    Video on your own site is held to the same standard by WCAG: 1.2.2 for captions on prerecorded
                    video at Level A, and 1.2.5 for audio description at Level AA. Netflix&apos;s accessibility
                    pages today describe both captions with sound descriptions and a large audio-described
                    catalogue; neither page mentions the case. For building a player that carries captions and
                    audio description properly, see the{" "}
                    <Link href="/guides/accessible-video-player">accessible video player guide</Link>.
                  </p>
                </CaseProse>
              </CaseSection>

              <CaseSection id="record" title="Correcting the record">
                <CaseCorrections>
                  <CaseCorrection
                    claim="NAD sued Netflix in 2010."
                    record="The complaint was filed on 16 June 2011. The parties' own joint release of October 2012 says 2010, which is wrong."
                  />
                  <CaseCorrection
                    claim="Netflix was captioning 90% when it settled."
                    record="The decree records Netflix's own statement that 82% of hours streamed were captioned at entry. 90% was the target for September 2013."
                  />
                  <CaseCorrection
                    claim="Netflix paid $795,000 in attorneys' fees."
                    record="Two payments: $755,000 for fees and costs, and a separate $40,000 to the NAD for monitoring."
                  />
                  <CaseCorrection
                    claim="The court found that Netflix violated the ADA."
                    record="It refused to dismiss at the pleadings stage. The merits were never tried, and Netflix denied the allegations in the decree."
                  />
                  <CaseCorrection
                    claim="It was a class action."
                    record="Three named plaintiffs, injunctive and declaratory relief only. The class action was Cullen, in California."
                  />
                  <CaseCorrection
                    claim="The First Circuit held that websites are covered."
                    record="Netflix was refused an interlocutory appeal on 6 August 2012, so the First Circuit never ruled. This is a single district court opinion."
                  />
                  <CaseCorrection
                    claim="Netflix argued the ADA covers only physical places."
                    record="Its brief said the issue was not whether a website is a physical place, and argued about the statutory categories, control and the CVAA instead."
                  />
                  <CaseCorrection
                    claim="The Ninth Circuit held in a binding ruling that Netflix is outside the ADA."
                    record="The 2015 Cullen memorandum is unpublished and not precedent, and concerned state-law claims after Cullen dropped his direct ADA claim."
                  />
                  <CaseCorrection
                    claim="The decree is still in force."
                    record="It ran for four years from entry on 11 October 2012."
                  />
                </CaseCorrections>
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    Read in full in December 2026. Docket entries are from the RECAP copy of the District of
                    Massachusetts docket, No. 3:11-cv-30168, mirrored on the Internet Archive.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Court record</h3>
                  <ul>
                    <li><Ext href={sources.complaint}>Complaint (16 June 2011)</Ext></li>
                    <li><Ext href={sources.stayOrder}>Order on motion to dismiss and stay (10 November 2011)</Ext></li>
                    <li><Ext href={sources.netflixMotion}>Netflix&apos;s motion for judgment on the pleadings (1 May 2012)</Ext></li>
                    <li><Ext href={sources.opinion}>Memorandum and order denying judgment on the pleadings (19 June 2012), slip opinion</Ext></li>
                    <li><Ext href={sources.opinionCap}>NAD v. Netflix, 869 F. Supp. 2d 196 (D. Mass. 2012), reported text</Ext></li>
                    <li><Ext href={sources.decreeSigned}>Consent decree as signed and entered (11 October 2012)</Ext></li>
                    <li><Ext href={sources.decreeText}>Consent decree, lodged text (10 October 2012)</Ext></li>
                    <li><Ext href={sources.docket}>District court docket, No. 3:11-cv-30168</Ext></li>
                    <li><Ext href={sources.doj2011}>Statement of Interest of the United States (3 October 2011)</Ext></li>
                    <li><Ext href={sources.doj2012}>Statement of Interest of the United States (15 May 2012)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Related decisions</h3>
                  <ul>
                    <li><Ext href={sources.carparts}>Carparts Distribution Center v. Automotive Wholesaler&apos;s Ass&apos;n, 37 F.3d 12 (1st Cir. 1994)</Ext></li>
                    <li><Ext href={sources.cullenDistrict}>Cullen v. Netflix, 880 F. Supp. 2d 1017 (N.D. Cal. 2012)</Ext></li>
                    <li><Ext href={sources.cullenAppeal}>Cullen v. Netflix, 600 F. App&apos;x 508 (9th Cir. 2015)</Ext></li>
                    <li><Ext href={sources.scribd}>National Federation of the Blind v. Scribd, 97 F. Supp. 3d 565 (D. Vt. 2015)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Statements and pages</h3>
                  <ul>
                    <li><Ext href={sources.release2012}>NAD, DREDF and Netflix joint release (10 October 2012)</Ext></li>
                    <li><Ext href={sources.nadRelease}>NAD release on the June 2012 ruling (archived)</Ext></li>
                    <li><Ext href={sources.blog2011}>Netflix blog, 24 February 2011 (Wayback Machine)</Ext></li>
                    <li><Ext href={sources.help2014}>Netflix help article on subtitles and captions, 10 August 2014 (Wayback Machine)</Ext></li>
                    <li><Ext href={sources.netflixHelp}>Netflix, Accessibility on Netflix, read 7 December 2026</Ext></li>
                    <li><Ext href={sources.netflixInclusion}>Netflix inclusion page, accessibility section, read 7 December 2026</Ext></li>
                    <li><Ext href={sources.wcagCaptions}>W3C, Understanding Success Criterion 1.2.2</Ext></li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments caseSlug={CASE_SLUG} caseTitle="NAD v. Netflix" initialComments={comments} />

              <RelatedContent excludeUrl="/cases/nad-v-netflix"
                content="captions video accessibility ADA streaming web-only business lawsuit consent decree"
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
