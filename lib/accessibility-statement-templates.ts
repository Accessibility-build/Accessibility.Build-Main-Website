/**
 * Accessibility statement drafts.
 *
 * A statement is a public legal document, so this file keeps three rules:
 *  1. Nothing is inferred. Every fact in the output was typed or chosen by the
 *     person filling in the form. An imported scan adds one line to the
 *     assessment methods and never a compliance claim or a manual method.
 *  2. A required fact that is missing is printed as "[Still needed: ...]" and
 *     returned in `missing`. It is never silently left out.
 *  3. Every value is escaped for the format it is written into.
 *
 * Wording sources:
 *  - UK: the GOV.UK model accessibility statement for the Public Sector Bodies
 *    (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018.
 *  - EU public sector: the model statement in Commission Implementing Decision
 *    (EU) 2018/1523, made under Directive (EU) 2016/2102.
 *  - European Accessibility Act: Directive (EU) 2019/882, Annex V.
 *  - General: WCAG's own vocabulary (conformant), not tied to one law.
 *
 * scripts/tools/test-statement-generator.mts runs the first three through the
 * site's statement checker (lib/accessibility-statement-rules.ts).
 */

import type { StatementRegime } from './accessibility-statement-rules'

export type StatementRegimeChoice = StatementRegime | 'general'
export type UkNation = 'gb' | 'ni' | 'uk'
export type WcagVersion = '2.1' | '2.2'
export type WcagLevel = 'A' | 'AA' | 'AAA'
export type ConformanceStatus = 'full' | 'partial' | 'none'
export type AssessmentType = 'self' | 'third-party'
export type StatementTemplate = 'basic' | 'comprehensive' | 'legal' | 'developer'
export type StatementFormat = 'html' | 'markdown' | 'text'

export interface ScanImport {
  /** The page that was scanned. */
  url: string
  /** Pages covered. The URL auditor scans one page per run. */
  pages: number
  /** ISO date (yyyy-mm-dd) the scan finished, or "" when it is unknown. */
  date: string
  totalViolations: number
  critical: number
  serious: number
  moderate: number
  minor: number
  /** Plain sentence shown beside the form for reference. The generator never writes it into the statement. */
  summary: string
}

export interface StatementData {
  /** Which format and legal wording the statement follows. */
  regime: StatementRegimeChoice
  /** UK only: decides the enforcement body named in the statement. */
  ukNation: UkNation | ''
  /** EU and EAA: the national law, in the user's own words. */
  nationalLaw: string
  organizationName: string
  websiteUrl: string
  /** Extra scope detail: what is included or left out. */
  scopeNotes: string
  /** EAA Annex V (a): general description of the service. */
  serviceDescription: string
  /** EAA Annex V (b): what a person needs to know to use the service. */
  serviceOperation: string
  /** EAA Annex V (c): how the service meets the accessibility requirements. */
  serviceCompliance: string
  wcagVersion: WcagVersion
  wcagLevel: WcagLevel
  /** Chosen by the user. Never set to "full" by an import. */
  conformanceStatus: ConformanceStatus | ''
  conformanceNotes: string
  /** Other standards and laws the user ticked. */
  otherStandards: string[]
  /** One item per line. */
  nonCompliantContent: string
  /** One item per line. */
  disproportionateBurden: string
  /** One item per line. */
  outOfScopeContent: string
  assessmentType: AssessmentType | ''
  assessorName: string
  /** Methods the user ticked. Never filled in from a scan. */
  testingMethods: string[]
  /** One method per line, in the user's own words. */
  otherMethods: string
  scanImport: ScanImport | null
  /** ISO date (yyyy-mm-dd). */
  testingDate: string
  technologies: string[]
  improvementPlan: string
  contactEmail: string
  contactPhone: string
  feedbackUrl: string
  /** For example "5 working days". */
  responseTime: string
  /** EU: required. EAA and general: optional. UK: set by ukNation. */
  enforcementBody: string
  /** A link to, or contact details for, the enforcement body. */
  enforcementContact: string
  /** ISO date (yyyy-mm-dd). */
  preparedDate: string
  /** ISO date (yyyy-mm-dd). */
  reviewedDate: string
}

export const TESTING_METHOD_OPTIONS = [
  'Automated testing with accessibility checking tools',
  'Manual keyboard testing',
  'Screen reader testing',
  'Colour contrast checks',
  'Testing with disabled people',
  'Review by an accessibility specialist',
] as const

export const OTHER_STANDARD_OPTIONS = [
  'EN 301 549',
  'Section 508 of the US Rehabilitation Act',
  'Americans with Disabilities Act (ADA)',
] as const

export const TECHNOLOGY_OPTIONS = ['HTML', 'CSS', 'JavaScript', 'WAI-ARIA', 'SVG', 'PDF'] as const

export interface RegimeOption {
  label: string
  description: string
  /** The matching ruleset in the statement checker, when there is one. */
  checkerRegime: StatementRegime | null
  /** The UK, EU and EAA formats say "compliant". WCAG itself says "conformant". */
  statusWord: 'compliant' | 'conformant'
}

export const STATEMENT_REGIMES: Record<StatementRegimeChoice, RegimeOption> = {
  'uk-psbar': {
    label: 'UK public sector',
    description:
      'Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018. Follows the GOV.UK model statement.',
    checkerRegime: 'uk-psbar',
    statusWord: 'compliant',
  },
  'eu-wad': {
    label: 'EU public sector (Web Accessibility Directive)',
    description:
      'Directive (EU) 2016/2102. Follows the model statement in Commission Implementing Decision (EU) 2018/1523.',
    checkerRegime: 'eu-wad',
    statusWord: 'compliant',
  },
  eaa: {
    label: 'European Accessibility Act',
    description:
      'Private sector services in the EU. Gives the information listed in Annex V of Directive (EU) 2019/882.',
    checkerRegime: 'eaa',
    statusWord: 'compliant',
  },
  general: {
    label: 'General',
    description:
      "Not tied to one law. Uses WCAG's own word, conformant. It does not follow the UK, EU or European Accessibility Act formats.",
    checkerRegime: null,
    statusWord: 'conformant',
  },
}

export function createEmptyStatementData(): StatementData {
  return {
    regime: 'general',
    ukNation: '',
    nationalLaw: '',
    organizationName: '',
    websiteUrl: '',
    scopeNotes: '',
    serviceDescription: '',
    serviceOperation: '',
    serviceCompliance: '',
    wcagVersion: '2.2',
    wcagLevel: 'AA',
    conformanceStatus: '',
    conformanceNotes: '',
    otherStandards: [],
    nonCompliantContent: '',
    disproportionateBurden: '',
    outOfScopeContent: '',
    assessmentType: '',
    assessorName: '',
    testingMethods: [],
    otherMethods: '',
    scanImport: null,
    testingDate: '',
    technologies: [],
    improvementPlan: '',
    contactEmail: '',
    contactPhone: '',
    feedbackUrl: '',
    responseTime: '',
    enforcementBody: '',
    enforcementContact: '',
    preparedDate: '',
    reviewedDate: '',
  }
}

// ---------------------------------------------------------------------------
// Escaping, dates and links
// ---------------------------------------------------------------------------

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** Escapes text for Markdown so a name such as "Smith & Sons <Ltd>" stays text. */
export function escapeMarkdown(value: string, startsBlock = false): string {
  const inline = value.replace(/\s+/g, ' ').replace(/[\\`*_{}[\]<>|~&]/g, '\\$&')
  if (!startsBlock) return inline
  return inline.replace(/^(\s*)([#+\-=])/, '$1\\$2').replace(/^(\s*\d+)([.)])/, '$1\\$2')
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const pad = (value: number): string => String(value).padStart(2, '0')

/** Returns yyyy-mm-dd, or "" when the input is not a real date. A timestamp becomes the local calendar day. */
export function toIsoDate(value?: string | Date | null): string {
  if (!value) return ''
  if (typeof value === 'string') {
    const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (match) {
      const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
      const check = new Date(Date.UTC(year, month - 1, day))
      const real = check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day
      return real ? value.trim() : ''
    }
  }
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Writes a date as "13 December 2026", which reads the same in every region. */
export function formatStatementDate(value?: string | Date | null): string {
  const iso = toIsoDate(value)
  if (!iso) return ''
  const [year, month, day] = iso.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

/** Returns a normalised http or https address, or null. Anything else (javascript:, data:) is refused. */
export function safeHref(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : trimmed.includes('.') ? `https://${trimmed}` : ''
  if (!candidate) return null
  try {
    const url = new URL(candidate)
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null
  } catch {
    return null
  }
}

const clean = (value: string | null | undefined): string => (value ?? '').replace(/\s+/g, ' ').trim()

/** One item per line, with any list marker the user typed removed. */
const toLines = (value: string | null | undefined): string[] =>
  (value ?? '')
    .split(/\r?\n/)
    .map((line) => clean(line).replace(/^[-*•]\s+/, ''))
    .filter(Boolean)

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

// ---------------------------------------------------------------------------
// Document model. One model, three renderers, so the formats cannot drift.
// ---------------------------------------------------------------------------

type Inline = string | { kind: 'link'; href: string; text: string } | { kind: 'missing'; label: string }

type Block = { kind: 'p'; content: Inline[] } | { kind: 'ul'; items: Inline[][] } | { kind: 'h3'; text: string }

export interface StatementSection {
  heading: string
  blocks: Block[]
}

export interface MissingItem {
  id: string
  /** Completes the sentence "Still needed: ...". */
  label: string
  /** The form step that holds the field. */
  step: number
  /** The id of the form control to focus. */
  fieldId: string
}

export interface StatementDocument {
  title: string
  intro: Block[]
  sections: StatementSection[]
  /** Required facts the form has not supplied. Each one is also printed in the statement. */
  missing: MissingItem[]
}

const NEEDED = {
  organizationName: { id: 'organizationName', label: 'the name of your organisation', step: 1, fieldId: 'orgName' },
  websiteUrl: { id: 'websiteUrl', label: 'the website address', step: 1, fieldId: 'websiteUrl' },
  ukNation: {
    id: 'ukNation',
    label: 'where in the UK your users are, which decides the enforcement body',
    step: 1,
    fieldId: 'ukNation-gb',
  },
  nationalLaw: { id: 'nationalLaw', label: 'the national law that applies to you', step: 1, fieldId: 'nationalLaw' },
  serviceDescription: {
    id: 'serviceDescription',
    label: 'a general description of the service',
    step: 2,
    fieldId: 'serviceDescription',
  },
  serviceCompliance: {
    id: 'serviceCompliance',
    label: 'how the service meets the accessibility requirements',
    step: 2,
    fieldId: 'serviceCompliance',
  },
  conformanceStatus: {
    id: 'conformanceStatus',
    label: 'the status: fully, partially or not',
    step: 2,
    fieldId: 'status-full',
  },
  nonAccessible: {
    id: 'nonAccessible',
    label: 'the content that is not accessible, and why',
    step: 3,
    fieldId: 'nonCompliantContent',
  },
  assessmentType: {
    id: 'assessmentType',
    label: 'who assessed the website: your organisation or a third party',
    step: 3,
    fieldId: 'assessment-self',
  },
  contact: {
    id: 'contact',
    label: 'a way to contact you: an email address, a phone number or a feedback form',
    step: 4,
    fieldId: 'contactEmail',
  },
  enforcementBody: {
    id: 'enforcementBody',
    label: 'the name of the enforcement body in your country',
    step: 4,
    fieldId: 'enforcementBody',
  },
  enforcementContact: {
    id: 'enforcementContact',
    label: 'a link to, or contact details for, the enforcement body',
    step: 4,
    fieldId: 'enforcementContact',
  },
  preparedDate: {
    id: 'preparedDate',
    label: 'the date the statement was prepared',
    step: 4,
    fieldId: 'preparedDate',
  },
} satisfies Record<string, MissingItem>

interface BuildContext {
  missing: MissingItem[]
  need: (item: MissingItem) => Inline
}

function createContext(): BuildContext {
  const missing: MissingItem[] = []
  return {
    missing,
    need: (item) => {
      if (!missing.some((entry) => entry.id === item.id)) missing.push(item)
      return { kind: 'missing', label: item.label }
    },
  }
}

const p = (...content: Inline[]): Block => ({ kind: 'p', content })
const paragraphs = (value: string): Block[] => toLines(value).map((line) => p(line))
const bullets = (items: string[]): Block => ({ kind: 'ul', items: items.map((item) => [item]) })

function urlLink(value: string, text?: string): Inline {
  const shown = clean(text ?? value)
  const href = safeHref(value)
  return href ? { kind: 'link', href, text: shown } : shown
}

function emailLink(value: string): Inline {
  const email = clean(value)
  return /^[^\s@<>"'()]+@[^\s@<>"'()]+\.[^\s@<>"'()]+$/.test(email)
    ? { kind: 'link', href: `mailto:${email}`, text: email }
    : email
}

function phoneLink(value: string): Inline {
  const phone = clean(value)
  const dialled = phone.replace(/[^\d+]/g, '')
  return /^\+?\d{5,15}$/.test(dialled) ? { kind: 'link', href: `tel:${dialled}`, text: phone } : phone
}

const standardLong = (data: StatementData): string =>
  `the Web Content Accessibility Guidelines (WCAG) ${data.wcagVersion} Level ${data.wcagLevel}`

const standardShort = (data: StatementData): string => `WCAG ${data.wcagVersion} Level ${data.wcagLevel}`

const PSBAR = 'Public Sector Bodies (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018'

/** The only thing an imported scan may add to the assessment methods. */
export function scanMethodLine(scan: ScanImport): string {
  const when = formatStatementDate(scan.date)
  return `Automated testing of ${plural(scan.pages, 'page', 'pages')} with axe-core${when ? ` on ${when}` : ''}`
}

function scanDetailLine(scan: ScanImport): string {
  const when = formatStatementDate(scan.date)
  const lead = `The automated test${when ? ` on ${when}` : ''} covered ${plural(scan.pages, 'page', 'pages')}`
  const limit = 'Automated testing finds only some accessibility problems.'
  if (scan.totalViolations === 0) return `${lead} and found no failing checks. ${limit}`
  return `${lead} and found ${plural(scan.totalViolations, 'failing check', 'failing checks')}: ${scan.critical} critical, ${scan.serious} serious, ${scan.moderate} moderate and ${scan.minor} minor. ${limit}`
}

/** Scan line first, then the methods the user ticked, then the ones they typed. */
export function getAssessmentMethods(data: StatementData): string[] {
  const methods: string[] = []
  if (data.scanImport) methods.push(scanMethodLine(data.scanImport))
  for (const option of TESTING_METHOD_OPTIONS) {
    if (data.testingMethods.includes(option)) methods.push(option)
  }
  for (const line of toLines(data.otherMethods)) {
    if (!methods.includes(line)) methods.push(line)
  }
  return methods
}

function organisation(data: StatementData, ctx: BuildContext): Inline {
  return clean(data.organizationName) || ctx.need(NEEDED.organizationName)
}

function website(data: StatementData, ctx: BuildContext): Inline {
  return clean(data.websiteUrl) ? urlLink(data.websiteUrl) : ctx.need(NEEDED.websiteUrl)
}

function contactBlocks(data: StatementData, ctx: BuildContext): Block[] {
  const items: Inline[][] = []
  if (clean(data.contactEmail)) items.push(['Email: ', emailLink(data.contactEmail)])
  if (clean(data.contactPhone)) items.push(['Telephone: ', phoneLink(data.contactPhone)])
  if (clean(data.feedbackUrl)) items.push(['Feedback form: ', urlLink(data.feedbackUrl)])
  if (items.length === 0) return [p(ctx.need(NEEDED.contact))]

  const blocks: Block[] = [{ kind: 'ul', items }]
  const responseTime = clean(data.responseTime)
    .replace(/^within\s+/i, '')
    .replace(/\.$/, '')
  if (responseTime) blocks.push(p(`We aim to reply within ${responseTime}.`))
  return blocks
}

function statusBlocks(
  data: StatementData,
  ctx: BuildContext,
  wording: Record<ConformanceStatus, string>,
): Block[] {
  const blocks: Block[] = [
    data.conformanceStatus ? p(wording[data.conformanceStatus]) : p(ctx.need(NEEDED.conformanceStatus)),
  ]
  blocks.push(...paragraphs(data.conformanceNotes))
  return blocks
}

interface NonAccessibleLabels {
  intro: string
  /** Shown when the user chose "fully" and listed nothing. */
  none: string
  nonCompliance: string
  burden?: string
  outOfScope?: string
}

function nonAccessibleBlocks(data: StatementData, ctx: BuildContext, labels: NonAccessibleLabels): Block[] {
  const groups = [
    { heading: labels.nonCompliance, items: toLines(data.nonCompliantContent) },
    { heading: labels.burden, items: labels.burden ? toLines(data.disproportionateBurden) : [] },
    { heading: labels.outOfScope, items: labels.outOfScope ? toLines(data.outOfScopeContent) : [] },
  ].filter((group) => group.items.length > 0)

  if (groups.length === 0) {
    return [data.conformanceStatus === 'full' ? p(labels.none) : p(ctx.need(NEEDED.nonAccessible))]
  }

  const blocks: Block[] = [p(labels.intro)]
  const useHeadings = Boolean(labels.burden || labels.outOfScope)
  for (const group of groups) {
    if (useHeadings && group.heading) blocks.push({ kind: 'h3', text: group.heading })
    blocks.push(bullets(group.items))
  }
  return blocks
}

function preparationBlocks(
  data: StatementData,
  ctx: BuildContext,
  options: { subject: string; assessmentRequired: boolean; scanDetail: boolean },
): Block[] {
  const prepared = formatStatementDate(data.preparedDate)
  const reviewed = formatStatementDate(data.reviewedDate)
  const dates: Inline[] = prepared
    ? [`This statement was prepared on ${prepared}.`]
    : ['This statement was prepared on ', ctx.need(NEEDED.preparedDate), '.']
  if (reviewed) dates.push(` It was last reviewed on ${reviewed}.`)
  const blocks: Block[] = [p(...dates)]

  if (data.assessmentType === 'self') {
    const who = clean(data.organizationName) || 'the organisation'
    blocks.push(p(`This statement is based on a self-assessment carried out by ${who}.`))
  } else if (data.assessmentType === 'third-party') {
    const assessor = clean(data.assessorName)
    blocks.push(
      p(
        assessor
          ? `This statement is based on an assessment carried out by a third party, ${assessor}.`
          : 'This statement is based on an assessment carried out by a third party.',
      ),
    )
  } else if (options.assessmentRequired) {
    blocks.push(p('This statement is based on ', ctx.need(NEEDED.assessmentType), '.'))
  }

  const tested = formatStatementDate(data.testingDate)
  if (tested) blocks.push(p(`${options.subject} was last tested on ${tested} against ${standardShort(data)}.`))

  const methods = getAssessmentMethods(data)
  if (methods.length > 0) {
    blocks.push(p('We used the following methods:'))
    blocks.push(bullets(methods))
  }
  if (options.scanDetail && data.scanImport) blocks.push(p(scanDetailLine(data.scanImport)))
  return blocks
}

interface TemplateParts {
  technical: boolean
  legal: boolean
  improvement: boolean
  scanDetail: boolean
  otherStandards: boolean
}

const TEMPLATE_PARTS: Record<StatementTemplate, TemplateParts> = {
  basic: { technical: false, legal: false, improvement: false, scanDetail: false, otherStandards: false },
  comprehensive: { technical: true, legal: true, improvement: true, scanDetail: true, otherStandards: true },
  legal: { technical: false, legal: true, improvement: false, scanDetail: false, otherStandards: true },
  developer: { technical: true, legal: false, improvement: false, scanDetail: true, otherStandards: true },
}

/** Optional sections. Each one prints only what the user entered. */
function optionalSections(data: StatementData, ctx: BuildContext, parts: TemplateParts): StatementSection[] {
  const sections: StatementSection[] = []

  if (parts.improvement && toLines(data.improvementPlan).length > 0) {
    sections.push({ heading: 'What we are doing to improve accessibility', blocks: paragraphs(data.improvementPlan) })
  }

  const technologies = TECHNOLOGY_OPTIONS.filter((option) => data.technologies.includes(option))
  if (parts.technical && technologies.length > 0) {
    sections.push({
      heading: 'Technologies this website relies on',
      blocks: [p('This website relies on the following technologies to work:'), bullets([...technologies])],
    })
  }

  const legal: Block[] = []
  if (parts.legal) {
    const law = clean(data.nationalLaw)
    if (data.regime === 'uk-psbar') {
      legal.push(p(`This statement is published under regulation 8 of the ${PSBAR}.`))
    } else if (data.regime === 'eu-wad') {
      legal.push(
        p(
          'This statement follows the model accessibility statement in Commission Implementing Decision (EU) 2018/1523, made under Directive (EU) 2016/2102.',
        ),
      )
      legal.push(p('The national law that applies is ', law || ctx.need(NEEDED.nationalLaw), '.'))
    } else if (data.regime === 'eaa') {
      legal.push(
        p('This statement gives the information listed in Annex V of Directive (EU) 2019/882, the European Accessibility Act.'),
      )
      if (law) legal.push(p(`The national law that applies is ${law}.`))
    }
  }
  const standards = OTHER_STANDARD_OPTIONS.filter((option) => data.otherStandards.includes(option))
  if (parts.otherStandards && standards.length > 0) {
    legal.push(p('We also work to the following standards and laws:'))
    legal.push(bullets([...standards]))
  }
  if (legal.length > 0) {
    sections.push({ heading: parts.legal && data.regime !== 'general' ? 'Legal basis' : 'Other standards and laws', blocks: legal })
  }

  return sections
}

function ukEnforcementBlocks(data: StatementData, ctx: BuildContext): Block[] {
  const eass: Inline = {
    kind: 'link',
    href: 'https://www.equalityadvisoryservice.com/',
    text: 'Equality Advisory and Support Service (EASS)',
  }
  const ecni: Inline = {
    kind: 'link',
    href: 'https://www.equalityni.org/',
    text: 'Equality Commission for Northern Ireland (ECNI)',
  }
  const greatBritain: Block[] = [
    p(
      `The Equality and Human Rights Commission (EHRC) is responsible for enforcing the ${PSBAR} (the 'accessibility regulations').`,
    ),
    p('If you are not happy with how we respond to your complaint, contact the ', eass, '.'),
  ]

  if (data.ukNation === 'gb') return greatBritain
  if (data.ukNation === 'ni') {
    return [
      p(
        `The Equality Commission for Northern Ireland (ECNI) is responsible for enforcing the ${PSBAR} (the 'accessibility regulations') in Northern Ireland.`,
      ),
      p('If you are not happy with how we respond to your complaint, contact the ', ecni, '.'),
    ]
  }
  if (data.ukNation === 'uk') {
    return [
      ...greatBritain,
      p(
        'If you are in Northern Ireland and are not happy with how we respond to your complaint, contact the ',
        ecni,
        ', which is responsible for enforcing the accessibility regulations in Northern Ireland.',
      ),
    ]
  }
  return [p('Enforcement procedure: ', ctx.need(NEEDED.ukNation), '.')]
}

/** EU: required. EAA and general: printed only when the user supplied it. */
function namedEnforcementBlocks(data: StatementData, ctx: BuildContext, required: boolean): Block[] {
  const body = clean(data.enforcementBody)
  const contact = clean(data.enforcementContact)
  if (!required && !body && !contact) return []

  const blocks: Block[] = [
    p(
      'If you are not satisfied with our response to your feedback or request, you can contact ',
      body || ctx.need(NEEDED.enforcementBody),
      '.',
    ),
  ]
  if (contact) blocks.push(p('How to contact them: ', safeHref(contact) ? urlLink(contact) : contact))
  else if (required) blocks.push(p('How to contact them: ', ctx.need(NEEDED.enforcementContact)))
  return blocks
}

function buildUk(data: StatementData, ctx: BuildContext, parts: TemplateParts) {
  const standard = `the Web Content Accessibility Guidelines (WCAG) version ${data.wcagVersion} ${data.wcagLevel} standard`
  const intro: Block[] = [
    p('This accessibility statement applies to ', website(data, ctx), '.'),
    p('This website is run by ', organisation(data, ctx), '.'),
    ...paragraphs(data.scopeNotes),
  ]
  const sections: StatementSection[] = [
    {
      heading: 'Feedback and contact information',
      blocks: [
        p(
          'If you find a problem that is not listed in this statement, think we are not meeting accessibility requirements, or need information from this website in a different format, contact us:',
        ),
        ...contactBlocks(data, ctx),
      ],
    },
    { heading: 'Enforcement procedure', blocks: ukEnforcementBlocks(data, ctx) },
    {
      heading: "Technical information about this website's accessibility",
      blocks: [
        p(organisation(data, ctx), ` is committed to making its website accessible, in accordance with the ${PSBAR}.`),
      ],
    },
    {
      heading: 'Compliance status',
      blocks: statusBlocks(data, ctx, {
        full: `This website is fully compliant with ${standard}.`,
        partial: `This website is partially compliant with ${standard}, due to the non-compliances and exemptions listed below.`,
        none: `This website is not compliant with ${standard}. The non-compliances and exemptions are listed below.`,
      }),
    },
    {
      heading: 'Non-accessible content',
      blocks: nonAccessibleBlocks(data, ctx, {
        intro: 'The content listed below is non-accessible for the following reasons.',
        none: 'We are not aware of any non-accessible content on this website.',
        nonCompliance: 'Non-compliance with the accessibility regulations',
        burden: 'Disproportionate burden',
        outOfScope: 'Content that is not within the scope of the accessibility regulations',
      }),
    },
    {
      heading: 'Preparation of this accessibility statement',
      blocks: preparationBlocks(data, ctx, {
        subject: 'This website',
        assessmentRequired: true,
        scanDetail: parts.scanDetail,
      }),
    },
  ]
  return { intro, sections }
}

function buildEu(data: StatementData, ctx: BuildContext, parts: TemplateParts) {
  const law = clean(data.nationalLaw)
  const standard = standardLong(data)
  const intro: Block[] = [
    p(
      organisation(data, ctx),
      ' is committed to making its website accessible, in accordance with ',
      law || ctx.need(NEEDED.nationalLaw),
      '.',
    ),
    p('This accessibility statement applies to ', website(data, ctx), '.'),
    ...paragraphs(data.scopeNotes),
  ]
  const sections: StatementSection[] = [
    {
      heading: 'Compliance status',
      blocks: statusBlocks(data, ctx, {
        full: `This website is fully compliant with ${standard}.`,
        partial: `This website is partially compliant with ${standard}, due to the non-compliances and exemptions listed below.`,
        none: `This website is not compliant with ${standard}. The non-compliances and exemptions are listed below.`,
      }),
    },
    {
      heading: 'Non-accessible content',
      blocks: nonAccessibleBlocks(data, ctx, {
        intro: 'The content listed below is non-accessible for the following reasons.',
        none: 'We are not aware of any non-accessible content on this website.',
        nonCompliance: law ? `Non-compliance with ${law}` : 'Non-compliance with the applicable legislation',
        burden: 'Disproportionate burden',
        outOfScope: 'Content that is not within the scope of the applicable legislation',
      }),
    },
    {
      heading: 'Preparation of this accessibility statement',
      blocks: preparationBlocks(data, ctx, {
        subject: 'This website',
        assessmentRequired: true,
        scanDetail: parts.scanDetail,
      }),
    },
    {
      heading: 'Feedback and contact information',
      blocks: [
        p(
          'To tell us about an accessibility problem on this website, or to ask for information that is not accessible to you, contact us:',
        ),
        ...contactBlocks(data, ctx),
      ],
    },
    { heading: 'Enforcement procedure', blocks: namedEnforcementBlocks(data, ctx, true) },
  ]
  return { intro, sections }
}

function buildEaa(data: StatementData, ctx: BuildContext, parts: TemplateParts) {
  const requirements = 'the accessibility requirements that apply to it'
  const intro: Block[] = [
    p(
      'This statement gives the information required by Annex V of the European Accessibility Act (Directive (EU) 2019/882) about the service at ',
      website(data, ctx),
      ', provided by ',
      organisation(data, ctx),
      '.',
    ),
    ...paragraphs(data.scopeNotes),
  ]

  const description: Block[] =
    toLines(data.serviceDescription).length > 0
      ? paragraphs(data.serviceDescription)
      : [p(ctx.need(NEEDED.serviceDescription))]
  if (toLines(data.serviceOperation).length > 0) {
    description.push({ kind: 'h3', text: 'How the service works' })
    description.push(...paragraphs(data.serviceOperation))
  }

  const compliance: Block[] =
    toLines(data.serviceCompliance).length > 0
      ? paragraphs(data.serviceCompliance)
      : [p(ctx.need(NEEDED.serviceCompliance))]
  compliance.push(p(`We assess the service against ${standardLong(data)}.`))

  const sections: StatementSection[] = [
    { heading: 'Description of the service', blocks: description },
    { heading: 'How the service meets the accessibility requirements', blocks: compliance },
    {
      heading: 'Compliance status',
      blocks: statusBlocks(data, ctx, {
        full: `The service is fully compliant with ${requirements}.`,
        partial: `The service is partially compliant with ${requirements}. The parts that do not meet them are listed below.`,
        none: `The service is not compliant with ${requirements}. The parts that do not meet them are listed below.`,
      }),
    },
    {
      heading: 'Non-accessible content',
      blocks: nonAccessibleBlocks(data, ctx, {
        intro: 'The parts of the service listed below are non-accessible.',
        none: 'We are not aware of any non-accessible content in the service.',
        nonCompliance: 'Content that does not meet the accessibility requirements',
        burden: 'Disproportionate burden or fundamental alteration (Article 14 of Directive (EU) 2019/882)',
      }),
    },
    {
      heading: 'Preparation of this statement',
      blocks: preparationBlocks(data, ctx, {
        subject: 'The service',
        assessmentRequired: false,
        scanDetail: parts.scanDetail,
      }),
    },
    {
      heading: 'Feedback and contact information',
      blocks: [
        p('To tell us about an accessibility problem, or to ask for this information in another format, contact us:'),
        ...contactBlocks(data, ctx),
      ],
    },
  ]
  const enforcement = namedEnforcementBlocks(data, ctx, false)
  if (enforcement.length > 0) sections.push({ heading: 'Complaints and enforcement', blocks: enforcement })
  return { intro, sections }
}

function buildGeneral(data: StatementData, ctx: BuildContext, parts: TemplateParts) {
  const standard = standardLong(data)
  const intro: Block[] = [
    p('This accessibility statement applies to ', website(data, ctx), ', which is run by ', organisation(data, ctx), '.'),
    ...paragraphs(data.scopeNotes),
  ]
  const sections: StatementSection[] = [
    {
      heading: 'Conformance status',
      blocks: statusBlocks(data, ctx, {
        full: `This website is fully conformant with ${standard}. Fully conformant means that the content meets every requirement of the standard at that level.`,
        partial: `This website is partially conformant with ${standard}. Partially conformant means that some parts of the content do not meet the standard.`,
        none: `This website is not conformant with ${standard}. Not conformant means that the content does not meet the standard.`,
      }),
    },
    {
      heading: 'Known limitations',
      blocks: nonAccessibleBlocks(data, ctx, {
        intro: 'We know that the following parts of this website are not accessible:',
        none: 'We are not aware of any parts of this website that are not accessible.',
        nonCompliance: 'Known limitations',
      }),
    },
    {
      heading: 'About this statement',
      blocks: preparationBlocks(data, ctx, {
        subject: 'This website',
        assessmentRequired: false,
        scanDetail: parts.scanDetail,
      }),
    },
    {
      heading: 'Feedback and contact',
      blocks: [p('To tell us about an accessibility problem on this website, contact us:'), ...contactBlocks(data, ctx)],
    },
  ]
  const escalation = namedEnforcementBlocks(data, ctx, false)
  if (escalation.length > 0) sections.push({ heading: 'If you are not satisfied', blocks: escalation })
  return { intro, sections }
}

export function buildStatementDocument(data: StatementData, template: StatementTemplate): StatementDocument {
  const ctx = createContext()
  const parts = TEMPLATE_PARTS[template] ?? TEMPLATE_PARTS.basic
  const built =
    data.regime === 'uk-psbar'
      ? buildUk(data, ctx, parts)
      : data.regime === 'eu-wad'
        ? buildEu(data, ctx, parts)
        : data.regime === 'eaa'
          ? buildEaa(data, ctx, parts)
          : buildGeneral(data, ctx, parts)

  const name = clean(data.organizationName)
  return {
    title: name ? `Accessibility statement for ${name}` : 'Accessibility statement',
    intro: built.intro,
    sections: [...built.sections, ...optionalSections(data, ctx, parts)],
    missing: ctx.missing,
  }
}

/** Required facts the form has not supplied, in form order. */
export function getMissingItems(data: StatementData): MissingItem[] {
  return [...buildStatementDocument(data, 'comprehensive').missing].sort((a, b) => a.step - b.step)
}

/** Facts the law does not demand for this format but a reader will look for. */
export function getRecommendedItems(data: StatementData): MissingItem[] {
  const items: MissingItem[] = []
  const assessmentOptional = data.regime === 'eaa' || data.regime === 'general'
  if (assessmentOptional && !data.assessmentType) items.push(NEEDED.assessmentType)
  if (getAssessmentMethods(data).length === 0) {
    items.push({ id: 'methods', label: 'the testing methods you used', step: 3, fieldId: 'otherMethods' })
  }
  if (!toIsoDate(data.testingDate)) {
    items.push({ id: 'testingDate', label: 'the date the website was last tested', step: 3, fieldId: 'testingDate' })
  }
  if (!clean(data.responseTime)) {
    items.push({ id: 'responseTime', label: 'how quickly you reply to feedback', step: 4, fieldId: 'responseTime' })
  }
  if (data.regime === 'eaa' && !clean(data.enforcementBody)) {
    items.push({
      id: 'eaaAuthority',
      label: 'the authority that checks service accessibility in your country',
      step: 4,
      fieldId: 'enforcementBody',
    })
  }
  return items
}

/** Contradictions and overclaims to show beside the form. They do not change the statement. */
export function getStatementWarnings(data: StatementData): string[] {
  const warnings: string[] = []
  const word = STATEMENT_REGIMES[data.regime].statusWord
  if (data.conformanceStatus === 'full') {
    warnings.push(
      `You chose "fully ${word}". That claim needs every page and function tested against every criterion, including manual testing. An automated scan cannot support it.`,
    )
    if (data.scanImport && data.scanImport.totalViolations > 0) {
      warnings.push(
        `The imported scan found ${plural(data.scanImport.totalViolations, 'failing check', 'failing checks')}, which contradicts "fully ${word}".`,
      )
    }
    const listed =
      toLines(data.nonCompliantContent).length +
      toLines(data.disproportionateBurden).length +
      toLines(data.outOfScopeContent).length
    if (listed > 0) warnings.push(`You listed non-accessible content, which contradicts "fully ${word}".`)
  }
  if ((data.regime === 'uk-psbar' || data.regime === 'eu-wad') && data.wcagLevel === 'A') {
    warnings.push('Public sector websites in the UK and the EU are measured at Level AA. A statement against Level A will not match that.')
  }
  return warnings
}

// ---------------------------------------------------------------------------
// Renderers
// ---------------------------------------------------------------------------

const stillNeeded = (label: string): string => `[Still needed: ${label}]`

function inlineToHtml(inline: Inline): string {
  if (typeof inline === 'string') return escapeHtml(inline)
  if (inline.kind === 'link') return `<a href="${escapeHtml(inline.href)}">${escapeHtml(inline.text)}</a>`
  return `<mark>${escapeHtml(stillNeeded(inline.label))}</mark>`
}

function blockToHtml(block: Block): string {
  if (block.kind === 'h3') return `    <h3>${escapeHtml(block.text)}</h3>`
  if (block.kind === 'ul') {
    const items = block.items.map((item) => `        <li>${item.map(inlineToHtml).join('')}</li>`)
    return ['    <ul>', ...items, '    </ul>'].join('\n')
  }
  return `    <p>${block.content.map(inlineToHtml).join('')}</p>`
}

export function generateStatementHTML(data: StatementData, template: StatementTemplate): string {
  const doc = buildStatementDocument(data, template)
  const body = [
    `    <h1>${escapeHtml(doc.title)}</h1>`,
    ...doc.intro.map(blockToHtml),
    ...doc.sections.flatMap((section) => [`    <h2>${escapeHtml(section.heading)}</h2>`, ...section.blocks.map(blockToHtml)]),
  ].join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(doc.title)}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #1f2937;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #fff;
        }
        h1 {
            color: #1e3a8a;
            border-bottom: 3px solid #1d4ed8;
            padding-bottom: 10px;
        }
        h2 {
            color: #1e3a8a;
            margin-top: 30px;
        }
        h3 {
            margin-top: 20px;
        }
        a {
            color: #1d4ed8;
        }
        ul {
            margin: 10px 0;
            padding-left: 20px;
        }
        li {
            margin: 5px 0;
        }
        mark {
            background-color: #fef08a;
            color: #1f2937;
            font-weight: 600;
            padding: 0 2px;
        }
    </style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`
}

function inlinesToMarkdown(content: Inline[]): string {
  return content
    .map((inline, index) => {
      if (typeof inline === 'string') return escapeMarkdown(inline, index === 0)
      if (inline.kind === 'link') {
        const href = inline.href.replace(/[()<>\s\\]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)
        return `[${escapeMarkdown(inline.text)}](${href})`
      }
      return `**${escapeMarkdown(stillNeeded(inline.label))}**`
    })
    .join('')
}

function blockToMarkdown(block: Block): string {
  if (block.kind === 'h3') return `### ${escapeMarkdown(block.text)}`
  if (block.kind === 'ul') return block.items.map((item) => `- ${inlinesToMarkdown(item)}`).join('\n')
  return inlinesToMarkdown(block.content)
}

export function generateStatementMarkdown(data: StatementData, template: StatementTemplate): string {
  const doc = buildStatementDocument(data, template)
  const parts = [
    `# ${escapeMarkdown(doc.title)}`,
    ...doc.intro.map(blockToMarkdown),
    ...doc.sections.flatMap((section) => [`## ${escapeMarkdown(section.heading)}`, ...section.blocks.map(blockToMarkdown)]),
  ]
  return `${parts.join('\n\n')}\n`
}

function inlineToText(inline: Inline): string {
  if (typeof inline === 'string') return inline.replace(/\s+/g, ' ')
  if (inline.kind === 'missing') return stillNeeded(inline.label).toUpperCase()
  if (/^(mailto|tel):/.test(inline.href)) return inline.text
  return inline.text === inline.href || `${inline.text}/` === inline.href ? inline.text : `${inline.text} (${inline.href})`
}

function blockToText(block: Block): string {
  if (block.kind === 'h3') return `${block.text}:`
  if (block.kind === 'ul') return block.items.map((item) => `- ${item.map(inlineToText).join('')}`).join('\n')
  return block.content.map(inlineToText).join('')
}

export function generateStatementPlainText(data: StatementData, template: StatementTemplate = 'basic'): string {
  const doc = buildStatementDocument(data, template)
  const parts = [
    doc.title.toUpperCase(),
    ...doc.intro.map(blockToText),
    ...doc.sections.flatMap((section) => [section.heading.toUpperCase(), ...section.blocks.map(blockToText)]),
  ]
  return `${parts.join('\n\n')}\n`
}

export function generateStatement(data: StatementData, template: StatementTemplate, format: StatementFormat): string {
  if (format === 'html') return generateStatementHTML(data, template)
  if (format === 'markdown') return generateStatementMarkdown(data, template)
  return generateStatementPlainText(data, template)
}

// ---------------------------------------------------------------------------
// Importing a URL audit
// ---------------------------------------------------------------------------

export interface ScanSource {
  url: string
  totalViolations?: number | null
  criticalCount?: number | null
  seriousCount?: number | null
  moderateCount?: number | null
  minorCount?: number | null
  createdAt: string
  processingCompletedAt?: string | null
  aiSummary?: string | null
}

/** Added when an import sets the status, so the reader knows what it rests on. Editable in the form. */
export const SCAN_STATUS_NOTE =
  'This status has not been confirmed by manual testing. Automated testing finds only some accessibility problems, so it cannot show that a website meets the standard.'

/**
 * The auditor stores its summary as a JSON string. Returns its plain sentences,
 * or "" when the value is not readable prose. Raw JSON never comes back.
 */
export function parseAuditSummary(raw?: string | null): string {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return ''

  let value: unknown = trimmed
  if (/^[[{"]/.test(trimmed)) {
    try {
      value = JSON.parse(trimmed)
    } catch {
      return ''
    }
  }

  const sentences: string[] = []
  if (typeof value === 'string') {
    sentences.push(value)
  } else if (value && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>
    for (const key of ['headline', 'summary']) {
      const part = record[key]
      if (typeof part === 'string') sentences.push(part)
    }
  }

  const text = sentences
    .map((sentence) => clean(sentence))
    .filter(Boolean)
    .map((sentence) => (/[.!?]$/.test(sentence) ? sentence : `${sentence}.`))
    .join(' ')
  // Anything that still looks like data or markup is not a plain sentence.
  if (!text || /[{}[\]<>]|":/.test(text)) return ''
  return text.length > 500 ? `${text.slice(0, 500).replace(/\s+\S*$/, '')}...` : text
}

const wholeNumber = (value: number | null | undefined): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0

/**
 * What an imported scan may change:
 *  - one line in the assessment methods (see scanMethodLine),
 *  - the website address and the test date, only when they are empty,
 *  - the status, only when the user has not chosen one, and then never "fully".
 * It never ticks a manual method and never lists a limitation.
 */
export function applyScanImport(data: StatementData, scan: ScanSource): StatementData {
  const date = toIsoDate(scan.processingCompletedAt ?? scan.createdAt)
  const statusUnset = data.conformanceStatus === ''
  let siteRoot = ''
  try {
    const parsed = new URL(scan.url)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') siteRoot = `${parsed.origin}/`
  } catch {
    siteRoot = ''
  }

  return {
    ...data,
    websiteUrl: clean(data.websiteUrl) ? data.websiteUrl : siteRoot,
    testingDate: toIsoDate(data.testingDate) || date,
    conformanceStatus: statusUnset ? 'partial' : data.conformanceStatus,
    conformanceNotes: statusUnset && !clean(data.conformanceNotes) ? SCAN_STATUS_NOTE : data.conformanceNotes,
    scanImport: {
      url: scan.url,
      pages: 1,
      date,
      totalViolations: wholeNumber(scan.totalViolations),
      critical: wholeNumber(scan.criticalCount),
      serious: wholeNumber(scan.seriousCount),
      moderate: wholeNumber(scan.moderateCount),
      minor: wholeNumber(scan.minorCount),
      summary: parseAuditSummary(scan.aiSummary),
    },
  }
}

// ---------------------------------------------------------------------------
// Saving the draft in the browser
// ---------------------------------------------------------------------------

/** Versioned, so a change to StatementData can never load an old shape. */
export const STATEMENT_STORAGE_KEY = 'accessibility-build:statement-generator:v2'
const STORAGE_VERSION = 2
const MAX_FIELD_LENGTH = 8000

const TEMPLATES: readonly StatementTemplate[] = ['basic', 'comprehensive', 'legal', 'developer']

export function serializeStatementDraft(data: StatementData, template: StatementTemplate): string {
  return JSON.stringify({ version: STORAGE_VERSION, template, data })
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback
}

const text = (value: unknown): string => (typeof value === 'string' ? value.slice(0, MAX_FIELD_LENGTH) : '')

const ticked = (value: unknown, allowed: readonly string[]): string[] =>
  Array.isArray(value) ? allowed.filter((option) => value.includes(option)) : []

function coerceScanImport(value: unknown): ScanImport | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  if (typeof source.url !== 'string') return null
  const count = (input: unknown): number => wholeNumber(typeof input === 'number' ? input : null)
  const summary = text(source.summary)
  return {
    url: text(source.url),
    pages: Math.max(1, count(source.pages)),
    date: toIsoDate(text(source.date)),
    totalViolations: count(source.totalViolations),
    critical: count(source.critical),
    serious: count(source.serious),
    moderate: count(source.moderate),
    minor: count(source.minor),
    summary: /[{}[\]<>]/.test(summary) ? '' : summary,
  }
}

/** Reads a saved draft. Anything that is not the current version or shape is ignored. */
export function parseStatementDraft(
  raw: string | null | undefined,
): { data: StatementData; template: StatementTemplate } | null {
  if (!raw) return null
  let stored: unknown
  try {
    stored = JSON.parse(raw)
  } catch {
    return null
  }
  if (!stored || typeof stored !== 'object') return null
  const envelope = stored as Record<string, unknown>
  if (envelope.version !== STORAGE_VERSION || !envelope.data || typeof envelope.data !== 'object') return null
  const source = envelope.data as Record<string, unknown>

  const data: StatementData = {
    regime: oneOf<StatementRegimeChoice>(source.regime, ['uk-psbar', 'eu-wad', 'eaa', 'general'], 'general'),
    ukNation: oneOf<UkNation | ''>(source.ukNation, ['gb', 'ni', 'uk', ''], ''),
    nationalLaw: text(source.nationalLaw),
    organizationName: text(source.organizationName),
    websiteUrl: text(source.websiteUrl),
    scopeNotes: text(source.scopeNotes),
    serviceDescription: text(source.serviceDescription),
    serviceOperation: text(source.serviceOperation),
    serviceCompliance: text(source.serviceCompliance),
    wcagVersion: oneOf<WcagVersion>(source.wcagVersion, ['2.1', '2.2'], '2.2'),
    wcagLevel: oneOf<WcagLevel>(source.wcagLevel, ['A', 'AA', 'AAA'], 'AA'),
    conformanceStatus: oneOf<ConformanceStatus | ''>(source.conformanceStatus, ['full', 'partial', 'none', ''], ''),
    conformanceNotes: text(source.conformanceNotes),
    otherStandards: ticked(source.otherStandards, OTHER_STANDARD_OPTIONS),
    nonCompliantContent: text(source.nonCompliantContent),
    disproportionateBurden: text(source.disproportionateBurden),
    outOfScopeContent: text(source.outOfScopeContent),
    assessmentType: oneOf<AssessmentType | ''>(source.assessmentType, ['self', 'third-party', ''], ''),
    assessorName: text(source.assessorName),
    testingMethods: ticked(source.testingMethods, TESTING_METHOD_OPTIONS),
    otherMethods: text(source.otherMethods),
    scanImport: coerceScanImport(source.scanImport),
    testingDate: toIsoDate(text(source.testingDate)),
    technologies: ticked(source.technologies, TECHNOLOGY_OPTIONS),
    improvementPlan: text(source.improvementPlan),
    contactEmail: text(source.contactEmail),
    contactPhone: text(source.contactPhone),
    feedbackUrl: text(source.feedbackUrl),
    responseTime: text(source.responseTime),
    enforcementBody: text(source.enforcementBody),
    enforcementContact: text(source.enforcementContact),
    preparedDate: toIsoDate(text(source.preparedDate)),
    reviewedDate: toIsoDate(text(source.reviewedDate)),
  }
  return { data, template: oneOf<StatementTemplate>(envelope.template, TEMPLATES, 'comprehensive') }
}

/** True when the user has entered nothing worth keeping. */
export function isStatementEmpty(data: StatementData): boolean {
  const empty = createEmptyStatementData()
  return (Object.keys(empty) as (keyof StatementData)[]).every((key) => {
    if (key === 'preparedDate' || key === 'regime' || key === 'wcagVersion' || key === 'wcagLevel') return true
    const value = data[key]
    if (Array.isArray(value)) return value.length === 0
    if (value === null) return true
    return typeof value === 'string' ? value.trim() === '' : false
  })
}

