/**
 * Accessibility statement generator: the output must satisfy the site's own
 * statement checker and must never invent a claim.
 *
 * Run: npx tsx --tsconfig tsconfig.json scripts/tools/test-statement-generator.mts
 *
 * Pure logic only. No network, no database, no browser. Assertions compare
 * primitives (strings, numbers, booleans) so a failure prints a short diff.
 */

import assert from "node:assert/strict"
import { analyseStatement, scoreChecks, type StatementRegime } from "../../lib/accessibility-statement-rules.ts"
import {
  STATEMENT_REGIMES,
  TESTING_METHOD_OPTIONS,
  applyScanImport,
  createEmptyStatementData,
  escapeMarkdown,
  formatStatementDate,
  generateStatement,
  generateStatementHTML,
  getAssessmentMethods,
  getMissingItems,
  getStatementWarnings,
  isStatementEmpty,
  parseAuditSummary,
  parseStatementDraft,
  safeHref,
  serializeStatementDraft,
  toIsoDate,
  type ScanSource,
  type StatementData,
  type StatementFormat,
  type StatementRegimeChoice,
  type StatementTemplate,
} from "../../lib/accessibility-statement-templates.ts"

const TEMPLATES: StatementTemplate[] = ["basic", "comprehensive", "legal", "developer"]
const FORMATS: StatementFormat[] = ["html", "markdown", "text"]
const REGIMES: StatementRegimeChoice[] = ["uk-psbar", "eu-wad", "eaa", "general"]
const NOW = new Date("2026-12-13T12:00:00.000Z")

const HOSTILE_NAME = "Smith & Sons <Ltd>"

// What the v2 URL auditor stores: a JSON string, not prose.
const AI_SUMMARY = JSON.stringify({
  headline: "The page has several barriers for keyboard and screen reader users.",
  summary: "Navigation works, but 4 images lack text alternatives and the menu button has no name.",
  fixFirst: [{ title: "Name the menu button", why: 'Screen reader users hear only "button".' }],
  quickWins: ["Add a page language"],
})

const AUDIT: ScanSource = {
  url: "https://example.com/pricing",
  totalViolations: 7,
  criticalCount: 1,
  seriousCount: 3,
  moderateCount: 2,
  minorCount: 1,
  createdAt: "2026-12-13T10:00:00.000Z",
  processingCompletedAt: "2026-12-13T10:01:00.000Z",
  aiSummary: AI_SUMMARY,
}

const CLEAN_AUDIT: ScanSource = { ...AUDIT, totalViolations: 0, criticalCount: 0, seriousCount: 0, moderateCount: 0, minorCount: 0 }

/** Everything a user types, before any import. The status is deliberately left unset. */
function typedByUser(regime: StatementRegimeChoice): StatementData {
  return {
    ...createEmptyStatementData(),
    regime,
    ukNation: "gb",
    nationalLaw: "the Example Web Accessibility Regulations 2020",
    organizationName: HOSTILE_NAME,
    scopeNotes: "It also covers the customer account area.",
    serviceDescription: "An online shop that sells garden tools to consumers.",
    serviceOperation: "Customers browse products, add them to a basket and pay by card.",
    serviceCompliance: "Every function works with a keyboard and text can be resized to 200% without loss of content.",
    disproportionateBurden: "Maps on the store finder page.",
    outOfScopeContent: "PDF documents published before 23 September 2018.",
    assessmentType: "self",
    contactEmail: "a11y@example.com",
    contactPhone: "+44 20 7946 0000",
    feedbackUrl: "https://example.com/feedback",
    responseTime: "5 working days",
    enforcementBody: "the Example National Ombudsman",
    enforcementContact: "https://ombudsman.example/complaints",
    preparedDate: "2026-12-13",
    reviewedDate: "2026-12-13",
  }
}

/** The full flow: type the form, import the audit, then add the scan summary to the list by hand. */
function filled(regime: StatementRegimeChoice): StatementData {
  const imported = applyScanImport(typedByUser(regime), AUDIT)
  return { ...imported, nonCompliantContent: imported.scanImport?.summary ?? "" }
}

function decodeEntities(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
}

/** The text a reader sees: no style block, no tags. */
function visibleText(output: string, format: StatementFormat): string {
  if (format !== "html") return output
  return decodeEntities(
    output
      .replace(/<style[\s\S]*?<\/style>/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  )
}

function withoutStyle(output: string): string {
  return output.replace(/<style[\s\S]*?<\/style>/g, "")
}

let checks = 0
const ok = (value: boolean, message: string) => {
  checks += 1
  assert.equal(value, true, message)
}
const same = (actual: string | number | boolean | null, expected: string | number | boolean | null, message: string) => {
  checks += 1
  assert.equal(actual, expected, message)
}

// ---------------------------------------------------------------------------
// 1. Every template, format and regime from a fully filled form
// ---------------------------------------------------------------------------

for (const regime of REGIMES) {
  const data = filled(regime)
  const word = STATEMENT_REGIMES[regime].statusWord

  same(getMissingItems(data).length, 0, `${regime}: a fully filled form has nothing still needed`)
  same(data.conformanceStatus, "partial", `${regime}: an import leaves an unset status at partial, never full`)
  same(getAssessmentMethods(data).length, 1, `${regime}: an import adds exactly one assessment method`)
  same(
    getAssessmentMethods(data)[0],
    "Automated testing of 1 page with axe-core on 13 December 2026",
    `${regime}: the imported method line`,
  )

  for (const template of TEMPLATES) {
    for (const format of FORMATS) {
      const where = `${regime} / ${template} / ${format}`
      const output = generateStatement(data, template, format)
      const text = visibleText(output, format)

      // The site's own checker must pass for the matching regime.
      const checkerRegime: StatementRegime | null = STATEMENT_REGIMES[regime].checkerRegime
      if (checkerRegime) {
        const results = analyseStatement({ text, html: output, regime: checkerRegime, now: NOW })
        const score = scoreChecks(results)
        const failed = results
          .filter((check) => check.severity === "mandatory" && check.status !== "pass")
          .map((check) => check.id)
          .join(", ")
        same(failed, "", `${where}: mandatory checks that did not pass`)
        same(score.verdict, "compliant", `${where}: checker verdict`)
        same(score.percent, 100, `${where}: checker score`)
        const loose = results
          .filter((check) => check.id === "overclaiming" || check.id === "overlay-reliance")
          .filter((check) => check.status !== "pass")
          .map((check) => check.id)
          .join(", ")
        same(loose, "", `${where}: overclaim and overlay checks`)
      }

      // No raw JSON from the audit summary.
      ok(!withoutStyle(output).includes("{"), `${where}: no "{" from raw JSON`)
      ok(!withoutStyle(output).includes("}"), `${where}: no "}" from raw JSON`)
      for (const fragment of ["headline", "fixFirst", "quickWins", "Name the menu button"]) {
        ok(!output.includes(fragment), `${where}: no "${fragment}" from the raw audit summary`)
      }

      // The level and the status are separate facts.
      ok(!/level\s+partial/i.test(output), `${where}: no "Level Partial"`)
      ok(!/wcag\s+(partial|undefined|null)/i.test(output), `${where}: no status printed as a WCAG level`)
      ok(text.includes(`partially ${word}`), `${where}: says "partially ${word}"`)
      ok(/WCAG\)? (version )?2\.2 (Level )?AA/.test(text), `${where}: names WCAG 2.2 and Level AA`)

      // Conformance is never "fully" unless the user chose it.
      ok(!/fully (compliant|conformant)/i.test(text), `${where}: no full claim the user did not make`)

      // Escaping.
      if (format === "html") {
        ok(!output.includes("<Ltd>"), `${where}: organisation name is escaped`)
        ok(output.includes("Smith &amp; Sons &lt;Ltd&gt;"), `${where}: organisation name is printed as text`)
        ok(output.includes('href="mailto:a11y@example.com"'), `${where}: email is a mailto link`)
      } else if (format === "markdown") {
        ok(!output.includes("<Ltd>"), `${where}: organisation name is escaped`)
        ok(output.includes("Smith \\& Sons \\<Ltd\\>"), `${where}: organisation name is printed as text`)
      } else {
        ok(output.includes(HOSTILE_NAME), `${where}: plain text keeps the name exactly as typed`)
      }

      // No manual method unless ticked.
      for (const method of TESTING_METHOD_OPTIONS) {
        ok(!text.includes(method), `${where}: "${method}" was not ticked, so it is not listed`)
      }
      ok(!/keyboard navigation testing|NVDA|JAWS|VoiceOver/i.test(text), `${where}: no invented manual testing`)
      ok(text.includes("Automated testing of 1 page with axe-core on 13 December 2026"), `${where}: scan method line`)

      // Dates are written out, never region-dependent.
      ok(text.includes("prepared on 13 December 2026"), `${where}: preparation date written out`)
      ok(!/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(text), `${where}: no ambiguous numeric date`)

      // Nothing invented by the old templates.
      ok(!/5 business days|Section 508|Ontarians|Regular accessibility audits/i.test(text), `${where}: no invented commitments or laws`)
      ok(!text.includes("Still needed"), `${where}: nothing is marked as still needed`)
      ok(!/undefined|\[object Object\]|NaN/.test(text), `${where}: no leaked values`)
    }
  }
}

// ---------------------------------------------------------------------------
// 2. Regime-specific content
// ---------------------------------------------------------------------------

{
  const gb = generateStatement(filled("uk-psbar"), "basic", "text")
  ok(gb.includes("This accessibility statement applies to"), "UK: scope sentence")
  ok(gb.includes("Equality Advisory and Support Service (EASS)"), "UK (Great Britain): names EASS")
  ok(gb.includes("Equality and Human Rights Commission (EHRC)"), "UK (Great Britain): names EHRC")
  ok(!gb.includes("Example National Ombudsman"), "UK: the enforcement body comes from the law, not a typed value")

  const ni = generateStatement({ ...filled("uk-psbar"), ukNation: "ni" }, "basic", "text")
  ok(ni.includes("Equality Commission for Northern Ireland (ECNI)"), "UK (Northern Ireland): names ECNI")
  ok(!ni.includes("EASS"), "UK (Northern Ireland): does not send people to EASS")
  same(
    scoreChecks(analyseStatement({ text: ni, html: ni, regime: "uk-psbar", now: NOW })).verdict,
    "compliant",
    "UK (Northern Ireland): checker verdict",
  )

  const uk = generateStatement({ ...filled("uk-psbar"), ukNation: "uk" }, "basic", "text")
  ok(uk.includes("EASS") && uk.includes("ECNI"), "UK (all nations): names both bodies")

  const eu = generateStatement(filled("eu-wad"), "basic", "text")
  ok(eu.includes("in accordance with the Example Web Accessibility Regulations 2020"), "EU: cites the national law")
  ok(eu.includes("ENFORCEMENT PROCEDURE"), "EU: enforcement procedure section")
  ok(eu.includes("the Example National Ombudsman"), "EU: names the enforcement body the user typed")
  ok(eu.includes("https://ombudsman.example/complaints"), "EU: gives the enforcement contact")
  ok(eu.includes("Disproportionate burden"), "EU: disproportionate burden reason")
  ok(eu.includes("self-assessment"), "EU: says how the statement was prepared")

  const eaa = generateStatement(filled("eaa"), "basic", "text")
  ok(eaa.includes("DESCRIPTION OF THE SERVICE"), "EAA: service description section")
  ok(eaa.includes("An online shop that sells garden tools to consumers."), "EAA: the user's service description")
  ok(eaa.includes("HOW THE SERVICE MEETS THE ACCESSIBILITY REQUIREMENTS"), "EAA: how the service meets the requirements")
  ok(eaa.includes("Every function works with a keyboard"), "EAA: the user's explanation")

  const general = generateStatement(filled("general"), "basic", "text")
  ok(general.includes("partially conformant"), "General: uses WCAG's word")
  ok(!/\bcompliant\b/i.test(general), "General: does not borrow the legal wording")
}

// ---------------------------------------------------------------------------
// 3. Nothing required is silently omitted
// ---------------------------------------------------------------------------

for (const regime of REGIMES) {
  const empty = { ...createEmptyStatementData(), regime }
  const missing = getMissingItems(empty)
  ok(missing.length >= 5, `${regime}: an empty form lists what is still needed`)
  const ids = missing.map((item) => item.id).join(",")
  for (const id of ["organizationName", "websiteUrl", "conformanceStatus", "contact", "preparedDate"]) {
    ok(ids.includes(id), `${regime}: "${id}" is on the still-needed list`)
  }
  if (regime === "uk-psbar") ok(ids.includes("ukNation") && ids.includes("assessmentType"), "UK: enforcement and method are required")
  if (regime === "eu-wad") {
    ok(
      ids.includes("nationalLaw") && ids.includes("enforcementBody") && ids.includes("enforcementContact") && ids.includes("assessmentType"),
      "EU: national law, enforcement body and method are required",
    )
  }
  if (regime === "eaa") ok(ids.includes("serviceDescription") && ids.includes("serviceCompliance"), "EAA: service description is required")

  for (const format of FORMATS) {
    const text = visibleText(generateStatement(empty, "basic", format), format).replace(/\\/g, "")
    for (const item of missing) {
      ok(
        text.toLowerCase().includes(`[still needed: ${item.label}]`.toLowerCase()),
        `${regime} / ${format}: "${item.label}" is printed in the draft, not dropped`,
      )
    }
  }
}

{
  // Partial status with an empty list is asked for; a full claim is not forced to list anything.
  const partial = { ...filled("eu-wad"), nonCompliantContent: "", disproportionateBurden: "", outOfScopeContent: "" }
  ok(getMissingItems(partial).some((item) => item.id === "nonAccessible"), "partial status with nothing listed is still needed")
  const full = { ...partial, conformanceStatus: "full" as const }
  ok(!getMissingItems(full).some((item) => item.id === "nonAccessible"), "a full claim does not demand a list")
}

// ---------------------------------------------------------------------------
// 4. The import never claims more than a scan can show
// ---------------------------------------------------------------------------

{
  const fresh = applyScanImport(createEmptyStatementData(), CLEAN_AUDIT)
  same(fresh.conformanceStatus, "partial", "a clean scan does not produce a full claim")
  ok(fresh.conformanceNotes.includes("cannot show that a website meets the standard"), "the import explains what a scan cannot show")
  same(fresh.testingMethods.length, 0, "an import ticks no method")
  same(fresh.otherMethods, "", "an import types no method")
  same(fresh.nonCompliantContent, "", "an import lists no limitation on its own")
  same(fresh.organizationName, "", "an import does not guess the organisation name")
  same(fresh.websiteUrl, "https://example.com/", "an import fills an empty website address with the site root")
  same(fresh.testingDate, "2026-12-13", "an import fills an empty test date")
  ok(!/fully (compliant|conformant)/i.test(generateStatement(fresh, "comprehensive", "text")), "clean scan: no full claim in the output")
  ok(generateStatement(fresh, "comprehensive", "text").includes("found no failing checks. Automated testing finds only some accessibility problems."), "clean scan: the limit of automated testing is stated")

  const chosen = applyScanImport({ ...typedByUser("uk-psbar"), conformanceStatus: "full", websiteUrl: "https://shop.example.org/", testingDate: "2026-11-01" }, AUDIT)
  same(chosen.conformanceStatus, "full", "a status the user chose survives an import")
  same(chosen.conformanceNotes, "", "the import does not add a note to a status the user chose")
  same(chosen.websiteUrl, "https://shop.example.org/", "an import keeps the address the user typed")
  same(chosen.testingDate, "2026-11-01", "an import keeps the test date the user typed")
  ok(generateStatement(chosen, "basic", "text").includes("fully compliant"), "a full claim appears only because the user chose it")
  ok(getStatementWarnings(chosen).length >= 2, "a full claim with failing checks is flagged beside the form")

  const tickedMethod = { ...filled("general"), testingMethods: ["Manual keyboard testing"], otherMethods: "Screen reader testing with NVDA and Firefox" }
  const withManual = generateStatement(tickedMethod, "basic", "text")
  ok(withManual.includes("- Manual keyboard testing"), "a ticked method is listed")
  ok(withManual.includes("- Screen reader testing with NVDA and Firefox"), "a typed method is listed")
  same(getAssessmentMethods(tickedMethod).length, 3, "scan line, ticked method and typed method")

  const twoPages = { ...filled("general"), scanImport: { ...filled("general").scanImport!, pages: 2, date: "" } }
  same(getAssessmentMethods(twoPages)[0], "Automated testing of 2 pages with axe-core", "plural pages, and no date when it is unknown")
}

// ---------------------------------------------------------------------------
// 5. Audit summary parsing
// ---------------------------------------------------------------------------

{
  const summary = parseAuditSummary(AI_SUMMARY)
  same(
    summary,
    "The page has several barriers for keyboard and screen reader users. Navigation works, but 4 images lack text alternatives and the menu button has no name.",
    "the JSON summary becomes plain sentences",
  )
  same(parseAuditSummary('{"headline": "Broken'), "", "truncated JSON is dropped, not pasted")
  same(parseAuditSummary('{"headline": 5, "summary": ["a"]}'), "", "non-string fields are dropped")
  same(parseAuditSummary('["a", "b"]'), "", "an array is dropped")
  same(parseAuditSummary('{"headline": "See {details} <b>here</b>"}'), "", "text that looks like markup or data is dropped")
  same(parseAuditSummary("  Three images have no text alternative  "), "Three images have no text alternative.", "older plain summaries are kept")
  same(parseAuditSummary(null), "", "no summary")
  same(parseAuditSummary(""), "", "empty summary")
  ok(parseAuditSummary(JSON.stringify({ headline: "A".repeat(900) })).length <= 503, "long summaries are cut")
}

// ---------------------------------------------------------------------------
// 6. Escaping, links and dates
// ---------------------------------------------------------------------------

{
  const hostile: StatementData = {
    ...filled("general"),
    websiteUrl: "javascript:alert(1)",
    feedbackUrl: 'https://example.com/"><script>alert(1)</script>',
    contactEmail: '"><img src=x onerror=alert(1)>@example.com',
    contactPhone: "<b>12345</b>",
    nonCompliantContent: "</li><script>alert(2)</script>\n# not a heading\n[click](javascript:alert(3))",
    scopeNotes: "<style>body{display:none}</style>",
  }
  const html = generateStatementHTML(hostile, "comprehensive")
  const body = withoutStyle(html)
  ok(!/href="javascript:/i.test(html), "a javascript: address is never made into a link")
  ok(!/<script/i.test(html), "no script element can be injected")
  ok(!/<img/i.test(html), "no img element can be injected")
  ok(!/<b>/i.test(html), "no markup from the phone field")
  same((html.match(/<style/g) ?? []).length, 1, "only the statement's own style block")
  ok(!/<[a-z][^>]*\son[a-z]+\s*=/i.test(body), "no event handler attribute can be injected")

  const markdown = generateStatement(hostile, "comprehensive", "markdown")
  ok(!markdown.includes("<script>"), "Markdown: angle brackets are escaped")
  ok(markdown.includes("- \\# not a heading"), "Markdown: a typed # stays text")
  ok(markdown.includes("\\[click\\](javascript:alert(3))"), "Markdown: a typed link stays text")
  ok(!/\]\(javascript:/i.test(markdown.replace(/\\\]/g, "")), "Markdown: no javascript: link")

  same(escapeMarkdown("a*b_c`d"), "a\\*b\\_c\\`d", "Markdown inline escaping")
  same(escapeMarkdown("1. First", true), "1\\. First", "Markdown ordered list marker")
  same(safeHref("example.com/a b"), null, "an address with a space is not a link")
  same(safeHref("example.com"), "https://example.com/", "a bare domain gets https")
  same(safeHref("data:text/html,x"), null, "data: is refused")
  same(safeHref("mailto:a@example.com"), null, "only http and https addresses are website links")

  same(formatStatementDate("2026-12-13"), "13 December 2026", "date format")
  same(formatStatementDate("2026-01-05"), "5 January 2026", "no leading zero on the day")
  same(formatStatementDate("2026-02-30"), "", "an impossible date is refused")
  same(formatStatementDate("13/12/2026"), "", "an ambiguous date string is refused")
  same(formatStatementDate(""), "", "empty date")
  same(toIsoDate(new Date(2026, 11, 13, 9, 30)), "2026-12-13", "a Date becomes the local calendar day")
}

// ---------------------------------------------------------------------------
// 7. Saved drafts
// ---------------------------------------------------------------------------

{
  const data = filled("eu-wad")
  const restored = parseStatementDraft(serializeStatementDraft(data, "legal"))
  ok(restored !== null, "a saved draft loads")
  same(restored?.template ?? null, "legal", "the template is saved")
  same(
    generateStatementHTML(restored?.data ?? createEmptyStatementData(), "legal"),
    generateStatementHTML(data, "legal"),
    "a saved draft produces the same statement",
  )
  same(parseStatementDraft(null), null, "nothing saved")
  same(parseStatementDraft("not json"), null, "corrupt storage is ignored")
  same(parseStatementDraft(JSON.stringify({ version: 1, data: { conformanceLevel: "AA" } })), null, "an older version is ignored")

  const tampered = parseStatementDraft(
    JSON.stringify({
      version: 2,
      template: "nonsense",
      data: { regime: "mars", conformanceStatus: "certified", wcagLevel: "AAAA", testingMethods: ["Invented method", "Manual keyboard testing"], organizationName: 42, preparedDate: "13/12/2026", scanImport: { url: "https://example.com/", pages: 0, summary: '{"x":1}' } },
    }),
  )
  same(tampered?.template ?? null, "comprehensive", "an unknown template falls back")
  same(tampered?.data.regime ?? null, "general", "an unknown regime falls back")
  same(tampered?.data.conformanceStatus ?? null, "", "an unknown status is unset, never a claim")
  same(tampered?.data.wcagLevel ?? null, "AA", "an unknown level falls back")
  same(tampered?.data.testingMethods.join("|") ?? null, "Manual keyboard testing", "only known methods survive")
  same(tampered?.data.organizationName ?? null, "", "a non-string value is dropped")
  same(tampered?.data.preparedDate ?? null, "", "a malformed date is dropped")
  same(tampered?.data.scanImport?.pages ?? null, 1, "a scan covers at least one page")
  same(tampered?.data.scanImport?.summary ?? null, "", "a stored summary that looks like data is dropped")

  ok(isStatementEmpty(createEmptyStatementData()), "a new form is empty")
  ok(isStatementEmpty({ ...createEmptyStatementData(), preparedDate: "2026-12-13", regime: "eaa" }), "a default date and a regime choice do not count as content")
  ok(!isStatementEmpty(filled("general")), "a filled form is not empty")
}

console.log(`Statement generator: ${checks} checks passed.`)
