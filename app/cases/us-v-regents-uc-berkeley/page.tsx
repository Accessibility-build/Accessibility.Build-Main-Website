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
import { VoiceShare } from "@/components/cases/case-charts"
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

// Source rule for this study: government documents only. The Justice
// Department's findings letter, complaint and consent decree, the Federal
// Register, and UC Berkeley's own notices. The Regents are "an instrumentality
// of the State of California" (decree ¶ 7), which is why berkeley.edu counts;
// each use of it is labelled as the university's own statement.
//
// Deadlines marked as calculated run from the Effective Date, 2 December 2022,
// the day the court entered the decree (decree ¶ 28).

const CASE_SLUG = "us-v-regents-uc-berkeley"
const study = getCaseStudy(CASE_SLUG)!

const pageTitle = "U.S. v. UC Berkeley: The Free Online Courses Decree"
const pageDescription =
  "How free lectures led to a federal case: the Justice Department's findings on UC Berkeley's online content, the videos it withdrew, and the 2022 consent decree naming WCAG 2.0 AA."

const sources = {
  casePage: "https://www.justice.gov/crt/case/us-v-regents-university-california",
  letter: "https://archive.ada.gov/briefs/uc_berkley_lof.pdf",
  complaint: "https://www.justice.gov/crt/media/1260946/dl",
  decree: "https://www.justice.gov/d9/case-documents/attachments/2022/11/21/consent_decree_-_u.s._v._uc_berkeley.pdf",
  press:
    "https://www.justice.gov/archives/opa/pr/justice-department-secures-agreement-university-california-berkeley-make-online-content",
  dearColleague: "https://www.justice.gov/crt/case-document/file/1584491/dl",
  ucbMessage: "https://news.berkeley.edu/2017/03/01/course-capture/",
  ucbFaq: "https://news.berkeley.edu/2017/02/24/faq-on-legacy-public-course-capture-content/",
  ucbProgram: "https://dap.berkeley.edu/about",
  ucbTitleTwo: "https://dap.berkeley.edu/policy-procedures/ada-title-ii-updates",
  titleTwoRule: "https://www.govinfo.gov/content/pkg/FR-2024-04-24/pdf/2024-07758.pdf",
  extension:
    "https://www.federalregister.gov/documents/2026/04/20/2026-07663/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web",
}

const ogImage = `/api/og?title=${encodeURIComponent("United States v. UC Berkeley")}&section=Case study`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  authors: [{ name: "Khushwant Parihar", url: "https://accessibility.build/authors/khushwant-parihar" }],
  creator: "Khushwant Parihar",
  publisher: "Accessibility.build",
  keywords: [
    "UC Berkeley consent decree",
    "United States v. Regents of the University of California",
    "UC Berkeley accessibility DOJ",
    "BerkeleyX captions",
    "university website accessibility ADA Title II",
    "MOOC accessibility",
    "YouTube automatic captions ADA",
    "WCAG 2.0 AA consent decree",
    "higher education web accessibility",
  ],
  alternates: { canonical: `/cases/${CASE_SLUG}` },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: `/cases/${CASE_SLUG}`,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630, alt: "United States v. UC Berkeley case study" }],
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
  { name: "United States v. UC Berkeley", url: `https://accessibility.build/cases/${CASE_SLUG}` },
]

const TOC = [
  { id: "what-happened", label: "What happened" },
  { id: "findings", label: "What the review found" },
  { id: "policy", label: "A policy that was not enforced" },
  { id: "withdrawal", label: "The videos that went away" },
  { id: "timeline", label: "Eight years, step by step" },
  { id: "decree", label: "What the decree required" },
  { id: "limits", label: "What it left out" },
  { id: "lessons", label: "What it means for universities" },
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

export default async function BerkeleyCasePage() {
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
                  United States v. UC Berkeley
                </li>
              </ol>
            </nav>

            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Case study &middot; Regulators and enforcement
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              United States v. Regents of the University of California
            </h1>
            <p className="mt-4 font-mono text-xs leading-6 text-slate-600 dark:text-slate-400">{study.citation}</p>

            <p className="mt-7 max-w-[60ch] font-serif text-xl leading-8 text-slate-800 dark:text-slate-200 sm:text-2xl">
              UC Berkeley gave thousands of lectures away to the world. The Justice Department found that much of
              that gift could not be used by people who are deaf, blind or unable to use a mouse. Settling it took
              more than eight years, and along the way the university took much of its old library out of public
              view.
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
                title="What this decree does and does not settle"
                lede="A consent decree is an agreement that a court makes enforceable. No judge ruled on whether UC Berkeley broke the law."
                establishedLabel="In the decree"
                notEstablishedLabel="Not decided"
                established={[
                  <>
                    UC Berkeley agreed to bring its public online content to WCAG 2.0 Level AA: courses, websites,
                    podcasts and video channels, on deadlines running from 9 to 36 months.
                  </>,
                  <>
                    The federal court in the Northern District of California entered the decree on 2 December 2022,
                    which made those promises enforceable by the United States, after notice and 45 days to put a
                    problem right.
                  </>,
                  <>
                    It required an outside auditor to check by hand, using a team that includes people with
                    disabilities who are experienced users of assistive technology.
                  </>,
                ]}
                notEstablished={[
                  <>
                    Whether the university violated the ADA. It did not admit the allegations, and the decree says
                    it disagrees with the Justice Department&apos;s findings.
                  </>,
                  <>
                    That any university must caption everything it has ever published. The decree lets older, little
                    watched videos on platforms such as YouTube stay as they are unless somebody asks.
                  </>,
                  <>Anything about other University of California campuses, which the decree expressly leaves out.</>,
                ]}
              />

              <CaseSection id="what-happened" title="What happened">
                <CaseProse>
                  <p>
                    In May 2012 UC Berkeley and edX began offering free online courses to the public under the name
                    UC BerkeleyX. The university also published lectures and events on YouTube and on Apple&apos;s
                    iTunes U. By December 2015 it reported about 9,600 hours of course video on YouTube
                    and 18,000 hours of course audio on iTunes U, among much else. All of it was free.
                  </p>
                  <p>
                    In April 2014 the National Association of the Deaf complained to the Justice Department on behalf
                    of its members. Thousands of those recordings, it said, were inaccessible to people who are deaf
                    or hard of hearing. According to the Department&apos;s later complaint, the association had first
                    asked the university to fix them and the university had not done so.
                  </p>
                  <p>
                    The Department opened an investigation in October 2014, and examined barriers for people with
                    vision and manual disabilities too. On 30 August 2016 it wrote to the Chancellor with its conclusion: UC Berkeley
                    was in violation of Title II of the Americans with Disabilities Act, which covers state and local
                    governments, because significant portions of its online content were not accessible.
                  </p>
                  <p>
                    It said it would rather settle than sue, and six years passed. On 21 November 2022 the United
                    States filed a complaint and a proposed consent decree on the same day. Magistrate Judge Donna M.
                    Ryu signed the decree on 2 December 2022.
                  </p>
                </CaseProse>

                <CourtPathDiagram
                  stops={[
                    { court: "NAD", year: "Apr 2014", outcome: "Complains", tone: "neutral" },
                    { court: "Justice Dept", year: "Aug 2016", outcome: "Letter of findings", tone: "plaintiff" },
                    { court: "UC Berkeley", year: "Mar 2017", outcome: "Restricts old videos", tone: "defence" },
                    { court: "N.D. Cal.", year: "Nov 2022", outcome: "Suit and decree filed", tone: "neutral" },
                    { court: "N.D. Cal.", year: "Dec 2022", outcome: "Decree", tone: "plaintiff" },
                  ]}
                  duration="More than 8 years from the NAD complaint to the decree"
                />

                <CasePhoto
                  src="/images/cases/sather-tower.webp"
                  alt="Sather Tower at the University of California, Berkeley: a tall pale stone clock tower with a white pointed roof, rising above green trees and lawns under a clear blue sky."
                  caption="Sather Tower on the Berkeley campus. The courses and recordings at issue were published online, free, for anyone to use."
                  credit="Carol M. Highsmith, Library of Congress. Public domain."
                  creditHref="https://commons.wikimedia.org/wiki/File:Sather_Tower,_University_of_California_at_Berkeley,_California_LCCN2013631784.jpg"
                  width={1400}
                  height={1050}
                  priority
                />

                <CaseSourceLinks
                  ariaLabel="Sources for what happened"
                  sources={[
                    { label: "Letter of findings, 30 August 2016", href: sources.letter },
                    { label: "Complaint, ¶¶ 13 to 17", href: sources.complaint },
                    { label: "Consent decree", href: sources.decree },
                  ]}
                />
              </CaseSection>

              <CaseSection id="findings" title="What the review found">
                <CaseProse>
                  <p>
                    The Department looked at 26 online courses, 30 YouTube lectures and 27 iTunes U courses. Of the
                    sixteen courses reviewed in spring 2015, it wrote, none was entirely accessible. When it checked
                    ten more in January 2016 it saw some improvement, such as new captions, but the new courses had
                    most of the same problems and the archived ones were still inaccessible.
                  </p>
                  <p>
                    On the YouTube channel it could identify 543 videos. Seventy-five had captions made by a person.
                    Many of the rest had only the captions that YouTube generates by speech recognition, which the
                    Department&apos;s sample found inaccurate and incomplete.
                  </p>
                </CaseProse>

                <VoiceShare
                  total={543}
                  highlighted={75}
                  title="Seventy-five videos in 543"
                  lede="Each dot is one video the Department identified on UC Berkeley's YouTube channel. The coloured dots had captions made by a person. Figures from the 2016 letter of findings, page 5."
                  labels={{ total: "Videos identified", highlighted: "Captioned by a person", share: "Share" }}
                />

                <CaseNote title="Two figures that do not match">
                  The 2016 letter&apos;s numbers work out at 13.8 percent. The 2022 complaint describes the same
                  review as &ldquo;over 500 videos,&rdquo; of which &ldquo;only approximately 11.7%&rdquo; had manual
                  captions (¶ 31). Neither document explains the difference. We use the letter&apos;s counts because
                  it gives the actual numbers.
                </CaseNote>

                <CaseTable caption="Barriers described in the letter of findings, with the WCAG criteria they map to (our mapping)">
                  <thead>
                    <tr>
                      <CaseTh>What the Department described</CaseTh>
                      <CaseTh>Who it shut out</CaseTh>
                      <CaseTh>WCAG 2.0</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>Videos with no captions, or with inaccurate automatic ones</CaseTd>
                      <CaseTd>People who are deaf or hard of hearing</CaseTd>
                      <CaseTd>1.2.2 Captions (Prerecorded) (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Incorrect alternative text on images</CaseTd>
                      <CaseTd>Screen reader users</CaseTd>
                      <CaseTd>1.1.1 Non-text Content (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>
                        Graphs, animations and blackboard work shown but not described; in one lecture the professor
                        pointed to and talked about an image without describing it
                      </CaseTd>
                      <CaseTd>People with vision disabilities</CaseTd>
                      <CaseTd>1.2.3 Audio Description or Media Alternative (Prerecorded) (A); 1.2.5 Audio Description (Prerecorded) (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Charts that separated information by colour alone; slide text with poor contrast</CaseTd>
                      <CaseTd>People with low vision</CaseTd>
                      <CaseTd>1.4.1 Use of Color (A); 1.4.3 Contrast (Minimum) (AA)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>PDFs without tags, missing headings, tables without header cells</CaseTd>
                      <CaseTd>Screen reader users</CaseTd>
                      <CaseTd>1.3.1 Info and Relationships (A)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>
                        Links that a keyboard could not reach and that did not say whether they could be expanded or
                        collapsed
                      </CaseTd>
                      <CaseTd>Screen reader users and people with manual disabilities</CaseTd>
                      <CaseTd>2.1.1 Keyboard (A); 4.1.2 Name, Role, Value (A)</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>
                    The Department looked again in 2021, five years after its letter. It reviewed ten more courses and
                    alleged that all of them were inaccessible. By the time of the 2022 complaint the university ran
                    at least 93 YouTube channels with over 25,000 public videos, and the complaint says that more than 20,000 of those had
                    no captions or automatic ones only (¶¶ 22, 24 and 32).
                  </p>
                  <p>
                    The complaint gives the statistics a face. Jeff Bibb, a deaf teacher at the California School for
                    the Deaf, avoided Berkeley&apos;s videos in class because so many captions were wrong. Andrew
                    Phillips, a deaf lawyer who has taught at the same school, explained that a single slip, such
                    as &ldquo;Iraq&rdquo; in place of &ldquo;Iran,&rdquo; can change the whole meaning of a sentence
                    (¶¶ 49 and 54).
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the findings"
                  sources={[
                    { label: "Letter of findings, pages 2 to 6", href: sources.letter },
                    { label: "Complaint, ¶¶ 19 to 40 and 49 to 60", href: sources.complaint },
                  ]}
                />
              </CaseSection>

              <CaseSection id="policy" title="A policy that was not enforced">
                <CaseProse>
                  <p>
                    UC Berkeley did not lack a standard. Since September 2013 it had been subject to a University of
                    California policy that adopted WCAG 2.0 Level AA. It had a web accessibility team, an online
                    education centre that followed good accessibility practice, and a service that could caption
                    videos.
                  </p>
                  <p>
                    The policy was binding on the campus. The help that would have put it into practice was not.
                    Faculty did not have to work with the centre, and there was no routine practice of captioning
                    videos. The captioning service worked on request from inside the university and did not take
                    requests from the public. From July 2015, faculty publishing on their own were asked to
                    sign a statement that they had followed the accessibility guidance, and the Department&apos;s
                    review found that this &ldquo;has not resulted in the development of accessible courses.&rdquo;
                  </p>
                </CaseProse>
                <CaseQuote source="Letter of findings, 30 August 2016, page 8">
                  &ldquo;While the University of California&apos;s Information Technology Accessibility Policy adopts
                  the WCAG 2.0 AA technical standard, which provides clear parameters for ensuring online content is
                  accessible to individuals with disabilities, UC Berkeley has not ensured compliance with its
                  policy.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    Title II does not require a public body to take steps that would fundamentally alter its service
                    or cause undue financial and administrative burdens. The letter said UC Berkeley had not
                    established either.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the policy findings"
                  sources={[{ label: "Letter of findings, pages 3, 5 and 6 to 9", href: sources.letter }]}
                />
              </CaseSection>

              <CaseSection id="withdrawal" title="The videos that went away">
                <CaseProse>
                  <p>
                    On 1 March 2017, six months after the letter, the university told its staff and students that it
                    would restrict its older lecture recordings to people with a campus login. The libraries on
                    YouTube and iTunes U held over 20,000 items. The iTunes U recordings would go on 15 March, and the
                    YouTube recordings would move behind the login over the following months.
                  </p>
                  <p>
                    The message gave three reasons. The university wanted to work on new, accessible public content
                    rather than recordings that were three to ten years old, much of them, it said, little used. It wanted to
                    protect instructors&apos; work from being reused for profit. And:
                  </p>
                </CaseProse>
                <CaseQuote source="Cathy Koshland, vice chancellor for undergraduate education, campus message, 1 March 2017 (UC Berkeley's own statement)">
                  &ldquo;This move will also partially address recent findings by the Department of Justice which
                  suggests that the YouTube and iTunesU content meet higher accessibility standards as a condition of
                  remaining publicly available.&rdquo;
                </CaseQuote>
                <CaseProse className="mt-6">
                  <p>
                    The Department&apos;s letter listed six remedies. Taking content down was not among them: they
                    were monitoring, procedures for each of the three platforms, a way for the public to report
                    barriers, and compensation for the people affected. The university had also stopped posting new
                    course lectures publicly in 2015, the year before the letter. It told the Department at the time
                    that this was for &ldquo;budget reasons.&rdquo;
                  </p>
                  <p>
                    The 2022 decree has a clause on the point. When somebody reports a barrier, UC Berkeley must
                    &ldquo;engage in a good-faith effort to make the content at issue accessible rather than remove
                    the content from public access&rdquo; (¶ 21(e)). The decree does not say what prompted it.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the withdrawal of the lecture recordings"
                  sources={[
                    { label: "UC Berkeley message, 1 March 2017", href: sources.ucbMessage },
                    { label: "UC Berkeley FAQ, 24 February 2017", href: sources.ucbFaq },
                    { label: "Letter of findings, pages 5 and 9", href: sources.letter },
                    { label: "Consent decree, ¶ 21(e)", href: sources.decree },
                  ]}
                />
              </CaseSection>

              <CaseSection id="timeline" title="Eight years, step by step">
                <CaseTimeline
                  entries={[
                    {
                      date: "May 2012",
                      title: "UC BerkeleyX opens",
                      body: "Free courses on the edX platform, open to anyone.",
                    },
                    {
                      date: "Sep 2013",
                      title: "University policy begins to apply",
                      body: "The University of California's Information Technology Accessibility Policy, which adopts WCAG 2.0 AA, covers the Berkeley campus from this month.",
                    },
                    {
                      date: "Apr 2014",
                      title: "NAD complains to the Justice Department",
                      body: "The National Association of the Deaf files on behalf of its members under Title II. The investigation opens in October.",
                    },
                    {
                      date: "Mar 2015 to Jan 2016",
                      title: "The Department reviews the content",
                      body: "Sixteen courses and samples of YouTube and iTunes U lectures in 2015; ten more courses in January 2016.",
                    },
                    {
                      date: "30 Aug 2016",
                      title: "Letter of findings",
                      body: "The Department concludes that UC Berkeley is in violation of Title II and proposes a court-enforceable consent decree.",
                      emphasis: "pivot",
                    },
                    {
                      date: "1 Mar 2017",
                      title: "Older lectures to leave public view",
                      body: "The university announces that legacy course recordings will need a campus login. The change starts on 15 March.",
                    },
                    {
                      date: "2021",
                      title: "A second look",
                      body: "The Department reviews ten more courses, the YouTube channels and 23 Apple Podcasts channels, and says the problems continue.",
                    },
                    {
                      date: "21 Nov 2022",
                      title: "Complaint and proposed decree filed together",
                      body: "United States v. The Regents of the University of California, No. 22-cv-07345 (N.D. Cal.). The complaint asks for a declaration and an injunction. It does not ask for damages.",
                    },
                    {
                      date: "2 Dec 2022",
                      title: "Decree entered",
                      body: "Magistrate Judge Donna M. Ryu signs the order. The decree's deadlines run from this date unless it says otherwise.",
                      emphasis: "resolution",
                    },
                    {
                      date: "2 Jun 2026",
                      title: "The term was due to end",
                      body: "Three years and six months after entry, by our calculation from paragraph 28. Only a court order could extend it.",
                    },
                  ]}
                />
                <CaseSourceLinks
                  ariaLabel="Sources for the chronology"
                  sources={[
                    { label: "Letter of findings, pages 3 to 6, 8 and 10", href: sources.letter },
                    { label: "Complaint, ¶¶ 13 to 15, 22, 32, 40 and prayer for relief", href: sources.complaint },
                    { label: "UC Berkeley message, 1 March 2017", href: sources.ucbMessage },
                    { label: "Press release, 21 November 2022", href: sources.press },
                    { label: "Consent decree, ¶¶ 28 and 31", href: sources.decree },
                  ]}
                />
              </CaseSection>

              <CaseSection id="decree" title="What the decree required">
                <CaseProse>
                  <p>
                    The decree covers the content that Berkeley departments, schools and programmes make public on
                    the course platform, the websites, and the podcast and video channels. Student groups are outside
                    it. It sets the same standard throughout, WCAG 2.0 Level AA, and outside BerkeleyX it gives the
                    most time to existing audio and video.
                  </p>
                </CaseProse>

                <CaseTable caption="Deadlines in the decree. Dates are our calculation from entry on 2 December 2022.">
                  <thead>
                    <tr>
                      <CaseTh>Content</CaseTh>
                      <CaseTh>Time allowed</CaseTh>
                      <CaseTh>Date</CaseTh>
                      <CaseTh>Paragraph</CaseTh>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CaseTd>All BerkeleyX courses, including their audio and video</CaseTd>
                      <CaseTd>9 months</CaseTd>
                      <CaseTd>2 September 2023</CaseTd>
                      <CaseTd>19(a)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>New audio and video on every other platform</CaseTd>
                      <CaseTd>9 months</CaseTd>
                      <CaseTd>2 September 2023</CaseTd>
                      <CaseTd>19(b)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Websites under berkeley.edu, apart from audio and video</CaseTd>
                      <CaseTd>18 months</CaseTd>
                      <CaseTd>2 June 2024</CaseTd>
                      <CaseTd>19(c)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>Existing audio and video on the websites and podcast platforms</CaseTd>
                      <CaseTd>36 months</CaseTd>
                      <CaseTd>2 December 2025</CaseTd>
                      <CaseTd>19(d)(i) and (ii)</CaseTd>
                    </tr>
                    <tr>
                      <CaseTd>
                        Other existing audio and video, such as YouTube, if published in the two years before the
                        decree or viewed at least 750 times by then
                      </CaseTd>
                      <CaseTd>36 months</CaseTd>
                      <CaseTd>2 December 2025</CaseTd>
                      <CaseTd>19(d)(iii)</CaseTd>
                    </tr>
                  </tbody>
                </CaseTable>

                <CaseProse className="mt-8">
                  <p>The rest of the decree is about the gap that the letter had found between policy and practice:</p>
                  <ul>
                    <li>
                      <strong>Written procedures.</strong> Within four months, updated Web Accessibility Procedures
                      for creating and publishing content, approved by the Justice Department. Within 30 days of that
                      approval they had to be linked from the foot of the university&apos;s home page.
                    </li>
                    <li>
                      <strong>A person in charge.</strong> A Web Accessibility Coordinator, named within 60 days, who
                      reports on what has been met and what has not.
                    </li>
                    <li>
                      <strong>Training.</strong> Compulsory, at least once a year, for everyone whose job includes
                      uploading and managing public content.
                    </li>
                    <li>
                      <strong>Outside checks.</strong> Manual reviews at 9, 21 and 33 months by an independent
                      auditor approved by the Justice Department.
                    </li>
                    <li>
                      <strong>A way to complain.</strong> A link from the university&apos;s home page, a first reply
                      within 7 days, and the request dealt with in 14, or 28 with notice. If a barrier was not
                      removed, the university had to tell the person and explain why in its report to the Department.
                    </li>
                  </ul>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the decree's terms"
                  sources={[{ label: "Consent decree, ¶¶ 13 to 27", href: sources.decree }]}
                />
              </CaseSection>

              <CaseSection id="limits" title="What it left out">
                <CaseProse>
                  <p>The decree is also a record of where the two sides drew the line.</p>
                  <ul>
                    <li>
                      <strong>Undue burden.</strong> The procedures were not to require conformance where it would
                      fundamentally alter a service or be an undue financial and administrative burden (¶ 18(c)(i)). Even then, people with disabilities
                      had to be given access to the substance of the content as far as possible.
                    </li>
                    <li>
                      <strong>Old videos with few views.</strong> A YouTube video more than two years old with fewer
                      than 750 views on the day the decree was entered did not have to be fixed under the decree, once the university
                      had recorded those facts, even if it became popular later. Anyone could still ask for it to be
                      made accessible.
                    </li>
                    <li>
                      <strong>Audio description on YouTube.</strong> The decree records that YouTube did not support
                      it at the time, and did not require it there unless that changed during the term.
                    </li>
                    <li>
                      <strong>Contrast inside old recordings.</strong> The decree states that this cannot be corrected
                      after filming, so videos recorded before it were exempt on that point.
                    </li>
                    <li>
                      <strong>Content the responsible staff cannot reach.</strong> The university did not have to fix
                      an item if none of them could get into the platform to change it, or if the fix needed a source
                      file that none of them had.
                    </li>
                    <li>
                      <strong>Money.</strong> The 2016 letter had called for compensatory damages. The decree
                      contains no payment to anyone and no civil penalty.
                    </li>
                  </ul>
                  <p>
                    None of this narrowed the law itself. The decree says it does not affect UC Berkeley&apos;s
                    continuing responsibility to comply with all of the ADA (¶ 29).
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the decree's limits"
                  sources={[
                    { label: "Consent decree, ¶¶ 18(c), 19(d) and (e), 29 and footnote 1", href: sources.decree },
                    { label: "Letter of findings, page 9", href: sources.letter },
                  ]}
                />
              </CaseSection>

              <CaseSection id="lessons" title="What it means for universities">
                <CaseProse>
                  <p>
                    Free content is still a public body&apos;s service. That was the Department&apos;s position
                    throughout: the courses and recordings were services of a public university, so Title II applied.
                    In a 2023 letter to colleges that cites this decree, the Justice and Education Departments added
                    that when online content is open to the general public, all members of the public are qualified
                    for it. Three points in the file where a different choice was open:
                  </p>
                  <div className="mt-6">
                    <CaseExitRamp
                      n={1}
                      title="When the policy began to apply, September 2013"
                      cost={
                        <>
                          What it would have taken:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            a check before publishing, not a guideline to read.
                          </b>
                        </>
                      }
                    >
                      By the time of the review there was a binding standard, a web accessibility team and a
                      captioning service. Nothing made sure that content passed through them before it went public.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={2}
                      title="When the NAD asked, before April 2014"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            an investigation that looked at far more than captions.
                          </b>
                        </>
                      }
                    >
                      The request was about recordings that deaf people could not follow. The findings also covered
                      screen readers, keyboards, contrast, documents and university procedures.
                    </CaseExitRamp>
                    <CaseExitRamp
                      n={3}
                      title="When the findings arrived, August 2016"
                      cost={
                        <>
                          What followed:{" "}
                          <b className="font-semibold text-slate-900 dark:text-white">
                            six more years before there was a court-enforced plan.
                          </b>
                        </>
                      }
                    >
                      When the Department looked again in 2021, it alleged, the same problems were still there. By the
                      2022 complaint the university ran at least 93 YouTube channels and more than 70 on Apple
                      Podcasts.
                    </CaseExitRamp>
                  </div>
                  <p className="mt-6">
                    The wider law has since moved. In April 2024 the Justice Department adopted WCAG 2.1 Level AA for
                    the web content and mobile apps of state and local governments, public universities included. In
                    April 2026 it extended the date for those with a population of 50,000 or more to 26 April 2027.
                    Our <Link href="/compliance/title-ii">Title II page</Link> explains who has to meet which date and
                    what the exceptions are. The{" "}
                    <Link href="/guides/accessible-video-player">accessible video player guide</Link> and the{" "}
                    <Link href="/guides/pdf-accessibility">PDF guide</Link> cover two of the problems that came up
                    most often here.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  ariaLabel="Sources for the lessons"
                  sources={[
                    { label: "Letter of findings, pages 2 and 5 to 9", href: sources.letter },
                    { label: "Complaint, ¶¶ 3, 13, 22, 24 and 39", href: sources.complaint },
                    { label: "Title II web rule, 89 Fed. Reg. 31320 (PDF)", href: sources.titleTwoRule },
                    { label: "Extension of dates, 91 Fed. Reg. 20902", href: sources.extension },
                    { label: "DOJ and Education Department letter, 19 May 2023", href: sources.dearColleague },
                  ]}
                />
              </CaseSection>

              <CaseSection id="record" title="Easy to misread">
                <CaseCorrections>
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="A court ruled that UC Berkeley violated the ADA."
                    record="The Justice Department concluded that it had, in a letter. The court entered an agreed decree without trial, and the Regents did not admit any of the allegations."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The Justice Department ordered the lectures to be taken down."
                    record="Its letter asked for the content to be made accessible and proposed a consent decree. UC Berkeley chose to restrict the older recordings. Its reasons were limited use, a focus on new accessible content, unauthorised copying and, in part, the findings."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="Automatic captions were good enough."
                    record="The Department found them inaccurate and incomplete in 2016, and counted them together with missing captions in 2022. Its complaint says they lack punctuation and cannot identify who is speaking (¶¶ 28 and 29)."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The decree required WCAG 2.1 or 2.2."
                    record="It names WCAG 2.0 Level AA throughout. WCAG 2.1 enters through the separate 2024 rule for state and local governments."
                  />
                  <CaseCorrection
                    claimLabel="Easy to misread"
                    claim="The case was only about captions."
                    record="It began with captions. The findings also cover audio description, contrast, colour, alternative text, headings, tables, PDFs and keyboard access."
                  />
                </CaseCorrections>
                <CaseSourceLinks
                  ariaLabel="Sources for the corrections"
                  sources={[
                    { label: "Consent decree, ¶¶ 11 and 19", href: sources.decree },
                    { label: "Letter of findings, pages 4 to 10", href: sources.letter },
                    { label: "Complaint, ¶¶ 28, 29 and 32", href: sources.complaint },
                    { label: "Title II web rule (PDF)", href: sources.titleTwoRule },
                    { label: "UC Berkeley message, 1 March 2017", href: sources.ucbMessage },
                  ]}
                />
              </CaseSection>

              <CaseSection id="open" title="Where it stands now">
                <CaseProse>
                  <p>
                    By its own terms the decree ran for three years and six months, which takes it to 2 June 2026. We
                    checked the Justice Department&apos;s case page and searched its website on 17 December 2026 and
                    found no announcement of an extension, a change or an enforcement motion, and no announcement that it had
                    ended. That proves little: the case page was last updated in January 2024. The court&apos;s own docket is behind a paid federal system that we did not search, so a
                    filing there could have escaped us.
                  </p>
                  <p>
                    The decree also required audits and yearly reports to the Department. We found none of them
                    published, so this page cannot say how far UC Berkeley met the standard. The university&apos;s
                    Digital Accessibility Program still describes itself as responsible for carrying out the decree,
                    and tells staff that digital content must meet WCAG 2.1 AA by 26 April 2027.
                  </p>
                  <p>
                    For private businesses under Title III of the ADA, where no Justice Department regulation names a
                    technical standard for websites, compare{" "}
                    <Link href="/cases/robles-v-dominos">Domino&apos;s</Link>. For captions won by a private lawsuit
                    from the same association, see <Link href="/cases/nad-v-netflix">NAD v. Netflix</Link>. For a
                    regulator with daily fines, see{" "}
                    <Link href="/cases/helsami-daily-fine">Norway and HelsaMi</Link>.
                  </p>
                </CaseProse>
                <CaseSourceLinks
                  label="Checked"
                  ariaLabel="Pages checked for later events"
                  sources={[
                    { label: "Justice Department case page", href: sources.casePage },
                    { label: "UC Berkeley Digital Accessibility Program", href: sources.ucbProgram },
                    { label: "UC Berkeley Title II page, updated 22 July 2026", href: sources.ucbTitleTwo },
                  ]}
                />
              </CaseSection>

              <CaseSection id="sources" title="Sources">
                <CaseProse>
                  <p>
                    The text of this study uses government documents only. We read the letter, the complaint and the decree in
                    full in December 2026. UC Berkeley&apos;s own notices are included because the Regents are a
                    public body, &ldquo;an instrumentality of the State of California&rdquo; in the words of the
                    decree. They are the university&apos;s account, not a finding.
                  </p>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">
                    Justice Department and court record
                  </h3>
                  <ul>
                    <li><Ext href={sources.casePage}>Case page, U.S. v. Regents of the University of California</Ext></li>
                    <li><Ext href={sources.letter}>Letter of findings, DJ No. 204-11-309, 30 August 2016 (PDF, 10 pages)</Ext></li>
                    <li><Ext href={sources.complaint}>Complaint, No. 3:22-cv-07345, Document 1, 21 November 2022 (PDF, 17 pages)</Ext></li>
                    <li><Ext href={sources.decree}>Consent decree, No. 4:22-cv-07345, Document 12, entered 2 December 2022 (PDF, 17 pages)</Ext></li>
                    <li><Ext href={sources.press}>Press release 22-1247, 21 November 2022</Ext></li>
                    <li><Ext href={sources.dearColleague}>Dear Colleague letter on online accessibility, Justice and Education Departments, 19 May 2023 (PDF)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Regulation</h3>
                  <ul>
                    <li><Ext href={sources.titleTwoRule}>ADA Title II web and mobile app rule, 89 Fed. Reg. 31320 (24 April 2024)</Ext></li>
                    <li><Ext href={sources.extension}>Extension of compliance dates, interim final rule, 91 Fed. Reg. 20902 (20 April 2026)</Ext></li>
                  </ul>
                  <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">
                    University of California, Berkeley
                  </h3>
                  <ul>
                    <li><Ext href={sources.ucbMessage}>Campus message on Course Capture video, podcast changes, 1 March 2017</Ext></li>
                    <li><Ext href={sources.ucbFaq}>FAQ on legacy public Course Capture content, 24 February 2017</Ext></li>
                    <li><Ext href={sources.ucbProgram}>Digital Accessibility Program</Ext></li>
                    <li><Ext href={sources.ucbTitleTwo}>ADA Title II updates, last updated 22 July 2026</Ext></li>
                  </ul>
                </CaseProse>
              </CaseSection>

              <CaseComments
                caseSlug={CASE_SLUG}
                caseTitle="United States v. UC Berkeley"
                initialComments={comments}
              />

              <RelatedContent
                excludeUrl={`/cases/${CASE_SLUG}`}
                content="ADA Title II public university online courses captions video consent decree Justice Department WCAG"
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
