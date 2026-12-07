// Registry of published accessibility case studies (/cases/<slug>).
//
// Case studies are long-form React pages, like the guides, because each one has
// its own structure (timelines, evidence tables, myth corrections). This file
// holds only the metadata that other parts of the site need: the index page, the
// XML sitemap, structured data, internal linking, and comment slug validation.
//
// A slug that is not in this list cannot receive comments. That is deliberate:
// the comment API validates against `isCaseSlug()` so an attacker cannot create
// rows for arbitrary strings.

export interface CaseStudyFact {
  label: string
  value: string
}

/**
 * Themes used to group the collection on /cases. Keep the list short: each one
 * should be a question a reader arrives with, not a tag cloud.
 */
export type CaseTheme = "coverage" | "standing" | "remedies" | "standards" | "international"

export const caseThemes: { id: CaseTheme; label: string; question: string }[] = [
  { id: "coverage", label: "Who the law covers", question: "Does the law reach this website at all?" },
  { id: "standing", label: "Standing and mootness", question: "Who may sue, and when does a case stop counting?" },
  { id: "remedies", label: "Remedies and settlements", question: "What did the defendant actually have to do or pay?" },
  { id: "standards", label: "Standards named", question: "Which technical standard, if any, did the outcome name?" },
  { id: "international", label: "Outside the United States", question: "How have courts elsewhere treated the same barriers?" },
]

export interface CaseStudyImage {
  src: string
  alt: string
  credit: string
  creditHref: string
  width: number
  height: number
}

export interface CaseStudy {
  slug: string
  /** Case name as it should appear in a heading. */
  title: string
  /** Short name for tight spaces such as the chronology, e.g. "Robles v. Domino's". */
  shortTitle: string
  /** Formal citation line, shown under the title. */
  citation: string
  /** One-sentence summary used on the index and in meta descriptions. */
  summary: string
  /** Jurisdiction label for filtering and display, e.g. "United States". */
  jurisdiction: string
  /** Short label for the legal regime at issue, e.g. "ADA Title III". */
  regime: string
  /** Years the matter ran, for the index card. */
  period: string
  /** Outcome in three or four words. */
  outcome: string
  /** Date the page was first published, YYYY-MM-DD. Used for schema. */
  datePublished: string
  /** Key facts rendered in the hero panel. */
  facts: CaseStudyFact[]
  /** Topic tags, used for the index and related content. */
  tags: string[]
  /** Approximate reading time in minutes. */
  readingMinutes: number
  /** Country label, short. */
  country: string
  /** The court or tribunal whose ruling the study turns on, short. */
  court: string
  /** Year of that ruling, for the chronology. */
  year: number
  /** Date of that ruling, written out, e.g. "15 January 2019". */
  rulingDate: string
  /** The ruling in one plain sentence, in our words (never a quotation). */
  keyRuling: string
  /** Which technical standard the outcome named, if any. */
  standard: string
  /** Money that changed hands on the public record, short. */
  money: string
  /** How the matter ended, short. */
  endedBy: string
  themes: CaseTheme[]
  /** Lead image used on the index. Must be public domain or openly licensed. */
  image: CaseStudyImage
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "robles-v-dominos",
    title: "Robles v. Domino's Pizza",
    shortTitle: "Robles v. Domino's",
    citation:
      "Robles v. Domino's Pizza LLC, No. 2:16-cv-06599 (C.D. Cal.), No. 17-55504 (9th Cir.), No. 18-1539 (U.S.)",
    summary:
      "A blind customer could not complete a pizza order through Domino's website or app. The resulting six-year case established how the ADA's physical-place nexus applies to those digital services in the Ninth Circuit.",
    jurisdiction: "United States",
    regime: "ADA Title III",
    period: "2016 to 2022",
    outcome: "Website judgment, then settlement on confidential terms",
    datePublished: "2026-09-02",
    facts: [
      { label: "Filed", value: "1 September 2016" },
      { label: "Closed", value: "21 June 2022" },
      { label: "Duration", value: "5 years, 9 months" },
      { label: "Courts", value: "Three" },
      { label: "Damages awarded", value: "$4,000" },
      { label: "Outcome", value: "Settlement; terms confidential" },
    ],
    tags: ["ADA", "Screen readers", "Mobile apps", "Nexus test", "WCAG 2.0"],
    readingMinutes: 32,
    country: "United States",
    court: "U.S. Court of Appeals for the Ninth Circuit",
    year: 2019,
    rulingDate: "15 January 2019",
    keyRuling:
      "The ADA applies to a website and app that connect customers to the goods and services of physical restaurants, and the lack of DOJ regulations does not violate due process.",
    standard: "WCAG 2.0, no conformance level named",
    money: "$4,000 in California damages",
    endedBy: "Confidential settlement, 2022",
    themes: ["coverage", "standards"],
    image: {
      src: "/images/cases/ninth-circuit.webp",
      alt: "A courtroom in the James R. Browning United States Court of Appeals Building in San Francisco, with a raised wooden bench beneath an ornate coffered ceiling and a mosaic-tiled arch.",
      credit: "Carol M. Highsmith, Library of Congress. Public domain.",
      creditHref:
        "https://commons.wikimedia.org/wiki/File:Courtroom_three_mosaic,_James_R._Browning_U.S._Court_of_Appeals_Building,_San_Francisco,_California_LCCN2010719381.tif",
      width: 1600,
      height: 873,
    },
  },
  {
    slug: "gil-v-winn-dixie",
    title: "Gil v. Winn-Dixie Stores",
    shortTitle: "Gil v. Winn-Dixie",
    citation:
      "Gil v. Winn-Dixie Stores, Inc., No. 1:16-cv-23020 (S.D. Fla.), 257 F. Supp. 3d 1340; No. 17-13467 (11th Cir.), 993 F.3d 1266, vacated as moot, 21 F.4th 775",
    summary:
      "The only web accessibility case to go through a full trial. A blind customer won an injunction against a grocery chain, an appeals court reversed two to one, and then erased its own opinion because the injunction had expired while the appeal waited. Nothing it decided binds anyone.",
    jurisdiction: "United States",
    regime: "ADA Title III",
    period: "2016 to 2022",
    outcome: "Trial judgment, reversed, then vacated as moot",
    datePublished: "2026-09-02",
    facts: [
      { label: "Filed", value: "12 July 2016" },
      { label: "Closed", value: "10 March 2022" },
      { label: "Duration", value: "5 years, 8 months" },
      { label: "Courts", value: "Two" },
      { label: "Damages awarded", value: "$0" },
      { label: "Outcome", value: "Judgment vacated as moot" },
    ],
    tags: ["ADA", "Screen readers", "Bench trial", "Nexus test", "Mootness", "WCAG 2.0"],
    readingMinutes: 23,
    country: "United States",
    court: "U.S. Court of Appeals for the Eleventh Circuit",
    year: 2021,
    rulingDate: "28 December 2021",
    keyRuling:
      "A two to one reversal of the only website accessibility trial verdict was vacated as moot, because the three-year injunction had expired while the appeal waited.",
    standard: "WCAG 2.0, no conformance level named",
    money: "No damages; a $105,271 fee award, stayed on appeal",
    endedBy: "Judgment vacated as moot, 2022",
    themes: ["coverage", "standing", "standards"],
    image: {
      src: "/images/cases/eleventh-circuit.webp",
      alt: "The stone facade of the Elbert P. Tuttle United States Court of Appeals Building in Atlanta, with arched windows, an American flag, and clipped trees along the pavement.",
      credit: "Warren LeMay, Wikimedia Commons. CC0.",
      creditHref:
        "https://commons.wikimedia.org/wiki/File:Elbert_P._Tuttle_United_States_Court_of_Appeals_Building,_Atlanta,_GA_(47474421621).jpg",
      width: 1400,
      height: 1050,
    },
  },
  {
    slug: "nfb-v-target",
    title: "National Federation of the Blind v. Target",
    shortTitle: "NFB v. Target",
    citation:
      "National Federation of the Blind v. Target Corp., No. 3:06-cv-01802 (N.D. Cal.), 452 F. Supp. 2d 946 (2006), 582 F. Supp. 2d 1185 (2007)",
    summary:
      "The first web accessibility ruling against a retailer. A blind student could not buy towels for his dorm room. The 2006 order created the nexus test every later case has argued about, a nationwide class was certified, and Target settled for a $6 million fund and three years of monitoring.",
    jurisdiction: "United States",
    regime: "ADA Title III and California law",
    period: "2006 to 2009",
    outcome: "Class settlement, $6 million fund, no admission",
    datePublished: "2026-09-02",
    facts: [
      { label: "Filed", value: "7 February 2006" },
      { label: "Closed", value: "3 August 2009" },
      { label: "Duration", value: "3 years, 6 months" },
      { label: "Courts", value: "Two" },
      { label: "Class fund", value: "$6,000,000" },
      { label: "Outcome", value: "Settlement; no admission of liability" },
    ],
    tags: ["ADA", "Unruh Act", "Class action", "Nexus test", "Screen readers", "Settlement"],
    readingMinutes: 20,
    country: "United States",
    court: "U.S. District Court, Northern District of California",
    year: 2006,
    rulingDate: "6 September 2006",
    keyRuling:
      "The ADA reaches a retailer's website to the extent its inaccessibility impedes enjoyment of the stores, but not content unconnected to them: the origin of the nexus test.",
    standard: "Target's own written guidelines; WCAG not named",
    money: "$6 million class fund and $3.74 million in fees",
    endedBy: "Class settlement, no admission, 2008",
    themes: ["coverage", "remedies"],
    image: {
      src: "/images/cases/sather-gate.webp",
      alt: "Sather Gate at the University of California, Berkeley: an ornate green bronze arch on stone pillars over a brick plaza, with a few students walking through.",
      credit: "Carol M. Highsmith, Library of Congress. Public domain.",
      creditHref:
        "https://commons.wikimedia.org/wiki/File:Sather_Gate_at_University_of_California,_Berkeley,_California_LCCN2013633500_(edited).jpg",
      width: 1400,
      height: 802,
    },
  },
  {
    slug: "acheson-hotels-v-laufer",
    title: "Acheson Hotels v. Laufer",
    shortTitle: "Acheson v. Laufer",
    citation:
      "Acheson Hotels, LLC v. Laufer, 601 U.S. 1 (2023), No. 22-429; Laufer v. Acheson Hotels, LLC, 50 F.4th 259 (1st Cir. 2022), vacated; No. 2:20-cv-00344 (D. Me.)",
    summary:
      "A tester who had sued hundreds of hotels over missing accessibility information on their booking pages took the question of her own standing to the Supreme Court. Then she dismissed every case, and the Court decided only that nothing was left to decide.",
    jurisdiction: "United States",
    regime: "ADA Title III reservation rule",
    period: "2020 to 2023",
    outcome: "Moot; the ruling in her favour vacated",
    datePublished: "2026-12-07",
    facts: [
      { label: "Filed", value: "24 September 2020" },
      { label: "Decided", value: "5 December 2023" },
      { label: "Duration", value: "3 years, 2 months" },
      { label: "Courts", value: "Three" },
      { label: "Damages awarded", value: "$0" },
      { label: "Outcome", value: "Vacated as moot" },
    ],
    tags: ["ADA", "Standing", "Testers", "Mootness", "Hotels", "Reservation rule"],
    readingMinutes: 17,
    country: "United States",
    court: "Supreme Court of the United States",
    year: 2023,
    rulingDate: "5 December 2023",
    keyRuling:
      "The case was moot because the plaintiff had dismissed it, so the First Circuit's ruling that she had standing was vacated and the tester question was left undecided.",
    standard: "None; the claim was about missing information, not WCAG",
    money: "None; Title III gives private plaintiffs no damages",
    endedBy: "Vacated as moot, 2023",
    themes: ["standing"],
    image: {
      src: "/images/cases/supreme-court-courtroom.webp",
      alt: "The courtroom of the United States Supreme Court: nine empty high-backed chairs behind a long mahogany bench, between white marble columns and red velvet drapes.",
      credit: "Carol M. Highsmith, Library of Congress. Public domain.",
      creditHref:
        "https://commons.wikimedia.org/wiki/File:Supreme_Court_Interior,_Washington,_D.C_LCCN2011633631.tif",
      width: 1400,
      height: 1050,
    },
  },
  {
    slug: "nad-v-netflix",
    title: "National Association of the Deaf v. Netflix",
    shortTitle: "NAD v. Netflix",
    citation:
      "National Association of the Deaf v. Netflix, Inc., No. 3:11-cv-30168 (D. Mass.), 869 F. Supp. 2d 196 (2012); consent decree entered 11 October 2012",
    summary:
      "Netflix had no shops for its website to be connected to. A federal judge held it did not need any: a service sold over the internet could be a public accommodation in its own right. Four months later Netflix agreed to caption its entire streaming catalogue.",
    jurisdiction: "United States",
    regime: "ADA Title III",
    period: "2011 to 2012",
    outcome: "Consent decree: 100% captions by 2014",
    datePublished: "2026-12-07",
    facts: [
      { label: "Filed", value: "16 June 2011" },
      { label: "Decree entered", value: "11 October 2012" },
      { label: "Duration", value: "1 year, 4 months" },
      { label: "Courts", value: "One" },
      { label: "Fees paid", value: "$755,000" },
      { label: "Outcome", value: "Consent decree; no admission" },
    ],
    tags: ["ADA", "Captions", "Streaming video", "Web-only business", "Consent decree", "Deaf access"],
    readingMinutes: 16,
    country: "United States",
    court: "U.S. District Court, District of Massachusetts",
    year: 2012,
    rulingDate: "19 June 2012",
    keyRuling:
      "A streaming service with no physical premises can be a place of public accommodation under Title III, and the newer federal captioning law complements the ADA rather than replacing it.",
    standard: "The decree's own captioning standard; WCAG not named",
    money: "$755,000 in fees and $40,000 for monitoring",
    endedBy: "Consent decree, no admission, 2012",
    themes: ["coverage", "remedies"],
    image: {
      src: "/images/cases/springfield-courthouse.webp",
      alt: "The United States Courthouse in Springfield, Massachusetts: a curved limestone building with a tall semicircular colonnade of white columns and broad steps.",
      credit: "Farragutful, Wikimedia Commons. CC BY-SA 4.0.",
      creditHref: "https://commons.wikimedia.org/wiki/File:United_States_Courthouse_-_Springfield,_Massachusetts.jpg",
      width: 1400,
      height: 1050,
    },
  },
  {
    slug: "maguire-v-socog",
    title: "Maguire v. Sydney Organising Committee for the Olympic Games",
    shortTitle: "Maguire v. SOCOG",
    citation:
      "Maguire v Sydney Organising Committee for the Olympic Games (No 2) [2000] HREOCA 31; (No 3) [2000] HREOCA 49; [1999] HREOCA 26; HREOC file H 99/115",
    summary:
      "Three weeks before the Sydney Olympics, a blind man won a ruling that the Games website broke Australian discrimination law. The organisers said a fix would take one person 368 working days; his experts said four weeks. The results stayed unreadable to him, and the Commission later declared A$20,000 compensation.",
    jurisdiction: "Australia",
    regime: "Disability Discrimination Act 1992 (Cth)",
    period: "1999 to 2000",
    outcome: "Discrimination found; A$20,000 compensation",
    datePublished: "2026-12-07",
    facts: [
      { label: "Complaint", value: "7 June 1999" },
      { label: "Decided", value: "24 August 2000" },
      { label: "Duration", value: "1 year, 5 months" },
      { label: "Forum", value: "HREOC, a tribunal" },
      { label: "Compensation", value: "A$20,000" },
      { label: "Outcome", value: "Partial compliance only" },
    ],
    tags: ["Australia", "Disability Discrimination Act", "Alt text", "Data tables", "Unjustifiable hardship", "W3C guidelines"],
    readingMinutes: 17,
    country: "Australia",
    court: "Human Rights and Equal Opportunity Commission",
    year: 2000,
    rulingDate: "24 August 2000",
    keyRuling:
      "A website that gives information to the public is a service under the Disability Discrimination Act, and the Olympics site discriminated against a blind user; SOCOG's claim of 368 days' work and A$2.2 million did not establish unjustifiable hardship.",
    standard: "Three named fixes; W3C guidelines discussed, not ordered",
    money: "A$20,000 compensation, declared after the Games",
    endedBy: "Partial compliance; compensation declared, 2000",
    themes: ["international", "standards", "remedies"],
    image: {
      src: "/images/cases/stadium-australia-2000.webp",
      alt: "A long night exposure outside Stadium Australia during the Sydney 2000 Games: the floodlit blue steel frame of the stadium, the lit cauldron, and streaks of coloured light across a wet plaza.",
      credit: "TSgt Robert Whitehead, U.S. Air Force. Public domain.",
      creditHref:
        "https://commons.wikimedia.org/wiki/File:Stadium_Australia_after_rainstorm_during_2000_Summer_Olympics_2000-09-25.JPEG",
      width: 1400,
      height: 908,
    },
  },
]

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((c) => c.slug === slug)
}

/** Whether a slug names a real, published case study. Used to gate comments. */
export function isCaseSlug(slug: string): boolean {
  return caseStudies.some((c) => c.slug === slug)
}

export const caseStudySlugs = caseStudies.map((c) => c.slug)
