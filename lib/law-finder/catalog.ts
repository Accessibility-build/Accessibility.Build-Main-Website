// What the law finder shows about each law, read from the site's data files.
//
// Server-side (and tests) only: this module imports the full data files, so the
// page builds the cards here and passes them to the client component as props.
//
// Nothing below restates a fact held in lib/data. Names, citations and
// penalties come from accessibility-laws.ts; the standard each law names comes
// from wcag-version-by-law.ts (or the law row where that file has no row);
// deadlines come from compliance-deadlines.ts. The only sentences written here
// are the enforcement lines for three laws that have no row in
// accessibility-laws.ts (SUPPLEMENTARY), each read in the law's own text on
// 28 December 2026, and the page links.
//
// No em or en dashes in any string.

import { accessibilityLaws, type AccessibilityLaw } from "@/lib/data/accessibility-laws"
import {
  DEADLINES_REVIEWED_ON,
  DEADLINE_STATUS_META,
  complianceDeadlines,
} from "@/lib/data/compliance-deadlines"
import eaaPenalties from "@/lib/data/eaa-penalties.json"
import { wcagVersionByLaw, type WcagVersionRow } from "@/lib/data/wcag-version-by-law"
import { ICS_FOOTER, buildCalendarHeader, buildEventBlock } from "./calendar"
import { HOW_READ, LAW_RULES, SUPPLEMENTARY_LAW_IDS, UNVERIFIED_LAW_IDS } from "./rules"
import type { DeadlineCard, FinderData, LawCard, StandardLine } from "./types"

const TRACKER = { href: "/research/accessibility-laws", label: "Accessibility laws tracker" }

/** Pages for laws that wcag-version-by-law.ts does not already link. */
const PAGE_LINKS: Record<string, { href: string; label: string }> = {
  "section-504": { href: "/guides/section-504-web-accessibility-deadline", label: "Section 504 deadline guide" },
  "new-york-nyshrl": { href: "/compliance/new-york", label: "New York accessibility laws" },
  "australia-dda": { href: "/compliance/australia", label: "Australia accessibility law" },
}

/** "2.1 AA (de facto)" becomes "WCAG 2.1 AA (de facto)"; other strings pass through. Same rule as wcag-version-by-law.ts. */
function withPrefix(version: string): string {
  return /^\d/.test(version) ? `WCAG ${version}` : version
}

const ENFORCEMENT_LABELS: Record<AccessibilityLaw["enforcement"][number], string> = {
  "private-lawsuit": "private lawsuits",
  government: "government enforcement",
  complaints: "complaints",
  regulatory: "a regulator",
}

export const REGION_LABELS: Record<string, string> = {
  "us-federal": "United States, federal",
  "us-state": "United States, states",
  eu: "European Union and EEA",
  uk: "United Kingdom",
  canada: "Canada",
  "asia-pacific": "Asia-Pacific",
  other: "Other",
}

export const REGION_ORDER = ["us-federal", "us-state", "eu", "uk", "canada", "asia-pacific", "other"]

/** A status caveat that the data row does not carry in a short form. */
const STATUS_NOTES: Record<string, string> = {
  // The wording of the status line on /compliance/india.
  "india-rpwd-ict": "Draft rules, not yet notified. The India page gives the date this was last checked.",
}

interface Supplementary {
  /** The law it is listed straight after. */
  after: string
  jurisdiction: string
  region: string
  citation: string
  /** Read in the law's own text on 28 December 2026. */
  penalty: string
  enforcement: string[]
}

const SUPPLEMENTARY: Record<(typeof SUPPLEMENTARY_LAW_IDS)[number], Supplementary> = {
  "eu-wad": {
    after: "eu-eaa",
    jurisdiction: "European Union",
    region: "eu",
    citation: "Directive (EU) 2016/2102",
    penalty:
      "The Directive sets no fine. Each Member State must provide an adequate and effective enforcement procedure, such as the possibility of contacting an ombudsman (Article 9(1)).",
    enforcement: ["complaints"],
  },
  "new-york-stl-103d": {
    after: "new-york-nyshrl",
    jurisdiction: "New York",
    region: "us-state",
    citation: "N.Y. State Technology Law 103-d",
    penalty:
      "The section sets no penalty. An agency that cannot comply must post a written progress report on its website and update it every year.",
    enforcement: [],
  },
  "california-gov-11546-7": {
    after: "california-unruh",
    jurisdiction: "California",
    region: "us-state",
    citation: "Cal. Gov. Code 11546.7",
    penalty:
      "The section sets no penalty. It requires a signed certification, posted on the agency's home page, that the website meets the standard.",
    enforcement: [],
  },
}

function wcagRow(id: string): WcagVersionRow | undefined {
  return wcagVersionByLaw.find((row) => row.id === id)
}

function standardFor(id: string, fallback: string): StandardLine {
  const row = wcagRow(id)
  return row ? { version: row.version, note: row.note } : { version: withPrefix(fallback), note: null }
}

function linkFor(id: string): { href: string; label: string } {
  return wcagRow(id)?.page ?? PAGE_LINKS[id] ?? TRACKER
}

function cardFromLaw(law: AccessibilityLaw): LawCard {
  const rule = LAW_RULES[law.id]
  const link = linkFor(law.id)
  const standardVariants: Record<string, StandardLine> = {}
  // The HHS rule names a standard; Section 504 itself does not.
  if (law.id === "section-504") {
    const hhs = wcagRow("section-504-hhs")
    if (hhs) standardVariants.hhs = { version: hhs.version, note: hhs.note }
  }
  // Section 504's own row in wcag-version-by-law.ts is the HHS rule, so the
  // statute's line comes from the law row.
  const standard: StandardLine =
    law.id === "section-504" ? { version: withPrefix(law.wcagVersion), note: null } : standardFor(law.id, law.wcagVersion)

  let penalty = law.penalties.description
  if (law.id === "eu-eaa") {
    const verified = eaaPenalties.states.filter((state) => state.routes.some((route) => route.status === "verified")).length
    penalty += ` Our EAA penalties register covers ${eaaPenalties.states.length} Member States, ${verified} of them with at least one route verified in national law.`
  }

  return {
    id: law.id,
    name: law.lawName,
    jurisdiction: law.jurisdiction,
    citation: law.citation,
    status: law.status,
    statusNote: STATUS_NOTES[law.id] ?? (law.status !== "active" && law.keyDateLabel ? law.keyDateLabel : null),
    kind: rule?.kind ?? "duty",
    standard,
    standardVariants,
    penalty,
    enforcement: law.enforcement.map((route) => ENFORCEMENT_LABELS[route]),
    href: link.href,
    hrefLabel: link.label,
    deadlineIds: [...(rule?.deadlineIds ?? [])],
    keyDate: law.keyDate && law.keyDateLabel ? { iso: law.keyDate, label: law.keyDateLabel } : null,
    region: law.region,
    unverified: UNVERIFIED_LAW_IDS.includes(law.id),
    keyDateMarksStart: rule?.keyDateMarksStart === true,
    basis: rule?.basis ?? "No rule written yet.",
    howRead: HOW_READ[law.id] ?? "Not read yet.",
  }
}

function cardFromSupplementary(id: (typeof SUPPLEMENTARY_LAW_IDS)[number]): LawCard {
  const row = wcagRow(id)
  if (!row) throw new Error(`law-finder: no row "${id}" in wcag-version-by-law.ts`)
  const extra = SUPPLEMENTARY[id]
  const link = row.page ?? TRACKER
  return {
    id,
    name: row.law,
    jurisdiction: extra.jurisdiction,
    citation: extra.citation,
    status: "active",
    statusNote: null,
    kind: "duty",
    standard: { version: row.version, note: row.note },
    standardVariants: {},
    penalty: extra.penalty,
    enforcement: extra.enforcement,
    href: link.href,
    hrefLabel: link.label,
    deadlineIds: [...LAW_RULES[id].deadlineIds],
    keyDate: null,
    region: extra.region,
    unverified: false,
    keyDateMarksStart: false,
    basis: LAW_RULES[id].basis,
    howRead: HOW_READ[id] ?? "Not read yet.",
  }
}

/**
 * Every law the finder covers: the data file's rows, grouped by region in
 * REGION_ORDER and otherwise in the data file's own order, with each
 * supplementary law straight after the law it sits beside.
 */
export function getLawCards(): LawCard[] {
  const regionIndex = (region: string) => {
    const i = REGION_ORDER.indexOf(region)
    return i === -1 ? REGION_ORDER.length : i
  }
  const cards = accessibilityLaws
    .map((law, index) => ({ card: cardFromLaw(law), index }))
    .sort((a, b) => regionIndex(a.card.region) - regionIndex(b.card.region) || a.index - b.index)
    .map((entry) => entry.card)
  for (const id of SUPPLEMENTARY_LAW_IDS) {
    const card = cardFromSupplementary(id)
    const index = cards.findIndex((c) => c.id === SUPPLEMENTARY[id].after)
    if (index === -1) cards.push(card)
    else cards.splice(index + 1, 0, card)
  }
  return cards
}

function deadlineCard(id: string): DeadlineCard {
  const row = complianceDeadlines.find((d) => d.id === id)
  if (!row) throw new Error(`law-finder: no deadline "${id}" in compliance-deadlines.ts`)
  return {
    id: row.id,
    date: row.date,
    title: row.title,
    appliesTo: row.appliesTo,
    requirement: row.requirement,
    statusLabel: DEADLINE_STATUS_META[row.status].label,
    challenged: Boolean(row.challenged),
    note: row.note ?? null,
    icsEvent: buildEventBlock(row),
  }
}

/** Everything the client component needs, in one serialisable object. */
export function getFinderData(): FinderData {
  const laws = getLawCards()
  const deadlines: Record<string, DeadlineCard> = {}
  for (const law of laws) {
    for (const id of law.deadlineIds) {
      if (!deadlines[id]) deadlines[id] = deadlineCard(id)
    }
  }
  return {
    laws,
    deadlines,
    icsHeader: buildCalendarHeader(),
    icsFooter: ICS_FOOTER,
    deadlinesReviewedOn: DEADLINES_REVIEWED_ON,
  }
}

/** Laws grouped by region for the "what this covers" list on the page. */
export function getLawsByRegion(): { region: string; label: string; laws: LawCard[] }[] {
  const cards = getLawCards()
  return REGION_ORDER.map((region) => ({
    region,
    label: REGION_LABELS[region] ?? region,
    laws: cards.filter((card) => card.region === region),
  })).filter((group) => group.laws.length > 0)
}
