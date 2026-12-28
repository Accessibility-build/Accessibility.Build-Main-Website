// Official Journal citation status of EN 301 549 V4.1.1, in one place.
//
// Every page that says whether V4.1.1 has been cited reads the sentences below,
// so the status is corrected by editing this object and nothing else.
//
// Facts and where they were read:
// - Not cited as of 28 December 2026: a query of the EU Publications Office
//   database (Cellar SPARQL endpoint) on that day for harmonised-standards
//   decisions dated from 1 September 2026 returned none for Directive (EU)
//   2019/882; the newest was Implementing Decision (EU) 2026/2770 of 16 December
//   2026, on radio equipment. Earlier check: the eu-eaa row and the 12 December
//   2026 review note in lib/data/accessibility-laws.ts.
// - Expected on 16 December 2026: Ireland's National Disability Authority, as
//   recorded in the "eu-en-301-549-v4-oj-expected" row of
//   lib/data/compliance-deadlines.ts (https://nda.ie/news/en301549-published).
//   It is an expectation, not a commitment by the Commission.
// - Published by ETSI on 2 September 2026: the "etsi-en-301-549-v4-published"
//   row of lib/data/compliance-deadlines.ts.
//
// ON A RE-CHECK WITH NO CITATION: change `checkedOn` and `checkedIso`. The
// wording is in the past tense ("said it expected"), so it stays true after
// 16 December 2026 passes without a citation.
//
// ON CITATION DAY: set `cited` to true and fill `citedOn`, `citedIso`,
// `decision` and `wadSentence` from the Commission decision itself (see
// docs/en-301-549-citation-day.md, facts 1 to 3). Every status sentence on the
// site then switches. The longer rewrites listed in that runbook still apply.
//
// No em or en dashes in any string.

export const EN_301_549_V4_CITATION = {
  /** Flip to true only when the Commission decision is in the Official Journal. */
  cited: false as boolean,
  /** "DD Month YYYY", from the decision. */
  citedOn: null as string | null,
  citedIso: null as string | null,
  /** For example "Commission Implementing Decision (EU) 2026/NNNN, OJ L, DD.MM.2026". */
  decision: null as string | null,
  /**
   * One sentence on the Web Accessibility Directive after citation: either
   * V3.2.1 stays the cited edition, or V4.1.1 is cited there too. Leave null
   * until the decision is read.
   */
  wadSentence: null as string | null,

  publishedOn: "2 September 2026",
  publishedIso: "2026-09-02",

  expectedOn: "16 December 2026",
  expectedIso: "2026-12-16",
  expectedBy: "Ireland's National Disability Authority",
  expectedSourceLabel: "National Disability Authority (Ireland), EN 301 549 V4.1.1 published",
  expectedSourceUrl: "https://nda.ie/news/en301549-published",

  /** The last date on which the Official Journal was checked for a citation. */
  checkedOn: "28 December 2026",
  checkedIso: "2026-12-28",
}

const c = EN_301_549_V4_CITATION

/** Full sentence. Use as a status line or inside a FAQ answer. */
export const EN_301_549_V4_CITATION_SENTENCE: string = c.cited
  ? `EN 301 549 V4.1.1 was cited in the Official Journal of the European Union under the European Accessibility Act on ${c.citedOn}${c.decision ? ` (${c.decision})` : ""}.`
  : `As of ${c.checkedOn}, EN 301 549 V4.1.1 had not been cited in the Official Journal of the European Union. ${c.expectedBy} said it expected the citation on ${c.expectedOn}.`

/** Fragment with no capital and no full stop, for a table cell or a clause. */
export const EN_301_549_V4_CITATION_SHORT: string = c.cited
  ? `cited in the Official Journal under the European Accessibility Act on ${c.citedOn}`
  : `not cited in the Official Journal as of ${c.checkedOn} (${c.expectedBy} said it expected citation on ${c.expectedOn})`

/**
 * What the status means for the two EU laws. Before citation: no edition gives
 * a presumption of conformity under the EAA and V3.2.1 stays the edition cited
 * for the Web Accessibility Directive. After citation: the presumption attaches
 * to V4.1.1, and the Web Accessibility Directive line comes from `wadSentence`.
 */
export const EN_301_549_V4_CITATION_EFFECT: string = c.cited
  ? `Conformance with the clauses in Tables A.1 to A.5 of V4.1.1 now gives a presumption of conformity with the European Accessibility Act.${c.wadSentence ? ` ${c.wadSentence}` : ""}`
  : "Until V4.1.1 is cited, no edition of EN 301 549 is cited under the European Accessibility Act, so no edition gives the Act's presumption of conformity, and V3.2.1 remains the edition cited for the Web Accessibility Directive."

/** Status sentence followed by its effect. */
export const EN_301_549_V4_CITATION_PARAGRAPH = `${EN_301_549_V4_CITATION_SENTENCE} ${EN_301_549_V4_CITATION_EFFECT}`
