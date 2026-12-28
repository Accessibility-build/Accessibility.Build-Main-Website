// Types for the Accessibility Law Finder (/tools/accessibility-law-finder).
//
// The finder asks about an organisation and sorts each law the site tracks
// into one of three groups. Nothing here is a legal fact: names, citations,
// standards, deadlines and penalties are read from lib/data at render time
// (see ./catalog.ts), and the applicability tests live in ./rules.ts.
//
// No em or en dashes in any string.

import type { EntityKind, PopulationAnswer } from "@/lib/title-ii/data"
import type { EaaCategoryId, EaaMicroAnswer } from "./eaa"

/**
 * Places the questionnaire asks about. "uk" is Great Britain (England, Scotland
 * and Wales) and "ni" is Northern Ireland: the Equality Act 2010 is the law of
 * the first and not of the second (s. 217). "other" is anywhere not listed.
 */
export type Place = "us" | "canada" | "uk" | "ni" | "eu" | "norway" | "india" | "australia" | "japan" | "israel" | "other"

/** US states that have a row in lib/data/accessibility-laws.ts. */
export type UsState =
  | "california"
  | "new-york"
  | "colorado"
  | "florida"
  | "illinois"
  | "texas"
  | "massachusetts"
  | "missouri"
  | "utah"
  | "georgia"
  | "pennsylvania"
  | "new-jersey"
  | "connecticut"
  | "hawaii"

export type Sector =
  | "education"
  | "healthcare"
  | "financial"
  | "telecom-broadcasting"
  | "transport"
  | "retail"
  | "technology"
  | "other"

export type YesNo = "yes" | "no"
export type YesNoUnsure = "yes" | "no" | "unsure"

/** Everything the questionnaire collects. null means "not answered". */
export interface Profile {
  orgType: "public" | "private" | null
  /** Offers goods or services to the general public or consumers, not only to other organisations. */
  servesPublic: YesNo | null
  sector: Sector | null
  /** Total employees. null when left blank. */
  employees: number | null
  /** Where it has offices, premises or staff. */
  established: Place[]
  /** Where its customers or users are. */
  serves: Place[]

  /* United States */
  /**
   * Public bodies with a US presence. "other" is a public body that is not part
   * of US federal, state or local government: foreign, international or tribal.
   */
  usPublicLevel: "federal" | "state-local" | "other" | null
  titleIiEntity: EntityKind | null
  /** Population answer for the Title II date. Also asked of a state, because two territories are under 50,000. */
  titleIiPopulation: PopulationAnswer | null
  /** State bodies in California or New York: which branch of state government. */
  usStateBranch: "executive" | "legislature-judiciary" | "other" | "unsure" | null
  /** Private entities in Title III's sense: premises in the US that are open to the public. */
  usPremises: YesNo | null
  /** Religious organisation, entity controlled by one, or private club not open to the public (42 U.S.C. 12187). */
  usExemptEntity: boolean
  /** States, from the list above, where it has offices, premises or staff, or is registered. */
  usStates: UsState[]
  /** "None of these states" was ticked. Without it an empty list means "not answered". */
  usStatesNone: boolean
  /** Customers or users in every state, or no limit on which states. */
  usNationwide: YesNo | null
  /** When not nationwide: the listed states where it has customers or users. */
  usCustomerStates: UsState[]
  /** When not nationwide: "None of these states" was ticked. */
  usCustomerStatesNone: boolean
  usFederalFunding: "hhs" | "other" | "none" | "unsure" | null
  /** Sells technology products or services to US federal agencies. */
  usFederalVendor: boolean
  /** Sells technology products or services to US state or local governments. */
  usStateLocalVendor: boolean
  /** "Neither" was ticked for the two supplier boxes. Without it, two empty boxes mean "not answered". */
  usVendorNone: boolean
  /** Provides calling, messaging or video conferencing services, or makes equipment or software for them. */
  usComms: YesNoUnsure | null
  /** Distributes online video programming shown on US television with captions, or makes video devices or software. */
  usVideo: YesNoUnsure | null

  /* European Union: products (Article 2(1)) and services to consumers (Article 2(2)) of Directive (EU) 2019/882. */
  eaaCategories: EaaCategoryId[]
  /** "None of these products" was ticked. Without it, no product tick means "not answered". */
  eaaProductsNone: boolean
  /** "None of these" was ticked for the services list. */
  eaaNone: boolean
  /** Provides services to consumers in the EU. Asked, never inferred. */
  eaaConsumers: YesNo | null
  eaaMicro: EaaMicroAnswer | null

  /* Canada */
  caFederallyRegulated: YesNoUnsure | null
  /** Employees in Ontario. null when left blank. */
  employeesOntario: number | null
  /** Public bodies with employees in Ontario: which kind, because the reporting cycle differs (O. Reg. 191/11, s. 86.1(3)). */
  ontarioPublicKind: "government" | "designated" | "unsure" | null
}

export const EMPTY_PROFILE: Profile = {
  orgType: null,
  servesPublic: null,
  sector: null,
  employees: null,
  established: [],
  serves: [],
  usPublicLevel: null,
  titleIiEntity: null,
  titleIiPopulation: null,
  usStateBranch: null,
  usPremises: null,
  usExemptEntity: false,
  usStates: [],
  usStatesNone: false,
  usNationwide: null,
  usCustomerStates: [],
  usCustomerStatesNone: false,
  usFederalFunding: null,
  usFederalVendor: false,
  usStateLocalVendor: false,
  usVendorNone: false,
  usComms: null,
  usVideo: null,
  eaaCategories: [],
  eaaProductsNone: false,
  eaaNone: false,
  eaaConsumers: null,
  eaaMicro: null,
  caFederallyRegulated: null,
  employeesOntario: null,
  ontarioPublicKind: null,
}

/** The only three verdicts the finder gives. */
export type Group = "likely" | "may" | "not"

export const GROUP_LABELS: Record<Group, string> = {
  likely: "Likely applies",
  may: "May apply, check this",
  not: "Does not appear to apply from your answers",
}

export const GROUP_ORDER: Group[] = ["likely", "may", "not"]

/** What a rule returns for one law. */
export interface Outcome {
  group: Group
  /** Stable id for the branch that fired. Tests and the facts ledger are keyed on it. */
  code: string
  /** One sentence tied to the answer that triggered the result. */
  reason: string
  /** An extra sentence where the law has a carve-out the answers touch. */
  note?: string
  /** Narrows the law's deadline rows to the ones that fit the answers. */
  deadlineIds?: string[]
  /** Picks an alternative standard line on the card (see catalog.ts). */
  standardKey?: string
}

export interface LawOutcome extends Outcome {
  lawId: string
}

/* ------------------------------------------------------------------ */
/* What the page passes to the client component                        */
/* ------------------------------------------------------------------ */

export interface StandardLine {
  /** What the law names, for example "WCAG 2.1 AA". */
  version: string
  /** How binding that is. */
  note: string | null
}

export interface LawCard {
  id: string
  name: string
  jurisdiction: string
  citation: string | null
  /** "active", "pending" and so on, from the data row. */
  status: string
  /** A caveat on the status, shown with it. */
  statusNote: string | null
  /** "duty" for laws that require accessibility, "protection" for the three state laws that protect defendants. */
  kind: "duty" | "protection"
  standard: StandardLine
  /** Alternative standard lines, picked by Outcome.standardKey. */
  standardVariants: Record<string, StandardLine>
  penalty: string
  /** Enforcement routes, as short labels. */
  enforcement: string[]
  href: string
  hrefLabel: string
  /** Deadline row ids from lib/data/compliance-deadlines.ts that belong to this law. */
  deadlineIds: string[]
  /** The law row's own key date, used when no deadline row is upcoming. */
  keyDate: { iso: string; label: string } | null
  region: string
  /**
   * True when the scope test could not be confirmed in a primary source. The
   * results then show only the reason and the link, never the tracker's
   * standard, deadline or penalty lines.
   */
  unverified: boolean
  /** The key date is the day the law started to apply, so it is shown once it has passed. */
  keyDateMarksStart: boolean
  /** The sections the rule rests on. */
  basis: string
  /** Where and how the law's text was read, for the page's list. */
  howRead: string
}

export interface DeadlineCard {
  id: string
  /** ISO date. */
  date: string
  title: string
  appliesTo: string
  requirement: string
  /** "Binding date", "Computed from cadence" and so on. */
  statusLabel: string
  challenged: boolean
  note: string | null
  /** The VEVENT block for this row, already folded, lines joined with CRLF. */
  icsEvent: string
}

export interface FinderData {
  laws: LawCard[]
  deadlines: Record<string, DeadlineCard>
  /** VCALENDAR header and footer lines for the browser-built file. */
  icsHeader: string
  icsFooter: string
  /** "11 November 2026" style dates from the data files. */
  deadlinesReviewedOn: string
}
