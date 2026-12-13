// Source links for the "Sources" lists on guide, compliance and industry pages
// (components/compliance/sources-list.tsx).
//
// The point of this file is that no page retypes a URL: each helper reads the
// link from the row that already holds it in the laws tracker, the deadlines
// calendar, the lawsuit tracker or the Title II data, and throws at build time
// if that row is gone. If a page needs a source that no data file holds, do not
// add the URL here from memory: leave the claim unsourced and tell the owner.
//
// Server components only (the data files behind it are large).
//
// No em or en dashes in any string.

import { accessibilityLaws } from "./accessibility-laws"
import { complianceDeadlines } from "./compliance-deadlines"
import { keyRulings, SEYFARTH_2025_URL } from "./lawsuit-statistics"
import { AUTOMATED_COVERAGE, US_DISABILITY, USABLENET_2026_PROJECTION } from "./site-facts"
import { EN_301_549_V4_CITATION } from "./en-301-549-citation"
import { SOURCES as TITLE_II_SOURCES } from "@/lib/title-ii/data"

export interface PageSource {
  label: string
  /** Absolute URL, or a path on this site starting with "/". */
  href: string
  /** Optional sentence shown after the link. No trailing full stop needed. */
  note?: string
}

/** A law's primary source, from the `sourceUrl` of its row in accessibility-laws.ts. */
export function lawSource(id: string, label?: string, note?: string): PageSource {
  const row = accessibilityLaws.find((l) => l.id === id)
  if (!row) throw new Error(`sources: no law "${id}" in accessibility-laws.ts`)
  if (!row.sourceUrl) throw new Error(`sources: law "${id}" has no sourceUrl`)
  return { label: label ?? `${row.lawName} (${row.citation})`, href: row.sourceUrl, note }
}

/** A dated rule's primary source, from its row in compliance-deadlines.ts. */
export function deadlineSource(id: string, label?: string, note?: string): PageSource {
  const row = complianceDeadlines.find((d) => d.id === id)
  if (!row) throw new Error(`sources: no deadline "${id}" in compliance-deadlines.ts`)
  return { label: label ?? row.sourceLabel, href: row.sourceUrl, note }
}

/** A case or enforcement action, matched on part of its name in keyRulings (lawsuit-statistics.ts). */
export function rulingSource(nameIncludes: string, label?: string, note?: string): PageSource {
  const row = keyRulings.find((r) => r.caseName.includes(nameIncludes))
  if (!row) throw new Error(`sources: no key ruling matching "${nameIncludes}" in lawsuit-statistics.ts`)
  if (!row.sourceUrl) throw new Error(`sources: key ruling "${row.caseName}" has no sourceUrl`)
  return { label: label ?? row.caseName, href: row.sourceUrl, note }
}

/** A page on this site that holds the data or the fuller treatment. */
export function siteSource(route: string, label: string, note?: string): PageSource {
  if (!route.startsWith("/")) throw new Error(`sources: "${route}" is not a path on this site`)
  return { label, href: route, note }
}

/** Sources that several pages share. Every URL is read from a data file. */
export const SHARED_SOURCES = {
  // lib/title-ii/data.ts
  titleIIRule: { label: "28 CFR part 35, subpart H: the ADA Title II web rule (eCFR)", href: TITLE_II_SOURCES.subpartH },
  titleIIDates: { label: "28 CFR 35.200: requirements and compliance dates (eCFR)", href: TITLE_II_SOURCES.s35200 },
  titleIIExceptions: { label: "28 CFR 35.201: exceptions (eCFR)", href: TITLE_II_SOURCES.s35201 },
  titleIIInterimRule: {
    label: "DOJ interim final rule extending the Title II compliance dates, 91 FR 20902 (Federal Register, 20 April 2026)",
    href: TITLE_II_SOURCES.ifr,
  },
  titleIIFactSheet: { label: "DOJ fact sheet on the 2024 Title II web rule (ADA.gov)", href: TITLE_II_SOURCES.factSheet },
  titleIISmallEntityGuide: { label: "DOJ small entity compliance guide (ADA.gov)", href: TITLE_II_SOURCES.smallEntityGuide },
  hhsInterimRule: {
    label: "HHS interim final rule extending the Section 504 compliance dates, 91 FR 25496 (Federal Register, 11 May 2026)",
    href: TITLE_II_SOURCES.hhsIfr,
  },
  hhs8484: { label: "45 CFR 84.84: HHS Section 504 web and mobile requirements (eCFR)", href: TITLE_II_SOURCES.hhs8484 },
  nfbComplaint: {
    label: "Complaint, National Federation of the Blind v. Department of Justice, D. Md. No. 1:26-cv-02007 (21 May 2026)",
    href: TITLE_II_SOURCES.nfbComplaint,
  },
  dojUnifiedAgenda: { label: "DOJ regulatory agenda entry, RIN 1190-AA82 (Reginfo.gov)", href: TITLE_II_SOURCES.unifiedAgenda },
  wcag21: { label: "Web Content Accessibility Guidelines (WCAG) 2.1 (W3C)", href: TITLE_II_SOURCES.wcag21 },
  w3cStatements: { label: "W3C WAI, developing an accessibility statement", href: TITLE_II_SOURCES.w3cStatements },
  section508Buy: { label: "Section508.gov, buying accessible technology", href: TITLE_II_SOURCES.section508Buy },

  // lib/data/lawsuit-statistics.ts and lib/data/site-facts.ts
  seyfarth2025: { label: "Seyfarth Shaw, federal website accessibility lawsuit filings in 2025", href: SEYFARTH_2025_URL },
  usableNetMidYear2026: { label: USABLENET_2026_PROJECTION.sourceLabel, href: USABLENET_2026_PROJECTION.sourceUrl },
  dequeCoverageStudy: { label: AUTOMATED_COVERAGE.dequeLabel, href: AUTOMATED_COVERAGE.dequeUrl },
  cdcDisabilityData: { label: US_DISABILITY.sourceName, href: US_DISABILITY.sourceUrl },

  // lib/data/en-301-549-citation.ts
  ndaIrelandEn301549: {
    label: EN_301_549_V4_CITATION.expectedSourceLabel,
    href: EN_301_549_V4_CITATION.expectedSourceUrl,
  },

  // Pages on this site that hold the data
  lawsuitTracker: { label: "Accessibility lawsuit tracker (Accessibility.build)", href: "/research/accessibility-lawsuits" },
  lawsTracker: { label: "Global accessibility laws tracker (Accessibility.build)", href: "/research/accessibility-laws" },
  deadlinesCalendar: { label: "Compliance deadlines calendar (Accessibility.build)", href: "/compliance/deadlines" },
  titleIIHub: { label: "ADA Title II hub (Accessibility.build)", href: "/compliance/title-ii" },
  disabilityStatistics: { label: "Disability statistics, US prevalence by type (Accessibility.build)", href: US_DISABILITY.sourceRoute },
  toolsBenchmark: { label: "Accessibility testing tools benchmark (Accessibility.build)", href: AUTOMATED_COVERAGE.benchmarkRoute },
  auditCostGuide: { label: "Accessibility audit cost: published prices (Accessibility.build)", href: "/guides/accessibility-audit-cost" },
  screenReaderSurvey: { label: "Screen reader survey 2026 (Accessibility.build)", href: "/research/screen-reader-survey-2026" },
  eaaPenalties: { label: "EAA penalties register (Accessibility.build)", href: "/research/eaa-penalties" },
} as const satisfies Record<string, PageSource>
