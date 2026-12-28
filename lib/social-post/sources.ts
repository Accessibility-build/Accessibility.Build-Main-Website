// Every source the Social Media Post Accessibility Checker relies on, in one place. A rule names
// its sources by id, the results link to them, and the page lists them all, so a rule cannot ship
// without one.
//
// Each was opened on READ_ON. `version` is the edition or date the publisher shows on the page.
// What each source supports is recorded claim by claim in the build's facts ledger.
//
// Kinds:
// - standard: W3C and Unicode documents.
// - government: guidance a government publishes for its own communicators.
// - platform: a platform's own help centre or developer documentation.
// - vendor: a screen reader maker's own user guide. Evidence of how that product behaves in that
//   version, not a standard.
// - law: regulation text.

export const READ_ON = "28 December 2026"

export type SourceKind = "standard" | "government" | "platform" | "vendor" | "law" | "data"

export interface Source {
  /** Short name used in a finding: "Section508.gov". */
  short: string
  /** Full title as the publisher gives it. */
  title: string
  publisher: string
  /** Edition, version or date shown on the source. */
  version: string
  url: string
  kind: SourceKind
}

export const SOURCES = {
  s508: {
    short: "Section508.gov",
    title: "Social Media (Content Creation)",
    publisher: "Section508.gov, US General Services Administration, with the US Access Board",
    version: "Reviewed and updated October 2026",
    url: "https://www.section508.gov/create/social-media/",
    kind: "government",
  },
  gcs: {
    short: "UK Government Communication Service",
    title: "Accessibility standards",
    publisher: "Government Communication Service, UK Cabinet Office",
    version: "Published 3 September 2025",
    url: "https://www.communications.gov.uk/publication/accessibility-standards/",
    kind: "government",
  },
  ausm: {
    short: "Australian Government Style Manual",
    title: "Social media",
    publisher: "Australian Government Style Manual",
    version: "Updated 23 September 2026",
    url: "https://www.stylemanual.gov.au/content-types/social-media",
    kind: "government",
  },
  govukStyle: {
    short: "GOV.UK style guide",
    title: "A to Z style guide: Capitalisation",
    publisher: "GOV.UK content and publishing guidance, UK Government Digital Service",
    version: "As published on the date read",
    url: "https://guidance.publishing.service.gov.uk/writing-to-gov-uk-standards/style-guides/a-to-z-style-guide/",
    kind: "government",
  },
  wcag22: {
    short: "WCAG 2.2",
    title: "Web Content Accessibility Guidelines (WCAG) 2.2",
    publisher: "W3C",
    version: "W3C Recommendation, 12 December 2024",
    url: "https://www.w3.org/TR/WCAG22/",
    kind: "standard",
  },
  f71: {
    short: "W3C technique F71",
    title: "F71: Failure of Success Criterion 1.1.1 due to using text look-alikes to represent text without providing a text alternative",
    publisher: "W3C, Techniques for WCAG 2.2",
    version: "Updated 16 November 2026",
    url: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F71",
    kind: "standard",
  },
  f32: {
    short: "W3C technique F32",
    title: "F32: Failure of Success Criterion 1.3.2 due to using white space characters to control spacing within a word",
    publisher: "W3C, Techniques for WCAG 2.2",
    version: "Updated 16 November 2026",
    url: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F32",
    kind: "standard",
  },
  f72: {
    short: "W3C technique F72",
    title: "F72: Failure of Success Criterion 1.1.1 due to using ASCII art without providing a text alternative",
    publisher: "W3C, Techniques for WCAG 2.2",
    version: "Updated 16 November 2026",
    url: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F72",
    kind: "standard",
  },
  f30: {
    short: "W3C technique F30",
    title: "F30: Failure of Success Criteria 1.1.1 and 1.2.1 due to using text alternatives that are not alternatives (e.g., filenames or placeholder text)",
    publisher: "W3C, Techniques for WCAG 2.2",
    version: "Updated 16 November 2026",
    url: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F30",
    kind: "standard",
  },
  h86: {
    short: "W3C technique H86",
    title: "H86: Providing text alternatives for emojis, emoticons, ASCII art, and leetspeak",
    publisher: "W3C, Techniques for WCAG 2.2",
    version: "Updated 12 January 2026",
    url: "https://www.w3.org/WAI/WCAG22/Techniques/html/H86",
    kind: "standard",
  },
  waiImageTips: {
    short: "W3C images tutorial",
    title: "Images Tutorial: Tips and Tricks",
    publisher: "W3C Web Accessibility Initiative",
    version: "As published on the date read",
    url: "https://www.w3.org/WAI/tutorials/images/tips/",
    kind: "standard",
  },
  lowVision: {
    short: "W3C low vision requirements",
    title: "Accessibility Requirements for People with Low Vision, section 3.3.4 Capitalization",
    publisher: "W3C Low Vision Accessibility Task Force",
    version: "First Public Working Draft, 17 March 2016 (a draft, not a standard)",
    url: "https://www.w3.org/TR/low-vision-needs/#capitalization",
    kind: "standard",
  },
  unicodeSymbols: {
    short: "The Unicode Standard, chapter 22",
    title: "The Unicode Standard, Version 18.0, Core Specification, Chapter 22: Symbols (22.2 Letterlike Symbols, 22.10 Enclosed and Square)",
    publisher: "Unicode Consortium",
    version: "Version 18.0",
    url: "https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-22/",
    kind: "standard",
  },
  unicodeFullwidth: {
    short: "The Unicode Standard, chapter 18",
    title: "The Unicode Standard, Version 18.0, Core Specification, Chapter 18: East Asia (18.5 Halfwidth and Fullwidth Forms)",
    publisher: "Unicode Consortium",
    version: "Version 18.0",
    url: "https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-18/",
    kind: "standard",
  },
  unicodeLatin: {
    short: "The Unicode Standard, chapter 7",
    title: "The Unicode Standard, Version 18.0, Core Specification, Chapter 7: Europe-I (7.1 Latin, 7.8 Modifier Letters, 7.9 Combining Marks)",
    publisher: "Unicode Consortium",
    version: "Version 18.0",
    url: "https://www.unicode.org/versions/Unicode18.0.0/core-spec/chapter-7/",
    kind: "standard",
  },
  ucd: {
    short: "Unicode Character Database",
    title: "Unicode Character Database 18.0.0: UnicodeData.txt and Blocks.txt",
    publisher: "Unicode Consortium",
    version: "Version 18.0.0",
    url: "https://www.unicode.org/Public/18.0.0/ucd/",
    kind: "standard",
  },
  uts39: {
    short: "Unicode confusables data",
    title: "Unicode Security Mechanisms for UTS #39: confusables.txt",
    publisher: "Unicode Consortium",
    version: "Version 18.0.0, 6 August 2026",
    url: "https://www.unicode.org/Public/18.0.0/security/confusables.txt",
    kind: "standard",
  },
  cldr: {
    short: "Unicode CLDR",
    title: "Unicode CLDR 49.1.0, English annotations (emoji and symbol short names)",
    publisher: "Unicode Consortium",
    version: "CLDR 49.1.0, released 24 December 2026",
    url: "https://github.com/unicode-org/cldr-json/releases/tag/49.1.0",
    kind: "standard",
  },
  uts35: {
    short: "Unicode UTS #35",
    title: "Unicode Technical Standard #35, Part 2: General, Annotations and Labels",
    publisher: "Unicode Consortium",
    version: "CLDR Version 49, 21 October 2026",
    url: "https://www.unicode.org/reports/tr35/tr35-general.html#Annotations",
    kind: "standard",
  },
  nvda: {
    short: "NVDA user guide",
    title: "NVDA 2026.3.3 User Guide: Speech settings",
    publisher: "NV Access",
    version: "NVDA 2026.3.3",
    url: "https://download.nvaccess.org/documentation/userGuide.html#SpeechUnicodeNormalization",
    kind: "vendor",
  },
  xAdd: {
    short: "X Help Center",
    title: "How to add image descriptions",
    publisher: "X Corp.",
    version: "As published on the date read",
    url: "https://help.x.com/en/using-x/add-image-descriptions",
    kind: "platform",
  },
  xWrite: {
    short: "X Help Center",
    title: "How to write great image descriptions",
    publisher: "X Corp.",
    version: "As published on the date read",
    url: "https://help.x.com/en/using-x/write-image-descriptions",
    kind: "platform",
  },
  pinterest: {
    short: "Pinterest Help",
    title: "Add alternative text to your Pins",
    publisher: "Pinterest",
    version: "As published on the date read",
    url: "https://help.pinterest.com/en/business/article/add-alternative-text-to-your-pins",
    kind: "platform",
  },
  linkedinApi: {
    short: "LinkedIn developer documentation",
    title: "MultiImage API, the altText field",
    publisher: "LinkedIn, on Microsoft Learn",
    version: "API version 2026-11",
    url: "https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/multiimage-post-api?view=li-lms-2026-11",
    kind: "platform",
  },
  ecfr35201: {
    short: "28 CFR 35.201",
    title: "28 CFR 35.201 Exceptions, paragraph (e) Preexisting social media posts",
    publisher: "Electronic Code of Federal Regulations",
    version: "eCFR text current to 22 December 2026",
    url: "https://www.ecfr.gov/current/title-28/chapter-I/part-35/subpart-H/section-35.201",
    kind: "law",
  },
  scowl: {
    short: "SCOWL word lists",
    title: "SCOWL (Spell Checker Oriented Word Lists) 2020.12.07",
    publisher: "Kevin Atkinson",
    version: "Version 2020.12.07",
    url: "https://wordlist.aspell.net/",
    kind: "data",
  },
  geonames: {
    short: "GeoNames",
    title: "GeoNames geographical database: countries, regions and cities",
    publisher: "GeoNames, licensed under Creative Commons Attribution 4.0",
    version: "As downloaded on 28 December 2026",
    url: "https://www.geonames.org/",
    kind: "data",
  },
} as const satisfies Record<string, Source>

export type SourceId = keyof typeof SOURCES

/** The order the page lists them in. */
export const SOURCE_ORDER: SourceId[] = [
  "wcag22",
  "f71",
  "f32",
  "f72",
  "f30",
  "h86",
  "waiImageTips",
  "lowVision",
  "s508",
  "gcs",
  "ausm",
  "govukStyle",
  "unicodeSymbols",
  "unicodeFullwidth",
  "unicodeLatin",
  "ucd",
  "uts39",
  "cldr",
  "uts35",
  "nvda",
  "xAdd",
  "xWrite",
  "pinterest",
  "linkedinApi",
  "ecfr35201",
  "scowl",
  "geonames",
]

export const SOURCE_KIND_LABEL: Record<SourceKind, string> = {
  standard: "Standard or specification",
  government: "Government guidance",
  platform: "The platform's own documentation",
  vendor: "Screen reader maker's documentation",
  law: "Regulation",
  data: "Data the hashtag check is built from",
}
