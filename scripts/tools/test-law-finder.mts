/**
 * Accessibility Law Finder: the rules must put each law in the group its own
 * text supports, must never guess, and must never say "does not appear to
 * apply" on a question that was not answered.
 *
 * Run: npx tsx --tsconfig tsconfig.json scripts/tools/test-law-finder.mts
 *
 * Pure logic only. No network, no database, no browser. Assertions compare
 * primitives (strings, numbers, booleans) so a failure prints a short diff.
 *
 * Every expected row below is traceable to the facts ledger for the tool
 * (law-finder.md, 28 December 2026): the branch code names the rule, and the
 * rule's `basis` names the sections the ledger quotes.
 *
 * CHECKER_CASES are the 38 profiles of the independent fact-check of
 * 28 December 2026, each with the expectation the primary text supports. Where
 * the corrected questionnaire asks something the original profile did not
 * answer, the answer is added and the comment says so.
 */

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { accessibilityLaws } from "../../lib/data/accessibility-laws.ts"
import { DEADLINES_REVIEWED_ISO, complianceDeadlines } from "../../lib/data/compliance-deadlines.ts"
import { wcagVersionByLaw } from "../../lib/data/wcag-version-by-law.ts"
import { buildCalendarHeader, buildEventBlock, ICS_FOOTER } from "../../lib/law-finder/calendar.ts"
import { getFinderData, getLawCards, getLawsByRegion } from "../../lib/law-finder/catalog.ts"
import { EAA_CATEGORIES, EAA_PRODUCTS, EAA_SERVICES, splitEaaCategories, type EaaCategoryId } from "../../lib/law-finder/eaa.ts"
import { canadaQuestions, euQuestions, normaliseProfile, parseCount, stepsFor, usQuestions, validateStep } from "../../lib/law-finder/questions.ts"
import {
  NEXT_DATE_CAVEAT,
  NEXT_DATE_LABEL,
  PAST_DATE_LABEL,
  buildCalendarFile,
  buildResults,
  buildSummaryText,
  calendarDeadlines,
  formatDate,
} from "../../lib/law-finder/results.ts"
import {
  ARCHIVE_ONLY_LAW_IDS,
  COURTESY_COPY_LAW_IDS,
  FALLBACK_REASON,
  HOW_READ,
  LAW_RULES,
  SUPPLEMENTARY_LAW_IDS,
  UNVERIFIED_LAW_IDS,
  evaluateLaw,
  evaluateProfile,
} from "../../lib/law-finder/rules.ts"
import { EMPTY_PROFILE, type Group, type Profile } from "../../lib/law-finder/types.ts"

const TODAY = "2026-12-28"
let checks = 0
const ok = (value: boolean, message: string) => {
  checks += 1
  assert.equal(value, true, message)
}
const same = (actual: string | number | boolean | null | undefined, expected: string | number | boolean | null | undefined, message: string) => {
  checks += 1
  assert.equal(actual, expected, message)
}

const data = getFinderData()
const LAW_IDS = data.laws.map((law) => law.id)

/* ------------------------------------------------------------------ */
/* 1. The rule set covers the data files                               */
/* ------------------------------------------------------------------ */

for (const law of accessibilityLaws) {
  ok(Boolean(LAW_RULES[law.id]), `accessibility-laws.ts row "${law.id}" has no rule in lib/law-finder/rules.ts`)
}
for (const id of SUPPLEMENTARY_LAW_IDS) {
  ok(Boolean(LAW_RULES[id]), `supplementary law "${id}" has no rule`)
  ok(wcagVersionByLaw.some((row) => row.id === id), `supplementary law "${id}" has no row in wcag-version-by-law.ts`)
  ok(!accessibilityLaws.some((law) => law.id === id), `"${id}" now has a row in accessibility-laws.ts: drop it from SUPPLEMENTARY_LAW_IDS`)
}
same(LAW_IDS.length, accessibilityLaws.length + SUPPLEMENTARY_LAW_IDS.length, "one card per law, no more")
same(new Set(LAW_IDS).size, LAW_IDS.length, "law ids are unique")
for (const id of Object.keys(LAW_RULES)) {
  ok(LAW_IDS.includes(id), `rule "${id}" has no law card: the data row was renamed or removed`)
}
for (const [id, rule] of Object.entries(LAW_RULES)) {
  for (const deadlineId of rule.deadlineIds) {
    ok(complianceDeadlines.some((d) => d.id === deadlineId), `rule "${id}" names deadline "${deadlineId}", which is not in compliance-deadlines.ts`)
    ok(Boolean(data.deadlines[deadlineId]), `deadline "${deadlineId}" was not passed to the page`)
  }
  ok(rule.basis.length > 0, `rule "${id}" has no basis line`)
  ok(Boolean(HOW_READ[id]), `rule "${id}" has no sentence on how its law was read`)
  ok(!/[\u2013\u2014]/.test(HOW_READ[id] ?? ""), `${id}: no em or en dash in the how-read sentence`)
}
same(getLawsByRegion().reduce((n, g) => n + g.laws.length, 0), LAW_IDS.length, "every law appears once in the by-region list")

// Cards carry the data file's own strings, not copies.
for (const law of accessibilityLaws) {
  const card = data.laws.find((c) => c.id === law.id)!
  same(card.name, law.lawName, `${law.id}: name comes from the data row`)
  same(card.citation, law.citation, `${law.id}: citation comes from the data row`)
  ok(card.penalty.startsWith(law.penalties.description), `${law.id}: penalty text comes from the data row`)
  ok(card.href.startsWith("/"), `${law.id}: links to a page on this site`)
}
same(data.laws.find((c) => c.id === "section-504")!.standardVariants.hhs?.version, wcagVersionByLaw.find((r) => r.id === "section-504-hhs")!.version, "HHS standard comes from wcag-version-by-law.ts")

// A law with no rule is never guessed.
{
  const unknown = evaluateLaw("some-new-law", EMPTY_PROFILE)
  same(unknown.group, "may", "a law with no rule goes to May apply")
  ok(unknown.reason.includes(FALLBACK_REASON), "and says why")
}

// What the page says about how each law was read matches the lists it counts from.
same(UNVERIFIED_LAW_IDS.join(","), "hawaii-act-257,japan-jis,israel-is5568", "the laws using the fallback rule")
for (const id of UNVERIFIED_LAW_IDS) {
  ok(HOW_READ[id].startsWith("Not read."), `${id}: the page says it was not read`)
  ok(data.laws.find((c) => c.id === id)!.unverified, `${id}: card is flagged so no standard or penalty is shown`)
}
for (const id of ARCHIVE_ONLY_LAW_IDS) ok(/Internet Archive capture/.test(HOW_READ[id]) && !/read live/.test(HOW_READ[id]), `${id}: the page says it was read in an archive capture`)
for (const id of COURTESY_COPY_LAW_IDS) ok(/courtesy copy/.test(HOW_READ[id]) && /not the official text/.test(HOW_READ[id]), `${id}: the page says it was read in a courtesy copy`)
for (const id of LAW_IDS) {
  if (UNVERIFIED_LAW_IDS.includes(id) || ARCHIVE_ONLY_LAW_IDS.includes(id) || COURTESY_COPY_LAW_IDS.includes(id)) continue
  ok(/read live/.test(HOW_READ[id]), `${id}: every other law was read on the official site, and the page says so`)
}
ok(/Public Act 104-0744/.test(HOW_READ.illinois) && /does not take that subsection into account/.test(HOW_READ.illinois), "Illinois: the 2026 amendment is disclosed")
ok(/New York City Human Rights Law was not read/.test(HOW_READ["new-york-nyshrl"]), "New York: the city law is disclosed as not read")

/* ------------------------------------------------------------------ */
/* 2. Organisation profiles                                            */
/* ------------------------------------------------------------------ */

type Expected = Record<string, string>

interface Case {
  name: string
  profile: Partial<Profile>
  likely?: Expected
  may?: Expected
  /** Branch codes to check among the laws that must not apply. */
  not?: Expected
  /** Law id to the deadline row id expected first, or null for "no row shown". */
  nextDeadline?: Record<string, string | null>
}

const US_PRIVATE: Partial<Profile> = {
  orgType: "private",
  servesPublic: "yes",
  established: ["us"],
  serves: ["us"],
  usPremises: "yes",
  usStatesNone: true,
  usNationwide: "no",
  usCustomerStatesNone: true,
  usFederalFunding: "none",
  usVendorNone: true,
  usComms: "no",
  usVideo: "no",
}

const US_PUBLIC_LOCAL: Partial<Profile> = {
  orgType: "public",
  servesPublic: "yes",
  established: ["us"],
  serves: ["us"],
  usPublicLevel: "state-local",
  usStatesNone: true,
  usFederalFunding: "none",
  usComms: "no",
  usVideo: "no",
}

const EU_PRIVATE: Partial<Profile> = { orgType: "private", servesPublic: "yes", established: ["eu"], serves: ["eu"], eaaProductsNone: true }
const CA_PRIVATE: Partial<Profile> = { orgType: "private", servesPublic: "yes", established: ["canada"], serves: ["canada"] }

const OUT_OF_STATE_STATUTES: Expected = {
  "california-unruh": "unruh.out-of-state",
  "new-york-nyshrl": "new-york.out-of-state",
  florida: "florida.out-of-state",
  illinois: "illinois.out-of-state",
  texas: "texas.out-of-state",
  massachusetts: "massachusetts.out-of-state",
  pennsylvania: "pennsylvania.out-of-state",
  "new-jersey": "new-jersey.out-of-state",
  connecticut: "connecticut.out-of-state",
  "hawaii-act-257": "hawaii.unverified-out-of-state",
}

const without = (map: Expected, ...ids: string[]): Expected => Object.fromEntries(Object.entries(map).filter(([id]) => !ids.includes(id)))

const CASES: Case[] = [
  {
    // Directive (EU) 2019/882, Articles 3(23) and 4(5).
    name: "EU microenterprise service provider (online shop, 6 staff)",
    profile: { ...EU_PRIVATE, employees: 6, eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "yes" },
    not: { "eu-eaa": "eaa.micro-exempt", "eu-wad": "wad.private", "ada-title-iii": "us.no-nexus" },
  },
  {
    // Article 2(2)(f); the Article 32 row is about service providers.
    name: "EU online retailer with 50 staff",
    profile: { ...EU_PRIVATE, employees: 50, eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "no" },
    likely: { "eu-eaa": "eaa.in-scope" },
    nextDeadline: { "eu-eaa": "eu-eaa-transition-end" },
  },
  {
    // Article 2(1)(a); Article 4(5) exempts services only; no service-provider row for a product maker.
    name: "EU microenterprise that sells consumer hardware",
    profile: { ...EU_PRIVATE, employees: 4, eaaConsumers: "no", eaaCategories: ["hardware"] },
    likely: { "eu-eaa": "eaa.products" },
    nextDeadline: { "eu-eaa": null },
  },
  {
    // Article 2(2): services "provided to consumers".
    name: "EU business that provides services only to other businesses",
    profile: { ...EU_PRIVATE, servesPublic: "no", employees: 30, eaaConsumers: "no" },
    not: { "eu-eaa": "eaa.no-eu-consumers" },
  },
  {
    // 42 U.S.C. 12131(1); 28 CFR 35.200(b)(2).
    name: "US city of 30,000 people",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "local", titleIiPopulation: "small" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    not: { "ada-title-iii": "title-iii.us-public-entity", "section-508": "section-508.not-federal", "section-504": "section-504.no-federal-funding", cvaa: "cvaa.neither" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-small" },
  },
  {
    // 28 CFR 35.200(b)(1); C.R.S. 24-34-802(1)(b); 45 CFR 84.84(b)(1).
    name: "Colorado county of 120,000 people that receives HHS funds",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "local", titleIiPopulation: "large", usStates: ["colorado"], usFederalFunding: "hhs", employees: 900 },
    likely: { "ada-title-ii": "title-ii.state-local", "colorado-hb21-1110": "colorado.public-entity", "section-504": "section-504.hhs-recipient" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-large", "section-504": "us-hhs-504-large" },
  },
  {
    // 29 U.S.C. 794d(a)(1)(A); 29 U.S.C. 794(a); DOJ Title III manual III-1.1000.
    name: "US federal agency",
    profile: { orgType: "public", servesPublic: "yes", established: ["us"], serves: ["us"], usPublicLevel: "federal", usStatesNone: true, usFederalFunding: "none", usComms: "no", usVideo: "no" },
    likely: { "section-508": "section-508.federal", "section-504": "section-504.federal" },
    not: { "ada-title-ii": "title-ii.federal", "ada-title-iii": "title-iii.federal" },
  },
  {
    // Cal. Gov. Code 11546.1(e)(2), 11546.7(a); Civ. Code 51(b) is about business establishments.
    name: "California executive branch department",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["california"], usStateBranch: "executive", usFederalFunding: "other" },
    likely: { "ada-title-ii": "title-ii.state-local", "california-gov-11546-7": "ca-gov-11546-7.state-entity", "section-504": "section-504.recipient" },
    may: { "california-unruh": "unruh.public-body-unclear" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-large", "california-gov-11546-7": "ca-gov-11546-7-cert-2027" },
  },
  {
    // N.Y. State Technology Law 101(4), 103-d; Exec. Law 292(9).
    name: "New York executive branch agency",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["new-york"], usStateBranch: "executive" },
    likely: { "ada-title-ii": "title-ii.state-local", "new-york-stl-103d": "ny-stl-103d.state-agency" },
    may: { "new-york-nyshrl": "new-york.public-body" },
    nextDeadline: { "new-york-stl-103d": "ny-stl-103d" },
  },
  {
    // 101(4): "Such term shall not include the legislature or judiciary." An explicit answer, so "not".
    name: "New York court that says it is part of the judiciary",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["new-york"], usStateBranch: "legislature-judiciary" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    may: { "new-york-nyshrl": "new-york.public-body" },
    not: { "new-york-stl-103d": "ny-stl-103d.legislature-or-judiciary" },
  },
  {
    // 11546.1(e)(2): "an entity within the executive branch that is under the direct authority of the Governor".
    name: "California court that says it is part of the judiciary",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["california"], usStateBranch: "legislature-judiciary" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    may: { "california-unruh": "unruh.public-body-unclear" },
    not: { "california-gov-11546-7": "ca-gov-11546-7.legislature-or-judiciary" },
  },
  {
    // 103-d covers state agencies only.
    name: "New York town",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "local", titleIiPopulation: "small", usStates: ["new-york"] },
    likely: { "ada-title-ii": "title-ii.state-local" },
    may: { "new-york-nyshrl": "new-york.public-body" },
    not: { "new-york-stl-103d": "ny-stl-103d.local-body" },
  },
  {
    // 45 CFR 84.2(a), 84.84(b)(1); 42 U.S.C. 12181(7)(F); Tex. Hum. Res. Code 121.002(5).
    name: "US private hospital in Texas that receives HHS funds",
    profile: { ...US_PRIVATE, sector: "healthcare", employees: 800, usStates: ["texas"], usFederalFunding: "hhs" },
    likely: { "ada-title-iii": "title-iii.premises", "section-504": "section-504.hhs-recipient" },
    may: { texas: "texas.established" },
    nextDeadline: { "section-504": "us-hhs-504-large" },
  },
  {
    // 45 CFR 84.84(b)(2).
    name: "US clinic with 9 staff that receives HHS funds",
    profile: { ...US_PRIVATE, sector: "healthcare", employees: 9, usFederalFunding: "hhs" },
    likely: { "ada-title-iii": "title-iii.premises", "section-504": "section-504.hhs-recipient" },
    nextDeadline: { "section-504": "us-hhs-504-small" },
  },
  {
    // 42 U.S.C. 12181(7)(E); 775 ILCS 5/5-101(A)(5). No EU link at all.
    name: "US-only private retailer in Illinois with no EU customers",
    profile: { ...US_PRIVATE, sector: "retail", employees: 25, usStates: ["illinois"], usCustomerStates: ["illinois"], usCustomerStatesNone: false },
    likely: { "ada-title-iii": "title-iii.premises" },
    may: { illinois: "illinois.established" },
    not: { "eu-eaa": "eu.no-nexus", "california-unruh": "unruh.not-in-state", "uk-equality-act": "uk.no-nexus", "colorado-hb21-1110": "colorado.private" },
  },
  {
    // Civ. Code 51(b) and (f); state statutes reach out-of-state sellers only through case law.
    name: "US online and high street retailer based in California with customers in every state",
    profile: { ...US_PRIVATE, sector: "retail", employees: 300, usStates: ["california"], usNationwide: "yes" },
    likely: { "ada-title-iii": "title-iii.premises", "california-unruh": "unruh.ada-violation" },
    may: without(OUT_OF_STATE_STATUTES, "california-unruh"),
    not: { "missouri-sb907": "missouri.not-resident", "colorado-hb21-1110": "colorado.private" },
  },
  {
    // 48 CFR 39.203(a); 45 CFR 84.10 (a procurement contract is not financial assistance).
    name: "SaaS vendor selling to US federal agencies, no public premises",
    profile: { ...US_PRIVATE, sector: "technology", servesPublic: "no", employees: 120, usPremises: "no", usFederalVendor: true },
    may: { "section-508": "section-508.vendor", "ada-title-iii": "title-iii.no-premises" },
    not: { "section-504": "section-504.no-federal-funding", "ada-title-ii": "title-ii.private", "colorado-hb21-1110": "colorado.private" },
  },
  {
    // 28 CFR 35.200(a); C.R.S. 24-85-104(5).
    name: "Software supplier to US state and local governments",
    profile: { ...US_PRIVATE, sector: "technology", servesPublic: "no", usPremises: "no", usStateLocalVendor: true },
    may: { "ada-title-ii": "title-ii.vendor", "ada-title-iii": "title-iii.no-premises", "colorado-hb21-1110": "colorado.contractor" },
  },
  {
    // 42 U.S.C. 12187.
    name: "US church with a public building",
    profile: { ...US_PRIVATE, usExemptEntity: true },
    not: { "ada-title-iii": "title-iii.exempt" },
  },
  {
    // Civ. Code 51(b); no premises, so Title III and Unruh stay at "may".
    name: "Online-only business established in California",
    profile: { ...US_PRIVATE, usPremises: "no", usStates: ["california"] },
    may: { "ada-title-iii": "title-iii.no-premises", "california-unruh": "unruh.business-establishment" },
  },
  {
    // 47 U.S.C. 153(1), 617(b).
    name: "US VoIP and messaging provider",
    profile: { ...US_PRIVATE, sector: "telecom-broadcasting", usPremises: "no", usComms: "yes" },
    likely: { cvaa: "cvaa.communications" },
    may: { "ada-title-iii": "title-iii.no-premises" },
  },
  {
    // RSMo 537.1250.1(2)(b) (registration); Utah Code 78B-3-1301(10)(b) (principal place of business or
    // registered office); O.C.G.A. 51-1-58(a) (undefined term). None of those is asked, so "may".
    name: "Business with offices in Missouri, Utah and Georgia",
    profile: { ...US_PRIVATE, usStates: ["missouri", "utah", "georgia"] },
    likely: { "ada-title-iii": "title-iii.premises" },
    may: { "missouri-sb907": "missouri.registered-entity", "utah-sb68": "utah.business-in-state", "georgia-hb1470": "georgia.in-state" },
  },
  {
    // RSMo 537.1250.1(2)(b): "the state of Missouri or any political subdivision thereof".
    name: "Missouri city",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "local", titleIiPopulation: "large", usStates: ["missouri"] },
    likely: { "ada-title-ii": "title-ii.state-local", "missouri-sb907": "missouri.public-body" },
  },
  {
    // Hawaii Act 257 could not be read in a primary source: fallback.
    name: "Hotel in Hawaii",
    profile: { ...US_PRIVATE, usStates: ["hawaii"] },
    likely: { "ada-title-iii": "title-iii.premises" },
    may: { "hawaii-act-257": "hawaii.unverified" },
  },
  {
    // O. Reg. 191/11, ss. 2, 86.1(1)(b), 86.1(3)4.
    name: "Ontario company with 49 employees",
    profile: { ...CA_PRIVATE, employees: 49, caFederallyRegulated: "no", employeesOntario: 49 },
    likely: { "canada-aoda": "aoda.small-organization-reports" },
    not: { "canada-aca": "aca.not-federally-regulated" },
    nextDeadline: { "canada-aoda": "on-aoda-report-business-2026" },
  },
  {
    // O. Reg. 191/11, ss. 2 and 14(2): large organization.
    name: "Ontario company with 50 employees",
    profile: { ...CA_PRIVATE, employees: 50, caFederallyRegulated: "no", employeesOntario: 50 },
    likely: { "canada-aoda": "aoda.large-organization" },
    not: { "canada-aca": "aca.not-federally-regulated" },
    nextDeadline: { "canada-aoda": "on-aoda-report-business-2026" },
  },
  {
    // s. 86.1(1)(a): fewer than 20 are exempt from filing.
    name: "Ontario company with 19 employees",
    profile: { ...CA_PRIVATE, employees: 19, caFederallyRegulated: "no", employeesOntario: 19 },
    likely: { "canada-aoda": "aoda.small-organization" },
    nextDeadline: { "canada-aoda": null },
  },
  {
    // O. Reg. 191/11, s. 1(3): at least one employee in Ontario.
    name: "Quebec company with no employees in Ontario",
    profile: { ...CA_PRIVATE, employees: 200, caFederallyRegulated: "no", employeesOntario: 0 },
    not: { "canada-aoda": "aoda.no-ontario-employees", "canada-aca": "aca.not-federally-regulated" },
  },
  {
    // Regulations s. 3 (fewer than 10).
    name: "Federally regulated courier with 6 employees",
    profile: { ...CA_PRIVATE, employees: 6, caFederallyRegulated: "yes", employeesOntario: 0 },
    may: { "canada-aca": "aca.business-under-10" },
  },
  {
    // ACA s. 7(1)(a) to (d).
    name: "Canadian federal department",
    profile: { orgType: "public", servesPublic: "yes", employees: 3000, established: ["canada"], serves: ["canada"], caFederallyRegulated: "yes", employeesOntario: 0 },
    likely: { "canada-aca": "aca.federal-public-sector" },
    nextDeadline: { "canada-aca": "ca-acr-ict-wave-1" },
  },
  {
    // O. Reg. 191/11, ss. 2, 14(2), 86.1(3)2.
    name: "Ontario municipality",
    profile: { orgType: "public", servesPublic: "yes", employees: 700, established: ["canada"], serves: ["canada"], caFederallyRegulated: "no", employeesOntario: 700, ontarioPublicKind: "designated" },
    likely: { "canada-aoda": "aoda.public-sector" },
    nextDeadline: { "canada-aoda": "on-aoda-report-public-2027" },
  },
  {
    // SI 2018/952, regs. 3 and 4(1).
    name: "British local council",
    profile: { orgType: "public", servesPublic: "yes", employees: 1200, established: ["uk"], serves: ["uk"] },
    likely: { "uk-equality-act": "uk.public-sector-body" },
    not: { "eu-wad": "wad.not-established", "eu-eaa": "eu.no-nexus" },
  },
  {
    // SI 2018/952, reg. 12(3)(b): the Regulations work through the 1995 Act in Northern Ireland.
    name: "Northern Ireland council",
    profile: { orgType: "public", servesPublic: "yes", employees: 600, established: ["ni"], serves: ["ni"] },
    likely: { "uk-equality-act": "uk.ni-public-sector-body" },
  },
  {
    name: "British software firm that sells only to businesses",
    profile: { orgType: "private", servesPublic: "no", employees: 12, established: ["uk"], serves: ["uk"] },
    may: { "uk-equality-act": "uk.business-customers-only" },
  },
  {
    // EAA applies by where consumers are; US state laws and Title III reach a web-only seller only through case law.
    name: "British online retailer that also sells to EU and US consumers",
    profile: {
      orgType: "private",
      servesPublic: "yes",
      employees: 80,
      established: ["uk"],
      serves: ["uk", "eu", "us"],
      eaaConsumers: "yes",
      eaaCategories: ["ecommerce"],
      eaaMicro: "no",
      eaaProductsNone: true,
      usNationwide: "yes",
      usFederalFunding: "none",
      usVendorNone: true,
      usComms: "no",
      usVideo: "no",
    },
    likely: { "uk-equality-act": "uk.service-provider", "eu-eaa": "eaa.in-scope" },
    may: { "ada-title-iii": "title-iii.no-premises", ...OUT_OF_STATE_STATUTES },
  },
  {
    // Directive (EU) 2016/2102, Articles 1(2), 3(1).
    name: "EU city council",
    profile: { orgType: "public", servesPublic: "yes", sector: "other", employees: 2500, established: ["eu"], serves: ["eu"], eaaProductsNone: true, eaaConsumers: "no" },
    likely: { "eu-wad": "wad.public-sector-body" },
    not: { "eu-eaa": "eaa.no-eu-consumers" },
  },
  {
    // Article 1(3)(a).
    name: "EU public broadcaster",
    profile: { orgType: "public", servesPublic: "yes", sector: "telecom-broadcasting", employees: 900, established: ["eu"], serves: ["eu"], eaaProductsNone: true, eaaConsumers: "yes", eaaCategories: ["avms"], eaaMicro: "no" },
    likely: { "eu-eaa": "eaa.in-scope" },
    may: { "eu-wad": "wad.broadcaster-check" },
  },
  {
    // RPwD Act 2016, ss. 40, 46.
    name: "Indian listed company that serves the public",
    profile: { orgType: "private", servesPublic: "yes", sector: "financial", employees: 4000, established: ["india"], serves: ["india"] },
    likely: { "india-rpwd-ict": "india.service-provider" },
  },
  {
    name: "Foreign app with users in India and Australia",
    profile: { orgType: "private", servesPublic: "yes", employees: 30, established: ["other"], serves: ["india", "australia"] },
    may: { "india-rpwd-ict": "india.from-abroad", "australia-dda": "dda.from-abroad" },
  },
  {
    // DDA 1992, s. 24.
    name: "Australian retailer",
    profile: { orgType: "private", servesPublic: "yes", employees: 15, established: ["australia"], serves: ["australia"] },
    likely: { "australia-dda": "dda.provider" },
  },
  {
    // Forskrift om universell utforming av IKT, s. 4b.
    name: "Norwegian municipality",
    profile: { orgType: "public", servesPublic: "yes", employees: 400, established: ["norway"], serves: ["norway"] },
    likely: { norway: "norway.public-body" },
  },
  {
    // ss. 3 g and 4.
    name: "Norwegian online shop",
    profile: { orgType: "private", servesPublic: "yes", employees: 8, established: ["norway"], serves: ["norway"] },
    likely: { norway: "norway.private-enterprise" },
    not: { "eu-eaa": "eu.no-nexus" },
  },
  {
    // Fallback: scope not confirmed in a primary source.
    name: "Company established in Japan and Israel",
    profile: { orgType: "private", servesPublic: "yes", employees: 60, established: ["japan", "israel"], serves: ["japan", "israel"] },
    may: { "japan-jis": "japan.unverified", "israel-is5568": "israel.unverified" },
  },
  {
    name: "Organisation with no link to any listed place",
    profile: { orgType: "private", servesPublic: "yes", employees: 10, established: ["other"], serves: ["other"] },
  },
]

/**
 * The independent fact-check's 38 profiles, numbered as in that check, with the
 * expectation the primary text supports.
 */
const CHECKER_CASES: Case[] = [
  {
    // Art 3(23), 4(5). Added: the consumer answer the EU step now asks for.
    name: "01 EU shop, 9 staff, EUR 3m turnover, EUR 1m balance sheet: a microenterprise under Art 3(23)",
    profile: { ...EU_PRIVATE, employees: 9, eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "yes" },
    not: { "eu-eaa": "eaa.micro-exempt" },
  },
  {
    // The fix is the label, which now names the balance sheet, so this shop answers Yes.
    name: "02 same shop, answering the corrected microenterprise question",
    profile: { ...EU_PRIVATE, employees: 9, eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "yes" },
    not: { "eu-eaa": "eaa.micro-exempt" },
  },
  {
    name: "03 US private university with a campus, federal funds (not HHS), in Massachusetts",
    profile: { ...US_PRIVATE, sector: "education", employees: 3000, usStates: ["massachusetts"], usCustomerStates: ["massachusetts"], usCustomerStatesNone: false, usFederalFunding: "other" },
    likely: { "ada-title-iii": "title-iii.premises", "section-504": "section-504.recipient" },
    may: { massachusetts: "massachusetts.established" },
    not: { "ada-title-ii": "title-ii.private", "section-508": "section-508.not-federal" },
    nextDeadline: { "section-504": null },
  },
  {
    name: "04 US city of exactly 50,000 (answers '50,000 or more')",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "local", titleIiPopulation: "large" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-large" },
  },
  {
    name: "05 US special district serving 400,000 people",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "special" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-small" },
  },
  {
    // 42 U.S.C. 12103(2); 28 CFR 35.104; 35.200(b)(2). Added: the population answer now asked of a state.
    name: "06 Government of American Samoa (2020 Census 49,710)",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "small" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    nextDeadline: { "ada-title-ii": "us-ada-title-ii-small" },
  },
  {
    name: "07 Canadian bank, 5,000 staff, 2,000 in Ontario",
    profile: { ...CA_PRIVATE, sector: "financial", employees: 5000, caFederallyRegulated: "yes", employeesOntario: 2000 },
    likely: { "canada-aca": "aca.business-100-plus" },
    may: { "canada-aoda": "aoda.federally-regulated" },
    nextDeadline: { "canada-aca": "ca-acr-ict-wave-1" },
  },
  {
    name: "08 Federally regulated Canadian business with 40 staff",
    profile: { ...CA_PRIVATE, sector: "transport", servesPublic: "no", employees: 40, caFederallyRegulated: "yes", employeesOntario: 0 },
    likely: { "canada-aca": "aca.business-10-to-99" },
    nextDeadline: { "canada-aca": null },
  },
  {
    name: "09 British charity serving the public",
    profile: { orgType: "private", servesPublic: "yes", employees: 30, established: ["uk"], serves: ["uk"] },
    likely: { "uk-equality-act": "uk.service-provider" },
  },
  {
    // RPwD Act ss. 40 and 46: service providers, services "provided to the public".
    name: "10 Indian subsidiary of a US firm (offices in both, B2B software, no public premises)",
    profile: {
      orgType: "private",
      servesPublic: "no",
      sector: "technology",
      employees: 400,
      established: ["us", "india"],
      serves: ["us", "india"],
      usPremises: "no",
      usStatesNone: true,
      usNationwide: "yes",
      usFederalFunding: "none",
      usVendorNone: true,
      usComms: "no",
      usVideo: "no",
    },
    may: { "india-rpwd-ict": "india.business-customers-only", "ada-title-iii": "title-iii.no-premises", ...OUT_OF_STATE_STATUTES },
  },
  {
    // Added: the consumer answer for the EU step.
    name: "11 US online-only retailer with consumers in the US, EU, Great Britain, Canada, Australia, India, Norway, Japan, Israel",
    profile: {
      ...US_PRIVATE,
      usPremises: "no",
      usNationwide: "yes",
      employees: 60,
      serves: ["us", "eu", "uk", "canada", "australia", "india", "norway", "japan", "israel"],
      eaaProductsNone: true,
      eaaConsumers: "yes",
      eaaCategories: ["ecommerce"],
      eaaMicro: "no",
      caFederallyRegulated: "no",
    },
    likely: { "eu-eaa": "eaa.in-scope" },
    may: {
      "uk-equality-act": "uk.from-abroad",
      "australia-dda": "dda.from-abroad",
      "india-rpwd-ict": "india.from-abroad",
      norway: "norway.from-abroad",
      "ada-title-iii": "title-iii.no-premises",
      "japan-jis": "japan.unverified-from-abroad",
      "israel-is5568": "israel.unverified-from-abroad",
      ...OUT_OF_STATE_STATUTES,
    },
    not: { "canada-aoda": "aoda.no-ontario-employees", "canada-aca": "aca.not-federally-regulated" },
  },
  {
    // Art 2(1)(b), 2(2)(c) and (f); a public body can be an economic operator.
    name: "12 EU public transport operator that sells tickets online",
    profile: { orgType: "public", servesPublic: "yes", sector: "transport", employees: 2000, established: ["eu"], serves: ["eu"], eaaConsumers: "yes", eaaCategories: ["transport", "ecommerce", "terminals"], eaaMicro: "no" },
    likely: { "eu-eaa": "eaa.products", "eu-wad": "wad.public-sector-body" },
    nextDeadline: { "eu-eaa": "eu-eaa-transition-end" },
  },
  {
    name: "13 Everything 'not sure'",
    profile: {
      orgType: "private",
      servesPublic: "yes",
      sector: "other",
      employees: null,
      established: ["us", "canada"],
      serves: ["us", "eu", "canada"],
      usPremises: "no",
      usStatesNone: true,
      usNationwide: "no",
      usCustomerStatesNone: true,
      usFederalFunding: "unsure",
      usVendorNone: true,
      usComms: "unsure",
      usVideo: "unsure",
      eaaProductsNone: true,
      eaaConsumers: "yes",
      eaaCategories: ["ecommerce"],
      eaaMicro: "unsure",
      caFederallyRegulated: "unsure",
      employeesOntario: null,
    },
    may: {
      "section-504": "section-504.funding-unsure",
      cvaa: "cvaa.unsure",
      "eu-eaa": "eaa.micro-unsure",
      "canada-aca": "aca.unsure",
      "canada-aoda": "aoda.count-unknown",
      "ada-title-iii": "title-iii.no-premises",
    },
  },
  {
    // No answer can support "likely".
    name: "14 Blank profile (nothing answered)",
    profile: {},
  },
  {
    // 42 U.S.C. 12181(6): any entity other than a 12131(1) public entity is a private entity for Title III.
    name: "15 British public university with online students in the US",
    profile: { orgType: "public", servesPublic: "yes", sector: "education", employees: 4000, established: ["uk"], serves: ["uk", "us"], usNationwide: "yes", usFederalFunding: "none", usVendorNone: true, usComms: "no", usVideo: "no" },
    likely: { "uk-equality-act": "uk.public-education" },
    may: { "ada-title-iii": "title-iii.no-premises", ...OUT_OF_STATE_STATUTES },
    not: { "ada-title-ii": "title-ii.not-us-government", "section-508": "section-508.not-federal", "section-504": "section-504.no-federal-funding" },
  },
  {
    // Changed: the level question now has a third option, so the bank no longer has to pick federal.
    name: "16 Foreign state-owned bank with a public branch in New York",
    profile: {
      orgType: "public",
      servesPublic: "yes",
      sector: "financial",
      employees: 900,
      established: ["eu", "us"],
      serves: ["eu", "us"],
      usPublicLevel: "other",
      usPremises: "yes",
      usStates: ["new-york"],
      usNationwide: "no",
      usCustomerStates: ["new-york"],
      usFederalFunding: "none",
      usVendorNone: true,
      usComms: "no",
      usVideo: "no",
      eaaProductsNone: true,
      eaaConsumers: "yes",
      eaaCategories: ["banking"],
      eaaMicro: "no",
    },
    likely: { "ada-title-iii": "title-iii.premises", "eu-eaa": "eaa.in-scope", "eu-wad": "wad.public-sector-body" },
    may: { "new-york-nyshrl": "new-york.public-body" },
    not: { "section-508": "section-508.not-federal", "section-504": "section-504.no-federal-funding", "ada-title-ii": "title-ii.not-us-government", "new-york-stl-103d": "ny-stl-103d.not-state-body" },
  },
  {
    // Same bank. 12131(1) with 12103(2): Title II is for US states, territories and their local governments.
    name: "17 Same foreign state-owned bank: Title II",
    profile: {
      orgType: "public",
      servesPublic: "yes",
      sector: "financial",
      employees: 900,
      established: ["eu", "us"],
      serves: ["eu", "us"],
      usPublicLevel: "other",
      usPremises: "yes",
      usStates: ["new-york"],
      usNationwide: "no",
      usCustomerStates: ["new-york"],
      usFederalFunding: "none",
      usVendorNone: true,
      usComms: "no",
      usVideo: "no",
      eaaProductsNone: true,
      eaaConsumers: "no",
    },
    likely: { "ada-title-iii": "title-iii.premises", "eu-wad": "wad.public-sector-body" },
    may: { "new-york-nyshrl": "new-york.public-body" },
    not: { "ada-title-ii": "title-ii.not-us-government", "eu-eaa": "eaa.no-eu-consumers" },
  },
  {
    // Art 2(1)(b): products placed on the market, whoever buys them. Added: the product tick the EU step now offers.
    name: "18 EU maker of payment terminals and ATMs, sells only to banks and merchants",
    profile: { orgType: "private", servesPublic: "no", sector: "technology", employees: 300, established: ["eu"], serves: ["eu"], eaaConsumers: "no", eaaCategories: ["terminals"] },
    likely: { "eu-eaa": "eaa.products" },
    nextDeadline: { "eu-eaa": null },
  },
  {
    // Art 2(1)(e); Art 4(5) is services only. Changed: e-readers are now an option of their own.
    name: "19 EU microenterprise that makes e-readers",
    profile: { ...EU_PRIVATE, employees: 6, eaaConsumers: "no", eaaCategories: ["ereaders"] },
    likely: { "eu-eaa": "eaa.products" },
  },
  {
    // Art 2(1)(d). Changed: audiovisual equipment is now an option of its own.
    name: "20 EU microenterprise that makes smart TV boxes",
    profile: { ...EU_PRIVATE, employees: 8, eaaConsumers: "no", eaaCategories: ["avms-equipment"] },
    likely: { "eu-eaa": "eaa.products" },
  },
  {
    // 47 U.S.C. 613(c)(2)(A). Added: the video answer now asked.
    name: "21 US streaming service that shows TV programmes online",
    profile: { ...US_PRIVATE, sector: "telecom-broadcasting", usPremises: "no", usNationwide: "yes", usComms: "no", usVideo: "yes" },
    likely: { cvaa: "cvaa.video" },
    may: { "ada-title-iii": "title-iii.no-premises", ...OUT_OF_STATE_STATUTES },
  },
  {
    // Gov. Code 11546.1(e)(2). A court or UC campus that is not sure which branch it counts as.
    name: "22 California superior court or UC campus, branch not sure",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["california"], usStateBranch: "unsure" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    may: { "california-gov-11546-7": "ca-gov-11546-7.branch-unclear", "california-unruh": "unruh.public-body-unclear" },
  },
  {
    // State Technology Law 101(4).
    name: "23 New York state body, branch not sure",
    profile: { ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["new-york"], usStateBranch: "unsure" },
    likely: { "ada-title-ii": "title-ii.state-local" },
    may: { "new-york-stl-103d": "ny-stl-103d.branch-unclear", "new-york-nyshrl": "new-york.public-body" },
  },
  {
    // C.R.S. 24-85-104(5), added by HB25-1152.
    name: "24 Private IT supplier to Colorado state agencies and cities, office in Denver",
    profile: { ...US_PRIVATE, sector: "technology", servesPublic: "no", usPremises: "no", usStates: ["colorado"], usStateLocalVendor: true },
    may: { "colorado-hb21-1110": "colorado.contractor", "ada-title-ii": "title-ii.vendor", "ada-title-iii": "title-iii.no-premises" },
  },
  {
    // 78B-3-1301(10)(b); 51-1-58(a).
    name: "25 Delaware company headquartered in Texas with three staff in Utah and a sales office in Georgia",
    profile: { ...US_PRIVATE, usStates: ["utah", "georgia", "texas"] },
    likely: { "ada-title-iii": "title-iii.premises" },
    may: { "utah-sb68": "utah.business-in-state", "georgia-hb1470": "georgia.in-state", texas: "texas.established" },
  },
  {
    // O. Reg. 191/11, s. 86.1(3)1: annually. Added: the answer that tells a ministry from a municipality.
    name: "26 Ontario ministry (Government of Ontario), 3,000 Ontario staff",
    profile: { orgType: "public", servesPublic: "yes", employees: 3000, established: ["canada"], serves: ["canada"], caFederallyRegulated: "no", employeesOntario: 3000, ontarioPublicKind: "government" },
    likely: { "canada-aoda": "aoda.government-of-ontario" },
    not: { "canada-aca": "aca.not-federally-regulated" },
    nextDeadline: { "canada-aoda": null },
  },
  {
    // SI 2018/952 reg. 4(1)(c); Equality Act 2010 ss. 29(7), 85(6).
    name: "27 English state primary school",
    profile: { orgType: "public", servesPublic: "yes", sector: "education", employees: 40, established: ["uk"], serves: ["uk"] },
    likely: { "uk-equality-act": "uk.public-education" },
  },
  {
    // Art 2(2), 3(22). Added: the consumer answer, which is No.
    name: "28 Private company that sells to consumers in the US and only to businesses in the EU",
    profile: { ...US_PRIVATE, usPremises: "no", usNationwide: "yes", serves: ["us", "eu"], eaaProductsNone: true, eaaConsumers: "no" },
    may: { "ada-title-iii": "title-iii.no-premises", ...OUT_OF_STATE_STATUTES },
    not: { "eu-eaa": "eaa.no-eu-consumers" },
  },
  {
    // Forskrift s. 3 g.
    name: "29 Norwegian B2B wholesaler (no sales to the public)",
    profile: { orgType: "private", servesPublic: "no", employees: 25, established: ["norway"], serves: ["norway"] },
    may: { norway: "norway.business-customers-only" },
  },
  {
    // Added: the states the customers are in, which the US step now asks for.
    name: "30 Canadian retailer that ships only to New York and California",
    profile: { ...CA_PRIVATE, employees: 20, serves: ["canada", "us"], usNationwide: "no", usCustomerStates: ["new-york", "california"], usFederalFunding: "none", usVendorNone: true, usComms: "no", usVideo: "no", caFederallyRegulated: "no", employeesOntario: 0 },
    may: { "california-unruh": "unruh.out-of-state", "new-york-nyshrl": "new-york.out-of-state", "ada-title-iii": "title-iii.no-premises" },
    not: { florida: "florida.not-in-state", texas: "texas.not-in-state" },
  },
  {
    name: "31 Federally funded US church school (religious, HHS funds, 12 staff)",
    profile: { ...US_PRIVATE, sector: "education", employees: 12, usExemptEntity: true, usFederalFunding: "hhs" },
    likely: { "section-504": "section-504.hhs-recipient" },
    not: { "ada-title-iii": "title-iii.exempt" },
    nextDeadline: { "section-504": "us-hhs-504-small" },
  },
  {
    name: "32 HHS recipient with exactly 15 employees",
    profile: { ...US_PRIVATE, sector: "healthcare", employees: 15, usFederalFunding: "hhs" },
    likely: { "section-504": "section-504.hhs-recipient", "ada-title-iii": "title-iii.premises" },
    nextDeadline: { "section-504": "us-hhs-504-large" },
  },
  {
    name: "33 Ontario business with 20 employees in Ontario",
    profile: { ...CA_PRIVATE, employees: 20, caFederallyRegulated: "no", employeesOntario: 20 },
    likely: { "canada-aoda": "aoda.small-organization-reports" },
    nextDeadline: { "canada-aoda": "on-aoda-report-business-2026" },
  },
  {
    name: "34 Ontario business with 1 employee in Ontario",
    profile: { ...CA_PRIVATE, employees: 1, caFederallyRegulated: "no", employeesOntario: 1 },
    likely: { "canada-aoda": "aoda.small-organization" },
    nextDeadline: { "canada-aoda": null },
  },
  {
    name: "35 Federally regulated Canadian telecom with 150 staff",
    profile: { ...CA_PRIVATE, sector: "telecom-broadcasting", employees: 150, caFederallyRegulated: "yes", employeesOntario: 0 },
    likely: { "canada-aca": "aca.business-100-plus" },
    nextDeadline: { "canada-aca": "ca-acr-ict-wave-1" },
  },
  {
    name: "36 Hotel in Hawaii, company in Japan and Israel too",
    profile: { ...US_PRIVATE, usStates: ["hawaii"], established: ["us", "japan", "israel"], serves: ["us", "japan", "israel"] },
    likely: { "ada-title-iii": "title-iii.premises" },
    may: { "hawaii-act-257": "hawaii.unverified", "japan-jis": "japan.unverified", "israel-is5568": "israel.unverified" },
  },
  {
    // Directive (EU) 2016/2102, Art 1(5).
    name: "37 EU public primary school",
    profile: { orgType: "public", servesPublic: "yes", sector: "education", employees: 30, established: ["eu"], serves: ["eu"], eaaProductsNone: true, eaaConsumers: "no" },
    may: { "eu-wad": "wad.education-check" },
    not: { "eu-eaa": "eaa.no-eu-consumers" },
  },
  {
    // Equality Act 2010, s. 217(3). Changed: Northern Ireland is now a place of its own.
    name: "38 Northern Ireland shop",
    profile: { orgType: "private", servesPublic: "yes", employees: 6, established: ["ni"], serves: ["ni"] },
    may: { "uk-equality-act": "uk.northern-ireland" },
  },
]

same(CHECKER_CASES.length, 38, "all 38 fact-check profiles are here")
ok(CASES.length >= 20, `at least 20 profiles of our own (${CASES.length})`)

for (const testCase of [...CASES, ...CHECKER_CASES]) {
  const blank = Object.keys(testCase.profile).length === 0
  // The sector is required in the questionnaire; profiles that do not turn on it use "Something else".
  const written: Profile = blank ? EMPTY_PROFILE : { ...EMPTY_PROFILE, sector: "other", ...testCase.profile }
  // Evaluate the profile as the questionnaire would hand it over: answers to
  // questions it does not ask for these facts are cleared first.
  const profile = blank ? written : normaliseProfile(written)
  const outcomes = evaluateProfile(LAW_IDS, profile)
  const expectedGroup = (id: string): Group => (testCase.likely?.[id] ? "likely" : testCase.may?.[id] ? "may" : "not")
  for (const id of [...Object.keys(testCase.likely ?? {}), ...Object.keys(testCase.may ?? {}), ...Object.keys(testCase.not ?? {})]) {
    ok(LAW_IDS.includes(id), `${testCase.name}: expectation names unknown law "${id}"`)
  }
  for (const outcome of outcomes) {
    const where = `${testCase.name} / ${outcome.lawId}`
    same(outcome.group, expectedGroup(outcome.lawId), `${where}: group (code ${outcome.code})`)
    const code = testCase.likely?.[outcome.lawId] ?? testCase.may?.[outcome.lawId] ?? testCase.not?.[outcome.lawId]
    if (code) same(outcome.code, code, `${where}: branch`)
    // Every reason is tied to an answer and is clean prose.
    ok(/^(You|Your) /.test(outcome.reason), `${where}: reason starts from the answer: "${outcome.reason}"`)
    ok(/[.]$/.test(outcome.reason), `${where}: reason ends with a full stop`)
    ok(!/[\u2013\u2014]/.test(outcome.reason + (outcome.note ?? "")), `${where}: no em or en dash`)
    ok(!/undefined|null|\[object/.test(outcome.reason + (outcome.note ?? "")), `${where}: no stray value in the text`)
  }

  // The questionnaire could have produced this profile: no result rests on an
  // answer it would not have asked for, and every step is complete.
  if (!blank) {
    same(
      evaluateProfile(LAW_IDS, written).map((o) => `${o.lawId}=${o.code}`).join(" "),
      outcomes.map((o) => `${o.lawId}=${o.code}`).join(" "),
      `${testCase.name}: no result rests on an answer the questionnaire would not ask for`,
    )
    same(JSON.stringify(normaliseProfile(profile)), JSON.stringify(profile), `${testCase.name}: clearing stale answers is stable`)
    for (const step of stepsFor(profile)) {
      same(validateStep(step, profile).map((e) => e.field).join(","), "", `${testCase.name}: step "${step}" is complete`)
    }
  }

  const groups = buildResults(data, profile, TODAY)
  same(groups.map((g) => g.group).join(","), "likely,may,not", `${testCase.name}: three groups in order`)
  same(groups.reduce((n, g) => n + g.rows.length, 0), LAW_IDS.length, `${testCase.name}: every law is in exactly one group`)
  for (const [lawId, deadlineId] of Object.entries(testCase.nextDeadline ?? {})) {
    const row = groups.flatMap((g) => g.rows).find((r) => r.card.id === lawId)!
    same(row.upcoming[0]?.id ?? null, deadlineId, `${testCase.name} / ${lawId}: next date in the deadlines list`)
    if (deadlineId) ok(row.deadlineText.startsWith(formatDate(data.deadlines[deadlineId].date)), `${testCase.name} / ${lawId}: the line leads with the date`)
    else ok(row.deadlineText.startsWith("None"), `${testCase.name} / ${lawId}: the line says there is none`)
  }
  for (const row of groups.find((g) => g.group === "not")!.rows) {
    same(row.upcoming.length, 0, `${testCase.name} / ${row.card.id}: no date for a law that does not appear to apply`)
  }
  for (const row of groups.flatMap((g) => g.rows)) {
    if (row.card.unverified) {
      same(row.showDetail, false, `${testCase.name} / ${row.card.id}: a law we could not read shows the reason and link only`)
      same(row.upcoming.length, 0, `${testCase.name} / ${row.card.id}: and no date`)
    }
  }
}

/* ------------------------------------------------------------------ */
/* 3. Never "not" on a question that was not answered                  */
/* ------------------------------------------------------------------ */

{
  // The blank profile: nothing is likely.
  for (const outcome of evaluateProfile(LAW_IDS, EMPTY_PROFILE)) {
    ok(outcome.group !== "likely", `blank profile / ${outcome.lawId}: no answer can support "likely"`)
  }

  // Each required question, left unanswered on an otherwise complete profile,
  // must leave the laws that turn on it at "may".
  const usPrivate: Profile = { ...EMPTY_PROFILE, ...US_PRIVATE, usStates: ["texas"], usCustomerStates: ["texas"], usCustomerStatesNone: false }
  const unanswered: { name: string; profile: Profile; laws: string[] }[] = [
    { name: "US federal funding", profile: { ...usPrivate, usFederalFunding: null }, laws: ["section-504"] },
    { name: "communications", profile: { ...usPrivate, usComms: null }, laws: ["cvaa"] },
    { name: "video", profile: { ...usPrivate, usVideo: null }, laws: ["cvaa"] },
    { name: "premises", profile: { ...usPrivate, usPremises: null }, laws: ["ada-title-iii"] },
    {
      name: "states established in",
      profile: { ...usPrivate, usStates: [], usStatesNone: false },
      laws: ["california-unruh", "new-york-nyshrl", "florida", "illinois", "texas", "massachusetts", "pennsylvania", "new-jersey", "connecticut", "missouri-sb907", "utah-sb68", "georgia-hb1470", "hawaii-act-257"],
    },
    {
      name: "customers across the US",
      profile: { ...usPrivate, usNationwide: null, usCustomerStates: [], usCustomerStatesNone: false },
      laws: ["california-unruh", "new-york-nyshrl", "florida", "illinois", "massachusetts", "pennsylvania", "new-jersey", "connecticut", "hawaii-act-257"],
    },
    {
      name: "customer states",
      profile: { ...usPrivate, usNationwide: "no", usCustomerStates: [], usCustomerStatesNone: false },
      laws: ["california-unruh", "new-york-nyshrl", "florida", "illinois", "massachusetts", "pennsylvania", "new-jersey", "connecticut", "hawaii-act-257"],
    },
    {
      name: "level of government",
      profile: { ...EMPTY_PROFILE, ...US_PUBLIC_LOCAL, usPublicLevel: null, usStates: ["colorado", "new-york", "california"], usStatesNone: false },
      laws: ["ada-title-ii", "ada-title-iii", "section-508", "section-504", "colorado-hb21-1110", "new-york-stl-103d", "california-gov-11546-7"],
    },
    {
      name: "kind of state or local body",
      profile: { ...EMPTY_PROFILE, ...US_PUBLIC_LOCAL, usStates: ["new-york", "california"], usStatesNone: false },
      laws: ["new-york-stl-103d", "california-gov-11546-7"],
    },
    {
      name: "branch of state government",
      profile: { ...EMPTY_PROFILE, ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStates: ["new-york", "california"], usStatesNone: false },
      laws: ["new-york-stl-103d", "california-gov-11546-7"],
    },
    {
      name: "public body's states",
      profile: { ...EMPTY_PROFILE, ...US_PUBLIC_LOCAL, titleIiEntity: "state", titleIiPopulation: "large", usStatesNone: false },
      laws: ["new-york-stl-103d", "california-gov-11546-7", "colorado-hb21-1110", "missouri-sb907"],
    },
    { name: "EU products and services", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE }, laws: ["eu-eaa"] },
    { name: "EU products (no consumers)", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE, eaaProductsNone: false, eaaConsumers: "no" }, laws: ["eu-eaa"] },
    { name: "EU products (none of the services)", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE, eaaProductsNone: false, eaaConsumers: "yes", eaaNone: true }, laws: ["eu-eaa"] },
    { name: "EU products (micro service provider)", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE, eaaProductsNone: false, eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "yes" }, laws: ["eu-eaa"] },
    { name: "EU consumers", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE, eaaCategories: ["ecommerce"], eaaMicro: "yes" }, laws: ["eu-eaa"] },
    { name: "microenterprise", profile: { ...EMPTY_PROFILE, ...EU_PRIVATE, eaaConsumers: "yes", eaaCategories: ["ecommerce"] }, laws: ["eu-eaa"] },
    { name: "supplier to governments", profile: { ...usPrivate, usVendorNone: false }, laws: ["colorado-hb21-1110"] },
    {
      name: "supplier to governments (foreign public body)",
      profile: { ...usPrivate, orgType: "public", usPublicLevel: "other", usExemptEntity: false, usVendorNone: false },
      laws: ["colorado-hb21-1110"],
    },
    { name: "Canada federal regulation", profile: { ...EMPTY_PROFILE, ...CA_PRIVATE, employeesOntario: 30 }, laws: ["canada-aca"] },
    { name: "Ontario employees", profile: { ...EMPTY_PROFILE, ...CA_PRIVATE, caFederallyRegulated: "no" }, laws: ["canada-aoda"] },
    { name: "who you serve (Great Britain)", profile: { ...EMPTY_PROFILE, orgType: "private", established: ["uk"], serves: ["uk"] }, laws: ["uk-equality-act"] },
    { name: "who you serve (Norway)", profile: { ...EMPTY_PROFILE, orgType: "private", established: ["norway"], serves: ["norway"] }, laws: ["norway"] },
    { name: "who you serve (India)", profile: { ...EMPTY_PROFILE, orgType: "private", established: ["india"], serves: ["india"] }, laws: ["india-rpwd-ict"] },
    { name: "kind of organisation (US)", profile: { ...usPrivate, orgType: null }, laws: ["ada-title-ii", "ada-title-iii", "section-508", "section-504", "colorado-hb21-1110"] },
    { name: "sector (EU public body)", profile: { ...EMPTY_PROFILE, orgType: "public", servesPublic: "yes", established: ["eu"], serves: ["eu"] }, laws: ["eu-wad"] },
    { name: "sector (UK public body)", profile: { ...EMPTY_PROFILE, orgType: "public", servesPublic: "yes", established: ["uk", "ni"], serves: ["uk"] }, laws: ["uk-equality-act"] },
    {
      name: "kind of organisation and states",
      profile: { ...EMPTY_PROFILE, established: ["us"], serves: ["us"] },
      laws: ["ada-title-ii", "ada-title-iii", "section-508", "section-504", "cvaa", "colorado-hb21-1110", "new-york-stl-103d", "california-gov-11546-7", "california-unruh", "texas", "missouri-sb907", "utah-sb68", "georgia-hb1470"],
    },
    { name: "kind of organisation (EU)", profile: { ...EMPTY_PROFILE, servesPublic: "yes", established: ["eu"], serves: ["eu"], eaaProductsNone: true, eaaConsumers: "no" }, laws: ["eu-wad"] },
  ]
  for (const item of unanswered) {
    for (const lawId of item.laws) {
      const outcome = evaluateLaw(lawId, item.profile)
      same(outcome.group, "may", `unanswered ${item.name} / ${lawId}: stays at "may" (code ${outcome.code})`)
    }
  }

  // With only the places answered, nothing is ruled out except by place, and
  // the one "likely" is the Australian Act, which covers anyone who provides
  // goods or services there (Disability Discrimination Act 1992, s. 24).
  {
    const everywhere: Profile["established"] = ["us", "canada", "uk", "ni", "eu", "norway", "india", "australia", "japan", "israel"]
    const outcomes = evaluateProfile(LAW_IDS, { ...EMPTY_PROFILE, established: everywhere, serves: everywhere })
    same(outcomes.filter((o) => o.group === "not").map((o) => o.lawId).join(","), "", "places only: no law is ruled out on unanswered questions")
    same(outcomes.filter((o) => o.group === "likely").map((o) => o.lawId).join(","), "australia-dda", "places only: one law is likely")
  }

  // And nothing is ever "likely" when the kind of organisation was not given
  // and the reason would have to assume it.
  for (const lawId of ["norway", "canada-aca"]) {
    const profile: Profile = { ...EMPTY_PROFILE, servesPublic: "yes", established: ["norway", "canada"], serves: ["norway", "canada"], caFederallyRegulated: "yes", employees: 500 }
    same(evaluateLaw(lawId, profile).group, "may", `${lawId}: no "likely" that assumes a kind of organisation`)
  }
}

/* ------------------------------------------------------------------ */
/* 4. The European step follows the Directive                          */
/* ------------------------------------------------------------------ */

{
  same(EAA_PRODUCTS.map((c) => c.article).sort().join(","), "2(1)(a),2(1)(b),2(1)(c),2(1)(d),2(1)(e)", "all five product kinds of Article 2(1) are offered")
  same(EAA_SERVICES.map((c) => c.article).sort().join(","), "2(2)(a),2(2)(b),2(2)(c),2(2)(d),2(2)(e),2(2)(f)", "all six service kinds of Article 2(2) are offered")
  same(EAA_CATEGORIES.length, 11, "eleven categories in all")

  // EU_PRIVATE carries "None of these products"; a product tick overrides it, as in the questionnaire.
  const base: Profile = { ...EMPTY_PROFILE, ...EU_PRIVATE }
  const eaa = (patch: Partial<Profile>) => evaluateLaw("eu-eaa", normaliseEaa({ ...base, ...patch }))
  function normaliseEaa(profile: Profile): Profile {
    const { products } = splitEaaCategories(profile.eaaCategories)
    return products.length > 0 ? { ...profile, eaaProductsNone: false } : profile
  }
  const productIds = EAA_PRODUCTS.map((c) => c.id) as EaaCategoryId[]
  const serviceIds = EAA_SERVICES.map((c) => c.id) as EaaCategoryId[]

  // Article 2(1): a product is covered whoever buys it and whatever the size.
  for (const id of productIds) {
    for (const eaaConsumers of ["yes", "no", null] as const) {
      for (const eaaMicro of ["yes", "no", "unsure", null] as const) {
        for (const servesPublic of ["yes", "no"] as const) {
          const outcome = eaa({ servesPublic, eaaConsumers, eaaMicro, eaaCategories: [id] })
          same(outcome.group, "likely", `product ${id}, consumers=${eaaConsumers}, micro=${eaaMicro}, servesPublic=${servesPublic}`)
          same(outcome.code, "eaa.products", `product ${id}: branch`)
          same((outcome.deadlineIds ?? []).length, 0, `product ${id} alone: the service-provider transition row is not shown`)
        }
      }
    }
  }

  // Article 2(2) and 4(5): a service counts when provided to consumers; a micro service provider is exempt.
  for (const id of serviceIds) {
    same(eaa({ eaaConsumers: "no", eaaCategories: [id], eaaMicro: "no" }).code, "eaa.no-eu-consumers", `service ${id}, no EU consumers`)
    same(eaa({ eaaConsumers: null, eaaCategories: [id], eaaMicro: "no" }).group, "may", `service ${id}, consumer question unanswered: never inferred`)
    same(eaa({ eaaConsumers: "yes", eaaCategories: [id], eaaMicro: "yes" }).code, "eaa.micro-exempt", `service ${id}, microenterprise`)
    same(eaa({ eaaConsumers: "yes", eaaCategories: [id], eaaMicro: "no" }).code, "eaa.in-scope", `service ${id}, not a microenterprise`)
    same(eaa({ eaaConsumers: "yes", eaaCategories: [id], eaaMicro: "unsure" }).code, "eaa.micro-unsure", `service ${id}, not sure`)
    same(eaa({ eaaConsumers: "yes", eaaCategories: [id], eaaMicro: "unsure" }).group, "may", `service ${id}, not sure: an open condition is "may"`)
    // A microenterprise that also places a product on the market is not taken out by the services exemption.
    same(eaa({ eaaConsumers: "yes", eaaCategories: [id, "ereaders"], eaaMicro: "yes" }).code, "eaa.products", `service ${id} plus e-readers, microenterprise`)
    same((eaa({ eaaConsumers: "yes", eaaCategories: [id, "terminals"], eaaMicro: "no" }).deadlineIds ?? []).join(","), "eu-eaa-transition-end", `service ${id} plus terminals: the transition row is shown`)
  }

  // The consumer answer is never taken from the general "who do you serve" answer.
  same(eaa({ servesPublic: "yes", eaaConsumers: "no", eaaCategories: [] }).group, "not", "serves the public elsewhere, says no EU consumers")
  same(eaa({ servesPublic: "no", eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "no" }).group, "likely", "the EU answer decides, not the general one")
  same(eaa({ eaaConsumers: "yes", eaaNone: true }).code, "eaa.no-category", "serves EU consumers, none of the listed services")
  same(evaluateLaw("eu-eaa", { ...EMPTY_PROFILE, orgType: "private", servesPublic: "yes", established: ["us"], serves: ["us"], eaaCategories: ["terminals"] }).code, "eu.no-nexus", "no offices or customers in the EU")

  const split = splitEaaCategories(["ecommerce", "terminals", "ereaders", "avms"])
  same(split.products.join(","), "terminals,ereaders", "products are split from services")
  same(split.services.join(","), "ecommerce,avms", "services are split from products")

  // The microenterprise test names both money limits (Article 3(23)).
  const component = readFileSync(new URL("../../components/tools/accessibility-law-finder/law-finder.tsx", import.meta.url), "utf8")
  ok(/balance sheet total of no more than 2 million euro/.test(component), "the microenterprise question names the balance sheet alternative")
  ok(/Do you make, import or distribute any of these products for the EU market\?/.test(component), "products are asked about whoever buys them")
}

/* ------------------------------------------------------------------ */
/* 5. Calendar file                                                    */
/* ------------------------------------------------------------------ */

{
  const routeSource = readFileSync(new URL("../../app/compliance/deadlines/calendar.ics/route.ts", import.meta.url), "utf8")
  ok(routeSource.includes("`UID:${row.id}@accessibility.build`"), "the site feed's UID stem has changed: update lib/law-finder/calendar.ts")
  ok(routeSource.includes('const DTSTAMP = `${DEADLINES_REVIEWED_ISO.replace(/-/g, "")}T000000Z`'), "the site feed's DTSTAMP has changed: update lib/law-finder/calendar.ts")

  const encoder = new TextEncoder()
  for (const row of complianceDeadlines) {
    const block = buildEventBlock(row)
    ok(block.includes(`UID:${row.id}@accessibility.build`), `${row.id}: same UID stem as the site feed`)
    ok(block.includes(`DTSTAMP:${DEADLINES_REVIEWED_ISO.replace(/-/g, "")}T000000Z`), `${row.id}: DTSTAMP is the reviewed date`)
    ok(block.includes(`DTSTART;VALUE=DATE:${row.date.replace(/-/g, "")}`), `${row.id}: all-day start`)
    for (const line of block.split("\r\n")) {
      ok(encoder.encode(line).length <= 75, `${row.id}: line folded at 75 octets`)
    }
  }

  // US city of 30,000 that also runs an Ontario body: two laws, two upcoming rows.
  const profile: Profile = {
    ...EMPTY_PROFILE,
    ...US_PUBLIC_LOCAL,
    titleIiEntity: "local",
    titleIiPopulation: "small",
    established: ["us", "canada"],
    serves: ["us", "canada"],
    caFederallyRegulated: "no",
    employeesOntario: 60,
    ontarioPublicKind: "designated",
  }
  const groups = buildResults(data, profile, TODAY)
  const rows = calendarDeadlines(groups)
  same(rows.map((r) => r.id).join(","), "on-aoda-report-public-2027,us-ada-title-ii-small", "calendar holds the upcoming rows for the matched laws, earliest first")
  const file = buildCalendarFile(data, rows)
  ok(file.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"), "calendar opens correctly")
  ok(file.endsWith("END:VCALENDAR\r\n"), "calendar closes with CRLF")
  same((file.match(/BEGIN:VEVENT/g) ?? []).length, rows.length, "one event per deadline")
  same((file.match(/END:VEVENT/g) ?? []).length, rows.length, "every event is closed")
  ok(!/[^\r]\n/.test(file), "every line break is CRLF")
  same(buildCalendarHeader().split("\r\n")[0], "BEGIN:VCALENDAR", "header starts the calendar")
  same(ICS_FOOTER, "END:VCALENDAR", "footer ends it")

  // A date that has passed is never offered.
  const later = buildResults(data, profile, "2028-05-01")
  same(calendarDeadlines(later).length, 0, "no past deadline in the calendar")
  const titleIi = later.flatMap((g) => g.rows).find((r) => r.card.id === "ada-title-ii")!
  ok(titleIi.deadlineText.startsWith("None"), "and the card says there is none")
}

/* ------------------------------------------------------------------ */
/* 6. Plain text summary and result rows                               */
/* ------------------------------------------------------------------ */

{
  const profile: Profile = { ...EMPTY_PROFILE, ...US_PRIVATE, usStates: ["california", "utah", "hawaii"], usNationwide: "yes", usCustomerStatesNone: false, serves: ["us", "eu"], eaaConsumers: "yes", eaaCategories: ["ecommerce"], eaaMicro: "no" }
  const groups = buildResults(data, profile, TODAY)
  const text = buildSummaryText(groups, TODAY)
  ok(text.includes("LIKELY APPLIES ("), "summary names the first group")
  ok(text.includes("MAY APPLY, CHECK THIS ("), "summary names the second group")
  ok(text.includes("DOES NOT APPEAR TO APPLY FROM YOUR ANSWERS ("), "summary names the third group")
  ok(text.includes("not legal advice"), "summary carries the disclaimer")
  ok(text.includes("28 December 2026"), "summary carries its date")
  ok(text.includes("a protection for defendants"), "summary marks the Utah law as a protection")
  ok(text.includes(`${NEXT_DATE_LABEL}:`), "the date field is labelled as a lookup in our list")
  ok(!/Next deadline/.test(text), "and never as the law's next deadline")
  ok(text.includes(NEXT_DATE_CAVEAT), "summary says the list does not hold every date")
  for (const law of data.laws) ok(text.includes(law.name), `summary lists ${law.id}`)
  same(formatDate("2027-04-26"), "26 April 2027", "dates are written day month year")

  // The EAA has applied since its key date; the 2030 row is not its compliance date.
  const eaaRow = groups.flatMap((g) => g.rows).find((r) => r.card.id === "eu-eaa")!
  const eaaLaw = accessibilityLaws.find((l) => l.id === "eu-eaa")!
  ok(Boolean(eaaLaw.keyDate) && eaaLaw.keyDate! < TODAY, "the EAA's key date in the data file has passed")
  same(eaaRow.pastKeyDate, `${formatDate(eaaLaw.keyDate!)}: ${eaaLaw.keyDateLabel}`, "the EAA row shows the date it started to apply, from the data file")
  ok(text.includes(`${PAST_DATE_LABEL}: ${formatDate(eaaLaw.keyDate!)}`), "and the summary carries it")
  // Only a law whose key date is the day it started to apply shows it once passed.
  for (const row of buildResults(data, profile, "2031-12-31").flatMap((g) => g.rows)) {
    if (row.card.id !== "eu-eaa") same(row.pastKeyDate, null, `${row.card.id}: a passed deadline for one group is not shown to everyone`)
  }

  // A law we could not read shows no tracker standard, date or penalty.
  const hawaii = groups.flatMap((g) => g.rows).find((r) => r.card.id === "hawaii-act-257")!
  same(hawaii.outcome.group, "may", "Hawaii is in the second group")
  same(hawaii.showDetail, false, "Hawaii shows the reason and link only")
  const hawaiiBlock = text.slice(text.indexOf(`- ${hawaii.card.name}`)).split("\n- ")[0]
  ok(!/Standard named|Enforcement:|Status:/.test(hawaiiBlock), "the summary block for Hawaii has no standard, status or penalty line")
  ok(hawaiiBlock.includes("More: https://accessibility.build"), "but keeps the link")
}

// Card text written for this tool (not imported) has no em or en dash.
for (const card of getLawCards()) {
  if ((SUPPLEMENTARY_LAW_IDS as readonly string[]).includes(card.id)) {
    ok(!/[\u2013\u2014]/.test(card.penalty + card.citation), `${card.id}: no em or en dash`)
  }
}

/* ------------------------------------------------------------------ */
/* 7. The questionnaire                                                */
/* ------------------------------------------------------------------ */

{
  const base: Profile = { ...EMPTY_PROFILE, orgType: "private", servesPublic: "yes", sector: "retail" }
  same(stepsFor(base).join(","), "organisation,places,result", "no place chosen: no follow-up steps")
  same(stepsFor({ ...base, established: ["us"], serves: ["us", "eu", "canada"] }).join(","), "organisation,places,us,eu,canada,result", "each place adds its step")
  // Products count whoever buys them, so a B2B firm in the EU still gets the EU step.
  same(stepsFor({ ...base, servesPublic: "no", established: ["eu"], serves: ["eu"] }).join(","), "organisation,places,eu,result", "an EU B2B product maker is asked the EU questions")
  same(stepsFor({ ...base, established: ["ni"], serves: ["ni"] }).join(","), "organisation,places,result", "Northern Ireland needs no extra step")

  same(validateStep("organisation", EMPTY_PROFILE).map((e) => e.field).join(","), "org-type,serves-public,sector", "step 1 needs its three choices")
  same(validateStep("organisation", base).length, 0, "step 1 complete")
  same(validateStep("places", base).map((e) => e.field).join(","), "established,serves", "step 2 needs both places")

  const usPublic: Profile = { ...EMPTY_PROFILE, orgType: "public", servesPublic: "yes", sector: "other", established: ["us"], serves: ["us"] }
  same(validateStep("us", usPublic).map((e) => e.field).join(","), "us-public-level,us-states,us-funding,us-comms,us-video", "US public body: level, states, funding, communications, video")
  same(
    validateStep("us", { ...usPublic, usPublicLevel: "state-local", titleIiEntity: "local", usStatesNone: true }).map((e) => e.field).join(","),
    "us-population,us-funding,us-comms,us-video",
    "a city is asked for its population",
  )
  same(
    validateStep("us", { ...usPublic, usPublicLevel: "state-local", titleIiEntity: "state", usStates: ["california"] }).map((e) => e.field).join(","),
    "us-population,us-state-branch,us-funding,us-comms,us-video",
    "a state body in California is asked for its population and its branch",
  )
  ok(!usQuestions({ ...usPublic, usPublicLevel: "state-local", titleIiEntity: "state", usStates: ["texas"] }).stateBranch, "a state body elsewhere is not asked for its branch")
  same(
    validateStep("us", { ...usPublic, usPublicLevel: "state-local", titleIiEntity: "special", usStatesNone: true, usFederalFunding: "none", usComms: "no", usVideo: "no" }).length,
    0,
    "a special district is not asked for a population",
  )
  // A public body that is not part of US government gets the Title III questions.
  const foreign = usQuestions({ ...usPublic, usPublicLevel: "other" })
  ok(foreign.premises && foreign.customers && foreign.vendor && !foreign.entity, "a foreign public body is asked about premises and customers, not about Title II")
  same(
    validateStep("us", { ...base, established: ["us"], serves: ["us"] }).map((e) => e.field).join(","),
    "us-states,us-premises,us-nationwide,us-funding,us-vendor,us-comms,us-video",
    "US private organisation: states, premises, customers, funding, suppliers, communications, video",
  )
  same(
    validateStep("us", { ...base, established: ["us"], serves: ["us"], usStatesNone: true, usPremises: "no", usNationwide: "no", usFederalFunding: "none", usVendorNone: true, usComms: "no", usVideo: "no" }).map((e) => e.field).join(","),
    "us-customer-states",
    "saying No to every state then asks which states",
  )

  same(validateStep("eu", { ...base, serves: ["eu"] }).map((e) => e.field).join(","), "eaa-products,eaa-consumers", "EU step needs the products answer and the consumer answer")
  same(validateStep("eu", { ...base, serves: ["eu"], eaaProductsNone: true, eaaConsumers: "yes" }).map((e) => e.field).join(","), "eaa-services", "then a service or None")
  same(validateStep("eu", { ...base, serves: ["eu"], eaaProductsNone: true, eaaConsumers: "yes", eaaCategories: ["ecommerce"] }).map((e) => e.field).join(","), "eaa-micro", "then the microenterprise answer")
  same(validateStep("eu", { ...base, serves: ["eu"], eaaProductsNone: true, eaaConsumers: "yes", eaaNone: true }).length, 0, "None of these needs no microenterprise answer")
  same(validateStep("eu", { ...base, serves: ["eu"], eaaConsumers: "no", eaaCategories: ["terminals"] }).length, 0, "a product maker with no consumers has nothing more to answer")
  ok(!euQuestions({ ...base, serves: ["eu"], eaaConsumers: "no" }).services, "services are asked only of those who serve EU consumers")
  same(validateStep("canada", { ...base, serves: ["canada"] }).map((e) => e.field).join(","), "ca-federal", "Canada step needs the federal answer")
  ok(canadaQuestions({ ...usPublic, established: ["canada"] }).ontarioPublicKind, "a public body in Canada is asked which kind of Ontario body it is")
  ok(!canadaQuestions({ ...base, established: ["canada"] }).ontarioPublicKind, "a business is not")

  // Answers to questions that are no longer asked are cleared.
  const stale: Profile = {
    ...base,
    established: ["uk"],
    serves: ["uk"],
    usPublicLevel: "federal",
    titleIiEntity: "state",
    titleIiPopulation: "large",
    usStateBranch: "executive",
    usPremises: "yes",
    usExemptEntity: true,
    usStates: ["california"],
    usStatesNone: true,
    usNationwide: "no",
    usCustomerStates: ["texas"],
    usCustomerStatesNone: true,
    usFederalFunding: "hhs",
    usFederalVendor: true,
    usStateLocalVendor: true,
    usVendorNone: true,
    usComms: "yes",
    usVideo: "yes",
    eaaCategories: ["ecommerce", "terminals"],
    eaaProductsNone: true,
    eaaConsumers: "yes",
    eaaMicro: "no",
    caFederallyRegulated: "yes",
    employeesOntario: 80,
    ontarioPublicKind: "government",
  }
  const cleaned = normaliseProfile(stale)
  same(
    JSON.stringify({ ...cleaned, orgType: null, servesPublic: null, sector: null, established: [], serves: [] }),
    JSON.stringify(EMPTY_PROFILE),
    "a British-only organisation keeps no US, EU or Canada answers",
  )
  for (const outcome of evaluateProfile(LAW_IDS, cleaned)) {
    if (outcome.lawId !== "uk-equality-act") same(outcome.group, "not", `stale answers do not reach ${outcome.lawId}`)
  }
  const publicInUs = normaliseProfile({ ...stale, orgType: "public", established: ["us"], serves: ["us"], usPublicLevel: "state-local", titleIiEntity: "special", usStatesNone: false })
  same(publicInUs.usPremises, null, "a US state or local body has no premises answer")
  same(publicInUs.usFederalVendor, false, "or vendor answer")
  same(publicInUs.usNationwide, null, "or customer answer")
  same(publicInUs.titleIiPopulation, null, "a special district has no population answer")
  same(publicInUs.usStateBranch, null, "or branch answer")
  same(publicInUs.usStates.join(","), "california", "but keeps its states")
  const noConsumers = normaliseProfile({ ...base, established: ["eu"], serves: ["eu"], eaaConsumers: "no", eaaCategories: ["ecommerce", "terminals"], eaaMicro: "yes", eaaNone: true })
  same(noConsumers.eaaCategories.join(","), "terminals", "without EU consumers the service ticks are dropped and the product ticks kept")
  same(noConsumers.eaaMicro, null, "and the microenterprise answer with them")
  same(noConsumers.eaaNone, false, "and the None box")

  same(parseCount("").value, null, "blank count is unanswered")
  same(parseCount(" 49 ").value, 49, "count is trimmed")
  same(parseCount("1,200").value, 1200, "thousands separator accepted")
  same(parseCount("0").value, 0, "zero is an answer")
  ok(parseCount("49x").error !== null, "letters are an error")
  ok(parseCount("-3").error !== null, "negative is an error")
  ok(parseCount("4.5").error !== null, "fractions are an error")

  // A company that does not touch the US gets the plain reason for Section 508.
  same(evaluateLaw("section-508", { ...base, established: ["uk"], serves: ["uk"] }).code, "us.no-nexus", "Section 508 with no US link")
}

console.log(`law finder: ${checks} checks passed across ${CASES.length} profiles of our own, ${CHECKER_CASES.length} fact-check profiles and ${LAW_IDS.length} laws`)
