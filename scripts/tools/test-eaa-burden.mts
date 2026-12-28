/**
 * EAA Article 14 worksheet (fundamental alteration and disproportionate burden): the size test,
 * the two Annex VI ratios, the dates, what the record says for each role and size, and the
 * exported record.
 *
 * Run: npx tsx --tsconfig tsconfig.json scripts/tools/test-eaa-burden.mts
 *
 * Pure logic only. No network, no database, no browser. Assertions compare primitives (strings,
 * numbers, booleans) so a failure prints a short diff.
 */

import assert from "node:assert/strict"
import {
  ANNEX_I_PRODUCT_SECTIONS,
  ANNEX_VI_COST_GROUPS,
  ANNEX_VI_CRITERIA,
  ARTICLE_14,
  ARTICLE_2_4,
  ARTICLE_32,
  COST_ELEMENTS,
  COST_ELEMENT_IDS,
  DEFINITIONS,
  RECITALS,
  REQUIREMENT_GROUPS,
  ROLES,
  SIZE_LIMITS,
  allQuotations,
  annexViLines,
  article14Lines,
} from "../../lib/eaa-burden/directive.ts"
import {
  EMPTY_STATE,
  addYears,
  annexRatios,
  classifySize,
  completenessCheck,
  costTotals,
  formatAmount,
  formatDate,
  formatPercent,
  formatRatio,
  groundsOf,
  isEmptyState,
  isIsoDate,
  isMicroDealingWithProducts,
  isMicroServiceProvider,
  latestRenewalDate,
  overallCosts,
  parseAmount,
  plainDecimal,
  ratio,
  ratioArithmetic,
  renewalRuleApplies,
  retentionCheck,
  retentionEndDate,
  reviewDate,
  roundTo,
  sanitiseState,
  sizeOf,
  type BurdenState,
} from "../../lib/eaa-burden/model.ts"
import {
  NATIONAL_LAW_NOTE,
  NET_COSTS_NOTE,
  NOT_ENTERED,
  NO_THRESHOLD_NOTE,
  RENEWAL_RULE,
  buildRecord,
  documentationDuty,
  informText,
  recordFileStem,
  recordProvisions,
  recordSheets,
  recordTitle,
  renewalText,
  retentionText,
  reviewText,
} from "../../lib/eaa-burden/record.ts"
import { buildReviewIcs, escapeIcsText, foldIcsLine, reminderSummary, reviewIcsFileName } from "../../lib/eaa-burden/ics.ts"

let checks = 0
const ok = (value: boolean, message: string) => {
  checks++
  assert.equal(value, true, message)
}
const same = (actual: string | number | boolean | null, expected: string | number | boolean | null, message: string) => {
  checks++
  assert.equal(actual, expected, message)
}

const TODAY = "2026-12-28"

/**
 * A service provider that is not a microenterprise, relying on disproportionate burden for a
 * function of its shop. The example is content the Directive applies to: nothing here is
 * pre-recorded media or an archive that Article 2(4) leaves out.
 */
function filled(): BurdenState {
  return {
    ...EMPTY_STATE,
    operatorName: "Example Shop Ltd",
    role: "service-provider",
    persons: "42",
    turnover: "6.500.000",
    balanceSheet: "3,100,000",
    subject: "Online shop at shop.example",
    requirementGroups: ["general-services", "ecommerce"],
    requirements: "Annex I, Section III, point (c): the 3D product configurator on the website and in the app.",
    groundBurden: true,
    funding: "no",
    currency: "EUR",
    period: "Financial year 2026",
    costs: { ...EMPTY_STATE.costs, "a-i": "20000", "a-ii": "5.000", "a-v": "1,500.50", "b-i": "30 000", "b-iii": "8000", "b-iv": "2000" },
    costMethod: "Quotes from two suppliers, less the cost of the redesign already budgeted.",
    operatingExpenditure: "1.900.000",
    capitalExpenditure: "100.000",
    netTurnover: "6.500.000",
    operatorCosts: "Rebuilding the configurator so that it works with a keyboard and a screen reader.",
    operatorBenefits: "Some orders that are now placed by phone could be placed online.",
    benefitForPersons: "Blind and low-vision customers could configure and order a product without help.",
    amountOfUse: "About 300 configurations a month.",
    frequencyOfUse: "Most customers use it once for each order.",
    reasoning: "Our reasoning on the three criteria.",
    conclusion: "Our conclusion in our own words.",
    extentStillMet: "Every other part of the shop meets the requirements, and a product can be configured by phone or chat.",
    assessor: "Head of digital",
    assessmentDate: "2026-12-28",
    memberStates: "Ireland, France",
    authorities: "The authorities responsible for checking compliance of services in each of them.",
  }
}

/** The fact-checker's failing case: a service provider with 5 persons and a turnover of 500,000. */
function microService(): BurdenState {
  return { ...filled(), persons: "5", turnover: "500000", balanceSheet: "" }
}

// ---------------------------------------------------------------------------------------------
// The Directive as data
// ---------------------------------------------------------------------------------------------
{
  same(ARTICLE_14.length, 8, "Article 14 has eight paragraphs")
  same(ARTICLE_14.map((paragraph) => paragraph.number).join(""), "12345678", "the paragraphs are numbered 1 to 8 in order")
  same(ANNEX_VI_CRITERIA.length, 3, "Annex VI has three criteria")
  same(COST_ELEMENTS.length, 9, "Annex VI lists nine cost elements")
  same(ANNEX_VI_COST_GROUPS[0].elements.length, 5, "five one-off organisational cost elements")
  same(ANNEX_VI_COST_GROUPS[1].elements.length, 4, "four on-going production and development cost elements")
  same(new Set(COST_ELEMENT_IDS).size, 9, "cost element ids are unique")
  same(ROLES.length, 5, "Article 3(21) names five kinds of economic operator")
  same(ROLES.filter((role) => role.dealsWith === "service").length, 1, "one of them provides services")
  same(SIZE_LIMITS.micro.persons, 10, "microenterprise: fewer than 10 persons")
  same(SIZE_LIMITS.micro.turnover, 2_000_000, "microenterprise: turnover not exceeding EUR 2 million")
  same(SIZE_LIMITS.micro.balanceSheet, 2_000_000, "microenterprise: balance sheet total not exceeding EUR 2 million")
  ok(DEFINITIONS.microenterprise.text.includes("fewer than 10 persons") && DEFINITIONS.microenterprise.text.includes("EUR 2 million or an annual balance sheet total not exceeding EUR 2 million"), "the limits match the quoted definition")
  ok(DEFINITIONS.sme.text.includes("fewer than 250 persons") && DEFINITIONS.sme.text.includes("EUR 50 million") && DEFINITIONS.sme.text.includes("EUR 43 million"), "the SME limits match the quoted definition")
  ok(allQuotations().every((quote) => quote.text.trim().length > 0 && !/[\u2014]/.test(quote.text)), "no quotation is empty")
  ok(allQuotations().length > 60, "every quotation is listed for the check against the Official Journal text")
  same(RECITALS.genuineSme.omitted !== undefined, true, "the Recital 53 quotation says what it leaves out")
  ok(RECITALS.bothGrounds.text.includes("disproportionate burden") && RECITALS.bothGrounds.text.includes("fundamental alteration"), "Recital 64 covers both grounds")
  same(ARTICLE_2_4.points.length, 5, "Article 2(4) lists five kinds of content the Directive does not apply to")
  ok(ARTICLE_2_4.points[0].text.includes("pre-recorded time-based media published before 28 June 2025"), "pre-recorded media published before 28 June 2025 is the first")
  ok(ARTICLE_32.text.includes("28 June 2030"), "Article 32 has the transitional period")

  const annex = annexViLines().join("\n")
  ok(annex.includes("one-off costs of understanding the legislation on accessibility;") && annex.includes("one off costs of understanding the legislation on accessibility;"), "the full Annex text keeps both spellings of point (a)(v)")
  same(annexViLines().filter((line) => line.startsWith("(i) ")).length, 4, "the cost elements are printed under criterion 1 and criterion 3")
  ok(article14Lines().join("\n").includes("The first subparagraph shall not apply to microenterprises."), "Article 14(8), second subparagraph is in the full text")
}

// ---------------------------------------------------------------------------------------------
// A1. The groups of requirements are Article 4 requirements, not operator duties
// ---------------------------------------------------------------------------------------------
{
  const products = REQUIREMENT_GROUPS.filter((group) => group.dealsWith === "product")
  const services = REQUIREMENT_GROUPS.filter((group) => group.dealsWith === "service")
  same(products.length, 2, "two product groups: Annex I, Section I and Section II")
  same(services.length, 7, "seven service groups are read from the EAA checklist dataset")
  ok(products[0].source.includes("Annex I, Section I;") && products[0].source.includes("Article 4(2)"), "the first product group is Annex I, Section I under Article 4(2)")
  ok(products[1].source.includes("Annex I, Section II;") && products[1].source.includes("Article 4(2)"), "the second is Annex I, Section II under Article 4(2)")
  ok(products[1].title.includes("other than self-service terminals"), "Section II is for products other than self-service terminals")
  ok(ANNEX_I_PRODUCT_SECTIONS.sectionII.text.includes("except for the self-service terminals"), "which is what the Annex I heading says")
  const everyProductWord = products.map((group) => `${group.title} ${group.source}`).join(" ")
  ok(!/Articles? 7|Article 12|Annex IV|manufacturer, importer and distributor duties/i.test(everyProductWord), "no product group names Articles 7 to 12, Annex IV or operator duties")
  ok(REQUIREMENT_GROUPS.every((group) => group.title.length > 0 && group.source.includes("Annex I")), "each group has a title and an Annex I source")
  ok(services.every((group) => /Annex I, Section (III|IV)/.test(group.source)), "every service group sits in Annex I, Section III or IV")
  ok(!REQUIREMENT_GROUPS.some((group) => group.id === "products" || group.id === "emergency" || group.id === "service-provider"), "the checklist's duty sections are not offered")
  const productRecord = buildRecord({ ...filled(), role: "importer", requirementGroups: [products[0].id] }, TODAY).sections[0].rows.find((row) => row.label === "Groups of accessibility requirements")
  ok(productRecord?.value.includes("Annex I, Section I; Article 4(2)") === true, "the record prints the product group with its Annex I source")
  same(productRecord?.ref ?? null, "Article 4(2) and Article 4(3); Annex I", "under the Article 4 reference")
  same(sanitiseState({ ...filled(), requirementGroups: ["products", "ecommerce"] }).requirementGroups.join(","), "ecommerce", "a saved tick for the old product duties group is dropped")
}

// ---------------------------------------------------------------------------------------------
// Numbers as people type them
// ---------------------------------------------------------------------------------------------
{
  const value = (raw: string) => parseAmount(raw).value
  same(value("12500"), 12500, "plain digits")
  same(value("12500.50"), 12500.5, "decimal point")
  same(value("12500,50"), 12500.5, "decimal comma")
  same(value("12,500.50"), 12500.5, "comma thousands, decimal point")
  same(value("12.500,50"), 12500.5, "point thousands, decimal comma")
  same(value("1.234.567,89"), 1234567.89, "several thousands separators")
  same(value("1,234,567"), 1234567, "commas as thousands only")
  same(value("2.000"), 2000, "in an amount, one separator and three digits reads as thousands")
  same(value("2,000"), 2000, "the same with a comma")
  same(value("9,5"), 9.5, "nine and a half with a comma")
  same(value("9.5"), 9.5, "nine and a half with a point")
  same(value("0.125"), 0.125, "a leading zero keeps the decimal reading")
  same(value("0,5"), 0.5, "half with a comma")
  same(value("12 500,50"), 12500.5, "spaces as thousands separators")
  same(value("12\u00a0500"), 12500, "a non-breaking space")
  same(value("12'500.50"), 12500.5, "apostrophes as thousands separators")
  same(value("€ 2 000 000"), 2000000, "a euro sign")
  same(value("2000000 EUR"), 2000000, "a currency code")
  same(value("eur 1.250,75"), 1250.75, "a currency code in lower case")
  same(value("0"), 0, "zero is a number")
  same(value("1234,567"), 1234.567, "four digits before a single separator cannot be grouping")
  same(value(""), null, "empty is not a number")
  same(parseAmount("   ").empty, true, "blank is empty")
  same(parseAmount("").error, null, "empty is not an error")
  ok(parseAmount("-5").error !== null, "a negative number is refused")
  ok(parseAmount("\u22125").error !== null, "a minus sign is refused")
  ok(parseAmount("abc").error !== null, "letters are refused")
  ok(parseAmount("2m").error !== null, "abbreviations are refused")
  ok(parseAmount("2 mio").error !== null, "a word for million is refused, never read as 2")
  ok(parseAmount("2 MLN").error !== null, "in capitals too")
  ok(parseAmount("1e5").error !== null, "exponent notation is refused")
  ok(parseAmount("1.2.3").error !== null, "bad grouping is refused")
  ok(parseAmount("1,2.3,4").error !== null, "two decimal marks are refused")
  ok(parseAmount("12,34.5").error !== null, "bad grouping before a decimal mark is refused")
  same(parseAmount("12.500,50").hadSeparator, true, "an entry with separators is flagged so the page shows how it was read")
  same(parseAmount("12500").hadSeparator, false, "plain digits are not flagged")

  // D1. A headcount is a count: one separator is always the decimal mark.
  const count = (raw: string) => parseAmount(raw, "count").value
  same(count("9.125"), 9.125, "9.125 persons is nine and an eighth, not 9,125")
  same(count("9,375"), 9.375, "the same with a comma")
  same(count("9.999"), 9.999, "9.999 persons is fewer than 10")
  same(count("9,5"), 9.5, "nine and a half")
  same(count("249.999"), 249.999, "fewer than 250")
  same(count("1.234.567"), 1234567, "several separators of one kind still group thousands")
  same(count("1,234.5"), 1234.5, "a comma and a point are read as before")
  same(count("42"), 42, "plain digits")
  same(value("9.125"), 9125, "the amount reading is unchanged")
  same(sizeOf({ ...EMPTY_STATE, persons: "9.125", turnover: "100000" }).micro, true, "9.125 persons with a small turnover is a microenterprise on the figures")
  same(sizeOf({ ...EMPTY_STATE, persons: "9,375", turnover: "100000" }).micro, true, "and so is 9,375")
  same(sizeOf({ ...EMPTY_STATE, persons: "9.999", turnover: "100000" }).category, "microenterprise", "9.999 is not read as 9,999 persons")
  same(sizeOf({ ...EMPTY_STATE, persons: "10.001", turnover: "100000" }).micro, false, "10.001 persons is not fewer than 10")
  ok(buildRecord({ ...filled(), persons: "9.125" }, TODAY).sections[0].rows.some((row) => row.label === "Persons employed" && row.value === "9.125"), "the record shows the headcount as it was read")

  same(roundTo(1.005, 2), 1.01, "rounding half up does not drift")
  same(roundTo(0.1 + 0.2, 6), 0.3, "sums are cleaned of binary noise")
  same(roundTo(5.5e-8, 4), 0, "a number that prints in exponent form is still rounded")
  same(roundTo(-1.005, 2), -1.01, "negative numbers round away from zero")
  same(formatAmount(1234567.891), "1,234,567.891", "amounts are shown back as they were read, with thousands separators")
  same(formatAmount(12500), "12,500", "whole amounts have no decimals")
  same(formatAmount(0.5), "0.5", "half a unit is not rounded away")
  same(formatAmount(9.125), "9.125", "three decimals are kept")
  same(formatPercent(0.03125), "3.13%", "a ratio is shown as a percentage with two decimals")
  same(formatPercent(0), "0.00%", "zero per cent")
  same(formatPercent(1.5), "150.00%", "a ratio above one is shown as it is")
}

// ---------------------------------------------------------------------------------------------
// D3. Small ratios keep significant figures and never use exponent notation
// ---------------------------------------------------------------------------------------------
{
  same(plainDecimal(0.03325025, 4), "0.0333", "an ordinary ratio keeps four decimals")
  same(plainDecimal(0.25, 4), "0.25", "trailing zeros are dropped")
  same(plainDecimal(1.5, 4), "1.5", "above one")
  same(plainDecimal(0, 4), "0", "zero")
  same(plainDecimal(50 / 6_500_000, 4), "0.00000769", "a small ratio keeps three significant figures")
  same(plainDecimal(0.5 / 9_000_000, 4), "0.0000000556", "a very small ratio is written out in full")
  same(plainDecimal(0.001, 4), "0.001", "an exact power of ten")
  same(formatRatio(50 / 6_500_000), "0.00000769", "the ratio formatter uses it")
  same(formatPercent(50 / 6_500_000), "0.000769%", "a small percentage is not shown as 0.00%")
  same(formatPercent(0.5 / 9_000_000), "0.00000556%", "nor a very small one")
  same(formatPercent(0.0001), "0.01%", "one hundredth of a per cent still has two decimals")

  const small = ratio(50, 6_500_000)
  same(small ? ratioArithmetic(small, "EUR") : null, "50 EUR ÷ 6,500,000 EUR = 0.00000769 (0.000769%)", "net costs of 50 over a turnover of 6,500,000 no longer reads as zero")
  const tiny = ratio(0.5, 9_000_000)
  same(tiny ? ratioArithmetic(tiny, "EUR") : null, "0.5 EUR ÷ 9,000,000 EUR = 0.0000000556 (0.00000556%)", "0.5 over 9,000,000 is written without an exponent")
  const state: BurdenState = { ...filled(), costs: { ...EMPTY_STATE.costs, "a-i": "0,5" }, netTurnover: "9.000.000", operatingExpenditure: "9000000", capitalExpenditure: "" }
  const text = recordSheets(state, TODAY).flatMap((sheet) => sheet.rows).map((row) => row.join(" ")).join("\n")
  ok(!/\de-\d/.test(text.replace(/[0-9a-f]{8}@/g, "")), "no figure in the record is in exponent form")
  ok(text.includes("= 0.0000000556 (0.00000556%)"), "the record carries the small ratio")
  ok(!text.includes("= 0 (0.00%)"), "and never shows a ratio above zero as zero")
}

// ---------------------------------------------------------------------------------------------
// Size at the boundaries of Article 3(23) and 3(24)
// ---------------------------------------------------------------------------------------------
{
  const micro = (persons: number | null, turnover: number | null, balance: number | null) => classifySize(persons, turnover, balance).micro
  same(micro(9, 2_000_000, null), true, "9 persons and turnover of exactly EUR 2 million: microenterprise")
  same(micro(9, 2_000_000.01, 2_000_000), true, "turnover just over, balance sheet exactly EUR 2 million: microenterprise")
  same(micro(9, 2_000_000.01, 2_000_000.01), false, "both just over EUR 2 million: not a microenterprise")
  same(micro(9, 3_000_000, 1_500_000), true, "either financial test is enough (Article 3(23) says 'or')")
  same(micro(9, 1_500_000, 30_000_000), true, "turnover within the limit is enough whatever the balance sheet")
  same(micro(10, 100_000, 100_000), false, "exactly 10 persons: not fewer than 10")
  same(micro(9.99, 100_000, null), true, "fewer than 10 counted in fractions")
  same(micro(0, 0, 0), true, "no staff and no turnover")
  same(micro(9, 2_000_000.01, null), null, "turnover over the limit and no balance sheet: not settled")
  same(micro(9, null, 2_000_000.01), null, "balance sheet over the limit and no turnover: not settled")
  same(micro(9, null, null), null, "no financial figure: not settled")
  same(micro(null, 100, 100), null, "no headcount: not settled")
  same(micro(250, null, null), false, "the headcount alone can rule it out")

  const category = (persons: number | null, turnover: number | null, balance: number | null) => classifySize(persons, turnover, balance).category
  same(category(9, 2_000_000, null), "microenterprise", "category: microenterprise")
  same(category(10, 2_000_000, null), "sme", "10 persons within the SME limits: SME")
  same(category(249, 50_000_000, null), "sme", "249 persons and turnover of exactly EUR 50 million: SME")
  same(category(249, 50_000_000.01, 43_000_000), "sme", "balance sheet of exactly EUR 43 million is enough")
  same(category(249, 50_000_000.01, 43_000_000.01), "larger", "both over: not an SME")
  same(category(250, 1_000_000, 1_000_000), "larger", "exactly 250 persons: not fewer than 250")
  same(category(9, 3_000_000, 3_000_000), "sme", "a small firm over both microenterprise limits is an SME")
  same(category(50, null, null), "undetermined", "no financial figures: SME status not settled")
  same(classifySize(50, null, null).micro, false, "but it is known not to be a microenterprise")
  same(classifySize(9, 2_000_000, null).sme, false, "Article 3(24) excludes microenterprises from SMEs")

  const service = filled()
  same(sizeOf(service).category, "sme", "figures typed with separators are read before the size test")
  same(isMicroServiceProvider(service), false, "42 persons: not a microenterprise providing services")
  same(isMicroServiceProvider({ ...service, persons: "9", turnover: "2.000.000" }), true, "9 persons and EUR 2 million turnover providing services: Article 4(5) applies")
  same(isMicroServiceProvider({ ...service, role: "importer", persons: "9", turnover: "2.000.000" }), false, "Article 4(5) is about services, not products")
  same(isMicroDealingWithProducts({ ...service, role: "importer", persons: "9", turnover: "2.000.000" }), true, "a microenterprise importer deals with products (Article 14(4))")
  same(isMicroDealingWithProducts({ ...service, role: "importer" }), false, "a larger importer is not a microenterprise")

  // D5. A figure that cannot be read is not reported as a figure that was not entered.
  ok(sizeOf({ ...service, persons: "abc" }).reason.includes("The number of persons cannot be read as a number"), "an unreadable headcount is named")
  ok(!sizeOf({ ...service, persons: "abc" }).reason.includes("Enter the number of persons"), "and not called missing")
  ok(sizeOf({ ...service, persons: "5", turnover: "1.2.3", balanceSheet: "" }).reason.includes("The annual turnover cannot be read as a number"), "an unreadable turnover is named")
  same(sizeOf({ ...service, persons: "5", turnover: "1.2.3", balanceSheet: "" }).micro, null, "and leaves the size unsettled")
  ok(sizeOf({ ...service, balanceSheet: "abc" }).reason.includes("was left out"), "an unreadable figure that does not change the result is still mentioned")
  same(sizeOf({ ...service, balanceSheet: "abc" }).category, "sme", "while the result stands")
}

// ---------------------------------------------------------------------------------------------
// The two ratios Annex VI names
// ---------------------------------------------------------------------------------------------
{
  const state = filled()
  const totals = costTotals(state.costs)
  same(totals.groups.a, 26500.5, "one-off organisational costs add up")
  same(totals.groups.b, 40000, "on-going production and development costs add up")
  same(totals.total, 66500.5, "net costs of compliance are the sum of both groups")
  same(totals.entered.length, 6, "six elements entered")
  same(totals.blank.join(","), "a-iii,a-iv,b-ii", "blank elements are listed")
  same(totals.invalid.length, 0, "nothing unreadable")

  same(costTotals(EMPTY_STATE.costs).total, null, "no costs entered: no total")
  same(costTotals({ ...EMPTY_STATE.costs, "a-i": "abc", "a-ii": "10" }).total, null, "an unreadable figure stops the total")
  same(costTotals({ ...EMPTY_STATE.costs, "a-i": "abc", "b-i": "10" }).groupUnreadable.a, true, "the group holding the unreadable figure is marked")
  same(costTotals({ ...EMPTY_STATE.costs, "a-i": "abc", "b-i": "10" }).groupUnreadable.b, false, "the other group is not")
  same(costTotals({ ...EMPTY_STATE.costs, "a-i": "0.1", "a-ii": "0.2" }).total, 0.3, "decimal sums are exact")
  same(costTotals({ ...EMPTY_STATE.costs, "a-i": "0" }).total, 0, "a zero cost is an entry, not a blank")

  const overall = overallCosts("1.900.000", "100.000")
  same(overall.total, 2000000, "overall costs are operating plus capital expenditure")
  same(overallCosts("1900000", "").total, 1900000, "a blank part counts as zero")
  same(overallCosts("", "").total, null, "nothing entered: no overall costs")
  same(overallCosts("", "").unreadable, false, "and nothing unreadable")
  same(overallCosts("x", "5").total, null, "an unreadable part stops the total")
  same(overallCosts("x", "5").unreadable, true, "and is marked as unreadable, not missing")

  const ratios = annexRatios(state)
  same(ratios.criterion1?.value ?? null, 66500.5 / 2000000, "criterion 1: net costs divided by overall costs")
  same(ratios.criterion3?.value ?? null, 66500.5 / 6500000, "criterion 3: net costs divided by net turnover")
  same(formatPercent(ratios.criterion1?.value ?? 0), "3.33%", "criterion 1 as a percentage")
  same(formatPercent(ratios.criterion3?.value ?? 0), "1.02%", "criterion 3 as a percentage")
  same(ratios.criterion1 ? ratioArithmetic(ratios.criterion1, "EUR") : null, "66,500.5 EUR ÷ 2,000,000 EUR = 0.0333 (3.33%)", "the arithmetic is written out")

  same(ratio(100, 0), null, "no ratio when the denominator is zero")
  same(ratio(null, 100), null, "no ratio without net costs")
  same(ratio(100, null), null, "no ratio without a denominator")
  same(ratio(0, 100)?.value ?? null, 0, "zero net costs give a ratio of zero")
  same(ratio(50, 200)?.value ?? null, 0.25, "a simple ratio")
  same(annexRatios({ ...state, netTurnover: "" }).criterion3, null, "criterion 3 needs net turnover")
  same(annexRatios({ ...state, netTurnover: "" }).netTurnoverUnreadable, false, "a blank turnover is missing, not unreadable")
  same(annexRatios({ ...state, netTurnover: "1.2.3" }).netTurnoverUnreadable, true, "an unreadable turnover is marked")
  same(annexRatios({ ...state, operatingExpenditure: "", capitalExpenditure: "" }).criterion1, null, "criterion 1 needs overall costs")
  same(annexRatios({ ...state, netTurnover: "0" }).criterion3, null, "a turnover of zero gives no ratio")
}

// ---------------------------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------------------------
{
  ok(isIsoDate("2026-12-28"), "a real date")
  ok(isIsoDate("2028-02-29"), "29 February in a leap year")
  ok(!isIsoDate("2026-02-29"), "29 February outside a leap year")
  ok(!isIsoDate("2026-13-01"), "month 13")
  ok(!isIsoDate("28/12/2026"), "another format")
  ok(!isIsoDate(""), "empty")

  same(addYears("2026-12-28", 5), "2031-12-28", "five years on, same calendar date")
  same(addYears("2028-02-29", 5), "2033-02-28", "29 February moves to 28 February outside a leap year")
  same(addYears("2028-02-29", 4), "2032-02-29", "29 February stays in a leap year")
  same(addYears("2025-06-28", 5), "2030-06-28", "an assessment on 28 June 2025 is due again by 28 June 2030")
  same(addYears("nonsense", 5), null, "no date from a bad date")
  same(formatDate("2031-12-28"), "28 December 2031", "dates are written out")
  same(formatDate("2031-02-03"), "3 February 2031", "no leading zero on the day")
  same(formatDate("x"), "", "a bad date is not formatted")

  const service = filled()
  same(renewalRuleApplies(service), true, "a service provider relying on disproportionate burden: Article 14(5) applies")
  same(latestRenewalDate(service), "2031-12-28", "Article 14(5)(c): five years after the assessment date")
  same(reviewDate(service).date, "2031-12-28", "review by the Article 14(5)(c) date")
  same(reviewDate(service).basis, "article-14-5-c", "and the basis is named")
  same(reviewDate(service).note, null, "with nothing to note")

  const product: BurdenState = { ...service, role: "manufacturer" }
  same(renewalRuleApplies(product), false, "Article 14(5) is addressed to service providers")
  same(latestRenewalDate(product), null, "no renewal date is computed for a product")
  same(reviewDate(product).date, null, "no review date unless the operator chooses one")
  same(reviewDate({ ...product, ownReviewDate: "2028-01-15" }).date, "2028-01-15", "the operator's own review date is used for a product")
  same(reviewDate({ ...product, ownReviewDate: "2028-01-15" }).basis, "own", "and marked as their own")

  const alterationOnly: BurdenState = { ...service, groundBurden: false, groundAlteration: true }
  same(latestRenewalDate(alterationOnly), null, "Article 14(5) concerns point (b) only, not fundamental alteration")

  same(reviewDate({ ...service, ownReviewDate: "2029-06-01" }).date, "2029-06-01", "an earlier date of the operator's own is used")
  same(reviewDate({ ...service, ownReviewDate: "2031-12-28" }).basis, "own", "the same day as the latest date is allowed")
  const late = reviewDate({ ...service, ownReviewDate: "2031-12-29" })
  same(late.date, "2031-12-28", "a later date is not used: Article 14(5)(c) says at least every five years")
  ok(late.error !== null, "and the visitor is told why")
  ok(reviewDate({ ...service, ownReviewDate: "2026-12-28" }).error !== null, "a review date on the assessment date is refused")
  same(reviewDate({ ...service, assessmentDate: "" }).date, null, "no assessment date: no computed review date")

  // D6. With no assessment date, a date of the operator's own cannot be checked against the limit.
  const unchecked = reviewDate({ ...service, assessmentDate: "", ownReviewDate: "2040-01-01" })
  same(unchecked.date, "2040-01-01", "the date is used")
  same(unchecked.error, null, "it is not an error")
  ok(unchecked.note !== null && unchecked.note.includes("has not been checked against the five-year limit in Article 14(5)(c)"), "but the visitor is told the limit could not be checked")
  ok(completenessCheck({ ...service, assessmentDate: "", ownReviewDate: "2040-01-01" }).some((item) => item.id === "review-unchecked"), "and so is the completeness check")
  ok(reviewText({ ...service, assessmentDate: "", ownReviewDate: "2040-01-01" }).includes("has not been checked"), "and the record")
  same(reviewDate({ ...product, assessmentDate: "", ownReviewDate: "2040-01-01" }).note, null, "no note where Article 14(5) does not apply")

  same(retentionEndDate(service), null, "no last date: the five years have not started")
  same(retentionEndDate({ ...service, lastSuppliedDate: "2027-03-31" }), "2032-03-31", "Article 14(3): five years from the last provision of the service")
  same(retentionCheck({ ...service, lastSuppliedDate: "2027-03-31" }), null, "dates in order raise nothing")

  // D7. A last date of supply before the assessment date is flagged.
  const backwards: BurdenState = { ...service, assessmentDate: "2028-02-29", lastSuppliedDate: "2020-01-01" }
  same(retentionEndDate(backwards), "2025-01-01", "five years from 1 January 2020")
  const warning = retentionCheck(backwards) ?? ""
  ok(warning.includes("before the assessment date (29 February 2028)") && warning.includes("1 January 2025") && warning.includes("Check both dates"), "the visitor is told the retention period ended before the assessment")
  ok(retentionText(backwards).includes("Check both dates"), "the record says so too")
  ok(completenessCheck(backwards).some((item) => item.id === "retention-dates"), "and the completeness check")
  ok((retentionCheck({ ...service, lastSuppliedDate: "2026-06-30" }) ?? "").includes("before the assessment date"), "a last date a few months before the assessment is flagged as well")
  same(retentionCheck({ ...service, assessmentDate: "", lastSuppliedDate: "2020-01-01" }), null, "nothing to compare without an assessment date")
}

// ---------------------------------------------------------------------------------------------
// A2. A microenterprise providing services: no duty stated, no Article 14(5)(c) date
// ---------------------------------------------------------------------------------------------
{
  const state = microService()
  same(isMicroServiceProvider(state), true, "5 persons and a turnover of 500,000 providing services: a microenterprise on the figures")
  same(renewalRuleApplies(state), false, "Article 14(5) is not applied")
  same(latestRenewalDate(state), null, "no date is worked out under Article 14(5)(c)")
  same(reviewDate(state).date, null, "so there is no review date")
  same(reviewDate(state).basis, null, "and no basis")
  const duty = documentationDuty(state)
  ok(duty.includes("Article 4(5) exempts microenterprises providing services"), "the record points to Article 4(5)")
  ok(!/must be documented|must document/i.test(duty), "and does not say the assessment must be documented")
  ok(duty.includes("states no documentation duty"), "it says no duty is stated")
  ok(retentionText(state).includes("states no retention period") && !retentionText(state).includes("keep all relevant results"), "no retention period is stated")
  ok(renewalText(state).includes("works out no renewal date") && !renewalText(state).includes("2031"), "no renewal date is given")
  ok(reviewText(state).includes("Article 4(5) applies") && !reviewText(state).includes("2031"), "the review line says why there is no date")
  const record = buildRecord(state, TODAY)
  const recordText = record.sections.flatMap((section) => section.rows).map((row) => `${row.label}: ${row.value} [${row.ref ?? ""}]`).join("\n")
  ok(!recordText.includes("28 December 2031"), "the record carries no 2031 date")
  ok(!/Review by: [^\n]*Article 14\(5\)\(c\)\)/.test(recordText) && !recordText.includes("[Article 14(5)(c)]"), "and no Article 14(5)(c) review reference")
  ok(!/must be documented/.test(recordText), "nowhere does it say must be documented")
  ok(record.sections.find((section) => section.id === "gate")?.rows.some((row) => row.ref === "Article 4(5)") === true, "section 2 and section 5 now agree")
  ok(completenessCheck(state).some((item) => item.id === "micro-service"), "the completeness check points to Article 4(5)")
  ok(!completenessCheck({ ...state, assessmentDate: "" }).some((item) => item.message.includes("Article 14(5)")), "an undated assessment is not tied to Article 14(5) for this operator")
  same(reviewDate({ ...state, ownReviewDate: "2029-01-01" }).basis, "own", "a review date of the operator's own is still allowed")
  same(reviewDate({ ...state, ownReviewDate: "2040-01-01" }).error, null, "and is not held to the five-year limit")
  ok(informText(state).includes("does not apply to microenterprises"), "Article 14(8), second subparagraph is quoted for it")

  // Not settled: the date is still worked out, with the condition spelt out.
  const unsettled: BurdenState = { ...filled(), persons: "5", turnover: "", balanceSheet: "" }
  same(latestRenewalDate(unsettled), "2031-12-28", "with the size unsettled the Article 14(5)(c) date is still shown")
  ok(renewalText(unsettled).includes("If the operator is a microenterprise providing services, Article 4(5) applies and this date does not"), "with the condition it depends on")
}

// ---------------------------------------------------------------------------------------------
// B4, D4. Documentation and retention say what depends on role and size
// ---------------------------------------------------------------------------------------------
{
  const state = filled()
  ok(documentationDuty(state).startsWith("Article 14(3): the assessment must be documented"), "an operator that is not a microenterprise is told to document")
  const microImporter: BurdenState = { ...state, role: "importer", persons: "9", turnover: "100000" }
  ok(documentationDuty(microImporter).startsWith("Article 14(4): microenterprises dealing with products are exempted"), "a microenterprise dealing with products is pointed to Article 14(4)")

  const importerUnsettled: BurdenState = { ...state, role: "importer", persons: "5", turnover: "", balanceSheet: "" }
  ok(!/must be documented/.test(documentationDuty(importerUnsettled)), "an importer whose size is not settled is not told flatly to document")
  ok(documentationDuty(importerUnsettled).includes("Microenterprise status is not settled") && documentationDuty(importerUnsettled).includes("Article 14(4)"), "it is told what turns on its size")
  const noRole: BurdenState = { ...state, role: "", persons: "", turnover: "", balanceSheet: "" }
  ok(!/must be documented/.test(documentationDuty(noRole)), "nor is an operator with no role chosen")
  ok(documentationDuty(noRole).includes("The role and microenterprise status are not settled"), "it is told both are open")
  ok(documentationDuty({ ...state, role: "", persons: "5", turnover: "100000" }).includes("No role is chosen"), "a microenterprise with no role is asked for the role")
  ok(documentationDuty({ ...state, persons: "5", turnover: "", balanceSheet: "" }).includes("Article 4(5)"), "a service provider whose size is not settled is pointed to Article 4(5)")
  ok(documentationDuty({ ...state, role: "" }).startsWith("Article 14(3): the assessment must be documented"), "a larger operator must document whatever its role")

  const microRetention = retentionText(microImporter)
  ok(microRetention.includes("names only the requirement to document the assessment") && microRetention.includes("does not settle whether the five-year retention applies"), "retention for a product microenterprise is shown as unsettled")
  ok(!microRetention.startsWith("Article 14(3): keep all relevant results"), "not as a flat duty")
  ok(retentionText({ ...microImporter, lastSuppliedDate: "2027-03-31" }).includes("If it applies:") && retentionText({ ...microImporter, lastSuppliedDate: "2027-03-31" }).includes("31 March 2032"), "the date is given conditionally")
  ok(retentionText(state).startsWith("Article 14(3): keep all relevant results for five years"), "other operators get the Article 14(3) rule")
  ok(NATIONAL_LAW_NOTE.includes("can differ from the Directive in substance"), "the national law note allows for differences of substance")
}

// ---------------------------------------------------------------------------------------------
// Stored answers
// ---------------------------------------------------------------------------------------------
{
  ok(isEmptyState(EMPTY_STATE), "a new worksheet is empty")
  ok(isEmptyState({ ...EMPTY_STATE, updatedAt: "2026-12-28T10:00:00.000Z" }), "a timestamp alone is not content")
  ok(!isEmptyState(filled()), "a filled worksheet is not empty")
  same(JSON.stringify(sanitiseState(JSON.parse(JSON.stringify(filled())))), JSON.stringify(filled()), "a saved worksheet survives a round trip")
  ok(isEmptyState(sanitiseState(null)), "nothing stored gives an empty worksheet")
  ok(isEmptyState(sanitiseState({ version: 99, operatorName: "x" })), "another version is ignored")

  const tampered = sanitiseState({
    version: 1,
    operatorName: 42,
    role: "regulator",
    funding: "maybe",
    requirementGroups: ["ecommerce", "nonsense", "ecommerce", 7],
    costs: { "a-i": "100", "z-z": "5", "a-ii": 7 },
    assessmentDate: "28/12/2026",
    currency: "eur<script>",
    groundBurden: "yes",
    reasoning: "x".repeat(10000),
  })
  same(tampered.operatorName, "", "a non-string value is dropped")
  same(tampered.role, "", "an unknown role is dropped")
  same(tampered.funding, "", "an unknown funding answer is dropped")
  same(tampered.requirementGroups.join(","), "ecommerce", "only known requirement groups survive, once each")
  same(tampered.costs["a-i"], "100", "a known cost element is kept")
  same(tampered.costs["a-ii"], "", "a non-string cost is dropped")
  same(Object.keys(tampered.costs).length, 9, "unknown cost elements are dropped")
  same(tampered.assessmentDate, "", "a malformed date is dropped")
  same(tampered.currency, "EURS", "the currency is letters only, at most four")
  same(tampered.groundBurden, false, "a ground must be a real boolean")
  same(tampered.reasoning.length, 4000, "long text is capped")
}

// ---------------------------------------------------------------------------------------------
// Completeness check: says what is missing or unreadable, never a verdict
// ---------------------------------------------------------------------------------------------
{
  const ids = (state: BurdenState) => completenessCheck(state).map((item) => item.id)
  const item = (state: BurdenState, id: string) => completenessCheck(state).find((each) => each.id === id)
  same(ids(filled()).join(","), "costs-blank", "a filled worksheet is flagged only for the cost elements left blank")
  ok(ids(EMPTY_STATE).includes("role") && ids(EMPTY_STATE).includes("grounds") && ids(EMPTY_STATE).includes("conclusion") && ids(EMPTY_STATE).includes("date"), "an empty worksheet lists what is missing")
  ok(!ids(EMPTY_STATE).includes("costs"), "no Annex VI items until disproportionate burden is the ground")
  ok(ids({ ...filled(), benefitForPersons: "" }).includes("benefit"), "a missing benefit estimate is flagged")
  same(item({ ...filled(), benefitForPersons: "" }, "benefit")?.ref ?? null, "Annex VI, criterion 2", "and tied to criterion 2")
  ok(ids({ ...filled(), frequencyOfUse: "" }).includes("frequency-of-use"), "frequency of use is flagged")
  ok(ids({ ...filled(), amountOfUse: "" }).includes("amount-of-use"), "amount of use is flagged")
  ok(ids({ ...filled(), netTurnover: "" }).includes("turnover"), "missing net turnover is flagged for criterion 3")
  ok(ids({ ...filled(), operatingExpenditure: "", capitalExpenditure: "" }).includes("overall"), "missing overall costs are flagged for criterion 1")
  ok(ids({ ...filled(), funding: "yes" }).includes("funding-yes"), "outside funding is flagged with Article 14(6)")
  ok(item({ ...filled(), funding: "yes" }, "funding-yes")?.message.includes("shall not be entitled to rely on point (b) of paragraph 1") === true, "in the Directive's own words")
  ok(ids({ ...filled(), funding: "" }).includes("funding"), "an unanswered funding question is flagged")
  ok(ids({ ...filled(), persons: "9", turnover: "100000" }).includes("micro-service"), "a microenterprise providing services is pointed to Article 4(5)")
  ok(!ids({ ...filled(), persons: "9", turnover: "100000", authorities: "", memberStates: "" }).includes("authorities"), "microenterprises are not asked about informing authorities (Article 14(8))")
  ok(ids({ ...filled(), authorities: "", memberStates: "" }).includes("authorities"), "other operators are")
  ok(ids({ ...filled(), groundAlteration: true }).includes("alteration"), "fundamental alteration needs its own reasoning")

  // D5. Unreadable figures are reported as unreadable.
  const badOverall: BurdenState = { ...filled(), operatingExpenditure: "1.2.3" }
  ok(ids(badOverall).includes("overall-unreadable") && !ids(badOverall).includes("overall"), "an unreadable operating expenditure is not reported as not entered")
  ok(item(badOverall, "overall-unreadable")?.message.includes("cannot be read as a number") === true, "the message says it cannot be read")
  const badTurnover: BurdenState = { ...filled(), netTurnover: "1.2.3" }
  ok(ids(badTurnover).includes("turnover-unreadable") && !ids(badTurnover).includes("turnover"), "nor is an unreadable net turnover")
  const badRecord = buildRecord(badOverall, TODAY).sections.find((section) => section.id === "criterion-1")
  same(badRecord?.rows.find((row) => row.label.startsWith("Overall costs"))?.value ?? null, "Not added up: a figure could not be read", "the record says the overall costs could not be added up")
  ok(badRecord?.rows.find((row) => row.label.startsWith("Operating expenditure"))?.value.startsWith("Could not be read as a number: 1.2.3") === true, "and shows the entry that could not be read")
  ok(badRecord?.rows.find((row) => row.label.startsWith("Ratio"))?.value.includes("a figure could not be read") === true, "the ratio line gives the same reason")
  ok(buildRecord(badTurnover, TODAY).sections.find((section) => section.id === "criterion-3")?.rows.some((row) => row.value.startsWith("Could not be read as a number: 1.2.3")) === true, "the turnover row too")
  ok(item({ ...filled(), persons: "abc" }, "size")?.message.includes("cannot be read as a number") === true, "an unreadable headcount is reported as unreadable")

  // B13, B12. Wording: criterion 2 "names", and the tool's own suggestions are labelled.
  const criterionTwo = completenessCheck({ ...filled(), operatorCosts: "", operatorBenefits: "", benefitForPersons: "" }).map((each) => each.message).join(" ")
  ok(!criterionTwo.includes("criterion 2 requires") && criterionTwo.includes("which criterion 2 names"), "criterion 2 names its parts; the check does not say it requires them")
  ok(item({ ...filled(), period: "" }, "period")?.message.includes("our suggestion and not a requirement") === true, "stating the period is labelled as the tool's suggestion")

  // B8. Recital 66 is cited for disproportionate burden only.
  const alterationOnly: BurdenState = { ...filled(), groundBurden: false, groundAlteration: true, alterationReasoning: "Reasoning.", extentStillMet: "" }
  same(item(alterationOnly, "extent")?.ref ?? null, "Article 14(1)", "for fundamental alteration alone the extent item cites Article 14(1)")
  ok(item(alterationOnly, "extent")?.message.includes("Recital 66") === false, "and not Recital 66")
  same(item({ ...filled(), extentStillMet: "" }, "extent")?.ref ?? null, "Article 14(1) and Recital 66", "with disproportionate burden ticked it adds Recital 66")
  same(buildRecord(alterationOnly, TODAY).sections.find((section) => section.id === "conclusion")?.rows.find((row) => row.label.startsWith("How far"))?.ref ?? null, "Article 14(1)", "the record row follows the same rule")
  same(buildRecord(filled(), TODAY).sections.find((section) => section.id === "conclusion")?.rows.find((row) => row.label.startsWith("How far"))?.ref ?? null, "Article 14(1) and Recital 66", "for both cases")

  // B9. The undated-assessment item depends on the role.
  same(item({ ...filled(), assessmentDate: "" }, "date")?.ref ?? null, "Article 14(3) and Article 14(5)", "a service provider relying on burden is told about Article 14(5)")
  const productUndated = item({ ...filled(), role: "manufacturer", assessmentDate: "" }, "date")
  same(productUndated?.ref ?? null, "Article 14(3)", "a manufacturer is not")
  ok(productUndated?.message.includes("Article 14(5)") === false, "its message does not mention a renewal under Article 14(5)")
  same(item({ ...filled(), role: "importer", persons: "5", turnover: "100000", assessmentDate: "" }, "date")?.ref ?? null, "Article 14(2)", "a microenterprise dealing with products is not pointed to the documentation paragraph")

  const everyMessage = [EMPTY_STATE, filled(), microService(), { ...filled(), funding: "yes" as const }, { ...filled(), groundAlteration: true }]
    .flatMap((state) => completenessCheck(state))
    .map((each) => each.message)
    .join(" ")
  ok(!/\bis disproportionate\b|\bis not disproportionate\b|\bisn't disproportionate\b/i.test(everyMessage), "no check item says the burden is or is not disproportionate")
}

// ---------------------------------------------------------------------------------------------
// D2. Titles and reminders follow the ground ticked
// ---------------------------------------------------------------------------------------------
{
  const burden = filled()
  const alteration: BurdenState = { ...filled(), groundBurden: false, groundAlteration: true }
  const both: BurdenState = { ...filled(), groundAlteration: true }
  const none: BurdenState = { ...filled(), groundBurden: false }
  same(groundsOf(burden), "burden", "burden ticked")
  same(groundsOf(alteration), "alteration", "alteration ticked")
  same(groundsOf(both), "both", "both ticked")
  same(groundsOf(none), "none", "none ticked")
  same(recordTitle(burden), "Assessment of disproportionate burden", "title for disproportionate burden")
  same(recordTitle(alteration), "Assessment of fundamental alteration", "title for fundamental alteration alone")
  same(recordTitle(both), "Assessment of fundamental alteration and disproportionate burden", "title for both")
  same(recordTitle(none), "Assessment under Article 14", "title with no ground ticked")
  same(recordProvisions(alteration), "Directive (EU) 2019/882, Article 14", "Annex VI is not named for fundamental alteration alone")
  same(recordProvisions(burden), "Directive (EU) 2019/882, Article 14 and Annex VI", "it is for disproportionate burden")
  const alterationRecord = buildRecord(alteration, TODAY)
  same(alterationRecord.title, "Assessment of fundamental alteration", "the record carries the title")
  ok(!alterationRecord.title.includes("disproportionate burden"), "which does not mention disproportionate burden")
  ok(!alterationRecord.notes.includes(NO_THRESHOLD_NOTE), "the note about ratios is left out of its closing notes")
  ok(buildRecord(burden, TODAY).notes.includes(NO_THRESHOLD_NOTE), "and kept for disproportionate burden")
  same(recordSheets(alteration, TODAY).find((sheet) => sheet.name === "About")?.rows[0][0] ?? null, "Assessment of fundamental alteration", "the Excel About sheet uses the same title")
  same(reminderSummary("alteration", "Ticket machine"), "Review EAA fundamental alteration assessment: Ticket machine", "the calendar summary for fundamental alteration")
  same(reminderSummary("burden", "Shop"), "Review EAA disproportionate burden assessment: Shop", "for disproportionate burden")
  same(reminderSummary("both", "Shop"), "Review EAA fundamental alteration and disproportionate burden assessment: Shop", "for both")
  same(reminderSummary("none", ""), "Review EAA Article 14 assessment: product or service not named", "and with nothing ticked")
  const ics = (buildReviewIcs({ reviewDate: "2029-01-15", basis: "own", grounds: "alteration", renewalRule: false, assessmentDate: "2026-12-28", subject: "Ticket machine", operatorName: "", stamp: new Date("2026-12-28T00:00:00.000Z") }) ?? "").replace(/\r\n /g, "")
  ok(ics.includes("SUMMARY:Review EAA fundamental alteration assessment: Ticket machine\r\n"), "the calendar file for fundamental alteration is not called a disproportionate burden review")
  ok(!/SUMMARY:[^\r]*disproportionate burden/.test(ics), "its summary does not mention disproportionate burden")
  same(recordFileStem(alteration, TODAY), "eaa-article-14-assessment-2026-12-28", "the file name does not name a ground")
}

// ---------------------------------------------------------------------------------------------
// The record and its Excel sheets
// ---------------------------------------------------------------------------------------------
{
  const state = filled()
  const record = buildRecord(state, TODAY)
  same(record.generatedOn, TODAY, "the record is dated")
  same(record.assessmentDate, "28 December 2026", "the assessment date is written out")
  same(record.operator, "Example Shop Ltd", "the operator is named")
  same(record.sections.map((section) => section.id).join(","), "operator,gate,criterion-1,criterion-2,criterion-3,conclusion,records", "the sections follow the worksheet's steps")
  ok(buildRecord({ ...state, groundAlteration: true }, TODAY).sections.some((section) => section.id === "alteration"), "fundamental alteration gets its own section when chosen")
  same(new Set(record.sections.map((section) => section.title)).size, record.sections.length, "section titles are unique")
  const unreadable = buildRecord({ ...state, costs: { ...state.costs, "b-iii": "abc" } }, TODAY).sections.find((section) => section.id === "criterion-1")
  same(unreadable?.table?.rows.find((row) => row[1] === "Subtotal of point (b)")?.[2] ?? null, "Not added up: a figure could not be read", "a subtotal with an unreadable figure is not shown as a sum")
  same(unreadable?.table?.rows.find((row) => row[1] === "Subtotal of point (a)")?.[2] ?? null, "26,500.5 EUR", "the other subtotal still is")

  const sheets = recordSheets(state, TODAY)
  same(sheets.map((sheet) => sheet.name).join(","), "Record,Annex VI costs,Completeness check,Directive text,About", "five sheets")
  ok(sheets.every((sheet) => sheet.name.length <= 31), "sheet names fit Excel's limit")
  const flat = (name: string) => (sheets.find((sheet) => sheet.name === name)?.rows ?? []).map((row) => row.join(" | ")).join("\n")
  const main = flat("Record")
  const costs = flat("Annex VI costs")
  const text = flat("Directive text")

  for (const criterion of ANNEX_VI_CRITERIA) {
    ok(main.includes(criterion.text), `the Record sheet quotes criterion ${criterion.number} in full`)
    ok(text.includes(criterion.text), `the Directive text sheet has criterion ${criterion.number}`)
  }
  for (const element of COST_ELEMENTS) {
    ok(main.includes(element.text), `the Record sheet has cost element ${element.point}`)
    ok(costs.includes(element.text), `the costs sheet has cost element ${element.point}`)
  }
  for (const group of ANNEX_VI_COST_GROUPS) ok(costs.includes(group.text), `the costs sheet has the heading of point ${group.label}`)
  for (const paragraph of ARTICLE_14) ok(text.includes(paragraph.text), `the Directive text sheet has Article 14(${paragraph.number})`)

  ok(main.includes("66,500.5 EUR ÷ 2,000,000 EUR = 0.0333 (3.33%)"), "the Record sheet shows the criterion 1 arithmetic")
  ok(main.includes("66,500.5 EUR ÷ 6,500,000 EUR = 0.0102 (1.02%)"), "and the criterion 3 arithmetic")
  ok(main.includes(NO_THRESHOLD_NOTE) && costs.includes(NO_THRESHOLD_NOTE), "both say the Directive sets no figure")
  ok(main.includes(NET_COSTS_NOTE) && costs.includes(NET_COSTS_NOTE), "both say the nine elements are what was added up and that Annex VI does not call the list closed")
  ok(main.includes("Net costs of compliance entered (sum of the figures for the Annex VI elements)"), "the net costs row is labelled as the sum of what was entered")
  ok(main.includes("Our conclusion in our own words."), "the operator's conclusion is carried over word for word")
  ok(main.includes("28 December 2031"), "the review date is in the record")
  ok(main.includes("Ireland, France"), "the Member States are in the record")
  ok(flat("About").includes("not legal advice"), "the About sheet says it is not legal advice")
  ok(flat("About").includes("Only the text published in the Official Journal is authentic"), "and which text is authentic")

  const costSheet = sheets.find((sheet) => sheet.name === "Annex VI costs")?.rows ?? []
  same(costSheet.find((row) => row[0] === "(a)(i)")?.[2] ?? null, 20000, "cost figures are written as numbers, not text")
  same(costSheet.find((row) => String(row[1]).startsWith("Net costs of compliance"))?.[2] ?? null, 66500.5, "the total is a number")
  same(costSheet.find((row) => row[0] === "(a)(iii)")?.[2] ?? null, "", "a blank element stays blank")
  const badSheet = recordSheets({ ...state, netTurnover: "1.2.3" }, TODAY).find((sheet) => sheet.name === "Annex VI costs")?.rows ?? []
  same(badSheet.find((row) => String(row[1]).startsWith("Net turnover"))?.[2] ?? null, "Could not be read", "an unreadable turnover is not left as an empty cell")

  const empty = recordSheets(EMPTY_STATE, TODAY)
  const emptyMain = (empty[0]?.rows ?? []).map((row) => row.join(" | ")).join("\n")
  for (const criterion of ANNEX_VI_CRITERIA) ok(emptyMain.includes(criterion.text), `an empty record still lists criterion ${criterion.number}`)
  ok(emptyMain.includes(NOT_ENTERED), "blank answers are shown as not entered")
  ok(emptyMain.includes("Not worked out"), "ratios are not invented when figures are missing")

  const everything = [state, EMPTY_STATE, microService(), { ...state, funding: "yes" as const }, { ...state, role: "manufacturer" as const }, { ...state, groundBurden: false, groundAlteration: true }]
    .flatMap((each) => recordSheets(each, TODAY))
    .filter((sheet) => sheet.name !== "Directive text")
    .flatMap((sheet) => sheet.rows)
    .map((row) => row.join(" "))
    .join(" ")
    .replace(state.conclusion, "")
  ok(!/\b(burden|it|this) (is|is not|isn't) disproportionate\b/i.test(everything), "the record never says the burden is or is not disproportionate")
  ok(!/[\u2014\u2013]/.test(everything), "no dash in our own wording")

  ok(informText({ ...state, persons: "9", turnover: "100000" }).includes("does not apply to microenterprises"), "microenterprises are told Article 14(8) does not apply to them")
  ok(informText(state).startsWith("Article 14(8): an operator that relies on Article 14(1)"), "other operators are told the duty")

  // B14. Article 14(5) keeps its "or" and "and".
  ok(RENEWAL_RULE.includes("with regard to each category or type of service"), "the renewal rule keeps 'each category or type of service'")
  ok(RENEWAL_RULE.includes("(a) when the service offered is altered; or (b) when requested to do so by the authorities responsible for checking compliance of services; and (c) in any event, at least every five years."), "and the 'or' and 'and' of points (a), (b) and (c)")
  ok(renewalText(state).startsWith(RENEWAL_RULE) && renewalText(state).includes("28 December 2031"), "service providers see the rule as written and the date")
  ok(reviewText(state).includes("when the authorities responsible for checking compliance of services request it"), "the review line names the authorities in full")
  ok(renewalText({ ...state, role: "distributor" }).includes("sets no renewal interval"), "product roles are told Article 14 sets no renewal interval")
  const manufacturer = recordSheets({ ...state, role: "manufacturer" }, TODAY)[0].rows.map((row) => row.join(" | ")).join("\n")
  ok(manufacturer.includes("the EU declaration of conformity shall state which accessibility requirements are subject to that exception"), "product records carry Article 16(1)")
  ok(!main.includes("EU declaration of conformity"), "service records do not")
  same(recordFileStem(state, TODAY), "eaa-article-14-assessment-2026-12-28", "the file is named after the assessment date")
  same(recordFileStem(EMPTY_STATE, "2027-01-02"), "eaa-article-14-assessment-2027-01-02", "or the day of export")
}

// ---------------------------------------------------------------------------------------------
// Calendar file
// ---------------------------------------------------------------------------------------------
{
  const reminder = {
    reviewDate: "2031-12-28",
    basis: "article-14-5-c" as const,
    grounds: "burden" as const,
    renewalRule: true,
    assessmentDate: "2026-12-28",
    subject: "Online shop; checkout, account",
    operatorName: "Example Shop Ltd",
    stamp: new Date("2026-12-28T09:30:00.000Z"),
  }
  const ics = buildReviewIcs(reminder)
  ok(ics !== null, "a calendar file is built")
  const body = ics ?? ""
  ok(body.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"), "it opens as an iCalendar file with CRLF line ends")
  ok(body.endsWith("END:VCALENDAR\r\n"), "and closes properly")
  ok(!/[^\r]\n/.test(body), "every line ends with CRLF")
  ok(body.includes("DTSTART;VALUE=DATE:20311228\r\n"), "an all-day event on the review date")
  ok(body.includes("DTEND;VALUE=DATE:20311229\r\n"), "ending the next day")
  ok(body.includes("DTSTAMP:20261228T093000Z\r\n"), "stamped with the time it was made")
  const unfolded = body.replace(/\r\n /g, "")
  ok(unfolded.includes("SUMMARY:Review EAA disproportionate burden assessment: Online shop\\; checkout\\, account\r\n"), "text values are escaped")
  ok(body.includes("TRIGGER:-P30D"), "with a reminder 30 days before")
  same((body.match(/BEGIN:VEVENT/g) ?? []).length, 1, "one event")
  const encoder = new TextEncoder()
  ok(body.split("\r\n").every((line) => encoder.encode(line).length <= 75), "no line is longer than 75 octets")
  const plain = unfolded.replace(/\\,/g, ",").replace(/\\;/g, ";")
  ok(plain.includes("with regard to each category or type of service"), "the description keeps 'each category or type of service'")
  ok(plain.includes("(a) when the service offered is altered; or (b) when requested to do so by the authorities responsible for checking compliance of services; and (c) in any event, at least every five years."), "and Article 14(5) with its 'or' and 'and', naming the authorities in full")
  ok(plain.includes("Article 14(5) of Directive (EU) 2019/882"), "it names the Directive")
  ok(unfolded.includes("eur-lex.europa.eu"), "and links it")
  ok(/UID:eaa-article-14-review-2031-12-28-[0-9a-f]{8}@accessibility\.build/.test(unfolded), "the event has a stable identifier")

  same(buildReviewIcs({ ...reminder }), ics, "the same answers give the same file")
  same(buildReviewIcs({ ...reminder, reviewDate: "" }), null, "no file without a review date")
  const ownWithRule = (buildReviewIcs({ ...reminder, basis: "own", reviewDate: "2028-02-29" }) ?? "").replace(/\r\n /g, "").replace(/\\,/g, ",").replace(/\\;/g, ";")
  ok(ownWithRule.includes("DTEND;VALUE=DATE:20280301"), "the day after 29 February is 1 March")
  ok(ownWithRule.includes("review date chosen by the economic operator"), "a date the operator chose is described as theirs")
  ok(ownWithRule.includes("with regard to each category or type of service") && ownWithRule.includes("authorities responsible for checking compliance of services"), "and still carries Article 14(5) in full where it applies")
  const ownNoRule = (buildReviewIcs({ ...reminder, basis: "own", grounds: "alteration", renewalRule: false }) ?? "").replace(/\r\n /g, "").replace(/\\,/g, ",")
  ok(ownNoRule.includes("is addressed to service providers relying on point (b) of Article 14(1), disproportionate burden"), "where Article 14(5) does not apply the reminder says whom it is addressed to")
  ok(!ownNoRule.includes("in any event, at least every five years"), "and does not present its three triggers as binding this assessment")
  same(escapeIcsText("a\\b;c,d\ne"), "a\\\\b\\;c\\,d\\ne", "backslash, semicolon, comma and newline are escaped")
  ok(foldIcsLine("x".repeat(200)).split("\r\n ").every((part, index) => part.length <= (index === 0 ? 75 : 74)), "long lines are folded")
  ok(foldIcsLine("é".repeat(60)).split("\r\n ").every((part) => encoder.encode(part).length <= 75), "folding never splits a character")
  same(reviewIcsFileName("2031-12-28"), "eaa-article-14-assessment-review-2031-12-28.ics", "the file name carries the date")
}

console.log(`EAA Article 14 worksheet: ${checks} checks passed.`)
