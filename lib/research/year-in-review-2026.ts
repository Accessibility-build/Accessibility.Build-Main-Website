// Selectors for /research/accessibility-2026-year-in-review.
//
// The page restates what this site measured and recorded in 2026. Nothing is
// measured here and no figure is typed here: every number is read from the data
// file behind the study page it is credited to, through the same field or the
// same arithmetic that study page uses, so the two cannot disagree. When a study
// is corrected in its data file, this page changes with it.
//
// Rules for editing:
// - No literal figures, dates or versions in the strings below. Interpolate them.
// - A study block uses the accessor its study page uses. The comment above each
//   block names the page and the expression.
// - The timeline takes its dates and labels from the dated files. It leaves out
//   rows the deadlines file marks as unverified or expected, and the rows named
//   in NOT_REREAD, whose source could not be opened when this page was built.
// - Server components only: this module imports several large JSON files.
// - No em or en dashes in any string.

import fortune from "@/lib/data/fortune-100-homepages-2026.json"
import govPdf from "@/lib/data/government-pdf-accessibility-2026.json"
import euRetail from "@/lib/data/wcag-2-2-eu-retail-2026.json"
import sebi from "@/lib/data/sebi-digital-accessibility-2026.json"
import statements from "@/lib/data/accessibility-statements-2026.json"
import agent from "@/lib/data/agent-readiness-2026.json"
import wad from "@/lib/data/wad-monitoring-2022-2024.json"
import penalties from "@/lib/data/eaa-penalties.json"
import section508 from "@/lib/data/section-508-assessment.json"
import eaa from "@/lib/data/european-accessibility-act.json"
import snapshot from "@/lib/data/accessibility-snapshot.json"
import benchmarkRun from "@/public/benchmarks/tool-benchmark-results-2026-10.json"
import { AUTOMATED_COVERAGE, FEDERAL_WEBSITE_LAWSUITS } from "@/lib/data/site-facts"
import { PRIMARY_SCREEN_READER } from "@/lib/data/screen-reader-facts"
import { WEBAIM_LICENCE } from "@/lib/data/webaim-licence"
import {
  complianceDeadlines,
  getSortedDeadlines,
  DEADLINES_REVIEWED_ON,
  type ComplianceDeadline,
} from "@/lib/data/compliance-deadlines"
import {
  EN_301_549_V4_CITATION,
  EN_301_549_V4_CITATION_EFFECT,
  EN_301_549_V4_CITATION_SENTENCE,
} from "@/lib/data/en-301-549-citation"
import { DATES as TITLE_II_DATES, RULE_STATUS, TITLE_II_REVIEWED_ON, TITLE_II_ROUTE } from "@/lib/title-ii/data"
import { keyRulings, lawsuitSummary } from "@/lib/data/lawsuit-statistics"
import { accessibilityLaws, lawsSummary } from "@/lib/data/accessibility-laws"
import { caseStudies } from "@/lib/case-studies"
import { correctionsLog } from "@/lib/data/corrections-log"

/** The calendar year this page reviews, as the prefix of an ISO date. */
export const REVIEW_YEAR = "2026"
/** The year the last section looks ahead to. */
export const NEXT_YEAR = "2027"

export const YEAR_IN_REVIEW_ROUTE = "/research/accessibility-2026-year-in-review"

/** First publication date of the page. */
export const PUBLISHED_ISO = "2026-12-30"

/**
 * The day the sources behind the timeline and the dated rows for next year
 * were opened again, one by one. The record is the facts ledger kept with the
 * build notes for this page.
 */
export const SOURCES_REREAD_ISO = "2026-12-28"

/* ------------------------------------------------------------------ */
/* Formatting                                                          */
/* ------------------------------------------------------------------ */

/** "14 November 2026" */
export function longDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

const us = (n: number) => n.toLocaleString("en-US")
const gb = (n: number) => n.toLocaleString("en-GB")
/** The same helper the measurement pages use: the stored value with a percent sign. */
const pct = (n: number | null | undefined) => (n === null || n === undefined ? "n/a" : `${n}%`)
/** The helper /research/ai-agent-readiness uses: a share rounded to a whole percent. */
const share = (n: number, d: number) => (d ? `${Math.round((100 * n) / d)}%` : "n/a")

function list(items: string[]): string {
  if (items.length <= 1) return items.join("")
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`
}

/* ------------------------------------------------------------------ */
/* Studies                                                             */
/* ------------------------------------------------------------------ */

export interface StudyFigure {
  value: string
  label: string
}

export interface StudyBlock {
  id: string
  route: string
  /** Name of the study, as a reader would recognise it. */
  title: string
  /** What sort of work it is: a measurement, a compilation, an analysis or a register. */
  kind: string
  /** "Measured", "Compiled", "Last run" and so on. */
  dateLabel: string
  dateIso: string
  /** A second dated fact about the study, where it has one. */
  dateNote?: string
  sample: string
  method: string
  figures: StudyFigure[]
  /** The single figure this study contributes to the key facts block. */
  keyFact: StudyFigure
}

// --- /research/fortune-100-accessibility-2026 -------------------------
// Page: axeClean = data.automated.zeroViolations, cleanBoth = data.leaders.length,
// hiddenByScan = axeClean - cleanBoth, m.failedAtLeastOne.
const f100AxeClean = fortune.automated.zeroViolations
const f100CleanBoth = fortune.leaders.length
const f100HiddenByScan = f100AxeClean - f100CleanBoth

const fortuneStudy: StudyBlock = {
  id: "fortune-100",
  route: "/research/fortune-100-accessibility-2026",
  title: "Fortune 100 homepages",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: fortune.measuredOn,
  dateNote: `Every finding named in the study was confirmed on the live site on ${longDate(fortune.recheckedOn)}.`,
  sample: `One homepage for each of the ${fortune.homepages} largest companies on the ${REVIEW_YEAR} Fortune 500 list.`,
  method: `axe-core ${fortune.axeVersion} on the WCAG A and AA rules, then scripted and manual checks of keyboard focus, reflow, page structure, alt text quality and overlay scripts. No screen reader testing.`,
  figures: [
    { value: `${f100AxeClean} of ${fortune.homepages}`, label: "homepages had zero axe-core violations" },
    { value: String(f100CleanBoth), label: "passed both the automated scan and every manual check" },
    {
      value: `${f100HiddenByScan} of ${f100AxeClean}`,
      label: "axe-clean homepages still failed at least one manual check",
    },
    { value: String(fortune.manual.failedAtLeastOne), label: "homepages failed at least one manual check" },
  ],
  keyFact: {
    value: `${f100CleanBoth} of ${fortune.homepages}`,
    label: `Fortune 100 homepages passed both an axe-core scan and every manual check. ${f100AxeClean} had zero automated violations.`,
  },
}

// --- /research/government-pdf-accessibility-2026 ----------------------
// Page: o = data.overall, pct(o.tagged), pct(o.allFour), pct(o.title),
// fmt(o.documents) with en-US grouping, inc = data.governments.included.
const pdfOverall = govPdf.overall

const govPdfStudy: StudyBlock = {
  id: "government-pdfs",
  route: "/research/government-pdf-accessibility-2026",
  title: "US state and local government PDFs",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: govPdf.measuredOn,
  sample: `${us(pdfOverall.documents)} PDFs from the websites of ${govPdf.governments.included} US state, city and county governments, up to ${govPdf.perGovernmentSample} drawn at random for each.`,
  method:
    "Files were taken from Common Crawl archives, so no government server was contacted. Each was checked for tags, a document language, a meaningful title and extractable text, and against veraPDF's PDF/UA-1 machine checks. These are automated signals, not legal findings about any government.",
  figures: [
    { value: pct(pdfOverall.tagged), label: "of the PDFs are tagged" },
    {
      value: pct(pdfOverall.allFour),
      label: "pass all four basic checks: tagged, language set, a real title and text that can be read out",
    },
    { value: pct(pdfOverall.title), label: "have a meaningful title" },
  ],
  keyFact: {
    value: pct(pdfOverall.allFour),
    label: `of ${us(pdfOverall.documents)} PDFs from ${govPdf.governments.included} US state, city and county governments pass four basic machine checks. ${pct(pdfOverall.tagged)} are tagged.`,
  },
}

// --- /research/wcag-2-2-eu-retail-2026 --------------------------------
// Page: o = data.overall, anyNew = data.anyNewCriterion, pct(anyNew.share),
// pct(o.targetSize), pct(o.focusHidden), `${o.pasteBlocked} of ${o.loginMeasured}`.
const retail = euRetail.overall
const retailAnyNew = euRetail.anyNewCriterion
const retailMarkets = Object.keys(euRetail.byGroup).map((name) => (name === "Netherlands" ? "the Netherlands" : name))

const euRetailStudy: StudyBlock = {
  id: "eu-retail-wcag-2-2",
  route: "/research/wcag-2-2-eu-retail-2026",
  title: "WCAG 2.2 and EU online retailers",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: euRetail.measuredOn,
  sample: `${retail.measurable} of the most-visited online shops in ${list(retailMarkets)}, chosen by walking the Tranco list of ${longDate(euRetail.frame.date)} in rank order on each country's own domain. Shops that refused automated browsers were skipped.`,
  method: `axe-core ${euRetail.axeVersion} on the home page and, where we found them, a category page and a login page, with a keyboard pass for focus hidden behind sticky content and a paste check on login fields. Only the new WCAG 2.2 criteria a machine can check were tested; the others need a person.`,
  figures: [
    {
      value: pct(retailAnyNew.share),
      label: "of shops fail at least one of the WCAG 2.2 criteria tested (2.4.11, 2.5.8 or 3.3.8)",
    },
    { value: pct(retail.targetSize), label: "have click or tap targets that are too small or crowded (2.5.8)" },
    { value: pct(retail.focusHidden), label: "let sticky content completely hide a focused control (2.4.11)" },
    {
      value: `${retail.pasteBlocked} of ${retail.loginMeasured}`,
      label: "login pages we could test block pasting into the password or email field (3.3.8)",
    },
  ],
  keyFact: {
    value: pct(retailAnyNew.share),
    label: `of ${retail.measurable} of the most-visited online shops in ${list(retailMarkets)} fail at least one of the WCAG 2.2 criteria we could test by machine.`,
  },
}

// --- /research/sebi-digital-accessibility-2026 ------------------------
// Page: o = data.overall, pct(o.homeAnyFailure21), pct(o.contrast),
// `${o.a11yLinkCount} of ${o.measurable}`, pct(o.focusHidden).
const sebiOverall = sebi.overall

const sebiStudy: StudyBlock = {
  id: "sebi",
  route: "/research/sebi-digital-accessibility-2026",
  title: "SEBI-regulated websites in India",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: sebi.measuredOn,
  dateNote: `SEBI's date for appointing an auditor, completing the audit and fixing what it finds is ${longDate(sebi.deadline)}.`,
  sample: `${sebiOverall.organisations} SEBI-regulated entities: asset management companies, stock brokers, stock exchanges, clearing corporations, depositories and registrars. ${sebiOverall.measurable} could be measured.`,
  method: `axe-core ${sebi.axeVersion} on the home page and, where we found them, the public login and account-opening pages, with a keyboard pass and a paste check on login fields. Automated checks find only part of what a full audit covers.`,
  figures: [
    { value: pct(sebiOverall.homeAnyFailure21), label: "of home pages fail at least one automated WCAG 2.1 check" },
    { value: pct(sebiOverall.contrast), label: "have text with too little contrast, the most common failure" },
    {
      value: `${sebiOverall.a11yLinkCount} of ${sebiOverall.measurable}`,
      label: "home pages link to anything about accessibility, such as a statement or a grievance channel",
    },
    {
      value: pct(sebiOverall.focusHidden),
      label: "let a sticky header, footer or chat button completely hide a focused link or button",
    },
  ],
  keyFact: {
    value: pct(sebiOverall.homeAnyFailure21),
    label: `of ${sebiOverall.measurable} measured home pages of SEBI-regulated entities in India fail at least one automated WCAG 2.1 check.`,
  },
}

// --- /research/accessibility-statements-2026 --------------------------
// Page: c = data.groups.councils, `${c.statementFoundPct}%`,
// `${c.fullyCompliantPctOfFound}%`, `${c.mandatoryFailures[0].pctOfFound}%`.
// Only the UK council sample is restated here.
const councils = statements.groups.councils
const mostMissed = councils.mandatoryFailures[0]

const statementsStudy: StudyBlock = {
  id: "accessibility-statements",
  route: "/research/accessibility-statements-2026",
  title: "Accessibility statements of UK councils",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: statements.measuredOn,
  sample: `${us(councils.checked)} UK local authority home pages.`,
  method:
    "Our accessibility statement checker followed footer links and common paths to find each statement, then tested its text for every element the Public Sector Bodies Accessibility Regulations 2018 require. A hub or help page is not counted as a statement. The score measures completeness, not whether the statement is true.",
  figures: [
    { value: `${councils.statementFoundPct}%`, label: "of councils have a findable accessibility statement" },
    {
      value: `${councils.fullyCompliantPctOfFound}%`,
      label: "of the statements found carry every mandatory element",
    },
    ...(mostMissed
      ? [
          {
            value: `${mostMissed.pctOfFound}%`,
            label: `of the statements found omit the most-missed element: ${mostMissed.label}`,
          },
        ]
      : []),
  ],
  keyFact: {
    value: `${councils.statementFoundPct}%`,
    label: `of ${us(councils.checked)} UK councils have a findable accessibility statement, and ${councils.fullyCompliantPctOfFound}% of the statements found carry every mandatory element.`,
  },
}

// --- /research/ai-agent-readiness -------------------------------------
// Page: measured = f.measured + c.measured, pct(bothUnnamed, measured),
// `${((100 * bothUnnamedControls) / bothControls).toFixed(1)}%`,
// `${f.sitesWithUnnamedControlPct}%` against `${c.sitesWithUnnamedControlPct}%`.
const agentFtse = agent.groups.ftse100
const agentCouncils = agent.groups.councils
const agentMeasured = agentFtse.measured + agentCouncils.measured
const agentBothUnnamed = agentFtse.sitesWithUnnamedControl + agentCouncils.sitesWithUnnamedControl
const agentBothControls = agentFtse.controls + agentCouncils.controls
const agentBothUnnamedControls = agentFtse.controlsUnnamed + agentCouncils.controlsUnnamed
const agentLastCorrection = agent.corrections[agent.corrections.length - 1]

const agentStudy: StudyBlock = {
  id: "ai-agent-readiness",
  route: "/research/ai-agent-readiness",
  title: "AI agent readiness of home pages",
  kind: "Original measurement",
  dateLabel: "Measured",
  dateIso: agent.measuredOn,
  dateNote: agentLastCorrection
    ? `The FTSE 100 group was corrected on ${longDate(agentLastCorrection.date)} to one home page per company in the index on the measurement date.`
    : undefined,
  sample: `${agentMeasured} home pages: ${agentFtse.measured} FTSE 100 companies and ${agentCouncils.measured} UK local authorities.`,
  method:
    "The view an AI browser agent receives of a page, its accessibility tree, taken with Playwright. We counted controls with no accessible name, images with no alt attribute and fields with no label. It is one automated measurement of each home page, not a WCAG audit.",
  figures: [
    {
      value: share(agentBothUnnamed, agentMeasured),
      label: "of measured home pages expose at least one control with no name to an agent",
    },
    {
      value: `${((100 * agentBothUnnamedControls) / agentBothControls).toFixed(1)}%`,
      label: `of ${us(agentBothControls)} controls in the agent's view have no name`,
    },
    {
      value: `${agentFtse.sitesWithUnnamedControlPct}%`,
      label: `of measured FTSE 100 home pages have a nameless control, against ${agentCouncils.sitesWithUnnamedControlPct}% of councils`,
    },
  ],
  keyFact: {
    value: share(agentBothUnnamed, agentMeasured),
    label: `of ${agentMeasured} measured FTSE 100 and UK council home pages expose at least one control with no name to an AI browser agent.`,
  },
}

// --- /research/accessibility-testing-tools-benchmark ------------------
// The study page keeps its per-defect results in a list inside the page file,
// which cannot be imported. The figures here come from AUTOMATED_COVERAGE in
// lib/data/site-facts.ts, which records the same results, and the run date
// from the raw output the study publishes.
const benchmarkToolCount = Object.keys(benchmarkRun.tools).length

const benchmarkStudy: StudyBlock = {
  id: "testing-tools-benchmark",
  route: AUTOMATED_COVERAGE.benchmarkRoute,
  title: "Automated testing tools benchmark",
  kind: "Original test",
  dateLabel: "Last run",
  dateIso: benchmarkRun.runDate,
  sample: `One published fixture page seeded with ${AUTOMATED_COVERAGE.benchmarkSeededDefects} known WCAG defects.`,
  method: `The same page was run through ${benchmarkToolCount} automated checkers: axe-core, Lighthouse, HTML_CodeSniffer through Pa11y, and IBM Equal Access. A defect counts as found only when the tool reports a violation on the right element for the right reason. The result is a share of seeded defects on one fixture, not a share of issues on real sites.`,
  figures: [
    { value: AUTOMATED_COVERAGE.benchmarkRange, label: "of the seeded defects were found, depending on the tool" },
    {
      value: `${AUTOMATED_COVERAGE.benchmarkFoundByNonePercent}%`,
      label: "of the seeded defects were found by none of the tools",
    },
  ],
  keyFact: {
    value: AUTOMATED_COVERAGE.benchmarkRange,
    label: `of ${AUTOMATED_COVERAGE.benchmarkSeededDefects} seeded WCAG defects were found by each of ${benchmarkToolCount} automated checkers on our fixture page. ${AUTOMATED_COVERAGE.benchmarkFoundByNonePercent}% were found by none.`,
  },
}

// --- /research/wad-monitoring-2022-2024 -------------------------------
// Page: data.reportsFound, nZero = data.zeroFullyConformant.length,
// nMetrics = Object.keys(data.metricCounts).length,
// `${top3[0].countries} of ${data.countriesListingFailures}`,
// fmt(data.totals.inDepthWebsiteChecksExcludingFrance) with en-GB grouping.
const wadZero = wad.zeroFullyConformant.length
const wadMetrics = Object.keys(wad.metricCounts).length
const wadTopFailure = wad.failureTally[0]

const wadStudy: StudyBlock = {
  id: "wad-monitoring",
  route: "/research/wad-monitoring-2022-2024",
  title: "EU Web Accessibility Directive monitoring reports",
  kind: "Compilation",
  dateLabel: "Compiled",
  dateIso: wad.compiledOn,
  sample: `${wad.reportsFound} national monitoring reports on public sector websites and apps, covering 2022 to 2024.`,
  method:
    "We read every national report we could find in its own language and kept a quotation and page reference for each figure. Countries state their results in different ways, so national figures cannot be added up or ranked against each other.",
  figures: [
    {
      value: String(wadZero),
      label: "countries say that no website in their in-depth sample fully conformed",
    },
    {
      value: String(wadMetrics),
      label: "different kinds of headline figure are used, so no two countries' headline numbers can be compared",
    },
    ...(wadTopFailure
      ? [
          {
            value: `${wadTopFailure.countries} of ${wad.countriesListingFailures}`,
            label: `reports that list their common failures name WCAG ${wadTopFailure.sc} among their three most common`,
          },
        ]
      : []),
    {
      value: gb(wad.totals.inDepthWebsiteChecksExcludingFrance),
      label: "in-depth website checks across the reports, by our count",
    },
  ],
  keyFact: {
    value: String(wadZero),
    label: `of the ${wad.reportsFound} countries whose 2022 to 2024 public sector monitoring reports we read say outright that no website in their in-depth sample fully conformed.`,
  },
}

// --- /research/eaa-penalties ------------------------------------------
// Page: states = penalties.states, routes = states.flatMap(s => s.routes),
// fullyVerified, verifiedRoutes and notRead, computed exactly as below.
interface PenaltyRoute {
  status: string
}
interface PenaltyState {
  name: string
  routes: PenaltyRoute[]
}
const penaltyStates = penalties.states as unknown as PenaltyState[]
const penaltyRoutes = penaltyStates.flatMap((state) => state.routes)
const penaltyVerifiedRoutes = penaltyRoutes.filter((route) => route.status === "verified").length
const penaltyFullyVerified = penaltyStates.filter((state) =>
  state.routes.every((route) => route.status === "verified"),
).length
const penaltyNotRead = penaltyStates.filter((state) =>
  state.routes.every((route) => route.status === "not_verified"),
).length

const penaltiesStudy: StudyBlock = {
  id: "eaa-penalties",
  route: "/research/eaa-penalties",
  title: "EAA penalties register",
  kind: "Register",
  dateLabel: "Last checked",
  dateIso: penalties.checkedOn,
  sample: `The laws of ${penaltyStates.length} EU Member States that put the European Accessibility Act into national law, split into ${penaltyRoutes.length} enforcement routes.`,
  method:
    "For each route we looked for the penalty provision in the national legal text and quoted it. A route is marked verified only when we read the provision and any act it relies on. Where we could not read the text, we give no figure. Translations are ours and unofficial.",
  figures: [
    {
      value: `${penaltyFullyVerified} of ${penaltyStates.length}`,
      label: "Member States whose penalty provisions we read in full",
    },
    {
      value: `${penaltyVerifiedRoutes} of ${penaltyRoutes.length}`,
      label: "enforcement routes verified against the legal text",
    },
    { value: String(penaltyNotRead), label: "states where we could read no text and so give no figure" },
  ],
  keyFact: {
    value: `${penaltyFullyVerified} of ${penaltyStates.length}`,
    label:
      "EU Member States whose penalty provisions under the European Accessibility Act we read in full in the national legal text.",
  },
}

// --- /research/section-508-assessment ---------------------------------
// Page: assessmentData.factors.find(f => f.id === "conformance").percentLowOrVeryLow
// and the same for "testing"; assessmentData.totalAgencies; assessmentData.fiscalYear.
const s508Conformance = section508.factors.find((factor) => factor.id === "conformance")
const s508Testing = section508.factors.find((factor) => factor.id === "testing")

const section508Study: StudyBlock = {
  id: "section-508",
  route: "/research/section-508-assessment",
  title: "US federal agencies and Section 508",
  kind: "Analysis of public data",
  dateLabel: "Source published",
  dateIso: section508.source.published,
  dateNote: `Our dataset was last updated on ${longDate(section508.lastUpdated)}.`,
  sample: `${section508.totalAgencies} United States federal agencies in the ${section508.fiscalYear} governmentwide Section 508 assessment.`,
  method:
    "The percentages are our own computation from the agency response data that the General Services Administration publishes with its assessment. Agencies report on themselves, and no independent audit stands behind the ratings.",
  figures: [
    {
      value: pct(s508Conformance?.percentLowOrVeryLow),
      label: "of agencies rated Low or Very Low on whether their technology is accessible",
    },
    {
      value: pct(s508Testing?.percentLowOrVeryLow),
      label: "rated Low or Very Low on testing and remediation",
    },
  ],
  keyFact: {
    value: pct(s508Conformance?.percentLowOrVeryLow),
    label: `of ${section508.totalAgencies} US federal agencies rated Low or Very Low on accessibility conformance in the ${section508.fiscalYear} Section 508 assessment, by our computation from the published data.`,
  },
}

/** One block per study, newest measurement first. */
export const STUDIES: StudyBlock[] = [
  fortuneStudy,
  govPdfStudy,
  euRetailStudy,
  sebiStudy,
  wadStudy,
  penaltiesStudy,
  benchmarkStudy,
  agentStudy,
  statementsStudy,
  section508Study,
].sort((a, b) => b.dateIso.localeCompare(a.dateIso) || a.title.localeCompare(b.title))

/* ------------------------------------------------------------------ */
/* What others published                                               */
/* ------------------------------------------------------------------ */

export interface PublishedElsewhere {
  key: string
  /** The publisher's own name for the work, linked to the publisher. */
  work: string
  workHref: string
  value: string
  text: string
  /** Extra context taken from our data file. */
  note?: string
  /** Our page that holds the figure with its source. */
  ourPage: { href: string; label: string }
  /** True for figures that are copyright WebAIM and reproduced under its terms. */
  webaim: boolean
}

const trend = snapshot.yearOverYearTrends
const trendLatest = trend[trend.length - 1]
const trendPrevious = trend[trend.length - 2]
const millionSource = snapshot.sources[0]

export const PUBLISHED_ELSEWHERE: PublishedElsewhere[] = [
  {
    key: "webaim-million",
    work: millionSource.name,
    workHref: millionSource.url,
    // Same accessor as /research/state-of-accessibility: data.keyFindings.percentWithErrors.
    value: `${snapshot.keyFindings.percentWithErrors}%`,
    text: `of the top ${us(snapshot.keyFindings.totalSitesAnalyzed)} home pages had at least one detectable WCAG 2 failure in ${trendLatest.year}, against ${trendPrevious.percentWithErrors}% in ${trendPrevious.year}.`,
    note: millionSource.description,
    ourPage: { href: "/research/state-of-accessibility", label: "State of accessibility report" },
    webaim: true,
  },
  {
    key: "webaim-screen-reader-survey",
    work: PRIMARY_SCREEN_READER.surveyName,
    workHref: PRIMARY_SCREEN_READER.surveyUrl,
    value: PRIMARY_SCREEN_READER.jawsLabel,
    text: `of respondents named JAWS as their primary desktop screen reader and ${PRIMARY_SCREEN_READER.nvdaLabel} named NVDA. The survey ran from ${PRIMARY_SCREEN_READER.surveyPeriod}.`,
    note: "A self-selected survey sample, not a market share.",
    ourPage: { href: PRIMARY_SCREEN_READER.sourceRoute, label: PRIMARY_SCREEN_READER.sourceLabel },
    webaim: true,
  },
  {
    key: "seyfarth-federal-filings",
    work: FEDERAL_WEBSITE_LAWSUITS.sourceLabel,
    workHref: FEDERAL_WEBSITE_LAWSUITS.sourceUrl,
    // Same accessors as /research/accessibility-lawsuits: lawsuitSummary.latestYearTotal
    // and Math.round(lawsuitSummary.yearOverYearChange).
    value: us(lawsuitSummary.latestYearTotal),
    text: `website accessibility lawsuits were filed in US federal courts in ${FEDERAL_WEBSITE_LAWSUITS.year}, ${Math.round(lawsuitSummary.yearOverYearChange)}% more than the year before. The count covers federal courts only.`,
    ourPage: { href: FEDERAL_WEBSITE_LAWSUITS.sourceRoute, label: "Accessibility lawsuit tracker" },
    webaim: false,
  },
]

export const WEBAIM_NOTICE = WEBAIM_LICENCE

/* ------------------------------------------------------------------ */
/* The law and standards timeline                                      */
/* ------------------------------------------------------------------ */

export interface TimelineEntry {
  key: string
  iso: string
  title: string
  detail: string | null
  where: string
  sourceLabel: string
  /** External source, or a path on this site when the row points to our own tracker. */
  sourceHref: string
  /** A page on this site that covers the subject in depth. */
  related: { href: string; label: string } | null
}

/**
 * Rows of the deadlines file that are dated in the review year and marked
 * verified there, but whose source could not be opened again on
 * SOURCES_REREAD_ISO. They stay off the timeline until someone re-reads them.
 * Remove an id here once its source has been read again.
 */
const NOT_REREAD = new Set<string>(["hi-act-257-signed"])

function inReviewYear(iso: string): boolean {
  return iso.startsWith(REVIEW_YEAR)
}

const deadlineRowsInYear = complianceDeadlines.filter((row) => inReviewYear(row.date))

const fromDeadlines: TimelineEntry[] = deadlineRowsInYear
  .filter((row) => row.confidence === "verified" && row.status !== "expected" && !NOT_REREAD.has(row.id))
  .map((row) => ({
    key: row.id,
    iso: row.date,
    title: row.title,
    detail: row.description,
    where: row.jurisdiction,
    sourceLabel: row.sourceLabel,
    sourceHref: row.sourceUrl,
    related: row.related ?? null,
  }))

/** How many dated rows of the deadlines file were left off, and why. */
export const TIMELINE_LEFT_OUT = {
  unverified: deadlineRowsInYear.filter((row) => row.confidence !== "verified").length,
  expected: deadlineRowsInYear.filter((row) => row.confidence === "verified" && row.status === "expected").length,
  notReread: deadlineRowsInYear.filter(
    (row) => row.confidence === "verified" && row.status !== "expected" && NOT_REREAD.has(row.id),
  ).length,
}

// Completed steps of the ADA Title II rule that the deadlines file does not
// already carry for the same day.
const usFederalDates = new Set(
  deadlineRowsInYear.filter((row) => row.region === "us-federal").map((row) => row.date),
)
const fromTitleII: TimelineEntry[] = RULE_STATUS.filter(
  (event) => event.state === "done" && inReviewYear(event.iso) && !usFederalDates.has(event.iso),
).map((event) => ({
  key: `title-ii-${event.iso}`,
  iso: event.iso,
  title: event.title,
  detail: event.detail,
  where: "United States (DOJ)",
  sourceLabel: event.source?.label ?? "ADA Title II hub",
  sourceHref: event.source?.href ?? TITLE_II_ROUTE,
  related: { href: TITLE_II_ROUTE, label: "ADA Title II hub" },
}))

// Court decisions the lawsuit tracker dates in the review year. The tracker's
// long summary stays on the tracker page; the row links there.
const fromRulings: TimelineEntry[] = keyRulings
  .filter((ruling) => inReviewYear(ruling.date) && ruling.type === "Court decision")
  .map((ruling) => ({
    key: `ruling-${ruling.date}`,
    iso: ruling.date,
    title: ruling.caseName,
    detail: null,
    where: ruling.court,
    sourceLabel: "Accessibility lawsuit tracker",
    sourceHref: "/research/accessibility-lawsuits",
    related: null,
  }))

// Proposals the EAA tracker dates in the review year.
const fromEaaProposals: TimelineEntry[] = eaa.pendingLegislation
  .filter((item) => inReviewYear(item.date))
  .map((item) => ({
    key: `eaa-proposal-${item.date}`,
    iso: item.date,
    title: item.label,
    detail: `${item.reference}. ${item.status}: it would amend the European Accessibility Act if adopted.`,
    where: "European Union",
    sourceLabel: "EUR-Lex",
    sourceHref: item.sourceUrl,
    related: { href: "/research/european-accessibility-act", label: "European Accessibility Act tracker" },
  }))

export const TIMELINE: TimelineEntry[] = [...fromDeadlines, ...fromTitleII, ...fromRulings, ...fromEaaProposals].sort(
  (a, b) => a.iso.localeCompare(b.iso) || a.key.localeCompare(b.key),
)

/* ------------------------------------------------------------------ */
/* Statuses that can change, each with the date its file was reviewed  */
/* ------------------------------------------------------------------ */

const titleIIPending = RULE_STATUS.find((event) => event.state === "pending")

/** The compliance dates the ADA Title II rule sets, as the hub lists them. */
export const TITLE_II_UPCOMING = RULE_STATUS.filter((event) => event.state === "upcoming").map((event) => ({
  iso: event.iso,
  title: event.title,
  detail: event.detail,
}))

export const STATUS = {
  en301549: {
    sentence: EN_301_549_V4_CITATION_SENTENCE,
    effect: EN_301_549_V4_CITATION_EFFECT,
    cited: EN_301_549_V4_CITATION.cited,
    /** The date the status was last checked, or the citation date once cited. */
    asOf: EN_301_549_V4_CITATION.cited
      ? (EN_301_549_V4_CITATION.citedOn ?? EN_301_549_V4_CITATION.checkedOn)
      : EN_301_549_V4_CITATION.checkedOn,
  },
  titleII: {
    title: titleIIPending?.title ?? null,
    detail: titleIIPending?.detail ?? null,
    reviewedOn: TITLE_II_REVIEWED_ON,
    largeLabel: TITLE_II_DATES.large.label,
    smallLabel: TITLE_II_DATES.small.label,
    route: TITLE_II_ROUTE,
  },
  eaaTransposition: {
    measures: eaa.transposition.totalMeasures,
    memberStates: eaa.transposition.memberStatesReporting,
    asOfIso: eaa.transposition.asOf,
    caveat: eaa.transposition.caveat,
    sourceUrl: eaa.directive.transpositionTrackerUrl,
  },
  lawsTracker: {
    laws: lawsSummary.totalLawsTracked,
    jurisdictions: lawsSummary.totalJurisdictions,
    enactedInYear: accessibilityLaws.filter((law) => String(law.yearEnacted) === REVIEW_YEAR).length,
  },
}

/* ------------------------------------------------------------------ */
/* Case studies published in the review year                           */
/* ------------------------------------------------------------------ */

export const CASE_STUDIES_PUBLISHED = caseStudies
  .filter((study) => inReviewYear(study.datePublished))
  .map((study) => ({ slug: study.slug, shortTitle: study.shortTitle, rulingYear: study.year }))

/* ------------------------------------------------------------------ */
/* Corrections logged in the review year                               */
/* ------------------------------------------------------------------ */

const correctionsInYear = correctionsLog.filter((entry) => inReviewYear(entry.date))
const correctionDates = correctionsInYear.map((entry) => entry.date).sort()
const allCorrectionDates = correctionsLog.map((entry) => entry.date).sort()

export const CORRECTIONS = {
  count: correctionsInYear.length,
  pages: new Set(correctionsInYear.map((entry) => entry.route)).size,
  days: new Set(correctionDates).size,
  firstIso: correctionDates[0] ?? null,
  lastIso: correctionDates[correctionDates.length - 1] ?? null,
  /** The first entry in the whole log, whatever its year. */
  logStartIso: allCorrectionDates[0] ?? null,
}

/* ------------------------------------------------------------------ */
/* Dated for next year                                                 */
/* ------------------------------------------------------------------ */

export const DEADLINES_NEXT_YEAR: ComplianceDeadline[] = getSortedDeadlines(
  complianceDeadlines.filter((row) => row.date.startsWith(NEXT_YEAR)),
)

export const DEADLINES_NEXT_YEAR_SUMMARY = {
  count: DEADLINES_NEXT_YEAR.length,
  challenged: DEADLINES_NEXT_YEAR.filter((row) => row.challenged).length,
  computed: DEADLINES_NEXT_YEAR.filter((row) => row.status === "computed").length,
  reviewedOn: DEADLINES_REVIEWED_ON,
}
