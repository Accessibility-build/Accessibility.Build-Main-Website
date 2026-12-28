// Checks for the Social Media Post Accessibility Checker: the rules in lib/social-post, run on
// sample posts with the findings each one should and should not raise.
//
// Pure logic only: no browser, no network, no database.
//
// Run:  npx tsx --tsconfig tsconfig.json scripts/tools/test-social-post.mts
// Exits 1 on the first failure.
//
// Every assertion compares primitives (strings, numbers, booleans). Never pass objects or
// arrays to assert: a failed deep comparison of a large structure can use a great deal of memory.
//
// The rule that shapes these checks: a false "Fix" is worse than a miss. So besides the posts that
// should raise something, there are many that must raise nothing, and a set of rules that hold
// for every post in the file (which rules may ever be "Fix", no change that changes nothing).

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import { THRESHOLDS as READABILITY } from "@/lib/readability/analyse"
import { THRESHOLDS, analysePost, applyChoices, applyReplacements } from "@/lib/social-post/analyse"
import { nameEmoji } from "@/lib/social-post/emoji"
import { TWO_PIECE_FIX_LETTERS, checkHashtag, isOneCase, wordListsFrom } from "@/lib/social-post/hashtags"
import { findLookalikePhrases, findMarkedWords, findMixedScriptWords, findTurnedText } from "@/lib/social-post/lookalikes"
import { PLATFORMS_WITHOUT_A_STATED_LIMIT, PLATFORM_DESCRIPTION_LIMITS, countCharacters } from "@/lib/social-post/platform-limits"
import { previewText } from "@/lib/social-post/preview"
import { SOURCES, SOURCE_ORDER } from "@/lib/social-post/sources"
import { isEmojiSequence, tokenise } from "@/lib/social-post/tokens"
import type { AnalysisData, Finding, Level, PostInput, PostReport, RuleId } from "@/lib/social-post/types"
import { MEDIA_CRITERIA, wcagRefs } from "@/lib/social-post/wcag-refs"

/* ───────────────────────────────────────────────────────────────────────── helpers */

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
const json = (path: string) => JSON.parse(readFileSync(resolve(ROOT, path), "utf8"))

const emojiFile = json("lib/data/emoji-names.json")
const lookalikeFile = json("lib/social-post/lookalike-names.json")
const wordFile = json("lib/social-post/hashtag-words.json")

const data: AnalysisData = {
  emojiNames: emojiFile.names,
  lookalikes: lookalikeFile,
  words: wordListsFrom(wordFile),
}

let checks = 0
function check(condition: boolean, message: string): void {
  checks++
  assert.ok(condition, message)
}
function same(actual: string | number | boolean | null | undefined, expected: string | number | boolean | null | undefined, message: string): void {
  checks++
  assert.strictEqual(actual, expected, message)
}

const sections: string[] = []
function section(name: string, body: () => void): void {
  const before = checks
  body()
  sections.push(`ok  ${name} (${checks - before})`)
}

const NOTHING = { image: false, video: false, gif: false, link: false }
function run(text: string, extra: Partial<Omit<PostInput, "text" | "contains">> & { contains?: Partial<PostInput["contains"]> } = {}): PostReport {
  return analysePost({ text, description: extra.description ?? "", contains: { ...NOTHING, ...extra.contains } }, data)
}

const rulesOf = (report: PostReport) => report.findings.map((finding) => `${finding.level}:${finding.rule}`).join(", ") || "(none)"
const find = (report: PostReport, rule: RuleId) => report.findings.find((finding) => finding.rule === rule)
const count = (report: PostReport, rule: RuleId) => report.findings.filter((finding) => finding.rule === rule).length
/** "rule" or "level:rule", the form the independent reviewer's scripts use. */
const matches = (report: PostReport, spec: string) =>
  report.findings.some((finding) => (spec.includes(":") ? `${finding.level}:${finding.rule}` === spec : finding.rule === spec))

/** Styled alphabets, built from code points so the file has no look-alike text of its own. */
const styled = (text: string, capitalA: number, smallA: number) =>
  Array.from(text)
    .map((char) => {
      if (/[A-Z]/.test(char)) return String.fromCodePoint(capitalA + char.charCodeAt(0) - 65)
      if (/[a-z]/.test(char)) return String.fromCodePoint(smallA + char.charCodeAt(0) - 97)
      return char
    })
    .join("")
/** Mathematical Sans-Serif Bold: capital A is U+1D5D4, small a is U+1D5EE. */
const bold = (text: string) => styled(text, 0x1d5d4, 0x1d5ee)
/** Mathematical Italic: capital A is U+1D434, small a is U+1D44E. h (U+1D455) is unassigned: avoid "h". */
const mathItalic = (text: string) => styled(text, 0x1d434, 0x1d44e)
const italicX = String.fromCodePoint(0x1d465)
/** Circled Latin letters: capital A is U+24B6, small a is U+24D0. */
const circled = (text: string) => styled(text, 0x24b6, 0x24d0)
/** Fullwidth Latin letters: capital A is U+FF21, small a is U+FF41. */
const fullwidth = (text: string) => styled(text, 0xff21, 0xff41)
/** What strikethrough and underline text generators make: one combining mark after every letter. */
const strike = (text: string) => Array.from(text).map((char) => (char === " " ? char : `${char}\u0336`)).join("")
const underline = (text: string) => Array.from(text).map((char) => (char === " " ? char : `${char}\u0332`)).join("")

/** Every report made in this file, so the rules that hold for all posts can be checked at the end. */
const allReports: { name: string; report: PostReport }[] = []
function runNamed(name: string, text: string, extra: Parameters<typeof run>[1] = {}): PostReport {
  const report = run(text, extra)
  allReports.push({ name, report })
  return report
}

/* ──────────────────────────────────────────────────────────── the sample posts */

interface Sample {
  name: string
  text: string
  description?: string
  contains?: Partial<PostInput["contains"]>
  /** Findings that must be there, as [rule, level]. */
  has?: [RuleId, Level][]
  /** Rules that must not fire. */
  not?: RuleId[]
  /** Exact number of findings, when the post should be clean or the count matters. */
  total?: number
}

const LONG_DESCRIPTION = "A wide photograph of the harbour at dawn. ".repeat(30).trim()
const LONGER_THAN_PINTEREST = "A wide photograph of the harbour at dawn. ".repeat(14).trim()
const GOOD_DESCRIPTION = "Three volunteers in green vests hand out maps at the park gate."

const SAMPLES: Sample[] = [
  // Hashtags
  { name: "lower-case multiword hashtag", text: "Join the campaign today. #accessibilitymatters", has: [["hashtag-case", "fix"]], total: 1 },
  { name: "upper-case multiword hashtag", text: "Join the campaign today. #GLOBALACCESSIBILITYAWARENESSDAY", has: [["hashtag-case", "fix"]], total: 1 },
  { name: "first letter only capitalised", text: "We are ready. #Throwbackthursday", has: [["hashtag-case", "fix"]], total: 1 },
  { name: "a short two-word tag is a question, not a fix", text: "Be well. #mentalhealth", has: [["hashtag-case", "check"]], total: 1 },
  { name: "camel case hashtag is fine", text: "Join the campaign today. #AccessibilityMatters", total: 0 },
  { name: "guard: single-word hashtag", text: "A good day for everyone. #love", total: 0 },
  { name: "guard: single long word hashtag", text: "We did this as a team. #together #weekend", total: 0 },
  { name: "guard: a word that could be cut up", text: "Thank you to our #therapist", total: 0 },
  { name: "guard: names and short tags", text: "See you there. #instagram #a11y", total: 0 },
  { name: "guard: place names", text: "On tour. #liverpool #newcastle", total: 0 },
  { name: "guard: brand names", text: "Coffee. #starbucks #mastercard", total: 0 },
  { name: "guard: compound words written as one", text: "Today. #wellbeing #smartphone", total: 0 },
  { name: "guard: three very short words are not judged", text: "You can do it. #goforit", total: 0 },
  { name: "unknown long hashtag asks and proposes nothing", text: "Mehr dazu morgen. #barrierefreiheit", has: [["hashtag-case", "check"]], total: 1 },
  { name: "half-known hashtag asks", text: "Sign it today. #accessibilitygaad", has: [["hashtag-case", "check"]], total: 1 },
  { name: "four hashtags at the end", text: "Our new guide is out. #Guide #Design #News #Launch", has: [["hashtag-count", "check"]], not: ["hashtag-placement", "hashtag-case"], total: 1 },
  { name: "hashtag in the middle", text: "Join us for #GAAD on Thursday at noon.", has: [["hashtag-placement", "check"]], not: ["hashtag-case"], total: 1 },
  { name: "guard: not hashtags", text: "We are hiring C# developers. Ticket #1 is done, see page#top.", total: 0 },
  { name: "guard: colour codes and room numbers", text: "The new red is #FF0000 on #0a0a0a. Meet in room #B12 today.", total: 0 },
  { name: "guard: hashtag in another script", text: "अभिगम्यता सभी के लिए है। #अभिगम्यता", total: 0 },

  // Capital letters
  { name: "guard: NASA", text: "NASA launched a rocket today.", total: 0 },
  { name: "guard: two capital words", text: "BREAKING NEWS: the bridge is open again.", total: 0 },
  { name: "guard: several abbreviations apart", text: "NASA and ESA signed it. The EU and the UN were there.", total: 0 },
  { name: "guard: a list of abbreviations", text: "Formats: PDF, DOCX, XLSX, PPTX, HTML, EPUB, CSV, JSON.", total: 0 },
  { name: "guard: abbreviations with no commas", text: "Read the WCAG ADA EAA AODA summary.", total: 0 },
  { name: "guard: Roman numerals", text: "Chapters II III IV VI VII VIII IX XI are done.", total: 0 },
  { name: "four capital words asks", text: "BIG NEWS COMING SOON for all our members.", has: [["all-caps", "check"]], total: 1 },
  { name: "a sentence in capitals is a question, never a fix", text: "WE ARE OPEN TODAY UNTIL NINE PM FOR EVERYONE. Come in.", has: [["all-caps", "check"]], total: 1 },
  { name: "capitals broken over lines", text: "THIS IS\nVERY IMPORTANT\nPLEASE READ\nIT ALL NOW", has: [["all-caps", "check"]], total: 1 },
  { name: "letters spaced out", text: "W E L C O M E to our shop", has: [["spaced-letters", "check"]], not: ["all-caps"], total: 1 },
  { name: "guard: a few single letters", text: "Options A B C are open. Plan B it is.", total: 0 },

  // Emoji
  { name: "guard: one emoji at the end", text: "Great news for the whole team 🎉", total: 0 },
  { name: "guard: emoji before the closing link", text: "The report is out 📄 https://example.org/report", total: 0 },
  { name: "three emoji in a row", text: "Well done everyone 👏👏👏", has: [["emoji-run", "fix"]], not: ["emoji-count", "emoji-repeat"], total: 1 },
  { name: "two emoji in a row", text: "Well done everyone 👏 🎉", has: [["emoji-run", "check"]], total: 1 },
  { name: "more than three emoji", text: "Coffee ☕ then cake 🍰 then a walk 🚶 then home 🏠 and bed 🛏️", has: [["emoji-count", "check"], ["emoji-mid-text", "check"]], not: ["emoji-run"] },
  { name: "emoji as bullet points is a question", text: "What you get:\n✅ Free entry\n✅ Step-free access\n✅ A quiet room", has: [["emoji-bullets", "check"]], not: ["emoji-start", "emoji-mid-text", "emoji-repeat"], total: 1 },
  { name: "different emoji as bullet points", text: "🎯 Goal one\n📅 Date two\n📍 Place three", has: [["emoji-bullets", "check"]], not: ["emoji-start"], total: 1 },
  { name: "an opening emoji is not one of the bullets", text: "🎉 Big news for members\n\nWhat you get:\n✅ Free entry\n✅ A quiet room", has: [["emoji-bullets", "check"], ["emoji-start", "check"]], not: ["emoji-run"], total: 2 },
  { name: "emoji in place of a word", text: "We ❤️ accessible design.", has: [["emoji-mid-text", "check"]], total: 1 },
  { name: "emoji at the very start", text: "🎉 We are open again from Monday.", has: [["emoji-start", "check"]], total: 1 },
  { name: "same emoji twice", text: "Tickets are live 🎟️\nDoors at seven 🎟️", has: [["emoji-repeat", "check"]], total: 1 },
  { name: "guard: copyright sign is not an emoji", text: "© 2026 Example Ltd. All rights reserved ™", total: 0 },
  { name: "emoticons", text: "See you on Friday :-) It will be fun :)", has: [["emoticon", "fix"]], total: 2 },
  { name: "emoticon with a doubled bracket", text: "We won :))", has: [["emoticon", "fix"]], total: 1 },
  { name: "ambiguous emoticon asks", text: "We <3 our volunteers", has: [["emoticon", "check"]], total: 1 },
  { name: "a face built from symbols asks", text: "Join us (◕‿◕)", has: [["emoticon", "check"]], total: 1 },
  { name: "guard: colons and brackets in text", text: "Opening hours (weekdays): 9 to 5. Note: closed on Sunday (all day).", total: 0 },
  { name: "guard: words in brackets", text: "See the notes (below) and the map (page 3).", total: 0 },

  // Look-alike letters
  { name: "bold made of maths symbols", text: `${bold("Hello world")}, we are open.`, has: [["lookalike-text", "fix"]], total: 1 },
  { name: "circled letters", text: `Sale ${circled("today")} only.`, has: [["lookalike-text", "fix"]], total: 1 },
  { name: "three styled letters asks", text: `The ${bold("new")} menu is here.`, has: [["lookalike-text", "check"]], total: 1 },
  { name: "one styled letter in each word", text: `${bold("H")}ello ${bold("w")}orld, ${bold("b")}ig ${bold("n")}ews ${bold("t")}oday`, has: [["lookalike-text", "fix"]], total: 1 },
  { name: "styled letters spaced out", text: Array.from(bold("SALE NOW ON")).join(" "), has: [["lookalike-text", "fix"]], total: 1 },
  { name: "guard: mathematics", text: `Let x ∈ ℝ and ${italicX}² ≥ 0. Then ∑ ${italicX} = 2 × 3, so ℕ ⊂ ℤ.`, total: 0 },
  { name: "mathematical letters beside an integral sign are a question", text: `Volume: ∭ f ${mathItalic("dxdydz")} over the region.`, has: [["lookalike-text", "check"]], total: 1 },
  { name: "guard: fullwidth letters in Japanese", text: `新しい ${fullwidth("WEB")} サイトを公開しました。`, total: 0 },
  { name: "fullwidth English beside one Japanese word asks", text: `${fullwidth("SALE starts now")} at 東京 store`, has: [["lookalike-text", "check"]], total: 1 },
  { name: "fullwidth letters in English", text: `${fullwidth("Hello")} everyone`, has: [["lookalike-text", "fix"]], total: 1 },
  { name: "letters from other alphabets in a word", text: "Let's \u03F2\u043E\u03BFk dinner tonight", has: [["lookalike-text", "check"]], total: 1 },
  { name: "guard: Greek letters in science", text: "The wavelength λ is 500 nm and Δt is small. Use a 10 μm filter.", total: 0 },
  { name: "guard: a Russian sentence with a Latin name", text: "Привет, это Anna из Москвы.", total: 0 },
  { name: "upside-down text", text: "\u0265\u01DDllo \u028Do\u0279ld, this is upside down", has: [["lookalike-text", "check"]], total: 1 },
  { name: "stacked marks are a question, never a fix", text: `H\u0336\u031B\u0358\u0301\u0302e\u0338\u0301\u035Dllo everyone`, has: [["stacked-marks", "check"]], total: 1 },
  { name: "strikethrough made of marks", text: `Sale ${strike("was fifty pounds")} now forty`, has: [["stacked-marks", "check"]], total: 1 },
  { name: "underline made of marks", text: `Read ${underline("this important notice")} today`, has: [["stacked-marks", "check"]], total: 1 },
  { name: "guard: real accents typed as separate marks", text: "Cafe\u0301 Vie\u0323\u0302t Nam is open. Xin cha\u0300o.", total: 0 },
  { name: "guard: polytonic Greek typed as separate marks", text: "Ancient Greek: μῆνιν ἄειδε θεά, ἐν ἀρχῇ ἦν ὁ λόγος".normalize("NFD"), total: 0 },
  { name: "guard: phonetic transcription", text: "English bit is /bɪt/ and sing is /sɪŋ/. Aspirated: [pʰ], [tʰ], [kʰ]. Small capitals: [ɢʀɪɴ].", total: 0 },
  { name: "guard: posts in other scripts", text: "مرحبا بكم في موقعنا الجديد. Добро пожаловать. 欢迎光临。 שלום", total: 0 },

  // Pictures and dividers made of characters
  { name: "a large picture made of characters", text: "Happy birthday\n  .--.\n /_  _\\\n \\_/\\_/\n  '--'\n /|__|\\\n(_/  \\_)", has: [["ascii-art", "fix"]] },
  { name: "a small picture made of characters asks", text: "Look:\n /|\\ \n / \\", has: [["ascii-art", "check"]], total: 1 },
  { name: "a box drawn round a word asks", text: "╔══════╗\n║ SALE ║\n╚══════╝", has: [["ascii-art", "check"]], not: ["separator"], total: 1 },
  { name: "divider line", text: "New opening hours\n==========\nMonday to Friday", has: [["separator", "check"]], not: ["ascii-art"], total: 1 },
  { name: "two divider lines are dividers, not a picture", text: "Title\n=====\n-----\nBody text here", has: [["separator", "check"]], not: ["ascii-art"], total: 2 },
  { name: "row of stars in a sentence", text: "Reviews ***** from our guests", has: [["separator", "check"]], total: 1 },
  { name: "guard: emphasis and ellipsis", text: "Wait for it..... Wow!!!!!! Really???", total: 0 },
  { name: "guard: prices and phone numbers", text: "Call +44 (0)20 7946 0000. Tickets £5 - £10, 50% off.", total: 0 },
  { name: "guard: the tail of a piece of code", text: "Fix:\n  });\n})();\nThat closes both.", total: 0 },
  { name: "guard: two lines of currency signs", text: "$$$\n£££", total: 0 },
  { name: "guard: Morse code", text: "SOS in Morse:\n... --- ...\n-.-. --.-", total: 0 },
  { name: "guard: sums on lines", text: "2 + 2 = 4\n3 × 3 = 9\n10 ÷ 2 = 5", total: 0 },

  // Web addresses
  { name: "long web address", text: "Read it: https://example.org/publications/2026/annual-accessibility-report-final-version?utm_source=social", has: [["long-url", "check"]], total: 1 },
  { name: "shortened link", text: "Read it: https://bit.ly/3abcXYZ", has: [["url-shortener", "check"]], total: 1 },
  { name: "shortened link without https", text: "Read more: bit.ly/3abcXYZ", has: [["url-shortener", "check"]], total: 1 },
  { name: "guard: short address with punctuation after", text: "Read the guide (https://example.org/guide).", total: 0 },
  { name: "guard: mentions and an email address", text: "Thanks @acme and @someone.bsky.social. Write to hello@example.org", total: 0 },
  { name: "guard: a word that ends like a shortener", text: "Our habit.ly/app page and the rabbit.ly/x one are fine.", total: 0 },

  // Images and descriptions
  { name: "image without a description", text: "Our team at the park.", contains: { image: true }, has: [["image-no-description", "fix"], ["image-text", "check"]], total: 2 },
  { name: "good description", text: "Our team at the park.", description: GOOD_DESCRIPTION, contains: { image: true }, has: [["image-text", "check"]], total: 1 },
  { name: "file name as description", text: "Our team at the park.", description: "IMG_2041.jpg", contains: { image: true }, has: [["description-not-a-description", "fix"]], total: 2 },
  { name: "placeholder as description", text: "Our team at the park.", description: "image", contains: { image: true }, has: [["description-not-a-description", "fix"]], total: 2 },
  { name: "a web address as description", text: "Our team at the park.", description: "https://example.org/team", contains: { image: true }, has: [["description-not-a-description", "fix"]], not: ["description-keywords"], total: 2 },
  { name: "a stand-in as description", text: "Our team at the park.", description: "n/a", contains: { image: true }, has: [["description-not-a-description", "fix"]], total: 2 },
  { name: "a design tool's default name as description", text: "Our team at the park.", description: "untitled design (3)", contains: { image: true }, has: [["description-not-a-description", "fix"]], total: 2 },
  { name: "a label as description is a question", text: "Our team at the park.", description: "Team photo", contains: { image: true }, has: [["description-not-a-description", "check"]], total: 2 },
  { name: "description starts with image of", text: "Our team at the park.", description: "Image of three volunteers handing out maps", contains: { image: true }, has: [["description-redundant-phrase", "check"]], total: 2 },
  { name: "description repeats the post", text: "Three volunteers hand out maps at the park gate today.", description: "Three volunteers hand out maps at the park gate today.", contains: { image: true }, has: [["description-repeats-post", "check"]], total: 2 },
  { name: "description in capitals with a hashtag", text: "Our team at the park.", description: "THREE VOLUNTEERS HAND OUT MAPS AT THE GATE #Volunteers", contains: { image: true }, has: [["description-all-caps", "check"], ["description-keywords", "check"]], total: 3 },
  { name: "description too long for X and Pinterest", text: "The harbour this morning.", description: LONG_DESCRIPTION, contains: { image: true }, has: [["description-too-long", "check"]], total: 2 },
  { name: "description in look-alike letters", text: "Our team at the park.", description: bold("Three volunteers at the gate"), contains: { image: true }, has: [["lookalike-text", "fix"]], total: 2 },
  { name: "emoji runs in a description are a question", text: "Our team at the park.", description: "Volunteers at the gate 🎉🎉🎉", contains: { image: true }, has: [["emoji-run", "check"]], total: 2 },
  { name: "description checked even when image is not ticked", text: "The harbour this morning.", description: "DSC_0042", has: [["description-not-a-description", "fix"]], total: 1 },
  { name: "guard: acronyms in a description", text: "Our team at the park.", description: "NASA logo on the ISS", contains: { image: true }, not: ["description-all-caps"], total: 1 },

  // Video and GIF
  { name: "video reminders", text: "Watch our short film.", contains: { video: true }, has: [["video-captions", "check"], ["video-audio-description", "check"], ["video-flashing", "check"]], total: 3 },
  { name: "GIF reminders", text: "Friday feeling.", contains: { gif: true }, has: [["image-no-description", "fix"], ["gif-motion", "check"], ["gif-flashing", "check"]], total: 3 },

  // Reading
  {
    name: "long sentence",
    text: "We would like to let all of our members know that the annual general meeting which was planned for the first week of March has now been moved to the second week of April because the hall is being repaired.",
    has: [["long-sentence", "check"]],
    not: ["reading-level"],
    total: 1,
  },
  {
    name: "guard: a list on separate lines is not one long sentence",
    text: "Bring with you\nwarm clothes\nsturdy shoes\na water bottle\na packed lunch\nsun cream\na hat\nyour ticket\nsome cash\na phone charger\na small bag\nyour ID card",
    total: 0,
  },
  {
    name: "guard: German is not given an English reading level",
    text: "Wir freuen uns sehr, Ihnen heute mitteilen zu können, dass unser neues Gemeindezentrum am Montag eröffnet wird. ".repeat(8),
    not: ["reading-level"],
  },
]

section(`sample posts (${SAMPLES.length})`, () => {
  check(SAMPLES.length >= 30, `at least 30 sample posts, found ${SAMPLES.length}`)
  for (const sample of SAMPLES) {
    const report = runNamed(sample.name, sample.text, { description: sample.description, contains: sample.contains })
    const got = rulesOf(report)
    for (const [rule, level] of sample.has ?? []) {
      const finding = find(report, rule)
      check(finding !== undefined, `${sample.name}: expected ${rule}, got ${got}`)
      same(finding?.level, level, `${sample.name}: ${rule} should be "${level}", got ${got}`)
    }
    for (const rule of sample.not ?? []) same(count(report, rule), 0, `${sample.name}: ${rule} must not fire, got ${got}`)
    if (sample.total !== undefined) same(report.findings.length, sample.total, `${sample.name}: expected ${sample.total} findings, got ${got}`)
    same(report.counts.fix + report.counts.check, report.findings.length, `${sample.name}: counts add up`)
  }
})

/* ───────────────────────────────────────── the independent reviewer's adversarial posts */

// Every post from the independent fact-check and adversarial test of 28 December 2026
// (189 posts: 157 here, 32 probes below), with the reviewer's expectation for each. Three
// expectations were changed on purpose and say so in their "why".

interface ReviewCase {
  id: string
  group: "FP" | "FN" | "INFO"
  text: string
  description?: string
  contains?: Partial<PostInput["contains"]>
  /** "rule" or "level:rule" that must NOT appear. */
  not?: string[]
  /** "rule" or "level:rule" that must appear. */
  has?: string[]
  /** No findings at all. */
  clean?: boolean
  why: string
}

const REVIEW_CASES: ReviewCase[] = [
  /* ───────────── hashtags: brand, place and one-word names (false-positive traps) */
  { id: "H01", group: "FP", text: "Launch day. #iPhone", clean: true, why: "brand camel case" },
  { id: "H02", group: "FP", text: "Find us there. #LinkedIn", clean: true, why: "brand" },
  { id: "H03", group: "FP", text: "Lunch. #McDonalds", clean: true, why: "brand" },
  { id: "H04", group: "FP", text: "Hello. #NYC", clean: true, why: "initialism" },
  { id: "H05", group: "FP", text: "Stay safe. #COVID19", clean: true, why: "name with digits" },
  { id: "H06", group: "FP", text: "New guidance. #UKGov", clean: true, why: "initialism plus word" },
  { id: "H07", group: "FP", text: "Launch day. #iphone", not: ["hashtag-case"], why: "one-word brand in lower case" },
  { id: "H08", group: "FP", text: "Find us. #linkedin", not: ["hashtag-case"], why: "one-word brand" },
  { id: "H09", group: "FP", text: "Lunch. #mcdonalds", not: ["fix:hashtag-case"], why: "one-word brand" },
  { id: "H10", group: "FP", text: "Hello. #nyc #covid19 #ukgov", not: ["hashtag-case"], why: "short names" },
  { id: "H11", group: "FP", text: "One. #love", clean: true, why: "single word" },
  { id: "H12", group: "FP", text: "Year. #2026", clean: true, why: "numeric: not a hashtag token at all" },
  { id: "H13", group: "FP", text: "Coffee time. #starbucks", not: ["fix:hashtag-case"], why: "Starbucks is one word" },
  { id: "H14", group: "FP", text: "Travel. #germany", not: ["hashtag-case"], why: "Germany is one word" },
  { id: "H15", group: "FP", text: "Travel. #norway", not: ["hashtag-case"], why: "Norway is one word" },
  { id: "H16", group: "FP", text: "Travel. #iceland", not: ["fix:hashtag-case"], why: "Iceland is one word" },
  { id: "H17", group: "FP", text: "Travel. #denmark", not: ["fix:hashtag-case"], why: "Denmark is one word" },
  { id: "H18", group: "FP", text: "Travel. #liverpool", not: ["fix:hashtag-case"], why: "Liverpool is one word" },
  { id: "H19", group: "FP", text: "Travel. #newcastle", not: ["fix:hashtag-case"], why: "Newcastle is one word" },
  { id: "H20", group: "FP", text: "Travel. #portland", not: ["fix:hashtag-case"], why: "Portland is one word" },
  { id: "H21", group: "FP", text: "Travel. #netherlands", not: ["fix:hashtag-case"], why: "Netherlands is one word" },
  { id: "H22", group: "FP", text: "Travel. #newzealand", not: ["fix:hashtag-case"], why: "should be #NewZealand, never #NewZealAnd" },
  { id: "H23", group: "FP", text: "Travel. #madrid", not: ["hashtag-case"], why: "Madrid is one word" },
  { id: "H24", group: "FP", text: "Travel. #paris", not: ["hashtag-case"], why: "Paris is one word" },
  { id: "H25", group: "FP", text: "Travel. #washington", not: ["fix:hashtag-case"], why: "Washington is one word" },
  { id: "H26", group: "FP", text: "Travel. #hollywood", not: ["fix:hashtag-case"], why: "Hollywood is one word" },
  { id: "H27", group: "FP", text: "Tonight. #eurovision", not: ["fix:hashtag-case"], why: "Eurovision is one word" },
  { id: "H28", group: "FP", text: "Tech. #blockchain", not: ["fix:hashtag-case"], why: "blockchain is one word" },
  { id: "H29", group: "FP", text: "Health. #wellbeing", not: ["fix:hashtag-case"], why: "wellbeing is one word in British English" },
  { id: "H30", group: "FP", text: "Community. #deafblind", not: ["fix:hashtag-case"], why: "deafblind is written as one word by the community" },
  { id: "H31", group: "FP", text: "Tech. #microsoft #smartphone #healthcare", not: ["fix:hashtag-case"], why: "one-word names and words" },
  { id: "H32", group: "FP", text: "Summit. #COP26climatesummit", not: [], why: "INFO: does the suggestion keep COP in capitals?" },
  { id: "H33", group: "FP", text: "Vote. #UK2026generalelection", not: [], why: "INFO: does the suggestion keep UK in capitals?" },
  { id: "H34", group: "FP", text: "Hola. #accesibilidad", not: ["fix:hashtag-case"], why: "Spanish single word" },
  { id: "H35", group: "FP", text: "مرحبا بالجميع. #إمكانية_الوصول", clean: true, why: "Arabic hashtag with underscore" },
  { id: "H36", group: "FP", text: "今天天气很好。 #无障碍", clean: true, why: "Chinese" },
  { id: "H37", group: "FP", text: "今日はいい天気ですね。 #アクセシビリティ", clean: true, why: "Japanese" },
  { id: "H38", group: "FP", text: "Καλημέρα σε όλους. #προσβασιμότητα", clean: true, why: "Greek" },
  { id: "H39", group: "FP", text: "Привет всем! #доступность", clean: true, why: "Cyrillic" },
  { id: "H40", group: "FP", text: "आज का दिन बहुत अच्छा है। #अच्छादिन", clean: true, why: "Hindi" },
  { id: "H41", group: "FP", text: "Travel. #singapore #toronto #nottingham #southampton", not: ["hashtag-case"], why: "one-word place names" },
  { id: "H42", group: "FP", text: "Shop. #mastercard #paypal #wechat #playstation", not: [], why: "INFO: brand capitalisation suggestions" },

  /* ───────────── hashtags: false-negative traps */
  { id: "H50", group: "FN", text: "We love #accessibilitymatters and more words here.", has: ["fix:hashtag-case", "hashtag-placement"], why: "mid-sentence one-case tag" },
  { id: "H51", group: "FN", text: "Bonne journée. #journéemondialedelaccessibilité", has: ["hashtag-case"], why: "accented multiword tag is skipped entirely" },
  { id: "H52", group: "FN", text: "Great day. #thankyounhs", has: ["hashtag-case"], why: "words plus an initialism" },
  { id: "H53", group: "FN", text: "Great day. #a11yawarenessday", has: ["hashtag-case"], why: "digits inside, then two words" },
  { id: "H54", group: "FN", text: "Hola. #diamundialdelaaccesibilidad", has: ["hashtag-case"], why: "Spanish multiword tag should at least ask" },
  { id: "H55", group: "FN", text: "Go team. #wearethechampions #bestdayever #nevergiveup #throwbackthursday", has: ["fix:hashtag-case", "hashtag-count"], why: "four one-case tags" },

  /* ───────────── capitals */
  { id: "C01", group: "FP", text: "NASA, WCAG, ADA and HTML are abbreviations.", clean: true, why: "acronyms apart" },
  { id: "C02", group: "FP", text: "Formats: PDF, DOCX, XLSX, PPTX, HTML, EPUB, CSV, JSON.", not: ["fix:all-caps"], why: "a list of eight file formats is not shouting" },
  { id: "C03", group: "FP", text: "Members: USA, UK, EU, UN, NATO, WHO, IMF, WTO, OECD.", not: ["fix:all-caps"], why: "a list of initialisms" },
  { id: "C04", group: "FP", text: "Read the WCAG ADA EAA AODA summary.", not: ["all-caps"], why: "four initialisms in a row" },
  { id: "C05", group: "FP", text: "नमस्ते दुनिया, आज का दिन शुभ हो", clean: true, why: "Hindi has no case" },
  { id: "C06", group: "FP", text: "紧急通知：明天停课", clean: true, why: "Chinese has no case" },
  { id: "C07", group: "FP", text: "مرحبا بكم جميعا في موقعنا", clean: true, why: "Arabic has no case" },
  { id: "C08", group: "FP", text: "今日は休業です", clean: true, why: "Japanese has no case" },
  { id: "C09", group: "INFO", text: "ΚΑΛΗΜΕΡΑ ΣΕ ΟΛΟΥΣ ΤΟΥΣ ΦΙΛΟΥΣ ΜΑΣ", has: ["all-caps"], why: "Greek capitals are capitals" },
  { id: "C10", group: "INFO", text: "СРОЧНО ВСЕМ ЧИТАТЬ ЭТО СЕЙЧАС", has: ["all-caps"], why: "Cyrillic capitals are capitals" },
  { id: "C11", group: "FN", text: "W E L C O M E  T O  O U R  S A L E", has: ["all-caps"], why: "spaced-out capitals" },
  { id: "C12", group: "FN", text: "Big S A L E starts N O W for everyone", has: ["spaced-letters"], not: ["all-caps"], why: "spaced-out capitals inside a sentence. CHANGED from the reviewer's all-caps: two shouted words are not a run of capitals, and spaced-out letters have their own sourced rule (W3C F32)" },
  { id: "C13", group: "FN", text: "THIS IS\nVERY IMPORTANT\nPLEASE READ\nIT ALL NOW", has: ["all-caps"], why: "capitals broken over short lines" },
  { id: "C14", group: "FN", text: "WE. ARE. OPEN. TODAY. COME. IN. NOW. PLEASE.", has: ["all-caps"], why: "capitals with full stops" },
  { id: "C15", group: "FP", text: "States covered: CA, NY, TX, FL, WA and OR.", not: ["all-caps"], why: "state abbreviations" },
  { id: "C16", group: "FP", text: "I AM A B C D E F G", not: ["fix:all-caps"], why: "single letters" },

  /* ───────────── emoji */
  { id: "E01", group: "FP", text: "🎉", clean: true, why: "a single emoji, no words" },
  { id: "E02", group: "FP", text: "Proud day for the team 🇮🇳", clean: true, why: "one flag at the end" },
  { id: "E03", group: "FP", text: "Family time this weekend 👨‍👩‍👧‍👦", clean: true, why: "one ZWJ family at the end" },
  { id: "E04", group: "FP", text: "Great work 👍🏽", clean: true, why: "skin tone" },
  { id: "E05", group: "FP", text: "Saved to favourites ❤️", clean: true, why: "variation selector" },
  { id: "E06", group: "FP", text: "I ♥ NY and © 2026 Acme™ ® ✔ ☎ ✉", clean: true, why: "text-presentation symbols without a selector" },
  { id: "E07", group: "FP", text: "Pride month starts today 🏳️‍🌈", clean: true, why: "ZWJ flag" },
  { id: "E08", group: "FP", text: "Rated 4 stars ★★★★☆ by guests", not: [], why: "INFO: 4 of 5 star rating" },
  { id: "E09", group: "FN", text: "Rated ★★★★★ by guests", has: ["separator"], why: "five text stars" },
  { id: "E10", group: "FN", text: "🎯 Goal one\n\n📅 Date two\n\n📍 Place three", has: ["emoji-bullets"], why: "emoji bullets, different emoji, blank lines between" },
  { id: "E11", group: "FN", text: "🎯 Goal one\n📅 Date two\n📍 Place three", has: ["check:emoji-bullets"], not: ["fix:emoji-bullets"], why: "CHANGED from the reviewer's Fix, on the coordinator's instruction that this optional practice is a Check: emoji bullets, different emoji" },
  { id: "E12", group: "FN", text: "1️⃣ Sign up\n2️⃣ Verify\n3️⃣ Done", has: ["check:emoji-bullets"], not: ["fix:emoji-bullets"], why: "CHANGED from the reviewer's Fix, on the coordinator's instruction that this optional practice is a Check: keycap bullets" },
  { id: "E13", group: "FN", text: "Free entry ✅\nQuiet room ✅\nParking ✅\nCafe ✅", has: ["emoji-repeat", "emoji-count"], why: "trailing emoji bullets" },
  { id: "E14", group: "FN", text: "Meet 🇸🇦🇱🇪 today", has: [], why: "INFO: regional indicators spelling SALE" },
  { id: "E15", group: "FN", text: "We won :)) and (it was great :))", has: ["emoticon"], why: "emoticon followed by a bracket" },
  { id: "E16", group: "FN", text: "That is hilarious XD ( ͡° ͜ʖ ͡°) (◕‿◕)", has: ["emoticon"], why: "XD and kaomoji" },
  { id: "E17", group: "FP", text: "Use a 16:9 or 4:3 ratio. Drive D: is full. See C:/temp.", clean: true, why: "colons in text" },
  { id: "E18", group: "FP", text: "New emoji test \u{1FAEA} done", not: [], why: "INFO: an emoji newer than the data" },
  { id: "E19", group: "FP", text: "Thanks team 🙏\n\nSee you all on Monday 👋", not: ["fix:emoji-run", "emoji-bullets"], why: "two emoji at ends of two paragraphs" },
  { id: "E20", group: "FP", text: "Read the guide https://example.org/guide🎉", not: [], why: "INFO: emoji glued to a web address" },

  /* ───────────── look-alike letters, marks */
  { id: "L01", group: "FP", text: "Let x ∈ ℝ, so E = mc² and ∑ᵢ xᵢ ≥ 0 for all ε > 0.", clean: true, why: "mathematics" },
  { id: "L02", group: "FP", text: `Volume: ∭ f ${mathItalic("dxdydz")} over the region.`, not: ["fix:lookalike-text"], why: "dx dy dz written in mathematical italic is mathematics" },
  { id: "L03", group: "FP", text: "Prices: $5, €10, £20, ¥1000, ₹500 and 50% off. H₂O, CO₂, 10 m².", clean: true, why: "currency, subscripts" },
  { id: "L04", group: "FP", text: "English bit is /bɪt/ and sing is /sɪŋ/. Aspirated: [pʰ], [tʰ], [kʰ].", clean: true, why: "phonetic transcription" },
  { id: "L05", group: "FP", text: "IPA small capitals in a row: [ɢʀɪɴ] and [ʙʟɪ].", not: ["fix:lookalike-text"], why: "real IPA small capitals" },
  { id: "L06", group: "FP", text: "Ancient Greek: μῆνιν ἄειδε θεά, ἐν ἀρχῇ ἦν ὁ λόγος".normalize("NFD"), not: ["stacked-marks"], why: "polytonic Greek typed as separate marks" },
  { id: "L07", group: "FP", text: "Tiếng Việt: Việt Nam, người, được, ở đâu".normalize("NFD"), clean: true, why: "Vietnamese as separate marks" },
  { id: "L08", group: "FN", text: `${bold("H")}ello ${bold("w")}orld, ${bold("b")}ig ${bold("n")}ews ${bold("t")}oday`, has: ["lookalike-text"], why: "one fancy letter per word" },
  { id: "L09", group: "FN", text: `${bold("B")}i${bold("g")} ${bold("n")}e${bold("w")}s`, has: ["lookalike-text"], why: "alternating fancy and plain letters" },
  { id: "L10", group: "FN", text: Array.from(bold("SALE NOW ON")).join(" "), has: ["lookalike-text"], why: "spaced-out fancy letters" },
  { id: "L11", group: "FN", text: `Sale ${strike("was fifty pounds")} now forty`, has: ["stacked-marks"], why: "strikethrough generator text (one mark per letter)" },
  { id: "L12", group: "FN", text: `Read ${underline("this important notice")} today`, has: ["stacked-marks"], why: "underline generator text (one mark per letter)" },
  { id: "L13", group: "FN", text: "h\u0335\u0322e\u0335\u0322l\u0335\u0322l\u0335\u0322o\u0335\u0322 everyone", has: ["stacked-marks"], why: "zalgo with two marks on every letter" },
  { id: "L14", group: "FN", text: "Let's ϲоοk dinner tonight", has: ["lookalike-text"], why: "W3C F71's own example: Greek and Cyrillic look-alikes" },
  { id: "L15", group: "FN", text: "ɥǝllo ʍoɹlp, this is upside down", has: ["lookalike-text"], why: "upside-down text generator" },
  { id: "L16", group: "FN", text: "нєℓℓσ ωσяℓ∂ and ᎻᎬᏞᏞᎾ and 卄乇ㄥㄥㄖ", has: ["lookalike-text"], why: "fancy text made from other scripts" },
  { id: "L17", group: "FN", text: "ＳＡＬＥ ｓｔａｒｔｓ ｎｏｗ at 東京 store", has: ["lookalike-text"], why: "fullwidth English with one Japanese word" },
  { id: "L18", group: "INFO", text: "ꜱᴀʟᴇ ɴᴏᴡ ᴏɴ and ᵗⁱⁿʸ ᵗᵉˣᵗ and 🅂🄰🄻🄴 and 🆂🅰🅻🅴 and ⒮⒜⒧⒠ and 𝟮𝟬𝟮𝟲", has: ["lookalike-text"], why: "small caps, superscript, squared, parenthesised, digits" },
  { id: "L19", group: "FN", text: "𝛂𝛃𝛄𝛅𝛆 𝚨𝚩𝚪 fancy Greek", has: [], why: "INFO: mathematical Greek" },
  { id: "L20", group: "INFO", text: `${bold("H")}\u0336\u0321\u032A${bold("ello")} there`, has: ["lookalike-text", "stacked-marks"], why: "overlapping replacements" },

  /* ───────────── symbols, dividers, art, code, Markdown */
  { id: "S01", group: "FP", text: "Use `aria-label=\"Close\"` on the <button>. if (a === b) { return x; }", clean: true, why: "inline code" },
  { id: "S02", group: "FP", text: "Fix:\n  });\n})();\nThat closes both.", not: ["ascii-art"], why: "two lines of closing brackets are code, not a picture" },
  { id: "S03", group: "FP", text: "| Day | Open |\n|-----|------|\n| Mon | 9-5 |", not: ["fix:ascii-art"], why: "Markdown table" },
  { id: "S04", group: "FP", text: "**Big news** for _everyone_ today. # Heading\n> a quote\n- one\n- two\n1. first\n2. second", clean: true, why: "Markdown" },
  { id: "S05", group: "FP", text: "What we offer:\n- Free entry\n- Step-free access\n- A quiet room", clean: true, why: "hyphen list" },
  { id: "S06", group: "FP", text: "\u201CBe kind\u201D \u2014 someone wise. Wait \u2014 what? Open 9\u20135.", clean: true, why: "quotes and dashes" },
  { id: "S07", group: "FP", text: "1,000,000 people. 12.5% growth. 2026-12-28 at 10:30. Call 1-800-000-0000.", clean: true, why: "numbers with separators" },
  { id: "S08", group: "FP", text: "Name: __________ Date: __________", not: [], why: "INFO: fill-in blanks" },
  { id: "S09", group: "FP", text: "Price guide: $ cheap, $$ fair, $$$ dear, $$$$ fancy.", clean: true, why: "dollar-sign price scale" },
  { id: "S10", group: "FP", text: "2 + 2 = 4\n3 × 3 = 9\n10 ÷ 2 = 5", clean: true, why: "sums on lines" },
  { id: "S11", group: "FP", text: "Results:\n=> 42\n=> 43", not: ["ascii-art"], why: "arrows with numbers" },
  { id: "S12", group: "FP", text: "Q&A: yes/no? [link](https://example.org) (see p. 3) {draft} <b>bold</b>", clean: true, why: "brackets and slashes" },
  { id: "S13", group: "FP", text: "See you there!!!!!! Really?????? Wait.......", clean: true, why: "emphasis is documented as not flagged" },
  { id: "S14", group: "FN", text: "Section one\n- - - - -\nSection two", has: ["separator"], why: "spaced divider" },
  { id: "S15", group: "FN", text: "Section one\n~*~*~*~*~*~\nSection two", has: ["separator"], why: "alternating two-symbol divider" },
  { id: "S16", group: "FN", text: "Look:\n ʕ•ᴥ•ʔ\n /|\\ \n / \\", has: ["ascii-art"], why: "small figure" },
  { id: "S17", group: "FP", text: "$$$\n£££", not: ["ascii-art"], why: "INFO: two lines of currency signs" },
  { id: "S18", group: "FP", text: "Answer key:\n1) a\n2) c\n3) b", clean: true, why: "short answers" },
  { id: "S19", group: "FP", text: "Join us (｡◕‿◕｡)", not: [], why: "INFO: kaomoji" },
  { id: "S20", group: "FP", text: "مرحبــــــــا بكم", clean: true, why: "Arabic tatweel elongation" },

  /* ───────────── web addresses, mentions, email */
  { id: "U01", group: "FP", text: "Write to press.office@example.gov.uk or first.last+news@example.org today.", clean: true, why: "email addresses" },
  { id: "U02", group: "FP", text: "See https://example.org/a?utm_source=x&utm_medium=y", clean: true, why: "short address with tracking" },
  { id: "U03", group: "INFO", text: "See https://example.org/news/2026/12/our-new-accessible-website?utm_source=newsletter&utm_medium=email&utm_campaign=december", has: ["long-url"], why: "tracking makes it long" },
  { id: "U04", group: "FP", text: "See https://en.wikipedia.org/wiki/Access_(disambiguation) and example.org/page#top.", clean: true, why: "brackets in an address, a fragment" },
  { id: "U05", group: "FN", text: "Read more: bit.ly/3abcXYZ", has: ["url-shortener"], why: "shortener without https" },
  { id: "U06", group: "FN", text: "Read more: https://amzn.to/abc and https://youtu.be/xyz and https://wp.me/p1 and https://aka.ms/x", has: [], why: "INFO: shorteners not on the list" },
  { id: "U07", group: "FP", text: "Thanks @NASA, @some_one and @user.bsky.social for this.", clean: true, why: "mentions" },
  { id: "U08", group: "FN", text: "Click here: https://example.org/a", has: [], why: "INFO: 'click here' wording" },

  /* ───────────── empty and odd input */
  { id: "X01", group: "FP", text: "", clean: true, why: "empty" },
  { id: "X02", group: "FP", text: "   \n\t  \n ", clean: true, why: "white space only" },
  { id: "X03", group: "FP", text: "\uD83D lone surrogate \uDE00 and \u0000 nul and \uFEFF bom", not: [], why: "INFO: must not crash" },
  { id: "X04", group: "FP", text: "#acces\u200Bsibility and \u200D\u200D\u200D and \uFE0F\uFE0F", not: [], why: "INFO: zero-width characters" },
  { id: "X05", group: "FP", text: "🇦🇺🇦", not: [], why: "INFO: odd number of regional indicators" },

  /* ───────────── image descriptions */
  { id: "D01", group: "FN", text: "Our team.", description: "image.jpg", contains: { image: true }, has: ["fix:description-not-a-description"], why: "file name" },
  { id: "D02", group: "FN", text: "Our team.", description: "https://cdn.example.org/uploads/2026/12/team-photo.png", contains: { image: true }, has: ["fix:description-not-a-description"], why: "a web address as the description" },
  { id: "D03", group: "FN", text: "Our team.", description: "https://example.org/team", contains: { image: true }, has: ["fix:description-not-a-description"], why: "a web address with no file name" },
  { id: "D04", group: "FN", text: "Our team.", description: "photo", contains: { image: true }, has: ["fix:description-not-a-description"], why: "placeholder" },
  { id: "D05", group: "FN", text: "Our team.", description: "n/a", contains: { image: true }, has: ["fix:description-not-a-description"], why: "placeholder" },
  { id: "D06", group: "FN", text: "Our team.", description: "Screenshot 2026-12-28 at 10.30.15", contains: { image: true }, has: ["fix:description-not-a-description"], why: "default screenshot name" },
  { id: "D07", group: "FN", text: "Our team.", description: "😀", contains: { image: true }, has: ["description-not-a-description"], why: "an emoji alone" },
  { id: "D08", group: "FN", text: "Our team.", description: ".", contains: { image: true }, has: ["description-not-a-description"], why: "a full stop alone" },
  { id: "D09", group: "FN", text: "Our team.", description: bold("Three volunteers at the gate"), contains: { image: true }, has: ["lookalike-text"], why: "fancy letters in the description" },
  { id: "D10", group: "FN", text: "Our team.", description: "🎉🎉🎉 Team 🎉🎉🎉 photo 🎉🎉🎉", contains: { image: true }, has: ["emoji-run"], why: "emoji runs in the description" },
  { id: "D11", group: "FP", text: "Our team.", description: "Poster with the hashtag #OpenDay and the address example.org/open", contains: { image: true }, not: [], why: "INFO: hashtag that is written in the image" },
  { id: "D12", group: "FP", text: "Our team.", description: "NASA logo on the ISS", contains: { image: true }, not: ["description-all-caps"], why: "acronyms" },
  { id: "D13", group: "FP", text: "", description: "", contains: { image: true }, has: ["fix:image-no-description"], why: "image ticked, nothing else" },
  { id: "D14", group: "FP", text: "Our team.", description: "A photo of the team", contains: {}, not: [], why: "INFO: redundant phrase carries a WCAG 1.1.1 tag?" },
  { id: "D15", group: "FN", text: "Our team.", description: "IMG_2041", contains: { image: true }, has: ["fix:description-not-a-description"], why: "camera file name without extension" },
  { id: "D16", group: "FN", text: "Our team.", description: "untitled design (3)", contains: { image: true }, has: ["description-not-a-description"], why: "design tool default name" },

  /* ───────────── reading */
  {
    id: "R01", group: "FP",
    text: "Wir freuen uns sehr, Ihnen heute mitteilen zu können, dass unser neues Gemeindezentrum am Montag eröffnet wird. ".repeat(8),
    not: ["reading-level"], why: "German text scored with English formulas",
  },
  {
    id: "R02", group: "FP",
    text: "Bring with you\nwarm clothes\nsturdy shoes\na water bottle\na packed lunch\nsun cream\na hat\nyour ticket\nsome cash\na phone charger\na small bag\nyour ID card",
    not: ["long-sentence"], why: "a line-broken list has no full stops",
  },
  {
    id: "R03", group: "FP",
    text: "We are open. #GlobalAccessibilityAwarenessDay #InternationalDayOfPersonsWithDisabilities #DisabilityPrideMonthTwentyTwentySix #NothingAboutUsWithoutUs #AccessibleByDesignForEveryone",
    not: ["long-sentence"], why: "hashtags are not a sentence",
  },
  {
    id: "R04", group: "FP",
    text: "हम आपको यह बताते हुए बहुत प्रसन्न हैं कि हमारा नया सामुदायिक केंद्र सोमवार को खुल रहा है और सभी का स्वागत है। ".repeat(8),
    not: ["reading-level"], why: "Hindi text scored with English formulas",
  },
]

/** Tighter expectations than the reviewer's, for the posts that were wrong before this round. */
const TIGHTER: Record<string, { has?: string[]; not?: string[]; total?: number }> = {
  // One-word names, places and words: nothing at all about their spelling.
  ...Object.fromEntries(
    ["H07", "H08", "H09", "H10", "H13", "H14", "H15", "H16", "H17", "H18", "H19", "H20", "H21", "H23", "H24", "H25", "H26", "H27", "H28", "H29", "H30", "H31", "H41", "H42"].map((id) => [id, { not: ["hashtag-case"] }]),
  ),
  H22: { has: ["check:hashtag-case"], not: ["fix:hashtag-case"] },
  H32: { has: ["check:hashtag-case"] },
  H33: { has: ["fix:hashtag-case"] },
  H34: { has: ["check:hashtag-case"] },
  H51: { has: ["check:hashtag-case"] },
  H52: { has: ["check:hashtag-case"] },
  H53: { has: ["check:hashtag-case"] },
  H54: { has: ["check:hashtag-case"] },
  // Capitals: lists of abbreviations are not shouting at all, and capitals are never a Fix.
  C02: { total: 0 },
  C03: { total: 0 },
  C04: { total: 0 },
  C09: { has: ["check:all-caps"] },
  C10: { has: ["check:all-caps"] },
  C11: { has: ["check:all-caps", "check:spaced-letters"] },
  C13: { has: ["check:all-caps"], total: 1 },
  C14: { has: ["check:all-caps"], total: 1 },
  C15: { total: 0 },
  C16: { not: ["all-caps"] },
  // Emoji.
  E09: { has: ["check:separator"], total: 1 },
  E10: { has: ["check:emoji-bullets"], not: ["emoji-start"] },
  E15: { has: ["fix:emoticon"] },
  E16: { has: ["check:emoticon"], not: ["fix:emoticon"] },
  E18: { has: ["check:emoji-mid-text"], total: 1 },
  // Look-alike letters and marks.
  L02: { has: ["check:lookalike-text"], total: 1 },
  L05: { total: 0 },
  L06: { total: 0 },
  L08: { has: ["fix:lookalike-text"], total: 1 },
  L09: { has: ["check:lookalike-text"], total: 1 },
  L10: { has: ["fix:lookalike-text"], total: 1 },
  L11: { has: ["check:stacked-marks"], not: ["fix:stacked-marks"], total: 1 },
  L12: { has: ["check:stacked-marks"], total: 1 },
  L13: { has: ["check:stacked-marks"], total: 1 },
  L14: { has: ["check:lookalike-text"], total: 1 },
  L15: { has: ["check:lookalike-text"], total: 1 },
  L16: { has: ["check:lookalike-text"], not: ["fix:lookalike-text"] },
  L17: { has: ["check:lookalike-text"], not: ["fix:lookalike-text"], total: 1 },
  L20: { not: ["fix:stacked-marks"] },
  // Symbols.
  S02: { total: 0 },
  S03: { not: ["ascii-art"] },
  S11: { total: 0 },
  S14: { has: ["check:separator"], not: ["ascii-art"], total: 1 },
  S15: { has: ["check:separator"], not: ["ascii-art"], total: 1 },
  S16: { has: ["check:ascii-art"], not: ["fix:ascii-art"] },
  S17: { total: 0 },
  // Addresses.
  U05: { has: ["check:url-shortener"], total: 1 },
  // Descriptions.
  D09: { has: ["fix:lookalike-text"] },
  D10: { has: ["check:emoji-run"], not: ["fix:emoji-run", "fix:description-not-a-description"] },
  D14: { has: ["check:description-redundant-phrase"], total: 1 },
  D16: { has: ["fix:description-not-a-description"] },
  // Reading.
  R01: { total: 0 },
  R02: { total: 0 },
  R03: { not: ["long-sentence", "reading-level"] },
  R04: { total: 0 },
}

section(`the reviewer's adversarial posts (${REVIEW_CASES.length})`, () => {
  same(REVIEW_CASES.length, 157, "all 157 posts from the first script are here")
  for (const item of REVIEW_CASES) {
    const report = runNamed(item.id, item.text, { description: item.description, contains: item.contains })
    const got = rulesOf(report)
    if (item.clean) same(report.findings.length, 0, `${item.id} (${item.why}): expected nothing, got ${got}`)
    for (const spec of item.not ?? []) check(!matches(report, spec), `${item.id} (${item.why}): must not raise ${spec}, got ${got}`)
    for (const spec of item.has ?? []) check(matches(report, spec), `${item.id} (${item.why}): should raise ${spec}, got ${got}`)
    const tighter = TIGHTER[item.id]
    for (const spec of tighter?.not ?? []) check(!matches(report, spec), `${item.id}: must not raise ${spec}, got ${got}`)
    for (const spec of tighter?.has ?? []) check(matches(report, spec), `${item.id}: should raise ${spec}, got ${got}`)
    if (tighter?.total !== undefined) same(report.findings.length, tighter.total, `${item.id}: expected ${tighter.total} findings, got ${got}`)
  }
  for (const id of Object.keys(TIGHTER)) check(REVIEW_CASES.some((item) => item.id === id), `${id} is one of the reviewer's posts`)
})

// The reviewer's second script printed what the checker said for 32 more posts and judged them
// by reading. Each is here with the outcome that is right.
const PROBES: [string, string, string?, Partial<PostInput["contains"]>?][] = [
  ["A01 two dividers stacked", "Title\n=====\n-----\nBody text here"],
  ["A02 Morse code", "SOS in Morse:\n... --- ...\n-.-. --.-"],
  ["A03 box around text", "╔══════╗\n║ SALE ║\n╚══════╝"],
  ["A04 emoji then punctuation mid line", "Great news 🎉! We are open from Monday."],
  ["A05 emoji replaces a word", "Rated 5 ⭐ out of 5 by our guests"],
  ["A06 hashtag in brackets", "Global Accessibility Awareness Day (#GAAD) is here. Join us."],
  ["A07 ambiguous emoticons", "We <3 you. Scores <3 are low. Use a ratio of 4 :3 here."],
  ["A08 hex colours", "New brand colours: #FF0000 and #fff and #0a0a0a. Issue #42 is closed."],
  ["A09 room number", "Meeting in room #B12 at 3pm today."],
  ["A10 hashtags only", "#OpenDay #Launch"],
  ["A11 caps around a hashtag", "BIG NEWS #SALE COMING SOON"],
  ["A12 www shortener", "Read www.bit.ly/abc or http://t.co/xyz or https://lnkd.in/abc"],
  ["A13 emoji after hashtag", "Today #love❤️ and more words"],
  ["A14 only emoji lines between text", "Hello\n🎉\nGoodbye"],
  ["A15 mention then emoji end", "Thanks so much 🙏 @NASA"],
  ["A16 description contains the post", "Our team at the park", "Our team at the park", { image: true }],
  ["A17 description is 1000 emoji-free chars", "Post.", "a".repeat(1000), { image: true }],
  ["A18 description 1001 chars", "Post.", "a".repeat(1001), { image: true }],
  ["A19 description 501 with emoji", "Post.", `${"a".repeat(499)}👨‍👩‍👧‍👦`, { image: true }],
  ["A20 gif and image ticked, good description", "Friday.", "A cat falls off a sofa and lands on its feet.", { image: true, gif: true }],
  ["A21 video and link ticked", "Watch our film.", "", { video: true, link: true }],
  ["A22 Roman numerals", "Chapters II III IV VI VII VIII IX XI are done."],
  ["A23 two-line caps headline", "WHAT'S ON THIS WEEK\nMonday: yoga. Tuesday: choir."],
  ["A24 emoji at start then nothing else on line", "🎉\nWe are open again from Monday."],
  ["A25 emoticon before bracket and at line end", "Thanks :-)\nSee you soon ;)"],
  ["A26 one-case tag with trailing digits", "Vote. #election2026 #gaad2026 #wcag22"],
  ["A27 dotted initialisms", "The U.S.A. and the U.K. and the E.U. met."],
  ["A28 mixed scripts caps", "LIVE NOW: ライブ配信 START TODAY OK"],
  ["A29 emoji flags pair", "Friendly match today 🇮🇳🇬🇧"],
  ["A30 non-BMP hashtag", "Launch. #𝗻𝗲𝘄𝗹𝗮𝘂𝗻𝗰𝗵"],
  ["A31 zalgo heavy", "H\u0336\u0321\u032A\u032F\u036A\u034A\u033De\u0338\u0301\u035D\u0302\u0303\u0304 comes"],
  ["A32 the page's own example", `🎉 ${Array.from("Big news").map((c) => (/[A-Z]/.test(c) ? String.fromCodePoint(0x1d5d4 + c.charCodeAt(0) - 65) : /[a-z]/.test(c) ? String.fromCodePoint(0x1d5ee + c.charCodeAt(0) - 97) : c)).join("")}: our new community hub opens on Monday!!\n\n✅ Step-free entrance\n✅ Quiet room\n✅ Free parking\n\nWE CAN NOT WAIT TO SEE YOU ALL THERE 👏👏👏\n\nBook a visit: https://example.org/community/hub/visits/book-a-visit-form?utm_source=social&utm_campaign=opening\n#communityhub #accessibilitymatters #OpenDay`, "Image of the hub", { image: true, link: true }],
]

const PROBE_EXPECTED: Record<string, { has?: string[]; not?: string[]; total?: number }> = {
  A01: { has: ["check:separator"], not: ["ascii-art"], total: 2 },
  A02: { total: 0 },
  A03: { has: ["check:ascii-art"], not: ["fix:ascii-art", "separator"], total: 1 },
  A04: { has: ["check:emoji-mid-text"], total: 1 },
  A05: { has: ["check:emoji-mid-text"], total: 1 },
  A06: { has: ["check:hashtag-placement"], not: ["hashtag-case"], total: 1 },
  A07: { has: ["check:emoticon"], not: ["fix:emoticon"], total: 3 },
  A08: { not: ["hashtag-count", "hashtag-case"] },
  A09: { total: 0 },
  A10: { total: 0 },
  A11: { has: ["check:all-caps"], not: ["fix:all-caps", "hashtag-case"] },
  A12: { has: ["check:url-shortener"], total: 3 },
  A13: { has: ["check:hashtag-placement", "check:emoji-mid-text"], total: 2 },
  A14: { total: 0 },
  A15: { total: 0 },
  A16: { has: ["check:description-repeats-post"], total: 2 },
  A17: { has: ["check:description-too-long"] },
  A18: { has: ["check:description-too-long"] },
  A19: { has: ["check:description-too-long"], total: 2 },
  A20: { has: ["check:gif-motion", "check:gif-flashing", "check:image-text"], total: 3 },
  A21: { has: ["check:video-captions", "check:video-audio-description", "check:video-flashing"], total: 3 },
  A22: { total: 0 },
  A23: { has: ["check:all-caps"], total: 1 },
  A24: { has: ["check:emoji-start"], total: 1 },
  A25: { has: ["fix:emoticon"], total: 2 },
  A26: { has: ["check:hashtag-count"], not: ["hashtag-case"], total: 1 },
  A27: { total: 0 },
  A28: { total: 0 },
  A29: { has: ["check:emoji-run"], total: 1 },
  A30: { has: ["check:lookalike-text"], not: ["fix:lookalike-text"], total: 1 },
  A31: { has: ["check:stacked-marks"], not: ["fix:stacked-marks"], total: 1 },
  A32: {
    has: ["fix:lookalike-text", "fix:emoji-run", "fix:hashtag-case", "check:emoji-bullets", "check:all-caps", "check:long-url", "check:emoji-start", "check:emoji-count", "check:hashtag-count", "check:description-redundant-phrase", "check:image-text"],
    not: ["fix:emoji-bullets", "fix:all-caps"],
  },
}

section(`the reviewer's probes (${PROBES.length})`, () => {
  same(PROBES.length, 32, "all 32 probes from the second script are here")
  for (const [name, text, description, contains] of PROBES) {
    const id = name.slice(0, 3)
    const expected = PROBE_EXPECTED[id]
    check(expected !== undefined, `${id} has an expectation`)
    const report = runNamed(name, text, { description, contains })
    const got = rulesOf(report)
    for (const spec of expected.not ?? []) check(!matches(report, spec), `${name}: must not raise ${spec}, got ${got}`)
    for (const spec of expected.has ?? []) check(matches(report, spec), `${name}: should raise ${spec}, got ${got}`)
    if (expected.total !== undefined) same(report.findings.length, expected.total, `${name}: expected ${expected.total} findings, got ${got}`)
  }
})

/* ─────────────────────────────────────────────────────────────────────── hashtags */

section("hashtags: one-word tags are never respelled", () => {
  const verdict = (tag: string) => checkHashtag(tag, data.words).verdict
  const suggestion = (tag: string) => checkHashtag(tag, data.words).suggestion

  // The reviewer's 55 names, places and words. All are left alone except "newzealand", which is
  // two words: it is a question, and no spelling is proposed.
  const names = "germany norway iceland denmark finland ireland greenland netherlands newzealand singapore liverpool newcastle blackpool portsmouth sunderland nottingham southampton washington portland oakland queensland hollywood madrid paris toronto starbucks microsoft mastercard eurovision blockchain smartphone wellbeing healthcare deafblind cybersecurity chatbot meetup fintech homeschool instagood taylorswift manchester therapist together nowhere carpet seasonal office weekend bluetooth laptop website notebook database password".split(" ")
  same(names.length, 55, "all 55 names from the first script are here")
  for (const name of names) {
    if (name === "newzealand") continue
    same(verdict(`#${name}`), "fine", `#${name} is one word, name or brand`)
  }
  same(verdict("#newzealand"), "maybe-several-words", "#newzealand is a question")
  same(suggestion("#newzealand"), null, "with no spelling proposed")

  // The reviewer's 95 everyday words. Three are two words run together, and for those a
  // capitalised spelling is offered as a question, never as a fix.
  const words = "football birthday sunshine homework newsletter podcast workshop volunteer fundraiser teamwork throwback giveaway sunset rainbow goodbye somebody everyone outside without become today tonight tomorrow forever welcome awesome handmade homemade skincare makeup haircut workout lifestyle mindset mindfulness selfcare bookclub wheelchair screenreader keyboard dyslexia captions subtitles audiobook livestream online offline update download upload feedback deadline headline highlight background framework software hardware network internet email username login checkout cannot another anyone anything nobody nothing upcoming ongoing outreach overview understand understanding breakfast weekend holiday sometimes cupcake pancake airport railway motorway bedroom bathroom classroom playground postcode notebook passport sunflower butterfly strawberry".split(" ")
  same(words.length, 95, "all 95 words from the second script are here")
  const compounds: Record<string, string> = { selfcare: "#SelfCare", bookclub: "#BookClub", screenreader: "#ScreenReader" }
  for (const word of words) {
    if (word in compounds) {
      same(verdict(`#${word}`), "probably-several-words", `#${word} is a question`)
      same(suggestion(`#${word}`), compounds[word], `#${word} is offered as ${compounds[word]}`)
    } else {
      same(verdict(`#${word}`), "fine", `#${word} is one word`)
    }
  }

  // Spellings the first version wrongly proposed. None may come back in any form.
  for (const tag of ["#starbucks", "#norway", "#iceland", "#liverpool", "#newcastle", "#portland", "#netherlands", "#madrid", "#blockchain", "#wellbeing", "#smartphone", "#website", "#bluetooth", "#download", "#offline", "#username", "#login", "#upcoming", "#outreach", "#giveaway", "#mindset", "#cupcake", "#germany", "#denmark", "#paris", "#washington", "#hollywood", "#eurovision", "#singapore", "#nottingham", "#southampton"]) {
    same(suggestion(tag), null, `${tag}: no spelling proposed`)
  }

  // Every word, name and place in the shipped lists is left alone: about 160,000 tags.
  let cut = 0
  let firstCut = ""
  let total = 0
  for (const list of [wordFile.top, wordFile.common, wordFile.more, wordFile.known, wordFile.places]) {
    for (const word of (list as string).split(" ")) {
      total += 1
      if (checkHashtag(`#${word}`, data.words).verdict !== "fine") {
        cut += 1
        firstCut ||= word
      }
    }
  }
  check(total > 150000, `the lists hold ${total} words`)
  same(cut, 0, `every word in the lists is left alone (first cut: ${firstCut})`)

  // Rare words and names that are NOT in the lists and that an eager splitter cuts into "words".
  // None may be a Fix.
  for (const word of ["overcapitalization", "underutilization", "supercivilized", "interorganizational", "authorisable", "localisable", "colourabilities", "draftsmanships", "campbeltown", "protestantlike", "weightometer", "bittersweetness", "chlorophyllose", "disconfirm", "herefordshire", "hillsborough", "blackburnian", "radiosterilize", "pseudoelephant", "afyonkarahisar", "thiruvananthapuram", "broadstairs", "beaverlodge"]) {
    check(verdict(`#${word}`) !== "several-words", `#${word} is never a Fix (got ${verdict(`#${word}`)})`)
  }
})

section("hashtags: several words", () => {
  const verdict = (tag: string) => checkHashtag(tag, data.words).verdict
  const suggestion = (tag: string) => checkHashtag(tag, data.words).suggestion
  same(suggestion("#accessibilitymatters"), "#AccessibilityMatters", "two long words")
  same(verdict("#accessibilitymatters"), "several-words", "is a Fix")
  same(suggestion("#globalaccessibilityawarenessday"), "#GlobalAccessibilityAwarenessDay", "four words")
  same(suggestion("#blacklivesmatter"), "#BlackLivesMatter", "three words")
  same(suggestion("#mondaymotivation"), "#MondayMotivation", "a day of the week")
  same(suggestion("#womenintech"), "#WomenInTech", "a two-letter joining word between common words")
  same(suggestion("#bestdayever"), "#BestDayEver", "three short common words")
  same(suggestion("#nevergiveup"), "#NeverGiveUp", "three words ending in a two-letter one")

  // A two-word tag shorter than the cut-off is a question with a proposal, never a Fix.
  for (const [tag, proposal] of [["#bekind", "#BeKind"], ["#nofilter", "#NoFilter"], ["#mentalhealth", "#MentalHealth"], ["#socialmedia", "#SocialMedia"], ["#climatechange", "#ClimateChange"], ["#staysafe", "#StaySafe"]] as const) {
    check(tag.length - 1 < TWO_PIECE_FIX_LETTERS, `${tag} is shorter than the cut-off`)
    same(verdict(tag), "probably-several-words", `${tag} is a question`)
    same(suggestion(tag), proposal, `${tag} is offered as ${proposal}`)
  }

  // All-capital pieces are kept as written.
  same(suggestion("#COP26climatesummit"), "#COP26ClimateSummit", "COP stays in capitals")
  same(suggestion("#UK2026generalelection"), "#UK2026GeneralElection", "UK stays in capitals")
  same(suggestion("#web3summitlondon"), null, "a piece our lists cannot split is not guessed at")

  // Unsure: a question with no proposal.
  for (const tag of ["#thankyounhs", "#a11yawarenessday", "#journéemondialedelaccessibilité", "#diamundialdelaaccesibilidad", "#barrierefreiheit", "#accesibilidad", "#nowthatchersdead"]) {
    same(verdict(tag), "maybe-several-words", `${tag} is a question`)
    same(suggestion(tag), null, `${tag}: no spelling proposed`)
  }

  for (const tag of ["#love", "#together", "#nowhere", "#therapist", "#weekend", "#office", "#carpet", "#seasonal", "#instagram", "#wimbledon", "#manchester", "#podcasting", "#a11y", "#cop26", "#NASA", "#nasa", "#WCAG22", "#tbt", "#iphone", "#linkedin", "#mcdonalds", "#nyc", "#covid19", "#ukgov"]) {
    same(verdict(tag), "fine", `${tag} is one word or too short to judge`)
  }
  for (const tag of ["#AccessibilityMatters", "#a11yDay", "#NASAisCool", "#global_accessibility", "#Web3Summit", "#iPhone", "#LinkedIn", "#McDonalds", "#UKGov", "#COVID19"]) {
    same(verdict(tag), "fine", `${tag} already marks its words`)
  }
  for (const tag of ["#अभिगम्यता", "#无障碍", "#доступность", "#アクセシビリティ", "#προσβασιμότητα", "#إمكانية_الوصول"]) same(verdict(tag), "fine", `${tag}: no capitals to add`)

  same(isOneCase("#accessibilitymatters"), true, "one case")
  same(isOneCase("#ACCESSIBILITYMATTERS"), true, "all capitals is one case")
  same(isOneCase("#Accessibilitymatters"), true, "a capital first letter marks nothing")
  same(isOneCase("#AccessibilityMatters"), false, "camel case")
  same(isOneCase("#iPhone"), false, "an inner capital")
  same(isOneCase("#global_accessibility"), false, "an underscore")

  // A question with no proposal offers nothing to tick.
  const unsure = find(run("Great day. #thankyounhs"), "hashtag-case")
  same(unsure?.level, "check", "a question")
  same(unsure?.replacement, undefined, "with nothing to tick")
  // Many hashtags stay fast: only the first few different tags are judged word by word.
  const letters = "bcdfghjklmnpqrstvwxz"
  let seed = 7
  const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff)
  const tags = Array.from({ length: 160 }, () => `#${Array.from({ length: 60 }, () => letters[next() % letters.length]).join("")}`).join(" ")
  const started = performance.now()
  const many = run(tags)
  const elapsed = performance.now() - started
  check(elapsed < 500, `160 different 60-letter hashtags took ${Math.round(elapsed)} ms`)
  check(count(many, "hashtag-case") <= THRESHOLDS.maxPerRule * 2, "and the findings are capped")
  check(many.notes.some((note) => note.includes(`first ${THRESHOLDS.maxHashtagsJudged}`)), "and a note says how many were judged")
})

/* ───────────────────────────────────────────────────────────────────────── tokens */

section("tokens", () => {
  const kinds = (text: string) => tokenise(text).filter((token) => token.kind !== "text").map((token) => `${token.kind}:${token.text}`).join(" ")
  same(kinds("Read (https://example.org/guide)."), "url:https://example.org/guide", "trailing bracket and full stop are not part of the address")
  same(kinds("See www.example.org, then reply"), "url:www.example.org", "a www address")
  same(kinds("Read more: bit.ly/3abcXYZ now"), "url:bit.ly/3abcXYZ", "a shortener's address with no https")
  same(kinds("Our habit.ly/app page"), "", "a word that only ends like a shortener")
  same(kinds("See example.org/page#top."), "", "other bare domains are left as text")
  same(kinds("Mail hello@example.org or ask @acme"), "mention:@acme", "an email address is not a mention")
  same(kinds("Hi @alice@example.social and @bob.bsky.social"), "mention:@alice@example.social mention:@bob.bsky.social", "Mastodon and Bluesky handles")
  same(kinds("C# and #1 and #GAAD2026"), "hashtag:#GAAD2026", "only a tag with a letter after a clear start")
  same(kinds("© ™ ♥ ✔"), "", "text-style symbols are not emoji")
  same(tokenise("👨‍👩‍👧 👍🏽 🇮🇳 #️⃣ ❤️").filter((token) => token.kind === "emoji").length, 5, "family, skin tone, flag, keycap and heart are one emoji each")
  const text = "Line one 🎉\nLine two #Tag"
  for (const token of tokenise(text)) same(text.slice(token.start, token.end), token.text, `offsets of ${token.kind}`)
  same(tokenise(text).map((token) => token.text).join(""), text, "tokens cover the whole text")

  // Emoji newer than the runtime's own Unicode data are recognised from the names file, so the
  // same post gets the same result in every browser.
  for (const code of [0x1faea, 0x1facd, 0x1fa8a, 0x1f6d8]) {
    const emoji = String.fromCodePoint(code)
    check(emoji in data.emojiNames, `U+${code.toString(16).toUpperCase()} has a CLDR name`)
    same(tokenise(`New ${emoji} done`, data.emojiNames).filter((token) => token.kind === "emoji").length, 1, `U+${code.toString(16).toUpperCase()} is an emoji token`)
  }
  const unassigned = String.fromCodePoint(0x1fff0)
  same(isEmojiSequence(unassigned), false, "a character the runtime does not know is not an emoji on its own")
  same(isEmojiSequence(unassigned, { [unassigned]: "made up" }), true, "but is one when the names file has it")
  same(isEmojiSequence("A", { A: "made up" }), false, "an ordinary letter never is")
})

/* ───────────────────────────────────────────────────────────────────── emoji names */

section("emoji names come from CLDR", () => {
  same(emojiFile._meta.cldrVersion, "49.1.0", "the CLDR version is recorded")
  check(SOURCES.cldr.version.includes(emojiFile._meta.cldrVersion), "and is the version the page cites")
  check(/Unicode License V3/.test(emojiFile._meta.licence), "the licence is recorded")
  check(/^\d{4}-\d{2}-\d{2}$/.test(emojiFile._meta.generated), "the generation date is recorded")
  check(emojiFile._meta.sourceUrls.every((url: string) => url.includes("unicode-org/cldr-json/49.1.0")), "the source addresses are recorded")
  const name = (emoji: string) => nameEmoji(emoji, data.emojiNames).name
  same(name("🎉"), "party popper", "party popper")
  same(name("❤️"), "red heart", "with the presentation selector")
  same(name("❤"), "red heart", "without it")
  same(name("👍🏽"), "thumbs up: medium skin tone", "skin tone")
  same(name("🇮🇳"), "flag: India", "flag")
  same(name("👨‍👩‍👧"), "family: man, woman, girl", "joined sequence")
  same(name("#️⃣"), "keycap: #", "keycap")
  same(nameEmoji("🎉", data.emojiNames).fromCldr, true, "marked as a CLDR name")
  // A joined sequence CLDR does not list is named from its parts and marked as such.
  const madeUp = nameEmoji("🎉\u200D🚀", data.emojiNames)
  same(madeUp.name, "party popper, rocket", "unknown sequence named from its parts")
  same(madeUp.fromCldr, false, "and marked as not from CLDR")
  const report = run("One 🎉 two 🎉 three 🚀")
  same(report.emoji.length, 2, "two different emoji")
  same(report.emoji[0].count, 2, "the first used twice")
})

/* ───────────────────────────────────────────────────────────── look-alike characters */

section("look-alike characters are named from the Unicode Character Database", () => {
  same(lookalikeFile._meta.unicodeVersion, "18.0.0", "the Unicode version is recorded")
  check(SOURCES.ucd.version.includes(lookalikeFile._meta.unicodeVersion), "and is the version the page cites")
  check(SOURCES.uts39.version.includes(lookalikeFile._meta.unicodeVersion), "for the confusables table too")
  check(lookalikeFile._meta.sourceUrls.some((url: string) => url.endsWith("/18.0.0/security/confusables.txt")), "the confusables address is recorded")
  same(lookalikeFile.chars["1D5D4"][0], "MATHEMATICAL SANS-SERIF BOLD CAPITAL A", "name of U+1D5D4")
  same(lookalikeFile.chars["1D5D4"][1], "A", "plain equivalent of U+1D5D4")
  same(lookalikeFile.chars["24B6"][0], "CIRCLED LATIN CAPITAL LETTER A", "name of U+24B6")
  same(lookalikeFile.chars["FF21"][0], "FULLWIDTH LATIN CAPITAL LETTER A", "name of U+FF21")
  same(lookalikeFile.chars["1D00"][0], "LATIN LETTER SMALL CAPITAL A", "name of U+1D00")
  same(lookalikeFile.chars["0301"][0], "COMBINING ACUTE ACCENT", "name of U+0301")
  same(lookalikeFile.chars["0336"][0], "COMBINING LONG STROKE OVERLAY", "name of U+0336")
  // Greek and Cyrillic letters, with the Latin look-alike confusables.txt gives, or none.
  same(lookalikeFile.chars["03F2"].join("|"), "GREEK LUNATE SIGMA SYMBOL|c|homoglyph", "U+03F2 looks like c")
  same(lookalikeFile.chars["043E"].join("|"), "CYRILLIC SMALL LETTER O|o|homoglyph", "U+043E looks like o")
  same(lookalikeFile.chars["03BF"].join("|"), "GREEK SMALL LETTER OMICRON|o|homoglyph", "U+03BF looks like o")
  same(lookalikeFile.chars["03BB"].join("|"), "GREEK SMALL LETTER LAMDA||homoglyph", "U+03BB looks like no Latin letter")
  same(lookalikeFile.chars["0265"].join("|"), "LATIN SMALL LETTER TURNED H|h|turned", "U+0265 is a turned h")

  const phrases = findLookalikePhrases(`Say ${bold("Hello world")} now`, data.lookalikes)
  same(phrases.length, 1, "two styled words are one phrase")
  same(phrases[0].plain, "Hello world", "plain letters")
  same(phrases[0].letters, 10, "ten look-alike characters")
  same(phrases[0].shape, "styled", "whole words")
  same(phrases[0].chars[0].name, "MATHEMATICAL SANS-SERIF BOLD CAPITAL H", "first character's name")
  same(phrases[0].chars[0].codePoint, "U+1D5DB", "first character's code point")
  same(phrases[0].chars[0].block, "Mathematical Alphanumeric Symbols", "its block")

  same(findLookalikePhrases(`f(${italicX}) = ${italicX}² for ${italicX} ∈ ℝ`, data.lookalikes).length, 0, "single mathematical letters are left alone")
  same(findLookalikePhrases("🅰️ 🅱️ 🅾️ blood types", data.lookalikes).length, 0, "emoji forms of squared letters are left alone")
  same(findLookalikePhrases(`https://example.org/${bold("abcdef")}`, data.lookalikes, [{ start: 0, end: 40 }]).length, 0, "nothing inside a web address")
  same(findLookalikePhrases(`Solve for ${italicX}y in the plan`, data.lookalikes).length, 0, "one styled letter in one word could be a variable")
  const spaced = findLookalikePhrases(Array.from(bold("SALE")).join(" "), data.lookalikes)
  same(spaced.length, 1, "single styled letters with spaces are one phrase")
  same(spaced[0].shape, "spaced", "marked as spaced")
  const mixed = findLookalikePhrases(`${bold("B")}i${bold("g")} ${bold("n")}e${bold("w")}s`, data.lookalikes)
  same(mixed.length, 1, "styled letters mixed into words are one phrase")
  same(mixed[0].plain, "Big news", "read as the plain words")
  same(mixed[0].shape, "mixed", "marked as mixed")

  // Fullwidth letters: left alone when the post has at least as many CJK characters.
  same(findLookalikePhrases(`新しい ${fullwidth("WEB")} サイトを公開しました。`, data.lookalikes).length, 0, "fullwidth letters inside Japanese")
  same(findLookalikePhrases(`${fullwidth("SALE starts now")} at 東京 store`, data.lookalikes).length, 1, "fullwidth English beside two kanji")

  const finding = find(run(`${bold("Hello world")}, we are open.`), "lookalike-text")
  check(finding !== undefined, "the finding exists")
  same(finding?.replacement?.suggestion, "Hello world", "the replacement is the plain letters")
  check(finding?.details.some((detail) => detail.includes("U+1D5DB MATHEMATICAL SANS-SERIF BOLD CAPITAL H")) ?? false, "the finding names the character")
  check(finding?.details.some((detail) => detail.includes("Mathematical Alphanumeric Symbols block (U+1D400 to U+1D7FF)")) ?? false, "and its block")

  // Letters from two alphabets in one word: the example in W3C technique F71.
  const cook = findMixedScriptWords("Let's \u03F2\u043E\u03BFk dinner", data.lookalikes)
  same(cook.length, 1, "one mixed word")
  same(cook[0].plain, "cook", "read with the Latin look-alikes")
  same(cook[0].chars.map((char) => char.name).join(", "), "GREEK LUNATE SIGMA SYMBOL, CYRILLIC SMALL LETTER O, GREEK SMALL LETTER OMICRON", "each letter is named")
  same(findMixedScriptWords("The wavelength λ and Δt and 10 μm", data.lookalikes).length, 0, "Greek letters on their own are left alone")
  same(findMixedScriptWords("Привет мир. Καλημέρα κόσμε.", data.lookalikes).length, 0, "whole words in one alphabet are left alone")
  same(findMixedScriptWords("The Δx term and the μm scale", data.lookalikes).length, 0, "Greek letters that look like nothing Latin, beside Latin ones")

  // Upside-down text.
  same(findTurnedText("\u0265\u01DDllo \u028Do\u0279ld, this is upside down", data.lookalikes).length, 2, "two words with turned letters")
  same(findTurnedText("The vowel in 'the' is written \u0259 and r is \u0279.", data.lookalikes).length, 0, "phonetic symbols on their own are left alone")
  same(findTurnedText("sing is /s\u026A\u014B/ and red is /\u0279\u025Bd/", data.lookalikes).length, 0, "transcription between slashes is left alone")

  // Combining marks.
  const stacked = findMarkedWords("H\u0336\u031B\u0358\u0301\u0302ello", data.lookalikes)
  same(stacked.length, 1, "one word with stacked marks")
  same(stacked[0].mostMarks, 5, "five marks on one letter")
  same(stacked[0].plain, "Hello", "plain word")
  same(stacked[0].shape, "stacked", "marked as stacked")
  same(findMarkedWords("Vie\u0323\u0302t Nam", data.lookalikes).length, 0, "two marks on a Vietnamese vowel are fine")
  same(findMarkedWords("Tiếng Việt: Việt Nam, người, được, ở đâu".normalize("NFD"), data.lookalikes).length, 0, "a Vietnamese sentence typed as separate marks is fine")
  const struck = findMarkedWords(`Sale ${strike("was fifty pounds")} now`, data.lookalikes)
  same(struck.length, 1, "three struck-through words are one phrase")
  same(struck[0].plain, "was fifty pounds", "read without the line")
  same(struck[0].shape, "line", "marked as a line")
  same(findMarkedWords("a\u0336 or b", data.lookalikes).length, 0, "one struck-through letter is left alone")
})

/* ───────────────────────────────────────────────────────── descriptions and platform limits */

section("description length uses only the limits the platforms state", () => {
  same(PLATFORM_DESCRIPTION_LIMITS.map((limit) => `${limit.platform}:${limit.characters}`).join(" "), "X:1000 Pinterest:500 LinkedIn:4086", "the confirmed limits")
  for (const limit of PLATFORM_DESCRIPTION_LIMITS) check(SOURCES[limit.source].kind === "platform", `${limit.platform}: the source is the platform's own page`)
  // Bluesky and Mastodon are treated the same way: neither is checked, both are explained.
  for (const platform of ["Mastodon", "Bluesky"]) {
    check(!PLATFORM_DESCRIPTION_LIMITS.some((limit) => limit.platform === platform), `${platform} is not a checked limit`)
    const note = PLATFORMS_WITHOUT_A_STATED_LIMIT.find((item) => item.platform === platform)
    check(note?.reason.includes("source code, not its documentation") ?? false, `${platform}: the figure is labelled as coming from source code`)
  }
  const linkedin = PLATFORM_DESCRIPTION_LIMITS.find((limit) => limit.platform === "LinkedIn")
  check(linkedin?.scope?.includes("altText field") ?? false, "LinkedIn's figure is described as the API field it is")
  check(!(linkedin?.scope?.includes("scheduling") ?? true), "with nothing added about scheduling tools")

  const long = find(run("The harbour.", { description: LONG_DESCRIPTION, contains: { image: true } }), "description-too-long")
  check(LONG_DESCRIPTION.length > 1000 && LONG_DESCRIPTION.length < 4086, "the long sample is between the X and LinkedIn limits")
  check(long?.title.includes("X and Pinterest") ?? false, `names both platforms: ${long?.title}`)
  check(!(long?.title.includes("LinkedIn") ?? true), "does not name LinkedIn")
  check(long?.why.includes("Unicode code points") ?? false, "says how this tool counts")

  const medium = find(run("The harbour.", { description: LONGER_THAN_PINTEREST, contains: { image: true } }), "description-too-long")
  check(LONGER_THAN_PINTEREST.length > 500 && LONGER_THAN_PINTEREST.length <= 1000, "the medium sample is between the Pinterest and X limits")
  check(medium?.title.includes("Pinterest") ?? false, "names Pinterest")
  check(!(medium?.title.includes("X ") ?? true), "does not name X")

  same(count(run("The harbour.", { description: GOOD_DESCRIPTION, contains: { image: true } }), "description-too-long"), 0, "a short description is within every limit")
  // Code points, not what a person would count: the family emoji is seven.
  same(countCharacters("👨‍👩‍👧‍👦"), 7, "a joined family emoji is seven code points")
  same(countCharacters("abc"), 3, "three letters are three")
})

/* ───────────────────────────────────────────────────────────── media reminders and WCAG */

section("media reminders point at WCAG criteria that exist", () => {
  const refs = wcagRefs()
  const report = run("Watch this.", { contains: { video: true, gif: true, image: true } })
  const numbers = new Set(report.findings.flatMap((finding) => finding.wcag))
  for (const number of ["1.1.1", "1.2.2", "1.2.3", "1.2.5", "1.4.5", "2.2.2", "2.3.1"]) check(numbers.has(number), `a reminder cites ${number}`)
  for (const number of numbers) {
    check(number in refs, `${number} has a reference`)
    same(refs[number].href, `/wcag/${number.replace(/\./g, "-")}`, `${number} links to its page`)
    check(refs[number].title.length > 3, `${number} has its title from the criteria data`)
  }
  for (const number of MEDIA_CRITERIA) check(number in refs, `${number} is in the reference table`)
  same(refs["1.2.2"].level, "A", "1.2.2 is Level A")
  same(refs["1.3.2"].level, "A", "1.3.2 is Level A")
  same(refs["3.1.5"].level, "AAA", "3.1.5 is Level AAA")
  same(count(run("Watch this."), "video-captions"), 0, "no video reminder unless video is ticked")
  // The criterion is stated whole: its conditions and its exception.
  const motion = find(report, "gif-motion")
  for (const part of ["starts automatically", "more than five seconds", "in parallel with other content", "essential"]) {
    check(motion?.why.includes(part) ?? false, `2.2.2 is stated with "${part}"`)
  }
  check(find(run("W E L C O M E to our shop"), "spaced-letters")?.wcag.includes("1.3.2") ?? false, "spaced-out letters cite 1.3.2")
})

/* ───────────────────────────────────────────────────────────────────── reading level */

section("reading level follows the readability checker's minimum length", () => {
  same(READABILITY.minWordsForScores, 100, "the readability checker's minimum is 100 words")
  const short = run("We are open today. Come and see us.")
  same(short.reading.averageGrade, null, "no grade for a short post")
  same(short.reading.minimumWords, READABILITY.minWordsForScores, "the minimum shown is the readability checker's")
  same(count(short, "reading-level"), 0, "and no reading level finding")

  const sentence = "The committee will consider the implementation of the revised accessibility regulations in accordance with the statutory requirements. "
  const long = run(sentence.repeat(8))
  check(long.reading.words >= 100, `enough words to score, got ${long.reading.words}`)
  check(typeof long.reading.averageGrade === "number", "a grade is given")
  same(long.reading.notEnglish, false, "recognised as English")
  same(long.reading.aboveLowerSecondary, true, "above lower secondary level")
  same(find(long, "reading-level")?.level, "check", "raised as a question")
  check(find(long, "reading-level")?.wcag.includes("3.1.5") ?? false, "cites 3.1.5")

  // Other languages are not scored with English formulas.
  const german = run("Wir freuen uns sehr, Ihnen heute mitteilen zu können, dass unser neues Gemeindezentrum am Montag eröffnet wird. ".repeat(8))
  check(german.reading.words >= 100, "the German post is long enough to have been scored")
  same(german.reading.notEnglish, true, "German is recognised as not English")
  same(german.reading.averageGrade, null, "and gets no grade")
  same(count(german, "reading-level"), 0, "and no reading level finding")

  // Web addresses, mentions and emoji are not words. A hashtag inside a sentence is one word, and
  // hashtags after the last sentence are not part of any sentence.
  same(run("Hello https://example.org/a/b/c @someone 🎉").reading.words, 1, "one word")
  same(run("Today #GlobalAccessibilityAwarenessDay").reading.words, 1, "a trailing hashtag is not counted")
  same(run("Join #GAAD today").reading.words, 3, "a hashtag inside the sentence counts as one word")
  const tagged = run("We are open. #GlobalAccessibilityAwarenessDay #InternationalDayOfPersonsWithDisabilities #DisabilityPrideMonthTwentyTwentySix #NothingAboutUsWithoutUs #AccessibleByDesignForEveryone")
  same(tagged.reading.words, 3, "five trailing hashtags add no words")
  same(count(tagged, "long-sentence"), 0, "and are not a long sentence")
  // A line break ends an item.
  same(count(run(Array.from({ length: 30 }, (_, index) => `item number ${index}`).join("\n")), "long-sentence"), 0, "thirty short lines are not one long sentence")
})

/* ─────────────────────────────────────────────────────────────────── cleaned version */

section("the cleaned version changes only what was chosen, and counts what it changed", () => {
  const text = `Join us #accessibilitymatters and ${bold("Hello")} again #accessibilitymatters`
  const report = run(text)
  const tag = find(report, "hashtag-case")
  const fancy = find(report, "lookalike-text")
  check(tag?.replacement !== undefined && fancy?.replacement !== undefined, "both offer a replacement")
  same(tag?.replacement?.spans.length, 2, "the hashtag is replaced in both places")
  same(applyReplacements(report.text, []), text, "nothing chosen, nothing changed")
  same(applyReplacements(report.text, [tag!.replacement!]), `Join us #AccessibilityMatters and ${bold("Hello")} again #AccessibilityMatters`, "only the hashtag")
  same(applyReplacements(report.text, [tag!.replacement!, fancy!.replacement!]), "Join us #AccessibilityMatters and Hello again #AccessibilityMatters", "both")
  same(applyReplacements(report.text, [{ spans: tag!.replacement!.spans, suggestion: "#AccessibilityMatters2026" }]), `Join us #AccessibilityMatters2026 and ${bold("Hello")} again #AccessibilityMatters2026`, "an edited suggestion")
  // Offsets survive Windows line endings.
  const windows = run("First line\r\n#accessibilitymatters")
  same(applyReplacements(windows.text, [find(windows, "hashtag-case")!.replacement!]), "First line\n#AccessibilityMatters", "line endings are normalised first")

  const choice = (finding: Finding, suggestion = finding.replacement!.suggestion) => ({ id: finding.id, spans: finding.replacement!.spans, suggestion })
  const both = applyChoices(report.text, [choice(tag!), choice(fancy!)])
  same(both.text, "Join us #AccessibilityMatters and Hello again #AccessibilityMatters", "two changes made")
  same(both.applied.length, 2, "and counted as two")
  same(both.skipped.length, 0, "none left out")

  // A change edited back to what was written changes nothing, and is not counted.
  const noop = applyChoices(report.text, [choice(tag!, "#accessibilitymatters")])
  same(noop.text, report.text, "the text is unchanged")
  same(noop.applied.length, 0, "no change is counted")
  same(noop.skipped.join(), tag!.id, "and the one left out is named")

  // Two ticked changes that overlap: the first is made, the second is left out and named.
  const overlap = run(`${bold("H")}\u0336\u0321\u032A${bold("ello")} there`)
  const offered = overlap.findings.filter((finding) => finding.replacement)
  same(offered.length, 2, "the word is offered two changes")
  const made = applyChoices(overlap.text, offered.map((finding) => choice(finding)))
  same(made.applied.length, 1, "one is made")
  same(made.skipped.length, 1, "one is left out")
  same(made.text, applyReplacements(overlap.text, [offered.find((finding) => finding.id === made.applied[0])!.replacement!]), "and the text has exactly the one that was made")

  // A tag used twice, once inside a longer tag: each finding changes only its own tag.
  const twice = run("Join #accessibilitymatters today #AccessibilityMatters and #accessibilitymattersnow")
  const first = twice.findings.find((finding) => finding.quote === "#accessibilitymatters")
  same(first?.replacement?.spans.length, 1, "the shorter tag is found once")
  same(applyChoices(twice.text, [choice(first!)]).text, "Join #AccessibilityMatters today #AccessibilityMatters and #accessibilitymattersnow", "and the longer tag is untouched")
})

/* ───────────────────────────────────────────────────────────────────────── preview */

section("the preview names emoji and symbols and invents nothing", () => {
  const preview = (text: string) => previewText(run(text).preview)
  same(preview("Great news 🎉"), "Great news [party popper]", "emoji name")
  same(preview("We ❤️ it"), "We [red heart] it", "emoji in the middle")
  same(preview("Tick • then → go"), "Tick [bullet] then [right-pointing arrow] go", "named symbols")
  same(preview("Cost: £5 (50% off), email a@b.org!"), "Cost: £5 (50% off), email a@b.org!", "ordinary punctuation is left as written")
  check(preview(`${bold("Hello")} all`).startsWith("Hello (written with look-alike symbols: may not be read as these letters)"), "look-alike letters shown as plain letters with a note")
  same(preview("Line one\n\nLine two"), "Line one\n\nLine two", "line breaks are kept")

  // Hashtags are shown exactly as written. No tag is ever split into words.
  for (const tag of ["#iPhone", "#LinkedIn", "#COVID19", "#0a0a0a", "#GlobalAccessibilityAwarenessDay", "#WCAGDay", "#Web3Summit", "#love"]) {
    same(preview(`Today ${tag}`), `Today ${tag}`, `${tag} is shown as written`)
  }
  same(preview("Today #globalaccessibilityawarenessday"), "Today #globalaccessibilityawarenessday (written in one case: may be read as one run of letters)", "a one-case tag we question gets a note in words")
  same(preview("Today #liverpool"), "Today #liverpool", "a one-word tag gets no note")

  // Rows of symbols are shown as they are. No count is invented.
  check(preview("Title\n=====\nBody").includes("====="), "a divider is shown as written")
  check(!/\d+ times|the symbol/.test(preview("Title\n=====\nBody *****")), "and never turned into a count")
  check(preview("Title\n=====\nBody").includes("how much of this is read depends on the listener's punctuation setting"), "with a note that it depends on settings")
  same(preview("╔══════╗\n║ SALE ║\n╚══════╝"), "╔══════╗\n║ SALE ║\n╚══════╝", "a frame is shown as written")

  for (const { name, report } of allReports) {
    for (const line of report.preview) {
      for (const segment of line) {
        if (segment.kind === "hashtag" || segment.kind === "decoration" || segment.kind === "mention" || segment.kind === "url") {
          check(segment.spoken === segment.written, `${name}: ${segment.kind} "${segment.written.slice(0, 30)}" is shown as written`)
        }
      }
    }
  }
  same(run("").findings.length, 0, "an empty post has no findings")
  same(run("").preview.length, 1, "and an empty preview")
})

/* ───────────────────────────────────────────── rules that hold for every post in this file */

section("every finding: what may be a Fix, what it must say, and nothing that changes nothing", () => {
  check(allReports.length >= 250, `${allReports.length} posts were run`)
  const everything = allReports.flatMap(({ name, report }) => report.findings.map((finding) => ({ name, finding, report })))
  const rulesSeen = new Set(everything.map(({ finding }) => finding.rule))
  check(rulesSeen.size >= 30, `the posts exercise most rules, saw ${rulesSeen.size}`)

  // "Fix" is kept for these. Everything else is a question, whatever the post.
  const MAY_BE_FIX = new Set<RuleId>(["hashtag-case", "emoji-run", "lookalike-text", "emoticon", "ascii-art", "image-no-description", "description-not-a-description"])
  // Guidance the UK Government Communication Service lists under "May do".
  const GCS_OPTIONAL_RULES = new Set<RuleId>(["hashtag-case", "hashtag-count", "hashtag-placement", "emoji-run", "emoji-count", "emoji-repeat", "emoji-bullets", "emoji-mid-text"])
  // Findings that go beyond their source must say so.
  const OUR_READING = new Set<RuleId>(["emoji-start", "stacked-marks", "separator", "long-url"])

  for (const { name, finding, report } of everything) {
    const label = `${name}: ${finding.rule} "${finding.title}"`
    if (finding.level === "fix") check(MAY_BE_FIX.has(finding.rule), `${label} may not be a Fix`)
    check(finding.title.length > 0 && finding.why.length > 20 && finding.whatToDo.length > 5, `${label}: title, reason and action`)
    check(finding.sources.length > 0, `${label}: at least one source`)
    for (const id of finding.sources) check(id in SOURCES, `${label}: source ${id} exists`)
    if (finding.area !== "media") check(finding.quote.length > 0, `${label}: quotes the text that triggered it`)
    for (const text of [finding.title, finding.why, finding.whatToDo, ...finding.details]) {
      check(!/[\u2013\u2014]/.test(text), `${label}: no en or em dash in "${text.slice(0, 40)}"`)
      check(!/Unicode names?\b/.test(text) || /Unicode name of|formal Unicode/.test(text), `${label}: CLDR short names are not called Unicode names`)
    }
    for (const number of finding.wcag) check(/^\d\.\d\.\d{1,2}$/.test(number), `${label}: ${number} is a criterion number`)

    if (GCS_OPTIONAL_RULES.has(finding.rule) && finding.sources.includes("gcs")) check(/optional/.test(finding.why), `${label}: says the UK guidance lists this as optional`)
    if (finding.sources.includes("nvda")) check(finding.why.includes("NVDA 2026.3.3"), `${label}: gives the NVDA version`)
    if (OUR_READING.has(finding.rule)) check(/our reading|our own reading|this tool's own/.test(finding.why), `${label}: says which part is ours`)
    if (finding.rule === "separator" || finding.rule === "description-redundant-phrase") same(finding.wcag.length, 0, `${label}: carries no WCAG tag`)
    if (finding.rule === "emoji-bullets" || finding.rule === "emoji-run") check(!/would begin with|will begin with/.test(finding.why), `${label}: does not state as fact what a screen reader will say`)

    const replacement = finding.replacement
    if (replacement) {
      check(replacement.suggestion !== replacement.original, `${label}: the change offered is a change`)
      check(replacement.suggestion.trim().length > 0, `${label}: the change offered is not empty`)
      for (const span of replacement.spans) same(report.text.slice(span.start, span.end), replacement.original, `${label}: the span is exactly the original`)
      same(finding.area, "post", `${label}: only the post is ever changed`)
    }
  }
  for (const id of SOURCE_ORDER) check(/^https?:\/\//.test(SOURCES[id].url), `${id} has an address`)
  same(SOURCE_ORDER.length, Object.keys(SOURCES).length, "the page lists every source")
  same(new Set(SOURCE_ORDER).size, SOURCE_ORDER.length, "each once")

  // The numbers that come from guidance, and the cut-offs that are ours.
  same(THRESHOLDS.maxHashtags, 2, "two hashtags: the Australian Government Style Manual")
  same(THRESHOLDS.maxEmoji, 3, "three emoji: the UK Government Communication Service")
  const runFinding = find(run("Well done 👏👏👏"), "emoji-run")
  check(/Neither gives a number/.test(runFinding?.why ?? ""), "the emoji-in-a-row cut-off is labelled as the tool's own")
  check(/Neither gives a number/.test(find(run("BIG NEWS COMING SOON for all."), "all-caps")?.why ?? ""), "so is the capitals cut-off")
  check(/this tool's own/.test(find(run("Read https://example.org/publications/2026/annual-accessibility-report-final-version"), "long-url")?.why ?? ""), "so is the long address cut-off")
  // The UK guidance is quoted, with its category.
  const longUrl = find(run("Read https://example.org/publications/2026/annual-accessibility-report-final-version"), "long-url")
  check(longUrl?.why.includes('"Do not use full website addresses"') ?? false, "the long address finding quotes the guidance")
  check(longUrl?.why.includes('under "should do"') ?? false, "and names its category")
  check(!/in text|the form to use/.test(longUrl?.why ?? ""), "and adds nothing to the quotation")
  // The Australian manual: words in the image go in the post text.
  check(find(run("Our team.", { contains: { image: true } }), "image-text")?.why.includes("in the text of the post itself") ?? false, "the Australian manual is reported as it reads")
})

/* ───────────────────────────────────────────────────────────── the data files' own records */

section("the data files record where they came from", () => {
  check((wordFile._meta.source as string).includes("2020.12.07"), "the SCOWL version is recorded")
  check(SOURCES.scowl.version.includes("2020.12.07"), "and is the version the page cites")
  check((wordFile._meta.notices as string[]).some((notice) => notice.includes("Kevin Atkinson")), "with its copyright notice")
  check((wordFile._meta.notices as string[]).some((notice) => notice.includes("GeoNames") && notice.includes("Creative Commons Attribution 4.0")), "and the GeoNames attribution and licence")
  const generated = new Date(`${wordFile._meta.generated}T12:00:00`)
  const longDate = generated.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  check(SOURCES.geonames.version.includes(longDate), `the page gives the day the place names were downloaded (${longDate})`)
  same(Object.keys(wordFile._meta.counts).join(" "), "top common more known places", "five lists")
  for (const [list, size] of Object.entries(wordFile._meta.counts as Record<string, number>)) {
    same((wordFile[list] as string).split(" ").length, size, `${list} has the number of words its record says`)
  }
})

/* ─────────────────────────────────────────────────────────────────────── other notes */

section("notes and limits", () => {
  const noted = run("Read our new guide today.", { contains: { link: true } })
  same(noted.notes.length, 1, "a ticked link with no address in the text is noted")
  same(noted.findings.length, 0, "and is not a finding")
  same(run("Read it at https://example.org/guide", { contains: { link: true } }).notes.length, 0, "no note when the address is there")

  const many = run(Array.from({ length: 40 }, (_, index) => `Row ${index} ***** end`).join("\n"))
  check(count(many, "separator") <= THRESHOLDS.maxPerRule * 2, "one repeated problem is capped")
})

/* ───────────────────────────────────────────────────────── awkward input stays fast and safe */

section("awkward input", () => {
  const timed = (name: string, text: string, description = "") => {
    const started = performance.now()
    const report = run(text, { description, contains: { image: true, video: true, gif: true, link: true } })
    const elapsed = performance.now() - started
    check(elapsed < 3000, `${name}: finished in ${Math.round(elapsed)} ms`)
    same(report.text.length, text.replace(/\r\n?/g, "\n").length, `${name}: the analysed text is the pasted text`)
    same(previewText(report.preview).length > 0 || text.trim() === "", true, `${name}: a preview is produced`)
    for (const finding of report.findings) {
      if (finding.replacement) check(finding.replacement.suggestion !== finding.replacement.original, `${name}: no change that changes nothing`)
    }
  }
  timed("ten thousand emoji-free characters", "The quick brown fox jumps over the lazy dog. ".repeat(222))
  timed("two thousand emoji on one line", "🎉".repeat(2000))
  timed("emoji and words alternating", "word 🎉 ".repeat(1200))
  timed("one enormous hashtag", `#${"accessibility".repeat(700)}`)
  timed("a thousand hashtags", Array.from({ length: 1000 }, (_, index) => `#tag${index}thing`).join(" "))
  timed("a thousand long one-case hashtags", Array.from({ length: 1000 }, (_, index) => `#accessibilitymattersforeveryone${"abcdefghij"[index % 10]}${"klmnopqrst"[Math.floor(index / 10) % 10]}${"uvwxyzabcd"[Math.floor(index / 100) % 10]}today`).join(" "))
  timed("ten thousand symbols", "=-*~_".repeat(2000))
  timed("ten thousand look-alike letters", bold("hello world ").repeat(800))
  timed("stacked marks everywhere", "a\u0301\u0302\u0303\u0304\u0305".repeat(1500))
  timed("strikethrough everywhere", strike("word ".repeat(1500)))
  timed("many short lines", "line\n".repeat(2000))
  timed("many single letters", "A B C D E F G H ".repeat(600))
  timed("a long web address", `https://example.org/${"a/".repeat(4000)}`)
  timed("a long description", "Post.", "word ".repeat(2000))
  timed("lone surrogates and control characters", "\uD83D lone surrogate \uDE00 and \u0000 nul and \uFEFF bom")
  // Deterministic noise: every kind of character the rules look at, in a fixed shuffled order.
  const alphabet = ["a", "B", " ", "\n", "#", "@", "🎉", "❤️", ":)", "=", "*", "é", "\u0301", "\u0336", bold("a"), "http://x.yz/a ", "bit.ly/a ", "9", ".", "!", "漢", "ｗ", "\u043E", "\u03BF", "\u0265", "(", ")", "║"]
  let seed = 12345
  const next = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff)
  for (let round = 0; round < 20; round += 1) {
    let noise = ""
    for (let index = 0; index < 600; index += 1) noise += alphabet[next() % alphabet.length]
    timed(`noise ${round}`, noise, noise.slice(0, 200))
  }
})

for (const line of sections) console.log(line)
console.log(`all social post checker checks passed (${checks} assertions)`)
