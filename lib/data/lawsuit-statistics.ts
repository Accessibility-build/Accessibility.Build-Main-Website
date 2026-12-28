export interface LawsuitYearData {
  year: number
  totalFiled: number
  federalCourt: number
  demandLetters: number
  yearOverYearChange: number
}

export interface LawsuitIndustryData {
  industry: string
  percentage: number
  count: number
  trend: "up" | "down" | "stable"
  color: string
}

export interface SettlementData {
  category: string
  averageCost: number
  medianCost: number
  range: { min: number; max: number }
}

export interface KeyRuling {
  date: string
  caseName: string
  court: string
  summary: string
  significance: string
  outcome: "plaintiff" | "defendant" | "settled"
  type: "Court decision" | "Regulation" | "Settlement" | "Enforcement" | "Litigation"
  sourceUrl?: string
}

export interface StateData {
  state: string
  abbreviation: string
  count: number
  perCapita: number
}

// Seyfarth Shaw's 2025 federal filing review, the source of the lawsuitsByYear
// series below. Cited on /research/accessibility-lawsuits and its embed widget.
export const SEYFARTH_2025_URL =
  "https://www.adatitleiii.com/2026/03/federal-court-website-accessibility-lawsuit-filings-bounce-back-in-2025/"

// Federal-court website accessibility lawsuits (ADA Title III digital cases).
// Sources: Seyfarth Shaw ADA Title III tracker, UsableNet annual reports, PACER.
// Note: 2025's widely cited "5,000+" figure includes state-court filings (NY/CA mostly);
// the federalCourt column tracks federal filings only, per Seyfarth's published count.
export const lawsuitsByYear: LawsuitYearData[] = [
  { year: 2018, totalFiled: 2258, federalCourt: 2258, demandLetters: 0, yearOverYearChange: 177 },
  { year: 2019, totalFiled: 2256, federalCourt: 2256, demandLetters: 265, yearOverYearChange: -0.1 },
  { year: 2020, totalFiled: 2523, federalCourt: 2523, demandLetters: 0, yearOverYearChange: 14.0 },
  { year: 2021, totalFiled: 2895, federalCourt: 2895, demandLetters: 0, yearOverYearChange: 12.0 },
  { year: 2022, totalFiled: 3255, federalCourt: 3255, demandLetters: 1000, yearOverYearChange: 12.0 },
  { year: 2023, totalFiled: 2794, federalCourt: 2794, demandLetters: 1500, yearOverYearChange: -14.2 },
  { year: 2024, totalFiled: 2452, federalCourt: 2452, demandLetters: 1800, yearOverYearChange: -12.2 },
  { year: 2025, totalFiled: 3117, federalCourt: 3117, demandLetters: 1900, yearOverYearChange: 27.1 },
]

// Snapshot of the mid-2026 regulatory & litigation landscape — used for the post-chart callout.
// Verified against the DOJ Interim Final Rule (Apr 20, 2026), the HHS Section 504 rule, and
// the 2026 mid-year litigation reports (AudioEye 2026 Litigation Report, UsableNet 2026 trends).
// Re-verified September 16, 2026: Seyfarth's 2026 mid-year report (published September 9, 2026)
// counts 5,006 federal ADA Title III filings for H1 2026, but carries no website-accessibility
// breakout, so the federal website series above still ends at 2025. The DOJ comment-close date
// was corrected to June 22, 2026 against the Federal Register API (document 2026-07663). NFB
// challenge and Fashion Nova final approval both still pending; UsableNet projection unchanged.
// Re-verified October 14, 2026: no new Seyfarth post since September 9. UsableNet's monthly
// tracker reports 360 filings for September 2026 (federal plus NY and CA state courts) and a
// 2025 total of 4,928. NFB moved for summary judgment September 28, 2026; no ruling. Merrell v.
// Ralph Lauren: jury trial set for July 12, 2027 (Dkt 159); second amended complaint allowed
// October 7, 2026 (Dkt 167). FTC accessiBe entry re-dated to the April 22, 2025 final order.
// Re-verified October 28, 2026: still no Seyfarth post after September 9 and no UsableNet count
// after September. NFB v. DOJ has no ruling (latest docket entry is the September 28 motion), and
// Fashion Nova has been under submission since March 30. Merrell v. Ralph Lauren: amended complaints
// filed October 7 and October 16 (Dkt 168, 169), answered October 21 (Dkt 171).
// Re-verified November 14, 2026: UsableNet's tracker now reports October 2026 (431 filings, 97
// repeat defendants, 107 with a widget). NFB v. DOJ: the government moved for an extension of
// time to respond on November 12, 2026 (Dkt 17, per PacerMonitor); still no ruling. DOJ's Spring
// 2026 Unified Agenda (FR 2026-16606, RIN 1190-AA82) lists a proposed rule to reconsider parts of
// the 2024 Title II rule, timing to be determined; nothing pending at OIRA. Seyfarth's only post
// since September 9 (November 9, 2026) carries no filing figures. Fashion Nova: no final approval
// (docket last refreshed October 27). Merrell v. Ralph Lauren: no filing after Dkt 171.
// Re-verified December 12, 2026: UsableNet now reports November 2026 (405 filings, 76 repeat
// defendants, 120 with a widget); NFB v. DOJ Dkt 19 (extension motion) and Dkt 20 (opposition),
// both November 25, 2026, filers not named in the docket text, no ruling; no DOJ or HHS Federal
// Register document through December 12. Fashion Nova and Merrell unchanged (Merrell Dkt 172 is a
// discovery letter brief), so their "as of November 14" wording is kept.
// Re-verified November 28, 2026: NFB v. DOJ Dkt 18 (November 13, 2026) granted the government's
// extension motion; the new response date is not in the docket text, and there is still no ruling on
// the September 28 summary judgment motion. UsableNet still at October 2026; no new Seyfarth figures;
// no DOJ or HHS Federal Register document and nothing at OIRA. Fashion Nova and Merrell unchanged as far
// as the public dockets show, so their "as of November 14" wording is kept.
// Re-verified December 28, 2026: UsableNet's tracker now gives 424 filings for November 2026 under
// "Final Numbers" (405 on December 12; 76 repeat defendants, now labelled federal courts only, and
// 120 with a widget are unchanged; its by-state bars are New York 236, California 93, Florida 55,
// Illinois 25, others 15). Its FAQ and its 2025 blog post now put 2025 at 5,114 (3,210 in federal
// district courts in 13 states and Washington, D.C., plus 1,904 in New York and California state
// courts); the FAQ said 4,928 until at least November 8, 2026 (Wayback Machine copy). The tracker's
// monthly coverage sentence changed over the same period, from "state courts in New York and
// California, as well as federal courts" to "state courts in New York, California, and Florida, as
// well as select federal district courts", so November may not be like for like with October.
// NFB v. DOJ: Dkt 20 (November 25) is still the last entry on CourtListener, whose copy was last
// refreshed December 1, so a later order could be missing. Merrell: the entries after Dkt 171 run
// to Dkt 180 (December 22) and are discovery letter briefs, a referral to a magistrate judge for
// discovery, a status report and a December 14 deadlines entry whose text CourtListener does not
// show. No DOJ rule or proposed rule on Title II in the Federal Register since December 10; no
// Seyfarth post after December 11; the Fashion Nova settlement site mentions no final approval.
// The "as of December 11" and "as of November 14" wording in the items below is kept.
// proSeFederalShare2025 renamed proSeFederalGrowth2025: Seyfarth's 40% is year-on-year growth in
// federal pro se Title III filings, not a share of filings.
export const may2026RegulatorySnapshot = {
  asOfDate: "2026-12-28",
  items: [
    {
      label: "HHS Section 504 deadline extended to May 11, 2027",
      detail:
        "HHS extended the first Section 504 web and mobile-app compliance deadline by one year. Covered recipients with 15 or more employees now have until May 11, 2027. The comment period closed July 6, 2026. A May 2026 federal lawsuit challenges that extension (the NFB moved for summary judgment on September 28, 2026; the government asked for more time to respond on November 12, 2026, and the court granted that motion on November 13, 2026 (Dkt 18); a further extension motion and an opposition were filed on November 25, 2026, and there is no ruling yet), so covered organizations should track the rulemaking and litigation rather than treating the new date as settled indefinitely.",
      tone: "warning" as const,
    },
    {
      label: "DOJ Title II compliance — EXTENDED to 2027/2028",
      detail:
        "On April 20, 2026 the DOJ issued an Interim Final Rule pushing Phase 1 (entities ≥50,000 pop.) from April 24, 2026 to April 26, 2027, and Phase 2 (smaller entities, special districts) to April 26, 2028. WCAG 2.1 Level AA remains the standard. The public comment window closed June 22, 2026; as of December 11, 2026 no final rule has issued and the extension does not pause private Title III litigation. DOJ's Spring 2026 Unified Agenda also lists a possible proposed rule to reconsider whether parts of the 2024 rule could be made less burdensome, with its timing to be determined.",
      tone: "warning" as const,
    },
    {
      label: "2025 federal filings closed at 3,117",
      detail:
        "Seyfarth Shaw identified 3,117 federal website-accessibility lawsuits in 2025, 27% more than in 2024. Seyfarth's 2026 mid-year report, published September 9, 2026, counts 5,006 federal ADA Title III filings in the first half of 2026 against a four-year first-half average of 4,463. That count covers every Title III filing, not website cases specifically, and Seyfarth has still not broken out a mid-year website figure. This tracker therefore carries no 2026 website filing count, and 5,006 should not be read against the 3,117 above.",
      tone: "info" as const,
    },
    {
      label: "UsableNet projects roughly 6,000+ combined filings for 2026",
      detail:
        "UsableNet's mid-year 2026 report, based on combined federal and state filings recorded through June 14, projects approximately 6,176 lawsuits for 2026, with about 79% of cases against e-commerce companies and roughly 20% of sued companies running an accessibility widget or overlay. This is a projection from a combined dataset, not an observed federal count, and it is not comparable to the Seyfarth series above.",
      tone: "info" as const,
    },
    {
      label: "UsableNet counted 424 filings in November 2026",
      detail:
        "UsableNet's monthly tracker reports 424 new digital accessibility lawsuits for November 2026, a figure it labels final (it showed 405 when we checked on December 12, 2026). It published 431 for October and 360 for September. 76 federal-court defendants had been sued before, and 120 defendants were running a third-party accessibility widget when sued. The tracker now says it follows state courts in New York, California and Florida plus select federal district courts; in early November it named only New York and California state courts plus federal courts, so the months may not be counted the same way. It includes claims about websites, mobile apps and video, so this monthly figure belongs with UsableNet's 2025 total of 5,114 (3,210 in federal courts and 1,904 in New York and California state courts), not with the federal website series.",
      tone: "info" as const,
    },
    {
      label: "Federal and state datasets are not interchangeable",
      detail:
        "Industry reports use different search terms, court databases, date windows, and definitions of a filing. Federal-only counts should not be added to broader state-court datasets unless the source confirms that the scopes and deduplication rules align.",
      tone: "info" as const,
    },
  ],
}

// Industry breakdown — share of all 2025 digital accessibility lawsuits (federal + state).
// Source: UsableNet 2025 year-end report. Counts proportioned against the ~5,000 combined total.
export const lawsuitsByIndustry: LawsuitIndustryData[] = [
  { industry: "E-Commerce & Retail", percentage: 70.0, count: 3500, trend: "up", color: "#3b82f6" },
  { industry: "Food & Beverage", percentage: 21.0, count: 1050, trend: "up", color: "#10b981" },
  { industry: "Healthcare", percentage: 2.5, count: 125, trend: "up", color: "#06b6d4" },
  { industry: "Entertainment", percentage: 2.0, count: 100, trend: "down", color: "#8b5cf6" },
  { industry: "Travel & Hospitality", percentage: 1.5, count: 75, trend: "down", color: "#f59e0b" },
  { industry: "Banking & Finance", percentage: 1.2, count: 60, trend: "stable", color: "#ef4444" },
  { industry: "Education", percentage: 0.8, count: 40, trend: "stable", color: "#ec4899" },
  { industry: "Real Estate", percentage: 0.5, count: 25, trend: "stable", color: "#84cc16" },
  { industry: "Other", percentage: 0.5, count: 25, trend: "stable", color: "#6b7280" },
]

export const settlementData: SettlementData[] = [
  { category: "Demand Letter Settlement", averageCost: 5000, medianCost: 3500, range: { min: 1000, max: 25000 } },
  { category: "Out-of-Court Settlement", averageCost: 30000, medianCost: 18000, range: { min: 5000, max: 150000 } },
  { category: "Court Judgment", averageCost: 85000, medianCost: 55000, range: { min: 10000, max: 500000 } },
  { category: "Class Action Settlement", averageCost: 400000, medianCost: 225000, range: { min: 50000, max: 6000000 } },
  { category: "Legal Defense (No Damages)", averageCost: 30000, medianCost: 18000, range: { min: 5000, max: 125000 } },
]

export const keyRulings: KeyRuling[] = [
  {
    date: "2026-07-09",
    caseName: "Merrell v. Ralph Lauren: Nationwide ADA Injunctive Class Certified",
    court: "U.S. District Court, N.D. Cal. (No. 4:23-cv-06669)",
    summary: "Judge Haywood S. Gilliam, Jr. granted class certification in part, certifying a nationwide Rule 23(b)(2) injunctive class of legally blind people who tried to use ralphlauren.com with screen-reading software, reasoning that a single injunction ordering the site into ADA compliance would provide relief to every class member. A California Unruh Act damages class was denied. Per the docket, the parties stipulated to private ADR in August 2026. An amended scheduling order (Dkt 159, August 14, 2026) sets a seven-day jury trial for July 12, 2027. On October 7, 2026 the court granted leave to file a second amended complaint (Dkt 167); amended complaints followed on October 7 and October 16 (Dkt 168, 169), and Ralph Lauren answered on October 21, 2026 (Dkt 171).",
    significance: "One of the first nationwide injunctive classes certified in a website accessibility case. Class treatment raises the stakes well beyond the single-plaintiff, quick-settlement pattern that dominates these filings.",
    outcome: "plaintiff",
    type: "Court decision",
    sourceUrl: "https://convergeaccessibility.com/2026/08/03/legal-update-july-2026/",
  },
  {
    date: "2026-05-21",
    caseName: "NFB challenges DOJ and HHS deadline extensions",
    court: "U.S. District Court for the District of Maryland",
    summary: "The National Federation of the Blind filed suit challenging the interim final rules that extended the first DOJ Title II and HHS Section 504 web-accessibility deadlines by one year. The complaint asks the court to set the extensions aside under the Administrative Procedure Act. The case is No. 1:26-cv-02007 before Judge Richard D. Bennett. The NFB moved for summary judgment on September 28, 2026, and on November 12, 2026 the government moved for an extension of time to file its response, and the court granted that motion on November 13, 2026 (Dkt 18). A further extension motion and an opposition were filed on November 25, 2026 (Dkt 19 and 20); as of December 11, 2026 there is no ruling.",
    significance: "The operative dates are extended, but the litigation means covered organizations should monitor the case and continue remediation rather than treating the delay as a permanent change.",
    outcome: "plaintiff",
    type: "Litigation",
    sourceUrl: "https://www.adatitleiii.com/2026/06/national-federation-of-the-blind-challenges-last-minute-deadline-extensions-for-website-and-mobile-app-accessibility/",
  },
  {
    date: "2025-07-11",
    caseName: "Alcazar v. Fashion Nova — $5.15M Proposed Class Settlement",
    court: "U.S. District Court, N.D. Cal. (No. 4:20-cv-01434)",
    summary: "Fashion Nova agreed to a proposed $5.15 million class settlement concerning claims that its website was inaccessible to blind shoppers using screen readers. The proposal includes injunctive relief and potential payments of up to $4,000 for eligible California class members. Fashion Nova denies wrongdoing, and the agreement is not an admission of liability. The DOJ filed a statement of interest opposing the deal in February 2026, and after a March 30, 2026 evidentiary hearing the matter remains under review, with no final approval reported as of November 14, 2026.",
    significance: "The proposed amount is one of the largest publicly reported resolutions involving website accessibility. Because court approval has been contested, it should be described as a proposed settlement rather than a final judgment or paid award.",
    outcome: "settled",
    type: "Settlement",
    sourceUrl: "https://www.fashionnovaaccessibilitysettlement.com/",
  },
  {
    date: "2026-04-20",
    caseName: "DOJ Interim Final Rule Extends Title II Web Compliance",
    court: "Department of Justice",
    summary: "The DOJ issued an Interim Final Rule extending the Title II web/mobile compliance deadlines by one year. State and local governments serving 50,000 or more residents now have until April 26, 2027; smaller entities and special districts have until April 26, 2028. WCAG 2.1 AA remains the technical standard.",
    significance: "Removes the immediate enforcement cliff for public entities, but private-sector courts continue to cite the underlying rule as persuasive authority on what 'accessible' means under Title III",
    outcome: "defendant",
    type: "Regulation",
    sourceUrl: "https://www.adatitleiii.com/2026/04/doj-extends-ada-title-ii-website-accessibility-deadlines-for-governmental-entities-but-litigation-and-compliance-risks-remain/",
  },
  {
    date: "2025-06-28",
    caseName: "European Accessibility Act Enforcement Begins",
    court: "EU Member States",
    summary: "The European Accessibility Act (EAA) compliance deadline of June 28, 2025 took effect, requiring e-commerce, banking, transport, and digital products serving EU consumers to meet EN 301 549 (which incorporates WCAG 2.1 AA). U.S. companies with EU customers now face dual U.S./EU exposure",
    significance: "Expanded global accessibility liability for U.S. firms and increased the business case for proactive WCAG conformance",
    outcome: "plaintiff",
    type: "Regulation",
    sourceUrl: "https://commission.europa.eu/strategy-and-policy/policies/justice-and-fundamental-rights/disability/union-equality-strategy-rights-persons-disabilities-2021-2030/european-accessibility-act_en",
  },
  {
    date: "2025-04-22",
    caseName: "FTC final order against accessiBe",
    court: "Federal Trade Commission",
    summary: "The FTC finalized its order requiring overlay vendor accessiBe to pay $1 million over claims that its AI tool could make any website WCAG compliant, and over reviews presented as independent. The order was proposed on January 3, 2025 and approved on April 22, 2025.",
    significance: "Undermines the overlay-as-compliance defense and validates lawsuit claims against widget-reliant sites",
    outcome: "plaintiff",
    type: "Enforcement",
    sourceUrl: "https://www.ftc.gov/news-events/news/press-releases/2025/04/ftc-approves-final-order-requiring-accessibe-pay-1-million",
  },
  {
    date: "2024-06-28",
    caseName: "Loper Bright v. Raimondo",
    court: "Supreme Court",
    summary: "Overturned Chevron deference, potentially affecting how courts interpret ADA digital requirements without explicit agency rulemaking",
    significance: "May require Congress to explicitly address website accessibility in legislation",
    outcome: "plaintiff",
    type: "Court decision",
  },
  {
    date: "2019-10-07",
    caseName: "Domino's Pizza v. Robles",
    court: "Supreme Court (Cert Denied)",
    summary: "Supreme Court declined to hear Domino's appeal, letting stand the 9th Circuit ruling that the ADA applies to its website and app",
    significance: "A denial of certiorari sets no precedent of its own; it left the 9th Circuit nexus holding in force",
    outcome: "plaintiff",
    type: "Court decision",
  },
  {
    date: "2021-04-07",
    caseName: "Gil v. Winn-Dixie",
    court: "11th Circuit (Vacated)",
    summary: "A panel held Winn-Dixie's website was not a place of public accommodation, then the court vacated that opinion as moot on December 28, 2021",
    significance: "Because the opinion was vacated it binds no one; the 11th Circuit has no controlling website-accessibility holding",
    outcome: "defendant",
    type: "Court decision",
  },
  {
    date: "2019-01-15",
    caseName: "Robles v. Domino's Pizza",
    court: "9th Circuit",
    summary: "Ruled that the ADA applies to Domino's website and mobile app",
    significance: "Major precedent affirming web accessibility requirements under ADA",
    outcome: "plaintiff",
    type: "Court decision",
  },
]

// Top states by 2025 federal court website-accessibility filings.
// Source: Seyfarth Shaw / adatitleiii.com 2025 year-end review (federal-court only).
// California's count collapsed because state-court rulings closed off ADA coverage for online-only
// businesses, pushing plaintiffs to file in NY/FL/IL federal courts instead.
export const topStates: StateData[] = [
  { state: "New York", abbreviation: "NY", count: 1021, perCapita: 5.2 },
  { state: "Florida", abbreviation: "FL", count: 961, perCapita: 4.3 },
  { state: "Illinois", abbreviation: "IL", count: 585, perCapita: 4.7 },
  { state: "Minnesota", abbreviation: "MN", count: 162, perCapita: 2.8 },
  { state: "Pennsylvania", abbreviation: "PA", count: 137, perCapita: 1.1 },
  { state: "Missouri", abbreviation: "MO", count: 86, perCapita: 1.4 },
  { state: "Massachusetts", abbreviation: "MA", count: 57, perCapita: 0.8 },
  { state: "Wisconsin", abbreviation: "WI", count: 47, perCapita: 0.8 },
  { state: "Indiana", abbreviation: "IN", count: 34, perCapita: 0.5 },
  { state: "New Jersey", abbreviation: "NJ", count: 22, perCapita: 0.2 },
  { state: "California", abbreviation: "CA", count: 4, perCapita: 0.01 },
]

export const lawsuitSummary = {
  // Cumulative 2018-2025 federal-court website accessibility filings (sum of lawsuitsByYear).
  totalLawsuitsFiled: 21550,
  latestYearTotal: 3117,
  yearOverYearChange: 27.1,
  // Combined federal + NY/CA state-court filings reported by UsableNet for 2025 (its tracker FAQ,
  // checked December 28, 2026): 3,210 in federal district courts in 13 states and Washington, D.C.,
  // plus 1,904 in New York and California state courts. UsableNet restated this: the same FAQ said
  // 4,928 when checked on October 14, 2026, and before that this file rounded it to 5,000.
  combinedFederalStateTotal2025: 5114,
  averageSettlement: 30000,
  mostTargetedIndustry: "E-Commerce & Retail",
  mostTargetedIndustryShare: 70,
  topState: "New York",
  averageLegalDefenseCost: 30000,
  demandLettersGrowth: 22,
  // Litigation-economics signals from Seyfarth & UsableNet 2025 reports.
  // Seyfarth: federal pro se ADA Title III filings grew about 40% in 2025 over 2024 (monthly
  // averages). This is growth, not a share of all filings.
  proSeFederalGrowth2025: 40,
  repeatDefendants2025: 1427,
  // Additional 2025 litigation-economics signals from industry reports.
  // Proposed settlement only: no final court approval as of November 14, 2026, and the DOJ opposed it.
  largestSettlement2025: 5150000,
  largestSettlementDefendant: "Fashion Nova",
  largestSettlementStatus: "Proposed class settlement, not approved by the court as of November 14, 2026",
  companiesOver25MRevenueShare2025: 36,
  top500EcommerceSuedShare: 35.8,
  alreadyHadAccessibilitySolutionShare: 38.5,
  interiorPageCitationShare: 64,
  repeatDefendantFederalShare2025: 46,
}
