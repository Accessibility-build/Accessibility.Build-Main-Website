// One source for the numbers that used to disagree from page to page.
//
// Rules for this file:
// - Nothing here is typed from memory. Each constant is derived from a data file
//   in lib/data, or copied from one named page that cites its own source, and the
//   comment above it says which.
// - When the underlying study or page is restamped, change it there first and
//   then here, in the same commit.
// - Pages should print these values (or the ready-made sentences) instead of
//   retyping the number.
// - Keep this file light: client components may import it. The screen reader
//   survey figures live in ./screen-reader-facts.ts because that JSON is large.
// - No em or en dashes in any string.

import disabilityStatistics from "./disability-statistics.json"
import { lawsuitsByYear, lawsuitSummary, SEYFARTH_2025_URL } from "./lawsuit-statistics"

const usd = (n: number) => `$${n.toLocaleString("en-US")}`

/* ------------------------------------------------------------------ */
/* Accessibility audit prices                                          */
/* ------------------------------------------------------------------ */

// Source: /guides/accessibility-audit-cost, which lists each vendor's published
// price with a link and the date it was read (AudioEye: $1,500 to $5,500 and
// about $175 per page; DigitalA11Y: $1,500 to $5,000; Accessible.org: $100 to
// $250 per page). These are US vendor-published ranges, not quotes.
// The site's own fixed prices are NOT repeated here: read them from
// serviceStartingPrices.audits in lib/service-pricing.ts.
export const AUDIT_MARKET_PRICE = {
  smallSiteLowUsd: 1500,
  smallSiteHighUsd: 5500,
  perPageLowUsd: 100,
  perPageHighUsd: 250,
  enterpriseFromUsd: 50000,
  /** "$1,500 to $5,500" */
  smallSiteRange: `${usd(1500)} to ${usd(5500)}`,
  /** "$100 to $250" */
  perPageRange: `${usd(100)} to ${usd(250)}`,
  /** "$50,000 or more" */
  enterprise: `${usd(50000)} or more`,
  sourceRoute: "/guides/accessibility-audit-cost",
  sourceLabel: "Accessibility audit cost: published prices and ranges",
  /** One sentence that can stand alone in a FAQ answer. */
  sentence: `Published US prices put a website accessibility audit at roughly ${usd(1500)} to ${usd(5500)} for a small business site, about ${usd(100)} to ${usd(250)} per page, and ${usd(50000)} or more for large enterprise work.`,
} as const

/* ------------------------------------------------------------------ */
/* US disability prevalence                                            */
/* ------------------------------------------------------------------ */

// Source: lib/data/disability-statistics.json (CDC Disability and Health Data
// System, BRFSS 2022, age-adjusted, adults 18 and over), shown on
// /research/disability-statistics. Derived, so it follows the dataset.
const anyDisability = disabilityStatistics.types.find((t) => t.id === "any")

if (!anyDisability) {
  throw new Error('site-facts: lib/data/disability-statistics.json has no "any" row')
}

const disabilityAdultsMillions = (anyDisability.adults / 1_000_000).toFixed(1)

export const US_DISABILITY = {
  /** 28.7 */
  percent: anyDisability.prevalence,
  /** "28.7%" */
  percentLabel: `${anyDisability.prevalence}%`,
  /** 73434428 */
  adults: anyDisability.adults,
  /** "73.4 million" */
  adultsLabel: `${disabilityAdultsMillions} million`,
  dataYear: disabilityStatistics.dataYear,
  sourceName: disabilityStatistics.source.name,
  sourceUrl: disabilityStatistics.source.url,
  sourceRoute: "/research/disability-statistics",
  sourceLabel: "Disability statistics: US prevalence by type",
  /** One sentence that can stand alone. */
  sentence: `${anyDisability.prevalence}% of US adults, about ${disabilityAdultsMillions} million people, reported a disability in ${disabilityStatistics.dataYear} (CDC Disability and Health Data System).`,
} as const

/* ------------------------------------------------------------------ */
/* What automated testing finds                                        */
/* ------------------------------------------------------------------ */

// Source 1: /research/accessibility-testing-tools-benchmark. Four checkers
// (axe-core, Lighthouse, HTML_CodeSniffer via Pa11y, IBM Equal Access) were run
// on one page seeded with thirty known WCAG defects. The best found 19 and the
// weakest 12, and five were found by none. 12 of 30 is 40%, 19 of 30 is 63%,
// 5 of 30 is 17%. This is a share of seeded defects on one fixture, not a
// share of issues on real sites.
// Source 2: Deque's 2021 study, as cited on /guides/accessibility-testing-ci-cd:
// axe covered 57% of issues BY VOLUME across more than 2,000 audits, and those
// issues fell under only 16 of 50 success criteria. "By volume" matters: the
// failures automation finds are the most numerous ones, so a volume share is
// much higher than a share of criteria.
export const AUTOMATED_COVERAGE = {
  benchmarkLowPercent: 40,
  benchmarkHighPercent: 63,
  /** "40% to 63%" */
  benchmarkRange: "40% to 63%",
  benchmarkSeededDefects: 30,
  benchmarkFoundByNonePercent: 17,
  benchmarkRoute: "/research/accessibility-testing-tools-benchmark",
  benchmarkLabel: "Accessibility testing tools benchmark",
  dequeByVolumePercent: 57,
  dequeCriteriaCovered: 16,
  dequeCriteriaTotal: 50,
  dequeUrl: "https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues/",
  dequeLabel: "Deque, automated testing study (2021)",
  /** Short form for a list item or table cell. */
  short: "40% to 63% of seeded defects in our four-tool benchmark, depending on the tool",
  /** One sentence that can stand alone in a FAQ answer. */
  sentence:
    "In our benchmark of four automated checkers on a page seeded with thirty known WCAG defects, each tool found between 40% and 63% of them and 17% were found by none.",
  /** The caveat that has to travel with any volume figure. */
  byVolumeCaveat:
    "Deque's 2021 study found axe covered 57% of issues by volume across more than 2,000 audits, but those issues fell under only 16 of 50 success criteria, so a clean automated scan says little about the criteria that need human judgement.",
} as const

/* ------------------------------------------------------------------ */
/* US website accessibility lawsuits                                   */
/* ------------------------------------------------------------------ */

// Source: lib/data/lawsuit-statistics.ts (Seyfarth Shaw's federal series), shown
// on /research/accessibility-lawsuits. Derived from the latest row.
const latestFederalYear = lawsuitsByYear[lawsuitsByYear.length - 1]

export const FEDERAL_WEBSITE_LAWSUITS = {
  year: latestFederalYear.year,
  /** 3117 */
  count: latestFederalYear.federalCourt,
  /** "3,117" */
  countLabel: latestFederalYear.federalCourt.toLocaleString("en-US"),
  /** 27 */
  changePercent: Math.round(latestFederalYear.yearOverYearChange),
  sourceUrl: SEYFARTH_2025_URL,
  sourceLabel: "Seyfarth Shaw, 2025 federal website accessibility filings",
  sourceRoute: "/research/accessibility-lawsuits",
  /** UsableNet's combined federal plus New York and California state count for the same year. */
  combinedFederalStateLabel: lawsuitSummary.combinedFederalStateTotal2025.toLocaleString("en-US"),
  /**
   * Seyfarth: federal pro se ADA Title III filings grew about 40% in 2025 over
   * 2024. Growth, not a share of filings.
   */
  proSeGrowthPercent: lawsuitSummary.proSeFederalGrowth2025,
} as const

// Source: may2026RegulatorySnapshot in lib/data/lawsuit-statistics.ts (the item
// "UsableNet projects roughly 6,000+ combined filings for 2026"). It is the only
// 2026 projection the tracker holds. It is a projection from combined federal
// and state filings recorded through June 14, 2026, and it is not comparable to
// the Seyfarth federal series above. Keep the figure in step with that item.
export const USABLENET_2026_PROJECTION = {
  combinedFilings: 6176,
  combinedFilingsLabel: "6,176",
  basis: "combined federal and state filings recorded through June 14, 2026",
  sourceUrl: "https://info.usablenet.com/2026-midyear-report",
  sourceLabel: "UsableNet, 2026 mid-year report",
  sentence:
    "UsableNet's mid-year 2026 report projects about 6,176 digital accessibility lawsuits for 2026, counting federal and state courts together. It is a projection, and it cannot be compared with Seyfarth Shaw's federal-only count.",
} as const
