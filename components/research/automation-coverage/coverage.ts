import dataset from "@/lib/data/wcag-automation-coverage.json"
import { wcagCriteria } from "@/lib/wcag-data"
import { wcagPath } from "@/lib/wcag-pages"
import { STATUS_ORDER, STATUS_TEXT, type ActLink, type CellStatus, type MatrixCell, type MatrixEngine, type MatrixRow, type MatrixRule, type RuleOutcome, type WcagLevel } from "./types"

// Joins the generated dataset (lib/data/wcag-automation-coverage.json, written by
// scripts/research/wcag-automation-coverage/extract.mjs and verify.mjs) with the site's list of
// WCAG 2.2 success criteria, and works out every figure the research page and the dataset API
// print.
//
// Nothing is counted in the JSON itself, and no criterion count is typed anywhere: the criteria
// come from lib/wcag-data.ts, so the totals follow that file.
//
// Server-side only. It imports the whole dataset, so client components must import ./types instead.

export interface DatasetRule {
  id: string
  criteria: string[]
  outcome: RuleOutcome
  engineOutcome: string
  /** The engine's word for a review result that is weaker than "needs review", in the plural. */
  soft?: string
  default: boolean
  defaultNote?: string
  deprecated?: boolean
  mode?: string
  hidden?: boolean
  source?: string
  defaultPolicyOutcome?: string
  /** Alfa: the rule can put a question to a person, and what it does when nobody answers. */
  asks?: boolean
  unaided?: "fails" | "asks" | "silent" | "unknown"
  /** This site's auditor: a condition on the outcome, or a move to review, with the reason. */
  caveat?: string
  adjusted?: { from: string; to: string; reason: string }
}

interface DatasetSource {
  kind: string
  package?: string
  version?: string
  url?: string
  /** The same source as a page for people, when there is one. */
  page?: string
  integrity?: string
  repository?: string
  commit?: string
  retrievedOn?: string
  sha256?: string
  read: string
  axeCore?: { version: string; integrity: string }
  help?: { url: string; readOn: string; phrasesFound?: string[] }
  terms?: string
  evidence?: { name: string; url: string; alfaVersion?: string; lastModified?: string; read: string }[]
}

export interface DatasetEngine {
  id: string
  name: string
  maker: string
  version: string | null
  /** The day the version was published, and what that day is. */
  published: string | null
  publishedBasis?: string
  /** axe-core: the date its changelog gives the version, when that differs from the publish date. */
  changelogDate?: string
  licence: string
  source: DatasetSource
  /** WAVE: its items are shown on the page with credit, but left out of the downloads. */
  withheldFromDownloads?: boolean
  usedBy?: { name: string; version: string; published: string; repository: string; defaultStandard: string; includesWarnings: boolean; includesNotices: boolean }
  upstream?: { name: string; package: string; version: string; published: string }
  definitions?: { violation: string; needsReview: string; recommendation: string; from: string }
  mapping: string
  defaultRun: string
  outcomeBasis: string
  facts: Record<string, unknown>
  rules: DatasetRule[]
}

interface ActRule {
  id: string
  status: "approved" | "proposed" | "deprecated"
  type: string
  url: string
  criteria: string[]
  secondaryCriteria: string[]
}

/** One comparison recorded by verify.mjs --write. */
export interface CoverageCheck {
  id: string
  engine: string
  engineVersion: string | null
  title: string
  against: string
  url: string
  checkedOn: string
  strict: boolean
  unit: string
  compared: number
  matched: number
  differences: string[]
  details?: Record<string, unknown>
}

interface CoverageDataset {
  name: string
  extractedOn: string
  note: string
  counting: string
  outcomes: Record<RuleOutcome, string>
  engines: DatasetEngine[]
  act: {
    name: string
    note: string
    licence: string
    licenceUrl: string
    notice: string
    source: { repository: string; commit: string; commitDate: string; url: string; page: string; read: string }
    facts: { ruleCount: number; approved: number; proposed: number; deprecated: number }
    rules: ActRule[]
  }
  checks: { ranOn: string; datasetExtractedOn: string; items: CoverageCheck[] } | null
}

const data = dataset as unknown as CoverageDataset

export const coverageDataset = data
export const extractedOn = data.extractedOn

const OWN_ENGINE = "accessibility-build"

const COLUMN_LABEL: Record<string, string> = {
  "axe-core": "axe-core",
  lighthouse: "Lighthouse",
  wave: "WAVE",
  "ibm-equal-access": "IBM Equal Access",
  "html-codesniffer": "HTML_CodeSniffer",
  alfa: "Siteimprove Alfa",
  [OWN_ENGINE]: "URL Auditor",
}

function formatDate(iso: string, month: "long" | "short"): string {
  const parsed = new Date(`${iso}T00:00:00Z`)
  return Number.isNaN(parsed.getTime()) ? iso : parsed.toLocaleDateString("en-GB", { day: "numeric", month, year: "numeric", timeZone: "UTC" })
}

export const formatLongDate = (iso: string) => formatDate(iso, "long")

function versionLabel(engine: DatasetEngine): string {
  if (engine.version) return engine.version
  if (engine.source.retrievedOn) return `read ${formatDate(engine.source.retrievedOn, "short")}`
  if (engine.source.axeCore) return `this site, axe-core ${engine.source.axeCore.version}`
  return "not versioned"
}

/** The rules an engine maps to one criterion, deprecated ones included so they can be shown. */
function rulesFor(engine: DatasetEngine, criterion: string): DatasetRule[] {
  return engine.rules.filter((rule) => rule.criteria.includes(criterion))
}

type CountedRule = Pick<DatasetRule, "outcome" | "default" | "deprecated">

/** The rules a status rests on. Deprecated rules and rules that cannot report never count. */
function decidingRules<Rule extends CountedRule>(rules: Rule[], status: CellStatus): Rule[] {
  const live = rules.filter((rule) => !rule.deprecated)
  if (status === "fail") return live.filter((rule) => rule.outcome === "failure" && rule.default)
  if (status === "fail-off") return live.filter((rule) => rule.outcome === "failure")
  if (status === "review") return live.filter((rule) => rule.outcome === "review" && rule.default)
  if (status === "review-off") return live.filter((rule) => rule.outcome === "review")
  return []
}

/** The classification: the first status, in order, that has at least one rule to rest on. */
export function statusOf(rules: CountedRule[]): CellStatus {
  return STATUS_ORDER.find((status) => status === "none" || decidingRules(rules, status).length > 0) ?? "none"
}

const unique = (values: string[]) => Array.from(new Set(values))

/** The engine's word for the rules a review standing rests on, when every one of them is of a weaker kind. */
function weakOf(rules: DatasetRule[], status: CellStatus): string | undefined {
  if (status !== "review" && status !== "review-off") return undefined
  const deciding = decidingRules(rules, status)
  return deciding.length > 0 && deciding.every((rule) => rule.soft) ? unique(deciding.map((rule) => rule.soft as string)).join(" and ") : undefined
}

/** The short line under a cell's label. */
function whyOf(rules: DatasetRule[], status: CellStatus): string | undefined {
  const deciding = decidingRules(rules, status)
  const parts: string[] = []
  if (status === "fail-off" || status === "review-off") parts.push(...unique(deciding.map((rule) => rule.defaultNote ?? "not in the default output")))
  const weak = weakOf(rules, status)
  if (weak) parts.push(`${weak} only`)
  if (status === "fail" && deciding.length > 0 && deciding.every((rule) => rule.caveat)) parts.push("with a condition, see the rule list")
  return parts.length > 0 ? parts.join("; ") : undefined
}

const OUTCOME_RANK: Record<RuleOutcome, number> = { failure: 0, review: 1, none: 2 }

function toMatrixRule(rule: DatasetRule): MatrixRule {
  const entry: MatrixRule = { id: rule.id, outcome: rule.outcome, says: rule.engineOutcome }
  if (!rule.default && rule.defaultNote) entry.off = rule.defaultNote
  if (rule.deprecated) entry.deprecated = true
  const note = rule.adjusted?.reason ?? rule.caveat
  if (note) entry.note = note
  return entry
}

export const engines: MatrixEngine[] = data.engines.map((engine) => ({
  id: engine.id,
  name: engine.name,
  label: COLUMN_LABEL[engine.id] ?? engine.name,
  versionLabel: versionLabel(engine),
  own: engine.id === OWN_ENGINE,
  // WAVE's items are named with a link to WebAIM's own documentation of them.
  ...(engine.withheldFromDownloads && engine.source.page ? { docsUrl: engine.source.page } : {}),
}))

const knownCriteria = new Set(wcagCriteria.map((criterion) => criterion.number))
const actLink = (rule: ActRule): ActLink => ({ id: rule.id, url: rule.url })

export const rows: MatrixRow[] = wcagCriteria.map((criterion) => {
  const cells: MatrixCell[] = data.engines.map((engine) => {
    const rules = rulesFor(engine, criterion.number)
    const status = statusOf(rules)
    const why = whyOf(rules, status)
    const weak = weakOf(rules, status)
    return {
      status,
      counted: decidingRules(rules, status).length,
      ...(why ? { why } : {}),
      ...(weak ? { weak } : {}),
      rules: rules
        .map(toMatrixRule)
        .sort(
          (a, b) =>
            Number(Boolean(a.deprecated)) - Number(Boolean(b.deprecated)) ||
            OUTCOME_RANK[a.outcome] - OUTCOME_RANK[b.outcome] ||
            Number(Boolean(a.off)) - Number(Boolean(b.off)) ||
            a.id.localeCompare(b.id, "en", { numeric: true }),
        ),
    }
  })
  const approved = data.act.rules.filter((rule) => rule.status === "approved")
  return {
    number: criterion.number,
    title: criterion.title,
    level: criterion.level,
    principle: criterion.principle.replace(/^\d+\.\s*/, ""),
    href: wcagPath(criterion.number),
    cells,
    act: {
      approved: approved.filter((rule) => rule.criteria.includes(criterion.number)).map(actLink),
      secondary: approved.filter((rule) => !rule.criteria.includes(criterion.number) && rule.secondaryCriteria.includes(criterion.number)).map(actLink),
      proposed: data.act.rules.filter((rule) => rule.status === "proposed" && (rule.criteria.includes(criterion.number) || rule.secondaryCriteria.includes(criterion.number))).length,
    },
  }
})

export const principles: string[] = Array.from(new Set(rows.map((row) => row.principle)))

export type LevelCount = Record<WcagLevel, number> & { total: number }

function countByLevel(selected: MatrixRow[]): LevelCount {
  const count: LevelCount = { A: 0, AA: 0, AAA: 0, total: selected.length }
  for (const row of selected) count[row.level] += 1
  return count
}

/** The best standing any of the given engines has on a row. */
export function bestStatus(row: MatrixRow, engineIndexes: number[]): CellStatus {
  const statuses = engineIndexes.map((index) => row.cells[index].status)
  return STATUS_ORDER.find((status) => statuses.includes(status)) ?? "none"
}

const allEngines = engines.map((_, index) => index)
const ownIndex = engines.findIndex((engine) => engine.own)
const publishedEngines = allEngines.filter((index) => index !== ownIndex)

function unionStats(engineIndexes: number[]) {
  const by = (status: CellStatus) => rows.filter((row) => bestStatus(row, engineIndexes) === status)
  return {
    fail: countByLevel(by("fail")),
    failOff: countByLevel(by("fail-off")),
    review: countByLevel(by("review")),
    reviewOff: countByLevel(by("review-off")),
    none: countByLevel(by("none")),
    rows: { fail: by("fail"), failOff: by("fail-off"), review: by("review"), reviewOff: by("review-off"), none: by("none") },
  }
}

export interface EngineStats {
  id: string
  /** Criteria by standing. */
  fail: LevelCount
  failOff: LevelCount
  review: LevelCount
  reviewOff: LevelCount
  none: LevelCount
  /** Distinct rule ids in the engine's metadata. */
  ruleIds: number
  /** Distinct rule ids mapped to at least one WCAG 2.2 criterion. */
  mappedRuleIds: number
  /** Rule ids that still name a criterion outside WCAG 2.2, with those criteria. */
  outsideWcag22: { criteria: string[]; ruleIds: string[]; allDeprecated: boolean }
}

export const engineStats: EngineStats[] = data.engines.map((engine, index) => {
  const by = (status: CellStatus) => countByLevel(rows.filter((row) => row.cells[index].status === status))
  const ids = new Set(engine.rules.map((rule) => rule.id))
  const mapped = new Set(engine.rules.filter((rule) => rule.criteria.some((criterion) => knownCriteria.has(criterion))).map((rule) => rule.id))
  const outside = engine.rules.filter((rule) => rule.criteria.some((criterion) => !knownCriteria.has(criterion)))
  return {
    id: engine.id,
    fail: by("fail"),
    failOff: by("fail-off"),
    review: by("review"),
    reviewOff: by("review-off"),
    none: by("none"),
    ruleIds: ids.size,
    mappedRuleIds: mapped.size,
    outsideWcag22: {
      criteria: Array.from(new Set(outside.flatMap((rule) => rule.criteria.filter((criterion) => !knownCriteria.has(criterion))))).sort(),
      ruleIds: Array.from(new Set(outside.map((rule) => rule.id))),
      allDeprecated: outside.length > 0 && outside.every((rule) => rule.deprecated),
    },
  }
})

export const totals = countByLevel(rows)

/** Every engine in the table, this site's auditor included. */
export const union = unionStats(allEngines)
/** The engines other people publish, without this site's auditor. */
export const thirdPartyUnion = unionStats(publishedEngines)
export const thirdPartyCount = publishedEngines.length

/** Criteria where this site's auditor is the only engine with a default failure rule. */
export const onlyOwnFails: MatrixRow[] = rows.filter((row) => bestStatus(row, allEngines) === "fail" && bestStatus(row, publishedEngines) !== "fail")

const hasApproved = rows.filter((row) => row.act.approved.length > 0)
export const actStats = {
  ...data.act.facts,
  /** Criteria that at least one approved ACT rule tests. */
  criteriaTested: countByLevel(hasApproved),
  /** Criteria that only appear as a secondary requirement of an approved rule. */
  criteriaSecondaryOnly: countByLevel(rows.filter((row) => row.act.approved.length === 0 && row.act.secondary.length > 0)),
}

/** The criteria, in order, where one engine's cell satisfies a test. Used for the per-engine notes. */
export function criteriaWhere(engineId: string, predicate: (cell: MatrixCell, rules: DatasetRule[]) => boolean): string[] {
  const index = data.engines.findIndex((entry) => entry.id === engineId)
  if (index === -1) return []
  return rows.filter((row) => predicate(row.cells[index], rulesFor(data.engines[index], row.number).filter((rule) => !rule.deprecated))).map((row) => row.number)
}

export function engineById(id: string): DatasetEngine {
  const engine = data.engines.find((entry) => entry.id === id)
  if (!engine) throw new Error(`wcag-automation-coverage: no engine "${id}" in the dataset`)
  return engine
}

export function statsById(id: string): EngineStats {
  const stats = engineStats.find((entry) => entry.id === id)
  if (!stats) throw new Error(`wcag-automation-coverage: no stats for "${id}"`)
  return stats
}

/* ------------------------------------------------------------------ */
/* The comparisons verify.mjs recorded                                 */
/* ------------------------------------------------------------------ */

export const checks: CoverageCheck[] = data.checks?.items ?? []
export const checksRanOn: string | null = data.checks?.ranOn ?? null

/**
 * A recorded comparison, or null when it was made against another version of the engine than the
 * one in the dataset now. A stale check is never printed as if it described the current data.
 */
export function checkById(id: string): CoverageCheck | null {
  const check = checks.find((entry) => entry.id === id)
  if (!check) return null
  if (check.engine === "all" || check.engine === "act") return check
  const engine = data.engines.find((entry) => entry.id === check.engine)
  if (!engine) return null
  const current = engine.version ?? engine.source.sha256 ?? engine.source.axeCore?.version ?? null
  return check.engineVersion === current ? check : null
}

/* ------------------------------------------------------------------ */
/* Tables for /api/research/wcag-automation-coverage                   */
/* ------------------------------------------------------------------ */

type TableRow = Record<string, unknown>

/**
 * The downloadable tables: the matrix, every rule, the engines, the ACT rules and the checks.
 * WAVE's items are not in the rules table. WAVE's terms ask for WebAIM's permission before WAVE
 * data is redistributed, so only this site's own reading of WAVE (the status column of the
 * matrix) is offered for download.
 */
export function buildCoverageTables(): Record<string, TableRow[]> {
  const matrix: TableRow[] = rows.map((row) => ({
    criterion: row.number,
    title: row.title,
    level: row.level,
    principle: row.principle,
    ...Object.fromEntries(engines.map((engine, index) => [engine.id, row.cells[index].status])),
    actApprovedRules: row.act.approved.map((rule) => rule.id).join(" "),
    actSecondaryRules: row.act.secondary.map((rule) => rule.id).join(" "),
    actProposedRules: row.act.proposed,
  }))

  const rules: TableRow[] = data.engines
    .filter((engine) => !engine.withheldFromDownloads)
    .flatMap((engine) =>
      engine.rules.map((rule) => ({
        engine: engine.id,
        engineVersion: engine.version ?? engine.source.axeCore?.version ?? "",
        rule: rule.id,
        criteria: rule.criteria.join(" "),
        outcome: rule.outcome,
        engineOutcome: rule.engineOutcome,
        inDefaultOutput: rule.default,
        notDefaultBecause: rule.defaultNote ?? "",
        deprecated: Boolean(rule.deprecated),
        note: rule.adjusted?.reason ?? rule.caveat ?? "",
      })),
    )

  const engineRows: TableRow[] = data.engines.map((engine) => {
    const stats = statsById(engine.id)
    return {
      engine: engine.id,
      name: engine.name,
      maker: engine.maker,
      version: engine.version ?? "",
      published: engine.published ?? "",
      licence: engine.licence,
      sourceKind: engine.source.kind,
      source: engine.source.repository ?? engine.source.url ?? "",
      integrity: engine.source.integrity ?? engine.source.sha256 ?? engine.source.commit ?? "",
      retrievedOn: engine.source.retrievedOn ?? data.extractedOn,
      criteriaFails: stats.fail.total,
      criteriaFailsNotDefault: stats.failOff.total,
      criteriaReviewOnly: stats.review.total,
      criteriaReviewNotDefault: stats.reviewOff.total,
      criteriaNoRule: stats.none.total,
      rulesInDownload: !engine.withheldFromDownloads,
      mapping: engine.mapping,
      defaultRun: engine.defaultRun,
      outcomeBasis: engine.outcomeBasis,
    }
  })

  const act: TableRow[] = data.act.rules.map((rule) => ({
    rule: rule.id,
    status: rule.status,
    type: rule.type,
    url: rule.url,
    criteria: rule.criteria.join(" "),
    secondaryCriteria: rule.secondaryCriteria.join(" "),
  }))

  const checkRows: TableRow[] = checks.map((check) => ({
    check: check.id,
    engine: check.engine,
    engineVersion: check.engineVersion ?? "",
    checkedOn: check.checkedOn,
    comparedWith: check.against,
    url: check.url,
    unit: check.unit,
    compared: check.compared,
    matched: check.matched,
    differences: check.differences.join(" | "),
  }))

  return { matrix, rules, engines: engineRows, act, checks: checkRows }
}

/**
 * What the dataset API adds next to the tables. The route spreads these keys into the same object
 * as the tables, so no key here may be the name of a table (matrix, rules, engines, act, checks).
 */
export function coverageExtra(): Record<string, unknown> {
  return {
    extractedOn: data.extractedOn,
    note: data.note,
    counting: data.counting,
    outcomes: data.outcomes,
    statuses: Object.fromEntries(STATUS_ORDER.map((status) => [status, STATUS_TEXT[status].meaning])),
    criteria: totals,
    publishedEngines: { fail: thirdPartyUnion.fail, failNotDefault: thirdPartyUnion.failOff, review: thirdPartyUnion.review, reviewNotDefault: thirdPartyUnion.reviewOff, none: thirdPartyUnion.none },
    allEngines: { fail: union.fail, failNotDefault: union.failOff, review: union.review, reviewNotDefault: union.reviewOff, none: union.none },
    actSummary: { source: data.act.source, licence: data.act.licence, licenceUrl: data.act.licenceUrl, notice: data.act.notice, ...actStats },
    licence:
      "The compilation may be reused with credit to Accessibility.build. Rule ids and mappings stay under each engine's own licence, named in the engines table. WAVE's items are not in the rules table: WAVE is © WebAIM and its terms (https://wave.webaim.org/terms) ask for permission before WAVE data is redistributed. The ACT rules come from W3C under the W3C Document License.",
    reproduce: "node scripts/research/wcag-automation-coverage/extract.mjs && node scripts/research/wcag-automation-coverage/verify.mjs --write",
  }
}
