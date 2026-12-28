import raw from "@/lib/data/component-library-accessibility-2026.json"

// Types and derived views for the component library study. The JSON is written by
// scripts/research/component-library-benchmark/aggregate.mjs; every number on the
// page is computed here from that file.

export type Outcome = "pass" | "fail" | "documented deviation" | "inconsistent" | "could not test" | "not applicable"
export type BrowserId = "chromium" | "firefox" | "webkit"

export interface CheckResult {
  outcome: Outcome
  observation?: string
  link?: string
  runs?: number
}

export interface Check {
  id: string
  pattern: string
  label: string
  expectation: string
  basis: "WCAG" | "APG"
  criterion: { sc: string; name: string; level: string; url: string } | null
  source: string
  note?: string
  related?: { sc: string; name: string; level: string; url: string; note: string }
  references?: { label: string; url: string }[]
}

export interface AxeFinding {
  rule: string
  impact: string | null
  wcag: string[]
  where: string
  elements: number
  example: string
  browsers: BrowserId[]
  note?: string
}

export interface TestedTarget {
  library: string
  pattern: string
  status: "tested"
  component: string
  url: string
  testedDocument?: string
  demo: string
  /** Why this component was tested where the library has no component of the pattern's name. */
  choice?: string
  selectors: { scope: string; trigger: string | null; popup?: string }
  testedAt: Record<BrowserId, string>
  results: Record<string, Record<BrowserId, CheckResult>>
  notes?: string[]
  activation?: string
  axe: { violations: AxeFinding[]; colourContrast: AxeFinding[]; error?: Partial<Record<BrowserId, string>> }
}

export interface UntestedTarget {
  library: string
  pattern: string
  status: "no such component" | "could not test"
  note: string
  component?: string
  url?: string
}

export type Target = TestedTarget | UntestedTarget

export interface Library {
  id: string
  name: string
  npm: string
  docs: string
  npmLatest: string
  npmLatestCheckedAt: string
  docsVersionShown: string | null
}

export interface BenchmarkData {
  id: string
  title: string
  measuredOn: string
  testedBetween: { from: string; to: string; timezone: string }
  runs: { main: number; confirmation: number; discardedLoads: number; discardedLoadsNote: string }
  tools: {
    runner: string
    codeHash: string
    playwright: string
    axeCore: string
    axeTags: string[]
    node: string
    viewport: string
    operatingSystem: string
    browsers: { id: BrowserId; name: string; engine: string; note: string; version: string; playwrightBundledVersion: string; sameAsPlaywrightBundle: boolean; userAgent: string }[]
  }
  basis: { WCAG: string; APG: string }
  outcomes: Record<string, string>
  /** What the script does to a page besides pressing keys. */
  preparation: string[]
  patterns: { id: string; name: string; apg: string; apgName: string; alsoFrom?: { name: string; url: string; for: string } }[]
  checks: Check[]
  optionalKeysNotTested: { pattern: string; keys: string }[]
  libraries: Library[]
  targets: Target[]
  limitations: string[]
  sources: { label: string; url: string; group: string }[]
  corrections: { date: string; text: string }[]
}

export const data = raw as unknown as BenchmarkData

export const BROWSERS: BrowserId[] = ["chromium", "firefox", "webkit"]
export const BROWSER_NAME: Record<BrowserId, string> = { chromium: "Chromium", firefox: "Firefox", webkit: "WebKit" }
export const OUTCOME_ORDER: Outcome[] = ["pass", "fail", "documented deviation", "inconsistent", "could not test", "not applicable"]
export const OUTCOME_LABEL: Record<Outcome, string> = {
  pass: "Pass",
  fail: "Fail",
  "documented deviation": "Documented deviation",
  inconsistent: "Inconsistent",
  "could not test": "Could not test",
  "not applicable": "Not applicable",
}

/** Libraries in alphabetical order by name. The page never orders them by result. */
export const libraries = [...data.libraries].sort((a, b) => a.name.localeCompare(b.name))
export const libraryById = new Map(data.libraries.map((l) => [l.id, l]))
export const checksByPattern = (pattern: string) => data.checks.filter((c) => c.pattern === pattern)
export const checkById = new Map(data.checks.map((c) => [c.id, c]))
export const patternById = new Map(data.patterns.map((p) => [p.id, p]))
export const targetFor = (library: string, pattern: string) => data.targets.find((t) => t.library === library && t.pattern === pattern)
export const isTested = (t: Target | undefined): t is TestedTarget => !!t && t.status === "tested"
export const testedTargets = data.targets.filter(isTested)

/** One group per distinct outcome in a cell, with the browsers that produced it. */
export interface CellGroup {
  outcome: Outcome
  browsers: BrowserId[]
  observation?: string
  link?: string
}
export function cellGroups(result: Record<BrowserId, CheckResult>): CellGroup[] {
  const groups: CellGroup[] = []
  for (const b of BROWSERS) {
    const r = result[b]
    if (!r) continue
    const g = groups.find((x) => x.outcome === r.outcome && (x.observation ?? "") === (r.observation ?? ""))
    if (g) g.browsers.push(b)
    else groups.push({ outcome: r.outcome, browsers: [b], observation: r.observation, link: r.link })
  }
  return groups.sort((a, b) => OUTCOME_ORDER.indexOf(a.outcome) - OUTCOME_ORDER.indexOf(b.outcome))
}
/** Small counts as words, so prose can be computed from the data and still read as prose. */
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"]
export const numberWord = (n: number) => WORDS[n] ?? String(n)
export const allBrowsers = `all ${numberWord(BROWSERS.length)} browsers`
export const browserList = (ids: BrowserId[]) =>
  ids.length === BROWSERS.length ? allBrowsers : ids.map((b) => BROWSER_NAME[b]).join(" and ")

/** How a demo is named in a finding: the library and the component, never the library alone. */
export const demoName = (t: TestedTarget) => `${libraryById.get(t.library)?.name ?? t.library} ${t.component} demo`

/** Every result that was not a pass, one entry per library, check and distinct observation. */
export interface Finding extends CellGroup {
  library: Library
  target: TestedTarget
  check: Check
}
export const findings: Finding[] = testedTargets
  .flatMap((t) =>
    Object.entries(t.results).flatMap(([id, r]) =>
      cellGroups(r)
        .filter((g) => g.outcome !== "pass")
        .map((g) => ({ ...g, library: libraryById.get(t.library)!, target: t, check: checkById.get(id)! })),
    ),
  )
  .sort(
    (a, b) =>
      a.library.name.localeCompare(b.library.name) ||
      data.patterns.findIndex((p) => p.id === a.check.pattern) - data.patterns.findIndex((p) => p.id === b.check.pattern) ||
      data.checks.indexOf(a.check) - data.checks.indexOf(b.check),
  )

/** Counts of single results (one check in one browser), overall or for a subset. */
export function tally(targets: TestedTarget[] = testedTargets, filter?: (c: Check) => boolean) {
  const counts = Object.fromEntries(OUTCOME_ORDER.map((o) => [o, 0])) as Record<Outcome, number>
  let total = 0
  for (const t of targets)
    for (const [id, r] of Object.entries(t.results)) {
      const check = checkById.get(id)
      if (!check || (filter && !filter(check))) continue
      for (const b of BROWSERS) if (r[b]) { counts[r[b].outcome]++; total++ }
    }
  return { counts, total }
}

export const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
export const formatStamp = (iso: string) =>
  `${formatDay(iso)}, ${new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`

/** Flat rows for /api/research/component-library-accessibility-2026 (CSV and JSON tables). */
export function datasetTables(): Record<string, Record<string, unknown>[]> {
  const lib = (id: string) => libraryById.get(id)?.name ?? id
  const pat = (id: string) => patternById.get(id)?.name ?? id
  return {
    results: testedTargets.flatMap((t) =>
      Object.entries(t.results).flatMap(([id, r]) =>
        BROWSERS.filter((b) => r[b]).map((b) => {
          const c = checkById.get(id)!
          return {
            library: lib(t.library),
            pattern: pat(t.pattern),
            component: t.component,
            check: c.label,
            checkId: id,
            basis: c.basis,
            wcagCriterion: c.criterion?.sc ?? "",
            browser: BROWSER_NAME[b],
            outcome: r[b].outcome,
            observation: r[b].observation ?? "",
            documentationLink: r[b].link ?? "",
            testedAt: t.testedAt[b],
          }
        }),
      ),
    ),
    targets: data.targets.map((t) => {
      const l = libraryById.get(t.library)
      return {
        library: lib(t.library),
        pattern: pat(t.pattern),
        status: t.status,
        component: t.component ?? "",
        documentationPage: t.url ?? "",
        testedDocument: isTested(t) ? t.testedDocument ?? t.url : "",
        demo: isTested(t) ? t.demo : "",
        scopeSelector: isTested(t) ? t.selectors.scope : "",
        triggerSelector: isTested(t) ? t.selectors.trigger ?? "" : "",
        npmPackage: l?.npm ?? "",
        npmLatestOnTestDate: l?.npmLatest ?? "",
        versionShownInDocumentation: l?.docsVersionShown ?? "",
        testedAtChromium: isTested(t) ? t.testedAt.chromium : "",
        testedAtFirefox: isTested(t) ? t.testedAt.firefox : "",
        testedAtWebkit: isTested(t) ? t.testedAt.webkit : "",
        whyThisComponent: isTested(t) ? t.choice ?? "" : "",
        note: isTested(t) ? (t.notes ?? []).join(" ") : t.note,
      }
    }),
    checks: data.checks.map((c) => ({
      checkId: c.id,
      pattern: pat(c.pattern),
      check: c.label,
      expectation: c.expectation,
      basis: c.basis,
      wcagCriterion: c.criterion ? `${c.criterion.sc} ${c.criterion.name} (Level ${c.criterion.level})` : "",
      source: c.source,
      note: c.note ?? c.related?.note ?? "",
    })),
    axe: testedTargets.flatMap((t) =>
      [...t.axe.violations, ...t.axe.colourContrast].map((v) => ({
        library: lib(t.library),
        pattern: pat(t.pattern),
        component: t.component,
        rule: v.rule,
        impact: v.impact ?? "",
        wcagTags: v.wcag.join(" "),
        where: v.where === "popup" ? "open popup" : "demo container",
        elements: v.elements,
        browsers: v.browsers.map((b) => BROWSER_NAME[b]).join(" "),
        exampleElement: v.example,
        note: v.note ?? (v.rule === "color-contrast" ? "Contrast depends on the theme an application uses. Listed, not counted." : ""),
      })),
    ),
  }
}
