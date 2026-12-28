// The questionnaire behind the law finder: which steps to show, what each step
// needs before it can be left, and how answers to questions that are no longer
// asked are cleared. Pure, so it can be unit tested and shipped to the browser.
//
// A rule can only say "does not appear to apply" on an answer that was
// actually given, so every question a "not" can rest on is required here, and
// each tick list that can be left empty has its own "None of these" box.
//
// No em or en dashes in any string.

import { POPULATION_QUESTION } from "@/lib/title-ii/data"
import { splitEaaCategories } from "./eaa"
import { STATE_NAMES } from "./rules"
import type { Place, Profile, Sector, UsState } from "./types"

export type StepId = "organisation" | "places" | "us" | "eu" | "canada" | "result"

export const STEP_TITLES: Record<StepId, string> = {
  organisation: "About the organisation",
  places: "Where it is and who it serves",
  us: "United States",
  eu: "European Union",
  canada: "Canada",
  result: "Your results",
}

export const PLACE_OPTIONS: { value: Place; label: string }[] = [
  { value: "us", label: "United States" },
  { value: "canada", label: "Canada" },
  { value: "uk", label: "Great Britain (England, Scotland or Wales)" },
  { value: "ni", label: "Northern Ireland" },
  { value: "eu", label: "European Union (any member state)" },
  { value: "norway", label: "Norway" },
  { value: "india", label: "India" },
  { value: "australia", label: "Australia" },
  { value: "japan", label: "Japan" },
  { value: "israel", label: "Israel" },
  { value: "other", label: "Somewhere else" },
]

export const SECTOR_OPTIONS: { value: Sector; label: string }[] = [
  { value: "education", label: "Education" },
  { value: "healthcare", label: "Healthcare" },
  { value: "financial", label: "Banking, insurance or other financial services" },
  { value: "telecom-broadcasting", label: "Telecommunications or broadcasting" },
  { value: "transport", label: "Passenger or goods transport" },
  { value: "retail", label: "Retail, e-commerce, hospitality or leisure" },
  { value: "technology", label: "Software or technology" },
  { value: "other", label: "Something else" },
]

/** The states that have a law in the data file, in alphabetical order. */
export const STATE_OPTIONS: { value: UsState; label: string }[] = (Object.keys(STATE_NAMES) as UsState[])
  .map((value) => ({ value, label: STATE_NAMES[value] }))
  .sort((a, b) => a.label.localeCompare(b.label))

const has = (list: readonly Place[], place: Place) => list.includes(place)
const nexus = (p: Profile, place: Place) => has(p.established, place) || has(p.serves, place)

export function stepsFor(p: Profile): StepId[] {
  const steps: StepId[] = ["organisation", "places"]
  if (nexus(p, "us")) steps.push("us")
  // Products count whoever buys them (Article 2(1) of Directive (EU) 2019/882),
  // so the EU step is shown to anyone with offices or customers in the EU.
  if (nexus(p, "eu")) steps.push("eu")
  if (nexus(p, "canada")) steps.push("canada")
  steps.push("result")
  return steps
}

/** Which questions the United States step shows for these answers. */
export function usQuestions(p: Profile) {
  const inUs = has(p.established, "us")
  const servesUs = has(p.serves, "us")
  const isPublic = p.orgType === "public"
  const isPrivate = p.orgType === "private"
  const stateLocal = isPublic && inUs && p.usPublicLevel === "state-local"
  // A public body that is not part of US government is a "private entity" for
  // ADA Title III (42 U.S.C. 12181(6)), so it gets the same questions.
  const otherPublic = isPublic && (!inUs || p.usPublicLevel === "other")
  const titleIiiEntity = isPrivate || otherPublic
  const customers = titleIiiEntity && servesUs
  return {
    publicLevel: isPublic && inUs,
    entity: stateLocal,
    population: stateLocal && p.titleIiEntity !== null && (p.titleIiEntity === "state" || Boolean(POPULATION_QUESTION[p.titleIiEntity])),
    states: inUs,
    stateBranch: stateLocal && p.titleIiEntity === "state" && (p.usStates.includes("california") || p.usStates.includes("new-york")),
    premises: titleIiiEntity && inUs,
    exempt: isPrivate,
    customers,
    customerStates: customers && p.usNationwide === "no",
    funding: true,
    vendor: titleIiiEntity,
    comms: true,
    video: true,
  }
}

/** Which questions the European Union step shows for these answers. */
export function euQuestions(p: Profile) {
  const { services } = splitEaaCategories(p.eaaCategories)
  const consumers = p.eaaConsumers === "yes"
  return {
    products: true,
    consumers: true,
    services: consumers,
    micro: consumers && services.length > 0,
  }
}

/** Which questions the Canada step shows for these answers. */
export function canadaQuestions(p: Profile) {
  const inCanada = has(p.established, "canada")
  return {
    federal: true,
    ontarioEmployees: inCanada,
    ontarioPublicKind: inCanada && p.orgType === "public",
  }
}

export interface FieldError {
  /** The id of the fieldset or input the message belongs to. */
  field: string
  message: string
}

/** What must be answered before a step can be left. Optional questions are not listed. */
export function validateStep(step: StepId, p: Profile): FieldError[] {
  const errors: FieldError[] = []
  const need = (ok: boolean, field: string, message: string) => {
    if (!ok) errors.push({ field, message })
  }
  switch (step) {
    case "organisation":
      need(p.orgType !== null, "org-type", "Choose what kind of organisation it is.")
      need(p.servesPublic !== null, "serves-public", "Choose who you offer goods or services to.")
      need(p.sector !== null, "sector", "Choose the sector that fits best.")
      break
    case "places":
      need(p.established.length > 0, "established", "Tick at least one place where the organisation has offices, premises or staff.")
      need(p.serves.length > 0, "serves", "Tick at least one place where its customers or users are.")
      break
    case "us": {
      const q = usQuestions(p)
      if (q.publicLevel) need(p.usPublicLevel !== null, "us-public-level", "Choose which part of government you belong to.")
      if (q.entity) need(p.titleIiEntity !== null, "us-entity", "Choose the kind of public body you are.")
      if (q.population) need(p.titleIiPopulation !== null, "us-population", "Choose a population answer.")
      if (q.states) need(p.usStates.length > 0 || p.usStatesNone, "us-states", "Tick the states you are in, or tick None of these states.")
      if (q.stateBranch) need(p.usStateBranch !== null, "us-state-branch", "Choose which branch of state government you are part of.")
      if (q.premises) need(p.usPremises !== null, "us-premises", "Say whether you have premises open to the public in the US.")
      if (q.customers) need(p.usNationwide !== null, "us-nationwide", "Say whether you have customers or users across the US.")
      if (q.customerStates) {
        need(p.usCustomerStates.length > 0 || p.usCustomerStatesNone, "us-customer-states", "Tick the states where you have customers or users, or tick None of these states.")
      }
      need(p.usFederalFunding !== null, "us-funding", "Choose an answer about US federal financial assistance.")
      if (q.vendor) {
        need(p.usFederalVendor || p.usStateLocalVendor || p.usVendorNone, "us-vendor", "Tick who you sell technology to, or tick Neither.")
      }
      need(p.usComms !== null, "us-comms", "Choose an answer about communications services.")
      need(p.usVideo !== null, "us-video", "Choose an answer about video programming and devices.")
      break
    }
    case "eu": {
      const q = euQuestions(p)
      const { products, services } = splitEaaCategories(p.eaaCategories)
      need(products.length > 0 || p.eaaProductsNone, "eaa-products", "Tick the products you deal in, or tick None of these products.")
      need(p.eaaConsumers !== null, "eaa-consumers", "Say whether you provide services to consumers in the EU.")
      if (q.services) need(services.length > 0 || p.eaaNone, "eaa-services", "Tick the services you provide, or tick None of these.")
      if (q.micro) need(p.eaaMicro !== null, "eaa-micro", "Say whether you are a microenterprise.")
      break
    }
    case "canada":
      need(p.caFederallyRegulated !== null, "ca-federal", "Say whether you are federally regulated in Canada.")
      break
    case "result":
      break
  }
  return errors
}

/**
 * Clears answers to questions that the current answers no longer ask, so a
 * stale answer from an earlier pass can never decide a result.
 */
export function normaliseProfile(p: Profile): Profile {
  const next: Profile = { ...p }
  if (!nexus(next, "us")) {
    next.usFederalFunding = null
    next.usComms = null
    next.usVideo = null
    next.usExemptEntity = false
  }
  let q = usQuestions(next)
  if (!q.publicLevel) next.usPublicLevel = null
  q = usQuestions(next)
  if (!q.entity) next.titleIiEntity = null
  q = usQuestions(next)
  if (!q.population) next.titleIiPopulation = null
  if (!q.states) {
    next.usStates = []
    next.usStatesNone = false
  } else if (next.usStates.length > 0) {
    next.usStatesNone = false
  }
  q = usQuestions(next)
  if (!q.stateBranch) next.usStateBranch = null
  if (!q.premises) next.usPremises = null
  if (!q.exempt) next.usExemptEntity = false
  if (!q.customers) next.usNationwide = null
  q = usQuestions(next)
  if (!q.customerStates) {
    next.usCustomerStates = []
    next.usCustomerStatesNone = false
  } else if (next.usCustomerStates.length > 0) {
    next.usCustomerStatesNone = false
  }
  if (!q.vendor || !nexus(next, "us")) {
    next.usFederalVendor = false
    next.usStateLocalVendor = false
    next.usVendorNone = false
  } else if (next.usFederalVendor || next.usStateLocalVendor) {
    next.usVendorNone = false
  }

  if (!nexus(next, "eu")) {
    next.eaaCategories = []
    next.eaaProductsNone = false
    next.eaaNone = false
    next.eaaConsumers = null
    next.eaaMicro = null
  } else {
    const { products, services } = splitEaaCategories(next.eaaCategories)
    if (products.length > 0) next.eaaProductsNone = false
    if (next.eaaConsumers !== "yes") {
      // Services are asked only of those who serve consumers in the EU.
      next.eaaCategories = products
      next.eaaNone = false
      next.eaaMicro = null
    } else if (services.length > 0) {
      next.eaaNone = false
    } else {
      next.eaaMicro = null
    }
  }

  if (!nexus(next, "canada")) next.caFederallyRegulated = null
  const c = canadaQuestions(next)
  if (!c.ontarioEmployees || !nexus(next, "canada")) next.employeesOntario = null
  if (!c.ontarioPublicKind || !nexus(next, "canada")) next.ontarioPublicKind = null
  return next
}

/** "" is "not answered"; otherwise a whole number of zero or more, or an error. */
export function parseCount(text: string): { value: number | null; error: string | null } {
  const trimmed = text.trim().replace(/,/g, "")
  if (trimmed === "") return { value: null, error: null }
  if (!/^\d{1,9}$/.test(trimmed)) return { value: null, error: "Enter a whole number, for example 49, or leave it blank." }
  return { value: Number(trimmed), error: null }
}
