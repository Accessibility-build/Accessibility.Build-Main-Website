// The public corrections log shown on /corrections-policy.
//
// One entry per factual correction: the page, what it said, and what it says
// now. Wording changes that do not alter meaning do not belong here (see the
// "Minor changes" section of the policy).
//
// Rules for editing:
// - Add new entries at the top of the array, newest date first.
// - `date` is the day the correction was made, YYYY-MM-DD.
// - `route` must be a page on this site. The page title is shown as the link
//   text, so write `page` the way a reader would recognise it.
// - Say what was wrong and what replaced it, in one sentence each way. Name the
//   source the corrected statement rests on where there is room.
// - No em or en dashes in any string.

export interface CorrectionEntry {
  /** YYYY-MM-DD */
  date: string
  route: string
  page: string
  change: string
}

export const correctionsLog: CorrectionEntry[] = [
  /* ---------------- 13 December 2026: site-wide audit of legal and statistical claims ---------------- */
  {
    date: "2026-12-13",
    route: "/guides/doj-title-ii-deadline-extension",
    page: "DOJ Title II deadline extension",
    change:
      "The guide told public entities to keep 24 April 2026 as their working deadline and called the original dates the operative ones. The operative dates are 26 April 2027 and 26 April 2028 (28 CFR 35.200(b)); the guide now says so and tracks NFB v. DOJ. It also said 61 million Americans have a disability (CDC data: 28.7% of adults, about 73.4 million), wrote \"over 3,117\" federal lawsuits for an exact count of 3,117, and called success criterion 2.4.11 Focus Appearance (it is Focus Not Obscured (Minimum)).",
  },
  {
    date: "2026-12-13",
    route: "/guides/fashion-nova-accessibility-settlement",
    page: "Fashion Nova accessibility settlement",
    change:
      "The guide said Alcazar v. Fashion Nova \"settled for $5.15 million in 2025\" and called it the second-largest settlement on record. It is a proposed class settlement that the Department of Justice opposed in February 2026 and the court has not approved. The attorney fee figure was changed from $1,287,500 to the $2.52 million the Justice Department objected to.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ai-accessibility-lawsuits",
    page: "AI and ADA website lawsuits",
    change:
      "The guide said about 40% of 2025 federal cases were filed pro se. Seyfarth Shaw's 40% is the year on year growth in federal pro se Title III filings, not a share of cases. It also said 2026 would top 5,500 federal filings; the only 2026 projection we hold is UsableNet's 6,176 for federal and state courts combined. The same two claims were corrected on the guides index.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ada-website-lawsuit-cost",
    page: "ADA website lawsuit cost",
    change:
      "Fashion Nova was described as settled (it is a proposed settlement); the FTC action against accessiBe was described as a settlement (it is a final order of 22 April 2025); New York damages were called statutory (they are compensatory and punitive); the out of court settlement range now matches the lawsuit tracker; disability prevalence corrected from about 27% to 28.7%.",
  },
  {
    date: "2026-12-13",
    route: "/guides/how-to-audit-website-accessibility",
    page: "How to audit a website for accessibility",
    change:
      "The guide said WCAG 2.2 is the version referenced by the DOJ Title II rule and the European Accessibility Act (the rule names WCAG 2.1 AA, and EN 301 549 V3.2.1 incorporates WCAG 2.1); that automated tools catch 30 to 40% of failures (our benchmark: 40% to 63% of seeded defects, by tool); that a small-site audit costs $5,000 to $15,000 (published prices: $1,500 to $5,500); and that NVDA is the most widely used screen reader (WebAIM Survey #11: JAWS 55.0%, NVDA 32.9%).",
  },
  {
    date: "2026-12-13",
    route: "/guides/automated-vs-manual-accessibility-testing",
    page: "Automated vs manual accessibility testing",
    change:
      "The unsourced headline figure that automated tools catch 30 to 40% of WCAG issues was replaced with our four-tool benchmark (40% to 63% of thirty seeded defects) and Deque's 2021 figure of 57% of issues by volume, each linked. The same replacement was made in the AI audit, JAWS, NVDA, VoiceOver, React, Vue, Svelte and Angular guides, the Section 508 guide, the WCAG 3.0 preparation page and the FAQ.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ai-accessibility-audit",
    page: "AI accessibility audit",
    change:
      "A consulting audit was priced at $5,000 to $40,000 or more; the guide now gives the published range of $1,500 to $5,500 for a small site and links the audit cost guide. Unsourced claims of a 60 to 80% cost reduction were removed.",
  },
  {
    date: "2026-12-13",
    route: "/guides/keyboard-accessibility",
    page: "Keyboard accessibility",
    change:
      "US disability prevalence corrected from 26% to 28.7% of adults (CDC, 2022). An unsourced figure of 7.5% for motor disability affecting pointer use was removed.",
  },
  {
    date: "2026-12-13",
    route: "/guides/screen-reader-testing",
    page: "Screen reader testing",
    change:
      "An unsourced market share table was replaced with WebAIM Survey #11 figures; the JAWS price was corrected from $90 to $104.50 a year (Home Annual); the recommended first pairing is now NVDA with Chrome, in line with the NVDA vs JAWS guide.",
  },
  {
    date: "2026-12-13",
    route: "/guides/oklch-apca-color-systems",
    page: "OKLCH and APCA color systems",
    change:
      "The guide said WCAG 2.2 is what the ADA, Section 508, EN 301 549 and the European Accessibility Act cite. They name different versions: WCAG 2.1 AA (ADA Title II rule), WCAG 2.0 AA (Section 508) and WCAG 2.1 AA through EN 301 549 V3.2.1. The same claim was corrected in the accessible email, WCAG 2.1 vs 2.2, WCAG 2.2 AA requirements and mobile accessibility guides, the WCAG 3.0 comparison page and the FAQ.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlays-eu-uk-law",
    page: "Accessibility overlays under EU and UK law",
    change:
      "The FTC order against accessiBe was dated January 2025. The final order was approved on 22 April 2025; 3 January 2025 was the proposal. The guide also said meeting the European Accessibility Act means WCAG 2.2 AA; until EN 301 549 V4.1.1 is cited in the Official Journal the working benchmark is V3.2.1, which incorporates WCAG 2.1 AA.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlay-alternatives",
    page: "Accessibility overlay alternatives",
    change:
      "The FTC order date was corrected as above; \"roughly a quarter\" of sued sites running an overlay became UsableNet's roughly 20%; overlay and audit price ranges now follow the tool pricing and audit cost guides.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlays",
    page: "Accessibility overlays",
    change:
      "Audit prices of $3,000 to $10,000 were corrected to the published $1,500 to $5,500; the 30 to 40% automation figure was replaced with the benchmark; case citations and remediation prices we could not source were removed, and the FTC final order and the UserWay class action were added with their sources.",
  },
  {
    date: "2026-12-13",
    route: "/guides/pdf-accessibility",
    page: "PDF accessibility",
    change:
      "A statement that the PAC checker validates against WCAG 2.2 could not be sourced and was removed. The legal answer, which named four laws without a rule or a date, now gives the Title II web rule's dates (26 April 2027 and 26 April 2028) and its exception for older documents (28 CFR 35.201(b)).",
  },
  {
    date: "2026-12-13",
    route: "/compliance/en-301-549",
    page: "EN 301 549",
    change:
      "Pages that said Ireland's National Disability Authority \"expects\" EN 301 549 V4.1.1 to be cited in the Official Journal on 16 December 2026 now state the last date we checked (not cited as of 11 December 2026) and that the Authority said it expected that date. This applies to the EN 301 549, EN 301 549 V4.1.1, European Accessibility Act, EAA Ireland and deadlines pages and the RFP clauses guide. The EN 301 549 FAQ no longer says conformance gives a presumption of conformity under every law that references the standard.",
  },
  {
    date: "2026-12-13",
    route: "/compliance/new-york",
    page: "New York accessibility laws",
    change:
      "Added State Technology Law 103-d (state agency websites, effective 1 January 2027), which the page omitted. Removed a statement that online-only retailers cannot easily be sued in the Eleventh Circuit: that court's opinion was vacated in December 2021. Sector claims now give each sector's 2025 share of lawsuits.",
  },
  {
    date: "2026-12-13",
    route: "/compliance/california",
    page: "California accessibility law",
    change:
      "Added the outcomes of AB 1757 (died in 2024) and AB 2190 (died on 31 August 2026) and Government Code 11546.7, which the page omitted. \"National totals exceed 5,000\" was corrected to UsableNet's 4,928 for 2025, and Unruh damages now follow Civil Code 52(a).",
  },
  {
    date: "2026-12-13",
    route: "/compliance/ada",
    page: "ADA compliance",
    change:
      "The page said five circuits require a nexus to a physical place; three do (Third, Sixth and Ninth). It attributed a physical-place rule to the Eleventh Circuit, which has no controlling decision since it vacated its opinion. \"More than 5,000\" lawsuits was corrected to 4,928 for 2025. The same circuit count was corrected on the ADA website case law reference.",
  },
  {
    date: "2026-12-13",
    route: "/industries/healthcare",
    page: "Healthcare accessibility",
    change:
      "The roadmap said the HHS Section 504 web deadline had passed. The dates are 11 May 2027 and 10 May 2028. Added the Texas v. Kennedy judgment of 23 September 2026 and the ONC rule that takes effect on 28 December 2026.",
  },
  {
    date: "2026-12-13",
    route: "/industries/ecommerce",
    page: "Ecommerce accessibility",
    change:
      "Fashion Nova's $5.15 million was described as a settlement; it is a proposed settlement that has not been approved. The page said the European Accessibility Act requires EN 301 549; no edition is cited under the Act yet, so it is the working benchmark. The micro-enterprise exemption now states both conditions.",
  },
  {
    date: "2026-12-13",
    route: "/industries/education",
    page: "Education accessibility",
    change:
      "Removed an exception for password-protected course content, which is not among the five exceptions in 28 CFR 35.201. Advice to treat the original 2026 date as an internal target was replaced with the current dates, as it was on the government page.",
  },
  {
    date: "2026-12-13",
    route: "/industries/government",
    page: "Government accessibility",
    change:
      "Success criterion 2.4.11 was called Focus Appearance (it is Focus Not Obscured (Minimum)); the Colorado remedy is now the $3,500 statutory fine in HB21-1110.",
  },
  {
    date: "2026-12-13",
    route: "/industries/finance",
    page: "Finance accessibility",
    change:
      "\"Roughly 5,000\" lawsuits in 2025 was corrected to UsableNet's 4,928, and the industries index no longer mixes the federal count with UsableNet's combined share.",
  },
  {
    date: "2026-12-13",
    route: "/reference/aria",
    page: "ARIA reference",
    change:
      "The page called the reference complete and counted 25 roles; it covers 27 roles and 20 attributes, and no longer claims to be complete. The native equivalent of the combobox role was given as a select with a datalist; it is an input whose list attribute points at a datalist.",
  },
  {
    date: "2026-12-13",
    route: "/glossary",
    page: "Glossary",
    change:
      "The title said 50+ terms; the count is now taken from the glossary itself. The EN 301 549 entry no longer calls it the harmonised standard for the European Accessibility Act.",
  },
  {
    date: "2026-12-13",
    route: "/compliance",
    page: "Compliance guides",
    change:
      "\"21 jurisdictions\" in the laws tracker was a stale count and is now derived from the tracker. Added a table of the WCAG version each law names, with sources.",
  },
  {
    date: "2026-12-13",
    route: "/docs",
    page: "Documentation",
    change:
      "The page said there is no public API. The site publishes read-only research datasets at /api/research, in JSON and CSV, and the page now describes them.",
  },
  {
    date: "2026-12-13",
    route: "/resources",
    page: "Resources",
    change:
      "Removed the claims that the list is community curated, regularly updated and verified; the last recorded link check was in December 2024.",
  },
  {
    date: "2026-12-13",
    route: "/accessibility",
    page: "Accessibility statement",
    change: "Removed a stale count of \"more than 280 pages\".",
  },
]

/** Entries grouped by date, newest first, in the order they appear above. */
export function getCorrectionsByDate(): { date: string; entries: CorrectionEntry[] }[] {
  const groups = new Map<string, CorrectionEntry[]>()
  for (const entry of correctionsLog) {
    const list = groups.get(entry.date) ?? []
    list.push(entry)
    groups.set(entry.date, list)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, entries]) => ({ date, entries }))
}
