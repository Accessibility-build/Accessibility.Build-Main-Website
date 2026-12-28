import {
  ANNEX_VI_COST_GROUPS,
  COST_ELEMENTS,
  COST_ELEMENT_IDS,
  REQUIREMENT_GROUP_IDS,
  ROLES,
  SIZE_LIMITS,
  roleOption,
  type CostElementId,
  type CostGroupId,
  type Role,
} from "./directive"

/**
 * The worksheet's state and every calculation it does. Pure functions only: no browser, no
 * storage, no dates read from the clock.
 *
 * What the worksheet computes is deliberately narrow. Annex VI of Directive (EU) 2019/882 names
 * two ratios (criterion 1 and criterion 3) and no figure at which a burden becomes
 * disproportionate, so this file adds up the cost elements, divides, and stops. It never turns a
 * ratio into a verdict. The size test follows Article 3(23) and 3(24) word for word, and the
 * dates follow Article 14(3) and 14(5).
 */

export const STATE_VERSION = 1
export const LONG_TEXT_MAX = 4000
export const SHORT_TEXT_MAX = 300
export const AMOUNT_TEXT_MAX = 40

export type Funding = "" | "no" | "yes" | "unsure"

export interface BurdenState {
  version: typeof STATE_VERSION
  // Step 1: who you are and what the assessment covers
  operatorName: string
  role: Role | ""
  persons: string
  turnover: string
  balanceSheet: string
  subject: string
  requirementGroups: string[]
  requirements: string
  // Step 2: before any calculation
  groundAlteration: boolean
  groundBurden: boolean
  funding: Funding
  fundingNote: string
  // Step 3: the Annex VI criteria
  currency: string
  period: string
  costs: Record<CostElementId, string>
  costMethod: string
  operatingExpenditure: string
  capitalExpenditure: string
  netTurnover: string
  operatorCosts: string
  operatorBenefits: string
  benefitForPersons: string
  amountOfUse: string
  frequencyOfUse: string
  benefitFunctionalLimitations: string
  // Step 4: the operator's own reasoning and conclusion
  alterationReasoning: string
  reasoning: string
  conclusion: string
  extentStillMet: string
  assessor: string
  // Step 5: record keeping
  assessmentDate: string
  lastSuppliedDate: string
  ownReviewDate: string
  memberStates: string
  authorities: string
  informedDate: string
  /** ISO time of the last change. */
  updatedAt: string | null
}

function emptyCosts(): Record<CostElementId, string> {
  return Object.fromEntries(COST_ELEMENT_IDS.map((id) => [id, ""])) as Record<CostElementId, string>
}

export const EMPTY_STATE: BurdenState = {
  version: STATE_VERSION,
  operatorName: "",
  role: "",
  persons: "",
  turnover: "",
  balanceSheet: "",
  subject: "",
  requirementGroups: [],
  requirements: "",
  groundAlteration: false,
  groundBurden: false,
  funding: "",
  fundingNote: "",
  currency: "EUR",
  period: "",
  costs: emptyCosts(),
  costMethod: "",
  operatingExpenditure: "",
  capitalExpenditure: "",
  netTurnover: "",
  operatorCosts: "",
  operatorBenefits: "",
  benefitForPersons: "",
  amountOfUse: "",
  frequencyOfUse: "",
  benefitFunctionalLimitations: "",
  alterationReasoning: "",
  reasoning: "",
  conclusion: "",
  extentStillMet: "",
  assessor: "",
  assessmentDate: "",
  lastSuppliedDate: "",
  ownReviewDate: "",
  memberStates: "",
  authorities: "",
  informedDate: "",
  updatedAt: null,
}

const ROLE_IDS = new Set<string>(ROLES.map((role) => role.id))
const FUNDING_VALUES = new Set<string>(["", "no", "yes", "unsure"])

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.slice(0, max) : ""
}

/** A currency code as the visitor may type it: letters only, upper case, at most four. */
export function cleanCurrency(value: string): string {
  return value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 4)
}

/** Keeps only known fields with the right types, so a stale or edited store cannot break the page. */
export function sanitiseState(value: unknown): BurdenState {
  if (!value || typeof value !== "object") return EMPTY_STATE
  const raw = value as Record<string, unknown>
  if (raw.version !== STATE_VERSION) return EMPTY_STATE
  const costs = emptyCosts()
  if (raw.costs && typeof raw.costs === "object") {
    for (const id of COST_ELEMENT_IDS) costs[id] = text((raw.costs as Record<string, unknown>)[id], AMOUNT_TEXT_MAX)
  }
  const groups = Array.isArray(raw.requirementGroups)
    ? [...new Set(raw.requirementGroups.filter((id): id is string => typeof id === "string" && REQUIREMENT_GROUP_IDS.has(id)))]
    : []
  const date = (input: unknown) => (typeof input === "string" && isIsoDate(input) ? input : "")
  const long = (input: unknown) => text(input, LONG_TEXT_MAX)
  const short = (input: unknown) => text(input, SHORT_TEXT_MAX)
  const amount = (input: unknown) => text(input, AMOUNT_TEXT_MAX)
  const currency = cleanCurrency(text(raw.currency, 8))
  return {
    version: STATE_VERSION,
    operatorName: short(raw.operatorName),
    role: typeof raw.role === "string" && ROLE_IDS.has(raw.role) ? (raw.role as Role) : "",
    persons: amount(raw.persons),
    turnover: amount(raw.turnover),
    balanceSheet: amount(raw.balanceSheet),
    subject: short(raw.subject),
    requirementGroups: groups,
    requirements: long(raw.requirements),
    groundAlteration: raw.groundAlteration === true,
    groundBurden: raw.groundBurden === true,
    funding: typeof raw.funding === "string" && FUNDING_VALUES.has(raw.funding) ? (raw.funding as Funding) : "",
    fundingNote: long(raw.fundingNote),
    currency: currency || "EUR",
    period: short(raw.period),
    costs,
    costMethod: long(raw.costMethod),
    operatingExpenditure: amount(raw.operatingExpenditure),
    capitalExpenditure: amount(raw.capitalExpenditure),
    netTurnover: amount(raw.netTurnover),
    operatorCosts: long(raw.operatorCosts),
    operatorBenefits: long(raw.operatorBenefits),
    benefitForPersons: long(raw.benefitForPersons),
    amountOfUse: long(raw.amountOfUse),
    frequencyOfUse: long(raw.frequencyOfUse),
    benefitFunctionalLimitations: long(raw.benefitFunctionalLimitations),
    alterationReasoning: long(raw.alterationReasoning),
    reasoning: long(raw.reasoning),
    conclusion: long(raw.conclusion),
    extentStillMet: long(raw.extentStillMet),
    assessor: short(raw.assessor),
    assessmentDate: date(raw.assessmentDate),
    lastSuppliedDate: date(raw.lastSuppliedDate),
    ownReviewDate: date(raw.ownReviewDate),
    memberStates: long(raw.memberStates),
    authorities: long(raw.authorities),
    informedDate: date(raw.informedDate),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : null,
  }
}

/** True while nothing has been entered, so the page can hide "clear my answers". */
export function isEmptyState(state: BurdenState): boolean {
  return JSON.stringify({ ...state, updatedAt: null }) === JSON.stringify({ ...EMPTY_STATE, updatedAt: null })
}

// ---------------------------------------------------------------------------------------------
// Reading numbers as people type them
// ---------------------------------------------------------------------------------------------

export interface ParsedAmount {
  /** The number, or null when the field is empty or cannot be read. */
  value: number | null
  empty: boolean
  /** A sentence for the visitor when the entry cannot be read, otherwise null. */
  error: string | null
  /** True when the entry had a separator, so the page shows how it was read. */
  hadSeparator: boolean
}

/**
 * "amount" is money. "count" is the number of persons employed, which can be a fraction (9.125
 * annual work units), so there a single separator is always the decimal mark.
 */
export type NumberKind = "amount" | "count"

const EMPTY_AMOUNT: ParsedAmount = { value: null, empty: true, error: null, hadSeparator: false }
const CURRENCY_MARKS = /[€$£]|\b(?:EUR|USD|GBP|CHF|SEK|DKK|NOK|PLN|CZK|HUF|RON|BGN|ISK)\b/gi

function unreadable(error: string): ParsedAmount {
  return { value: null, empty: false, error, hadSeparator: false }
}

/**
 * Reads a number typed with a decimal point or a decimal comma, with or without thousands
 * separators: "12500", "12,500.50", "12.500,50", "12 500,50" and "12'500.50" all work.
 *
 * With both a comma and a point, the one written last is the decimal mark. With one kind only, a
 * separator that appears more than once groups thousands. A separator that appears once is the
 * decimal mark ("9,5" is nine and a half, "0.125" is an eighth), except in an amount of money
 * where exactly three digits follow it: there it groups thousands ("2.000" is two thousand). A
 * count never makes that exception, so "9.125" persons is nine and an eighth. The page shows how
 * an entry with a separator was read, so a misreading is visible.
 */
export function parseAmount(raw: string, kind: NumberKind = "amount"): ParsedAmount {
  const trimmed = raw.trim()
  if (!trimmed) return EMPTY_AMOUNT
  // A leading hyphen or minus sign of any kind.
  if (/^[-\u2212\u2013\u2014]/.test(trimmed)) return unreadable("Enter zero or a positive number.")
  // Currency signs and a few currency codes, spaces of every kind and apostrophes used to group
  // thousands. Any other letters make the entry unreadable, so "2 mio" is never read as 2.
  const compact = trimmed.replace(CURRENCY_MARKS, "").replace(/[\s\u00a0\u2009\u202f'’]/g, "")
  if (!/^[\d.,]+$/.test(compact) || !/\d/.test(compact)) {
    return unreadable("Enter a number using digits, for example 12500 or 12500.50.")
  }
  const points = (compact.match(/\./g) ?? []).length
  const commas = (compact.match(/,/g) ?? []).length
  const hadSeparator = points + commas > 0
  let normalised = compact

  if (points > 0 && commas > 0) {
    const decimal = compact.lastIndexOf(".") > compact.lastIndexOf(",") ? "." : ","
    const grouping = decimal === "." ? "," : "."
    if ((decimal === "." ? points : commas) > 1) return unreadable("This has more than one decimal mark. Check the number.")
    const [whole, fraction] = compact.split(decimal)
    if (!validGrouping(whole, grouping)) return unreadable("Check the thousands separators in this number.")
    normalised = `${whole.split(grouping).join("")}.${fraction}`
  } else if (hadSeparator) {
    const separator = points > 0 ? "." : ","
    const count = points + commas
    const parts = compact.split(separator)
    const last = parts[parts.length - 1]
    if (count > 1) {
      if (!validGrouping(compact, separator)) return unreadable("Check the thousands separators in this number.")
      normalised = parts.join("")
    } else if (kind === "amount" && last.length === 3 && parts[0] !== "0" && validGrouping(compact, separator)) {
      normalised = parts.join("")
    } else {
      normalised = `${parts[0] || "0"}.${last}`
    }
  }

  const value = Number(normalised)
  if (!Number.isFinite(value)) return unreadable("Enter a number using digits, for example 12500 or 12500.50.")
  return { value, empty: false, error: null, hadSeparator }
}

/** "1.234.567" is valid grouping, "12.34.5" is not. */
function validGrouping(whole: string, separator: string): boolean {
  const groups = whole.split(separator)
  if (groups[0].length < 1 || groups[0].length > 3) return false
  return groups.slice(1).every((group) => group.length === 3)
}

/** Rounds half away from zero at the given number of decimal places, without binary drift. */
export function roundTo(value: number, digits: number): number {
  if (!Number.isFinite(value)) return value
  const magnitude = Math.abs(value)
  const written = String(magnitude)
  // Very small and very large numbers print in exponent form, where the shift below cannot be used.
  const rounded = written.includes("e")
    ? Number(magnitude.toFixed(Math.min(100, Math.max(0, digits))))
    : Number(`${Math.round(Number(`${written}e${digits}`))}e-${digits}`)
  return value < 0 ? -rounded : rounded
}

const NUMBER_FORMAT = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 6 })

/** A figure the visitor typed, shown back as it was read: 12500.5 becomes "12,500.5". Up to six decimal places. */
export function formatAmount(value: number): string {
  return NUMBER_FORMAT.format(roundTo(value, 6))
}

/**
 * A number written out in full, never in exponent form, with at least `decimals` decimal places
 * and as many more as it takes to show three significant figures. Trailing zeros are dropped.
 * 0.03325 with four decimals is "0.0333"; 0.0000076923 is "0.00000769".
 */
export function plainDecimal(value: number, decimals: number, significant = 3): string {
  if (!Number.isFinite(value)) return ""
  if (value === 0) return "0"
  const magnitude = Math.abs(value)
  const needed = magnitude >= 1 ? 0 : Math.ceil(-Math.log10(magnitude)) - 1 + significant
  const places = Math.min(100, Math.max(decimals, needed))
  let written = magnitude.toFixed(places)
  if (written.includes(".")) written = written.replace(/0+$/, "").replace(/\.$/, "")
  return value < 0 ? `-${written}` : written
}

/** A ratio as a decimal: 0.03325 becomes "0.0333". A very small ratio keeps three significant figures. */
export function formatRatio(ratioValue: number): string {
  return plainDecimal(ratioValue, 4)
}

/**
 * A ratio as a percentage with two decimal places: 0.03125 becomes "3.13%". A ratio too small to
 * show in two decimal places keeps three significant figures, so it never reads as zero.
 */
export function formatPercent(ratioValue: number): string {
  const percent = ratioValue * 100
  if (percent === 0) return "0.00%"
  if (Math.abs(percent) >= 0.01) return `${roundTo(percent, 2).toFixed(2)}%`
  return `${plainDecimal(percent, 2)}%`
}

// ---------------------------------------------------------------------------------------------
// Size: Article 3(23) and Article 3(24)
// ---------------------------------------------------------------------------------------------

export type SizeCategory = "microenterprise" | "sme" | "larger" | "undetermined"

export interface SizeResult {
  category: SizeCategory
  /** True, false, or null when the figures entered do not settle it. */
  micro: boolean | null
  sme: boolean | null
  /** Why, in terms of the definitions. */
  reason: string
}

/**
 * Applies the two definitions to the figures given. Amounts are in euro.
 *
 * Article 3(23): fewer than 10 persons, and an annual turnover not exceeding EUR 2 million or an
 * annual balance sheet total not exceeding EUR 2 million. So the headcount test must be met, and
 * one of the two financial tests is enough. Article 3(24) has the same shape with 250 persons,
 * EUR 50 million and EUR 43 million, and leaves microenterprises out.
 */
export function classifySize(persons: number | null, turnover: number | null, balanceSheet: number | null): SizeResult {
  const { micro: microLimit, sme: smeLimit } = SIZE_LIMITS
  if (persons === null) {
    return { category: "undetermined", micro: null, sme: null, reason: "Enter the number of persons employed." }
  }

  const financial = (limitTurnover: number, limitBalance: number): boolean | null => {
    if (turnover !== null && turnover <= limitTurnover) return true
    if (balanceSheet !== null && balanceSheet <= limitBalance) return true
    if (turnover !== null && balanceSheet !== null) return false
    return null
  }

  let micro: boolean | null
  if (persons >= microLimit.persons) micro = false
  else micro = financial(microLimit.turnover, microLimit.balanceSheet)

  if (micro === true) {
    const which = turnover !== null && turnover <= microLimit.turnover ? "an annual turnover" : "an annual balance sheet total"
    return {
      category: "microenterprise",
      micro: true,
      sme: false,
      reason: `Fewer than 10 persons and ${which} not exceeding EUR 2 million.`,
    }
  }

  if (micro === null) {
    const missing = turnover === null && balanceSheet === null ? "the annual turnover or the annual balance sheet total" : turnover === null ? "the annual turnover" : "the annual balance sheet total"
    return {
      category: "undetermined",
      micro: null,
      sme: null,
      reason: `Fewer than 10 persons. Enter ${missing} to see whether the financial part of the definition is met.`,
    }
  }

  // Not a microenterprise from here on.
  const notMicroBecause =
    persons >= microLimit.persons
      ? "10 or more persons, so not a microenterprise."
      : "Annual turnover and annual balance sheet total both exceed EUR 2 million, so not a microenterprise."

  if (persons >= smeLimit.persons) {
    return { category: "larger", micro: false, sme: false, reason: `${notMicroBecause} 250 or more persons, so not an SME as Article 3(24) defines it.` }
  }
  const smeFinancial = financial(smeLimit.turnover, smeLimit.balanceSheet)
  if (smeFinancial === true) {
    const which = turnover !== null && turnover <= smeLimit.turnover ? "an annual turnover not exceeding EUR 50 million" : "an annual balance sheet total not exceeding EUR 43 million"
    return { category: "sme", micro: false, sme: true, reason: `${notMicroBecause} Fewer than 250 persons and ${which}.` }
  }
  if (smeFinancial === false) {
    return {
      category: "larger",
      micro: false,
      sme: false,
      reason: `${notMicroBecause} Annual turnover exceeds EUR 50 million and annual balance sheet total exceeds EUR 43 million, so not an SME as Article 3(24) defines it.`,
    }
  }
  const missing = turnover === null && balanceSheet === null ? "the annual turnover or the annual balance sheet total" : turnover === null ? "the annual turnover" : "the annual balance sheet total"
  return {
    category: "undetermined",
    micro: false,
    sme: null,
    reason: `${notMicroBecause} Fewer than 250 persons. Enter ${missing} to see whether the SME definition is met.`,
  }
}

/**
 * The size test on what the visitor typed. A figure that cannot be read counts as missing, and
 * the reason says which one it was, so "abc" is never reported as a figure that was not entered.
 */
export function sizeOf(state: BurdenState): SizeResult {
  const persons = parseAmount(state.persons, "count")
  const turnover = parseAmount(state.turnover)
  const balanceSheet = parseAmount(state.balanceSheet)
  const result = classifySize(persons.value, turnover.value, balanceSheet.value)
  const unread = [
    persons.error ? "the number of persons" : null,
    turnover.error ? "the annual turnover" : null,
    balanceSheet.error ? "the annual balance sheet total" : null,
  ].filter((name): name is string => name !== null)
  if (unread.length === 0) return result
  const list = unread.length === 1 ? unread[0] : `${unread.slice(0, -1).join(", ")} and ${unread[unread.length - 1]}`
  const cannot = `${list.charAt(0).toUpperCase()}${list.slice(1)} cannot be read as a number`
  if (persons.error) return { ...result, reason: `${cannot}. Correct it to work out the size.` }
  if (result.micro === null || result.sme === null) return { ...result, reason: `${cannot}. Correct it to settle the size.` }
  return { ...result, reason: `${result.reason} ${cannot} and was left out.` }
}

/** One line saying where the figures entered put the enterprise. Always "on the figures entered", never a ruling. */
export function sizeSummary(size: SizeResult): string {
  if (size.micro === true) return "A microenterprise as Article 3(23) defines it, on the figures entered"
  if (size.micro === null) return "Microenterprise status is not settled by the figures entered"
  if (size.sme === true) return "Not a microenterprise. An SME as Article 3(24) defines it, on the figures entered"
  if (size.sme === false) return "Neither a microenterprise nor an SME, on the figures entered"
  return "Not a microenterprise, on the figures entered. SME status is not settled"
}

/** "product", "service", or null until a role is chosen. */
export function dealsWith(state: BurdenState): "product" | "service" | null {
  return roleOption(state.role)?.dealsWith ?? null
}

/** Article 4(5): a microenterprise providing services. */
export function isMicroServiceProvider(state: BurdenState): boolean {
  return dealsWith(state) === "service" && sizeOf(state).micro === true
}

/** Article 14(4): a microenterprise dealing with products is exempted from documenting its assessment. */
export function isMicroDealingWithProducts(state: BurdenState): boolean {
  return dealsWith(state) === "product" && sizeOf(state).micro === true
}

export type Grounds = "alteration" | "burden" | "both" | "none"

/** Which ground of Article 14(1) is ticked, so every title and reminder can name it. */
export function groundsOf(state: BurdenState): Grounds {
  if (state.groundAlteration && state.groundBurden) return "both"
  if (state.groundAlteration) return "alteration"
  if (state.groundBurden) return "burden"
  return "none"
}

/**
 * Article 14(5) is addressed to service providers relying on point (b) of paragraph 1. It is not
 * applied to a microenterprise providing services: on the figures entered Article 4(5) exempts
 * that operator from the service requirements and the obligations relating to them, so the
 * worksheet states no renewal duty and works out no date for it.
 */
export function renewalRuleApplies(state: BurdenState): boolean {
  return state.role === "service-provider" && state.groundBurden && !isMicroServiceProvider(state)
}

// ---------------------------------------------------------------------------------------------
// The two ratios Annex VI names
// ---------------------------------------------------------------------------------------------

export interface CostTotals {
  /** Sum of the elements in each group. Blank elements count as zero. */
  groups: Record<CostGroupId, number>
  /** True for a group that holds a figure which cannot be read, so its sum is not shown. */
  groupUnreadable: Record<CostGroupId, boolean>
  /** Sum of all nine elements, or null when none is entered or one cannot be read. */
  total: number | null
  entered: CostElementId[]
  blank: CostElementId[]
  invalid: CostElementId[]
}

/** Adds up the figures entered for the Annex VI cost elements. Six decimal places are kept so 0.1 + 0.2 is 0.3. */
export function costTotals(costs: Record<CostElementId, string>): CostTotals {
  const groups: Record<CostGroupId, number> = { a: 0, b: 0 }
  const groupUnreadable: Record<CostGroupId, boolean> = { a: false, b: false }
  const entered: CostElementId[] = []
  const blank: CostElementId[] = []
  const invalid: CostElementId[] = []
  for (const group of ANNEX_VI_COST_GROUPS) {
    for (const element of group.elements) {
      const parsed = parseAmount(costs[element.id] ?? "")
      if (parsed.error) {
        invalid.push(element.id)
        groupUnreadable[group.id] = true
      } else if (parsed.empty || parsed.value === null) blank.push(element.id)
      else {
        entered.push(element.id)
        groups[group.id] = roundTo(groups[group.id] + parsed.value, 6)
      }
    }
  }
  const total = invalid.length > 0 || entered.length === 0 ? null : roundTo(groups.a + groups.b, 6)
  return { groups, groupUnreadable, total, entered, blank, invalid }
}

export interface OverallCosts {
  operating: number | null
  capital: number | null
  /** Operating plus capital expenditure, or null when neither is entered or one cannot be read. */
  total: number | null
  /** True when operating or capital expenditure was typed but cannot be read as a number. */
  unreadable: boolean
}

/** Criterion 1's denominator: "overall costs (operating and capital expenditures)". A blank part counts as zero. */
export function overallCosts(operatingRaw: string, capitalRaw: string): OverallCosts {
  const operating = parseAmount(operatingRaw)
  const capital = parseAmount(capitalRaw)
  if (operating.error || capital.error) return { operating: operating.value, capital: capital.value, total: null, unreadable: true }
  if (operating.value === null && capital.value === null) return { operating: null, capital: null, total: null, unreadable: false }
  return {
    operating: operating.value,
    capital: capital.value,
    total: roundTo((operating.value ?? 0) + (capital.value ?? 0), 6),
    unreadable: false,
  }
}

export interface Ratio {
  numerator: number
  denominator: number
  /** numerator divided by denominator. */
  value: number
}

/** A ratio, or null when a figure is missing or the denominator is zero. */
export function ratio(numerator: number | null, denominator: number | null): Ratio | null {
  if (numerator === null || denominator === null) return null
  if (!(denominator > 0) || numerator < 0) return null
  return { numerator, denominator, value: numerator / denominator }
}

export interface AnnexRatios {
  costs: CostTotals
  overall: OverallCosts
  netTurnover: number | null
  /** True when a net turnover was typed but cannot be read as a number. */
  netTurnoverUnreadable: boolean
  /** Annex VI, criterion 1: net costs of compliance to overall costs. */
  criterion1: Ratio | null
  /** Annex VI, criterion 3: net costs of compliance to net turnover. */
  criterion3: Ratio | null
}

export function annexRatios(state: BurdenState): AnnexRatios {
  const costs = costTotals(state.costs)
  const overall = overallCosts(state.operatingExpenditure, state.capitalExpenditure)
  const turnover = parseAmount(state.netTurnover)
  return {
    costs,
    overall,
    netTurnover: turnover.value,
    netTurnoverUnreadable: turnover.error !== null,
    criterion1: ratio(costs.total, overall.total),
    criterion3: ratio(costs.total, turnover.value),
  }
}

/** The division written out, for example "12,500 EUR ÷ 400,000 EUR = 0.0313 (3.13%)". */
export function ratioArithmetic(result: Ratio, currency: string): string {
  return `${formatAmount(result.numerator)} ${currency} ÷ ${formatAmount(result.denominator)} ${currency} = ${formatRatio(result.value)} (${formatPercent(result.value)})`
}

// ---------------------------------------------------------------------------------------------
// Dates: Article 14(3) and Article 14(5)
// ---------------------------------------------------------------------------------------------

/** A real calendar date written yyyy-mm-dd. */
export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const year = Number(value.slice(0, 4))
  const month = Number(value.slice(5, 7))
  const day = Number(value.slice(8, 10))
  if (year < 1900 || year > 2200) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/**
 * The same calendar date a number of years later. 29 February maps to 28 February when the
 * target year is not a leap year, the earlier of the two possible days.
 */
export function addYears(iso: string, years: number): string | null {
  if (!isIsoDate(iso)) return null
  const year = Number(iso.slice(0, 4)) + years
  const month = Number(iso.slice(5, 7))
  let day = Number(iso.slice(8, 10))
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  if (month === 2 && day === 29 && !leap) day = 28
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
}

export const RETENTION_YEARS = 5
export const RENEWAL_YEARS = 5

/**
 * Article 14(5)(c): "in any event, at least every five years". Five years after the assessment
 * date, for a service provider relying on disproportionate burden. Null in every other case:
 * Article 14(5) is addressed to service providers relying on point (b) only, and no date is
 * worked out for a microenterprise providing services (see renewalRuleApplies).
 */
export function latestRenewalDate(state: BurdenState): string | null {
  if (!renewalRuleApplies(state)) return null
  return addYears(state.assessmentDate, RENEWAL_YEARS)
}

/**
 * Article 14(3): keep all relevant results for five years "to be calculated from the last making
 * available of a product on the market or after a service was last provided". Null until that
 * last date is known, because the period has not started while the product or service is supplied.
 */
export function retentionEndDate(state: BurdenState): string | null {
  return addYears(state.lastSuppliedDate, RETENTION_YEARS)
}

/**
 * A sentence for the visitor when the last date of supply is before the assessment date, which
 * usually means one of the two dates was mistyped. Null when the dates are in order or missing.
 */
export function retentionCheck(state: BurdenState): string | null {
  const end = retentionEndDate(state)
  if (!end || !isIsoDate(state.assessmentDate)) return null
  if (state.lastSuppliedDate >= state.assessmentDate) return null
  if (end < state.assessmentDate) {
    return `This date is before the assessment date (${formatDate(state.assessmentDate)}), and five years from it ended on ${formatDate(end)}, before the assessment was made. Check both dates.`
  }
  return `This date is before the assessment date (${formatDate(state.assessmentDate)}). Check both dates.`
}

export interface ReviewDate {
  /** The date to put in the calendar, or null when there is none. */
  date: string | null
  basis: "article-14-5-c" | "own" | null
  /** A sentence for the visitor when the date they chose cannot be used. */
  error: string | null
  /** A sentence for the visitor when the date they chose is used but could not be checked. */
  note: string | null
}

/**
 * The "review by" date. The visitor's own date is used when it is valid and no later than the
 * Article 14(5)(c) date; otherwise the Article 14(5)(c) date, where one applies. When the rule
 * applies but there is no assessment date yet, the visitor's date is used with a note that the
 * five-year limit could not be checked.
 */
export function reviewDate(state: BurdenState): ReviewDate {
  const statutory = latestRenewalDate(state)
  const own = isIsoDate(state.ownReviewDate) ? state.ownReviewDate : null
  const dated = isIsoDate(state.assessmentDate)
  if (own) {
    if (dated && own <= state.assessmentDate) {
      return { date: statutory, basis: statutory ? "article-14-5-c" : null, error: "Choose a review date after the assessment date.", note: null }
    }
    if (statutory && own > statutory) {
      return {
        date: statutory,
        basis: "article-14-5-c",
        error: `This is later than ${formatDate(statutory)}, five years after the assessment date. Article 14(5)(c) says at least every five years, so the earlier date is used.`,
        note: null,
      }
    }
    const note =
      !dated && renewalRuleApplies(state)
        ? "There is no assessment date yet, so this date has not been checked against the five-year limit in Article 14(5)(c). Enter the assessment date in step 5."
        : null
    return { date: own, basis: "own", error: null, note }
  }
  return { date: statutory, basis: statutory ? "article-14-5-c" : null, error: null, note: null }
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]

/** "2026-12-28" becomes "28 December 2026". An invalid date gives an empty string. */
export function formatDate(iso: string): string {
  if (!isIsoDate(iso)) return ""
  return `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
}

/** The local calendar date as yyyy-mm-dd, for "today" defaults in the browser. */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

// ---------------------------------------------------------------------------------------------
// Completeness check
// ---------------------------------------------------------------------------------------------

export type StepNumber = 1 | 2 | 3 | 4 | 5

export interface CheckItem {
  id: string
  step: StepNumber
  /** What is missing or worth another look, and the provision that asks for it. */
  message: string
  ref: string
}

/**
 * What the record still lacks, measured against what the Directive asks an assessment to cover.
 * It checks that something was entered and can be read. It does not judge what was entered, and
 * it never says whether a burden is or is not disproportionate.
 */
export function completenessCheck(state: BurdenState): CheckItem[] {
  const items: CheckItem[] = []
  const add = (id: string, step: StepNumber, message: string, ref: string) => items.push({ id, step, message, ref })
  const size = sizeOf(state)
  const ratios = annexRatios(state)
  const microService = isMicroServiceProvider(state)

  if (!state.role) add("role", 1, "You have not chosen your role. Article 3(21) lists the five kinds of economic operator.", "Article 3(21)")
  if (size.micro === null) add("size", 1, `Microenterprise status is not settled. ${size.reason} Article 14(4) and Article 14(8) treat microenterprises differently.`, "Article 3(23)")
  if (!state.subject.trim()) add("subject", 1, "You have not named the product or service. Article 14(8) speaks of relying on paragraph 1 for a specific product or service.", "Article 14(8)")
  if (!state.requirements.trim() && state.requirementGroups.length === 0) {
    add("requirements", 1, "You have not said which accessibility requirements the assessment concerns. Article 14(1) limits the requirements only to the extent that compliance would cause a fundamental alteration or a disproportionate burden.", "Article 14(1)")
  }

  if (microService) {
    add("micro-service", 2, "On the figures entered you are a microenterprise providing services. Article 4(5) exempts microenterprises providing services from the service requirements and the obligations relating to them. Check whether you need this assessment.", "Article 4(5)")
  }
  if (!state.groundAlteration && !state.groundBurden) add("grounds", 2, "You have not said which ground you are assessing: fundamental alteration, disproportionate burden, or both.", "Article 14(1)")
  if (state.groundBurden && state.funding === "") add("funding", 2, "You have not answered the question about funding from other sources for the purpose of improving accessibility.", "Article 14(6)")
  if (state.groundBurden && state.funding === "yes") {
    add("funding-yes", 2, "You answered that you receive funding from other sources that is provided for the purpose of improving accessibility. Article 14(6) says operators in that position shall not be entitled to rely on point (b) of paragraph 1, the disproportionate burden ground.", "Article 14(6)")
  }
  if (state.groundBurden && state.funding === "unsure") add("funding-unsure", 2, "You are not sure whether you receive funding provided for the purpose of improving accessibility. Settle this before relying on disproportionate burden.", "Article 14(6)")

  if (state.groundBurden) {
    if (ratios.costs.invalid.length > 0) add("costs-invalid", 3, "One or more cost figures cannot be read as a number, so the net costs of compliance are not added up.", "Annex VI, criterion 1")
    else if (ratios.costs.entered.length === 0) add("costs", 3, "You have not entered any net costs of compliance. Criteria 1 and 3 are both ratios of those costs.", "Annex VI, criteria 1 and 3")
    else if (ratios.costs.blank.length > 0) {
      const points = COST_ELEMENTS.filter((element) => ratios.costs.blank.includes(element.id)).map((element) => element.point)
      add("costs-blank", 3, `Cost elements left blank and counted as zero: ${points.join(", ")}. If an element does not apply, say so in your method note.`, "Annex VI, criterion 1")
    }
    if (ratios.overall.unreadable) add("overall-unreadable", 3, "The operating or the capital expenditure cannot be read as a number, so the overall costs are not added up and the criterion 1 ratio is not worked out.", "Annex VI, criterion 1")
    else if (ratios.overall.total === null) add("overall", 3, "You have not entered the overall costs (operating and capital expenditures), which criterion 1 needs for its ratio.", "Annex VI, criterion 1")
    else if (ratios.overall.total <= 0) add("overall-zero", 3, "Overall costs are zero, so the criterion 1 ratio cannot be worked out.", "Annex VI, criterion 1")
    else if (ratios.overall.operating === null || ratios.overall.capital === null) {
      add("overall-part", 3, `${ratios.overall.operating === null ? "Operating" : "Capital"} expenditure is blank and counted as zero in the overall costs.`, "Annex VI, criterion 1")
    }
    if (!state.operatorCosts.trim()) add("operator-costs", 3, "You have not described the estimated costs for you, including production processes and investments, which criterion 2 names.", "Annex VI, criterion 2")
    if (!state.operatorBenefits.trim()) add("operator-benefits", 3, "You have not described the estimated benefits for you, which criterion 2 names.", "Annex VI, criterion 2")
    if (!state.benefitForPersons.trim()) add("benefit", 3, "You have not filled in the estimated benefit for persons with disabilities, which criterion 2 names.", "Annex VI, criterion 2")
    if (!state.amountOfUse.trim()) add("amount-of-use", 3, "You have not filled in the amount of use of the product or service, which criterion 2 says to take into account.", "Annex VI, criterion 2")
    if (!state.frequencyOfUse.trim()) add("frequency-of-use", 3, "You have not filled in the frequency of use of the product or service, which criterion 2 says to take into account.", "Annex VI, criterion 2")
    if (ratios.netTurnoverUnreadable) add("turnover-unreadable", 3, "The net turnover cannot be read as a number, so the criterion 3 ratio is not worked out.", "Annex VI, criterion 3")
    else if (ratios.netTurnover === null) add("turnover", 3, "You have not entered the net turnover, which criterion 3 needs for its ratio.", "Annex VI, criterion 3")
    else if (ratios.netTurnover <= 0) add("turnover-zero", 3, "Net turnover is zero, so the criterion 3 ratio cannot be worked out.", "Annex VI, criterion 3")
    if (!state.period.trim()) add("period", 3, "You have not said which period the figures cover. Annex VI sets no period, so this is our suggestion and not a requirement: a reader of the record needs it to follow the ratios.", "Annex VI")
  }

  if (state.groundAlteration && !state.alterationReasoning.trim()) {
    add("alteration", 4, "You are assessing fundamental alteration but have not explained how compliance would require a significant change that alters the basic nature of the product or service.", "Article 14(1)(a)")
  }
  if (state.groundBurden && !state.reasoning.trim()) add("reasoning", 4, "You have not written your reasoning on the Annex VI criteria. Article 14(2) says the assessment is based on the relevant criteria set out in Annex VI.", "Article 14(2)")
  if (!state.conclusion.trim()) add("conclusion", 4, "You have not written your conclusion.", "Article 14(2)")
  if (!state.extentStillMet.trim()) {
    // Article 14(1) covers both grounds. Recital 66 is about disproportionate burden only.
    const base = "You have not said how far you will still meet the requirements. Article 14(1) says they apply to the extent that compliance does not cause a fundamental alteration or a disproportionate burden."
    if (state.groundBurden) add("extent", 4, `${base} For disproportionate burden, Recital 66 adds that an exception should not go beyond what is strictly necessary.`, "Article 14(1) and Recital 66")
    else add("extent", 4, base, "Article 14(1)")
  }

  if (!isIsoDate(state.assessmentDate)) {
    if (renewalRuleApplies(state)) {
      add("date", 5, "You have not dated the assessment. A dated record shows when it was carried out, and the date five years on under Article 14(5)(c) cannot be worked out without it.", "Article 14(3) and Article 14(5)")
    } else if (microService || isMicroDealingWithProducts(state)) {
      add("date", 5, "You have not dated the assessment. A date shows when it was carried out.", "Article 14(2)")
    } else {
      add("date", 5, "You have not dated the assessment. A dated record shows when it was carried out.", "Article 14(3)")
    }
  }
  const review = reviewDate(state)
  if (review.note) add("review-unchecked", 5, review.note, "Article 14(5)(c)")
  const retention = retentionCheck(state)
  if (retention) add("retention-dates", 5, `Last date of supply: ${retention.charAt(0).toLowerCase()}${retention.slice(1)}`, "Article 14(3)")
  if (size.micro === false && !state.authorities.trim() && !state.memberStates.trim()) {
    add("authorities", 5, "Article 14(8) requires operators that are not microenterprises to send information to the authorities when they rely on paragraph 1. You have not recorded which authorities, or in which Member States.", "Article 14(8)")
  }
  return items
}
