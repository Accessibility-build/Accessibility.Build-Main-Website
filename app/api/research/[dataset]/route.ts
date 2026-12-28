import { NextRequest, NextResponse } from "next/server"
import {
  keyRulings,
  lawsuitSummary,
  lawsuitsByIndustry,
  lawsuitsByYear,
  settlementData,
  topStates,
} from "@/lib/data/lawsuit-statistics"
import { accessibilityLaws, lawsSummary } from "@/lib/data/accessibility-laws"
import { getRouteDate } from "@/lib/site-routes"
import snapshot from "@/lib/data/accessibility-snapshot.json"
import disability from "@/lib/data/disability-statistics.json"
import eaa from "@/lib/data/european-accessibility-act.json"
import eaaPenalties from "@/lib/data/eaa-penalties.json"
import section508 from "@/lib/data/section-508-assessment.json"
import salary from "@/lib/data/accessibility-salary.json"
import byIndustry from "@/lib/data/accessibility-by-industry.json"
import byTechnology from "@/lib/data/accessibility-by-technology.json"
import agentReadiness from "@/lib/data/agent-readiness-2026.json"
import statements from "@/lib/data/accessibility-statements-2026.json"
import screenReaderSurvey from "@/lib/data/screen-reader-survey-2026.json"
import govPdfs from "@/lib/data/government-pdf-accessibility-2026.json"
import wad from "@/lib/data/wad-monitoring-2022-2024.json"
import sebi from "@/lib/data/sebi-digital-accessibility-2026.json"
import euRetail from "@/lib/data/wcag-2-2-eu-retail-2026.json"
import { WEBAIM_LICENCE } from "@/lib/data/webaim-licence"
import { buildCoverageTables, coverageExtra, extractedOn as automationCoverageExtractedOn } from "@/components/research/automation-coverage/coverage"
import { data as componentLibraries, datasetTables as componentLibraryTables } from "@/components/research/component-benchmark/data"

// Machine-readable access to every research dataset on the site.
//
// AI agents and answer engines retrieve what they can parse. A JSON document
// with a stable URL, a licence and a last-updated date is something they can
// use directly; a rendered chart is not. Each dataset is served whole as JSON,
// and each tabular part of it as CSV, so the same numbers the pages show can
// be pulled by a script, a spreadsheet, or a model.
//
// GET /api/research/<dataset>              -> JSON, the whole dataset
// GET /api/research/<dataset>?table=<name> -> JSON, one table
// GET /api/research/<dataset>?table=<name>&format=csv -> CSV

export const dynamic = "force-dynamic"

const LICENCE = "https://creativecommons.org/licenses/by/4.0/"
const ATTRIBUTION = "Accessibility.build, https://accessibility.build/research"

type Row = Record<string, unknown>

interface Dataset {
  name: string
  page: string
  lastUpdated: string
  tables: Record<string, Row[]>
  extra?: Record<string, unknown>
  /** Overrides the default CC BY 4.0 licence for third-party data with its own terms. */
  licence?: string
}

// site-scan summaries hold nested objects; flatten them for CSV rows.
type ScanSummary = Record<string, unknown>
function siteScanOverall(s: ScanSummary) {
  const { notMeasurable, overlayVendors, topHomeRules, ...rest } = s
  return { ...rest, notMeasurable, overlayVendors }
}
function siteScanGroups(groups: Record<string, ScanSummary>, anyNew?: Record<string, { share: number | null }>): Row[] {
  return Object.entries(groups).map(([group, s]) => {
    const { notMeasurable, overlayVendors, topHomeRules, ...rest } = s
    return { group, ...rest, ...(anyNew ? { anyNewCriterionShare: anyNew[group]?.share ?? null } : {}) }
  })
}

function build(): Record<string, Dataset> {
  return {
    lawsuits: {
      name: "US website accessibility lawsuits",
      page: "https://accessibility.build/research/accessibility-lawsuits",
      lastUpdated: getRouteDate("/research/accessibility-lawsuits") ?? "2026-12-12",
      tables: {
        byYear: lawsuitsByYear as unknown as Row[],
        byIndustry: lawsuitsByIndustry as unknown as Row[],
        settlements: settlementData.map((s) => ({
          category: s.category,
          averageCost: s.averageCost,
          medianCost: s.medianCost,
          rangeMin: s.range.min,
          rangeMax: s.range.max,
        })),
        keyRulings: keyRulings as unknown as Row[],
        topStates: topStates as unknown as Row[],
      },
      extra: { summary: lawsuitSummary },
    },
    laws: {
      name: "Accessibility laws by jurisdiction",
      page: "https://accessibility.build/research/accessibility-laws",
      lastUpdated: getRouteDate("/research/accessibility-laws") ?? "2026-12-12",
      tables: {
        laws: accessibilityLaws.map((l) => ({
          ...l,
          appliesTo: l.appliesTo.join("; "),
          enforcement: l.enforcement.join("; "),
          penalties: JSON.stringify(l.penalties),
        })),
      },
      extra: { summary: lawsSummary },
    },
    "state-of-accessibility": {
      name: "State of web accessibility (WebAIM Million synthesis)",
      page: "https://accessibility.build/research/state-of-accessibility",
      lastUpdated: snapshot.lastUpdated,
      licence: WEBAIM_LICENCE.url,
      tables: {
        topViolations: snapshot.topViolations as Row[],
        yearOverYearTrends: snapshot.yearOverYearTrends as Row[],
      },
      extra: {
        keyFindings: snapshot.keyFindings,
        contextFindings: snapshot.contextFindings,
        structuralFindings: snapshot.structuralFindings,
        sources: snapshot.sources,
      },
    },
    "disability-statistics": {
      name: "US disability prevalence (CDC BRFSS)",
      page: "https://accessibility.build/research/disability-statistics",
      lastUpdated: disability.lastUpdated,
      tables: { types: disability.types as Row[], trend: disability.trend as Row[] },
      extra: { source: disability.source, dataYear: disability.dataYear },
    },
    "european-accessibility-act": {
      name: "European Accessibility Act tracker",
      page: "https://accessibility.build/research/european-accessibility-act",
      lastUpdated: eaa.lastUpdated,
      tables: { keyDates: eaa.keyDates as Row[] },
      extra: {
        directive: eaa.directive,
        transposition: eaa.transposition,
        otherTransitionalRules: eaa.otherTransitionalRules,
        pendingLegislation: eaa.pendingLegislation,
        enforcementDataStatus: eaa.enforcementDataStatus,
      },
    },
    "eaa-penalties": {
      name: "EAA penalties by Member State",
      page: "https://accessibility.build/research/eaa-penalties",
      lastUpdated: eaaPenalties.checkedOn,
      tables: {
        routes: (eaaPenalties.states as unknown as { code: string; name: string; law: string; lawUrl: string; routes: Row[] }[]).flatMap((state) =>
          state.routes.map((route) => ({
            code: state.code,
            country: state.name,
            law: state.law,
            lawUrl: state.lawUrl,
            ...route,
          })),
        ) as Row[],
      },
      extra: { notLegalAdvice: true },
    },
    "wcag-automation-coverage": {
      name: "WCAG 2.2 success criteria and testing engine rules",
      page: "https://accessibility.build/research/wcag-automation-coverage",
      lastUpdated: automationCoverageExtractedOn,
      licence: "https://accessibility.build/research/wcag-automation-coverage#licence",
      tables: buildCoverageTables(),
      extra: coverageExtra(),
    },
    "component-library-accessibility-2026": {
      name: "Keyboard and ARIA checks on React component library documentation demos",
      page: "https://accessibility.build/research/component-library-accessibility-2026",
      lastUpdated: componentLibraries.testedBetween.to.slice(0, 10),
      tables: componentLibraryTables(),
      extra: {
        measuredOn: componentLibraries.measuredOn,
        testedBetween: componentLibraries.testedBetween,
        runs: componentLibraries.runs,
        tools: componentLibraries.tools,
        basis: componentLibraries.basis,
        preparation: componentLibraries.preparation,
        outcomes: componentLibraries.outcomes,
        patterns: componentLibraries.patterns,
        libraries: componentLibraries.libraries,
        optionalKeysNotTested: componentLibraries.optionalKeysNotTested,
        limitations: componentLibraries.limitations,
        sources: componentLibraries.sources,
        corrections: componentLibraries.corrections,
        scripts: "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/component-library-benchmark",
      },
    },
    "section-508": {
      name: "Section 508 federal agency assessment",
      page: "https://accessibility.build/research/section-508-assessment",
      lastUpdated: section508.lastUpdated,
      tables: {
        agencies: section508.agencies as Row[],
        levels: (section508.levels as string[]).map((level, rank) => ({ rank: rank + 1, level })),
        factors: section508.factors as Row[],
      },
      extra: { fiscalYear: section508.fiscalYear, source: section508.source },
    },
    salary: {
      name: "Digital accessibility salary survey",
      page: "https://accessibility.build/research/accessibility-salary",
      lastUpdated: salary.lastUpdated,
      licence: WEBAIM_LICENCE.url,
      tables: {
        byLocation: salary.byLocation as Row[],
        byExperience: salary.byExperience as Row[],
        byWorkLocation: salary.byWorkLocation as Row[],
        byOrgSize: salary.byOrgSize as Row[],
        byDisability: salary.byDisability as Row[],
      },
      extra: { overall: salary.overall, responses: salary.responses, source: salary.source },
    },
    "by-industry": {
      name: "Accessibility errors by industry (WebAIM Million)",
      page: "https://accessibility.build/research/accessibility-by-industry",
      lastUpdated: byIndustry.lastUpdated,
      licence: WEBAIM_LICENCE.url,
      tables: { categories: byIndustry.categories as Row[], languages: byIndustry.languages as Row[] },
      extra: { baselineErrors: byIndustry.baselineErrors, source: byIndustry.source },
    },
    "by-technology": {
      name: "Accessibility errors by technology stack (WebAIM Million)",
      page: "https://accessibility.build/research/accessibility-by-technology",
      lastUpdated: byTechnology.lastUpdated,
      licence: WEBAIM_LICENCE.url,
      tables: Object.fromEntries(
        (byTechnology.groups as { id: string; label: string; rows: Row[] }[]).map((g) => [g.id, g.rows]),
      ),
      extra: { baselineErrors: byTechnology.baselineErrors, source: byTechnology.source },
    },
    "agent-readiness": {
      name: "AI agent readiness of UK home pages, 2026",
      page: "https://accessibility.build/research/ai-agent-readiness",
      lastUpdated: agentReadiness.corrections[agentReadiness.corrections.length - 1]?.date ?? agentReadiness.measuredOn,
      tables: {
        ftse100: agentReadiness.groups.ftse100.sites as Row[],
        councils: agentReadiness.groups.councils.sites as Row[],
      },
      extra: {
        method: agentReadiness.method,
        measuredOn: agentReadiness.measuredOn,
        corrections: agentReadiness.corrections,
        ftse100Summary: { ...agentReadiness.groups.ftse100, sites: undefined },
        councilsSummary: { ...agentReadiness.groups.councils, sites: undefined },
      },
    },
    "screen-reader-survey": {
      name: "WebAIM Screen Reader User Survey #11 (2026) compared with #10 (2024)",
      page: "https://accessibility.build/research/screen-reader-survey-2026",
      lastUpdated: screenReaderSurvey.lastUpdated,
      licence: screenReaderSurvey.licenceUrl,
      tables: {
        // One table per question asked in both surveys: both percentages and the
        // percentage-point change. Single-survey questions are in data.questions.
        ...Object.fromEntries(
          (screenReaderSurvey.questions as { id: string; availability: string; comparison?: Row[] }[])
            .filter((q) => q.availability === "both")
            .map((q) => [q.id, q.comparison ?? []]),
        ),
        primaryByRegion: screenReaderSurvey.primaryByRegion.rows as Row[],
      },
      extra: {
        surveys: screenReaderSurvey.surveys,
        comparisonNote: screenReaderSurvey.comparisonNote,
        licenceNote: screenReaderSurvey.licenceNote,
        questions: screenReaderSurvey.questions,
        publishedProseFigures: screenReaderSurvey.publishedProseFigures,
        survey10OnlyProblematicItems: screenReaderSurvey.survey10OnlyProblematicItems,
      },
    },
    "government-pdfs": {
      name: "Accessibility of PDFs on US state and local government websites, 2026",
      page: "https://accessibility.build/research/government-pdf-accessibility-2026",
      lastUpdated: govPdfs.measuredOn,
      tables: {
        governments: govPdfs.governmentsIncluded.map(({ domains, ...g }) => ({ ...g, domains: domains.join(" ") })) as Row[],
        byYear: govPdfs.byYear as Row[],
        byProducer: govPdfs.byProducer as Row[],
        uaFailures: govPdfs.topUaFailures as Row[],
        excluded: govPdfs.governmentsExcluded.map(({ domains, ...g }) => ({ ...g, domains: domains.join(" ") })) as Row[],
      },
      extra: {
        method: {
          crawls: govPdfs.crawls,
          perGovernmentSample: govPdfs.perGovernmentSample,
          minEligible: govPdfs.minEligible,
          verapdfVersion: govPdfs.verapdfVersion,
          archive: govPdfs.archive,
          crosscheck: govPdfs.crosscheck,
          scripts: "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/title-ii-documents",
        },
        overall: govPdfs.overall,
        byType: govPdfs.byType,
        forms: govPdfs.forms,
      },
    },
    "sebi-accessibility": {
      name: "Accessibility of SEBI-regulated entities' websites, November 2026",
      page: "https://accessibility.build/research/sebi-digital-accessibility-2026",
      lastUpdated: sebi.measuredOn,
      tables: {
        byGroup: siteScanGroups(sebi.byGroup),
        topRules: sebi.overall.topHomeRules as Row[],
        circulars: sebi.circulars as Row[],
        tested: sebi.tested as Row[],
      },
      extra: { overall: siteScanOverall(sebi.overall), byRole: sebi.byRole, frame: sebi.frame, axeVersion: sebi.axeVersion, scanner: "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/site-scan" },
    },
    "eu-retail-wcag22": {
      name: "WCAG 2.2 checks on EU online retailers, November 2026",
      page: "https://accessibility.build/research/wcag-2-2-eu-retail-2026",
      lastUpdated: euRetail.measuredOn,
      tables: {
        byGroup: siteScanGroups(euRetail.byGroup, euRetail.anyNewByGroup),
        topRules: euRetail.overall.topHomeRules as Row[],
        tested: [
          ...euRetail.tested.map((t) => ({ name: t.name, market: t.group, status: t.measurable ? "measured" : "not measurable" })),
          ...euRetail.skipped.map((t) => ({ name: t.name, market: t.market, status: "skipped: blocked automated browser" })),
        ] as Row[],
      },
      extra: { overall: siteScanOverall(euRetail.overall), anyNewCriterion: euRetail.anyNewCriterion, byRole: euRetail.byRole, frame: euRetail.frame, axeVersion: euRetail.axeVersion, scanner: "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/site-scan" },
    },
    "wad-monitoring": {
      name: "Web Accessibility Directive national monitoring reports, 2022 to 2024",
      page: "https://accessibility.build/research/wad-monitoring-2022-2024",
      lastUpdated: wad.compiledOn,
      tables: {
        countries: wad.countries.map((c) => ({
          country: c.country,
          code: c.code,
          status: c.status,
          monitoringBody: c.body,
          reportUrl: c.reportUrl,
          simplifiedChecks: c.simplified,
          simplifiedCountBasis: c.simplifiedHow,
          inDepthWebsites: c.inDepth,
          inDepthCountBasis: c.inDepthHow,
          inDepthApps: c.apps,
          appsCountBasis: c.appsHow,
          en301549Version: c.en301549,
          headlineMeasure: c.metricLabel,
          noFullyConformantInDepthSite: c.zeroFullyConformantInDepth,
          headline: c.lead,
          topFailures: c.topFailures.join(" "),
        })) as Row[],
        statements: wad.statements as Row[],
        failures: wad.failureTally as Row[],
      },
      extra: {
        totals: wad.totals,
        missing: wad.missing,
        commissionIndex: wad.commissionIndexUrl,
        extraction: "https://github.com/Accessibility-build/Accessibility.Build-Main-Website/tree/main/scripts/research/wad-monitoring",
      },
    },
    "accessibility-statements": {
      name: "Accessibility statements of UK councils and FTSE 100 company websites, 2026",
      page: "https://accessibility.build/research/accessibility-statements-2026",
      lastUpdated: statements.corrections[statements.corrections.length - 1]?.date ?? statements.measuredOn,
      tables: {
        councils: statements.groups.councils.sites as Row[],
        ftse100: statements.groups.ftse100.sites as Row[],
        councilFailures: statements.groups.councils.mandatoryFailures as Row[],
        ftse100Failures: statements.groups.ftse100.mandatoryFailures as Row[],
      },
      extra: {
        method: statements.method,
        councilsSummary: { ...statements.groups.councils, sites: undefined, mandatoryFailures: undefined },
        ftse100Summary: { ...statements.groups.ftse100, sites: undefined, mandatoryFailures: undefined },
      },
    },
  }
}

function csvCell(v: unknown): string {
  const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

function toCsv(rows: Row[]): string {
  const cols = Array.from(rows.reduce((set, r) => (Object.keys(r).forEach((k) => set.add(k)), set), new Set<string>()))
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n"
}

export async function GET(request: NextRequest, context: { params: Promise<{ dataset: string }> }) {
  const { dataset } = await context.params
  const all = build()
  const ds = all[dataset]
  if (!ds) {
    return NextResponse.json(
      { error: "Unknown dataset", available: Object.keys(all).map((k) => `/api/research/${k}`) },
      { status: 404 },
    )
  }
  const url = new URL(request.url)
  const table = url.searchParams.get("table")
  const format = url.searchParams.get("format")

  if (table) {
    const rows = ds.tables[table]
    if (!rows) {
      return NextResponse.json({ error: "Unknown table", available: Object.keys(ds.tables) }, { status: 404 })
    }
    if (format === "csv") {
      return new NextResponse(toCsv(rows), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="accessibility-build-${dataset}-${table}.csv"`,
          "Cache-Control": "public, max-age=3600, s-maxage=86400",
          "X-Licence": ds.licence ?? LICENCE,
        },
      })
    }
    return NextResponse.json({ dataset, table, name: ds.name, page: ds.page, lastUpdated: ds.lastUpdated, licence: ds.licence ?? LICENCE, attribution: ATTRIBUTION, rows })
  }

  return NextResponse.json(
    {
      dataset,
      name: ds.name,
      page: ds.page,
      lastUpdated: ds.lastUpdated,
      licence: ds.licence ?? LICENCE,
      attribution: ATTRIBUTION,
      tables: Object.fromEntries(Object.entries(ds.tables).map(([k, v]) => [k, { rows: v.length, csv: `/api/research/${dataset}?table=${k}&format=csv`, json: `/api/research/${dataset}?table=${k}` }])),
      data: { ...ds.tables, ...(ds.extra ?? {}) },
    },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  )
}
