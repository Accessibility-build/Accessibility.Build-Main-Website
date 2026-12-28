// Which WCAG version each accessibility law names, in one place.
//
// Rendered by components/compliance/wcag-version-by-law.tsx. Pages must not
// retype "the ADA requires WCAG x.y": link to the table or read a row from here.
//
// Nothing in this file is a new fact:
// - `version` comes from the `wcagVersion` field of lib/data/accessibility-laws.ts
//   or the `standard` field of lib/data/compliance-deadlines.ts.
// - `sourceUrl` comes from the same row, or from lib/title-ii/data.ts for the
//   Title II rule.
// - Each `note` restates a sentence already in one of those rows (named beside
//   it below). When a row is restamped, re-read its note here.
//
// No em or en dashes in any string.

import { accessibilityLaws } from "./accessibility-laws"
import { complianceDeadlines } from "./compliance-deadlines"
import { EN_301_549_V4_CITATION, EN_301_549_V4_CITATION_SHORT } from "./en-301-549-citation"
import { SOURCES as TITLE_II_SOURCES } from "@/lib/title-ii/data"

export type WcagVersionRegion = "United States" | "US states" | "European Union" | "United Kingdom" | "Canada" | "Other"

export interface WcagVersionRow {
  id: string
  region: WcagVersionRegion
  /** Law, rule or standard, short enough for a table cell. */
  law: string
  /** What the law names, for example "WCAG 2.1 AA". */
  version: string
  /** How binding that is, in one or two sentences. */
  note: string
  sourceLabel: string
  sourceUrl: string
  /** The page on this site that covers the law. */
  page?: { href: string; label: string }
}

function law(id: string) {
  const row = accessibilityLaws.find((l) => l.id === id)
  if (!row) throw new Error(`wcag-version-by-law: no law "${id}" in accessibility-laws.ts`)
  return row
}

function deadline(id: string) {
  const row = complianceDeadlines.find((d) => d.id === id)
  if (!row) throw new Error(`wcag-version-by-law: no deadline "${id}" in compliance-deadlines.ts`)
  return row
}

/** "2.1 AA (de facto)" becomes "WCAG 2.1 AA (de facto)"; other strings pass through. */
function withPrefix(version: string): string {
  return /^\d/.test(version) ? `WCAG ${version}` : version
}

function lawSource(id: string, fallbackLabel: string): { sourceLabel: string; sourceUrl: string } {
  const row = law(id)
  if (!row.sourceUrl) throw new Error(`wcag-version-by-law: law "${id}" has no sourceUrl`)
  return { sourceLabel: fallbackLabel, sourceUrl: row.sourceUrl }
}

const hhs504 = deadline("us-hhs-504-large")
const nyStl = deadline("ny-stl-103d")
const caGov = deadline("ca-gov-11546-7-cert-2027")
const canadaIct = deadline("ca-acr-ict-wave-1")
const wadMonitoring = deadline("eu-wad-monitoring-2027")

export const wcagVersionByLaw: WcagVersionRow[] = [
  /* ---------------- United States, federal ---------------- */
  {
    id: "ada-title-ii",
    region: "United States",
    law: "ADA Title II web rule (28 CFR part 35, subpart H)",
    version: withPrefix(law("ada-title-ii").wcagVersion),
    // lib/title-ii/data.ts, RULE_STATUS: the rule adopts WCAG 2.1 Level A and AA.
    note: "Binding. The 2024 rule adopts WCAG 2.1 Level A and AA for state and local government web content and mobile apps. The 2026 interim rule moved the dates, not the standard.",
    sourceLabel: "28 CFR 35.200 (eCFR)",
    sourceUrl: TITLE_II_SOURCES.s35200,
    page: { href: "/compliance/title-ii", label: "ADA Title II hub" },
  },
  {
    id: "ada-title-iii",
    region: "United States",
    law: "ADA Title III (private businesses)",
    version: "No version named",
    // accessibility-laws.ts, ada-title-iii.recentUpdate.
    note: "There is no Title III web regulation. Courts and settlements commonly use WCAG 2.1 AA as the benchmark, but it is not a binding Title III standard.",
    ...lawSource("ada-title-iii", "ADA.gov, introduction to the ADA"),
    page: { href: "/compliance/ada", label: "ADA compliance guide" },
  },
  {
    id: "section-508",
    region: "United States",
    law: "Section 508 (36 CFR part 1194)",
    version: "WCAG 2.0 AA",
    // accessibility-laws.ts, section-508.recentUpdate.
    note: "Binding on federal agencies. The Revised 508 Standards (2017) incorporate WCAG 2.0 Level AA by reference; the Access Board has not adopted WCAG 2.1 or 2.2.",
    ...lawSource("section-508", "Section508.gov"),
    page: { href: "/compliance/section-508", label: "Section 508 guide" },
  },
  {
    id: "section-504-hhs",
    region: "United States",
    law: "Section 504, HHS rule (45 CFR 84.84)",
    version: hhs504.standard ?? "WCAG 2.1 AA",
    // compliance-deadlines.ts, us-hhs-504-large.requirement; accessibility-laws.ts, section-504.
    note: "Binding on recipients of HHS funding: web content and mobile apps must conform to WCAG 2.1 Level A and AA. Section 504 itself names no version.",
    sourceLabel: "45 CFR 84.84 (eCFR)",
    sourceUrl: hhs504.sourceUrl,
    page: { href: "/guides/section-504-web-accessibility-deadline", label: "Section 504 deadline guide" },
  },

  /* ---------------- US states ---------------- */
  {
    id: "california-unruh",
    region: "US states",
    law: "California: Unruh Civil Rights Act",
    version: "No version named",
    // accessibility-laws.ts, california-unruh.wcagVersion and recentUpdate.
    note: "California has no statutory WCAG mandate for private business websites. WCAG 2.1 AA comes in by way of the ADA, which Unruh incorporates.",
    ...lawSource("california-unruh", "Cal. Civ. Code 51 (leginfo)"),
    page: { href: "/compliance/california", label: "California accessibility law" },
  },
  {
    id: "california-gov-11546-7",
    region: "US states",
    law: "California: Government Code 11546.7 (state agencies)",
    version: caGov.standard ?? "WCAG 2.0 AA or later",
    // compliance-deadlines.ts, ca-gov-11546-7-cert-2027.requirement.
    note: "Binding on state agencies, which certify every two years that their site meets WCAG 2.0 AA or a later version.",
    sourceLabel: caGov.sourceLabel,
    sourceUrl: caGov.sourceUrl,
    page: { href: "/compliance/california", label: "California accessibility law" },
  },
  {
    id: "new-york-stl-103d",
    region: "US states",
    law: "New York: State Technology Law 103-d (state agencies)",
    version: "Most current WCAG AA",
    // compliance-deadlines.ts, ny-stl-103d.standard and requirement.
    note: "Binding on state agencies from 1 January 2027 for websites created or modified after that date, to the extent practicable. State ITS policy NYS-P08-005 names WCAG 2.2.",
    sourceLabel: nyStl.sourceLabel,
    sourceUrl: nyStl.sourceUrl,
    page: { href: "/compliance/new-york", label: "New York accessibility laws" },
  },
  {
    id: "colorado-hb21-1110",
    region: "US states",
    law: "Colorado: HB21-1110 (public entities)",
    version: withPrefix(law("colorado-hb21-1110").wcagVersion),
    // accessibility-laws.ts, colorado-hb21-1110.recentUpdate.
    note: "Covers public entities and state agencies. It does not apply to private businesses.",
    ...lawSource("colorado-hb21-1110", "Colorado General Assembly, HB21-1110"),
  },
  {
    id: "hawaii-act-257",
    region: "US states",
    law: "Hawaii: Act 257 (2026), public accommodations",
    version: withPrefix(law("hawaii-act-257").wcagVersion),
    // accessibility-laws.ts, hawaii-act-257.recentUpdate.
    note: "Not yet binding. The proposed rules name WCAG 2.1 Level A and AA; no final rule had been adopted as of 14 November 2026, so there is no compliance date.",
    ...lawSource("hawaii-act-257", "Hawaii Civil Rights Commission, proposed rules"),
  },

  /* ---------------- European Union ---------------- */
  {
    id: "eu-eaa",
    region: "European Union",
    law: "European Accessibility Act (Directive (EU) 2019/882)",
    version: EN_301_549_V4_CITATION.cited ? "WCAG 2.2 AA (via EN 301 549 V4.1.1)" : "WCAG 2.1 AA in practice (via EN 301 549 V3.2.1)",
    // accessibility-laws.ts, eu-eaa.recentUpdate; lib/data/en-301-549-citation.ts.
    note: EN_301_549_V4_CITATION.cited
      ? `EN 301 549 V4.1.1, which incorporates WCAG 2.2, was ${EN_301_549_V4_CITATION_SHORT}.`
      : `No edition of EN 301 549 is cited under the Act yet, so V3.2.1 (WCAG 2.1 AA) is the working benchmark. V4.1.1, which incorporates WCAG 2.2, was ${EN_301_549_V4_CITATION_SHORT}.`,
    ...lawSource("eu-eaa", "European Commission, European Accessibility Act"),
    page: { href: "/compliance/eaa", label: "European Accessibility Act guide" },
  },
  {
    id: "eu-wad",
    region: "European Union",
    law: "Web Accessibility Directive (Directive (EU) 2016/2102), public sector",
    version: "WCAG 2.1 AA (via EN 301 549 V3.2.1)",
    // accessibility-laws.ts, header note of 14 October 2026 and eu-eaa.recentUpdate; the decision
    // numbers are as given on /checklists/en-301-549.
    note: "V3.2.1 is the edition of EN 301 549 cited in the Official Journal for this Directive (Commission Implementing Decision (EU) 2018/2048 as amended by Decision (EU) 2021/1339).",
    sourceLabel: "Directive (EU) 2016/2102 (EUR-Lex)",
    sourceUrl: wadMonitoring.sourceUrl,
    page: { href: "/compliance/en-301-549", label: "EN 301 549 guide" },
  },

  /* ---------------- United Kingdom ---------------- */
  {
    id: "uk-equality-act",
    region: "United Kingdom",
    law: "Equality Act 2010 and the public sector accessibility regulations (SI 2018/952)",
    version: withPrefix(law("uk-equality-act").wcagVersion),
    // accessibility-laws.ts, uk-equality-act; /compliance/uk FAQ.
    note: "WCAG 2.2 AA is the benchmark for public sector websites and apps. The Equality Act itself names no technical standard.",
    ...lawSource("uk-equality-act", "GOV.UK, accessibility requirements for public sector websites and apps"),
    page: { href: "/compliance/uk", label: "UK accessibility law" },
  },

  /* ---------------- Canada ---------------- */
  {
    id: "canada-aca",
    region: "Canada",
    law: "Accessible Canada Act, ICT regulations (SOR/2025-255)",
    version: canadaIct.standard ?? withPrefix(law("canada-aca").wcagVersion),
    // compliance-deadlines.ts, ca-acr-ict-wave-1; accessibility-laws.ts, canada-aca.recentUpdate.
    note: "Adopted but not yet in force. The first duties start on 5 December 2027 and apply to pages created or updated from then on.",
    sourceLabel: canadaIct.sourceLabel,
    sourceUrl: canadaIct.sourceUrl,
    page: { href: "/compliance/canada", label: "Canada accessibility law" },
  },
  {
    id: "canada-aoda",
    region: "Canada",
    law: "Ontario: AODA (O. Reg. 191/11)",
    version: withPrefix(law("canada-aoda").wcagVersion),
    // accessibility-laws.ts, upcomingDeadlines (Ontario row).
    note: "Binding on designated public sector organizations and organizations with 50 or more employees in Ontario, for web content published after 1 January 2012 where practicable, except success criteria 1.2.4 and 1.2.5.",
    ...lawSource("canada-aoda", "AODA, S.O. 2005, c. 11 (ontario.ca)"),
    page: { href: "/compliance/canada", label: "Canada accessibility law" },
  },

  /* ---------------- Other ---------------- */
  {
    id: "india-rpwd-ict",
    region: "Other",
    law: "India: RPwD Rules, rule 15 (IS 17802)",
    version: "WCAG 2.1 AA (via IS 17802)",
    // accessibility-laws.ts, india-rpwd-ict.wcagVersion and recentUpdate.
    note: "IS 17802 is the Indian adoption of EN 301 549 V3.2.1 and has been mandatory since 11 May 2023. Draft amendment rules were not notified as of 11 December 2026.",
    ...lawSource("india-rpwd-ict", "Gazette of India, S.O. 3962(E)"),
    page: { href: "/compliance/india", label: "India accessibility law" },
  },
  {
    id: "australia-dda",
    region: "Other",
    law: "Australia: Disability Discrimination Act 1992",
    version: "No version named",
    // accessibility-laws.ts, australia-dda.recentUpdate; /compliance/australia.
    note: "The Act names no WCAG version. The Australian Human Rights Commission's Guidelines on equal access to digital goods and services (April 2025), which are not legally binding, recommend WCAG 2.2 at a minimum of Level AA. Some sector instruments do name WCAG: the Disability Standards for Accessible Public Transport require WCAG 2.1 Level AA for new or substantially altered online information from 13 October 2026.",
    ...lawSource("australia-dda", "Disability Discrimination Act 1992 (legislation.gov.au)"),
    page: { href: "/compliance/australia", label: "Australia accessibility law" },
  },
]

/** Rows in table order, optionally limited to the given ids. */
export function getWcagVersionRows(ids?: readonly string[]): WcagVersionRow[] {
  if (!ids) return wcagVersionByLaw
  return ids.map((id) => {
    const row = wcagVersionByLaw.find((r) => r.id === id)
    if (!row) throw new Error(`wcag-version-by-law: no row "${id}"`)
    return row
  })
}

/**
 * One sentence for pages that used to say "WCAG 2.2 is what the ADA, Section
 * 508 and the EAA cite". Built from the rows above so it follows the data.
 */
export const WCAG_VERSION_SUMMARY_SENTENCE: string = EN_301_549_V4_CITATION.cited
  ? "The laws do not all name the same version: the ADA Title II rule names WCAG 2.1 AA, Section 508 names WCAG 2.0 AA, and EN 301 549 V4.1.1, the edition cited under the European Accessibility Act, incorporates WCAG 2.2."
  : "The laws do not all name the same version: the ADA Title II rule names WCAG 2.1 AA, Section 508 names WCAG 2.0 AA, and EN 301 549 V3.2.1, the working benchmark for the European Accessibility Act, incorporates WCAG 2.1 AA. WCAG 2.2 reaches EU law only when EN 301 549 V4.1.1 is cited in the Official Journal."
