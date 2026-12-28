// Accessibility calendar for 2027: conferences, awareness days, standards
// meetings and the legal deadlines the site already tracks.
//
// Feeds /resources/accessibility-calendar-2027 and its calendar feed at
// /resources/accessibility-calendar-2027/calendar.ics.
//
// Rules for editing:
// - A conference date goes in only if the organiser has published the 2027
//   date itself (its own site, or its own listing on a ticketing site, which
//   the row's `sourceLabel` then says). Listings, news posts and other
//   calendars are for finding the organiser's page, never the proof.
// - `id` is permanent. It is the calendar UID stem (<id>@accessibility.build),
//   so a changed date keeps the same id or subscribers get a duplicate event.
//   Ids start with "conf-", "day-" or "std-" so they can never collide with an
//   id in ./compliance-deadlines.ts.
// - `confidence` says which kind of date a row has, and the page prints it:
//   "verified": the owner's page prints the 2027 date.
//   "fixed": the owner states a fixed day of the year, without a year.
//   "computed": we worked the 2027 date out from a rule the owner states.
//   Put the owner's wording or rule in `rule`. Never mark a fixed day or a
//   computed date "verified".
// - `format`, `cost` and `keyDates` are set only when the organiser's page
//   says so in words. A venue alone does not make an event "in person". A
//   key date needs its year printed by the organiser; otherwise quote the
//   organiser in `note`.
// - `sequence` starts at 0. Add one whenever a published row's date, place or
//   name changes, so calendar apps replace the old event.
// - An event whose organiser has not published 2027 dates goes in
//   `unannouncedEvents` with what the organiser's site showed for 2026. Never
//   a guessed date.
// - Legal deadlines are NOT copied here. They are read from
//   ./compliance-deadlines.ts when the calendar is built, and they stay out of
//   this page's feed because /compliance/deadlines/calendar.ics already
//   carries them.
// - The EN 301 549 citation status comes from ./en-301-549-citation.ts. This
//   file and the page add no date claim of their own about it.
// - Scope: an organisation's main conference, convention or trade fair. Regional
//   shows run beside a main event (Naidex North and South), consumer expos
//   held next to a listed conference (the Abilities Expos) and leadership,
//   board or chapter meetings are left out. The page states this rule.
// - On every review, change CALENDAR_LAST_CHECKED_* and each row's
//   `verifiedOn` only for the rows that were opened again.
// - No em or en dashes in any string. Ranges are written "8 to 12".

import {
  DEADLINES_REVIEWED_ISO,
  DEADLINE_STATUS_META,
  complianceDeadlines,
  type ComplianceDeadline,
  type DeadlineRegion,
} from "./compliance-deadlines"
import { EN_301_549_V4_CITATION, EN_301_549_V4_CITATION_SENTENCE } from "./en-301-549-citation"

export const CALENDAR_YEAR = 2027
export const CALENDAR_LAST_CHECKED_ON = "28 December 2026"
export const CALENDAR_LAST_CHECKED_ISO = "2026-12-28"
export const CALENDAR_ROUTE = "/resources/accessibility-calendar-2027"
export const CALENDAR_FEED_PATH = "/resources/accessibility-calendar-2027/calendar.ics"

// ---------- types ----------

export type CalendarEventType = "conference" | "awareness" | "legal" | "standards"
export type CalendarRegion =
  | "worldwide"
  | "us"
  | "canada"
  | "europe"
  | "middle-east-africa"
  | "asia-pacific"
  | "latin-america"
export type CalendarFormat = "in-person" | "online" | "hybrid"
/**
 * Which kind of date a row of ours has. "verified": the owner's page prints the
 * 2027 date. "fixed": the owner states a fixed day of the year, without a year.
 * "computed": we worked the date out from a rule the owner states.
 */
export type CalendarConfidence = "verified" | "fixed" | "computed"

export const CALENDAR_TYPES: { slug: CalendarEventType; label: string; plural: string }[] = [
  { slug: "conference", label: "Conference", plural: "Conferences and events" },
  { slug: "awareness", label: "Awareness day", plural: "Awareness days and observances" },
  { slug: "legal", label: "Legal deadline", plural: "Legal deadlines" },
  { slug: "standards", label: "Standards", plural: "Standards dates" },
]

export const CALENDAR_REGIONS: { slug: CalendarRegion; label: string }[] = [
  { slug: "worldwide", label: "Worldwide or online" },
  { slug: "us", label: "United States" },
  { slug: "canada", label: "Canada" },
  { slug: "europe", label: "Europe, including the UK and Ireland" },
  { slug: "middle-east-africa", label: "Middle East and Africa" },
  { slug: "asia-pacific", label: "Asia and the Pacific" },
  { slug: "latin-america", label: "Latin America" },
]

export const CALENDAR_FORMATS: { slug: CalendarFormat; label: string }[] = [
  { slug: "in-person", label: "In person" },
  { slug: "online", label: "Online" },
  { slug: "hybrid", label: "In person and online" },
]

interface KeyDate {
  /** What happens on the date, as the organiser describes it. */
  label: string
  /** ISO date, YYYY-MM-DD. */
  date: string
}

export interface ConferenceEvent {
  /** Stable slug. Doubles as the .ics UID stem and the page anchor. Never change it. */
  id: string
  /** "conference" for accessibility events, "standards" for a standards body's own meeting. */
  type: "conference" | "standards"
  name: string
  organiser: string
  /** ISO dates, YYYY-MM-DD. `end` is the last day, inclusive. */
  start: string
  end: string
  /** Venue, where the organiser names one. */
  venue?: string
  /**
   * The city as the organiser gives it. The country is added by us where the
   * organiser prints only the city or state. Both are left out for online
   * events, and when the organiser names no place at all.
   */
  city?: string
  country?: string
  region: CalendarRegion
  /** Only when the organiser's page says so in words. A venue alone is not a stated format. */
  format?: CalendarFormat
  /** Only what the organiser's page states. */
  cost?: string
  /** One sentence on what the event is, in our own words. */
  summary: string
  /** Call for proposals and registration dates, only where the organiser states them. */
  keyDates?: KeyDate[]
  note?: string
  /** The organiser's own page, where the dates were read. */
  url: string
  /** What that page is, when it is not simply the organiser's event page. */
  sourceLabel?: string
  /** Revision number for calendar apps. Add one when the date, place or name changes. */
  sequence?: number
  verifiedOn: string
  confidence: CalendarConfidence
}

export interface Observance {
  /** Stable slug. Doubles as the .ics UID stem and the page anchor. Never change it. */
  id: string
  name: string
  /** ISO dates, YYYY-MM-DD. `end` is the last day, inclusive. */
  start: string
  end: string
  /** Who designates or runs the day. */
  designatedBy: string
  /** How the date is set, in the designating body's terms. */
  rule: string
  region: CalendarRegion
  /** Where it is observed, when the region's own name is not precise enough. */
  where?: string
  note?: string
  /** The designating body's page for the day. */
  url: string
  /** The page the date or rule was read on, when it is not `url`. */
  sourceUrl?: string
  sourceLabel: string
  /** Revision number for calendar apps. Add one when the date or name changes. */
  sequence?: number
  verifiedOn: string
  confidence: CalendarConfidence
}

export interface UnannouncedEvent {
  id: string
  name: string
  organiser: string
  /** What the organiser's own site showed about the latest edition. */
  lastHeld: string
  /** What the site said, or did not say, about 2027. */
  status: string
  url: string
  checkedOn: string
}

const CHECKED = CALENDAR_LAST_CHECKED_ISO

// ---------- conferences and events ----------
// Each row was read on the organiser's own site on the `verifiedOn` date.

export const conferenceEvents: ConferenceEvent[] = [
  {
    id: "conf-abilities-accessibility-conference-la-2027",
    type: "conference",
    name: "Abilities International Accessibility Conference, Los Angeles",
    organiser: "Abilities International Accessibility Conference",
    start: "2027-01-14",
    end: "2027-01-15",
    venue: "Long Beach Convention Center",
    city: "Long Beach, California",
    country: "United States",
    region: "us",
    format: "in-person",
    summary:
      "A day and a half of in-person, hands-on learning for rehabilitation and assistive technology professionals, with 10 hours of continuing education, held beside the Abilities Expo.",
    url: "https://www.abilitiesconference.com/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-apa-national-conference-2027",
    type: "conference",
    name: "APA National Conference",
    organiser: "Accessibility Professionals Association",
    start: "2027-01-20",
    end: "2027-01-22",
    city: "San Antonio, Texas",
    country: "United States",
    region: "us",
    cost: "Regular rates from 19 December to 13 January: US$620 for members, US$945 for non-members.",
    summary: "Three days on accessibility of the built environment, with national and Texas speakers.",
    keyDates: [{ label: "Registration closes", date: "2027-01-13" }],
    url: "https://www.apaaccess.org/APA-National-Conference/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-atia-2027",
    type: "conference",
    name: "ATIA 2027",
    organiser: "Assistive Technology Industry Association",
    start: "2027-01-22",
    end: "2027-01-24",
    venue: "Orlando World Center Marriott",
    city: "Orlando, Florida",
    country: "United States",
    region: "us",
    format: "hybrid",
    cost: "The organiser lists free and paid registration options.",
    summary: "Assistive technology conference and exhibition, running Friday to Sunday.",
    note: "Pre-conference seminars begin on the Thursday before.",
    url: "https://www.atia.org/conference/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-zero-project-conference-2027",
    type: "conference",
    name: "Zero Project Conference 2027",
    organiser: "Essl Foundation (Zero Project)",
    start: "2027-02-10",
    end: "2027-02-12",
    venue: "United Nations Office at Vienna",
    city: "Vienna",
    country: "Austria",
    region: "europe",
    cost: "Free to attend, but admission is by invitation only, the Zero Project's conferences page says.",
    summary:
      "Annual global meeting on innovation for disability inclusion. The 2027 topics are independent living, political participation and assistive technology.",
    url: "https://zeroproject.org/conferences/zero-project-conference-2027",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-perth-digital-accessibility-conference-2027",
    type: "conference",
    name: "Perth Digital Accessibility Conference 2027",
    organiser: "Perth Digital A11y Group",
    start: "2027-02-11",
    end: "2027-02-11",
    venue: "Edith Cowan University, City Campus",
    city: "Perth",
    country: "Australia",
    region: "asia-pacific",
    format: "hybrid",
    summary: "One-day conference on digital accessibility, held in person and online.",
    note: "The dates come from the organiser's own listing on the ticketing site Humanitix.",
    url: "https://events.humanitix.com/perth-digital-accessibility-conference-2027",
    sourceLabel: "Perth Digital A11y Group, the organiser's Humanitix listing",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-axe-con-2027",
    type: "conference",
    name: "axe-con 2027",
    organiser: "Deque Systems",
    start: "2027-02-23",
    end: "2027-02-24",
    region: "worldwide",
    format: "online",
    cost: "Free to register.",
    summary: "Two-day virtual conference on building, testing and delivering accessible digital products.",
    note: "The call for presenters is closed.",
    url: "https://www.deque.com/axe-con/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-csun-at-conference-2027",
    type: "conference",
    name: "CSUN Assistive Technology Conference",
    organiser: "California State University, Northridge, Center on Disabilities",
    start: "2027-03-08",
    end: "2027-03-12",
    venue: "Anaheim Marriott",
    city: "Anaheim, California",
    country: "United States",
    region: "us",
    summary: "The 42nd annual CSUN Assistive Technology Conference.",
    note: "All calls for submissions are closed.",
    url: "https://www.csun.edu/cod/conference",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-tenbroek-disability-law-symposium-2027",
    type: "conference",
    name: "Jacobus tenBroek Disability Law Symposium",
    organiser: "National Federation of the Blind",
    start: "2027-03-18",
    end: "2027-03-19",
    city: "Baltimore, Maryland",
    country: "United States",
    region: "us",
    summary: "Annual disability law symposium.",
    note: "The organiser's page says \"Registration closes March 4\", without a year.",
    url: "https://nfb.org/programs-services/legal-program/jacobus-tenbroek-disability-law-symposium",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-naidex-2027",
    type: "conference",
    name: "Naidex 2027",
    organiser: "Naidex",
    start: "2027-03-23",
    end: "2027-03-24",
    venue: "NEC Birmingham",
    city: "Birmingham",
    country: "United Kingdom",
    region: "europe",
    cost: "Free ticket.",
    summary: "Two-day exhibition and talks on disability, accessibility and independent living.",
    url: "https://www.naidex.co.uk/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-abilities-accessibility-conference-ny-2027",
    type: "conference",
    name: "Abilities International Accessibility Conference, New York Metro",
    organiser: "Abilities International Accessibility Conference",
    start: "2027-04-29",
    end: "2027-04-30",
    venue: "New Jersey Convention and Expo Center",
    city: "Edison, New Jersey",
    country: "United States",
    region: "us",
    format: "in-person",
    summary:
      "A day and a half of in-person, hands-on learning for rehabilitation and assistive technology professionals, with 10 hours of continuing education, held beside the Abilities Expo.",
    url: "https://www.abilitiesconference.com/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-resna-2027",
    type: "conference",
    name: "RESNA 2027 at Abilities International",
    organiser: "RESNA",
    start: "2027-04-29",
    end: "2027-04-30",
    city: "Edison, New Jersey",
    country: "United States",
    region: "us",
    summary:
      "RESNA's conference, held inside the New York Metro Abilities International Accessibility Conference: sessions, workshops, scientific papers and a student design challenge.",
    keyDates: [
      { label: "Student paper and student design challenge submissions", date: "2027-01-22" },
      { label: "Scientific papers submission", date: "2027-02-05" },
      { label: "Developer's Showcase submission", date: "2027-02-26" },
    ],
    note: "The deadline for workshops and sessions has passed.",
    url: "https://www.resna.org/Events/RESNA-2027-Conference",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-w4a-2027",
    type: "conference",
    name: "Web for All Conference (W4A) 2027",
    organiser: "Web for All Conference",
    start: "2027-05-10",
    end: "2027-05-11",
    city: "Dublin",
    country: "Ireland",
    region: "europe",
    summary:
      "The 24th International Web for All Conference, a research conference on web accessibility, co-located with the 2027 ACM Web Conference.",
    keyDates: [
      { label: "Full paper submission", date: "2027-02-12" },
      { label: "Accessibility Challenge and Doctoral Consortium submissions", date: "2027-03-19" },
    ],
    note: "Deadlines are Anywhere on Earth. Registration is handled through the ACM Web Conference website.",
    url: "https://www.w4a.info/2027/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-john-slatin-accessu-2027",
    type: "conference",
    name: "John Slatin AccessU 2027",
    organiser: "Knowbility",
    start: "2027-05-11",
    end: "2027-05-14",
    // The organiser's page names no venue, city or country. "us" is our
    // inference from the organiser's Austin, Texas mailing address, and the
    // note says so.
    region: "us",
    format: "in-person",
    cost: "Ticket for all four days: US$695 until 12 January 2027, then US$795 until 12 March 2027.",
    summary:
      "Hands-on accessibility training conference: a day of pre-conference workshops on 11 May, then the general conference.",
    keyDates: [
      { label: "Pre-sale prices end", date: "2027-01-12" },
      { label: "Early bird prices end", date: "2027-03-12" },
    ],
    note: "The organiser's page names no venue, city or country. It says most sessions will be held in person and that virtual attendance for some sessions is being worked out. We file it under United States only because the organiser, Knowbility, gives an Austin, Texas mailing address on that page.",
    url: "https://knowbility.org/programs/john-slatin-accessu-2027",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-un-cosp20-crpd-2027",
    type: "conference",
    name: "COSP20: Conference of States Parties to the Convention on the Rights of Persons with Disabilities",
    organiser: "United Nations Department of Economic and Social Affairs",
    start: "2027-06-09",
    end: "2027-06-11",
    venue: "United Nations Headquarters",
    city: "New York",
    country: "United States",
    region: "us",
    summary:
      "The twentieth session of the Conference of States Parties to the United Nations Convention on the Rights of Persons with Disabilities.",
    url: "https://social.desa.un.org/issues/disability/cosp",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-hlaa-convention-2027",
    type: "conference",
    name: "HLAA 2027 Convention",
    organiser: "Hearing Loss Association of America",
    start: "2027-06-24",
    end: "2027-06-26",
    venue: "InterContinental Buckhead Atlanta Hotel",
    city: "Atlanta",
    country: "United States",
    region: "us",
    summary: "The Hearing Loss Association of America's 2027 convention.",
    note: "The organiser's page is titled HLAA 2027 Convention and gives the dates as June 24-26.",
    url: "https://www.hearingloss.org/get-involved/hlaa-convention/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-nfb-national-convention-2027",
    type: "conference",
    name: "National Federation of the Blind National Convention",
    organiser: "National Federation of the Blind",
    start: "2027-07-02",
    end: "2027-07-07",
    city: "Austin, Texas",
    country: "United States",
    region: "us",
    summary: "The National Federation of the Blind's 2027 national convention.",
    url: "https://nfb.org/get-involved/national-convention",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-ahead-annual-conference-2027",
    type: "conference",
    name: "AHEAD Annual Conference",
    organiser: "Association on Higher Education And Disability (AHEAD)",
    start: "2027-07-12",
    end: "2027-07-16",
    venue: "The Baird Center",
    city: "Milwaukee, Wisconsin",
    country: "United States",
    region: "us",
    format: "in-person",
    summary: "AHEAD's 2027 annual conference, marking its 50th anniversary.",
    note: "AHEAD lists this conference under its In-Person Events. Its Annual Conference page says registration opens in March of each year.",
    url: "https://www.ahead.org/events-learning/in-person/annual-conference/future-conferences",
    sourceLabel: "AHEAD, Future Annual Conferences",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-disability-in-global-conference-2027",
    type: "conference",
    name: "Disability:IN Global Conference and Expo",
    organiser: "Disability:IN",
    start: "2027-07-19",
    end: "2027-07-22",
    city: "Denver",
    country: "United States",
    region: "us",
    format: "hybrid",
    summary: "Business conference and expo on disability inclusion, with virtual passes for selected content.",
    url: "https://www.disabilityin.org/conference",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-acb-conference-convention-2027",
    type: "conference",
    name: "American Council of the Blind Conference and Convention",
    organiser: "American Council of the Blind",
    start: "2027-07-23",
    end: "2027-07-30",
    city: "Jacksonville, Florida",
    country: "United States",
    region: "us",
    summary: "The American Council of the Blind's 2027 conference and convention.",
    note: "The dates come from ACB's news release of 3 August 2026, which says nothing about the 2027 format.",
    url: "https://www.acb.org/american-council-blinds-2026-conference-and-convention-showcases-innovation-advocacy-and-community",
    sourceLabel: "American Council of the Blind, news release of 3 August 2026",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-aaate-2027",
    type: "conference",
    name: "AAATE 2027",
    organiser: "Association for the Advancement of Assistive Technology in Europe",
    start: "2027-09-08",
    end: "2027-09-10",
    venue: "Thomas More University of Applied Sciences",
    city: "Mechelen",
    country: "Belgium",
    region: "europe",
    summary: "The 19th conference of the Association for the Advancement of Assistive Technology in Europe.",
    note: "Two pre-conference days on 6 and 7 September.",
    url: "https://aaate2027.eu/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-rehacare-2027",
    type: "conference",
    name: "REHACARE 2027",
    organiser: "Messe Düsseldorf",
    start: "2027-09-15",
    end: "2027-09-18",
    city: "Düsseldorf",
    country: "Germany",
    region: "europe",
    summary: "Trade fair for rehabilitation, prevention, inclusion and care.",
    url: "https://www.rehacare.com/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-wfd-world-congress-2027",
    type: "conference",
    name: "XX World Congress of the World Federation of the Deaf",
    organiser: "World Federation of the Deaf",
    start: "2027-09-19",
    end: "2027-09-23",
    city: "Abu Dhabi",
    country: "United Arab Emirates",
    region: "middle-east-africa",
    summary:
      "The twentieth world congress of the World Federation of the Deaf. Its theme is \"Sign Languages: Always and Everywhere\".",
    url: "https://wfdeaf.org/world-congress/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-m-enabling-summit-2027",
    type: "conference",
    name: "M-Enabling Summit 2027",
    organiser: "G3ict",
    start: "2027-09-26",
    end: "2027-09-29",
    venue: "Hilton Baltimore Inner Harbor",
    city: "Baltimore, Maryland",
    country: "United States",
    region: "us",
    summary: "Conference on digital accessibility and inclusive technology.",
    note: "The organiser's site showed the 2027 dates and venue above the 2026 programme when we checked.",
    url: "https://m-enabling.com/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-acm-assets-2027",
    type: "conference",
    name: "ASSETS 2027",
    organiser: "ACM SIGACCESS",
    start: "2027-10-24",
    end: "2027-10-27",
    city: "Tokyo",
    country: "Japan",
    region: "asia-pacific",
    summary: "The 29th International ACM SIGACCESS Conference on Computers and Accessibility.",
    url: "https://assets27.sigaccess.org/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "conf-closing-the-gap-2027",
    type: "conference",
    name: "Closing The Gap Conference",
    organiser: "Closing The Gap",
    start: "2027-10-25",
    end: "2027-10-27",
    venue: "Mystic Lake Center and Casino Hotel",
    city: "Prior Lake, Minnesota",
    country: "United States",
    region: "us",
    summary:
      "The 45th annual conference on assistive technology in special education, rehabilitation and everyday living.",
    note: "The organiser had not opened its call for proposals when we checked.",
    url: "https://www.closingthegap.com/conference/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "std-w3c-tpac-2027",
    type: "standards",
    name: "W3C TPAC 2027",
    organiser: "World Wide Web Consortium (W3C)",
    start: "2027-12-06",
    end: "2027-12-10",
    venue: "Westin Playa Bonita Panama",
    city: "Panama City",
    country: "Panama",
    region: "latin-america",
    summary:
      "W3C's main meeting of the year for its community. It is not an accessibility conference. It is listed because W3C publishes WCAG and WAI-ARIA.",
    url: "https://www.w3.org/events/tpac/2027/tpac-2027/",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
]

// ---------- awareness days and observances ----------
// Three kinds, carried by `confidence` and spelled out in `rule`:
// "verified" (the body's page prints the 2027 date), "fixed" (a fixed day of
// the year, stated without a year) and "computed" (worked out from the body's
// rule). Only World Hearing Day, GAAD and World Sight Day printed the 2027
// date when we checked.

export const observances: Observance[] = [
  {
    id: "day-world-braille-day-2027",
    name: "World Braille Day",
    start: "2027-01-04",
    end: "2027-01-04",
    designatedBy: "United Nations General Assembly, resolution A/RES/73/161",
    rule: "4 January. The United Nations page gives the day without printing the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/braille-day",
    sourceUrl: "https://www.un.org/en/observances/braille-day/background",
    sourceLabel: "United Nations, World Braille Day background",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-world-hearing-day-2027",
    name: "World Hearing Day",
    start: "2027-03-03",
    end: "2027-03-03",
    designatedBy: "World Health Organization",
    rule: "3 March each year. WHO's page lists 3 March 2027.",
    region: "worldwide",
    url: "https://www.who.int/campaigns/world-hearing-day",
    sourceLabel: "World Health Organization, World Hearing Day",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "day-world-down-syndrome-day-2027",
    name: "World Down Syndrome Day",
    start: "2027-03-21",
    end: "2027-03-21",
    designatedBy: "United Nations General Assembly, resolution A/RES/66/149",
    rule: "21 March each year, the United Nations page says. It does not print the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/down-syndrome-day",
    sourceLabel: "United Nations, World Down Syndrome Day",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-world-autism-awareness-day-2027",
    name: "World Autism Awareness Day",
    start: "2027-04-02",
    end: "2027-04-02",
    designatedBy: "United Nations General Assembly, resolution A/RES/62/139",
    rule: "2 April. The United Nations page gives the day without printing the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/autism-day",
    sourceLabel: "United Nations, World Autism Awareness Day",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-global-accessibility-awareness-day-2027",
    name: "Global Accessibility Awareness Day (GAAD)",
    start: "2027-05-20",
    end: "2027-05-20",
    designatedBy: "GAAD Foundation",
    rule: "The third Thursday of May. The GAAD Foundation's site prints Thursday 20 May 2027.",
    region: "worldwide",
    url: "https://accessibility.day/",
    sourceLabel: "GAAD Foundation",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "day-national-accessability-week-canada-2027",
    name: "National AccessAbility Week (Canada)",
    start: "2027-05-30",
    end: "2027-06-05",
    designatedBy: "Government of Canada",
    rule: "Starts on the last Sunday in May every year, the Government of Canada says. In 2027 that is 30 May, and we count the week to Saturday 5 June, as the 2026 week ran Sunday to Saturday.",
    region: "canada",
    note: "The Government of Canada's page still showed the 2026 dates when we checked.",
    url: "https://www.canada.ca/en/employment-social-development/campaigns/national-accessability-week.html",
    sourceLabel: "Government of Canada, National AccessAbility Week",
    verifiedOn: CHECKED,
    confidence: "computed",
  },
  {
    id: "day-international-albinism-awareness-day-2027",
    name: "International Albinism Awareness Day",
    start: "2027-06-13",
    end: "2027-06-13",
    designatedBy: "United Nations General Assembly, resolution A/RES/69/170",
    rule: "13 June. The United Nations page gives the day without printing the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/albinism-day",
    sourceUrl: "https://www.un.org/en/observances/albinism-day/resources",
    sourceLabel: "United Nations, International Albinism Awareness Day resources",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-international-day-of-deafblindness-2027",
    name: "International Day of Deafblindness",
    start: "2027-06-27",
    end: "2027-06-27",
    designatedBy: "United Nations General Assembly, resolution A/RES/79/294",
    rule: "27 June of each year, in the words of the resolution. The United Nations page does not print the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/deafblindness-day",
    sourceLabel: "United Nations, International Day of Deafblindness",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-ada-anniversary-2027",
    name: "Americans with Disabilities Act: 37th anniversary",
    start: "2027-07-26",
    end: "2027-07-26",
    designatedBy: "Marked by the ADA National Network, which runs the ADA anniversary toolkit",
    rule: "The ADA was signed into law on 26 July 1990, the toolkit says, so we count 26 July 2027 as the 37th anniversary. The toolkit showed the 2026 anniversary when we checked.",
    region: "us",
    url: "https://www.adaanniversary.org/",
    sourceLabel: "ADA National Network, ADA anniversary toolkit",
    verifiedOn: CHECKED,
    confidence: "computed",
  },
  {
    id: "day-international-day-of-sign-languages-2027",
    name: "International Day of Sign Languages",
    start: "2027-09-23",
    end: "2027-09-23",
    designatedBy: "United Nations General Assembly, resolution A/RES/72/161",
    rule: "23 September. The United Nations page gives the day without printing the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/sign-languages-day",
    sourceLabel: "United Nations, International Day of Sign Languages",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-ndeam-2027",
    name: "National Disability Employment Awareness Month (United States)",
    start: "2027-10-01",
    end: "2027-10-31",
    designatedBy:
      "United States Congress, which designated the month in 1988. The Department of Labor hosts the campaign.",
    rule: "The Department of Labor calls it an annual recognition and its page described October 2026 when we checked. October 2027 is our reading of that.",
    region: "us",
    url: "https://www.dol.gov/agencies/odep/initiatives/ndeam",
    sourceLabel: "U.S. Department of Labor, Office of Disability Employment Policy",
    verifiedOn: CHECKED,
    confidence: "computed",
  },
  {
    id: "day-world-cerebral-palsy-day-2027",
    name: "World Cerebral Palsy Day",
    start: "2027-10-06",
    end: "2027-10-06",
    designatedBy:
      "World Cerebral Palsy Day, founded in 2012 by the Cerebral Palsy Alliance (Australia) and United Cerebral Palsy (USA). Its site says the day is not yet formally recognised by the United Nations.",
    rule: "Every year on 6 October, the organisers' site says. It does not print the 2027 date.",
    region: "worldwide",
    url: "https://worldcpday.org/",
    sourceUrl: "https://worldcpday.org/about/",
    sourceLabel: "World Cerebral Palsy Day, About",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-world-mental-health-day-2027",
    name: "World Mental Health Day",
    start: "2027-10-10",
    end: "2027-10-10",
    designatedBy:
      "World Federation for Mental Health, which lists the day among its activities. The World Health Organization also runs a campaign page for it.",
    rule: "10 October. The federation's World Mental Health Day site gives October 10th and WHO's page says 10 October. Neither printed the 2027 date when we checked.",
    region: "worldwide",
    url: "https://wmhdofficial.com/",
    sourceUrl: "https://wfmh.global/who-we-are/history",
    sourceLabel: "World Federation for Mental Health, History",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-world-sight-day-2027",
    name: "World Sight Day",
    start: "2027-10-14",
    end: "2027-10-14",
    designatedBy: "International Agency for the Prevention of Blindness",
    rule: "The second Thursday of October. The agency's site prints Thursday 14 October 2027.",
    region: "worldwide",
    url: "https://www.iapb.world/world_sight_day",
    sourceLabel: "International Agency for the Prevention of Blindness, World Sight Day",
    verifiedOn: CHECKED,
    confidence: "verified",
  },
  {
    id: "day-white-cane-safety-day-2027",
    name: "White Cane Safety Day, also called White Cane Awareness Day (United States)",
    start: "2027-10-15",
    end: "2027-10-15",
    designatedBy: "United States law: 36 U.S.C. 142 lets the President proclaim it each year",
    rule: "15 October. The law names the day without a year. The National Federation of the Blind calls it White Cane Awareness Day.",
    region: "us",
    url: "https://nfb.org/programs-services/blind-equality-achievement-month/white-cane-awareness-day",
    sourceUrl:
      "https://www.govinfo.gov/content/pkg/USCODE-2023-title36/html/USCODE-2023-title36-subtitleI-partA-chap1-sec142.htm",
    sourceLabel: "36 U.S.C. 142, White Cane Safety Day",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
  {
    id: "day-world-usability-day-2027",
    name: "World Usability Day",
    start: "2027-11-11",
    end: "2027-11-11",
    designatedBy: "World Usability Day, the organisation behind the day",
    rule: "The second Thursday in November, the organisers' site says. In 2027 that is 11 November by our count.",
    region: "worldwide",
    note: "The organisers' site did not state the 2027 date when we checked.",
    url: "https://worldusabilityday.org/",
    sourceLabel: "World Usability Day",
    verifiedOn: CHECKED,
    confidence: "computed",
  },
  {
    id: "day-international-day-of-persons-with-disabilities-2027",
    name: "International Day of Persons with Disabilities",
    start: "2027-12-03",
    end: "2027-12-03",
    designatedBy: "United Nations General Assembly, resolution 47/3",
    rule: "3 December. The United Nations page gives the day without printing the 2027 date.",
    region: "worldwide",
    url: "https://www.un.org/en/observances/day-of-persons-with-disabilities",
    sourceUrl: "https://www.un.org/en/observances/day-of-persons-with-disabilities/background",
    sourceLabel: "United Nations, International Day of Persons with Disabilities background",
    verifiedOn: CHECKED,
    confidence: "fixed",
  },
]

// ---------- dates not announced yet ----------
// The organiser's own site showed no 2027 date on the checked date. `lastHeld`
// is what that site showed about the latest edition. No guessed dates.

export const unannouncedEvents: UnannouncedEvent[] = [
  {
    id: "a11yto-conf",
    name: "#a11yTO Conf",
    organiser: "#a11yTO",
    lastHeld: "22 and 23 October 2026, in Toronto.",
    status: "No 2027 date on the organiser's site.",
    url: "https://conf.a11yto.com/",
    checkedOn: CHECKED,
  },
  {
    id: "techshare-pro",
    name: "TechShare Pro",
    organiser: "AbilityNet",
    lastHeld: "18 and 19 November 2026, in London and online.",
    status: "No 2027 date on the organiser's site.",
    url: "https://abilitynet.org.uk/techsharepro",
    checkedOn: CHECKED,
  },
  {
    id: "accessing-higher-ground",
    name: "Accessing Higher Ground",
    organiser: "Association on Higher Education And Disability (AHEAD)",
    lastHeld: "16 to 20 November 2026, in Denver, Colorado, with a virtual conference.",
    status: "No 2027 date on the conference site.",
    url: "https://accessinghigherground.org/",
    checkedOn: CHECKED,
  },
  {
    id: "a11y-camp-australia",
    name: "A11y Camp Australia",
    organiser: "A11y Bytes",
    lastHeld: "23 to 25 November 2026, at ICC Sydney.",
    status: "No 2027 listing from the organiser.",
    url: "https://events.humanitix.com/a11y-camp-australia-2026",
    checkedOn: CHECKED,
  },
  {
    id: "inclusive-design-24",
    name: "Inclusive Design 24 (#id24)",
    organiser: "Inclusive Design 24",
    lastHeld: "24 September 2026, online and free.",
    status: "No 2027 date on the organiser's site.",
    url: "https://inclusivedesign24.org/",
    checkedOn: CHECKED,
  },
  {
    id: "wordpress-accessibility-day",
    name: "WordPress Accessibility Day",
    organiser: "WP Accessibility Day",
    lastHeld: "7 and 8 October 2026, streamed online and free.",
    status: "No 2027 date on the organiser's site.",
    url: "https://wpaccessibility.day/",
    checkedOn: CHECKED,
  },
  {
    id: "sight-tech-global",
    name: "Sight Tech Global",
    organiser: "Vista Center for the Blind and Visually Impaired",
    lastHeld: "8 and 9 December 2026, online.",
    status: "The site has a form to be told when 2027 registration opens. No 2027 date.",
    url: "https://sighttechglobal.com/",
    checkedOn: CHECKED,
  },
  {
    id: "icchp",
    name: "ICCHP",
    organiser: "ICCHP",
    lastHeld: "15 to 17 July 2026, at Masaryk University in Brno, Czech Republic.",
    status: "No date for a later edition on the conference site.",
    url: "https://icchp.org/",
    checkedOn: CHECKED,
  },
  {
    id: "zero-project-conference-india",
    name: "Zero Project Conference India",
    organiser: "Youth4Jobs, with the Zero Project",
    lastHeld: "8 September 2026, in Mumbai.",
    status: "No 2027 date on the Zero Project site.",
    url: "https://zeroproject.org/about/zero-project-india",
    checkedOn: CHECKED,
  },
  {
    id: "accessibility-days-italy",
    name: "Accessibility Days (Italy)",
    organiser: "Accessibility Days APS",
    lastHeld:
      "The organiser says the event is held around Global Accessibility Awareness Day in May. Sapienza University of Rome hosted the 2026 edition.",
    status: "No 2027 date on the organiser's site.",
    url: "https://accessibilitydays.it/",
    checkedOn: CHECKED,
  },
  {
    id: "microsoft-ability-summit",
    name: "Microsoft Ability Summit",
    organiser: "Microsoft",
    lastHeld: "Microsoft's accessibility page lists Ability Summit 2026 as a past event and gives no date for it.",
    status: "No 2027 date on that page.",
    url: "https://www.microsoft.com/en-us/accessibility",
    checkedOn: CHECKED,
  },
  {
    id: "inclusive-africa-conference",
    name: "Inclusive Africa Conference",
    organiser: "Inclusive Africa Conference",
    lastHeld: "The site's home page showed no dates for an earlier edition.",
    status: "The site says the 2027 conference is coming soon. No date.",
    url: "https://inclusiveafrica.org/",
    checkedOn: CHECKED,
  },
  {
    id: "international-week-of-deaf-people",
    name: "International Week of Deaf People",
    organiser: "World Federation of the Deaf",
    lastHeld:
      "21 to 27 September 2026. A 2020 page on the federation's site says the week is held during the last full week of September.",
    status:
      "No 2027 page on the federation's site. Its World Congress runs from 19 to 23 September 2027 in Abu Dhabi, so we have not computed a week.",
    url: "https://wfdeaf.org/international-week-of-deaf-people-2026/",
    checkedOn: CHECKED,
  },
  {
    id: "uk-disability-history-month",
    name: "UK Disability History Month",
    organiser: "UK Disability History Month",
    lastHeld: "19 November to 19 December 2026.",
    status: "No 2027 dates on the organiser's site.",
    url: "https://ukdhm.org/",
    checkedOn: CHECKED,
  },
]

/**
 * Standards watch item. The sentence is read from ./en-301-549-citation.ts and
 * printed as it stands, so it changes when that file does. Nothing here or on
 * the page adds a date claim of its own about the citation.
 */
export const EN_301_549_WATCH = {
  name: "EN 301 549 V4.1.1 in the Official Journal of the European Union",
  sentence: EN_301_549_V4_CITATION_SENTENCE,
  cited: EN_301_549_V4_CITATION.cited,
  sourceLabel: EN_301_549_V4_CITATION.expectedSourceLabel,
  sourceUrl: EN_301_549_V4_CITATION.expectedSourceUrl,
  href: "/compliance/en-301-549-v4",
}

// ---------- the merged calendar ----------

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

/** "8 March 2027" from "2027-03-08". */
export function formatCalendarDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** Label parts for a date or a range: "8" and "12 March 2027", or "30 May" and "5 June 2027". */
export function dateLabels(start: string, end: string): { startLabel: string; endLabel: string | null } {
  if (start === end) return { startLabel: formatCalendarDate(start), endLabel: null }
  const [sy, sm, sd] = start.split("-").map(Number)
  const [ey, em] = end.split("-").map(Number)
  if (sy === ey && sm === em) return { startLabel: String(sd), endLabel: formatCalendarDate(end) }
  if (sy === ey) return { startLabel: `${sd} ${MONTHS[sm - 1]}`, endLabel: formatCalendarDate(end) }
  return { startLabel: formatCalendarDate(start), endLabel: formatCalendarDate(end) }
}

/** "8 to 12 March 2027". */
export function formatDateRange(start: string, end: string): string {
  const { startLabel, endLabel } = dateLabels(start, end)
  return endLabel ? `${startLabel} to ${endLabel}` : startLabel
}

export function getTypeLabel(type: CalendarEventType): string {
  return CALENDAR_TYPES.find((t) => t.slug === type)?.label ?? type
}

export function getFormatLabel(format: CalendarFormat): string {
  return CALENDAR_FORMATS.find((f) => f.slug === format)?.label ?? format
}

/**
 * Where an event is, as the organiser gives it. Null when the organiser names
 * no venue, city or country, so nothing is put in a calendar's location field.
 */
export function locationFor(event: ConferenceEvent): string | null {
  if (event.format === "online") return "Online"
  const parts = [event.venue, event.city, event.country].filter(Boolean)
  return parts.length > 0 ? parts.join(", ") : null
}

/** The same, for the page, which always shows a line. */
export function placeFor(event: ConferenceEvent): string {
  return locationFor(event) ?? "Place not named on the organiser's page"
}

/** One row of the calendar as the page shows it. Plain data, safe to pass to a client component. */
export interface CalendarRow {
  id: string
  type: CalendarEventType
  typeLabel: string
  name: string
  /** The owner's page: organiser, designating body or primary legal source. */
  url: string
  start: string
  end: string
  startLabel: string
  endLabel: string | null
  /** True when the day itself is an expectation (legal rows only). */
  approx: boolean
  monthKey: string
  monthLabel: string
  region: CalendarRegion
  /** Null unless the organiser states the format in words. */
  format: CalendarFormat | null
  formatLabel: string | null
  place: string
  /** For a calendar file's LOCATION. Null when the organiser names no place, and for observances and deadlines. */
  location: string | null
  /** "Organiser", "Designated by" or "Applies to", with its value. */
  byLabel: string
  byValue: string
  summary: string | null
  /** Legal rows: what has to happen by the date, and the standard the rule names. */
  what: string | null
  standard: string | null
  rule: string | null
  cost: string | null
  keyDates: { label: string; date: string; dateLabel: string }[]
  note: string | null
  /** Legal rows: the status wording from the deadlines calendar. */
  status: string | null
  challenged: boolean
  /** Which kind of date this is. "unverified" can only come from the deadlines data. */
  confidence: CalendarConfidence | "unverified"
  /** The kind of date in words, shown on the page and in the calendar file. */
  confidenceLabel: string
  sourceLabel: string
  sourceUrl: string
  verifiedOn: string
  verifiedOnLabel: string
  /** Revision number for calendar apps (SEQUENCE). */
  sequence: number
  /** A single-event .ics for our own rows. Null for legal rows, which have their own feed. */
  icsHref: string | null
  /** Legal rows: the entry on the deadlines calendar. */
  detailsHref: string | null
}

const DEADLINE_REGION_MAP: Record<DeadlineRegion, CalendarRegion> = {
  "us-federal": "us",
  "us-states": "us",
  eu: "europe",
  "uk-ireland": "europe",
  canada: "canada",
  other: "worldwide",
}

const OBSERVED_IN: Record<CalendarRegion, string> = {
  worldwide: "Worldwide",
  us: "United States",
  canada: "Canada",
  europe: "Europe",
  "middle-east-africa": "Middle East and Africa",
  "asia-pacific": "Asia and the Pacific",
  "latin-america": "Latin America",
}

/** The kind of date, in words. Printed on every row so no row claims more than its source shows. */
const EVENT_CONFIDENCE_LABEL: Record<CalendarConfidence, string> = {
  verified: "2027 dates printed by the organiser",
  fixed: "Fixed day of the year, stated by the organiser without a year",
  computed: "Computed by us from a rule the organiser states",
}

const OBSERVANCE_CONFIDENCE_LABEL: Record<CalendarConfidence, string> = {
  verified: "2027 date printed by the designating body",
  fixed: "Fixed day of the year, stated by the designating body without a year",
  computed: "Computed by us from what the designating body states",
}

function monthParts(iso: string): { monthKey: string; monthLabel: string } {
  const [y, m] = iso.split("-").map(Number)
  return { monthKey: iso.slice(0, 7), monthLabel: `${MONTHS[m - 1]} ${y}` }
}

function conferenceRow(event: ConferenceEvent): CalendarRow {
  return {
    id: event.id,
    type: event.type,
    typeLabel: event.type === "standards" ? "Standards body meeting" : getTypeLabel("conference"),
    name: event.name,
    url: event.url,
    start: event.start,
    end: event.end,
    ...dateLabels(event.start, event.end),
    approx: false,
    ...monthParts(event.start),
    region: event.region,
    format: event.format ?? null,
    formatLabel: event.format ? getFormatLabel(event.format) : null,
    place: placeFor(event),
    location: locationFor(event),
    byLabel: "Organiser",
    byValue: event.organiser,
    summary: event.summary,
    what: null,
    standard: null,
    rule: null,
    cost: event.cost ?? null,
    keyDates: (event.keyDates ?? []).map((k) => ({ ...k, dateLabel: formatCalendarDate(k.date) })),
    note: event.note ?? null,
    status: null,
    challenged: false,
    confidence: event.confidence,
    confidenceLabel: EVENT_CONFIDENCE_LABEL[event.confidence],
    sourceLabel: event.sourceLabel ?? event.name,
    sourceUrl: event.url,
    verifiedOn: event.verifiedOn,
    verifiedOnLabel: formatCalendarDate(event.verifiedOn),
    sequence: event.sequence ?? 0,
    icsHref: `${CALENDAR_FEED_PATH}?id=${event.id}`,
    detailsHref: null,
  }
}

function observanceRow(day: Observance): CalendarRow {
  return {
    id: day.id,
    type: "awareness",
    typeLabel: getTypeLabel("awareness"),
    name: day.name,
    url: day.url,
    start: day.start,
    end: day.end,
    ...dateLabels(day.start, day.end),
    approx: false,
    ...monthParts(day.start),
    region: day.region,
    format: null,
    formatLabel: null,
    place: day.where ?? OBSERVED_IN[day.region],
    location: null,
    byLabel: "Designated by",
    byValue: day.designatedBy,
    summary: null,
    what: null,
    standard: null,
    rule: day.rule,
    cost: null,
    keyDates: [],
    note: day.note ?? null,
    status: null,
    challenged: false,
    confidence: day.confidence,
    confidenceLabel: OBSERVANCE_CONFIDENCE_LABEL[day.confidence],
    sourceLabel: day.sourceLabel,
    sourceUrl: day.sourceUrl ?? day.url,
    verifiedOn: day.verifiedOn,
    verifiedOnLabel: formatCalendarDate(day.verifiedOn),
    sequence: day.sequence ?? 0,
    icsHref: `${CALENDAR_FEED_PATH}?id=${day.id}`,
    detailsHref: null,
  }
}

/** A standards body's own date in the deadlines data (ETSI or W3C), which is not a legal deadline. */
function isStandardsBodyDate(row: ComplianceDeadline): boolean {
  return /\b(ETSI|W3C)\b/.test(row.jurisdiction)
}

const LEGAL_CONFIDENCE_LABEL: Record<ComplianceDeadline["confidence"], string> = {
  verified: "Read in the primary source",
  derived: "Computed from a cycle the law states",
  unverified: "Not re-confirmed in the primary source",
}

function deadlineRow(row: ComplianceDeadline): CalendarRow {
  const standards = isStandardsBodyDate(row)
  return {
    id: row.id,
    type: standards ? "standards" : "legal",
    typeLabel: standards ? "Standards body date" : getTypeLabel("legal"),
    name: row.title,
    url: row.sourceUrl,
    start: row.date,
    end: row.date,
    ...dateLabels(row.date, row.date),
    approx: Boolean(row.dateApprox),
    ...monthParts(row.date),
    region: DEADLINE_REGION_MAP[row.region],
    format: null,
    formatLabel: null,
    place: row.jurisdiction,
    location: null,
    byLabel: "Applies to",
    byValue: row.appliesTo,
    summary: row.description,
    what: row.requirement,
    standard: row.standard ?? null,
    rule: row.cadence ?? null,
    cost: null,
    keyDates: [],
    note: row.note ?? null,
    status: DEADLINE_STATUS_META[row.status].label,
    challenged: Boolean(row.challenged),
    confidence: row.confidence === "derived" ? "computed" : row.confidence,
    confidenceLabel: LEGAL_CONFIDENCE_LABEL[row.confidence],
    sourceLabel: row.sourceLabel,
    sourceUrl: row.sourceUrl,
    // A row added or re-read after the last full review carries its own date.
    verifiedOn: row.checkedOn ?? DEADLINES_REVIEWED_ISO,
    verifiedOnLabel: formatCalendarDate(row.checkedOn ?? DEADLINES_REVIEWED_ISO),
    sequence: 0,
    icsHref: null,
    detailsHref: `/compliance/deadlines#${row.id}`,
  }
}

function byDate<T extends { start: string; end: string; id: string }>(a: T, b: T): number {
  return a.start.localeCompare(b.start) || a.end.localeCompare(b.end) || a.id.localeCompare(b.id)
}

/** The 2027 rows of the compliance deadlines data, shown as they are. */
export function getLegalDeadlines2027(): ComplianceDeadline[] {
  return complianceDeadlines.filter((d) => d.date.startsWith(`${CALENDAR_YEAR}-`))
}

/** Every row of the calendar, in date order. */
export function getCalendarRows(): CalendarRow[] {
  return [
    ...conferenceEvents.map(conferenceRow),
    ...observances.map(observanceRow),
    ...getLegalDeadlines2027().map(deadlineRow),
  ].sort(byDate)
}

export type FeedType = "conference" | "awareness" | "standards"

export function isFeedType(value: string): value is FeedType {
  return value === "conference" || value === "awareness" || value === "standards"
}

/**
 * Rows for this page's calendar feed: our own conferences, observances and
 * standards meetings. Rows read from the deadlines data are left out on
 * purpose, because /compliance/deadlines/calendar.ics already carries them and
 * a person subscribed to both would otherwise see each deadline twice.
 */
export function getFeedRows(type?: FeedType): CalendarRow[] {
  const rows = [...conferenceEvents.map(conferenceRow), ...observances.map(observanceRow)].sort(byDate)
  return type ? rows.filter((r) => r.type === type) : rows
}
