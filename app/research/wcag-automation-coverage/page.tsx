import type { Metadata } from "next"
import Link from "next/link"
import { CalendarClock, CircleOff, Layers, ListChecks } from "lucide-react"
import { ArticleStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { ReportHero, ReportSectionNav } from "@/components/research/report-hero"
import { KeyFacts } from "@/components/research/key-facts"
import { MethodologySection } from "@/components/research/methodology-section"
import { DatasetDownloads } from "@/components/research/dataset-downloads"
import { NextStep } from "@/components/next-step"
import { CoverageMatrix } from "@/components/research/automation-coverage/coverage-matrix"
import { StatusMark } from "@/components/research/automation-coverage/status-mark"
import { STATUS_ORDER, STATUS_TEXT, type MatrixRow } from "@/components/research/automation-coverage/types"
import {
  actStats,
  checkById,
  checksRanOn,
  coverageDataset,
  criteriaWhere,
  engineById,
  engines,
  extractedOn,
  formatLongDate,
  onlyOwnFails,
  principles,
  rows,
  statsById,
  statusOf,
  thirdPartyCount,
  thirdPartyUnion,
  totals,
  union,
  type CoverageCheck,
  type EngineStats,
} from "@/components/research/automation-coverage/coverage"
import { AUTOMATED_COVERAGE } from "@/lib/data/site-facts"
import { createMetadata } from "@/lib/metadata"
import { formatServicePrice, serviceStartingPrices } from "@/lib/service-pricing"
import { getRouteDate } from "@/lib/site-routes"
import { cn } from "@/lib/utils"

// For each WCAG 2.2 success criterion, which automated testing engines have a rule.
//
// Every figure on this page is worked out at render from two files: the criteria in
// lib/wcag-data.ts and lib/data/wcag-automation-coverage.json. The JSON holds the engines' rules,
// written by scripts/research/wcag-automation-coverage/extract.mjs from each engine's own
// material, and the comparisons with each vendor's own lists, written by verify.mjs --write with
// the day each was made. No count, version or check date is typed into the copy. A sentence that
// names a rule or a fact as an example is printed only while the data still supports it.

const ROUTE = "/research/wcag-automation-coverage"
const pageUrl = `https://accessibility.build${ROUTE}`
const pageTitle = "WCAG 2.2 Criteria: Which Testing Engines Have a Rule"
const datePublished = "2026-12-28"
const extractedLabel = formatLongDate(extractedOn)
const scriptsUrl = "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/wcag-automation-coverage"

const published = engines.filter((engine) => !engine.own)
const publishedNames = published.map((engine) => engine.name)
const listWords = (words: string[]) => (words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words.join(""))
const levelAA = (count: { A: number; AA: number }) => count.A + count.AA
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

const axe = engineById("axe-core")
const lighthouse = engineById("lighthouse")
const wave = engineById("wave")
const ibm = engineById("ibm-equal-access")
const htmlcs = engineById("html-codesniffer")
const alfa = engineById("alfa")
const own = engineById("accessibility-build")

const pageDescription = `Which WCAG 2.2 success criteria have a rule in ${listWords(publishedNames.map((name) => name.replace("Siteimprove ", "")))}, read from each engine's metadata. A rule covers one slice of a criterion, so this shows where automated checks exist. It does not measure how much of WCAG they test.`

export const metadata: Metadata = createMetadata({
  title: pageTitle,
  description: pageDescription,
  path: ROUTE,
  keywords: [
    "WCAG rules by testing engine",
    "axe-core rules by WCAG criterion",
    "Lighthouse accessibility audits WCAG",
    "WAVE WCAG mapping",
    "IBM Equal Access rules",
    "HTML_CodeSniffer Pa11y rules",
    "Siteimprove Alfa rules",
    "ACT rules WCAG",
    "accessibility testing engine rule mapping",
  ],
  image: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Research`,
  type: "article",
  publishedTime: `${datePublished}T00:00:00Z`,
  modifiedTime: `${extractedOn}T00:00:00Z`,
})

const linkClass = "font-medium text-teal-800 underline underline-offset-2 hover:no-underline dark:text-teal-300"
const inlineLink = cn(linkClass, "inline-flex min-h-6 items-center")
const prose = "leading-7 text-slate-700 dark:text-slate-300"
const codeClass = "rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.875em] text-slate-900 dark:bg-slate-800 dark:text-white"

/* ---- Figures used in more than one place, all derived ---- */

const tp = thirdPartyUnion
const numbered = (list: MatrixRow[]) => list.map((row) => `${row.number} ${row.title}`).join(", ")

// Engines and versions in one sentence, for the last FAQ answer.
const engineVersions = engines.map((engine) =>
  engine.versionLabel.startsWith("read ")
    ? `${engine.name}'s item documentation as ${engine.versionLabel}`
    : `${engine.name} ${engine.versionLabel}`.replace(" this site,", " with"),
)

// Rules that still name a criterion WCAG 2.2 no longer has (4.1.1 Parsing has no row).
const outside = engines.map((engine) => ({ engine, stats: statsById(engine.id) })).filter(({ stats }) => stats.outsideWcag22.ruleIds.length > 0)

// IBM: what the rule set the checker uses by default would change, and cells that rest on recommendations.
const ibmStricter = Array.from(new Set(ibm.rules.filter((rule) => rule.defaultPolicyOutcome).map((rule) => rule.id)))
const ibmCriteriaChanged = rows.filter((row) => {
  const mine = ibm.rules.filter((rule) => rule.criteria.includes(row.number))
  const underDefault = mine.map((rule) =>
    rule.defaultPolicyOutcome ? { ...rule, outcome: rule.defaultPolicyOutcome.split(", ").includes("Violation") ? ("failure" as const) : ("review" as const) } : rule,
  )
  return statusOf(mine) !== statusOf(underDefault)
})
// Review cells where every rule the standing rests on is of a weaker kind.
const softOnly = (engineId: string) => criteriaWhere(engineId, (cell) => Boolean(cell.weak))
const ibmRecommendationOnly = softOnly("ibm-equal-access")
const waveVerifyOnly = softOnly("wave")
const htmlcsNoticeOnly = softOnly("html-codesniffer")
const htmlcsNotDefault = criteriaWhere("html-codesniffer", (cell) => cell.status === "fail-off" || cell.status === "review-off")
const htmlcsNoSniff = rows.filter((row) => !htmlcs.rules.some((rule) => rule.criteria.includes(row.number)))

const alfaFacts = alfa.facts as {
  ruleCount: number
  stable: number
  experimental: number
  deprecated: number
  canAsk: number
  canAskAndFailUnanswered: number
  canAskAndReportCannotTell: number
  canAskAndStaySilent: number
  canAskUnknown: number
  decidedByW3c: number
  w3cReport: { name: string; alfaVersion: string; lastModified: string }
}
// Stable rules that can ask a question, by what they do when nobody answers.
const stableAsking = (rule: { asks?: boolean; defaultNote?: string; unaided?: string }, unaided: string) => Boolean(rule.asks) && rule.defaultNote !== "experimental" && rule.unaided === unaided
const alfaSilentCells = criteriaWhere("alfa", (cell, rules) => cell.status === "review-off" && rules.some((rule) => stableAsking(rule, "silent")))
const alfaUntestedCells = criteriaWhere("alfa", (cell, rules) => cell.status === "review-off" && !rules.some((rule) => stableAsking(rule, "silent")) && rules.some((rule) => stableAsking(rule, "unknown")))
const alfaUntestedRules = alfa.rules.filter((rule) => !rule.deprecated && stableAsking(rule, "unknown") && rule.criteria.length > 0).map((rule) => rule.id)
const alfaExperimentalCells = criteriaWhere("alfa", (cell, rules) => (cell.status === "review-off" || cell.status === "fail-off") && rules.every((rule) => rule.defaultNote === "experimental"))
const alfaAskAndFail = alfa.rules.filter((rule) => rule.asks && rule.unaided === "fails" && rule.default && rule.criteria.length > 0)

const axeNotDefault = criteriaWhere("axe-core", (cell) => cell.status === "fail-off" || cell.status === "review-off")
const lighthouseManual = lighthouse.rules.filter((rule) => rule.mode === "manual").length
const lighthouseInformative = lighthouse.rules.filter((rule) => rule.mode === "informative").length
const lighthouseHidden = lighthouse.rules.filter((rule) => rule.hidden).map((rule) => rule.id)
const lighthouseFacts = lighthouse.facts as { bundledAxe: string; switchedOff: string[] }
const waveByType = (wave.facts as { byType: Record<string, number> }).byType
const waveSaysVerify = Boolean(wave.source.help?.phrasesFound?.some((phrase) => phrase.includes("should be verified")))
const withheldNames = coverageDataset.engines.filter((engine) => engine.withheldFromDownloads).map((engine) => engine.name)

const ownAxeVersion = own.source.axeCore?.version ?? ""
const ownFacts = own.facts as {
  unmapped: string[]
  experimentalOn: string[]
  ownRules: number
  axeRules: number
  adjusted: { rule: string; criteria: string[] }[]
}
const ownAdjusted = own.rules.filter((rule) => rule.adjusted)
// The conditions on the rules that give this site's auditor a default failure where no published engine has one.
const ownCaveats = onlyOwnFails.flatMap((row) =>
  own.rules.filter((rule) => rule.criteria.includes(row.number) && rule.outcome === "failure" && rule.caveat).map((rule) => ({ criterion: row.number, rule: rule.id, text: rule.caveat as string })),
)

// Examples in the copy are looked up, so a sentence is only printed while the data still supports it.
const axeRule = (id: string) => axe.rules.find((rule) => rule.id === id)
const bestPracticeExamples = ["heading-order", "tabindex"].filter((id) => axeRule(id) && axeRule(id)?.criteria.length === 0)
const waveEmptyHeading = wave.rules.find((rule) => rule.id === "heading_empty")
const axeEmptyHeading = axeRule("empty-heading")
const lighthouseTargetSize = lighthouse.rules.find((rule) => rule.id === "target-size")
const axeTargetSize = axeRule("target-size")

/* ---- The comparisons verify.mjs recorded ---- */

const CHECK_ORDER = [
  "axe-rule-descriptions",
  "htmlcs-fork-against-upstream",
  "htmlcs-standards-table",
  "ibm-rules-csv",
  "ibm-public-list",
  "lighthouse-axe-rules",
  "lighthouse-scoring-page",
  "alfa-loaded-package",
  "alfa-unanswered-run",
  "alfa-rule-pages",
  "wave-item-documentation",
  "auditor-axe-rule-descriptions",
  "auditor-w3c-quotes",
  "act-rules-page",
]
const recordedChecks = CHECK_ORDER.map((id) => checkById(id)).filter((check): check is CoverageCheck => check !== null)
const latestCheck = checkById("latest-versions")
const latestVersions = (latestCheck?.details?.latest ?? {}) as Record<string, { pinned: string; latest: string }>
const forkCheck = checkById("htmlcs-fork-against-upstream")
const forkDetails = forkCheck?.details as { filesChanged: string[]; messagesOnlyInFork: string[]; messagesOnlyUpstream: string[] } | undefined
const rulePagesCheck = checkById("alfa-rule-pages")
const rulePageDifferences = ((rulePagesCheck?.details?.mappingDiffers ?? []) as { rule: string; onlyOnPage: string[]; onlyInPackage: string[] }[]).filter((entry) => entry.onlyOnPage.length > 0)
const unansweredRun = checkById("alfa-unanswered-run")
const unansweredOutcomes = (unansweredRun?.details?.outcomes ?? []) as { rule: string; document: string; outcomes: string[] }[]
// What the rules with no test of the unanswered case did in our own run, when it covered them.
const untestedInRun = unansweredOutcomes.filter((entry) => alfaUntestedRules.includes(entry.rule))

/** One more sentence for a check, from the details the script stored with it. */
function checkDetail(check: CoverageCheck): string {
  const details = check.details ?? {}
  if (check.id === "htmlcs-standards-table") {
    const found = Number(details.messagesFound)
    const inTable = Number(details.messagesInTable)
    return `Squiz's table lists ${inTable} messages. ${found} of them are in this release under the same criterion and code, and each was compared in every standard where the table gives it a level. The other ${inTable - found} have no identical code here.`
  }
  if (check.id === "lighthouse-scoring-page") {
    const missing = (details.auditsNotOnPage as string[] | undefined) ?? []
    return `${details.pageLastUpdated ? `Google's page was last updated on ${formatLongDate(String(details.pageLastUpdated))}. ` : ""}${plural(missing.length, "audit")} of this release ${missing.length === 1 ? "is" : "are"} not on it.`
  }
  if (check.id === "ibm-public-list") {
    return `${details.sameFileAsInPackage ? "The public list is the same file as help/rules.html in the package. " : ""}It lists rules under ${details.criteriaListed} criteria.`
  }
  if (check.id === "htmlcs-fork-against-upstream" && forkDetails) {
    return `${plural(forkDetails.filesChanged.length, "file")} under Standards differ between the two packages. Messages only in the fork: ${forkDetails.messagesOnlyInFork.join(", ") || "none"}. Messages only in Squiz's package: ${forkDetails.messagesOnlyUpstream.join(", ") || "none"}.`
  }
  if (check.id === "wave-item-documentation" || check.id === "alfa-rule-pages") return `The sample covers ${details.criteriaCovered} criteria.`
  return ""
}

const faqs = [
  {
    question: "How much of WCAG 2.2 can be tested automatically?",
    answer: `It depends on what you count, and no single figure is right. Counting criteria: at least one of ${thirdPartyCount} published engines (${listWords(publishedNames)}) has a rule in its default output that can report a definite failure for ${tp.fail.total} of the ${totals.total} WCAG 2.2 success criteria, and for ${levelAA(tp.fail)} of the ${levelAA(totals)} at Level A and AA. Each rule tests one slice of its criterion, so this counts criteria that have some automated check. It is not the share of WCAG that is tested. ${AUTOMATED_COVERAGE.sentence}`,
  },
  {
    question: "Which WCAG criteria have no automated rule at all?",
    answer: `In this dataset, ${union.none.total} criteria have no current rule in any of the ${engines.length} engines: ${numbered(union.rows.none)}. For another ${tp.review.total}, the published engines' default output only raises something for a person to review. For ${tp.reviewOff.total + tp.failOff.total} more, the only rules are outside every published engine's default output. This is what the engines' own material declared on ${extractedLabel}. It is not a statement about what is possible.`,
  },
  {
    question: "Does a clean axe-core or Lighthouse run mean a page meets WCAG?",
    answer: `No. axe-core ${axe.version} has a default failure rule for ${statsById("axe-core").fail.total} of the ${totals.total} criteria, and Lighthouse ${lighthouse.version}, whose automated accessibility audits report axe-core rules, for ${statsById("lighthouse").fail.total}. For the other criteria they have review-only rules, rules outside the default output, or none. Where a rule exists it tests one pattern, not the whole criterion, so a clean run means those rules found nothing.`,
  },
  {
    question: `How does this compare with the ${AUTOMATED_COVERAGE.dequeByVolumePercent}% figure from Deque?`,
    answer: `They measure different things. ${AUTOMATED_COVERAGE.byVolumeCaveat} That study counts issues, and the issues automation finds are also the most common ones. This table counts criteria that have at least one rule. Neither number says how completely a criterion is tested.`,
  },
  {
    question: "What is the difference between a failure and a review item?",
    answer: `A failure is a result the engine reports as definitely wrong. A review item is anything short of that, and the engines do not all mean the same thing by it. axe-core's needs review is a result it could not settle.${ibm.definitions ? ` IBM Equal Access has two kinds: needs review, which IBM defines as "${ibm.definitions.needsReview}", and recommendation, which it defines as "${ibm.definitions.recommendation}".` : ""} HTML_CodeSniffer raises warnings, and notices that remind a person to check something by hand. WAVE raises alerts for likely problems${waveSaysVerify ? ', and shows features that its help says "should be verified"' : ""}. A cell that rests only on the weaker kinds says so under its label.${htmlcs.usedBy && !htmlcs.usedBy.includesWarnings && !htmlcs.usedBy.includesNotices ? ` Review items are also easy to miss: ${htmlcs.usedBy.name} leaves HTML_CodeSniffer's warnings and notices out of its results unless asked for them.` : ""}`,
  },
  {
    question: "Where does the data come from, and how current is it?",
    answer: `From each engine's own material, read by a script on ${extractedLabel}: ${engineVersions.join("; ")}.${latestCheck && latestCheck.matched === latestCheck.compared ? ` Each pinned package was the latest version on npm when checked on ${formatLongDate(latestCheck.checkedOn)}.` : ""} The script, the pinned versions and their checksums are in this site's public repository, and the dataset can be downloaded from this page as JSON or CSV.`,
  },
]

const reportLinks = [
  { href: "#key-facts", label: "Key facts" },
  { href: "#read", label: "How to read it" },
  { href: "#matrix", label: "Matrix" },
  { href: "#engines", label: "Engines" },
  { href: "#gaps", label: "No default failure rule" },
  { href: "#methodology", label: "Method" },
  { href: "#reproduce", label: "Reproduce" },
  { href: "#faq", label: "Questions" },
  { href: "#download-report", label: "Downloads" },
]

function CriteriaList({ list }: { list: MatrixRow[] }) {
  return (
    <ul className="mt-3 grid gap-x-8 gap-y-1.5 text-sm leading-6 sm:grid-cols-2">
      {list.map((row) => (
        <li key={row.number} className="min-w-0">
          <Link href={row.href} className={inlineLink}>
            {row.number} {row.title}
          </Link>{" "}
          <span className="text-slate-600 dark:text-slate-400">(Level {row.level})</span>
        </li>
      ))}
    </ul>
  )
}

function Source({ engineId }: { engineId: string }) {
  const engine = engineById(engineId)
  const href = engine.source.repository ?? engine.source.page ?? engine.source.url
  return (
    <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-sm leading-6 sm:grid-cols-[9rem_1fr]">
      <dt className="font-semibold text-slate-900 dark:text-white">Version</dt>
      <dd className="min-w-0 text-slate-700 dark:text-slate-300">
        {engine.version ?? (engine.source.axeCore ? `axe-core ${engine.source.axeCore.version} plus this site's own rules, as in the repository on ${extractedLabel}` : "Not versioned")}
        {engine.published ? `, ${engine.publishedBasis ?? "published on"} ${formatLongDate(engine.published)}` : ""}
        {engine.changelogDate ? `. The project's changelog dates this version ${formatLongDate(engine.changelogDate)}. This page uses the npm date, the day the version could first be installed` : ""}
        {engine.source.retrievedOn ? `. Read on ${formatLongDate(engine.source.retrievedOn)}` : ""}.
      </dd>
      <dt className="font-semibold text-slate-900 dark:text-white">Read from</dt>
      <dd className="min-w-0 text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
        {engine.source.package ? (
          <>
            npm package <code className={codeClass}>{engine.source.package}@{engine.source.version}</code>.{" "}
          </>
        ) : null}
        {engine.source.read.replace(/\.$/, "")}.{" "}
        {href ? (
          <a href={href} className={inlineLink}>
            Source<span className="sr-only"> for {engine.name}</span>
          </a>
        ) : null}
      </dd>
      <dt className="font-semibold text-slate-900 dark:text-white">Mapping</dt>
      <dd className="min-w-0 text-slate-700 dark:text-slate-300">{engine.mapping}</dd>
      <dt className="font-semibold text-slate-900 dark:text-white">Default output</dt>
      <dd className="min-w-0 text-slate-700 dark:text-slate-300">{engine.defaultRun}</dd>
      <dt className="font-semibold text-slate-900 dark:text-white">Outcome</dt>
      <dd className="min-w-0 text-slate-700 dark:text-slate-300">{engine.outcomeBasis}</dd>
      <dt className="font-semibold text-slate-900 dark:text-white">Licence</dt>
      <dd className="min-w-0 text-slate-700 dark:text-slate-300">{engine.licence}</dd>
    </dl>
  )
}

const STAT_COLUMNS: { key: keyof Pick<EngineStats, "fail" | "failOff" | "review" | "reviewOff" | "none">; status: (typeof STATUS_ORDER)[number] }[] = [
  { key: "fail", status: "fail" },
  { key: "failOff", status: "fail-off" },
  { key: "review", status: "review" },
  { key: "reviewOff", status: "review-off" },
  { key: "none", status: "none" },
]

function EngineRow({ engineId, apart = false }: { engineId: string; apart?: boolean }) {
  const engine = engines.find((entry) => entry.id === engineId)
  if (!engine) return null
  const stats = statsById(engineId)
  return (
    <tr className="border-t border-slate-200 dark:border-slate-800">
      <th scope="row" className="px-3 py-2.5 text-left font-semibold">
        <a href={`#engine-${engine.id}`} className={cn(inlineLink, "whitespace-nowrap")}>
          {engine.name}
        </a>
        {apart ? <span className="block text-xs font-normal leading-5 text-slate-700 dark:text-slate-300">This site&apos;s own tool. Kept apart because we wrote its rules.</span> : null}
      </th>
      <td className="whitespace-nowrap px-3 py-2.5 text-slate-700 dark:text-slate-300">{engine.versionLabel}</td>
      {STAT_COLUMNS.map((column) => (
        <td key={column.key} className="px-3 py-2.5 text-right font-mono tabular-nums">
          {stats[column.key].total}
        </td>
      ))}
      <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums">
        {stats.mappedRuleIds} of {stats.ruleIds}
      </td>
    </tr>
  )
}

const engineHeading = "text-xl font-semibold text-slate-950 dark:text-white"
const engineBlock = "scroll-mt-40 border-t border-slate-200 pt-6 dark:border-slate-800"
const note = cn(prose, "mt-3 text-sm")

export default function WcagAutomationCoveragePage() {
  const dateModified = getRouteDate(ROUTE) ?? extractedOn
  const caption = `WCAG 2.2 success criteria by automated testing engine: what kind of rule each engine maps to the criterion, read from the engine's own material on ${extractedLabel}`

  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Research", url: "https://accessibility.build/research" },
          { name: pageTitle, url: pageUrl },
        ]}
      />
      <ArticleStructuredData
        headline={pageTitle}
        description={pageDescription}
        author={{ name: "Accessibility.build", url: "https://accessibility.build/about" }}
        authorType="Organization"
        publisher={{ name: "Accessibility.build", logo: "https://accessibility.build/android-chrome-512x512.png" }}
        datePublished={datePublished}
        dateModified={dateModified}
        image={`https://accessibility.build/api/og?title=${encodeURIComponent(pageTitle)}&section=Research`}
        url={pageUrl}
        keywords={["WCAG rules by testing engine", "axe-core rules by WCAG criterion", "ACT rules"]}
      />

      <div className="min-h-screen bg-white pt-12 text-slate-950 dark:bg-slate-950 dark:text-white">
        <ReportHero
          breadcrumbLabel="Engine rules by criterion"
          title={pageTitle}
          lede={`For each of the ${totals.total} WCAG 2.2 success criteria: which automated testing engines have a rule, and what kind of result that rule can report. Each engine is read from its own material at one pinned version, and the script that does it is public.`}
          badges={["Research dataset", `${totals.total} success criteria`, `${thirdPartyCount} published engines and this site's own`, `Data extracted on ${extractedLabel}`]}
          headline={`For ${tp.fail.total} of the ${totals.total} WCAG 2.2 success criteria, at least one of ${thirdPartyCount} published engines has a rule in its default output that can report a definite failure. A rule tests one slice of a criterion, so this shows where automated checks exist, not how much of WCAG they test.`}
          sourceName="Each engine's own rule metadata, read by the script in this site's repository"
          sourceUrl={scriptsUrl}
          sourceNote="A count of criteria is not the share of real problems a tool finds, and it is not a ranking of tools."
          metrics={[
            { label: "Criteria with a default failure rule", value: `${tp.fail.total} of ${totals.total}`, icon: ListChecks },
            { label: "At Level A and AA", value: `${levelAA(tp.fail)} of ${levelAA(totals)}`, icon: Layers },
            { label: "Criteria with no rule in any engine", value: String(union.none.total), icon: CircleOff },
            { label: "Data extracted on", value: extractedLabel, icon: CalendarClock },
          ]}
        />

        <ReportSectionNav links={reportLinks} />

        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <section id="key-facts" aria-labelledby="key-facts-heading" className="scroll-mt-40">
            <h2 id="key-facts-heading" className="text-2xl font-semibold">
              Key facts
            </h2>
            <KeyFacts
              title={`Counted from the dataset, ${extractedLabel}`}
              facts={[
                {
                  value: `${tp.fail.total} of ${totals.total}`,
                  label: `WCAG 2.2 success criteria where at least one of ${thirdPartyCount} published engines has a rule in its default output that can report a definite failure`,
                  source: "This dataset",
                  asOf: extractedOn,
                },
                {
                  value: `${levelAA(tp.fail)} of ${levelAA(totals)}`,
                  label: "the same count for Level A and AA criteria only",
                  source: "This dataset",
                  asOf: extractedOn,
                },
                {
                  value: `${union.fail.total} of ${totals.total}`,
                  label: "the count when this site's own URL Auditor is added. We wrote its rules, so it is kept apart",
                  source: "This dataset",
                  asOf: extractedOn,
                },
                {
                  value: String(tp.review.total),
                  label: "criteria where the published engines' default output only raises something for a person to review",
                  source: "This dataset",
                  asOf: extractedOn,
                },
                {
                  value: String(tp.failOff.total + tp.reviewOff.total),
                  label: "criteria where the only rules are outside every published engine's default output",
                  source: "This dataset",
                  asOf: extractedOn,
                },
                {
                  value: String(union.none.total),
                  label: "criteria that no engine maps any current rule to",
                  source: "This dataset",
                  asOf: extractedOn,
                },
              ]}
            />
            <div className="rounded-lg border-l-4 border-teal-700 bg-teal-50 p-5 dark:border-teal-400 dark:bg-teal-950/40">
              <h3 className="text-lg font-semibold">What these numbers mean, and what they do not</h3>
              <p className={cn(prose, "mt-2")}>
                <strong>A rule covers one slice of a criterion.</strong> &ldquo;Fails&rdquo; in this table means an engine has at
                least one rule that can report a definite failure for some part of the criterion. It never means the
                criterion is fully tested. A rule that checks an image has an alt attribute says nothing about whether the
                text is right.
              </p>
              <p className={cn(prose, "mt-3")}>
                <strong>A count of criteria is not a share of problems, and not a ranking.</strong> {AUTOMATED_COVERAGE.sentence}{" "}
                {AUTOMATED_COVERAGE.byVolumeCaveat} Those are measurements of what tools found. This page only shows where
                rules exist. See the{" "}
                <Link href={AUTOMATED_COVERAGE.benchmarkRoute} className={linkClass}>
                  testing tools benchmark
                </Link>{" "}
                for what four of these engines did on a page with known defects, and{" "}
                <Link href="/guides/automated-vs-manual-accessibility-testing" className={linkClass}>
                  automated vs manual accessibility testing
                </Link>{" "}
                for how to combine the two.
              </p>
            </div>
          </section>

          <section id="read" aria-labelledby="read-heading" className="mt-14 max-w-3xl scroll-mt-40">
            <h2 id="read-heading" className="text-2xl font-semibold">
              How to read the table
            </h2>
            <p className={cn(prose, "mt-4")}>
              Each row is a success criterion and each column is one engine at one version. The words in a cell are
              that engine&apos;s standing on the criterion, worked out from the engine&apos;s own material. There are five
              standings, and the first that applies is the one shown. Under each row, &ldquo;Rules for&rdquo; opens the
              list of rule ids behind it.
            </p>
            <dl className="mt-5 space-y-4">
              {STATUS_ORDER.map((status) => (
                <div key={status}>
                  <dt className="flex items-center gap-2 font-semibold text-slate-950 dark:text-white">
                    <StatusMark status={status} />
                    {STATUS_TEXT[status].label}
                  </dt>
                  <dd className={cn(prose, "mt-1")}>{STATUS_TEXT[status].meaning}</dd>
                </div>
              ))}
            </dl>
            <ul className={cn(prose, "mt-6 list-disc space-y-2 pl-5")}>
              <li>
                <strong>What is counted.</strong> {coverageDataset.counting}
                {bestPracticeExamples.length === 2 ? (
                  <>
                    {" "}
                    axe-core&apos;s <code className={codeClass}>{bestPracticeExamples[0]}</code> and{" "}
                    <code className={codeClass}>{bestPracticeExamples[1]}</code> rules are two that catch real barriers
                    and are left out for that reason.
                  </>
                ) : null}
              </li>
              <li>
                <strong>Default output</strong> means what the engine itself gives when it is run as it ships. Each
                engine&apos;s entry below says what that is. A product built on an engine can show more or less.
              </li>
              <li>
                The number under a label counts only the rules that label rests on. Under &ldquo;Fails&rdquo; it is the
                rules in the default output that can report a failure, not every rule in the list.
              </li>
              <li>Deprecated rules are listed but never counted.</li>
              <li>
                The ACT rules column is context, not an engine. It shows how many approved W3C ACT rules test the
                criterion. Engines can choose to implement those rules.
              </li>
              {outside.length > 0 ? (
                <li>
                  4.1.1 Parsing was removed in WCAG 2.2 and has no row. Rules that still name it:{" "}
                  {outside
                    .map(({ engine, stats }) => `${engine.name} ${stats.outsideWcag22.ruleIds.length}${stats.outsideWcag22.allDeprecated ? " (deprecated)" : ""}`)
                    .join(", ")}
                  .
                </li>
              ) : null}
            </ul>
          </section>

          <section id="matrix" aria-labelledby="matrix-heading" className="mt-14 min-w-0 scroll-mt-40">
            <h2 id="matrix-heading" className="text-2xl font-semibold">
              The matrix
            </h2>
            <p className={cn(prose, "mt-4 max-w-3xl")}>
              <strong>
                Read &ldquo;Fails&rdquo; as &ldquo;has a rule that can fail part of this criterion&rdquo;, never as &ldquo;tests this
                criterion&rdquo;.
              </strong>{" "}
              Data extracted on <time dateTime={extractedOn}>{extractedLabel}</time>. The engines are in alphabetical
              order, with this site&apos;s own auditor last and set apart. The table scrolls sideways on a narrow
              screen. The criterion stays in view.
            </p>
            <div className="mt-6">
              <CoverageMatrix engines={engines} rows={rows} principles={principles} caption={caption} />
            </div>
          </section>

          <section id="engines" aria-labelledby="engines-heading" className="mt-16 min-w-0 scroll-mt-40">
            <h2 id="engines-heading" className="text-2xl font-semibold">
              The engines, with version and source
            </h2>
            <p className={cn(prose, "mt-4 max-w-3xl")}>
              <strong>A count of criteria is not a ranking.</strong> The numbers below are criteria, out of {totals.total}.
              They show where each engine has rules. They say nothing about how well a rule works, how much of a
              criterion it reaches, or how many false results it gives, so a higher number is not a better tool. The
              engines are listed alphabetically.
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="Criteria by standing for each engine"
              className="relative mt-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-slate-800 dark:focus-visible:ring-teal-300"
            >
              <table className="w-full border-collapse text-left text-sm">
                <caption className="sr-only">Criteria by standing for each engine</caption>
                <thead>
                  <tr>
                    {["Engine", "Version", ...STAT_COLUMNS.map((column) => STATUS_TEXT[column.status].label), "Rules mapped to a criterion"].map((heading, index) => (
                      <th
                        key={heading}
                        scope="col"
                        className={cn(
                          "border-b border-slate-300 bg-slate-100 px-3 py-3 text-xs font-semibold uppercase tracking-wide text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
                          index >= 2 ? "text-right" : "text-left",
                        )}
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {published.map((engine) => (
                    <EngineRow key={engine.id} engineId={engine.id} />
                  ))}
                </tbody>
                <tbody className="border-t-4 border-slate-400 bg-slate-50 dark:border-slate-500 dark:bg-slate-900/60">
                  {engines
                    .filter((engine) => engine.own)
                    .map((engine) => (
                      <EngineRow key={engine.id} engineId={engine.id} apart />
                    ))}
                </tbody>
              </table>
            </div>

            <div className="mt-10 max-w-3xl space-y-10">
              <article id="engine-axe-core" aria-labelledby="engine-axe-core-heading" className={engineBlock}>
                <h3 id="engine-axe-core-heading" className={engineHeading}>
                  {axe.name} {axe.version}
                </h3>
                <Source engineId="axe-core" />
                {axeNotDefault.length > 0 ? (
                  <p className={note}>Criteria whose only rules are outside the default output: {axeNotDefault.join(", ")}.</p>
                ) : null}
              </article>

              <article id="engine-html-codesniffer" aria-labelledby="engine-htmlcs-heading" className={engineBlock}>
                <h3 id="engine-htmlcs-heading" className={engineHeading}>
                  {htmlcs.name} {htmlcs.version}
                </h3>
                <Source engineId="html-codesniffer" />
                <p className={note}>
                  {htmlcs.usedBy ? (
                    <>
                      This is the engine behind {htmlcs.usedBy.name}&apos;s default runner. {htmlcs.usedBy.name} {htmlcs.usedBy.version}{" "}
                      loads this fork and uses the {htmlcs.usedBy.defaultStandard} standard unless told otherwise.{" "}
                    </>
                  ) : null}
                  {htmlcs.upstream ? (
                    <>
                      {htmlcs.upstream.name}&apos;s own package is at {htmlcs.upstream.version}
                      {latestVersions[htmlcs.upstream.package]?.latest === htmlcs.upstream.version && latestCheck
                        ? `, the latest on npm when checked on ${formatLongDate(latestCheck.checkedOn)}`
                        : ""}
                      .{" "}
                      {forkCheck && forkDetails
                        ? `Compared on ${formatLongDate(forkCheck.checkedOn)}: ${plural(forkDetails.filesChanged.length, "sniff file")} differ, the fork adds ${plural(forkDetails.messagesOnlyInFork.length, "message")}, and ${forkCheck.matched === forkCheck.compared ? "the message levels per criterion are the same" : "the message levels differ for some criteria"}. `
                        : ""}
                    </>
                  ) : null}
                  {htmlcsNoticeOnly.length} of its cells rest on notices alone, which remind a person to check something
                  by hand. {htmlcsNotDefault.length} cells rest only on sniffs outside the default standard.
                  {htmlcsNoSniff.length > 0 ? ` It has no sniff for ${htmlcsNoSniff.length} criteria: ${htmlcsNoSniff.map((row) => row.number).join(", ")}.` : ""}
                </p>
              </article>

              <article id="engine-ibm-equal-access" aria-labelledby="engine-ibm-heading" className={engineBlock}>
                <h3 id="engine-ibm-heading" className={engineHeading}>
                  {ibm.name} {ibm.version}
                </h3>
                <Source engineId="ibm-equal-access" />
                {ibmRecommendationOnly.length > 0 ? (
                  <p className={note}>
                    {ibmRecommendationOnly.length} cells rest on recommendations alone: {ibmRecommendationOnly.join(", ")}. A
                    recommendation is IBM&apos;s word for a best practice, not for a doubt, so read those cells as
                    weaker than the other review cells.
                  </p>
                ) : null}
                {ibmStricter.length > 0 ? (
                  <p className={note}>
                    Rules the default rule set rates more strictly than the WCAG 2.2 rule set: {ibmStricter.join(", ")}.{" "}
                    {ibmCriteriaChanged.length === 0
                      ? "Using the default rule set instead would not change any cell in the table."
                      : `Using the default rule set instead would change these rows: ${ibmCriteriaChanged.map((row) => row.number).join(", ")}.`}
                  </p>
                ) : null}
              </article>

              <article id="engine-lighthouse" aria-labelledby="engine-lighthouse-heading" className={engineBlock}>
                <h3 id="engine-lighthouse-heading" className={engineHeading}>
                  {lighthouse.name} {lighthouse.version}
                </h3>
                <Source engineId="lighthouse" />
                <p className={note}>
                  Its accessibility category lists {lighthouse.rules.length} audits: {lighthouse.rules.length - lighthouseManual} report
                  axe-core rules ({lighthouseInformative} of them informative) and {lighthouseManual} are manual prompts with no
                  test behind them.{" "}
                  {lighthouseHidden.length > 0
                    ? `${plural(lighthouseHidden.length, "audit")} run but ${lighthouseHidden.length === 1 ? "is" : "are"} left out of the report: ${lighthouseHidden.join(", ")}. `
                    : ""}
                  It switches off {lighthouseFacts.switchedOff.length} axe-core rules by name, so they are not reported:{" "}
                  {lighthouseFacts.switchedOff.join(", ")}.
                  {lighthouseTargetSize?.default && axeTargetSize && !axeTargetSize.default
                    ? " It also switches on target-size, which axe-core ships disabled, which is why the two columns differ on 2.5.8."
                    : ""}
                </p>
              </article>

              <article id="engine-alfa" aria-labelledby="engine-alfa-heading" className={engineBlock}>
                <h3 id="engine-alfa-heading" className={engineHeading}>
                  {alfa.name} {alfa.version}
                </h3>
                <Source engineId="alfa" />
                <p className={note}>
                  The package holds {alfaFacts.ruleCount} rules: {alfaFacts.stable} stable, {alfaFacts.experimental} experimental and{" "}
                  {alfaFacts.deprecated} deprecated. {alfaFacts.canAsk} of them can ask a person a question. With nobody answering,{" "}
                  {alfaFacts.canAskAndFailUnanswered} of those still report a failure when they can decide, {alfaFacts.canAskAndReportCannotTell}{" "}
                  report that they cannot tell, {alfaFacts.canAskAndStaySilent} report nothing
                  {alfaFacts.canAskUnknown > 0 ? `, and for ${alfaFacts.canAskUnknown} there is no record either way` : ""}.
                  {alfaAskAndFail.length > 0
                    ? ` The stable ones that still fail are counted as failure rules: ${alfaAskAndFail.map((rule) => `${rule.id} (${rule.criteria.join(", ")})`).join(" and ")}.`
                    : ""}
                </p>
                <p className={note}>
                  W3C&apos;s report decided {alfaFacts.decidedByW3c} of the {alfaFacts.canAsk} rules. It was made with Alfa{" "}
                  {alfaFacts.w3cReport.alfaVersion}
                  {alfaFacts.w3cReport.alfaVersion !== alfa.version ? `, an earlier version than the ${alfa.version} read here` : ""}. The
                  rule&apos;s own tests at {alfa.version} decided the rest, and the script stops if the two ever disagree
                  about whether a rule fails.
                  {unansweredRun
                    ? ` On ${formatLongDate(unansweredRun.checkedOn)} we also ran ${unansweredRun.compared} of these rules in Alfa ${unansweredRun.engineVersion} with nobody answering, and ${unansweredRun.matched} behaved as classified.`
                    : ""}
                </p>
                {alfaSilentCells.length > 0 || alfaUntestedCells.length > 0 || alfaExperimentalCells.length > 0 ? (
                  <p className={note}>
                    {alfaSilentCells.length > 0
                      ? `For ${alfaSilentCells.length} criteria Alfa's stable rules report nothing until a person answers, so the cell reads "${STATUS_TEXT["review-off"].label}": ${alfaSilentCells.join(", ")}. `
                      : ""}
                    {alfaUntestedCells.length > 0
                      ? `${alfaUntestedCells.join(", ")} ${alfaUntestedCells.length === 1 ? "rests" : "rest"} on ${listWords(alfaUntestedRules)} alone. Neither W3C's report nor the rule's own tests cover what ${alfaUntestedRules.length === 1 ? "it does" : "they do"} unanswered, so ${alfaUntestedRules.length === 1 ? "it is" : "they are"} counted the same way.${untestedInRun.length > 0 ? ` In our run, ${untestedInRun.map((entry) => `${entry.rule} gave "${entry.outcomes.join(", ")}" on ${entry.document}`).join(" and ")}.` : ""} `
                      : ""}
                    {alfaExperimentalCells.length > 0 ? `${alfaExperimentalCells.length} more cells rest on experimental rules: ${alfaExperimentalCells.join(", ")}.` : ""}
                  </p>
                ) : null}
                {rulePagesCheck && rulePageDifferences.length > 0 ? (
                  <p className={note}>
                    The package and Siteimprove&apos;s public rule pages do not agree everywhere. When the pages were read on{" "}
                    {formatLongDate(rulePagesCheck.checkedOn)},{" "}
                    {rulePageDifferences.map((entry) => `the page for ${entry.rule} also listed ${entry.onlyOnPage.join(", ")}`).join(" and ")}. The
                    package leaves those mappings out, and this table follows the package.
                  </p>
                ) : null}
              </article>

              <article id="engine-wave" aria-labelledby="engine-wave-heading" className={engineBlock}>
                <h3 id="engine-wave-heading" className={engineHeading}>
                  {wave.name}
                </h3>
                <Source engineId="wave" />
                <p className={note}>
                  The documentation lists {wave.rules.length} items: {waveByType.error} errors, {waveByType.contrast} contrast
                  error, {waveByType.alert} alerts, {waveByType.feature} features, {waveByType.structure} structural elements and{" "}
                  {waveByType.aria} ARIA items. WebAIM does not version it, so this is a snapshot of the day it was read.
                  {waveVerifyOnly.length > 0
                    ? ` ${waveVerifyOnly.length} cells rest only on features, structural elements or ARIA items, which show what is on the page for a person to verify: ${waveVerifyOnly.join(", ")}.`
                    : ""}
                </p>
                <p className={note}>
                  WAVE is © WebAIM. Only the item ids, types and criteria are named here, with a link to{" "}
                  {wave.source.page ? (
                    <a href={wave.source.page} className={inlineLink}>
                      WAVE&apos;s own documentation
                    </a>
                  ) : (
                    "WAVE's own documentation"
                  )}
                  . WebAIM&apos;s descriptions are not copied.{" "}
                  {wave.withheldFromDownloads && wave.source.terms ? (
                    <>
                      <a href={wave.source.terms} className={inlineLink}>
                        WAVE&apos;s terms of use
                      </a>{" "}
                      ask for WebAIM&apos;s permission before WAVE data is redistributed, so WAVE&apos;s items are not
                      in the downloadable rules table. The downloads carry only this site&apos;s reading of WAVE, one
                      status per criterion.
                    </>
                  ) : null}
                </p>
              </article>

              <article id="engine-accessibility-build" aria-labelledby="engine-own-heading" className={engineBlock}>
                <h3 id="engine-own-heading" className={engineHeading}>
                  This site&apos;s URL Auditor
                </h3>
                <Source engineId="accessibility-build" />
                <p className={note}>
                  The{" "}
                  <Link href="/tools/url-accessibility-auditor" className={inlineLink}>
                    URL Accessibility Auditor
                  </Link>{" "}
                  runs {ownFacts.axeRules} axe-core rules and {ownFacts.ownRules} rules of its own, which press Tab through
                  the page, narrow it to 320 pixels, widen the text spacing and read the DOM.
                  {ownAxeVersion && ownAxeVersion !== axe.version
                    ? ` It runs axe-core ${ownAxeVersion}, which is older than the ${axe.version} in the axe-core column, so the two columns can differ.`
                    : ""}{" "}
                  It turns on {ownFacts.experimentalOn.length} rules axe-core marks experimental and reports them for review.
                  {ownFacts.unmapped.length > 0 ? ` ${ownFacts.unmapped.length} of its own rules have no criterion in the code and are left out: ${ownFacts.unmapped.join(", ")}.` : ""}
                </p>
                {ownAdjusted.length > 0 ? (
                  <>
                    <p className={note}>
                      We wrote this tool, so its column is read more strictly than its own labels.{" "}
                      {plural(ownAdjusted.length, "rule")} that the code calls a violation {ownAdjusted.length === 1 ? "is" : "are"} counted
                      as review here:
                    </p>
                    <ul className={cn(prose, "mt-2 list-disc space-y-1.5 pl-5 text-sm")}>
                      {ownAdjusted.map((rule) => (
                        <li key={`${rule.id}-${rule.criteria.join()}`}>
                          <code className={codeClass}>{rule.id}</code> for {rule.criteria.join(", ")}. {rule.adjusted?.reason}
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                {onlyOwnFails.length > 0 ? (
                  <>
                    <p className={note}>
                      It is the only engine here with a default failure rule for {onlyOwnFails.map((row) => row.number).join(", ")}.
                      Weigh that as you would any vendor&apos;s claim about its own tool, and read the conditions:
                    </p>
                    <ul className={cn(prose, "mt-2 list-disc space-y-1.5 pl-5 text-sm")}>
                      {ownCaveats.map((caveat) => (
                        <li key={`${caveat.criterion}-${caveat.rule}`}>
                          {caveat.criterion}, <code className={codeClass}>{caveat.rule}</code>: {caveat.text}
                        </li>
                      ))}
                      {onlyOwnFails
                        .flatMap((row) => rulePageDifferences.filter((entry) => entry.onlyOnPage.includes(row.number)).map((entry) => ({ row, entry })))
                        .map(({ row, entry }) => {
                          const rule = alfa.rules.find((candidate) => candidate.id === entry.rule)
                          return (
                            <li key={`${row.number}-${entry.rule}`}>
                              {row.number}: Siteimprove&apos;s public page for {entry.rule} lists this criterion, although the Alfa
                              package does not map the rule to it.{" "}
                              {rule?.outcome === "failure" && rule.default
                                ? "The rule is stable and decides on its own, so if the page is right, Alfa has a default failure rule here too and this is not the only engine."
                                : "If the page is right, Alfa has a rule here too."}
                            </li>
                          )
                        })}
                      <li>
                        The keyboard and layout steps behind these rules run only when the page leaves enough of the time
                        budget, as the default output above says. On a slow page they are skipped and report nothing.
                      </li>
                    </ul>
                  </>
                ) : null}
              </article>

              <article id="engine-act" aria-labelledby="engine-act-heading" className={engineBlock}>
                <h3 id="engine-act-heading" className={engineHeading}>
                  W3C ACT Rules (context)
                </h3>
                <p className={note}>
                  {coverageDataset.act.note} On {formatLongDate(coverageDataset.act.source.commitDate)} the{" "}
                  <a href={coverageDataset.act.source.page} className={inlineLink}>
                    W3C list
                  </a>{" "}
                  held {actStats.approved} approved rules, {actStats.proposed} proposed and {actStats.deprecated} deprecated. Approved
                  rules test {actStats.criteriaTested.total} of the {totals.total} criteria, and {actStats.criteriaSecondaryOnly.total} more
                  appear only as a secondary requirement, where a rule relates to the criterion without testing it.
                  Read from{" "}
                  <a href={coverageDataset.act.source.url} className={inlineLink}>
                    the mapping file W3C&apos;s pages are built from
                  </a>
                  .
                </p>
                <p className={note}>
                  {coverageDataset.act.notice.replace(` ${coverageDataset.act.licenceUrl}`, "")} The rule ids, statuses and
                  requirement mappings are used under the{" "}
                  <a href={coverageDataset.act.licenceUrl} className={inlineLink}>
                    {coverageDataset.act.licence}
                  </a>
                  .
                </p>
              </article>
            </div>
          </section>

          <section id="gaps" aria-labelledby="gaps-heading" className="mt-16 scroll-mt-40">
            <h2 id="gaps-heading" className="text-2xl font-semibold">
              Criteria with no default failure rule in a published engine
            </h2>
            <p className={cn(prose, "mt-4 max-w-3xl")}>
              For {tp.fail.total} criteria at least one of the {thirdPartyCount} published engines has a failure rule in
              its default output. The other {totals.total - tp.fail.total} are listed here by the best standing any published
              engine has. The lists follow from the table and show what the engines&apos; own material declared on{" "}
              {extractedLabel}. They do not show what is possible in principle.
            </p>

            {tp.rows.failOff.length > 0 ? (
              <>
                <h3 className="mt-8 text-lg font-semibold">
                  A failure rule exists, but outside the default output ({tp.failOff.total})
                </h3>
                <CriteriaList list={tp.rows.failOff} />
              </>
            ) : null}

            <h3 className="mt-8 text-lg font-semibold">
              Review only, in the default output ({tp.review.total})
            </h3>
            <CriteriaList list={tp.rows.review} />

            {tp.rows.reviewOff.length > 0 ? (
              <>
                <h3 className="mt-8 text-lg font-semibold">
                  Review only, and outside the default output ({tp.reviewOff.total})
                </h3>
                <CriteriaList list={tp.rows.reviewOff} />
              </>
            ) : null}

            <h3 className="mt-8 text-lg font-semibold">
              No current rule in any engine ({tp.none.total})
            </h3>
            <CriteriaList list={tp.rows.none} />

            {onlyOwnFails.length > 0 ? (
              <>
                <h3 className="mt-8 text-lg font-semibold">
                  Where this site&apos;s own auditor has a default failure rule ({onlyOwnFails.length})
                </h3>
                <p className={cn(prose, "mt-2 max-w-3xl text-sm")}>
                  These {onlyOwnFails.length} criteria are in the lists above, because no published engine has a default
                  failure rule for them. This site&apos;s URL Auditor does, which is the difference between the{" "}
                  {tp.fail.total} and the {union.fail.total} in the key facts. The conditions on those rules are in{" "}
                  <a href="#engine-accessibility-build" className={inlineLink}>
                    the auditor&apos;s entry
                  </a>
                  .
                </p>
                <CriteriaList list={onlyOwnFails} />
              </>
            ) : null}
          </section>

          <section id="methodology" aria-labelledby="method-heading" className="mt-16 max-w-3xl scroll-mt-40">
            <h2 id="method-heading" className="text-2xl font-semibold">
              Method
            </h2>
            <ul className={cn(prose, "mt-4 list-disc space-y-2 pl-5")}>
              <li>
                A script reads each engine at one exact version. npm packages are checked against the sha512 the
                registry publishes for that version. Files from GitHub are fetched by commit hash, not by a tag that
                could move. Nothing is typed in by hand.
              </li>
              <li>
                For each rule it records the criteria the engine itself maps the rule to, what kind of result the rule
                can report in the engine&apos;s own terms, and whether the engine&apos;s default output includes it. Each
                engine&apos;s entry above says where that comes from.
              </li>
              <li>
                A cell takes the first standing that applies, in the order given under &ldquo;How to read the
                table&rdquo;. Deprecated rules are ignored.
              </li>
              <li>
                A rule only counts as able to fail when it can do so with nobody&apos;s help. For Siteimprove Alfa&apos;s
                rules that can ask a question, that is decided rule by rule from W3C&apos;s implementation report and
                the rule&apos;s own tests. For this site&apos;s own rules it is decided more strictly than the code
                labels them.
              </li>
              <li>
                The list of criteria and levels comes from this site&apos;s WCAG 2.2 data, the same list the{" "}
                <Link href="/wcag" className={linkClass}>
                  criterion pages
                </Link>{" "}
                use.
              </li>
            </ul>
            {recordedChecks.length > 0 ? (
              <>
                <h3 className="mt-8 text-lg font-semibold">Checks against each vendor&apos;s own lists</h3>
                <p className={cn(prose, "mt-2")}>
                  A second script compares the extracted data with what each vendor publishes, and stores what it
                  found with the day it looked. Checks against an engine&apos;s own material at the same version must
                  match in full. Checks against a web page can differ, because the page can be older than the release.
                  {checksRanOn ? ` The script last ran on ${formatLongDate(checksRanOn)}.` : ""}
                </p>
                <ul className={cn(prose, "mt-3 list-disc space-y-3 pl-5 text-sm")}>
                  {recordedChecks.map((check) => {
                    const detail = checkDetail(check)
                    return (
                      <li key={check.id} className="[overflow-wrap:anywhere]">
                        <strong>{check.title}.</strong> Compared with {check.against}. {check.matched} of {check.compared} {check.unit} match.
                        {detail ? ` ${detail}` : ""}
                        {check.differences.length > 0 ? ` Differences: ${check.differences.slice(0, 8).join("; ")}${check.differences.length > 8 ? `; and ${check.differences.length - 8} more` : ""}.` : ""}{" "}
                        Checked on <time dateTime={check.checkedOn}>{formatLongDate(check.checkedOn)}</time>.{" "}
                        <a href={check.url} className={inlineLink}>
                          Source<span className="sr-only"> for the check: {check.title}</span>
                        </a>
                      </li>
                    )
                  })}
                </ul>
              </>
            ) : null}
          </section>

          <section aria-labelledby="limits-heading" className="mt-14 max-w-3xl">
            <h2 id="limits-heading" className="text-2xl font-semibold">
              Limits
            </h2>
            <ul className={cn(prose, "mt-4 list-disc space-y-2 pl-5")}>
              <li>
                This is metadata, not behaviour. Apart from the small Alfa run described above, no engine was run on a
                page for this dataset. A rule that exists can still miss real cases or flag sound ones. For measured
                results, see the{" "}
                <Link href={AUTOMATED_COVERAGE.benchmarkRoute} className={linkClass}>
                  testing tools benchmark
                </Link>
                .
              </li>
              <li>
                The mapping is each engine&apos;s own view. Engines map similar checks to different criteria, or to none.
                {waveEmptyHeading && axeEmptyHeading && axeEmptyHeading.criteria.length === 0
                  ? ` WAVE maps an empty heading to ${waveEmptyHeading.criteria.join(", ")}, while axe-core tags its empty-heading rule as best practice with no criterion.`
                  : ""}
              </li>
              <li>
                The review standings mix different things: results an engine could not settle, reminders to check by
                hand, best-practice recommendations and items shown for a person to verify. The line under a label
                says when a cell rests only on the weaker kinds.
              </li>
              <li>
                &ldquo;Default&rdquo; means the engine&apos;s own default. Products built on an engine switch rules on and
                off and hide some results, so what a browser extension or a hosted scanner shows can differ from the
                engine it uses.
              </li>
              {alfaFacts.w3cReport.alfaVersion !== alfa.version ? (
                <li>
                  W3C&apos;s implementation report for Alfa was made with version {alfaFacts.w3cReport.alfaVersion}, not the{" "}
                  {alfa.version} read here. Where it decided how a rule is counted, the rule&apos;s tests at {alfa.version} agree.
                </li>
              ) : null}
              <li>
                Only engines whose rule metadata is public are here. An engine that does not publish its rules cannot be
                read this way.
              </li>
              <li>
                Engines change with every release. This page describes the versions named, as read on {extractedLabel}.
              </li>
              <li>
                Found an error? Tell us through the{" "}
                <Link href="/contact" className={linkClass}>
                  contact page
                </Link>
                . See also our{" "}
                <Link href="/corrections-policy" className={linkClass}>
                  corrections policy
                </Link>
                .
              </li>
            </ul>
          </section>

          <section id="reproduce" aria-labelledby="reproduce-heading" className="mt-14 max-w-3xl scroll-mt-40">
            <h2 id="reproduce-heading" className="text-2xl font-semibold">
              How to reproduce it
            </h2>
            <p className={cn(prose, "mt-4")}>
              The scripts are in the{" "}
              <a href={scriptsUrl} className={linkClass}>
                site&apos;s public repository
              </a>
              . With Node 22.18 or later and the repository&apos;s dependencies installed, run:
            </p>
            <pre
              tabIndex={0}
              className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-sm leading-6 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:focus-visible:ring-teal-300"
            >
              <code>
                {"node scripts/research/wcag-automation-coverage/extract.mjs\nnode scripts/research/wcag-automation-coverage/verify.mjs --write"}
              </code>
            </pre>
            <p className={cn(prose, "mt-4")}>
              The first command downloads the pinned packages and source files to a temporary folder, checks them, and
              writes the rules to the JSON this page reads. It installs nothing. The second compares the result with
              the vendors&apos; own lists, stores what it found with the date, and stops with an error if a check
              against an engine&apos;s own material fails. A new extraction keeps the checks already stored, with their
              own dates, until the second command is run again. Two of the Alfa checks load and run Alfa itself, so
              they need a copy of it installed outside the repository and named with{" "}
              <code className={codeClass}>--alfa-modules</code>. Without it they keep the result and date they had. To move an engine to a newer release, change its
              entry in <code className={codeClass}>sources.mjs</code> and run both. WAVE&apos;s item documentation has no
              version, so a rerun reads whatever WebAIM serves that day.
            </p>
          </section>

          <MethodologySection
            id="sources"
            title="Sources"
            summary="Every engine, the version read, where it was read from and its licence."
            className="mt-14 border-slate-200 dark:border-slate-800"
            defaultExpanded
            dataSources={[
              ...coverageDataset.engines.map((engine) => ({
                name: `${engine.name}${engine.version ? ` ${engine.version}` : ""} (${engine.maker})`,
                url: engine.source.repository ?? engine.source.page ?? engine.source.url,
                description: `${engine.source.read.replace(/\.$/, "")}. Licence: ${engine.licence.replace(/\.$/, "")}.`,
              })),
              ...(alfa.source.evidence ?? []).map((evidence) => ({
                name: evidence.name,
                url: evidence.url,
                description: `${evidence.read}.${evidence.alfaVersion ? ` Made with Alfa ${evidence.alfaVersion}.` : ""}`,
              })),
              ...(wave.source.help ? [{ name: "WAVE help", url: wave.source.help.url, description: `What WAVE's item types mean, read on ${formatLongDate(wave.source.help.readOn)}.` }] : []),
              {
                name: "W3C ACT Rules",
                url: coverageDataset.act.source.page,
                description: `${coverageDataset.act.source.read} ${coverageDataset.act.notice.replace(` ${coverageDataset.act.licenceUrl}`, "")} Licence: ${coverageDataset.act.licence}.`,
              },
              {
                name: "Web Content Accessibility Guidelines (WCAG) 2.2",
                url: "https://www.w3.org/TR/WCAG22/",
                description: "The success criteria and their levels, through this site's WCAG data.",
              },
            ]}
            sampleSize={`${totals.total} success criteria, ${engines.length} engines`}
            dateRange={`Extracted on ${extractedLabel}`}
            lastUpdated={extractedLabel}
          />

          <p id="licence" className={cn(prose, "mt-6 max-w-3xl scroll-mt-40 text-sm")}>
            <strong>Licence of the dataset.</strong> The compilation may be reused with credit to Accessibility.build
            and a link to this page. Rule ids and mappings come from each engine&apos;s own material, which stays under
            that engine&apos;s licence, named above. WAVE is © WebAIM and is not ours to pass on: under{" "}
            {wave.source.terms ? (
              <a href={wave.source.terms} className={linkClass}>
                WAVE&apos;s terms of use
              </a>
            ) : (
              "WAVE's terms of use"
            )}
            , WAVE&apos;s items are left out of the downloadable rules table. The ACT rule data is{" "}
            {coverageDataset.act.notice.replace(` ${coverageDataset.act.licenceUrl}`, "").replace(/\.$/, "")}, used under the{" "}
            <a href={coverageDataset.act.licenceUrl} className={linkClass}>
              {coverageDataset.act.licence}
            </a>
            , from{" "}
            <a href={coverageDataset.act.source.page} className={linkClass}>
              W3C&apos;s ACT Rules pages
            </a>
            .
          </p>

          <NextStep
            source="research_wcag_automation_coverage"
            className="mt-16 max-w-4xl"
            heading="See what an automated scan finds on your own page"
            body="Paste the address of a live page. The free scan runs the URL Auditor in this table: axe-core plus keyboard, reflow and text-spacing checks. As the table shows, rules reach only part of WCAG, so read a clean result as a first pass."
            link={{
              label: `Fixed-price WCAG 2.2 AA audits from ${formatServicePrice(serviceStartingPrices.audits)}`,
              href: "/services/accessibility-audits",
              description: "A person tests every criterion in scope, including the parts of a criterion that no rule can judge. Each package states its sample, timeline, report contents and retests before you pay.",
            }}
          />

          <div id="faq" className="mt-16 max-w-3xl scroll-mt-40">
            <FaqSection faqs={faqs} />
          </div>

          <div id="download-report" className="mt-16 scroll-mt-40">
            <DatasetDownloads
              dataset="wcag-automation-coverage"
              name="WCAG 2.2 success criteria and testing engine rules"
              description={`For ${engines.length} automated accessibility testing engines: the standing of each engine on every WCAG 2.2 success criterion, and${withheldNames.length > 0 ? ` for every engine except ${listWords(withheldNames)},` : ""} each rule, the criteria the engine maps it to and the kind of result it can report. Read from each engine's own material at pinned versions.`}
              pageUrl={pageUrl}
              datePublished={datePublished}
              dateModified={dateModified}
              temporalCoverage="2026"
              keywords={["WCAG 2.2", "automated accessibility testing", "axe-core", "Lighthouse", "IBM Equal Access", "HTML_CodeSniffer", "Siteimprove Alfa", "ACT Rules"]}
              attribution="the engines named on this page"
              licence={{
                url: `${pageUrl}#licence`,
                text: "The compilation may be reused with credit to Accessibility.build. Rule ids and mappings stay under each engine's own licence. WAVE's items are not in the rules table, because WAVE's terms of use ask for WebAIM's permission before WAVE data is redistributed.",
              }}
              tables={[
                { key: "matrix", label: "Matrix: one row per criterion" },
                { key: "rules", label: "Rules, without WAVE's items" },
                { key: "engines", label: "Engines, versions and sources" },
                { key: "act", label: "W3C ACT rules" },
                { key: "checks", label: "Checks against vendors' lists" },
              ]}
            />
          </div>

          <div className="mt-12">
            <RelatedContent
              excludeUrl={ROUTE}
              content="automated accessibility testing axe lighthouse WAVE pa11y IBM equal access tools WCAG criteria rules manual testing"
              maxItems={3}
            />
          </div>
        </div>
      </div>
    </>
  )
}
