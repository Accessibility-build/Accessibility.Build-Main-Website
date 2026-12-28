import {
  ANNEX_IV_2_TECHNICAL_DOCUMENTATION,
  ANNEX_VI_COST_GROUPS,
  ARTICLE_16_1_EXCEPTION,
  ARTICLE_4_5,
  AUTHENTIC_TEXT_NOTE,
  DIRECTIVE,
  REQUIREMENT_GROUPS,
  annexCriterion,
  annexViLines,
  article14,
  article14Lines,
  roleOption,
  type Quotation,
} from "./directive"
import {
  annexRatios,
  completenessCheck,
  dealsWith,
  formatAmount,
  formatDate,
  formatRatio,
  groundsOf,
  isIsoDate,
  isMicroDealingWithProducts,
  isMicroServiceProvider,
  latestRenewalDate,
  parseAmount,
  ratioArithmetic,
  renewalRuleApplies,
  retentionCheck,
  retentionEndDate,
  reviewDate,
  sizeOf,
  sizeSummary,
  type BurdenState,
  type CheckItem,
  type Grounds,
  type NumberKind,
  type Ratio,
} from "./model"

/**
 * Turns the worksheet's answers into the assessment record: one structure that the page renders
 * as HTML and the Excel export writes as sheets, so the two can never say different things.
 *
 * The record reports what the operator entered, the arithmetic of the two ratios Annex VI names,
 * and what the Directive says about keeping the record. It holds no verdict of its own.
 */

export const TOOL_PATH = "/tools/eaa-disproportionate-burden-assessment"
export const TOOL_URL = `https://accessibility.build${TOOL_PATH}`
export const NOT_ENTERED = "Not entered"
const NOT_ADDED_UP = "Not added up: a figure could not be read"

/** Said wherever a ratio is shown. The Directive gives no figure, so the worksheet gives none. */
export const NO_THRESHOLD_NOTE =
  "Directive (EU) 2019/882 sets no figure at which a burden becomes disproportionate. These ratios are inputs to the economic operator's own judgement."

export const NOT_ADVICE_NOTE =
  "This record structures and documents the economic operator's own assessment under Article 14 of Directive (EU) 2019/882. It was prepared by the operator with a worksheet from Accessibility.build. It is not legal advice, and it is not a decision or approval by any authority."

export const NATIONAL_LAW_NOTE =
  "Each Member State applies the Directive through its own national law, which can add procedure and can differ from the Directive in substance. Check the national law of every Member State where the product is placed on the market or the service is provided."

/** Annex VI calls its nine cost items "Elements to use to assess the net costs". It does not call the list closed. */
export const NET_COSTS_NOTE =
  "The net costs figure is the sum of what was entered for the nine elements Annex VI lists. Annex VI calls them elements to use to assess the net costs of compliance and does not say the list is closed, so the method note should say if anything else was counted or left out."

/** Article 14(5), with its "or" and "and" kept as the Directive prints them. */
export const RENEWAL_RULE =
  "Article 14(5): service providers relying on point (b) of Article 14(1), disproportionate burden, renew their assessment, with regard to each category or type of service: (a) when the service offered is altered; or (b) when requested to do so by the authorities responsible for checking compliance of services; and (c) in any event, at least every five years."

/** What the record says in place of a duty for a microenterprise providing services. */
const MICRO_SERVICE_BASIS =
  "On the figures entered, the operator is a microenterprise providing services. Article 4(5) exempts microenterprises providing services from the accessibility requirements for services and from any obligations relating to compliance with those requirements."

export interface RecordRow {
  label: string
  value: string
  ref?: string
}

export interface RecordTable {
  caption: string
  head: string[]
  rows: string[][]
}

export interface RecordSection {
  id: string
  title: string
  ref?: string
  /** Exact text of the provision the section follows. */
  quotes?: Quotation[]
  rows: RecordRow[]
  table?: RecordTable
  note?: string
}

export interface AssessmentRecord {
  title: string
  /** The provisions the record follows, for the line above the title. */
  provisions: string
  operator: string
  subject: string
  /** The assessment date as written out, or "Not entered". */
  assessmentDate: string
  /** The day the record was produced, yyyy-mm-dd. */
  generatedOn: string
  sections: RecordSection[]
  checks: CheckItem[]
  notes: string[]
}

function entered(value: string): string {
  return value.trim() || NOT_ENTERED
}

function enteredDate(value: string): string {
  return isIsoDate(value) ? formatDate(value) : NOT_ENTERED
}

/** A typed figure shown back with its unit, "Not entered", or a note that it could not be read. */
function enteredAmount(raw: string, unit: string, kind: NumberKind = "amount"): string {
  const parsed = parseAmount(raw, kind)
  if (parsed.empty) return NOT_ENTERED
  if (parsed.value === null) return `Could not be read as a number: ${raw.trim()}`
  return unit ? `${formatAmount(parsed.value)} ${unit}` : formatAmount(parsed.value)
}

function ratioText(result: Ratio | null, currency: string, missing: string): string {
  return result ? ratioArithmetic(result, currency) : `Not worked out: ${missing}`
}

const FUNDING_LABEL: Record<BurdenState["funding"], string> = {
  "": NOT_ENTERED,
  no: "No",
  yes: "Yes",
  unsure: "Not sure",
}

export function groundsLabel(state: BurdenState): string {
  if (state.groundAlteration && state.groundBurden) return "Fundamental alteration (Article 14(1)(a)) and disproportionate burden (Article 14(1)(b))"
  if (state.groundAlteration) return "Fundamental alteration (Article 14(1)(a))"
  if (state.groundBurden) return "Disproportionate burden (Article 14(1)(b))"
  return "Not chosen"
}

/** The ground ticked, in the words used for titles and reminders. */
export const GROUNDS_PHRASE: Record<Grounds, string> = {
  alteration: "fundamental alteration",
  burden: "disproportionate burden",
  both: "fundamental alteration and disproportionate burden",
  none: "Article 14",
}

/** The record's title follows the ground ticked, so an assessment of fundamental alteration is not headed "disproportionate burden". */
export function recordTitle(state: BurdenState): string {
  const grounds = groundsOf(state)
  return grounds === "none" ? "Assessment under Article 14" : `Assessment of ${GROUNDS_PHRASE[grounds]}`
}

/** Annex VI belongs to disproportionate burden only (Article 14(2)), so it is named only when that ground is ticked. */
export function recordProvisions(state: BurdenState): string {
  return state.groundBurden ? "Directive (EU) 2019/882, Article 14 and Annex VI" : "Directive (EU) 2019/882, Article 14"
}

/** What Article 14(3) and 14(4) say about documenting, for the operator's role and size. */
export function documentationDuty(state: BurdenState): string {
  const deals = dealsWith(state)
  const micro = sizeOf(state).micro
  const general = "Article 14(3): economic operators document the assessment and provide a copy to the market surveillance authorities, or the authorities responsible for checking compliance of services, when they ask for it."
  const microProducts = "Article 14(4): microenterprises dealing with products are exempted from the requirement to document their assessment. If a market surveillance authority asks, a microenterprise that has chosen to rely on Article 14(1) must provide the facts relevant to the assessment."
  if (isMicroServiceProvider(state)) {
    return `${MICRO_SERVICE_BASIS} Article 14(3) is about the assessment an operator carries out under Article 14(2). The worksheet states no documentation duty here.`
  }
  if (isMicroDealingWithProducts(state)) return microProducts
  if (micro === false) {
    return "Article 14(3): the assessment must be documented, and a copy provided to the market surveillance authorities or the authorities responsible for checking compliance of services when they ask for it."
  }
  // From here the role, the size, or both are not settled, so the record says what depends on them.
  const exemptions = "Article 14(4) exempts microenterprises dealing with products from the requirement to document, and Article 4(5) exempts microenterprises providing services from the service requirements and the obligations relating to them."
  if (micro === true) return `${general} ${exemptions} No role is chosen, so the worksheet cannot say which of these applies.`
  if (deals === "product") return `${general} Article 14(4) exempts microenterprises dealing with products from the requirement to document. Microenterprise status is not settled by the figures entered, so the worksheet cannot say whether that exemption applies.`
  if (deals === "service") return `${general} Article 4(5) exempts microenterprises providing services from the service requirements and the obligations relating to them. Microenterprise status is not settled by the figures entered, so the worksheet cannot say whether that exemption applies.`
  return `${general} ${exemptions} The role and microenterprise status are not settled by what is entered, so the worksheet cannot say which of these applies.`
}

/** What Article 14(3) says about how long to keep the results, with the date where one can be worked out. */
export function retentionText(state: BurdenState): string {
  if (isMicroServiceProvider(state)) {
    return "On the figures entered Article 4(5) applies, as set out under documenting the assessment. The worksheet states no retention period here."
  }
  const end = retentionEndDate(state)
  const check = retentionCheck(state)
  if (isMicroDealingWithProducts(state)) {
    const open = "Article 14(3) says to keep all relevant results for five years, counted from the last making available of the product on the market. Article 14(4) derogates from paragraph 3 for microenterprises dealing with products but names only the requirement to document the assessment, so the text does not settle whether the five-year retention applies to them. Check the national law."
    return end ? `${open} If it applies: last made available on ${formatDate(state.lastSuppliedDate)}, and five years from then ends on ${formatDate(end)}.${check ? ` ${check}` : ""}` : open
  }
  const rule = "Article 14(3): keep all relevant results for five years, counted from the last making available of the product on the market or after the service was last provided."
  if (end) return `${rule} Last made available or provided on ${formatDate(state.lastSuppliedDate)}, so five years from then ends on ${formatDate(end)}.${check ? ` ${check}` : ""}`
  return `${rule} No last date is entered. The five years are counted from the last time the product is made available or the service is provided, so the results are kept for as long as that continues and for five years after it stops.`
}

/** What Article 14(5) says about renewing, for the operator's role, size and ground. */
export function renewalText(state: BurdenState): string {
  if (isMicroServiceProvider(state)) {
    return "On the figures entered Article 4(5) applies, as set out under documenting the assessment. Article 14(5) is addressed to service providers relying on point (b) of Article 14(1). The worksheet works out no renewal date here."
  }
  if (renewalRuleApplies(state)) {
    const latest = latestRenewalDate(state)
    const unsettled =
      sizeOf(state).micro === null
        ? " Microenterprise status is not settled by the figures entered. If the operator is a microenterprise providing services, Article 4(5) applies and this date does not."
        : ""
    return latest
      ? `${RENEWAL_RULE} Five years after the assessment date is ${formatDate(latest)}.${unsettled}`
      : `${RENEWAL_RULE} Enter the assessment date to see the date five years on.${unsettled}`
  }
  if (dealsWith(state) === "product") {
    return "Article 14(5) is addressed to service providers relying on point (b) of Article 14(1), disproportionate burden. Article 14 sets no renewal interval for an assessment that concerns a product."
  }
  if (state.role === "service-provider") {
    return "Article 14(5) is addressed to service providers relying on point (b) of Article 14(1), disproportionate burden. It sets no renewal interval for an assessment of fundamental alteration alone."
  }
  return "Article 14(5) is addressed to service providers relying on point (b) of Article 14(1), disproportionate burden. Choose your role and the ground you are assessing to see whether it applies."
}

/** What Article 14(8) says about informing the authorities, for the operator's size. */
export function informText(state: BurdenState): string {
  const duty = "Article 14(8): an operator that relies on Article 14(1) for a specific product or service sends information to that effect to the relevant market surveillance authorities, or the authorities responsible for checking the compliance of services, of the Member State where the product is placed on the market or the service is provided."
  const micro = sizeOf(state).micro
  if (micro === true) return "Article 14(8), second subparagraph: the duty to send information to the authorities does not apply to microenterprises."
  if (micro === false) return duty
  return `${duty} The second subparagraph says this does not apply to microenterprises. Microenterprise status is not settled by the figures entered.`
}

export function reviewText(state: BurdenState): string {
  const review = reviewDate(state)
  if (!review.date) {
    if (isMicroServiceProvider(state)) return "No review date. On the figures entered Article 4(5) applies, so the worksheet works out no date under Article 14(5)(c), and none was chosen."
    if (renewalRuleApplies(state)) return "Not worked out. Enter the assessment date to see the date five years on."
    return "No review date. Article 14 sets none for this assessment and none was chosen."
  }
  if (review.basis === "own") return `${formatDate(review.date)}, the review date chosen by the operator.${review.note ? ` ${review.note}` : ""}`
  return `${formatDate(review.date)}, five years after the assessment date (Article 14(5)(c)). Points (a) and (b) of Article 14(5) can bring a renewal forward: when the service offered is altered, or when the authorities responsible for checking compliance of services request it.`
}

export function buildRecord(state: BurdenState, todayIso: string): AssessmentRecord {
  const size = sizeOf(state)
  const ratios = annexRatios(state)
  const role = roleOption(state.role)
  const currency = state.currency || "EUR"
  const groups = REQUIREMENT_GROUPS.filter((group) => state.requirementGroups.includes(group.id))
  const notAssessed = state.groundBurden
    ? undefined
    : "Annex VI sets criteria for disproportionate burden. That ground was not chosen in step 2, so nothing entered here is relied on."

  const sections: RecordSection[] = []

  sections.push({
    id: "operator",
    title: "1. The economic operator and what was assessed",
    ref: "Article 3 and Article 14(1)",
    rows: [
      { label: "Economic operator", value: entered(state.operatorName) },
      { label: "Role", value: role ? role.label : "Not chosen", ref: role ? role.definition.ref : "Article 3(21)" },
      { label: "Persons employed", value: enteredAmount(state.persons, "", "count") },
      { label: "Annual turnover", value: enteredAmount(state.turnover, "EUR") },
      { label: "Annual balance sheet total", value: enteredAmount(state.balanceSheet, "EUR") },
      { label: "Size on these figures", value: `${sizeSummary(size)}. ${size.reason}`, ref: "Article 3(23) and Article 3(24)" },
      { label: "Product or service assessed", value: entered(state.subject), ref: "Article 14(8)" },
      {
        label: "Groups of accessibility requirements",
        value: groups.length > 0 ? groups.map((group) => `${group.title} (${group.source})`).join("; ") : "None ticked",
        ref: "Article 4(2) and Article 4(3); Annex I",
      },
      { label: "Accessibility requirements the assessment concerns", value: entered(state.requirements), ref: "Article 14(1)" },
    ],
  })

  const gateRows: RecordRow[] = [{ label: "Ground assessed", value: groundsLabel(state), ref: "Article 14(1)" }]
  const gateQuotes: Quotation[] = []
  gateRows.push({
    label: "Funding from sources other than the operator's own resources, provided for the purpose of improving accessibility",
    value: FUNDING_LABEL[state.funding],
    ref: "Article 14(6)",
  })
  if (state.fundingNote.trim()) gateRows.push({ label: "Note on funding", value: state.fundingNote.trim(), ref: "Article 14(6)" })
  if (state.funding === "yes" || state.funding === "unsure") gateQuotes.push({ ref: article14("6").ref, text: article14("6").text })
  if (isMicroServiceProvider(state)) {
    gateRows.push({ label: "Microenterprise providing services", value: MICRO_SERVICE_BASIS, ref: "Article 4(5)" })
    gateQuotes.push(ARTICLE_4_5)
  }
  sections.push({ id: "gate", title: "2. Before the calculation", ref: "Article 14(1), Article 14(6) and Article 4(5)", quotes: gateQuotes, rows: gateRows })

  const criterion1 = annexCriterion(1)
  const costRows: string[][] = []
  for (const group of ANNEX_VI_COST_GROUPS) {
    for (const element of group.elements) {
      costRows.push([element.point, element.text, enteredAmount(state.costs[element.id], currency)])
    }
    costRows.push([
      group.label,
      `Subtotal of point ${group.label}`,
      ratios.costs.groupUnreadable[group.id] ? NOT_ADDED_UP : `${formatAmount(ratios.costs.groups[group.id])} ${currency}`,
    ])
  }
  const netCosts = ratios.costs.total === null ? (ratios.costs.invalid.length > 0 ? NOT_ADDED_UP : NOT_ENTERED) : `${formatAmount(ratios.costs.total)} ${currency}`
  const overall = ratios.overall.total === null ? (ratios.overall.unreadable ? NOT_ADDED_UP : NOT_ENTERED) : `${formatAmount(ratios.overall.total)} ${currency}`
  const criterion1Missing =
    ratios.costs.invalid.length > 0 || ratios.overall.unreadable
      ? "a figure could not be read as a number."
      : "it needs the net costs of compliance and overall costs above zero."
  sections.push({
    id: "criterion-1",
    title: "3.1 Annex VI, criterion 1",
    ref: criterion1.ref,
    quotes: [{ ref: criterion1.ref, text: criterion1.text }],
    rows: [
      { label: "Currency of the figures", value: currency },
      { label: "Period the figures cover", value: entered(state.period) },
      { label: "Net costs of compliance entered (sum of the figures for the Annex VI elements)", value: netCosts, ref: "Annex VI, criterion 1, points (a) and (b)" },
      { label: "Operating expenditure", value: enteredAmount(state.operatingExpenditure, currency), ref: criterion1.ref },
      { label: "Capital expenditure", value: enteredAmount(state.capitalExpenditure, currency), ref: criterion1.ref },
      { label: "Overall costs (operating plus capital expenditure)", value: overall, ref: criterion1.ref },
      {
        label: "Ratio of net costs of compliance to overall costs",
        value: ratioText(ratios.criterion1, currency, criterion1Missing),
        ref: criterion1.ref,
      },
      { label: "How the net costs were worked out", value: entered(state.costMethod) },
    ],
    table: {
      caption: `Net costs of compliance by the cost elements Annex VI lists, in ${currency}`,
      head: ["Annex VI point", "Cost element, as Annex VI words it", `Net cost (${currency})`],
      rows: costRows,
    },
    note: notAssessed ?? `${NET_COSTS_NOTE} ${NO_THRESHOLD_NOTE}`,
  })

  const criterion2 = annexCriterion(2)
  const criterion2Rows: RecordRow[] = [
    { label: "Estimated costs for the operator, including production processes and investments", value: entered(state.operatorCosts), ref: criterion2.ref },
    { label: "Estimated benefits for the operator", value: entered(state.operatorBenefits), ref: criterion2.ref },
    { label: "Estimated benefit for persons with disabilities", value: entered(state.benefitForPersons), ref: criterion2.ref },
    { label: "Amount of use of the product or service", value: entered(state.amountOfUse), ref: criterion2.ref },
    { label: "Frequency of use of the product or service", value: entered(state.frequencyOfUse), ref: criterion2.ref },
  ]
  if (state.benefitFunctionalLimitations.trim()) {
    criterion2Rows.push({
      label: "Estimated benefit for persons with functional limitations (optional, not an Annex VI criterion)",
      value: state.benefitFunctionalLimitations.trim(),
      ref: "Article 14(7) and Recital 4",
    })
  }
  sections.push({
    id: "criterion-2",
    title: "3.2 Annex VI, criterion 2",
    ref: criterion2.ref,
    quotes: [{ ref: criterion2.ref, text: criterion2.text }],
    rows: criterion2Rows,
    note: notAssessed ?? "Annex VI names no ratio for this criterion, so the worksheet calculates nothing here.",
  })

  const criterion3 = annexCriterion(3)
  const turnoverValue = ratios.netTurnoverUnreadable ? `Could not be read as a number: ${state.netTurnover.trim()}` : enteredAmount(state.netTurnover, currency)
  const criterion3Missing =
    ratios.costs.invalid.length > 0 || ratios.netTurnoverUnreadable
      ? "a figure could not be read as a number."
      : "it needs the net costs of compliance and a net turnover above zero."
  sections.push({
    id: "criterion-3",
    title: "3.3 Annex VI, criterion 3",
    ref: criterion3.ref,
    quotes: [{ ref: criterion3.ref, text: criterion3.text }],
    rows: [
      { label: "Net costs of compliance entered (the same cost elements as criterion 1)", value: netCosts, ref: "Annex VI, criterion 3, points (a) and (b)" },
      { label: "Net turnover of the economic operator", value: turnoverValue, ref: criterion3.ref },
      {
        label: "Ratio of net costs of compliance to net turnover",
        value: ratioText(ratios.criterion3, currency, criterion3Missing),
        ref: criterion3.ref,
      },
    ],
    note: notAssessed ?? NO_THRESHOLD_NOTE,
  })

  if (state.groundAlteration) {
    sections.push({
      id: "alteration",
      title: "4.1 Fundamental alteration",
      ref: "Article 14(1)(a)",
      quotes: [{ ref: "Article 14(1)(a)", text: article14("1").points?.[0].text ?? "" }],
      rows: [{ label: "The operator's reasoning", value: entered(state.alterationReasoning), ref: "Article 14(1)(a)" }],
      note: "The Directive sets criteria in Annex VI for disproportionate burden only. It lists none for fundamental alteration.",
    })
  }

  const conclusionRows: RecordRow[] = []
  if (state.groundBurden) conclusionRows.push({ label: "Reasoning on the Annex VI criteria", value: entered(state.reasoning), ref: "Article 14(2)" })
  conclusionRows.push(
    { label: "Conclusion", value: entered(state.conclusion), ref: "Article 14(2)" },
    // Article 14(1) covers both grounds; Recital 66 speaks of disproportionate burden only.
    { label: "How far the requirements will still be met", value: entered(state.extentStillMet), ref: state.groundBurden ? "Article 14(1) and Recital 66" : "Article 14(1)" },
    { label: "Assessment carried out by", value: entered(state.assessor), ref: "Article 14(2)" },
  )
  sections.push({
    id: "conclusion",
    title: state.groundAlteration ? "4.2 The operator's reasoning and conclusion" : "4. The operator's reasoning and conclusion",
    ref: "Article 14(2)",
    rows: conclusionRows,
    note: "Written by the economic operator in its own words. The worksheet draws no conclusion.",
  })

  const review = reviewDate(state)
  const recordRows: RecordRow[] = [
    { label: "Date of the assessment", value: enteredDate(state.assessmentDate) },
    { label: "Documenting the assessment", value: documentationDuty(state), ref: "Article 14(3), Article 14(4) and Article 4(5)" },
    { label: "How long to keep the results", value: retentionText(state), ref: "Article 14(3) and Article 14(4)" },
    { label: "When to renew the assessment", value: renewalText(state), ref: "Article 14(5)" },
    { label: "Review by", value: reviewText(state), ref: review.basis === "article-14-5-c" ? "Article 14(5)(c)" : undefined },
    { label: "Who must be informed", value: informText(state), ref: "Article 14(8)" },
    { label: "Member States where the product is placed on the market or the service is provided", value: entered(state.memberStates), ref: "Article 14(8)" },
    { label: "Authorities informed, or to be informed", value: entered(state.authorities), ref: "Article 14(8)" },
    { label: "Date the information was sent", value: enteredDate(state.informedDate), ref: "Article 14(8)" },
  ]
  if (dealsWith(state) === "product") {
    recordRows.push(
      { label: "Products: EU declaration of conformity", value: ARTICLE_16_1_EXCEPTION.text, ref: ARTICLE_16_1_EXCEPTION.ref },
      { label: "Products: the manufacturer's technical documentation", value: ANNEX_IV_2_TECHNICAL_DOCUMENTATION.text, ref: ANNEX_IV_2_TECHNICAL_DOCUMENTATION.ref },
    )
  }
  sections.push({ id: "records", title: "5. Record keeping", ref: "Article 14(3), (4), (5) and (8)", rows: recordRows, note: NATIONAL_LAW_NOTE })

  const notes = [NOT_ADVICE_NOTE]
  // The note about ratios belongs only to a record that assesses disproportionate burden.
  if (state.groundBurden) notes.push(NO_THRESHOLD_NOTE)
  notes.push(NATIONAL_LAW_NOTE, AUTHENTIC_TEXT_NOTE)

  return {
    title: recordTitle(state),
    provisions: recordProvisions(state),
    operator: entered(state.operatorName),
    subject: entered(state.subject),
    assessmentDate: enteredDate(state.assessmentDate),
    generatedOn: todayIso,
    sections,
    checks: completenessCheck(state),
    notes,
  }
}

// ---------------------------------------------------------------------------------------------
// Sheets for the Excel export: plain rows, so they can be tested without the xlsx library
// ---------------------------------------------------------------------------------------------

export interface RecordSheet {
  name: string
  rows: (string | number)[][]
  /** Column widths in characters. */
  widths: number[]
}

export function recordSheets(state: BurdenState, todayIso: string): RecordSheet[] {
  const record = buildRecord(state, todayIso)
  const ratios = annexRatios(state)
  const currency = state.currency || "EUR"

  const main: (string | number)[][] = [["Section", "Item", "Entry", "Provision"]]
  for (const section of record.sections) {
    for (const quote of section.quotes ?? []) main.push([section.title, `Text of ${quote.ref}`, quote.text, quote.ref])
    for (const row of section.rows) main.push([section.title, row.label, row.value, row.ref ?? ""])
    for (const row of section.table?.rows ?? []) main.push([section.title, `${row[0]} ${row[1]}`, row[2], "Annex VI"])
    if (section.note) main.push([section.title, "Note", section.note, ""])
  }

  const costs: (string | number)[][] = [["Annex VI point", "Cost element, as Annex VI words it", `Net cost (${currency})`]]
  for (const group of ANNEX_VI_COST_GROUPS) {
    costs.push([group.label, group.text, ""])
    for (const element of group.elements) {
      const parsed = parseAmount(state.costs[element.id])
      costs.push([element.point, element.text, parsed.value ?? (parsed.empty ? "" : "Could not be read")])
    }
    costs.push([group.label, `Subtotal of point ${group.label}`, ratios.costs.groupUnreadable[group.id] ? NOT_ADDED_UP : ratios.costs.groups[group.id]])
  }
  const unreadableOr = (value: number | null, isUnreadable: boolean): string | number => value ?? (isUnreadable ? "Could not be read" : "")
  costs.push(
    ["", "Net costs of compliance entered (sum of the figures for the Annex VI elements)", unreadableOr(ratios.costs.total, ratios.costs.invalid.length > 0)],
    [],
    ["Criterion 1", "Operating expenditure", unreadableOr(ratios.overall.operating, parseAmount(state.operatingExpenditure).error !== null)],
    ["Criterion 1", "Capital expenditure", unreadableOr(ratios.overall.capital, parseAmount(state.capitalExpenditure).error !== null)],
    ["Criterion 1", "Overall costs (operating plus capital expenditure)", unreadableOr(ratios.overall.total, ratios.overall.unreadable)],
    // Ratios are written as text in plain decimals: a number cell would show a small ratio in exponent form.
    ["Criterion 1", "Ratio of net costs of compliance to overall costs", ratios.criterion1 ? formatRatio(ratios.criterion1.value) : ""],
    ["Criterion 1", "The arithmetic", ratios.criterion1 ? ratioArithmetic(ratios.criterion1, currency) : "Not worked out"],
    [],
    ["Criterion 3", "Net turnover of the economic operator", unreadableOr(ratios.netTurnover, ratios.netTurnoverUnreadable)],
    ["Criterion 3", "Ratio of net costs of compliance to net turnover", ratios.criterion3 ? formatRatio(ratios.criterion3.value) : ""],
    ["Criterion 3", "The arithmetic", ratios.criterion3 ? ratioArithmetic(ratios.criterion3, currency) : "Not worked out"],
    [],
    ["", NET_COSTS_NOTE, ""],
    ["", NO_THRESHOLD_NOTE, ""],
  )

  const checks: (string | number)[][] = [["Step", "What the record still lacks", "Provision"]]
  if (record.checks.length === 0) checks.push(["", "Nothing is flagged. This check looks at whether each part was filled in, not at what was written.", ""])
  for (const item of record.checks) checks.push([item.step, item.message, item.ref])

  const text: (string | number)[][] = [[`${DIRECTIVE.name} (${DIRECTIVE.officialJournal})`], [DIRECTIVE.url], []]
  for (const line of article14Lines()) text.push([line])
  text.push([])
  for (const line of annexViLines()) text.push([line])

  const about: (string | number)[][] = [
    [record.title],
    [record.provisions],
    [],
    ["Economic operator", record.operator],
    ["Product or service", record.subject],
    ["Date of the assessment", record.assessmentDate],
    ["Record produced on", formatDate(record.generatedOn)],
    [],
    ...record.notes.map((note) => [note]),
    [],
    ["Directive", DIRECTIVE.name],
    ["Official Journal", DIRECTIVE.officialJournal],
    ["EUR-Lex", DIRECTIVE.url],
    ["Text checked on", DIRECTIVE.textCheckedLabel],
    ["Worksheet", TOOL_URL],
  ]

  return [
    { name: "Record", rows: main, widths: [40, 56, 90, 30] },
    { name: "Annex VI costs", rows: costs, widths: [16, 90, 22] },
    { name: "Completeness check", rows: checks, widths: [8, 110, 28] },
    { name: "Directive text", rows: text, widths: [140] },
    { name: "About", rows: about, widths: [28, 110] },
  ]
}

/** A file name stem built from the assessment date, or the day of export when there is none. Neutral as to the ground assessed. */
export function recordFileStem(state: BurdenState, todayIso: string): string {
  return `eaa-article-14-assessment-${isIsoDate(state.assessmentDate) ? state.assessmentDate : todayIso}`
}
