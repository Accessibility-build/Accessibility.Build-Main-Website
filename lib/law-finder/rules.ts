// Applicability rules for the Accessibility Law Finder, one rule set per law id.
//
// Pure functions: no React, no dates, no network. A rule takes the answers and
// returns one of three groups ("likely", "may", "not") with the reason.
//
// WHERE THE CONDITIONS COME FROM
// Every condition below was read in the law's own text, or in the regulator's
// own guidance, on 28 December 2026, and was then checked by a second,
// independent read of the same sources. The `basis` line of each rule names
// the sections, `HOW_READ` says where each text was read (some official sites
// did not answer and were read in archive captures), and the supporting
// sentences and URLs are in the facts ledger kept with that review. Names,
// citations, standards, deadlines and penalties are NOT in this file: they are
// imported from lib/data by ./catalog.ts.
//
// HOW THE GROUPS ARE CHOSEN
// - "likely": the text of the law, or its regulator's guidance, covers an
//   organisation that gave these answers.
// - "may": an answer leaves a condition open or was not given, or the law's
//   reach to websites or to organisations based elsewhere rests on case law
//   rather than text.
// - "not": an answer that was actually given puts the organisation outside
//   the scope the law states.
// A wrong "not" is the most harmful result, so a rule returns "not" only on
// an explicit answer and a section that says so. Anything else is "may". A law
// whose scope could not be confirmed in a primary source is never guessed: it
// goes to "may" whenever the place matches, with FALLBACK_REASON.
//
// WHEN A LAW CHANGES: re-read the sections in `basis`, update the rule, and
// update the expected rows in scripts/tools/test-law-finder.mts.
//
// No em or en dashes in any string.

import { CALENDAR_IDS, resolveDeadline } from "@/lib/title-ii/data"
import { splitEaaCategories } from "./eaa"
import type { LawOutcome, Outcome, Place, Profile, UsState } from "./types"

/** Used whenever a law's scope could not be reduced to the questions asked. */
export const FALLBACK_REASON = "we could not reduce this law's scope to a yes or no question"

/**
 * Laws the finder covers that have no row in lib/data/accessibility-laws.ts.
 * Their names and standards come from lib/data/wcag-version-by-law.ts, which
 * already tracks them.
 */
export const SUPPLEMENTARY_LAW_IDS = ["eu-wad", "new-york-stl-103d", "california-gov-11546-7"] as const

export const STATE_NAMES: Record<UsState, string> = {
  california: "California",
  "new-york": "New York",
  colorado: "Colorado",
  florida: "Florida",
  illinois: "Illinois",
  texas: "Texas",
  massachusetts: "Massachusetts",
  missouri: "Missouri",
  utah: "Utah",
  georgia: "Georgia",
  pennsylvania: "Pennsylvania",
  "new-jersey": "New Jersey",
  connecticut: "Connecticut",
  hawaii: "Hawaii",
}

export const PLACE_NAMES: Record<Place, string> = {
  us: "the United States",
  canada: "Canada",
  uk: "Great Britain",
  ni: "Northern Ireland",
  eu: "the European Union",
  norway: "Norway",
  india: "India",
  australia: "Australia",
  japan: "Japan",
  israel: "Israel",
  other: "somewhere else",
}

/* ------------------------------------------------------------------ */
/* Facts derived once from the answers                                 */
/* ------------------------------------------------------------------ */

interface Facts {
  isPublic: boolean
  isPrivate: boolean
  in: (place: Place) => boolean
  serves: (place: Place) => boolean
  nexus: (place: Place) => boolean
  /** Public body in the US that said it is federal. */
  usFederal: boolean
  /** Public body in the US that said it is state or local. */
  usStateLocal: boolean
  /**
   * Public body that is not part of US federal, state or local government: it
   * said so, or it has no offices, premises or staff in the US at all.
   */
  usOtherPublic: boolean
  /** Public body in the US that did not say which level it is. */
  usLevelUnknown: boolean
  /** A "private entity" in ADA Title III's sense: 42 U.S.C. 12181(6). */
  titleIiiEntity: boolean
  inState: (state: UsState) => boolean
  /** Established in the US but did not say which of the listed states it is in. */
  statesUnknown: boolean
  /** Has customers or users in the state without being established there. */
  customersIn: (state: UsState) => boolean
  /** Has US customers but did not say in which states. */
  customerStatesUnknown: boolean
}

function derive(p: Profile): Facts {
  const isPublic = p.orgType === "public"
  const isPrivate = p.orgType === "private"
  const inPlace = (place: Place) => p.established.includes(place)
  const servesPlace = (place: Place) => p.serves.includes(place)
  const inUs = inPlace("us")
  const usFederal = isPublic && inUs && p.usPublicLevel === "federal"
  const usStateLocal = isPublic && inUs && p.usPublicLevel === "state-local"
  const usOtherPublic = isPublic && (!inUs || p.usPublicLevel === "other")
  const titleIiiEntity = isPrivate || usOtherPublic
  const asksCustomers = titleIiiEntity && servesPlace("us")
  return {
    isPublic,
    isPrivate,
    in: inPlace,
    serves: servesPlace,
    nexus: (place) => inPlace(place) || servesPlace(place),
    usFederal,
    usStateLocal,
    usOtherPublic,
    usLevelUnknown: isPublic && inUs && p.usPublicLevel === null,
    titleIiiEntity,
    inState: (state) => inUs && p.usStates.includes(state),
    statesUnknown: inUs && p.usStates.length === 0 && !p.usStatesNone,
    customersIn: (state) => asksCustomers && (p.usNationwide === "yes" || (p.usNationwide === "no" && p.usCustomerStates.includes(state))),
    customerStatesUnknown:
      asksCustomers && (p.usNationwide === null || (p.usNationwide === "no" && p.usCustomerStates.length === 0 && !p.usCustomerStatesNone)),
  }
}

const likely = (code: string, reason: string, extra: Partial<Outcome> = {}): Outcome => ({ group: "likely", code, reason, ...extra })
const may = (code: string, reason: string, extra: Partial<Outcome> = {}): Outcome => ({ group: "may", code, reason, ...extra })
const not = (code: string, reason: string, extra: Partial<Outcome> = {}): Outcome => ({ group: "not", code, reason, ...extra })

const noNexus = (place: Place, name: string = PLACE_NAMES[place]): Outcome =>
  not(`${place}.no-nexus`, `You told us you have no offices, premises or staff in ${name} and no customers or users there.`, { deadlineIds: [] })

/* ------------------------------------------------------------------ */
/* Rule shape                                                          */
/* ------------------------------------------------------------------ */

export interface LawRule {
  /** The sections the conditions were read in. Quotes and URLs are in the facts ledger. */
  basis: string
  /** Rows of lib/data/compliance-deadlines.ts that belong to this law. An outcome can narrow them. */
  deadlineIds: readonly string[]
  /** The three defendant-protection laws add no accessibility duty. */
  kind?: "protection"
  /**
   * The tracker's key date for this law is the day it started to apply, so it
   * is still worth showing once it has passed. Other laws' key dates are
   * deadlines for one group and would mislead everyone else.
   */
  keyDateMarksStart?: boolean
  evaluate: (p: Profile, f: Facts) => Outcome
}

/* ------------------------------------------------------------------ */
/* United States, federal                                              */
/* ------------------------------------------------------------------ */

function titleIii(p: Profile, f: Facts): Outcome {
  if (!f.nexus("us")) return noNexus("us")
  if (f.usStateLocal) {
    return not(
      "title-iii.us-public-entity",
      "You are a US state or local government body, which Title II treats as a public entity, and Title III covers private entities only (42 U.S.C. 12181(6) and (7)).",
    )
  }
  if (f.usFederal) {
    return not(
      "title-iii.federal",
      "You are a US federal body, and the Department of Justice's Title III manual says the operations of the federal executive branch are not covered by Title III (Technical Assistance Manual, III-1.1000).",
      {
        note: "Section 504 and Section 508 of the Rehabilitation Act cover federal agencies instead. The manual speaks of the executive branch, so a federal court or a body of Congress should check its own position.",
      },
    )
  }
  if (f.usLevelUnknown) {
    return may(
      "title-iii.level-unknown",
      "You are a public body in the US but did not say whether you are part of US government, and Title III treats every entity other than a State or local government as a private entity (42 U.S.C. 12181(6)).",
    )
  }
  if (!f.titleIiiEntity) {
    return may("title-iii.unanswered", "You did not say what kind of organisation you are, and Title III turns on that (42 U.S.C. 12181(6) and (7)).")
  }
  if (p.usExemptEntity) {
    return not(
      "title-iii.exempt",
      "You said you are a religious organisation, an entity controlled by one, or a private club that is not open to the public, and Title III does not apply to those (42 U.S.C. 12187).",
      {
        note: "The club exemption is the one in the Civil Rights Act of 1964 (42 U.S.C. 2000a(e)). It does not reach a club's facilities to the extent they are made available to the customers or patrons of an establishment that Act covers.",
      },
    )
  }
  const who = f.usOtherPublic
    ? "You are a public body that is not part of US state or local government, which makes you a private entity in Title III's sense (42 U.S.C. 12181(6)), and you have"
    : "You are a private organisation with"
  if (f.in("us") && p.usPremises === "yes") {
    return likely(
      "title-iii.premises",
      `${who} premises in the US that are open to the public, which is what Title III covers (42 U.S.C. 12181(7) and 12182(a)).`,
      {
        note: f.usOtherPublic
          ? "No regulation sets a website standard under Title III. The Department of Justice's guidance says the duty covers what public accommodations offer on the web. This finder does not weigh any immunity a foreign state, an international body or a tribal government may have."
          : "No regulation sets a website standard under Title III. The Department of Justice's guidance says the duty covers what public accommodations offer on the web.",
      },
    )
  }
  const noPlace = f.usOtherPublic
    ? "You are a public body that is not part of US state or local government, which makes you a private entity in Title III's sense (42 U.S.C. 12181(6)), but you have no premises open to the public in the US"
    : f.serves("us")
      ? "You have customers or users in the US but no premises open to the public there"
      : "You are established in the US but have no premises open to the public there"
  return may("title-iii.no-premises", `${noPlace}, and Title III is written around places of public accommodation (42 U.S.C. 12182(a)).`, {
    note: "The text does not settle whether an organisation with no physical place open to the public is covered. Our ADA page explains how courts have ruled.",
  })
}

/** The Title II compliance date rows for a state or local body, with the reason. */
function titleIiDates(p: Profile): { deadlineIds: string[]; note: string } {
  const both = [CALENDAR_IDS.large, CALENDAR_IDS.small]
  if (p.titleIiEntity === "state") {
    // American Samoa and the Northern Mariana Islands are "States" (42 U.S.C.
    // 12103(2), 28 CFR 35.104) with 2020 Census counts under 50,000, so a
    // state body is asked for its population like everyone else.
    if (p.titleIiPopulation === "small") {
      return {
        deadlineIds: [CALENDAR_IDS.small],
        note: "Your state or territory had fewer than 50,000 people in the 2020 Census, so you have the later date (28 CFR 35.104, total population, and 35.200(b)(2)). That is the case for American Samoa (49,710) and the Northern Mariana Islands (47,329), which the ADA counts as States (42 U.S.C. 12103(2)).",
      }
    }
    if (p.titleIiPopulation === "large") {
      return {
        deadlineIds: [CALENDAR_IDS.large],
        note: "Your state or territory had 50,000 or more people in the 2020 Census, and a state agency uses the figure of the state it belongs to, so you have the earlier date (28 CFR 35.104, total population, and 35.200(b)(1)).",
      }
    }
    return {
      deadlineIds: both,
      note: "Your date depends on your state's or territory's 2020 Census population (28 CFR 35.200(b)). American Samoa and the Northern Mariana Islands count as States and were under 50,000, so they have the later date.",
    }
  }
  const tier = p.titleIiEntity ? resolveDeadline(p.titleIiEntity, p.titleIiPopulation) : null
  return {
    deadlineIds: tier?.tier === "large" ? [CALENDAR_IDS.large] : tier?.tier === "small" ? [CALENDAR_IDS.small] : both,
    note: tier?.reason ?? "Your compliance date depends on the kind of body you are and the population figure the rule uses for you (28 CFR 35.200(b)).",
  }
}

const US_FEDERAL: Record<string, LawRule> = {
  "ada-title-ii": {
    basis: "42 U.S.C. 12103(2), 12131(1); 28 CFR 35.104, 35.200(a) and (b); US Census Bureau, 2020 Census counts for American Samoa and the Northern Mariana Islands",
    deadlineIds: [CALENDAR_IDS.large, CALENDAR_IDS.small],
    evaluate(p, f) {
      if (f.usStateLocal) {
        return likely(
          "title-ii.state-local",
          "You are a state or local government body in the US, and Title II covers any state or local government and any department, agency, special purpose district or other instrumentality of one (42 U.S.C. 12131(1)).",
          titleIiDates(p),
        )
      }
      if (f.usFederal) {
        return not(
          "title-ii.federal",
          "You are a federal body, and Title II covers state and local government, not federal agencies (42 U.S.C. 12131(1)).",
          { deadlineIds: [] },
        )
      }
      if (f.usLevelUnknown) {
        return may(
          "title-ii.level-unknown",
          "You are a public body in the US but did not say whether you are federal, state or local, or none of those, and Title II covers state and local government only (42 U.S.C. 12131(1)).",
        )
      }
      if (f.titleIiiEntity && f.nexus("us") && p.usStateLocalVendor) {
        return may(
          "title-ii.vendor",
          "You sell technology to US state or local governments, and the Title II web rule covers what a government provides 'directly or through contractual, licensing, or other arrangements' (28 CFR 35.200(a)).",
          { note: "The rule binds the government body, not its suppliers. Expect the standard to reach you through contracts and tenders." },
        )
      }
      if (!f.nexus("us")) return noNexus("us")
      if (f.usOtherPublic) {
        return not(
          "title-ii.not-us-government",
          "You are a public body but not part of a US state or local government, and Title II's public entities are State and local governments and their departments, agencies and instrumentalities, with Amtrak and commuter authorities, where 'State' means the States, the District of Columbia and the US territories the Act names (42 U.S.C. 12103(2) and 12131(1)).",
          { deadlineIds: [] },
        )
      }
      if (f.isPrivate) {
        return not(
          "title-ii.private",
          "You are a private organisation, and Title II covers state and local government bodies (42 U.S.C. 12131(1)).",
          { deadlineIds: [] },
        )
      }
      return may("title-ii.unanswered", "You did not say what kind of organisation you are, and Title II covers state and local government bodies (42 U.S.C. 12131(1)).")
    },
  },

  "ada-title-iii": {
    basis: "42 U.S.C. 12181(6), 12181(7), 12182(a), 12187, 2000a(e); DOJ, Guidance on Web Accessibility and the ADA (18 March 2022); DOJ, ADA Title III Technical Assistance Manual, III-1.1000",
    deadlineIds: [],
    evaluate: titleIii,
  },

  "section-508": {
    basis: "29 U.S.C. 794d(a)(1)(A); 48 CFR 39.203(a)",
    deadlineIds: [],
    evaluate(p, f) {
      if (f.usFederal) {
        return likely(
          "section-508.federal",
          "You are a federal department or agency, and Section 508 requires each one to make the technology it develops, procures, maintains or uses accessible (29 U.S.C. 794d(a)(1)(A)).",
        )
      }
      if (p.usFederalVendor) {
        return may(
          "section-508.vendor",
          "You sell technology to US federal agencies, and technology that agencies acquire must meet the Section 508 standards unless an exception or exemption applies (48 CFR 39.203(a)).",
          { note: "Section 508 binds the agency, not its suppliers. It reaches you through solicitations and contracts, which is why buyers ask for an Accessibility Conformance Report." },
        )
      }
      if (f.usLevelUnknown) {
        return may(
          "section-508.level-unknown",
          "You are a public body in the US but did not say whether you are federal, and Section 508 applies to federal departments and agencies (29 U.S.C. 794d(a)(1)(A)).",
        )
      }
      if (!f.nexus("us")) return noNexus("us")
      if (!f.isPublic && !f.isPrivate) {
        return may("section-508.unanswered", "You did not say what kind of organisation you are, and Section 508 applies to federal departments and agencies (29 U.S.C. 794d(a)(1)(A)).")
      }
      const who = f.isPrivate
        ? "You are a private organisation"
        : f.usStateLocal
          ? "You are a US state or local government body"
          : "You are a public body but not part of the US federal government"
      const saidNoSales = f.titleIiiEntity && (p.usVendorNone || p.usStateLocalVendor)
      return not(
        "section-508.not-federal",
        `${who}${saidNoSales ? " that does not sell technology to US federal agencies" : ""}, and Section 508 applies to federal departments and agencies (29 U.S.C. 794d(a)(1)(A)).`,
        f.titleIiiEntity && !saidNoSales
          ? { note: "If you sell technology to federal agencies, the standards reach you through their contracts (48 CFR 39.203(a))." }
          : {},
      )
    },
  },

  "section-504": {
    basis: "29 U.S.C. 794(a); 45 CFR 84.2(a), 84.10, 84.84(a) and (b); 89 FR 40066 at 40074 and footnote 28",
    deadlineIds: [CALENDAR_IDS.hhsLarge, CALENDAR_IDS.hhsSmall],
    evaluate(p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.usFederal) {
        return likely(
          "section-504.federal",
          "You are a federal body, and Section 504 covers any program or activity conducted by an Executive agency or the US Postal Service (29 U.S.C. 794(a)).",
          { deadlineIds: [] },
        )
      }
      if (p.usFederalFunding === "hhs") {
        const n = p.employees
        const deadlineIds =
          n === null ? [CALENDAR_IDS.hhsLarge, CALENDAR_IDS.hhsSmall] : n >= 15 ? [CALENDAR_IDS.hhsLarge] : [CALENDAR_IDS.hhsSmall]
        return likely(
          "section-504.hhs-recipient",
          "You receive federal financial assistance from the Department of Health and Human Services, so Section 504 covers you (29 U.S.C. 794(a)) and so does the HHS web and mobile app rule for its recipients (45 CFR 84.2(a) and 84.84).",
          {
            deadlineIds,
            standardKey: "hhs",
            note:
              n === null
                ? "Your date under the HHS rule depends on whether you have 15 or more employees (45 CFR 84.84(b))."
                : n >= 15
                  ? "With 15 or more employees you have the earlier date in the HHS rule (45 CFR 84.84(b)(1))."
                  : "With fewer than 15 employees you have the later date in the HHS rule (45 CFR 84.84(b)(2)).",
          },
        )
      }
      if (p.usFederalFunding === "other") {
        return likely(
          "section-504.recipient",
          "You receive federal financial assistance, and Section 504 covers any program or activity that does (29 U.S.C. 794(a)).",
          { deadlineIds: [], note: "The statute names no web standard. Look at the Section 504 rules of the agency that funds you." },
        )
      }
      if (p.usFederalFunding === "none" && (f.usLevelUnknown || (!f.isPublic && !f.isPrivate))) {
        return may(
          "section-504.level-unknown",
          "You told us you receive no US federal financial assistance but did not say whether you are a federal body, and Section 504 also covers any program or activity conducted by an Executive agency (29 U.S.C. 794(a)).",
          { deadlineIds: [] },
        )
      }
      if (p.usFederalFunding === "none") {
        return not(
          "section-504.no-federal-funding",
          "You told us you receive no US federal financial assistance, and Section 504 covers programs and activities that receive it and those conducted by federal Executive agencies (29 U.S.C. 794(a)).",
          {
            deadlineIds: [],
            note: "Check that answer if Medicare or Medicaid pays you. HHS's rule cites a court holding that both are federal financial assistance for Section 504 (89 FR 40074, footnote 28).",
          },
        )
      }
      return may(
        "section-504.funding-unsure",
        "You are not sure whether you receive US federal financial assistance, and Section 504 covers any program or activity that does (29 U.S.C. 794(a)).",
        {
          deadlineIds: [],
          note: "Under the HHS rule a contract to sell goods or services to an agency is not federal financial assistance (45 CFR 84.10). State Medicaid programs and the managed care plans they fund are covered (89 FR 40074).",
        },
      )
    },
  },

  cvaa: {
    basis: "47 U.S.C. 153(1), 303(u), (z), (aa) and (bb), 613(c)(2)(A), 617(a) and (b); 47 CFR 79.4(a), 79.103(a) note 1; 47 U.S.C. 255 (added in 1996, before the CVAA)",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.nexus("us")) return noNexus("us")
      const acsNote =
        "Advanced communications services are interconnected and non-interconnected VoIP, electronic messaging, interoperable video conferencing, and audio or video calling services used by inmates (47 U.S.C. 153(1)). Telecommunications services and equipment have a separate duty under 47 U.S.C. 255, which dates from 1996 and is not part of the CVAA."
      const videoText =
        "the CVAA requires captions on video programming delivered over the internet that was shown on television with captions (47 U.S.C. 613(c)(2)(A)) and sets accessibility rules for apparatus that receives, plays back or records video programming and for navigation devices (47 U.S.C. 303(u), (z), (aa) and (bb))"
      const videoNote =
        "The FCC's rules treat anyone who makes video programming available directly to the end user over the internet as a distributor (47 CFR 79.4(a)(3)), and count a video player, in hardware or software, as part of the apparatus (47 CFR 79.103(a), note 1)."
      if (p.usComms === "yes") {
        return likely(
          p.usVideo === "yes" ? "cvaa.communications-and-video" : "cvaa.communications",
          "You provide calling, messaging or video conferencing services in the US or make equipment or software for them, and the CVAA puts accessibility duties on providers of advanced communications services and on makers of the equipment and software used for them (47 U.S.C. 617(a) and (b)).",
          { note: p.usVideo === "yes" ? `${acsNote} You also said yes to video: ${videoText}. ${videoNote}` : acsNote },
        )
      }
      if (p.usVideo === "yes") {
        return likely(
          "cvaa.video",
          `You distribute online video programming that was shown on US television with captions, or make devices or software that receive, play back or record video programming, and ${videoText}.`,
          { note: videoNote },
        )
      }
      if (p.usComms === "no" && p.usVideo === "no") {
        return not(
          "cvaa.neither",
          "You told us you do not provide calling, messaging or video conferencing services in the US, distribute online video programming that was shown on US television with captions, or make equipment or software for either, and those are what the Act covers (47 U.S.C. 303, 613 and 617).",
        )
      }
      return may(
        "cvaa.unsure",
        "You did not give a firm answer on communications services or on video programming and devices, and the Act covers advanced communications services and their equipment (47 U.S.C. 617) and video programming and video apparatus (47 U.S.C. 303 and 613).",
        { note: acsNote },
      )
    },
  },
}

/* ------------------------------------------------------------------ */
/* United States, states                                               */
/* ------------------------------------------------------------------ */

interface StateStatute {
  state: UsState
  basis: string
  /** Reason for a private organisation with offices, premises or staff in the state. */
  established: string
  /** Reason for a public body in the state, where the text read covers one. */
  publicBody?: string
  /** A carve-out worth showing. */
  note?: string
}

/** The branches every state law shares once the organisation is not established in the state. */
function outsideState(state: UsState, code: string, f: Facts): Outcome {
  const name = STATE_NAMES[state]
  if (f.statesUnknown) {
    return may(`${code}.states-unknown`, `You are established in the US but did not say whether you have offices, premises or staff in ${name}.`)
  }
  if (f.customersIn(state)) {
    return may(`${code}.out-of-state`, `You have customers or users in ${name} but no offices, premises or staff there.`, {
      note: "Whether this state law reaches an organisation based elsewhere is a jurisdiction question, so check it with a lawyer.",
    })
  }
  if (f.customerStatesUnknown) {
    return may(`${code}.customers-unknown`, `You have customers or users in the US but did not say whether any of them are in ${name}.`)
  }
  if (f.usLevelUnknown || (!f.isPublic && !f.isPrivate)) {
    return may(`${code}.unanswered`, `You did not say enough about your organisation for us to place it under this ${name} law.`)
  }
  return not(
    `${code}.not-in-state`,
    f.titleIiiEntity && f.serves("us")
      ? `You told us you have no offices, premises or staff in ${name} and no customers or users there.`
      : `You told us you have no offices, premises or staff in ${name}.`,
  )
}

/**
 * The general civil rights statutes. None of the sections read names websites
 * or a technical standard, so an organisation in the state gets "may": the
 * statute covers the organisation by its text, and its reach to a website is
 * for case law.
 */
function stateStatuteOutcome(s: StateStatute, code: string, f: Facts): Outcome {
  const name = STATE_NAMES[s.state]
  if (!f.nexus("us")) return noNexus("us")
  if (f.inState(s.state)) {
    if (f.isPublic) {
      return s.publicBody
        ? may(`${code}.public-body`, s.publicBody, { note: s.note })
        : may(`${code}.public-body-unclear`, `You are a public body in ${name}, and for a public body ${FALLBACK_REASON}.`)
    }
    return may(`${code}.established`, s.established, { note: s.note })
  }
  return outsideState(s.state, code, f)
}

const NO_WEB_STANDARD = "The sections we read name no website standard, so whether your website is covered depends on case law."

const STATE_STATUTES: Record<string, StateStatute> = {
  "new-york-nyshrl": {
    state: "new-york",
    basis: "N.Y. Exec. Law 292(9), 296(2)(a)",
    established:
      "You are established in New York, where the Human Rights Law covers places of public accommodation, defined to include 'wholesale and retail stores and establishments dealing with goods or services of any kind' (Exec. Law 292(9) and 296(2)(a)).",
    publicBody:
      "You are a public body in New York, where the Human Rights Law's definition of a place of public accommodation includes places run by a state or local government entity (Exec. Law 292(9)).",
    note: `${NO_WEB_STANDARD} The definition leaves out schools, colleges and universities and places that are distinctly private.`,
  },
  florida: {
    state: "florida",
    basis: "Fla. Stat. 760.02(11), 760.08",
    established:
      "You are established in Florida, where the Civil Rights Act covers places of public accommodation, which it limits to lodgings, places that sell food to eat on the premises, gasoline stations, places of exhibition or entertainment and businesses inside them (Fla. Stat. 760.02(11) and 760.08).",
    note: "Check whether you are one of the listed kinds of establishment. The sections we read name no website standard.",
  },
  illinois: {
    state: "illinois",
    basis: "775 ILCS 5/5-101(A), 5/5-102",
    established:
      "You are established in Illinois, where the Human Rights Act bars denying the full and equal enjoyment of a place of public accommodation, a list that includes sales, rental and service establishments (775 ILCS 5/5-101(A) and 5/5-102(A)).",
    publicBody:
      "You are a public body in Illinois, where the Human Rights Act bars a public official from denying the full and equal enjoyment of the official's office or services (775 ILCS 5/5-102(C)).",
    note: `${NO_WEB_STANDARD} Public Act 104-0744 adds a new subsection (D) to section 5-102, which this result does not take into account.`,
  },
  texas: {
    state: "texas",
    basis: "Tex. Hum. Res. Code 121.002(5), 121.003, 121.0041(b)",
    established:
      "You are established in Texas, where Chapter 121 protects the full use of any public facility, which includes a retail business, commercial establishment or office building to which the general public is invited (Hum. Res. Code 121.002(5) and 121.003).",
    publicBody:
      "You are a public body in Texas, where Chapter 121 protects the full use of any public facility, which includes a public building maintained by any unit or subdivision of government (Hum. Res. Code 121.002(5) and 121.003).",
    note: "Chapter 121 sets no website standard. Its 60-day notice rule covers suits over technical standards, 'including Internet website accessibility guidelines' (121.0041(b)).",
  },
  massachusetts: {
    state: "massachusetts",
    basis: "M.G.L. ch. 272, ss. 92A, 98",
    established:
      "You are established in Massachusetts, where the public accommodations law covers any place 'which is open to and accepts or solicits the patronage of the general public' (G.L. ch. 272, ss. 92A and 98).",
    note: NO_WEB_STANDARD,
  },
  pennsylvania: {
    state: "pennsylvania",
    basis: "Pennsylvania Human Relations Act, ss. 4(l), 5(i)",
    established:
      "You are established in Pennsylvania, where the Human Relations Act covers any accommodation 'which is open to, accepts or solicits the patronage of the general public', including retail stores and establishments (sections 4(l) and 5(i)).",
    publicBody:
      "You are a public body in Pennsylvania, where the Human Relations Act's definition of a public accommodation includes 'all Commonwealth facilities and services, including such facilities and services of all political subdivisions' (section 4(l)).",
    note: `${NO_WEB_STANDARD} The definition leaves out accommodations that are distinctly private.`,
  },
  "new-jersey": {
    state: "new-jersey",
    basis: "N.J.S.A. 10:5-5(l), 10:5-12(f)(1)",
    established:
      "You are established in New Jersey, where the Law Against Discrimination covers places of public accommodation, a list that includes any 'retail shop, store, establishment, or concession dealing with goods or services of any kind' (N.J.S.A. 10:5-5(l) and 10:5-12(f)).",
    note: `${NO_WEB_STANDARD} The definition leaves out places that are distinctly private.`,
  },
  connecticut: {
    state: "connecticut",
    basis: "Conn. Gen. Stat. 46a-63(1), 46a-64(a)",
    established:
      "You are established in Connecticut, where the public accommodations statute covers 'any establishment which caters or offers its services or facilities or goods to the general public' (Conn. Gen. Stat. 46a-63 and 46a-64).",
    note: NO_WEB_STANDARD,
  },
}

const PROTECTION_NOTE = "This is a protection for defendants. It adds no accessibility duty and does not change the ADA."

const US_STATES: Record<string, LawRule> = {
  "california-unruh": {
    basis: "Cal. Civ. Code 51(b), 51(f)",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.inState("california") && !f.isPublic) {
        // 51(f) makes an ADA violation an Unruh violation, so the Act follows
        // the Title III result. The reason says only what was answered: where
        // the organisation is, and that it has public premises in the US.
        if (titleIii(p, f).group === "likely") {
          return likely(
            "unruh.ada-violation",
            "You have offices, premises or staff in California and premises open to the public in the US, and the Act covers 'all business establishments of every kind whatsoever' (Civ. Code 51(b)) and treats a violation of the ADA as a violation of the Act (Civ. Code 51(f)).",
            {
              note: "The Act names no website standard, and its words are 'business establishments': a non-profit should check that it is one. Our California page explains how courts apply the Act to websites.",
            },
          )
        }
        return may(
          "unruh.business-establishment",
          "You have offices, premises or staff in California, and the Act covers 'all business establishments of every kind whatsoever' (Civ. Code 51(b)).",
          {
            note: "The Act names no website standard. A violation of the ADA is also a violation of the Act (Civ. Code 51(f)), so read this with the ADA Title III result. Our California page explains how courts treat organisations with no public premises.",
          },
        )
      }
      if (f.inState("california")) {
        return may("unruh.public-body-unclear", `You are a public body in California, and for a public body ${FALLBACK_REASON}.`)
      }
      return outsideState("california", "unruh", f)
    },
  },

  "colorado-hb21-1110": {
    basis: "C.R.S. 24-34-301(5.4), 24-34-802(1)(b) and (c) (Session Laws 2021, ch. 402); C.R.S. 24-85-104(5) (Session Laws 2025, ch. 246)",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.isPublic && f.inState("colorado")) {
        if (f.usStateLocal) {
          return likely(
            "colorado.public-entity",
            "You are a state or local public body in Colorado, and the law bars excluding people with disabilities from the services, programs or activities of a public entity or state agency and treats failing to meet the state's technology accessibility standards as discrimination (C.R.S. 24-34-802(1)(b) and (c)).",
            { note: "A public entity is any state or local government and any department, agency, special district or other instrumentality of one (C.R.S. 24-34-301(5.4))." },
          )
        }
        if (f.usFederal) {
          return not(
            "colorado.federal",
            "You are a federal body, and the law covers a public entity, which it defines as a state or local government or a department, agency, special district or instrumentality of one, and state agencies (C.R.S. 24-34-301(5.4) and 24-34-802(1)(b)).",
          )
        }
        return may(
          "colorado.public-level-unclear",
          `You are a public body in Colorado but not a state or local one on your answers, and ${FALLBACK_REASON} for a body like yours.`,
        )
      }
      if (f.titleIiiEntity && p.usStateLocalVendor) {
        return may(
          "colorado.contractor",
          "You sell technology to US state or local governments, and a contract with a Colorado state agency or public entity must include, or is deemed to include, a duty on the contractor to comply with the state's accessibility standards and to indemnify the public body (C.R.S. 24-85-104(5)).",
          {
            note: "This matters only if one of your government customers is a Colorado state agency or public entity. It applies where the contract's primary purpose is to acquire supplies, services or construction, or to dispose of supplies, for the public body, and to contracts entered into, amended or renewed on or after the 2025 act took effect. Professional services contracts are left out, and public school contracts have matching terms in C.R.S. 22-1-135.",
          },
        )
      }
      if (f.titleIiiEntity && !p.usVendorNone && !p.usFederalVendor) {
        return may(
          "colorado.vendor-unanswered",
          "You did not say whether you sell technology to state or local governments, and a contract with a Colorado state agency or public entity carries a duty to meet the state's accessibility standards (C.R.S. 24-85-104(5)).",
        )
      }
      if (f.isPrivate) {
        return not(
          "colorado.private",
          "You are a private organisation that does not sell technology to state or local governments, and the law covers public entities and state agencies and, through their contracts, their contractors (C.R.S. 24-34-802(1)(b) and 24-85-104(5)).",
        )
      }
      if (f.isPublic && f.statesUnknown && !f.usFederal && !f.usOtherPublic) {
        return may("colorado.states-unknown", "You are a public body in the US but did not say whether you are in Colorado, and the law covers Colorado public entities and state agencies.")
      }
      if (f.isPublic && !f.usLevelUnknown) {
        return not("colorado.not-in-state", "You told us you have no offices, premises or staff in Colorado, and the law covers Colorado public entities and state agencies and their contractors.")
      }
      return may("colorado.unanswered", "You did not say enough about your organisation for us to place it under this Colorado law.")
    },
  },

  "missouri-sb907": {
    basis: "RSMo 537.1250.1(2)(b), 537.1250.2(1)",
    deadlineIds: [],
    kind: "protection",
    evaluate(_p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.inState("missouri")) {
        if (f.usStateLocal) {
          return likely(
            "missouri.public-body",
            "You are a state or local public body in Missouri, and the Act lets the state of Missouri or any political subdivision of it that is sued over website access ask a state court to rule the suit abusive (RSMo 537.1250.1(2)(b) and 537.1250.2(1)).",
            { note: PROTECTION_NOTE },
          )
        }
        return may(
          "missouri.registered-entity",
          "You have offices, premises or staff in Missouri, and the Act protects an entity that has registered with the Missouri secretary of state's office (RSMo 537.1250.1(2)(b)).",
          { note: `Check that you are registered there. ${PROTECTION_NOTE}` },
        )
      }
      return notResident(
        "missouri",
        f,
        "You told us you have no offices, premises or staff in Missouri and are not registered there, and this Act protects Missouri residents who are sued (RSMo 537.1250.1(2)(b)).",
      )
    },
  },

  "utah-sb68": {
    basis: "Utah Code 78B-3-1301(5), (10), (11); 78B-3-1302(1)",
    deadlineIds: [],
    kind: "protection",
    evaluate(_p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.inState("utah")) {
        if (f.isPublic) {
          return may("utah.public-body-unclear", `You are a public body in Utah, and for a public body ${FALLBACK_REASON}.`)
        }
        return may(
          "utah.business-in-state",
          "You have offices, premises or staff in Utah, and the law protects a business organisation with its principal place of business or registered office in Utah (Utah Code 78B-3-1301(10)(b)).",
          { note: `Offices or staff in Utah are not enough on their own, so check where your principal place of business and registered office are. ${PROTECTION_NOTE}` },
        )
      }
      return notResident(
        "utah",
        f,
        "You told us you have no offices, premises or staff in Utah and are not registered there, and this law protects Utah residents who are sued (Utah Code 78B-3-1301(10)).",
      )
    },
  },

  "georgia-hb1470": {
    basis: "O.C.G.A. 51-1-58(a)",
    deadlineIds: [],
    kind: "protection",
    evaluate(_p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.inState("georgia")) {
        return may(
          "georgia.in-state",
          "You have offices, premises or staff in Georgia, and the law protects 'a person or entity of this state' whose ADA website suit is lost on the merits, involuntarily dismissed or dismissed for lack of standing (O.C.G.A. 51-1-58(a)).",
          { note: `The section does not define 'a person or entity of this state', so check whether you are one. ${PROTECTION_NOTE}` },
        )
      }
      return notResident(
        "georgia",
        f,
        "You told us you have no offices, premises or staff in Georgia, and this law protects 'a person or entity of this state' (O.C.G.A. 51-1-58(a)).",
      )
    },
  },

  // The official text of Act 257 could not be opened (the Hawaii legislature's
  // site refused automated and browser access on 28 December 2026), so its
  // scope is not reduced to questions.
  "hawaii-act-257": {
    basis: "Not confirmed in a primary source. Fallback rule.",
    deadlineIds: [],
    evaluate(_p, f) {
      if (!f.nexus("us")) return noNexus("us")
      if (f.inState("hawaii")) {
        return may("hawaii.unverified", `You are established in Hawaii, and ${FALLBACK_REASON}.`)
      }
      if (f.customersIn("hawaii")) {
        return may("hawaii.unverified-out-of-state", `You have customers or users in Hawaii, and ${FALLBACK_REASON}.`)
      }
      return outsideState("hawaii", "hawaii", f)
    },
  },

  "new-york-stl-103d": {
    basis: "N.Y. State Technology Law 101(4), 103-d",
    deadlineIds: ["ny-stl-103d"],
    evaluate(p, f) {
      const duty =
        "section 103-d requires each state agency to conform websites it creates or modifies to the most current WCAG at Level AA, to the extent practicable, or to post a progress report (State Technology Law 103-d)"
      if (!(f.usStateLocal && f.inState("new-york"))) return notAStateBody("new-york", "ny-stl-103d", f)
      if (p.titleIiEntity === "state") {
        if (p.usStateBranch === "executive") {
          return likely(
            "ny-stl-103d.state-agency",
            `You are an executive branch body of New York State, and ${duty}.`,
            { note: "A state agency is 'any department, board, bureau, commission, division, office, council, committee or officer of the state' (State Technology Law 101(4))." },
          )
        }
        if (p.usStateBranch === "legislature-judiciary") {
          return not(
            "ny-stl-103d.legislature-or-judiciary",
            "You are part of the New York legislature or courts, and the law's definition of a state agency says 'Such term shall not include the legislature or judiciary' (State Technology Law 101(4)).",
            { deadlineIds: [] },
          )
        }
        return may(
          "ny-stl-103d.branch-unclear",
          `You are a New York State body but not clearly an executive branch one on your answers, and ${duty}.`,
          { note: "A state agency is 'any department, board, bureau, commission, division, office, council, committee or officer of the state', and the term does not include the legislature or judiciary (State Technology Law 101(4))." },
        )
      }
      if (p.titleIiEntity === "unsure" || p.titleIiEntity === null) {
        return may("ny-stl-103d.entity-unsure", `You are a public body in New York but did not say whether you are a state agency, and ${duty}.`)
      }
      return not("ny-stl-103d.local-body", "You are a local public body in New York, and section 103-d covers state agencies (State Technology Law 101(4) and 103-d).", { deadlineIds: [] })
    },
  },

  "california-gov-11546-7": {
    basis: "Cal. Gov. Code 11546.1(e), 11546.7(a)",
    deadlineIds: ["ca-gov-11546-7-cert-2027"],
    evaluate(p, f) {
      const duty =
        "section 11546.7 requires the director and chief information officer of each state agency or state entity to post a signed website accessibility certification every two years (Gov. Code 11546.7(a))"
      const definition =
        "The section uses the definitions in Gov. Code 11546.1(e): a short list of named agencies, and any 'entity within the executive branch that is under the direct authority of the Governor'."
      if (!(f.usStateLocal && f.inState("california"))) return notAStateBody("california", "ca-gov-11546-7", f)
      if (p.titleIiEntity === "state") {
        if (p.usStateBranch === "executive") {
          return likely("ca-gov-11546-7.state-entity", `You are an executive branch body of the State of California under the Governor, and ${duty}.`, { note: definition })
        }
        if (p.usStateBranch === "legislature-judiciary") {
          return not(
            "ca-gov-11546-7.legislature-or-judiciary",
            "You are part of the California legislature or courts, and section 11546.7 covers state agencies and state entities as defined in Gov. Code 11546.1(e), which are named agencies and entities 'within the executive branch that is under the direct authority of the Governor'.",
            { deadlineIds: [] },
          )
        }
        return may("ca-gov-11546-7.branch-unclear", `You are a State of California body but not clearly an executive branch one under the Governor on your answers, and ${duty}.`, {
          note: `${definition} A state university or an independently elected office should check whether it is under the Governor's direct authority.`,
        })
      }
      if (p.titleIiEntity === "unsure" || p.titleIiEntity === null) {
        return may("ca-gov-11546-7.entity-unsure", `You are a public body in California but did not say whether you are a state body, and ${duty}.`)
      }
      return not(
        "ca-gov-11546-7.local-body",
        "You are a local public body in California, and section 11546.7 covers state agencies and state entities in the executive branch (Gov. Code 11546.1(e) and 11546.7(a)).",
        { deadlineIds: [] },
      )
    },
  },
}

/** The three defendant-protection laws: not established in the state, unless that was never answered. */
function notResident(state: UsState, f: Facts, reason: string): Outcome {
  if (f.statesUnknown) {
    return may(`${state}.states-unknown`, `You are established in the US but did not say whether you have offices, premises or staff in ${STATE_NAMES[state]}.`)
  }
  return not(`${state}.not-resident`, reason)
}

/** For the two laws that bind a state's own agencies: every answer that is not a state or local body in that state. */
function notAStateBody(state: UsState, code: string, f: Facts): Outcome {
  const name = STATE_NAMES[state]
  if (!f.isPrivate && f.statesUnknown && !f.usFederal && !f.usOtherPublic) {
    return may(`${code}.states-unknown`, `You are established in the US but did not say whether you are in ${name}, and this law covers ${name} state bodies.`)
  }
  if (f.usLevelUnknown && f.inState(state)) {
    return may(`${code}.level-unknown`, `You are a public body in ${name} but did not say whether you are part of state government, which is what this law covers.`)
  }
  if (!f.isPublic && !f.isPrivate && f.inState(state)) {
    return may(`${code}.unanswered`, `You did not say what kind of organisation you are, and this law covers ${name} state agencies.`)
  }
  return not(`${code}.not-state-body`, `Your answers do not describe a state government body in ${name}, which is what this law covers.`, { deadlineIds: [] })
}

for (const [id, statute] of Object.entries(STATE_STATUTES)) {
  US_STATES[id] = {
    basis: statute.basis,
    deadlineIds: [],
    evaluate: (_p, f) => stateStatuteOutcome(statute, id.replace(/-nyshrl$/, ""), f),
  }
}

/* ------------------------------------------------------------------ */
/* European Union, United Kingdom, Norway                              */
/* ------------------------------------------------------------------ */

const EAA_TRANSITION = ["eu-eaa-transition-end"]
const MICRO_DEFINITION =
  "A microenterprise has fewer than 10 people and either an annual turnover or an annual balance sheet total of no more than EUR 2 million (Article 3(23))."

const EUROPE: Record<string, LawRule> = {
  "eu-eaa": {
    basis: "Directive (EU) 2019/882, Articles 2(1), 2(2), 3(4), 3(16), 3(21), 3(22), 3(23), 3(30), 4(5), 32(1)",
    deadlineIds: EAA_TRANSITION,
    keyDateMarksStart: true,
    evaluate(p, f) {
      if (!f.nexus("eu")) return noNexus("eu")
      const { products, services } = splitEaaCategories(p.eaaCategories)
      // No product tick and no "None of these products" tick means the question was not answered.
      const productsUnanswered = products.length === 0 && !p.eaaProductsNone
      const askProducts = (): Outcome =>
        may(
          "eaa.products-unanswered",
          "You did not say whether you make, import or distribute any of the products the Directive lists, and the Act covers those products when they are placed on the EU market, whoever buys them (Article 2(1)).",
          { deadlineIds: [] },
        )
      if (products.length > 0) {
        // Article 2(1) covers products "placed on the market", whoever buys
        // them, and Article 4(5) exempts only microenterprises providing
        // services. The 2030 transition row is about service providers.
        const alsoServices = services.length > 0 && p.eaaConsumers === "yes"
        return likely(
          "eaa.products",
          "You make, import or distribute a product that Article 2(1) of the Directive lists, for the EU market, and the Act covers those products when they are placed on the EU market, whoever buys them.",
          {
            deadlineIds: alsoServices ? EAA_TRANSITION : [],
            note: "The microenterprise exemption in Article 4(5) covers services only, so it does not take a product out of the Act.",
          },
        )
      }
      if (services.length === 0) {
        if ((p.eaaNone || p.eaaConsumers === "no") && productsUnanswered) return askProducts()
        if (p.eaaNone) {
          return not(
            "eaa.no-category",
            "You told us you place none of the listed products on the EU market and provide none of the listed services to consumers there, and the Act covers only the products and services in Article 2 of the Directive.",
            {
              deadlineIds: [],
              note: "Check the e-commerce category before relying on this. It covers any service sold to consumers at a distance through a website or app (Article 3(30)).",
            },
          )
        }
        if (p.eaaConsumers === "no") {
          return not(
            "eaa.no-eu-consumers",
            "You told us you place none of the listed products on the EU market and provide no services to consumers in the EU, and the Act covers listed products placed on the EU market and listed services provided to consumers there (Directive (EU) 2019/882, Article 2).",
            { deadlineIds: [] },
          )
        }
        return may(
          "eaa.unanswered",
          "You have offices or customers in the EU but did not say which of the Directive's products and services you offer there, and the Act applies only to the products and services in Article 2.",
          { deadlineIds: [] },
        )
      }
      // Services only from here. Article 2(2): "provided to consumers".
      if (p.eaaConsumers === "no") {
        if (productsUnanswered) return askProducts()
        return not(
          "eaa.no-eu-consumers",
          "You told us you do not provide services to consumers in the EU, and the Act covers the services it lists only when they are provided to consumers (Directive (EU) 2019/882, Article 2(2)).",
          { deadlineIds: [], note: "A consumer is a person who buys or uses the service outside their trade, business, craft or profession (Article 3(22))." },
        )
      }
      if (p.eaaConsumers !== "yes") {
        return may(
          "eaa.consumers-unanswered",
          "You ticked a service the Directive lists but did not say whether you provide it to consumers in the EU, and the Act covers those services only when they are provided to consumers (Article 2(2)).",
        )
      }
      if (p.eaaMicro === "yes") {
        if (productsUnanswered) return askProducts()
        return not(
          "eaa.micro-exempt",
          "You are a microenterprise that provides services and places none of the listed products on the market, and Article 4(5) of the Directive exempts microenterprises providing services from the service requirements.",
          {
            deadlineIds: [],
            note: `${MICRO_DEFINITION} The exemption ends when you grow past those limits, and it never covers products.`,
          },
        )
      }
      if (p.eaaMicro === "no") {
        return likely(
          "eaa.in-scope",
          "You provide a service that Article 2(2) of the Directive lists to consumers in the EU, and you are not a microenterprise.",
          { note: "The test is where your consumers are, not where you are established." },
        )
      }
      return may(
        "eaa.micro-unsure",
        "You provide a service that Article 2(2) of the Directive lists to consumers in the EU but are not sure you are a microenterprise, and Article 4(5) exempts microenterprises providing services.",
        { note: `${MICRO_DEFINITION} Assume the Act applies until you have checked.` },
      )
    },
  },

  "eu-wad": {
    basis: "Directive (EU) 2016/2102, Articles 1(2), 1(3), 1(5), 3(1), 9(1)",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.in("eu")) {
        return not("wad.not-established", "You told us you are not established in an EU Member State, and the Directive covers Member States' public sector bodies.")
      }
      if (f.isPrivate) {
        return not(
          "wad.private",
          "You are a private organisation, and the Directive covers the websites and mobile apps of public sector bodies (Directive (EU) 2016/2102, Article 1(2)).",
          { note: "A private body can still be a 'body governed by public law' if it is mostly state funded or state controlled (Article 3(1)). If that describes you, answer as a public body." },
        )
      }
      if (!f.isPublic) {
        return may("wad.unanswered", "You did not say what kind of organisation you are, and the Directive covers public sector bodies (Directive (EU) 2016/2102, Article 1(2)).")
      }
      if (p.sector === null) {
        return may(
          "wad.sector-unanswered",
          "You are a public body in the EU but did not say which sector you are in, and the Directive leaves out public service broadcasters and lets Member States leave out schools, kindergartens and nurseries (Articles 1(3) and 1(5)).",
        )
      }
      if (p.sector === "telecom-broadcasting") {
        return may(
          "wad.broadcaster-check",
          "You are a public body in the EU working in broadcasting or telecommunications, and the Directive covers public sector bodies but not public service broadcasters (Article 1(3)(a)).",
        )
      }
      if (p.sector === "education") {
        return may(
          "wad.education-check",
          "You are a public body in education in the EU, and the Directive covers public sector bodies but lets each Member State leave out schools, kindergartens and nurseries, apart from content for essential online administrative functions (Article 1(5)).",
          { note: "Check your Member State's law. Universities and other education bodies that are not schools, kindergartens or nurseries are not in that carve-out." },
        )
      }
      return likely(
        "wad.public-sector-body",
        "You are a public body in an EU Member State, and the Directive requires Member States to make the websites and mobile apps of public sector bodies accessible (Directive (EU) 2016/2102, Articles 1(2) and 3(1)).",
        { note: "The Directive leaves out public service broadcasters and NGOs that do not provide essential services or services for people with disabilities (Article 1(3))." },
      )
    },
  },

  "uk-equality-act": {
    basis: "Equality Act 2010, ss. 29(1), 29(7), 85(6), 217; SI 2018/952, regs. 3, 4(1), 11, 12",
    deadlineIds: [],
    evaluate(p, f) {
      const inGb = f.in("uk")
      const inNi = f.in("ni")
      if (!f.nexus("uk") && !f.nexus("ni")) return noNexus("uk", "the United Kingdom")
      const niNote =
        "The 2018 Regulations name the Disability Discrimination Act 1995 for public sector bodies in Northern Ireland, with the Equality Commission for Northern Ireland as the enforcement body (SI 2018/952, regulations 11(b) and 12(3)(b)). That Act was repealed for England, Wales and Scotland only, and this finder does not cover it."
      if (f.isPublic && (inGb || inNi)) {
        if (p.sector === null) {
          return may(
            "uk.sector-unanswered",
            "You are a public body in the UK but did not say which sector you are in, and the 2018 Regulations leave out public service broadcasters and schools and nurseries (SI 2018/952, regulation 4(1)).",
          )
        }
        if (p.sector === "telecom-broadcasting") {
          return may(
            "uk.public-broadcaster-check",
            "You are a public body in the UK working in broadcasting or telecommunications, and the 2018 Regulations cover public sector bodies but not public service broadcasters (SI 2018/952, regulation 4(1)(a)).",
          )
        }
        if (p.sector === "education") {
          if (!inGb) {
            return may(
              "uk.ni-public-education",
              "You are a public body in education in Northern Ireland, where the 2018 Regulations apply to public sector bodies but leave out schools and nurseries, apart from content for essential online administrative functions (SI 2018/952, regulation 4(1)(c)).",
              { note: `Section 29 of the Equality Act 2010 is not part of the law of Northern Ireland (section 217). ${niNote}` },
            )
          }
          return likely(
            "uk.public-education",
            "You are a public body in education in Great Britain, and the Equality Act 2010 puts a duty to make reasonable adjustments on schools and on anyone providing a service or exercising a public function (sections 29(7) and 85(6)).",
            {
              note: "The 2018 Regulations apply to public sector bodies but leave out schools and nurseries, apart from content for essential online administrative functions (SI 2018/952, regulation 4(1)(c)). A university or college is not in that carve-out.",
            },
          )
        }
        return likely(
          inGb ? "uk.public-sector-body" : "uk.ni-public-sector-body",
          "You are a public sector body in the UK, and the 2018 Regulations apply to the websites and mobile apps of public sector bodies (SI 2018/952, regulations 3 and 4(1)).",
          {
            note: inGb
              ? "Regulation 4(1) leaves out public service broadcasters, some non-governmental organisations, and schools and nurseries. The Equality Act's duty to make reasonable adjustments also covers public functions (section 29(7))."
              : "Regulation 4(1) leaves out public service broadcasters, some non-governmental organisations, and schools and nurseries. For a body that must comply with the Disability Discrimination Act 1995, the enforcement body is the Equality Commission for Northern Ireland, and a failure is treated as a failure to make a reasonable adjustment under that Act (regulations 11(b) and 12(3)(b)).",
          },
        )
      }
      if (inGb) {
        if (p.servesPublic === "yes") {
          return likely(
            "uk.service-provider",
            "You provide a service to the public from Great Britain, and section 29 of the Equality Act 2010 covers anyone 'concerned with the provision of a service to the public or a section of the public (for payment or not)' and puts a duty to make reasonable adjustments on them.",
            { note: "The Act names no technical standard. It is the law of England, Wales and Scotland. Section 29 is not among the few provisions that are also law in Northern Ireland (section 217(3))." },
          )
        }
        return may(
          "uk.business-customers-only",
          p.servesPublic === "no"
            ? "You are established in Great Britain but serve only other organisations, and section 29 of the Equality Act 2010 covers services 'to the public or a section of the public'."
            : "You are established in Great Britain but did not say whether you serve the public, and section 29 of the Equality Act 2010 covers services 'to the public or a section of the public'.",
          { note: "Check whether your customers count as a section of the public." },
        )
      }
      if (inNi) {
        return may(
          "uk.northern-ireland",
          "You are established in Northern Ireland, where section 29 of the Equality Act 2010 is not part of the law (section 217(3)).",
          { note: niNote },
        )
      }
      if (f.serves("uk")) {
        return may(
          "uk.from-abroad",
          "You have customers or users in Great Britain but are not established there, and section 29 of the Equality Act 2010 covers anyone providing a service to the public.",
          { note: "Whether the Act reaches a provider based abroad depends on the facts, so check." },
        )
      }
      return may(
        "uk.ni-from-abroad",
        "You have customers or users in Northern Ireland but are not established there, and section 29 of the Equality Act 2010 is not part of the law of Northern Ireland (section 217(3)).",
        { note: niNote },
      )
    },
  },

  norway: {
    basis: "Forskrift om universell utforming av IKT-løsninger (FOR-2013-06-21-732), ss. 2, 3 g, 4, 4b",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.nexus("norway")) return noNexus("norway")
      if (f.in("norway")) {
        if (f.isPublic) {
          return likely(
            "norway.public-body",
            "You are a public body in Norway, and the regulation requires public bodies' web solutions to be perceivable, operable, understandable and robust (section 4b).",
          )
        }
        if (p.servesPublic !== "yes") {
          return may(
            "norway.business-customers-only",
            p.servesPublic === "no"
              ? "You are established in Norway but serve only other organisations, and the regulation covers main solutions, which it defines as the way an enterprise informs and offers its services to the general public (sections 2 and 3 g)."
              : "You are established in Norway but did not say whether you serve the public, and the regulation covers main solutions, which it defines as the way an enterprise informs and offers its services to the general public (sections 2 and 3 g).",
            { note: "Check whether any of your web solutions is aimed at the general public." },
          )
        }
        if (!f.isPrivate) {
          return may("norway.unanswered", "You are established in Norway but did not say what kind of organisation you are, and the regulation sets different rules for private enterprises and public bodies (sections 4 and 4b).")
        }
        return likely(
          "norway.private-enterprise",
          "You are a private organisation in Norway that serves the public, and the regulation requires private enterprises' web solutions to meet WCAG 2.0 Level A and AA apart from three success criteria (section 4).",
          { note: "The regulation covers web solutions that are an organisation's main solutions aimed at or made available to users, and self-service machines (section 2)." },
        )
      }
      return may(
        "norway.from-abroad",
        "You have customers or users in Norway but are not established there, and the regulation covers web solutions aimed at or made available to users (section 2).",
        { note: "Check whether it reaches an organisation based outside Norway." },
      )
    },
  },
}

/* ------------------------------------------------------------------ */
/* Canada                                                              */
/* ------------------------------------------------------------------ */

const ACA_WAVES = ["ca-acr-ict-wave-1", "ca-acr-ict-wave-2"]
const ACA_PLANNING_NOTE =
  "Accessibility plans and progress reports have their own dates under sections 4 and 13 of the Regulations. Our deadlines list does not hold those, so work them out from your own planning cycle."
const AODA_BUSINESS_REPORTS = ["on-aoda-report-business-2026", "on-aoda-report-business-2029"]
const AODA_PUBLIC_REPORTS = ["on-aoda-report-public-2027"]

const CANADA: Record<string, LawRule> = {
  "canada-aca": {
    basis: "Accessible Canada Act, s. 7(1); Accessible Canada Regulations (SOR/2021-241), ss. 3, 4, 13, and ss. 19.4, 19.5, 19.8 as added by SOR/2025-255",
    deadlineIds: ACA_WAVES,
    evaluate(p, f) {
      if (!f.nexus("canada")) return noNexus("canada")
      if (p.caFederallyRegulated === "no") {
        return not(
          "aca.not-federally-regulated",
          "You told us you are not federally regulated, and the Act applies to federal bodies and to businesses within the legislative authority of Parliament (Accessible Canada Act, s. 7(1)).",
          { deadlineIds: [], note: "Provincial law may still apply. In Ontario that is the AODA." },
        )
      }
      if (p.caFederallyRegulated !== "yes") {
        return may(
          "aca.unsure",
          "You are not sure whether you are federally regulated, and the Act applies to federal bodies and to businesses within the legislative authority of Parliament, not to provincially regulated ones (Accessible Canada Act, s. 7(1)).",
        )
      }
      if (f.isPublic) {
        return likely(
          "aca.federal-public-sector",
          "You are a federal public sector body in Canada, and the Act applies to federal departments, agencies and Crown corporations (Accessible Canada Act, s. 7(1)(a) to (d)).",
          { note: `The dates below are for the 2025 digital rules, which are not yet in force. ${ACA_PLANNING_NOTE}` },
        )
      }
      if (!f.isPrivate) {
        return may("aca.unanswered", "You said you are federally regulated in Canada but not what kind of organisation you are, and the Act applies to federal bodies and to businesses within the legislative authority of Parliament (Accessible Canada Act, s. 7(1)).")
      }
      const n = p.employees
      if (n === null) {
        return likely(
          "aca.business-size-unknown",
          "You are a federally regulated business in Canada, and the Act applies to any business within the legislative authority of Parliament (Accessible Canada Act, s. 7(1)(e)).",
          { note: `Which duties you have depends on your average number of employees: the planning duties start at 10 and the 2025 digital rules at 100. ${ACA_PLANNING_NOTE}` },
        )
      }
      if (n >= 100) {
        const excluded = p.sector === "telecom-broadcasting" || p.sector === "transport"
        return likely(
          "aca.business-100-plus",
          "You are a federally regulated business in Canada with 100 or more employees, and the 2025 digital rules reach businesses with an average of 100 or more employees over the preceding three years (Accessible Canada Regulations, ss. 19.4, 19.5 and 19.8).",
          {
            note: `${
              excluded
                ? "The digital rules are not yet in force. Broadcasting and telecommunications entities and transportation service providers are left out of the public-facing web page duty in section 19.5, but the training and employee-facing page duties still apply."
                : "The digital rules are not yet in force. They cover web pages created or updated on or after the dates below."
            } ${ACA_PLANNING_NOTE}`,
          },
        )
      }
      if (n >= 10) {
        return likely(
          "aca.business-10-to-99",
          "You are a federally regulated business in Canada, so the Act applies to you (Accessible Canada Act, s. 7(1)(e)), but with fewer than 100 employees you are outside the 2025 digital rules (Accessible Canada Regulations, ss. 19.4 and 19.5).",
          { deadlineIds: [], note: `The Act's planning and reporting sections still apply from an average of 10 employees. ${ACA_PLANNING_NOTE}` },
        )
      }
      return may(
        "aca.business-under-10",
        "You are a federally regulated business in Canada, so the Act covers you (s. 7(1)(e)), but the Regulations exempt an entity with an average of fewer than 10 employees from the Act's planning and reporting sections (s. 3).",
        { deadlineIds: [], note: "The 2025 digital rules start at an average of 100 employees. Check your average over the period the Regulations use." },
      )
    },
  },

  "canada-aoda": {
    basis: "O. Reg. 191/11, ss. 1(3), 2, 14(1), 14(2), 14(4), 14(5), 86.1, Schedule 1",
    deadlineIds: [...AODA_BUSINESS_REPORTS, ...AODA_PUBLIC_REPORTS],
    evaluate(p, f) {
      if (!f.nexus("canada")) return noNexus("canada")
      const n = p.employeesOntario
      if (n === 0 || (n === null && !f.in("canada"))) {
        return not(
          "aoda.no-ontario-employees",
          n === 0
            ? "You told us you have no employees in Ontario, and the regulation applies to organisations with at least one (O. Reg. 191/11, s. 1(3))."
            : "You told us you have no offices, premises or staff in Canada, so no employees in Ontario, and the regulation applies to organisations with at least one employee there (O. Reg. 191/11, s. 1(3)).",
          { deadlineIds: [] },
        )
      }
      if (n === null) {
        return may(
          "aoda.count-unknown",
          "You did not say how many employees you have in Ontario, and the regulation applies from one employee there and its website rule from 50 (O. Reg. 191/11, ss. 1(3), 2 and 14).",
          { deadlineIds: [] },
        )
      }
      if (p.caFederallyRegulated === "yes") {
        return may(
          "aoda.federally-regulated",
          `You have employees in Ontario but told us you are federally regulated, and for a federally regulated organisation ${FALLBACK_REASON}.`,
          { deadlineIds: [] },
        )
      }
      if (f.isPublic) {
        if (p.ontarioPublicKind === "government") {
          return likely(
            "aoda.government-of-ontario",
            "You are the Government of Ontario or the Legislative Assembly, and the regulation requires your internet and intranet websites and web content to conform with WCAG 2.0 Level AA (O. Reg. 191/11, ss. 1(3) and 14(1)).",
            { deadlineIds: [], note: "You file the accessibility report annually (s. 86.1(3)). Our deadlines list has no row for that yearly report." },
          )
        }
        if (p.ontarioPublicKind === "designated") {
          return likely(
            "aoda.public-sector",
            "You are a designated public sector organization with employees in Ontario, and the regulation requires designated public sector organizations to make their internet websites and web content conform with WCAG 2.0 (O. Reg. 191/11, ss. 1(3) and 14(2)).",
            {
              deadlineIds: AODA_PUBLIC_REPORTS,
              note: "Designated public sector organizations are every municipality and the bodies in Schedule 1 and in the table the regulation points to (s. 2). They file the accessibility report every two years (s. 86.1(3)).",
            },
          )
        }
        return likely(
          "aoda.public-kind-unknown",
          "You are a public body with employees in Ontario, and the regulation applies to the Government of Ontario, the Legislative Assembly, every designated public sector organization and every other organisation that provides goods, services or facilities to the public or other third parties and has at least one employee in Ontario (O. Reg. 191/11, s. 1(3)).",
          {
            deadlineIds: [],
            note: "The website rule in section 14 binds the Government of Ontario, the Legislative Assembly and designated public sector organizations, so check which you are. The first two report annually and designated public sector organizations every two years (s. 86.1(3)), which is why no date is shown.",
          },
        )
      }
      if (n >= 50) {
        return likely(
          "aoda.large-organization",
          "You have 50 or more employees in Ontario, which makes you a large organization whose internet websites and web content must conform with WCAG 2.0 Level AA (O. Reg. 191/11, ss. 2 and 14).",
          {
            deadlineIds: AODA_BUSINESS_REPORTS,
            note: "The rule leaves out success criteria 1.2.4 and 1.2.5 and applies to content published after 1 January 2012, except where meeting it is not practicable (s. 14(4) and (5)). Large organizations file the accessibility report every three years (s. 86.1(3)).",
          },
        )
      }
      return likely(
        n >= 20 ? "aoda.small-organization-reports" : "aoda.small-organization",
        "You have fewer than 50 employees in Ontario, so the regulation applies to you as a small organization (O. Reg. 191/11, ss. 1(3) and 2), but its website rule binds only designated public sector and large organizations (s. 14(2)).",
        {
          deadlineIds: n >= 20 ? AODA_BUSINESS_REPORTS : [],
          note:
            n >= 20
              ? "With at least 20 but fewer than 50 employees you file the accessibility report every three years, on the customer service standards only (O. Reg. 191/11, s. 86.1(1)(b) and (3))."
              : "With fewer than 20 employees you are exempt from filing accessibility reports (O. Reg. 191/11, s. 86.1(1)(a)).",
        },
      )
    },
  },
}

/* ------------------------------------------------------------------ */
/* Asia-Pacific and other                                              */
/* ------------------------------------------------------------------ */

function fallbackByPlace(place: Place, code: string): LawRule["evaluate"] {
  return (_p, f) => {
    if (f.in(place)) return may(`${code}.unverified`, `You are established in ${PLACE_NAMES[place]}, and ${FALLBACK_REASON}.`)
    if (f.serves(place)) {
      return may(`${code}.unverified-from-abroad`, `You have customers or users in ${PLACE_NAMES[place]}, and ${FALLBACK_REASON}.`)
    }
    return noNexus(place)
  }
}

const REST_OF_WORLD: Record<string, LawRule> = {
  "india-rpwd-ict": {
    basis: "Rights of Persons with Disabilities Act, 2016, ss. 2(i), 2(v), 40, 46; RPwD Rules 2017, r. 15(1)(c)(iii) (G.S.R. 359(E))",
    deadlineIds: [],
    evaluate(p, f) {
      if (!f.nexus("india")) return noNexus("india")
      if (f.in("india")) {
        if (p.servesPublic !== "yes") {
          return may(
            "india.business-customers-only",
            p.servesPublic === "no"
              ? "You are established in India but serve only other organisations, and the Act's time limit binds service providers and its accessibility standards are for facilities and services 'provided to the public' (Rights of Persons with Disabilities Act, 2016, ss. 40 and 46)."
              : "You are established in India but did not say whether you serve the public, and the Act's time limit binds service providers and its accessibility standards are for facilities and services 'provided to the public' (Rights of Persons with Disabilities Act, 2016, ss. 40 and 46).",
            { note: "Rule 15 has named IS 17802 for websites and apps since 2023. Read the India page for how far that rule can be enforced today." },
          )
        }
        return likely(
          "india.service-provider",
          "You are established in India and serve the public, and the Act requires service providers 'whether Government or private' to follow the accessibility rules made for facilities and services 'provided to the public' (Rights of Persons with Disabilities Act, 2016, ss. 40 and 46).",
          { note: "Rule 15 has named IS 17802 for websites and apps since 2023. Read the India page for how far that rule can be enforced today." },
        )
      }
      return may(
        "india.from-abroad",
        "You have customers or users in India but are not established there, and the Act's duties fall on establishments and service providers (Rights of Persons with Disabilities Act, 2016, ss. 2(i) and 46).",
        { note: "Draft amendment rules are not yet in force. Read the India page for what they would change before deciding." },
      )
    },
  },

  "australia-dda": {
    basis: "Disability Discrimination Act 1992 (Cth), ss. 4 (services), 12(2), 24; AHRC, Guidelines on equal access to digital goods and services, chapter 1",
    deadlineIds: [],
    evaluate(_p, f) {
      if (!f.nexus("australia")) return noNexus("australia")
      if (f.in("australia")) {
        return likely(
          "dda.provider",
          "You provide goods or services in Australia, and section 24 of the Act makes it unlawful for anyone who provides goods or services, 'whether for payment or not', to discriminate on the ground of disability.",
          { note: "The Australian Human Rights Commission's guidelines treat websites and other digital goods and services as covered by section 24." },
        )
      }
      return may(
        "dda.from-abroad",
        "You have customers or users in Australia but are not established there, and the Act applies throughout Australia to those who provide goods or services (ss. 12(2) and 24).",
        { note: "Whether it reaches a provider based abroad depends on the facts, so check." },
      )
    },
  },

  // No primary source for a scope test was opened for these two, so they use
  // the fallback: "may" whenever the place matches.
  "japan-jis": {
    basis: "Not confirmed in a primary source. Fallback rule.",
    deadlineIds: [],
    evaluate: fallbackByPlace("japan", "japan"),
  },
  "israel-is5568": {
    basis: "Not confirmed in a primary source. Fallback rule.",
    deadlineIds: [],
    evaluate: fallbackByPlace("israel", "israel"),
  },
}

/** One rule set per law id. */
export const LAW_RULES: Record<string, LawRule> = {
  ...US_FEDERAL,
  ...US_STATES,
  ...EUROPE,
  ...CANADA,
  ...REST_OF_WORLD,
}

/** Laws whose scope could not be confirmed in a primary source. Listed on the page. */
export const UNVERIFIED_LAW_IDS: string[] = Object.entries(LAW_RULES)
  .filter(([, rule]) => rule.basis.startsWith("Not confirmed"))
  .map(([id]) => id)

/* ------------------------------------------------------------------ */
/* Where each law's text was read                                      */
/* ------------------------------------------------------------------ */

const ARCHIVE = "because the official site did not answer from our network"

/**
 * One sentence per law on where its text was read on 28 December 2026. Shown
 * on the page, so it must stay exactly true: "read live" means the official
 * site itself; anything else says what was read instead.
 */
export const HOW_READ: Record<string, string> = {
  "ada-title-ii": "US Code on govinfo.gov and the Code of Federal Regulations on ecfr.gov, read live. Census counts on census.gov.",
  "ada-title-iii": "US Code on govinfo.gov, read live, with the Department of Justice's web guidance on ada.gov and its Title III Technical Assistance Manual on archive.ada.gov.",
  "section-508": "US Code on govinfo.gov and the Federal Acquisition Regulation on ecfr.gov, read live.",
  "section-504": "US Code on govinfo.gov, the HHS rule on ecfr.gov and its preamble on federalregister.gov, read live.",
  cvaa: "US Code on govinfo.gov and the Federal Communications Commission's rules on ecfr.gov, read live.",
  "california-unruh": "California Legislative Information (leginfo.legislature.ca.gov), read live.",
  "california-gov-11546-7": "California Legislative Information (leginfo.legislature.ca.gov), read live, in the version of section 11546.1 operative from 1 July 2026.",
  "new-york-nyshrl": "New York State Senate legislation site (nysenate.gov), read live. The New York City Human Rights Law was not read, so this result rests on the state law only.",
  "new-york-stl-103d": "New York State Senate legislation site (nysenate.gov), read live.",
  "colorado-hb21-1110": "Colorado session laws on leg.colorado.gov, read live: Session Laws 2021, chapter 402 (HB21-1110) and Session Laws 2025, chapter 246 (HB25-1152).",
  florida: "Florida Legislature statutes site (leg.state.fl.us), read live.",
  illinois: `Illinois General Assembly site (ilga.gov), read in Internet Archive captures of 7 October 2025 and 9 January 2026 ${ARCHIVE}. Public Act 104-0744 adds a subsection (D) to section 5-102 (read in an archive capture of 1 November 2026). This result does not take that subsection into account, and we have not confirmed when it takes effect.`,
  texas: "Texas Constitution and Statutes site (statutes.capitol.texas.gov), read live.",
  massachusetts: `Massachusetts Legislature site (malegislature.gov), read in Internet Archive captures of 10 December 2025 and 20 December 2026 ${ARCHIVE}.`,
  pennsylvania: "Pennsylvania General Assembly site (legis.state.pa.us), read live.",
  "new-jersey":
    "Read in the New Jersey Division on Civil Rights' courtesy copy of the Law Against Discrimination (current through 18 October 2024), which is not the official text. A second, independent check confirmed section 10:5-5(l) on the Legislature's statutes site.",
  connecticut: `Connecticut General Assembly site (cga.ct.gov), read in an Internet Archive capture of 9 December 2026 ${ARCHIVE}.`,
  "missouri-sb907": "Truly agreed and finally passed bill on the Missouri House site (documents.house.mo.gov), read live.",
  "utah-sb68": `Enrolled bill on the Utah Legislature site (le.utah.gov), read in an Internet Archive capture of 4 November 2026 ${ARCHIVE}.`,
  "georgia-hb1470": "Bill as passed on the Georgia General Assembly site (legis.ga.gov), read live.",
  "hawaii-act-257": "Not read. The Hawaii Legislature's site refused access, so this law's scope is not reduced to questions.",
  "eu-eaa": "Directive text from the EU Publications Office (publications.europa.eu), read live.",
  "eu-wad": "Directive text from the EU Publications Office (publications.europa.eu), read live.",
  "uk-equality-act": "legislation.gov.uk, read live.",
  norway: "Lovdata (lovdata.no), read live in Norwegian.",
  "canada-aca":
    "Act as assented on parl.ca and the regulations in the Canada Gazette, Part II (gazette.gc.ca), read live. The consolidated texts on the Justice Laws site were read in Internet Archive captures of November 2026, because that site did not let us in.",
  "canada-aoda": "Ontario e-Laws (ontario.ca/laws) and the Government of Ontario's reporting page, read live.",
  "india-rpwd-ict": "Gazette of India copies of the Act and of the 2023 amendment rules on Indian government sites, read live. The 2026 draft rules could not be opened, so nothing here rests on their text.",
  "australia-dda": "Federal Register of Legislation (legislation.gov.au) and the Australian Human Rights Commission's guidelines (humanrights.gov.au), read live.",
  "japan-jis": "Not read. No primary source for a scope test was opened, so this law's scope is not reduced to questions.",
  "israel-is5568": "Not read. No primary source for a scope test was opened, so this law's scope is not reduced to questions.",
}

/** Laws whose scope sections were read only in an archive capture of the official page. */
export const ARCHIVE_ONLY_LAW_IDS: string[] = ["illinois", "massachusetts", "connecticut", "utah-sb68"]

/** Laws read in a regulator's courtesy copy and not in the official text. */
export const COURTESY_COPY_LAW_IDS: string[] = ["new-jersey"]

/**
 * The result for one law. A law with no rule here (a new row in the data file)
 * is never guessed: it is shown as "may" with the fallback reason until someone
 * writes its rule.
 */
export function evaluateLaw(lawId: string, profile: Profile): LawOutcome {
  const rule = LAW_RULES[lawId]
  if (!rule) {
    return { lawId, group: "may", code: "fallback.no-rule", reason: `This law is new to our list, and ${FALLBACK_REASON} yet.` }
  }
  return { lawId, ...rule.evaluate(profile, derive(profile)) }
}

export function evaluateProfile(lawIds: readonly string[], profile: Profile): LawOutcome[] {
  return lawIds.map((id) => evaluateLaw(id, profile))
}
