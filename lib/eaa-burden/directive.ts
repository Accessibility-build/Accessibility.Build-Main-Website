import checklist from "../data/eaa-checklist.json"

/**
 * Directive (EU) 2019/882 (the European Accessibility Act): the provisions the disproportionate
 * burden worksheet follows, as data.
 *
 * Every `text` in this file is the English text published in the Official Journal (OJ L 151,
 * 7.6.2019, p. 70), read on EUR-Lex (CELEX 32019L0882) on 28 December 2026 and compared with the
 * Publications Office Cellar copy of the same document, which was identical. The five corrigenda
 * to the Directive (R(01) to R(05)) concern the German, Estonian, Finnish, French and Croatian
 * versions, so the English text is unchanged since publication.
 *
 * These strings are quotations. Never reword one: change it only by reading the Official Journal
 * text again. Explanations in our own words live in the components, not here.
 */

export const DIRECTIVE = {
  name: checklist.directive,
  shortName: checklist.shortName,
  celex: checklist.celex,
  /** EUR-Lex page for the Directive, the same link the EAA checklist uses. */
  url: checklist.textUrl,
  /** European Legislation Identifier of the Official Journal text. */
  eli: "http://data.europa.eu/eli/dir/2019/882/oj",
  officialJournal: "OJ L 151, 7.6.2019, p. 70",
  textCheckedOn: "2026-12-28",
  textCheckedLabel: "28 December 2026",
} as const

/** What the page may say about reuse and authenticity, from the EUR-Lex legal notice (read 28 December 2026). */
export const AUTHENTIC_TEXT_NOTE =
  "Quotations are from the English text of Directive (EU) 2019/882 as published in the Official Journal of the European Union (OJ L 151, 7.6.2019, p. 70) and shown on EUR-Lex, © European Union. Only the text published in the Official Journal is authentic. If anything here differs from it, the Official Journal text is the one that counts."

export interface ProvisionPoint {
  label: string
  text: string
}

export interface ProvisionParagraph {
  /** Citation as shown to the visitor, for example "Article 14(3)". */
  ref: string
  /** The paragraph number as printed, for example "3". */
  number: string
  text: string
  points?: ProvisionPoint[]
  /** Further subparagraphs of the same numbered paragraph. */
  subparagraphs?: string[]
}

export const ARTICLE_14_TITLE = "Fundamental alteration and disproportionate burden"

/** Article 14 in full. */
export const ARTICLE_14: ProvisionParagraph[] = [
  {
    ref: "Article 14(1)",
    number: "1",
    text: "The accessibility requirements referred to in Article 4 shall apply only to the extent that compliance:",
    points: [
      {
        label: "(a)",
        text: "does not require a significant change in a product or service that results in the fundamental alteration of its basic nature; and",
      },
      {
        label: "(b)",
        text: "does not result in the imposition of a disproportionate burden on the economic operators concerned.",
      },
    ],
  },
  {
    ref: "Article 14(2)",
    number: "2",
    text: "Economic operators shall carry out an assessment of whether compliance with the accessibility requirements referred to in Article 4 would introduce a fundamental alteration or, based on the relevant criteria set out in Annex VI, impose a disproportionate burden, as provided for in paragraph 1 of this Article.",
  },
  {
    ref: "Article 14(3)",
    number: "3",
    text: "Economic operators shall document the assessment referred to in paragraph 2. Economic operators shall keep all relevant results for a period of five years to be calculated from the last making available of a product on the market or after a service was last provided, as applicable. Upon a request from the market surveillance authorities or from the authorities responsible for checking compliance of services, as applicable, the economic operators shall provide the authorities with a copy of the assessment referred to in paragraph 2.",
  },
  {
    ref: "Article 14(4)",
    number: "4",
    text: "By way of derogation from paragraph 3, microenterprises dealing with products shall be exempted from the requirement to document their assessment. However, if a market surveillance authority so requests, microenterprises dealing with products and which have chosen to rely on paragraph 1 shall provide the authority with the facts relevant to the assessment referred to in paragraph 2.",
  },
  {
    ref: "Article 14(5)",
    number: "5",
    text: "Service providers relying on point (b) of paragraph 1 shall, with regard to each category or type of service, renew their assessment of whether the burden is disproportionate:",
    points: [
      { label: "(a)", text: "when the service offered is altered; or" },
      { label: "(b)", text: "when requested to do so by the authorities responsible for checking compliance of services; and" },
      { label: "(c)", text: "in any event, at least every five years." },
    ],
  },
  {
    ref: "Article 14(6)",
    number: "6",
    text: "Where economic operators receive funding from other sources than the economic operator’s own resources, whether public or private, that is provided for the purpose of improving accessibility, they shall not be entitled to rely on point (b) of paragraph 1.",
  },
  {
    ref: "Article 14(7)",
    number: "7",
    text: "The Commission is empowered to adopt delegated acts in accordance with Article 26 to supplement Annex VI by further specifying the relevant criteria that are to be taken into account by the economic operator for the assessment referred to in paragraph 2 of this Article. When further specifying those criteria, the Commission shall take into account not only the potential benefits for persons with disabilities, but also those for persons with functional limitations.",
    subparagraphs: [
      "When necessary, the Commission shall adopt the first such delegated act by 28 June 2020. Such act shall start to apply, at the earliest, in 28 June 2025.",
    ],
  },
  {
    ref: "Article 14(8)",
    number: "8",
    text: "Where economic operators rely on paragraph 1 for a specific product or service they shall send information to that effect to the relevant market surveillance authorities, or authorities responsible for checking the compliance of services, of the Member State where the specific product is placed on the market or the specific service is provided.",
    subparagraphs: ["The first subparagraph shall not apply to microenterprises."],
  },
]

export function article14(number: "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8"): ProvisionParagraph {
  return ARTICLE_14.find((paragraph) => paragraph.number === number) as ProvisionParagraph
}

// ---------------------------------------------------------------------------------------------
// Annex VI
// ---------------------------------------------------------------------------------------------

export type CostGroupId = "a" | "b"
export type CostElementId = "a-i" | "a-ii" | "a-iii" | "a-iv" | "a-v" | "b-i" | "b-ii" | "b-iii" | "b-iv"

export interface CostElement {
  id: CostElementId
  /** The point as printed, for example "(a)(ii)". */
  point: string
  label: string
  /** Text as printed under criterion 1. */
  text: string
  /** Set only where the wording under criterion 3 differs from criterion 1. */
  textUnderCriterion3?: string
}

export interface CostGroup {
  id: CostGroupId
  label: string
  text: string
  elements: CostElement[]
}

export const ANNEX_VI_NUMBER = "VI"
/** The Annex heading. The Official Journal prints it in capitals. */
export const ANNEX_VI_TITLE = "Criteria for assessment of disproportionate burden"
export const ANNEX_VI_INTRO = "Criteria to carry out and document the assessment:"
export const ANNEX_VI_ELEMENTS_INTRO = "Elements to use to assess the net costs of compliance with accessibility requirements:"

/**
 * The cost elements. Annex VI prints the same list twice, under criterion 1 and under criterion
 * 3. The two lists are word for word the same except point (a)(v), which reads "one-off" under
 * criterion 1 and "one off" under criterion 3.
 */
export const ANNEX_VI_COST_GROUPS: CostGroup[] = [
  {
    id: "a",
    label: "(a)",
    text: "criteria related to one-off organisational costs to take into account in the assessment:",
    elements: [
      { id: "a-i", point: "(a)(i)", label: "(i)", text: "costs related to additional human resources with accessibility expertise;" },
      { id: "a-ii", point: "(a)(ii)", label: "(ii)", text: "costs related to training human resources and acquiring competences on accessibility;" },
      { id: "a-iii", point: "(a)(iii)", label: "(iii)", text: "costs of development of a new process for including accessibility in the product development or service provision;" },
      { id: "a-iv", point: "(a)(iv)", label: "(iv)", text: "costs related to development of guidance material on accessibility;" },
      {
        id: "a-v",
        point: "(a)(v)",
        label: "(v)",
        text: "one-off costs of understanding the legislation on accessibility;",
        textUnderCriterion3: "one off costs of understanding the legislation on accessibility;",
      },
    ],
  },
  {
    id: "b",
    label: "(b)",
    text: "criteria related to on-going production and development costs to take into account in the assessment:",
    elements: [
      { id: "b-i", point: "(b)(i)", label: "(i)", text: "costs related to the design of the accessibility features of the product or service;" },
      { id: "b-ii", point: "(b)(ii)", label: "(ii)", text: "costs incurred in the manufacturing processes;" },
      { id: "b-iii", point: "(b)(iii)", label: "(iii)", text: "costs related to testing the product or service for accessibility;" },
      { id: "b-iv", point: "(b)(iv)", label: "(iv)", text: "costs related to establishing documentation." },
    ],
  },
]

export const COST_ELEMENTS: CostElement[] = ANNEX_VI_COST_GROUPS.flatMap((group) => group.elements)
export const COST_ELEMENT_IDS: CostElementId[] = COST_ELEMENTS.map((element) => element.id)

export interface AnnexCriterion {
  number: 1 | 2 | 3
  ref: string
  text: string
  /** True where Annex VI lists the cost elements under this criterion. */
  listsCostElements: boolean
}

/** The three criteria of Annex VI. */
export const ANNEX_VI_CRITERIA: AnnexCriterion[] = [
  {
    number: 1,
    ref: "Annex VI, criterion 1",
    text: "Ratio of the net costs of compliance with accessibility requirements to the overall costs (operating and capital expenditures) of manufacturing, distributing or importing the product or providing the service for the economic operators.",
    listsCostElements: true,
  },
  {
    number: 2,
    ref: "Annex VI, criterion 2",
    text: "The estimated costs and benefits for the economic operators, including production processes and investments, in relation to the estimated benefit for persons with disabilities, taking into account the amount and frequency of use of the specific product or service.",
    listsCostElements: false,
  },
  {
    number: 3,
    ref: "Annex VI, criterion 3",
    text: "Ratio of the net costs of compliance with accessibility requirements to the net turnover of the economic operator.",
    listsCostElements: true,
  },
]

export function annexCriterion(number: 1 | 2 | 3): AnnexCriterion {
  return ANNEX_VI_CRITERIA.find((criterion) => criterion.number === number) as AnnexCriterion
}

/** Annex VI as printed, one entry per line, for the full-text view and the Excel export. */
export function annexViLines(): string[] {
  const lines: string[] = [`ANNEX ${ANNEX_VI_NUMBER}`, ANNEX_VI_TITLE.toUpperCase(), ANNEX_VI_INTRO]
  for (const criterion of ANNEX_VI_CRITERIA) {
    lines.push(`${criterion.number}. ${criterion.text}`)
    if (!criterion.listsCostElements) continue
    lines.push(ANNEX_VI_ELEMENTS_INTRO)
    for (const group of ANNEX_VI_COST_GROUPS) {
      lines.push(`${group.label} ${group.text}`)
      for (const element of group.elements) {
        const text = criterion.number === 3 && element.textUnderCriterion3 ? element.textUnderCriterion3 : element.text
        lines.push(`${element.label} ${text}`)
      }
    }
  }
  return lines
}

/** Article 14 as printed, one entry per line, for the Excel export. */
export function article14Lines(): string[] {
  const lines: string[] = ["Article 14", ARTICLE_14_TITLE]
  for (const paragraph of ARTICLE_14) {
    lines.push(`${paragraph.number}. ${paragraph.text}`)
    for (const point of paragraph.points ?? []) lines.push(`${point.label} ${point.text}`)
    for (const subparagraph of paragraph.subparagraphs ?? []) lines.push(subparagraph)
  }
  return lines
}

// ---------------------------------------------------------------------------------------------
// Definitions (Article 3) and the microenterprise exemption for services (Article 4(5))
// ---------------------------------------------------------------------------------------------

export interface Quotation {
  ref: string
  text: string
  /** What the quotation leaves out of the printed text, shown beside its reference. */
  omitted?: string
}

export const DEFINITIONS = {
  serviceProvider: {
    ref: "Article 3(4)",
    text: "‘service provider’ means any natural or legal person who provides a service on the Union market or makes offers to provide such a service to consumers in the Union;",
  },
  manufacturer: {
    ref: "Article 3(17)",
    text: "‘manufacturer’ means any natural or legal person who manufactures a product or has a product designed or manufactured, and markets that product under its name or trademark;",
  },
  authorisedRepresentative: {
    ref: "Article 3(18)",
    text: "‘authorised representative’ means any natural or legal person established within the Union who has received a written mandate from a manufacturer to act on its behalf in relation to specified tasks;",
  },
  importer: {
    ref: "Article 3(19)",
    text: "‘importer’ means any natural or legal person established within the Union who places a product from a third country on the Union market;",
  },
  distributor: {
    ref: "Article 3(20)",
    text: "‘distributor’ means any natural or legal person in the supply chain, other than the manufacturer or the importer, who makes a product available on the market;",
  },
  economicOperator: {
    ref: "Article 3(21)",
    text: "‘economic operator’ means the manufacturer, the authorised representative, the importer, the distributor or the service provider;",
  },
  microenterprise: {
    ref: "Article 3(23)",
    text: "‘microenterprise’ means an enterprise which employs fewer than 10 persons and which has an annual turnover not exceeding EUR 2 million or an annual balance sheet total not exceeding EUR 2 million;",
  },
  sme: {
    ref: "Article 3(24)",
    text: "‘small and medium-sized enterprises’ or ‘SMEs’ means enterprises which employ fewer than 250 persons and which have an annual turnover not exceeding EUR 50 million, or an annual balance sheet total not exceeding EUR 43 million, but excludes microenterprises;",
  },
} satisfies Record<string, Quotation>

export const ARTICLE_4_5: Quotation = {
  ref: "Article 4(5)",
  text: "Microenterprises providing services shall be exempt from complying with the accessibility requirements referred to in paragraph 3 of this Article and any obligations relating to the compliance with those requirements.",
}

/** Figures taken from Article 3(23) and Article 3(24). Amounts are in euro. */
export const SIZE_LIMITS = {
  micro: { persons: 10, turnover: 2_000_000, balanceSheet: 2_000_000 },
  sme: { persons: 250, turnover: 50_000_000, balanceSheet: 43_000_000 },
} as const

// ---------------------------------------------------------------------------------------------
// Scope and transition: provisions that come before any Article 14 assessment
// ---------------------------------------------------------------------------------------------

/** Article 2(4): website and mobile application content the Directive does not apply to. */
export const ARTICLE_2_4: { ref: string; text: string; points: ProvisionPoint[] } = {
  ref: "Article 2(4)",
  text: "This Directive does not apply to the following content of websites and mobile applications:",
  points: [
    { label: "(a)", text: "pre-recorded time-based media published before 28 June 2025;" },
    { label: "(b)", text: "office file formats published before 28 June 2025;" },
    { label: "(c)", text: "online maps and mapping services, if essential information is provided in an accessible digital manner for maps intended for navigational use;" },
    { label: "(d)", text: "third-party content that is neither funded, developed by, or under the control of, the economic operator concerned;" },
    { label: "(e)", text: "content of websites and mobile applications qualifying as archives, meaning that they only contain content that is not updated or edited after 28 June 2025." },
  ],
}

/** Article 32: the transitional measures. */
export const ARTICLE_32: { ref: string; text: string; subparagraphs: string[] } = {
  ref: "Article 32",
  text: "1. Without prejudice to paragraph 2 of this Article, Member States shall provide for a transitional period ending on 28 June 2030 during which service providers may continue to provide their services using products which were lawfully used by them to provide similar services before that date.",
  subparagraphs: [
    "Service contracts agreed before 28 June 2025 may continue without alteration until they expire, but no longer than five years from that date.",
    "2. Member States may provide that self-service terminals lawfully used by service providers for the provision of services before 28 June 2025 may continue to be used in the provision of similar services until the end of their economically useful life, but no longer than 20 years after their entry into use.",
  ],
}

/** Article 4(2) and 4(3): which sections of Annex I hold the requirements Article 14 can limit. */
export const ARTICLE_4_2: Quotation[] = [
  { ref: "Article 4(2), first subparagraph", text: "All products shall comply with the accessibility requirements set out in Section I of Annex I." },
  { ref: "Article 4(2), second subparagraph", text: "All products, except for self-service terminals, shall comply with the accessibility requirements set out in Section II of Annex I." },
]

/** The headings of the two Annex I sections on products, as printed. */
export const ANNEX_I_PRODUCT_SECTIONS = {
  sectionI: {
    ref: "Annex I, Section I",
    text: "General accessibility requirements related to all products covered by this directive in accordance with Article 2(1)",
  },
  sectionII: {
    ref: "Annex I, Section II",
    text: "Accessibility requirements related to products in Article 2(1), except for the self-service terminals referred to in Article 2(1)(b)",
  },
} satisfies Record<string, Quotation>

// ---------------------------------------------------------------------------------------------
// Roles: the five kinds of economic operator in Article 3(21)
// ---------------------------------------------------------------------------------------------

export type Role = "manufacturer" | "authorised-representative" | "importer" | "distributor" | "service-provider"

export interface RoleOption {
  id: Role
  label: string
  /** "product" for the four roles that deal with products, "service" for service providers. */
  dealsWith: "product" | "service"
  definition: Quotation
}

export const ROLES: RoleOption[] = [
  { id: "service-provider", label: "Service provider", dealsWith: "service", definition: DEFINITIONS.serviceProvider },
  { id: "manufacturer", label: "Manufacturer", dealsWith: "product", definition: DEFINITIONS.manufacturer },
  { id: "authorised-representative", label: "Authorised representative", dealsWith: "product", definition: DEFINITIONS.authorisedRepresentative },
  { id: "importer", label: "Importer", dealsWith: "product", definition: DEFINITIONS.importer },
  { id: "distributor", label: "Distributor", dealsWith: "product", definition: DEFINITIONS.distributor },
]

export function roleOption(role: Role | ""): RoleOption | null {
  return ROLES.find((option) => option.id === role) ?? null
}

// ---------------------------------------------------------------------------------------------
// Other provisions quoted at a step
// ---------------------------------------------------------------------------------------------

export const ARTICLE_16_1_EXCEPTION: Quotation = {
  ref: "Article 16(1)",
  text: "Where as an exception, Article 14 has been used, the EU declaration of conformity shall state which accessibility requirements are subject to that exception.",
}

export const ANNEX_IV_2_TECHNICAL_DOCUMENTATION: Quotation = {
  ref: "Annex IV, point 2",
  text: "The technical documentation shall make it possible to assess the conformity of the product to the relevant accessibility requirements referred to in Article 4 and, in case the manufacturer relied on Article 14, to demonstrate that relevant accessibility requirements would introduce a fundamental alteration or impose a disproportionate burden.",
}

/** What authorities do when an operator has relied on Article 14. Article 23(1)(a) applies it to services. */
export const ARTICLE_19_2: { ref: string; text: string; points: ProvisionPoint[] } = {
  ref: "Article 19(2)",
  text: "When carrying out market surveillance of products, the relevant market surveillance authorities shall, when the economic operator has relied on Article 14 of this Directive:",
  points: [
    { label: "(a)", text: "check that the assessment referred to in Article 14 has been conducted by the economic operator;" },
    { label: "(b)", text: "review that assessment and its results, including the correct use of the criteria set out in Annex VI; and" },
    { label: "(c)", text: "check compliance with the applicable accessibility requirements." },
  ],
}

export const ARTICLE_23_1_A: Quotation = {
  ref: "Article 23(1)(a)",
  text: "check the compliance of services with the requirements of this Directive, including the assessment referred to in Article 14 for which Article 19(2) shall apply mutatis mutandis;",
}

export const ARTICLE_19_3: Quotation = {
  ref: "Article 19(3)",
  text: "Member States shall ensure that information held by market surveillance authorities concerning the compliance of economic operators with the applicable accessibility requirements of this Directive and the assessment provided for in Article 14, is made available to consumers upon request and in an accessible format, except where that information cannot be provided for reasons of confidentiality as provided for in Article 19(5) of Regulation (EC) No 765/2008.",
}

// ---------------------------------------------------------------------------------------------
// Recitals (they explain the articles; they are not operative provisions)
// ---------------------------------------------------------------------------------------------

export const RECITALS = {
  /** Recital 4, on who "persons with functional limitations" are. */
  functionalLimitations: {
    ref: "Recital 4",
    text: "The concept of ‘persons with functional limitations’, as referred to in this Directive, includes persons who have any physical, mental, intellectual or sensory impairments, age related impairments, or other human body performance related causes, permanent or temporary, which, in interaction with various barriers, result in their reduced access to products and services, leading to a situation that requires those products and services to be adapted to their particular needs.",
  },
  /** Recital 53, on what a microenterprise or SME must genuinely be. */
  genuineSme: {
    ref: "Recital 53",
    text: "For microenterprises and SMEs to benefit from this Directive they must genuinely fulfil the requirements of Commission Recommendation 2003/361/EC, and the relevant case law, aimed at preventing the circumvention of its rules.",
    omitted: "The footnote call (17) after the Recommendation's number is left out",
  },
  /** Recital 64, which covers both grounds of Article 14(1). */
  bothGrounds: {
    ref: "Recital 64",
    text: "For reasons of proportionality, accessibility requirements should only apply to the extent that they do not impose a disproportionate burden on the economic operator concerned, or to the extent that they do not require a significant change in the products and services which would result in their fundamental alteration in the light of this Directive. Control mechanisms should nevertheless be in place in order to verify entitlement to exceptions to the applicability of accessibility requirements.",
  },
  /** Recital 66, sentence by sentence as used on the page. */
  onlyToTheExtent: {
    ref: "Recital 66",
    text: "In exceptional cases, where the compliance with accessibility requirements of this Directive would impose a disproportionate burden on economic operators, economic operators should only be required to comply with those requirements to the extent that they do not impose a disproportionate burden.",
  },
  asAccessibleAsPossible: {
    ref: "Recital 66",
    text: "However, the economic operator should make a service or a product that falls within the scope of this Directive as accessible as possible by applying those requirements to the extent that they do not impose a disproportionate burden. Those accessibility requirements which were not considered by the economic operator to impose a disproportionate burden should apply fully.",
  },
  strictlyNecessary: {
    ref: "Recital 66",
    text: "Exceptions to compliance with one or more accessibility requirements due to the disproportionate burden that they impose should not go beyond what is strictly necessary in order to limit that burden with respect to the particular product or service concerned in each individual case.",
  },
  excessiveBurden: {
    ref: "Recital 66",
    text: "Measures that would impose a disproportionate burden should be understood as measures that would impose an additional excessive organisational or financial burden on the economic operator, while taking into account the likely resulting benefit for persons with disabilities in line with the criteria set out in this Directive.",
  },
  legitimateReasons: {
    ref: "Recital 66",
    text: "Only legitimate reasons should be taken into account in any assessment of the extent to which the accessibility requirements cannot be met because they would impose a disproportionate burden. Lack of priority, time or knowledge should not be considered to be legitimate reasons.",
  },
  /** Recital 67. */
  overallAssessment: {
    ref: "Recital 67",
    text: "The overall assessment of a disproportionate burden should be done using the criteria set out in Annex VI. The assessment of disproportionate burden should be documented by the economic operator taking into account the relevant criteria. Service providers should renew their assessment of a disproportionate burden at least every five years.",
  },
  /** Recital 68. */
  informAuthorities: {
    ref: "Recital 68",
    text: "The economic operator should inform the relevant authorities that it has relied on the provisions of this Directive related to fundamental alteration and/or disproportionate burden. Only upon a request from the relevant authorities should the economic operator provide a copy of the assessment explaining why its product or service is not fully accessible and providing evidence of the disproportionate burden or fundamental alteration, or both.",
  },
  /** Recital 70, the two sentences on microenterprises providing services. */
  microServices: {
    ref: "Recital 70",
    text: "While all economic operators covered by this Directive should be able to assess the proportionality of complying with the accessibility requirements of this Directive and should only comply with them to the extent they are not disproportionate, demanding such an assessment from microenterprises providing services would in itself constitute a disproportionate burden. The requirements and obligations of this Directive should therefore not apply to microenterprises providing services within the scope of this Directive.",
  },
  /** Recital 71. */
  microProducts: {
    ref: "Recital 71",
    text: "For microenterprises dealing with products falling within the scope of this Directive the requirements and obligations of this Directive should be lighter in order to reduce the administrative burden.",
  },
} satisfies Record<string, Quotation>

// ---------------------------------------------------------------------------------------------
// The requirement groups a visitor can tick, read from the EAA checklist dataset
// ---------------------------------------------------------------------------------------------

export interface RequirementGroup {
  id: string
  title: string
  source: string
  dealsWith: "product" | "service"
}

/**
 * The groups of accessibility requirements a visitor can tick. Article 14(1) limits only "the
 * accessibility requirements referred to in Article 4", and Article 4(2) and 4(3) point to Annex
 * I, Sections I and II for products and Sections III and IV for services.
 *
 * Services: the sections of lib/data/eaa-checklist.json whose source is Annex I, Section III or
 * IV, with the dataset's own titles and sources, in the dataset's order.
 *
 * Products: written here from the Annex I section headings. The checklist's "products" section
 * is not reused, because it also covers Articles 7 to 12 and Annex IV, the operator duties and
 * the conformity procedure, which Article 14 does not limit. The checklist's section on answering
 * 112 calls is left out too: Article 4(8) puts that duty on Member States.
 */
const SERVICE_REQUIREMENT_SECTIONS = new Set(["general-services", "ecommerce", "banking", "ebooks", "transport", "telecoms", "av-media"])

const PRODUCT_REQUIREMENT_GROUPS: RequirementGroup[] = [
  {
    id: "products-annex-i-section-i",
    title: "Product accessibility requirements: all products",
    source: "Annex I, Section I; Article 4(2), first subparagraph",
    dealsWith: "product",
  },
  {
    id: "products-annex-i-section-ii",
    title: "Product accessibility requirements: products other than self-service terminals",
    source: "Annex I, Section II; Article 4(2), second subparagraph",
    dealsWith: "product",
  },
]

const SERVICE_REQUIREMENT_GROUPS: RequirementGroup[] = (checklist.sections as { id: string; title: string; source: string }[])
  .filter((section) => SERVICE_REQUIREMENT_SECTIONS.has(section.id))
  .map((section) => ({ id: section.id, title: section.title, source: section.source, dealsWith: "service" as const }))

export const REQUIREMENT_GROUPS: RequirementGroup[] = [...PRODUCT_REQUIREMENT_GROUPS, ...SERVICE_REQUIREMENT_GROUPS]

export const REQUIREMENT_GROUP_IDS = new Set(REQUIREMENT_GROUPS.map((group) => group.id))

/** Every exact quotation in this file, for the check that compares them with the Official Journal text. */
export function allQuotations(): Quotation[] {
  const out: Quotation[] = []
  for (const paragraph of ARTICLE_14) {
    out.push({ ref: paragraph.ref, text: paragraph.text })
    for (const point of paragraph.points ?? []) out.push({ ref: `${paragraph.ref}${point.label}`, text: point.text })
    for (const subparagraph of paragraph.subparagraphs ?? []) out.push({ ref: `${paragraph.ref}, second subparagraph`, text: subparagraph })
  }
  out.push({ ref: "Annex VI, heading", text: ANNEX_VI_TITLE.toUpperCase() })
  out.push({ ref: "Annex VI, introduction", text: ANNEX_VI_INTRO })
  out.push({ ref: "Annex VI, elements", text: ANNEX_VI_ELEMENTS_INTRO })
  for (const criterion of ANNEX_VI_CRITERIA) out.push({ ref: criterion.ref, text: criterion.text })
  for (const group of ANNEX_VI_COST_GROUPS) {
    out.push({ ref: `Annex VI, point ${group.label}`, text: group.text })
    for (const element of group.elements) {
      out.push({ ref: `Annex VI, point ${element.point}`, text: element.text })
      if (element.textUnderCriterion3) out.push({ ref: `Annex VI, criterion 3, point ${element.point}`, text: element.textUnderCriterion3 })
    }
  }
  out.push(...Object.values(DEFINITIONS), ARTICLE_4_5, ARTICLE_16_1_EXCEPTION, ANNEX_IV_2_TECHNICAL_DOCUMENTATION)
  out.push({ ref: ARTICLE_19_2.ref, text: ARTICLE_19_2.text })
  for (const point of ARTICLE_19_2.points) out.push({ ref: `${ARTICLE_19_2.ref}${point.label}`, text: point.text })
  out.push(ARTICLE_23_1_A, ARTICLE_19_3, ...Object.values(RECITALS))
  out.push({ ref: ARTICLE_2_4.ref, text: ARTICLE_2_4.text })
  for (const point of ARTICLE_2_4.points) out.push({ ref: `${ARTICLE_2_4.ref}${point.label}`, text: point.text })
  out.push({ ref: ARTICLE_32.ref, text: ARTICLE_32.text })
  for (const subparagraph of ARTICLE_32.subparagraphs) out.push({ ref: ARTICLE_32.ref, text: subparagraph })
  out.push(...ARTICLE_4_2, ...Object.values(ANNEX_I_PRODUCT_SECTIONS))
  return out
}
