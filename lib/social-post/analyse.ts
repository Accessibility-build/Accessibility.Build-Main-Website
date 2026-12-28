import { checkImage, normalizeText, repeats } from "@/lib/alt-text-audit/rules"
import type { CollectedImage } from "@/lib/alt-text-audit/types"
import { analyseReadability, THRESHOLDS as READABILITY } from "@/lib/readability/analyse"
import { LOWER_SECONDARY_GRADE } from "@/lib/readability/formulas"
import { emojiKey, nameEmoji } from "./emoji"
import { checkHashtag, isEverydayWord, isKnownWord, type HashtagCheck } from "./hashtags"
import {
  CONFIDENT_LETTERS,
  blockRange,
  countEastAsian,
  findLookalikePhrases,
  findMarkedWords,
  findMixedScriptWords,
  findTurnedText,
  lookUp,
  type NamedChar,
} from "./lookalikes"
import { PLATFORM_DESCRIPTION_LIMITS, countCharacters } from "./platform-limits"
import { buildPreview } from "./preview"
import { SOURCES, type SourceId } from "./sources"
import { SHORTENER_HOSTS, hasWord, linesOf, normalisePost, tokenise, type Token } from "./tokens"
import type { AnalysisData, EmojiUse, Finding, FindingArea, Level, PostInput, PostReport, Replacement, RuleId } from "./types"

/**
 * The Social Media Post Accessibility Checker's rules.
 *
 * Pure: text in, findings out. It runs in the browser on what the visitor pastes and in Node for
 * the tests. It cannot see an image, a video or a colour, so anything about those is a reminder
 * raised only when the visitor ticks that the post has one.
 *
 * The rule that shapes every choice here: telling someone to change something that is fine is
 * worse than missing something that is not. "Fix" is kept for cases where published guidance
 * advises against the thing and the checker is confident it found it. Everything else is "Check".
 *
 * Every finding names its sources (lib/social-post/sources.ts), and its wording says which part
 * comes from the source and which part is this tool's own reading or its own number.
 */

export const THRESHOLDS = {
  /** Australian Government Style Manual: "You need no more than 2 hashtags." UK GCS, as optional: "1 to 2 per post". */
  maxHashtags: 2,
  /** UK Government Communication Service, as an optional practice: "Use no more than three emojis in a post." */
  maxEmoji: 3,
  /** Ours: two emoji together is a question, three or more is a finding. */
  emojiRunFix: 3,
  /** Ours: shouted words in a row before the checker asks. */
  capsRunCheck: 4,
  /** Ours: single letters in a row, with a space between each, before the checker asks. */
  spacedLetters: 4,
  /** Ours: a web address longer than this is called long. */
  longUrlCharacters: 60,
  /** Ours: the same symbol this many times in a row is a divider. */
  separatorRun: 5,
  /** Ours: lines and symbols a picture drawn with characters needs before the checker is sure of it. */
  artFixLines: 3,
  artFixSymbols: 20,
  /** Ours: share of a description's letters in capitals before the checker asks. */
  descriptionCapsShare: 0.8,
  /** Ours: at most this many findings of one kind are listed one by one. */
  maxPerRule: 6,
  /** Ours: how many different hashtags are judged word by word, to keep the check instant. */
  maxHashtagsJudged: 40,
  /** Ours: share of a post's words that must be English before a reading level is given. */
  englishShare: 0.6,
} as const

// Emoticons made of punctuation. Each must stand alone: white space or the start of a line before
// it, and white space, sentence punctuation, a closing bracket or the end after it.
const EMOTICON_BODIES = [
  ":-)", ":)", ":-(", ":(", ";-)", ";)", ":-D", ":D", ":-P", ":P", ":-p", ":p", ":-/", ":/", ":'(", ":-O", ":-o", ":-|", ":|",
  ":-*", "<3", "</3", "^_^", "-_-", "o_O", "O_o", "T_T", ">:(", "=)", "=(", "=D", "xD", "XD", ";P", ":-]", ":]", ":3",
]
/** These can also be ordinary text ("scores <3 are low", "a ratio of 4 :3", the initials XD), so the checker asks. */
const AMBIGUOUS_EMOTICONS = new Set(["<3", ":3", ":/", ":|", "xD", "XD", "=)", "=("])
// Only regular expression syntax characters: with the u flag, escaping anything else is an error.
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")
const EMOTICON_RE = new RegExp(
  `(^|[\\s])(:-?[)(]{2,}|${EMOTICON_BODIES.map(escapeRegExp).join("|")}|¯\\\\_\\(ツ\\)_\\/¯|ಠ_ಠ|ʕ•ᴥ•ʔ|\\(╯°□°[)）]╯︵ ?┻━┻)(?=$|[\\s.,!?)])`,
  "gmu",
)
/** A face in brackets built from symbols: "(◕‿◕)". No ASCII letters or digits, and at least one symbol or mark. */
const KAOMOJI_RE = /(^|[\s])(\([^()A-Za-z0-9\n]{2,14}\))(?=$|[\s.,!?])/gmu

const fmt = (value: number) => value.toLocaleString("en-GB")
const plural = (count: number, one: string, many: string) => `${fmt(count)} ${count === 1 ? one : many}`

function shorten(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim()
  if (Array.from(clean).length <= max) return clean
  return `${Array.from(clean).slice(0, max).join("").trimEnd()}...`
}

/** A few words either side of a span on its own line, for quoting something in context. */
function contextOf(text: string, start: number, end: number, reach = 32): string {
  const lineStart = text.lastIndexOf("\n", start - 1) + 1
  const lineEndAt = text.indexOf("\n", end)
  const lineEnd = lineEndAt === -1 ? text.length : lineEndAt
  let from = Math.max(lineStart, start - reach)
  let to = Math.min(lineEnd, end + reach)
  if (from > lineStart) {
    const space = text.indexOf(" ", from)
    if (space !== -1 && space < start) from = space + 1
  }
  if (to < lineEnd) {
    const space = text.lastIndexOf(" ", to)
    if (space > end) to = space
  }
  return `${from > lineStart ? "... " : ""}${text.slice(from, to).trim()}${to < lineEnd ? " ..." : ""}`
}

const src = (...ids: SourceId[]) => ids
const S508 = SOURCES.s508.short
const GCS = `the ${SOURCES.gcs.short}`
const GCS_START = `The ${SOURCES.gcs.short}`
const AUSM_START = `The ${SOURCES.ausm.short}`
const NVDA_VERSION = SOURCES.nvda.version

/* ───────────────────────────────────────────────────────── wording used by more than one rule */

const WHY = {
  multiwordHashtag: `${S508} says a screen reader may treat a multiword hashtag as one word and read it that way, which can come out confusing or unintelligible, and says to always capitalise each word. ${AUSM_START} gives the same instruction, and ${GCS} lists it as an optional practice.`,
  emojiSpoken: `Whether and how emoji are spoken depends on the listener's software and settings: the user guide for ${NVDA_VERSION}, for one, makes speaking emoji descriptions an option.`,
  lookalikes: `W3C lists using look-alike characters in place of the real ones, with no text alternative, as a failure of WCAG 1.1.1 (technique F71), and says such characters are not processed the same by text-to-speech tools. ${S508} says it is best to avoid special characters in social media posts, because screen readers may struggle to identify them.`,
  nvdaNormalises: `What a screen reader does with them varies. The user guide for ${NVDA_VERSION} says its Unicode normalization setting, which is on by default, speaks a bold "𝐡" as "h". That is one screen reader's documented behaviour in one version, not a rule for all of them.`,
  specialCharacters: `${S508} describes special characters as letters or symbols that do not appear on the QWERTY keyboard, and says it is best to avoid them in social media posts, because screen readers may struggle to identify them. It does not mention combining marks by name: counting them as special characters is our reading.`,
  divider: `The user guide for ${NVDA_VERSION} describes a punctuation and symbol level that decides how much punctuation is spoken as words, so how much of a row like this is read aloud depends on each listener's settings. None of the guidance this tool uses covers rows of symbols. Raising them is our own reading of WCAG 1.1.1, which expects decoration to be done in a way assistive technology can ignore: plain post text has no way to mark it.`,
  asciiArt:
    "WCAG's definition of non-text content includes ASCII art: a picture made by arranging characters. W3C lists ASCII art with no text alternative as a failure of 1.1.1 (technique F72), and technique H86 says it can be very confusing to people using screen readers and should have a text explanation of what the picture is.",
}

const KIND_WHY: Record<string, string> = {
  math: "These are not letters in a bold, italic or script font. They are separate Unicode characters made for mathematics, and the Unicode Standard says characters from the Mathematical Alphanumeric Symbols block should not be used to style non-mathematical text.",
  letterlike:
    "These are not letters in a bold, italic or script font. They are separate Unicode characters made for mathematics, and the Unicode Standard says characters from the Mathematical Alphanumeric Symbols block should not be used to style non-mathematical text.",
  enclosed:
    "These are enclosed symbols. The Unicode Standard says many of them come from older East Asian character sets and were originally meant as bullets for lists.",
  fullwidth:
    "These are fullwidth forms. The Unicode Standard says the block holds the extra forms needed to convert text to and from East Asian encodings that use both wide and narrow characters.",
  smallcap:
    "These are small capital letters used in phonetic alphabets. The Unicode Standard encodes them as separate characters because they have distinct meanings in plain text.",
  modifier: "These are modifier letters: raised or lowered forms that the Unicode Standard says are commonly used in technical phonetic transcription.",
}
const KIND_SOURCE: Record<string, SourceId> = {
  math: "unicodeSymbols",
  letterlike: "unicodeSymbols",
  enclosed: "unicodeSymbols",
  fullwidth: "unicodeFullwidth",
  smallcap: "unicodeLatin",
  modifier: "unicodeLatin",
}

interface EmojiOccurrence {
  token: Token
  key: string
  name: string
  fromCldr: boolean
  /** Position among the emoji of its line that sit together, 0 for the first. */
  runIndex: number
  runId: number
  /** Something a reader would call a word comes before it on its line. */
  wordBefore: boolean
  /** Words come after it on its line. */
  wordAfter: boolean
}

type AddFinding = (
  rule: RuleId,
  level: Level,
  area: FindingArea,
  fields: {
    title: string
    quote?: string
    details?: string[]
    why: string
    whatToDo: string
    sources: SourceId[]
    wcag?: string[]
    start?: number
    replacement?: Replacement
  },
) => void

/** Valid Roman numerals of two or more letters: chapter numbers, not shouting. */
const ROMAN_NUMERAL = /^(?=[IVXLCDM]{2,}$)M{0,3}(?:CM|CD|D?C{0,3})(?:XC|XL|L?X{0,3})(?:IX|IV|V?I{0,3})$/

const describeChar = (char: NamedChar) => `${char.char} is ${char.codePoint} ${char.name}`
function listChars(chars: NamedChar[], limit = 5): string[] {
  const shown = chars.slice(0, limit).map(describeChar)
  if (chars.length > limit) shown.push(`and ${plural(chars.length - limit, "more character", "more characters")}.`)
  return shown
}
const blocksOf = (chars: NamedChar[], data: AnalysisData) =>
  [...new Set(chars.map((char) => char.block))].map((block) => `the ${block} block (${blockRange(block, data.lookalikes)})`).join(" and ")

/** Emoji with their runs and where they sit on their lines. */
function collectEmoji(lines: Token[][], data: AnalysisData): EmojiOccurrence[] {
  const occurrences: EmojiOccurrence[] = []
  let runCounter = 0
  for (const line of lines) {
    let previous: EmojiOccurrence | null = null
    let onlySpaceSince = true
    // Where the line's first word-like token and its last word are, worked out once per line.
    const wordish = (other: Token) => hasWord(other) || other.kind === "hashtag" || other.kind === "mention" || other.kind === "url"
    const first = line.findIndex(wordish)
    const firstWordish = first === -1 ? Number.MAX_SAFE_INTEGER : first
    let lastWord = -1
    for (let index = line.length - 1; index >= 0; index -= 1) {
      if (hasWord(line[index])) {
        lastWord = index
        break
      }
    }
    for (let position = 0; position < line.length; position += 1) {
      const token = line[position]
      if (token.kind !== "emoji") {
        if (token.kind !== "text" || token.text.trim() !== "") onlySpaceSince = false
        continue
      }
      const { name, fromCldr } = nameEmoji(token.text, data.emojiNames)
      const joins: EmojiOccurrence | null = previous && onlySpaceSince ? previous : null
      if (!joins) runCounter += 1
      const occurrence: EmojiOccurrence = {
        token,
        key: emojiKey(token.text),
        name,
        fromCldr,
        runId: joins ? joins.runId : runCounter,
        runIndex: joins ? joins.runIndex + 1 : 0,
        wordBefore: position > firstWordish,
        wordAfter: position < lastWord,
      }
      occurrences.push(occurrence)
      previous = occurrence
      onlySpaceSince = true
    }
  }
  return occurrences
}

/**
 * Emoji in a row, and too many emoji. Used on the post and on the description.
 */
function emojiRunAndCount(text: string, occurrences: EmojiOccurrence[], area: FindingArea, add: AddFinding): void {
  const where = area === "description" ? " in the description" : ""
  const runs = new Map<number, EmojiOccurrence[]>()
  for (const occurrence of occurrences) runs.set(occurrence.runId, [...(runs.get(occurrence.runId) ?? []), occurrence])
  for (const run of runs.values()) {
    if (run.length < 2) continue
    const first = run[0].token
    const last = run[run.length - 1].token
    // The guidance is written about the text of a post. Applying it to a description is our reading.
    const sure = area === "post" && run.length >= THRESHOLDS.emojiRunFix
    add("emoji-run", sure ? "fix" : "check", area, {
      title: `${fmt(run.length)} emoji in a row${where}`,
      quote: text.slice(first.start, last.end),
      details: [`Their CLDR short names, in order: ${run.map((item) => item.name).join(", ")}.`],
      why: `${S508} says screen readers will describe each emoji individually, which can take a lot of time, and that it is best to avoid using several emojis in a row. ${GCS_START} lists not using one emoji after another as an optional practice. Neither gives a number: this tool treats ${THRESHOLDS.emojiRunFix} or more as several and asks about two.${
        area === "description" ? " Both are written about the text of a post. Applying them to an image description is our reading." : ""
      } ${WHY.emojiSpoken}`,
      whatToDo: sure ? "Keep one, or none." : "Consider keeping just one of the two.",
      sources: src("s508", "gcs", "cldr", "nvda"),
      start: area === "post" ? first.start : undefined,
    })
  }
  if (occurrences.length > THRESHOLDS.maxEmoji) {
    add("emoji-count", "check", area, {
      title: `${fmt(occurrences.length)} emoji${where || " in one post"}`,
      quote: occurrences.map((item) => item.token.text).join(" "),
      details: occurrences.slice(0, 12).map((item) => `${item.token.text} ${item.name}`),
      why: `${GCS_START} lists a limit of three emojis a post as an optional practice. ${S508} says it is best to limit your overall use of emojis, because too many in one post can be confusing or annoying for people using screen readers.${
        area === "description" ? " Both are written about the text of a post. Applying them to an image description is our reading." : ""
      }`,
      whatToDo: "Keep the ones that add something the words do not.",
      sources: src("gcs", "s508", "cldr"),
      start: area === "post" ? occurrences[0].token.start : undefined,
    })
  }
}

/**
 * Text written with look-alike characters, letters from mixed alphabets, upside-down text and
 * combining marks. Used on the post and on the description. Replacements are only offered for the
 * post, because the cleaned copy is a copy of the post.
 */
function lookalikeChecks(text: string, urlSpans: { start: number; end: number }[], area: FindingArea, data: AnalysisData, add: AddFinding): void {
  const offerChange = area === "post"
  const where = area === "description" ? " in the description" : ""
  const eastAsian = countEastAsian(text) > 0
  const lineOf = (start: number, end: number) => {
    const lineStart = text.lastIndexOf("\n", start - 1) + 1
    const lineEndAt = text.indexOf("\n", end)
    return text.slice(lineStart, lineEndAt === -1 ? text.length : lineEndAt)
  }
  /** At least one real English word, and most of the words: "Big news" yes, "dxdydz" no. */
  const readsAsEnglish = (plain: string, spaced: boolean) => {
    const joined = spaced ? plain.replace(/(\S) (?=\S)/g, "$1") : plain
    const words = (joined.toLowerCase().match(/[a-z]{2,}/g) ?? []).filter((word) => word.length >= 2)
    if (words.length === 0) return false
    const known = words.filter((word) => isEverydayWord(word, data.words))
    return known.some((word) => word.length >= 3) && known.length * 2 >= words.length
  }

  for (const phrase of findLookalikePhrases(text, data.lookalikes, urlSpans).slice(0, THRESHOLDS.maxPerRule)) {
    // Mathematical letters beside mathematical operators are mathematics.
    const mathsNearby = /[^\x00-\x7F]/.test(lineOf(phrase.start, phrase.end).replace(/[^\p{Sm}]/gu, ""))
    const fullwidthBesideEastAsian = eastAsian && phrase.kinds.includes("fullwidth")
    const sure =
      phrase.letters >= CONFIDENT_LETTERS && readsAsEnglish(phrase.plain, phrase.shape === "spaced") && !mathsNearby && !fullwidthBesideEastAsian
    const mainKind = phrase.kinds.find((kind) => kind !== "letterlike") ?? phrase.kinds[0]
    const shapeNote =
      phrase.shape === "spaced"
        ? ["Each letter is a separate symbol with a space after it."]
        : phrase.shape === "mixed"
          ? ["Some letters in these words are symbols and the rest are ordinary letters."]
          : []
    add("lookalike-text", sure ? "fix" : "check", area, {
      title: sure ? `Words written with look-alike symbols${where}` : `Is this styled text made of symbols${where}?`,
      quote: phrase.written,
      details: [
        `In ordinary letters: ${phrase.plain}`,
        `${plural(phrase.letters, "character", "characters")} from ${blocksOf(phrase.chars, data)}.`,
        ...shapeNote,
        ...listChars(phrase.chars),
      ],
      why: `${KIND_WHY[mainKind]} ${WHY.lookalikes} ${WHY.nvdaNormalises}`,
      whatToDo: sure
        ? `Use ordinary letters: "${phrase.plain}".${offerChange ? " Tick the box to use them in the cleaned copy." : ""}`
        : `If these stand for the letters "${phrase.plain}", use ordinary letters. If they are mathematics, phonetics or ordinary writing in your language, leave them.`,
      sources: src(KIND_SOURCE[mainKind], "ucd", "f71", "s508", "nvda"),
      wcag: ["1.1.1"],
      start: offerChange ? phrase.start : undefined,
      replacement: offerChange
        ? { spans: [{ start: phrase.start, end: phrase.end }], original: phrase.written, suggestion: phrase.plain, label: "Use ordinary letters for", editable: true }
        : undefined,
    })
  }

  for (const word of findMixedScriptWords(text, data.lookalikes, urlSpans).slice(0, THRESHOLDS.maxPerRule)) {
    add("lookalike-text", "check", area, {
      title: `Letters from different alphabets in one word${where}`,
      quote: word.written,
      details: [
        ...(word.plain ? [`With the Latin letters Unicode lists as their look-alikes: ${word.plain}`] : []),
        ...listChars(word.chars),
      ],
      why: `This word mixes letters from different alphabets. W3C's technique F71 gives exactly this as its example of a failure of WCAG 1.1.1: the word "cook" spelled with Greek and Cyrillic letters that look like Latin ones, which it says will not be processed meaningfully. Unicode publishes a table of characters that can be confused with one another, and the plain reading above comes from it.`,
      whatToDo: "If it is meant to be an ordinary word, type it again with your usual keyboard. If the mix is deliberate, as in a formula or a foreign name, leave it.",
      sources: src("f71", "uts39", "ucd"),
      wcag: ["1.1.1"],
      start: offerChange ? word.start : undefined,
      replacement:
        offerChange && word.plain
          ? { spans: [{ start: word.start, end: word.end }], original: word.written, suggestion: word.plain, label: "Use Latin letters for", editable: true }
          : undefined,
    })
  }

  const turned = findTurnedText(text, data.lookalikes, urlSpans)
  if (turned.length > 0) {
    const chars = turned.flatMap((word) => word.chars).filter((char, index, all) => all.findIndex((other) => other.char === char.char) === index)
    add("lookalike-text", "check", area, {
      title: `Is this upside-down text${where}?`,
      quote: shorten(text.slice(turned[0].start, turned[turned.length - 1].end), 120),
      details: [`${plural(chars.length, "different turned letter", "different turned letters")}, from ${blocksOf(chars, data)}.`, ...listChars(chars)],
      why: `The Unicode Character Database calls these "turned" letters, for example ${chars[0].name}. They are separate characters, not ordinary letters turned over. ${WHY.lookalikes}`,
      whatToDo: "If it is upside-down text, write it the right way up in ordinary letters. If it is phonetic writing, leave it.",
      sources: src("f71", "ucd", "s508"),
      wcag: ["1.1.1"],
      start: offerChange ? turned[0].start : undefined,
    })
  }

  for (const word of findMarkedWords(text, data.lookalikes).slice(0, THRESHOLDS.maxPerRule)) {
    const line = word.shape === "line"
    add("stacked-marks", "check", area, {
      title: line ? `Strikethrough or underline made of combining marks${where}` : `Letters with accent marks stacked on them${where}`,
      quote: word.written,
      details: [
        `Without those marks: ${word.plain}`,
        `${plural(word.totalMarks, "combining mark", "combining marks")}, up to ${fmt(word.mostMarks)} on one letter, from ${blocksOf(word.marks, data)}.`,
        ...word.marks.slice(0, 4).map((mark) => `${mark.codePoint} ${mark.name}`),
        ...(word.marks.length > 4 ? [`and ${plural(word.marks.length - 4, "more mark", "more marks")}.`] : []),
      ],
      why: `${
        line
          ? "Each letter here is followed by the same combining mark, which draws a line through, under or over it. The line is not formatting. It is one more character after every letter: the Unicode Standard describes combining marks as characters intended to combine with the character before them."
          : `These are combining marks: the Unicode Standard describes them as characters intended to combine with the character before them, as an accent does. Here up to ${fmt(word.mostMarks)} sit on a single letter.`
      } ${WHY.specialCharacters}`,
      whatToDo: line
        ? `If the line is there for effect, write the words plainly: "${word.plain}". If you are showing a correction, say it in words.`
        : `If the marks are decoration, write the word plainly: "${word.plain}". If they are real accents in your language, leave them.`,
      sources: src("unicodeLatin", "ucd", "s508"),
      start: offerChange ? word.start : undefined,
      replacement: offerChange
        ? { spans: [{ start: word.start, end: word.end }], original: word.written, suggestion: word.plain, label: "Remove the marks from", editable: true }
        : undefined,
    })
  }
}

export function analysePost(input: PostInput, data: AnalysisData): PostReport {
  const text = normalisePost(input.text)
  const description = normalisePost(input.description).trim()
  const tokens = tokenise(text, data.emojiNames)
  const lines = linesOf(tokens)
  const findings: Finding[] = []
  const notes: string[] = []
  const counters = new Map<RuleId, number>()

  const add: AddFinding = (rule, level, area, fields) => {
    const count = (counters.get(rule) ?? 0) + 1
    counters.set(rule, count)
    // A post that repeats one problem dozens of times gets the first few, not a wall of them.
    if (count > THRESHOLDS.maxPerRule * 2) return
    findings.push({
      id: `${rule}-${count}`,
      rule,
      level,
      area,
      title: fields.title,
      quote: fields.quote ?? "",
      details: fields.details ?? [],
      why: fields.why,
      whatToDo: fields.whatToDo,
      sources: fields.sources,
      wcag: fields.wcag ?? [],
      start: fields.start,
      replacement: fields.replacement,
    })
  }

  /* ───────────────────────────────────────────────────────────────────── hashtags */

  // "#FF0000", "#0a0a0a" and "#B12" are colour codes and reference numbers, not tags to judge:
  // three, four, six or eight hexadecimal digits with at least one numeral.
  const isCode = (tag: string) => /^#(?=[0-9a-f]*\d)(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(tag)
  const hashtagTokens = tokens.filter((token) => token.kind === "hashtag" && !isCode(token.text))
  const hashtags = [...new Set(hashtagTokens.map((token) => token.text))]
  const hashtagChecks = new Map<string, HashtagCheck>()

  for (const tag of hashtags.slice(0, THRESHOLDS.maxHashtagsJudged)) {
    const check = checkHashtag(tag, data.words)
    hashtagChecks.set(tag, check)
    if (check.verdict === "fine") continue
    const spans = hashtagTokens.filter((token) => token.text === tag).map((token) => ({ start: token.start, end: token.end }))
    const start = spans[0]?.start
    if (check.verdict === "several-words" && check.suggestion) {
      add("hashtag-case", "fix", "post", {
        title: "Hashtag with several words in one case",
        quote: tag,
        details: [`The words we found: ${check.words.join(", ")}.`],
        why: WHY.multiwordHashtag,
        whatToDo: `Write it as ${check.suggestion}. Tick the box to use that in the cleaned copy, and correct the capitals first if the words are split in the wrong place.`,
        sources: src("s508", "ausm", "gcs"),
        start,
        replacement: { spans, original: tag, suggestion: check.suggestion, label: "Capitalise each word of", editable: true },
      })
    } else if (check.verdict === "probably-several-words" && check.suggestion) {
      add("hashtag-case", "check", "post", {
        title: "This hashtag looks like several words",
        quote: tag,
        details: [`The words we found: ${check.words.join(", ")}. The tag is short, so it could also be one word or a name.`],
        why: WHY.multiwordHashtag,
        whatToDo: `If it is several words, write it as ${check.suggestion}. If it is one word or a name, leave it as it is.`,
        sources: src("s508", "ausm", "gcs"),
        start,
        replacement: { spans, original: tag, suggestion: check.suggestion, label: "Capitalise each word of", editable: true },
      })
    } else {
      // No spelling is proposed, so there is nothing to tick: the writer knows the words, we do not.
      add("hashtag-case", "check", "post", {
        title: "Is this hashtag several words?",
        quote: tag,
        details: ["It is written in one case, and our English word list cannot tell whether it is one word or several."],
        why: WHY.multiwordHashtag,
        whatToDo: "If it is several words, capitalise the first letter of each. If it is one word, a name or not English, leave it as it is.",
        sources: src("s508", "ausm", "gcs"),
        start,
      })
    }
  }
  if (hashtags.length > THRESHOLDS.maxHashtagsJudged) {
    notes.push(`This post has ${fmt(hashtags.length)} different hashtags. The first ${THRESHOLDS.maxHashtagsJudged} were checked word by word.`)
  }

  if (hashtagTokens.length > THRESHOLDS.maxHashtags) {
    add("hashtag-count", "check", "post", {
      title: `${fmt(hashtagTokens.length)} hashtags in one post`,
      quote: shorten(hashtagTokens.map((token) => token.text).join(" "), 300),
      why: `${AUSM_START} says you need no more than 2 hashtags, because too many make content difficult to read and less accessible. ${GCS_START} lists a limit of 1 to 2 a post as an optional practice.`,
      whatToDo: "Keep the one or two that matter most to this post.",
      sources: src("ausm", "gcs"),
      start: hashtagTokens[0].start,
    })
  }

  // A hashtag is "at the end" when only hashtags, mentions, web addresses, emoji and punctuation follow it.
  const lastWordEnd = tokens.reduce((end, token) => (hasWord(token) ? token.end : end), -1)
  const earlyHashtags = hashtagTokens.filter((token) => token.start < lastWordEnd)
  if (earlyHashtags.length > 0) {
    add("hashtag-placement", "check", "post", {
      title: earlyHashtags.length === 1 ? "Hashtag before the end of the post" : "Hashtags before the end of the post",
      quote: shorten([...new Set(earlyHashtags.map((token) => token.text))].join(" "), 300),
      why: `${GCS_START} lists putting hashtags at the end of posts as an optional practice. The other guidance this tool uses does not say where hashtags should go.`,
      whatToDo: "If you follow that practice, move them after the last sentence. Where a hashtag stands in for part of a sentence, write those words out as well.",
      sources: src("gcs"),
      start: earlyHashtags[0].start,
    })
  }

  /* ──────────────────────────────────────────────────────────────────────── emoji */

  const emojiOccurrences = collectEmoji(lines, data)
  const emojiUses = new Map<string, EmojiUse>()
  for (const occurrence of emojiOccurrences) {
    const known = emojiUses.get(occurrence.key)
    if (known) known.count += 1
    else emojiUses.set(occurrence.key, { emoji: occurrence.token.text, name: occurrence.name, fromCldr: occurrence.fromCldr, count: 1 })
  }
  const nameList = (items: EmojiOccurrence[]) => items.map((item) => `${item.token.text} ${item.name}`)

  emojiRunAndCount(text, emojiOccurrences, "post", add)

  // The first emoji of each row decides where the row sits: start of a line, middle, or end.
  const leaders = emojiOccurrences.filter((item) => item.runIndex === 0)
  const hasWords = tokens.some(hasWord)
  // Lines that open with an emoji and go on with words. Two or more are treated as a list. Where
  // some of them sit together (neighbouring lines, or the same emoji), only those are the list.
  const lineOpeners = leaders.filter((item) => !item.wordBefore && item.wordAfter)
  const grouped = lineOpeners.filter((item) =>
    lineOpeners.some((other) => other !== item && (Math.abs(other.token.line - item.token.line) === 1 || other.key === item.key)),
  )
  const bulletLeaders = grouped.length >= 2 ? grouped : lineOpeners.length >= 2 ? lineOpeners : []
  const handled = new Set<EmojiOccurrence>()
  const lineFrom = (start: number) => {
    const end = text.indexOf("\n", start)
    return shorten(text.slice(start, end === -1 ? text.length : end), 60)
  }

  if (bulletLeaders.length >= 2) {
    for (const item of bulletLeaders) handled.add(item)
    add("emoji-bullets", "check", "post", {
      title: `${fmt(bulletLeaders.length)} lines start with an emoji`,
      quote: bulletLeaders.slice(0, 8).map((item) => lineFrom(item.token.start)).join("\n"),
      details: nameList(bulletLeaders.slice(0, 8)),
      why: `${GCS_START} lists not using emojis instead of bullet points as an optional practice. ${S508} says screen readers will describe each emoji individually, so each of these lines is likely to begin with a description. ${WHY.emojiSpoken}`,
      whatToDo: "If the emoji are standing in for bullet points, consider starting each line with its words instead.",
      sources: src("gcs", "s508", "cldr", "nvda"),
      start: bulletLeaders[0].token.start,
    })
  }

  for (const use of emojiUses.values()) {
    if (use.count < 2) continue
    const places = emojiOccurrences.filter((item) => item.key === emojiKey(use.emoji))
    // All in one row, or all at the start of list lines: those findings already cover it.
    if (new Set(places.map((item) => item.runId)).size < 2) continue
    if (places.every((item) => handled.has(item))) continue
    add("emoji-repeat", "check", "post", {
      title: "The same emoji more than once",
      quote: use.emoji,
      details: [`${use.emoji} ${use.name}, used ${fmt(use.count)} times.`],
      why: `${GCS_START} lists not repeating emojis as an optional practice. ${S508} says screen readers will describe each emoji individually.`,
      whatToDo: "Consider using it once.",
      sources: src("gcs", "s508"),
      start: places[0].token.start,
    })
  }

  const firstContent = tokens.find((token) => token.kind !== "newline" && !(token.kind === "text" && token.text.trim() === ""))
  for (const item of leaders) {
    if (handled.has(item)) continue
    const startsPost = firstContent === item.token && hasWords
    if (startsPost || (!item.wordBefore && item.wordAfter)) {
      handled.add(item)
      add("emoji-start", "check", "post", {
        title: startsPost ? "The post starts with an emoji" : "A line starts with an emoji",
        quote: contextOf(text, item.token.start, item.token.end),
        details: [`${item.token.text} ${item.name}`],
        why: `${S508} says it is best to place emojis at natural stopping points in the text, such as at the end of a paragraph or before a link that concludes a post. It does not mention the start of a post or a line. Treating an opening emoji as the opposite of that advice is our reading, which is why this is only a question.`,
        whatToDo: "Consider starting with words and moving the emoji to the end of the sentence or paragraph.",
        sources: src("s508", "cldr"),
        start: item.token.start,
      })
    }
  }

  const midText = leaders.filter((item) => !handled.has(item) && item.wordBefore && item.wordAfter)
  if (midText.length > 0) {
    const listed = midText.slice(0, THRESHOLDS.maxPerRule)
    add("emoji-mid-text", "check", "post", {
      title: midText.length === 1 ? "Emoji in the middle of the text" : `${fmt(midText.length)} emoji in the middle of the text`,
      quote: contextOf(text, midText[0].token.start, midText[0].token.end),
      details: [
        ...listed.map((item) => `${item.token.text} ${item.name}, in: ${contextOf(text, item.token.start, item.token.end, 20)}`),
        ...(midText.length > listed.length ? [`and ${plural(midText.length - listed.length, "more place", "more places")}.`] : []),
      ],
      why: `${GCS_START} lists two optional practices that apply here: do not use an emoji to replace a word, and avoid emojis in the middle of your content. ${S508} says emojis placed in between sentences can be disorienting and distracting, and that it is best to place them at natural stopping points such as the end of a paragraph. ${AUSM_START} says to make sure the message can be understood if the emoji is removed.`,
      whatToDo: "Read each sentence without the emoji. If a word is missing, write the word. Then consider moving the emoji to the end of the sentence or paragraph.",
      sources: src("gcs", "s508", "ausm", "cldr"),
      start: midText[0].token.start,
    })
  }

  /* ─────────────────────────────────────── text with tokens blanked out, for line rules */

  // Same length as the post, with web addresses, hashtags, mentions and emoji replaced by spaces,
  // so offsets still line up and those tokens are never mistaken for decoration or capitals.
  let masked = ""
  for (const token of tokens) masked += token.kind === "text" || token.kind === "newline" ? token.text : " ".repeat(token.text.length)

  /* ──────────────────────────────────────────────────────────────────── emoticons */

  const emoticonSpans: { start: number; end: number }[] = []
  const emoticonWhy = `W3C's WCAG technique H86 says emoticons, because they are made from many text characters, can be confusing for screen reader users, and that when possible it is better to use a word like "smile" or a suitable emoji. WCAG's definition of non-text content includes emoticons. ${AUSM_START} says to use emojis, not emoticons.`
  for (const match of masked.matchAll(EMOTICON_RE)) {
    const body = match[2]
    const start = (match.index ?? 0) + match[1].length
    emoticonSpans.push({ start, end: start + body.length })
    if (emoticonSpans.length > THRESHOLDS.maxPerRule) continue
    const ambiguous = AMBIGUOUS_EMOTICONS.has(body)
    add("emoticon", ambiguous ? "check" : "fix", "post", {
      title: ambiguous ? "Is this an emoticon?" : "Emoticon made of punctuation",
      quote: body,
      details: [`In context: ${contextOf(text, start, start + body.length, 24)}`],
      why: emoticonWhy,
      whatToDo: ambiguous ? "If it is an emoticon, replace it with a word or with one emoji. If it is part of the text, leave it." : "Replace it with a word or with one emoji.",
      sources: src("h86", "wcag22", "ausm"),
      wcag: ["1.1.1"],
      start,
    })
  }
  for (const match of masked.matchAll(KAOMOJI_RE)) {
    const body = match[2]
    const inside = body.slice(1, -1)
    // Needs something that is not a letter of any script: a symbol, a mark or joining punctuation.
    if (!/[^\x00-\x7F]/.test(inside) || !/[\p{S}\p{M}\p{Pc}]/u.test(inside)) continue
    const start = (match.index ?? 0) + match[1].length
    if (emoticonSpans.some((span) => start < span.end && start + body.length > span.start)) continue
    emoticonSpans.push({ start, end: start + body.length })
    add("emoticon", "check", "post", {
      title: "Is this a face made of characters?",
      quote: body,
      details: [`In context: ${contextOf(text, start, start + body.length, 24)}`],
      why: emoticonWhy,
      whatToDo: "If it is a face or a gesture, replace it with a word or with one emoji. If it is part of the text, leave it.",
      sources: src("h86", "wcag22", "ausm"),
      wcag: ["1.1.1"],
      start,
    })
  }
  for (const span of emoticonSpans) masked = masked.slice(0, span.start) + " ".repeat(span.end - span.start) + masked.slice(span.end)

  /* ─────────────────────────────── look-alike letters, mixed alphabets, combining marks */

  const urlTokens = tokens.filter((token) => token.kind === "url")
  lookalikeChecks(text, urlTokens, "post", data, add)

  /* ─────────────────────────────────────── capital letters, and letters spaced out */

  const isLookalike = (char: string) => {
    const named = lookUp(char, data.lookalikes)
    return Boolean(named && named.kind !== "homoglyph" && named.kind !== "combining" && named.kind !== "turned")
  }

  interface Word {
    text: string
    start: number
    end: number
    /** Single letters with a space between each, joined: "S A L E". */
    spaced: boolean
    /** What stands between this word and the one before it. */
    gap: string
  }
  const words: Word[] = []
  {
    let previousEnd = 0
    let pending: Word | null = null
    const push = (word: Word) => {
      words.push(word)
      previousEnd = word.end
    }
    for (const match of masked.matchAll(/[\p{L}\p{M}'’]+/gu)) {
      const start = match.index ?? 0
      const end = start + match[0].length
      const single = Array.from(match[0]).length === 1 && /\p{L}/u.test(match[0]) && !isLookalike(match[0])
      // A single letter one space after another single letter continues a spaced-out word.
      if (single && pending && masked.slice(pending.end, start) === " ") {
        pending.text += match[0]
        pending.end = end
        previousEnd = end
        continue
      }
      if (pending) {
        push(pending)
        pending = null
      }
      const word: Word = { text: match[0], start, end, spaced: false, gap: masked.slice(previousEnd, start) }
      if (single) {
        pending = { ...word, spaced: true }
        continue
      }
      push(word)
    }
    if (pending) push(pending)
  }

  for (const word of words) {
    const letters = Array.from(word.text).length
    if (!word.spaced || letters < THRESHOLDS.spacedLetters) continue
    add("spaced-letters", "check", "post", {
      title: "Letters with spaces between them",
      quote: text.slice(word.start, word.end),
      details: [`Without the spaces: ${word.text}`],
      why: "W3C lists using white space to space out the letters of a word as a failure of WCAG 1.3.2 (technique F32): the word may no longer be recognised as a single word, and its example says screen readers may read each letter individually. F32 adds that spacing out an initialism is not a failure.",
      whatToDo: `If this spells a word, write it without the spaces: "${word.text}". If it is a list of letters or an initialism, leave it.`,
      sources: src("f32"),
      wcag: ["1.3.2"],
      start: word.start,
    })
  }

  {
    // A run of shouted words. Abbreviations and Roman numerals neither count nor end a run. A
    // word with a lower-case letter, a comma, semicolon or slash, or a blank line ends it.
    let run: { start: number; end: number; shouted: number; spaced: boolean } | null = null
    const close = () => {
      if (run && run.shouted >= THRESHOLDS.capsRunCheck) {
        add("all-caps", "check", "post", {
          title: `${fmt(run.shouted)} words in a row in capital letters`,
          quote: shorten(text.slice(run.start, run.end), 200),
          details: run.spaced ? ["Some of these words also have a space between every letter, which is raised separately."] : [],
          why: `W3C's draft Accessibility Requirements for People with Low Vision says text in all capital letters is more difficult to read for most people, with and without disabilities. ${GCS_START} and the GOV.UK style guide both say not to use block capitals for large amounts of text. Neither gives a number: ${THRESHOLDS.capsRunCheck} words in a row is where this tool starts asking.`,
          whatToDo: "Unless these are abbreviations, write them in sentence case and keep capitals for names.",
          sources: src("lowVision", "gcs", "govukStyle"),
          start: run.start,
        })
      }
      run = null
    }
    for (const word of words) {
      if (/[,;/]/.test(word.gap) || /\n[ \t]*\n/.test(word.gap)) close()
      if (Array.from(word.text).some(isLookalike)) continue
      const upper = (word.text.match(/\p{Lu}/gu) ?? []).length
      const lower = (word.text.match(/\p{Ll}/gu) ?? []).length
      // Not a capitalised word at all: lower case, or a script without case.
      if (lower > 0 || upper === 0) {
        close()
        continue
      }
      // "A" and "I" are capitals in any sentence: they neither start nor end a run.
      if (upper === 1) {
        if (run) run.end = word.end
        continue
      }
      const bare = word.text.replace(/['’]s?$/i, "").replace(/['’]/g, "")
      const size = Array.from(bare).length
      // English: a dictionary word, or a longer word that is not a Roman numeral, is shouting. A
      // short non-word is an abbreviation. Other languages have no word list here, so their
      // words count from three letters.
      const shouted = /^[A-Za-z]+$/.test(bare)
        ? isEverydayWord(bare.toLowerCase(), data.words) || (size >= 5 && !ROMAN_NUMERAL.test(bare))
        : size >= 3 || (word.spaced && size >= 2)
      if (!run) {
        if (!shouted) continue
        run = { start: word.start, end: word.end, shouted: 1, spaced: word.spaced }
      } else {
        run.end = word.end
        if (shouted) run.shouted += 1
        if (word.spaced) run.spaced = true
      }
    }
    close()
  }

  /* ─────────────────────────────────────── pictures and dividers made of characters */

  const SYMBOL = /[\p{S}\p{P}]/u
  /** Box drawing, block elements and braille patterns: characters made for drawing. */
  const DRAWING = /[\u2500-\u259F\u2800-\u28FF]/u
  const CODE_PUNCTUATION = new Set(Array.from("[]{}();,<>=/"))
  const maskedLines = masked.split("\n")
  const lineStarts: number[] = []
  let runningOffset = 0
  for (const lineText of maskedLines) {
    lineStarts.push(runningOffset)
    runningOffset += lineText.length + 1
  }
  const analyseLine = (lineText: string) => {
    const chars = Array.from(lineText).filter((char) => !/\s/.test(char))
    const symbols = chars.filter((char) => SYMBOL.test(char))
    const drawing = chars.filter((char) => DRAWING.test(char)).length
    // A line of nothing but full stops, exclamation marks or question marks is emphasis.
    const emphasis = symbols.length > 0 && symbols.every((char) => ".!?…".includes(char))
    // Closing brackets and semicolons on their own are the tail of a piece of code.
    const code = symbols.length > 0 && symbols.every((char) => CODE_PUNCTUATION.has(char)) && symbols.some((char) => "[]{}()".includes(char))
    const symbolLine = chars.length >= 2 && !emphasis && !code && (drawing >= 2 || symbols.length / chars.length >= 0.7)
    // A divider: nothing but one symbol, or two taking turns, enough of them to be a row. Morse
    // code and the like use two symbols without a pattern, so they are not dividers.
    const periodic = [1, 2].some((period) => symbols.every((char, position) => char === symbols[position % period]))
    const divider = symbolLine && symbols.length === chars.length && periodic && symbols.length >= THRESHOLDS.separatorRun
    return { symbolLine, divider, symbols: symbols.length, kinds: new Set(symbols), drawing }
  }
  const lineFacts = maskedLines.map(analyseLine)

  const artLineUsed = new Set<number>()
  for (let index = 0; index < maskedLines.length; index += 1) {
    if (!lineFacts[index].symbolLine) continue
    let last = index
    while (last + 1 < maskedLines.length && lineFacts[last + 1].symbolLine) last += 1
    const block = lineFacts.slice(index, last + 1)
    const start = lineStarts[index]
    const end = lineStarts[last] + maskedLines[last].length
    const nonDividers = block.filter((line) => !line.divider)
    const symbols = block.reduce((sum, line) => sum + line.symbols, 0)
    const kinds = new Set(block.flatMap((line) => [...line.kinds])).size
    const drawing = block.reduce((sum, line) => sum + line.drawing, 0)

    if (nonDividers.length === 0) {
      // Rows of one or two repeated symbols, however many: dividers, never a picture.
      for (let line = index; line <= last; line += 1) {
        artLineUsed.add(line)
        add("separator", "check", "post", {
          title: "A line of repeated symbols",
          quote: shorten(text.slice(lineStarts[line], lineStarts[line] + maskedLines[line].length), 120),
          why: WHY.divider,
          whatToDo: "If it is only a divider, consider a blank line instead.",
          sources: src("nvda", "wcag22"),
          start: lineStarts[line],
        })
      }
    } else if ((block.length >= 2 && symbols >= 5 && kinds >= 3) || drawing >= 8) {
      for (let line = index; line <= last; line += 1) artLineUsed.add(line)
      // Braille patterns may be real braille, and drawing characters may be a table: a question.
      const sure = block.length >= THRESHOLDS.artFixLines && symbols >= THRESHOLDS.artFixSymbols && kinds >= 3 && drawing === 0
      add("ascii-art", sure ? "fix" : "check", "post", {
        title: sure ? "Picture or pattern drawn with characters" : "Is this a picture drawn with characters?",
        // Line breaks are kept: the layout is the point.
        quote: text.slice(start, Math.min(end, start + 400)).replace(/^\n+|\s+$/g, ""),
        details: [`${plural(block.length, "line", "lines")} made mostly of symbols.`],
        why: WHY.asciiArt,
        whatToDo: sure
          ? "Say what it shows in words, or post it as an image with a description."
          : "If it is a picture, a frame or a diagram, say what it shows in words, or post it as an image with a description. If it is code, a formula or real braille, leave it.",
        sources: src("wcag22", "f72", "h86"),
        wcag: ["1.1.1"],
        start,
      })
    }
    index = last
  }

  // Not letters, digits, combining marks or invisible characters, and not sentence punctuation.
  const INLINE_RUN = new RegExp(String.raw`([^\p{L}\p{N}\p{M}\p{C}\s.!?])(?:[ \t]?\1){${THRESHOLDS.separatorRun - 1},}`, "gu")
  maskedLines.forEach((lineText, index) => {
    if (artLineUsed.has(index)) return
    for (const match of lineText.matchAll(INLINE_RUN)) {
      const start = lineStarts[index] + (match.index ?? 0)
      add("separator", "check", "post", {
        title: "A row of repeated symbols",
        quote: text.slice(start, start + match[0].length),
        details: [`In context: ${contextOf(text, start, start + match[0].length, 24)}`],
        why: WHY.divider,
        whatToDo: "If it is decoration, consider taking it out or using a word instead. If it means something, such as a rating or a blank to fill in, say so in words as well.",
        sources: src("nvda", "wcag22"),
        start,
      })
    }
  })

  /* ─────────────────────────────────────────────────────────────── web addresses */

  const shortenerHosts = new Set(SHORTENER_HOSTS)
  for (const token of urlTokens.slice(0, THRESHOLDS.maxPerRule)) {
    const host = token.text.replace(/^https?:\/\//i, "").split(/[/?#]/)[0].toLowerCase().replace(/^www\./, "")
    if (shortenerHosts.has(host)) {
      add("url-shortener", "check", "post", {
        title: "A shortened link hides where it goes",
        quote: token.text,
        why: `In its guidance on hyperlinks, under "should do", ${GCS} says: "Do not use shortened URLs with tinyurl, t.co or similar", because these hide the destination, may confuse users with screen readers, and can break over time.`,
        whatToDo: "Consider using the real address, and say in the post where the link goes.",
        sources: src("gcs"),
        start: token.start,
      })
    } else if (countCharacters(token.text) > THRESHOLDS.longUrlCharacters) {
      add("long-url", "check", "post", {
        title: `Long web address (${fmt(countCharacters(token.text))} characters)`,
        quote: token.text,
        why: `In its guidance on hyperlinks, under "should do", ${GCS} says: "Do not use full website addresses", and "You can use a GOV.UK URL with a short descriptor after the forward slash". That guidance is about hyperlinks in general, and it gives no length. Applying it to an address pasted into a post, and the cut-off of ${THRESHOLDS.longUrlCharacters} characters, are this tool's own.`,
        whatToDo: "If the site has a shorter address of its own for the page, consider using it, and say in the post where the link goes.",
        sources: src("gcs"),
        start: token.start,
      })
    }
  }
  if (input.contains.link && urlTokens.length === 0) {
    notes.push("You ticked that the post has a link, but there is no web address in the text. A link added as a card or button by the platform is outside what this tool can check.")
  }

  /* ──────────────────────────────────────────────────── image and its description */

  const hasPicture = input.contains.image || input.contains.gif
  if (hasPicture && !description) {
    const what = input.contains.image && input.contains.gif ? "an image and a GIF" : input.contains.gif ? "a GIF" : "an image"
    add("image-no-description", "fix", "media", {
      title: `The post has ${what}, but there is no description`,
      why: `WCAG 1.1.1 requires a text alternative for non-text content such as an image. ${S508} says alt text is designed to make visual content accessible to people who are using screen readers, and ${GCS} says all informative images on social media must include alt text.`,
      whatToDo: "Write a description of what it shows and add it in the platform's alt text or description field when you post. Paste it into the description box here to check it.",
      sources: src("wcag22", "s508", "gcs"),
      wcag: ["1.1.1"],
    })
  }

  if (description) {
    // The site's alt text rules (lib/alt-text-audit/rules.ts), run on the pasted description as the
    // alt of a stand-alone image. Only the rules that judge the text itself apply to a post.
    const image: CollectedImage = {
      id: 1, kind: "img", tag: "img", alt: description, ariaLabel: null, labelledbyText: null, title: null, role: null,
      ariaHidden: false, svgTitle: null, src: null, fileName: null, inPicture: false, naturalWidth: 0, naturalHeight: 0,
      width: 0, height: 0, x: 0, y: 0, loaded: true, control: null, caption: null, nearbyText: null, heading: null,
      selector: "", describedBy: null,
    }
    const altRules = new Set(checkImage(image).findings.map((finding) => finding.rule))
    const quote = shorten(description, 200)
    const descriptionTokens = tokenise(description, data.emojiNames)
    const descriptionUrls = descriptionTokens.filter((token) => token.kind === "url")

    // What the site's rules do not cover and a pasted description often is: only a web address, a
    // "not applicable" stand-in, or a design tool's default name.
    const onlyAddress = descriptionUrls.length === 1 && description === descriptionUrls[0].text
    const standIn = /^(?:n\s*\/?\s*a|none|no (?:alt|description|caption)|tbc|tba|tbd|todo|\?+|x+|-+|\.+)$/i.test(description)
    const defaultName = /^untitled(?: (?:design|document|image|presentation|project|post|artwork))?(?:[ -]*\(?\d+\)?)?$/i.test(description)

    // "Team photo", "Company logo": the site's rules call a label for the slot a placeholder. In a
    // post that is a weak description, not a missing one, so it is a question.
    const labelOnly =
      altRules.has("placeholder") &&
      !onlyAddress &&
      !standIn &&
      !defaultName &&
      /^(?:\p{L}+\s+){1,2}\p{L}+$/u.test(normalizeText(description)) &&
      !/\balt\b|^lorem ipsum$|^object object$|^image description$/.test(normalizeText(description))

    if (labelOnly) {
      add("description-not-a-description", "check", "description", {
        title: "The description is a label for the image",
        quote,
        why: `W3C's technique F30 describes the test: if the text cannot be used in place of the image without losing information, it is not an alternative. A label such as "team photo" says what kind of image it is, not what it shows.`,
        whatToDo: "Say who or what is in the picture and what is happening. If the label really is all a reader needs, leave it.",
        sources: src("f30", "wcag22"),
        wcag: ["1.1.1"],
      })
    } else if (onlyAddress || standIn || defaultName || altRules.has("file-name") || altRules.has("placeholder")) {
      const title = onlyAddress
        ? "The description is a web address"
        : altRules.has("file-name") || defaultName
          ? "The description looks like a file name"
          : "The description is a placeholder"
      add("description-not-a-description", "fix", "description", {
        title,
        quote,
        why: `W3C lists text that cannot stand in for the image without losing information, such as file names and placeholder words like "image" or "picture", as a failure of WCAG 1.1.1 (technique F30).`,
        whatToDo: "Describe what the image shows and why it is in the post.",
        sources: src("f30", "wcag22"),
        wcag: ["1.1.1"],
      })
    }
    if (altRules.has("redundant-phrase")) {
      add("description-redundant-phrase", "check", "description", {
        title: 'The description starts with "image of" or similar',
        quote: shorten(description, 60),
        why: `W3C's images tutorial says there is usually no need for words like "image" or "picture" in alt text, because screen readers announce the presence of an image. ${GCS_START} and X's Help Center give the same advice.`,
        whatToDo: "Consider starting with what it shows. Keep the word when the kind of image matters, such as a painting or a screenshot.",
        sources: src("waiImageTips", "gcs", "xWrite"),
      })
    }
    if (text.trim() && repeats(description, text)) {
      add("description-repeats-post", "check", "description", {
        title: "The description repeats the post",
        quote,
        why: `${S508} says alt text should not repeat information provided in the text of the post. X's Help Center says the same.`,
        whatToDo: "Use the description for what the post does not say: what the image shows.",
        sources: src("s508", "xWrite"),
      })
    }
    const upper = (description.match(/\p{Lu}/gu) ?? []).length
    const lower = (description.match(/\p{Ll}/gu) ?? []).length
    if (upper + lower >= 20 && upper / (upper + lower) >= THRESHOLDS.descriptionCapsShare) {
      add("description-all-caps", "check", "description", {
        title: "The description is in capital letters",
        quote,
        why: `X's Help Center says to write image descriptions in sentence case instead of all lowercase or all capitals, unless it is an acronym or abbreviation. Asking when ${Math.round(THRESHOLDS.descriptionCapsShare * 100)}% of the letters are capitals is this tool's own cut-off.`,
        whatToDo: "Write it in sentence case.",
        sources: src("xWrite"),
      })
    }
    const extras = descriptionTokens.filter((token) => token.kind === "hashtag" || token.kind === "url")
    if (extras.length > 0 && !onlyAddress) {
      add("description-keywords", "check", "description", {
        title: "Hashtag or web address in the description",
        quote: extras.map((token) => token.text).join(" "),
        why: `${GCS_START} says the alt text space is not a place for key words, messages, jokes or hidden information. X's Help Center says a link to a source belongs in the post, not in the image description.`,
        whatToDo: "Move hashtags and links into the post and keep the description for what the image shows. If the hashtag or address is written in the image itself, leave it.",
        sources: src("gcs", "xWrite"),
      })
    }
    const length = countCharacters(description)
    const over = PLATFORM_DESCRIPTION_LIMITS.filter((limit) => length > limit.characters)
    if (over.length > 0) {
      add("description-too-long", "check", "description", {
        title: `The description is over the limit stated for ${over.map((limit) => (limit.scope ? `a ${limit.platform} API field` : limit.platform)).join(" and ")}`,
        quote: `${fmt(length)} characters`,
        details: over.map((limit) => `${limit.platform}${limit.scope ? ` (${limit.scope})` : ""}: ${fmt(limit.characters)} characters.`),
        why: "These are limits the platforms state in their own help or developer pages. Platforms whose pages give no number are not checked. This tool counts Unicode code points, so an emoji built from several joined characters counts as several, and a platform may count differently.",
        whatToDo: "If you post there, shorten the description for that platform, or move some of the detail into the post text.",
        sources: [...new Set(over.map((limit) => limit.source))],
      })
    }

    // The checks on the characters themselves apply to a description as they do to a post.
    emojiRunAndCount(description, collectEmoji(linesOf(descriptionTokens), data), "description", add)
    lookalikeChecks(description, descriptionUrls, "description", data, add)
  }

  if (input.contains.image) {
    add("image-text", "check", "media", {
      title: "If the image has words in it, are they in the description or the post?",
      why: `This tool cannot see your image. ${GCS_START} says that if there is text in the image, the description should write it all out, and X's Help Center says to include it in the description. ${AUSM_START} says to include any text in the image in the text of the post itself. WCAG 1.4.5 asks for text, not images of text, to be used to convey information where the technology can achieve the presentation.`,
      whatToDo: "Write out the words in the image in the description, or put the same information in the post text.",
      sources: src("gcs", "xWrite", "ausm", "wcag22"),
      wcag: ["1.4.5", "1.1.1"],
    })
  }

  /* ─────────────────────────────────────────────────────────────── video and GIF */

  if (input.contains.video) {
    add("video-captions", "check", "media", {
      title: "Does the video have captions?",
      why: `WCAG 1.2.2 requires captions for all prerecorded audio content in synchronized media, which means a video with sound. ${S508} says to ensure a video has either closed or open captions when you upload it. ${GCS_START} says social content must be captioned where possible, and that captions the viewer can turn on and off are preferred.`,
      whatToDo: "Add captions when you upload the video: a caption file where the platform takes one, or captions built into the picture.",
      sources: src("wcag22", "s508", "gcs"),
      wcag: ["1.2.2"],
    })
    add("video-audio-description", "check", "media", {
      title: "Is what the video shows also said or described?",
      why: `WCAG 1.2.3 asks for an alternative for time-based media or audio description of prerecorded video, and 1.2.5 asks for audio description. ${S508} says audio description should be provided for visual elements that are not already described by the narration or soundtrack. ${GCS_START} also says to include a summary of your video in the body text of the post.`,
      whatToDo: "If something important is only shown, say it in the narration, link to an audio described version, or summarise the video in the post.",
      sources: src("wcag22", "s508", "gcs"),
      wcag: ["1.2.3", "1.2.5"],
    })
    add("video-flashing", "check", "media", {
      title: "Does anything in the video flash?",
      why: `WCAG 2.3.1 says content must not flash more than three times in any one second period, unless the flash is below the general flash and red flash thresholds. ${GCS_START} says to avoid flashing lights in videos.`,
      whatToDo: "Look for strobe effects, rapid cuts and flashing graphics, and take them out.",
      sources: src("wcag22", "gcs"),
      wcag: ["2.3.1"],
    })
  }

  if (input.contains.gif) {
    add("gif-motion", "check", "media", {
      title: "A GIF moves, and viewers may have no way to stop it",
      why: `${S508} does not recommend using GIFs in social media: it says they are usually continuously looping animations with no user controls to pause, stop or hide them, and may include harmful flashing or blinking. WCAG 2.2.2 says that moving content which starts automatically, lasts more than five seconds and is presented in parallel with other content needs a way to pause, stop or hide it, unless the movement is part of an activity where it is essential.`,
      whatToDo: "Consider a still image, or a video with controls. If you keep the GIF, describe what happens in it in the description.",
      sources: src("s508", "wcag22"),
      wcag: ["2.2.2"],
    })
    add("gif-flashing", "check", "media", {
      title: "Does anything in the GIF flash?",
      why: `WCAG 2.3.1 says content must not flash more than three times in any one second period, unless the flash is below the general flash and red flash thresholds. ${S508} says GIFs may include harmful flashing or blinking.`,
      whatToDo: "If it flashes or blinks quickly, do not use it.",
      sources: src("wcag22", "s508"),
      wcag: ["2.3.1"],
    })
  }

  /* ─────────────────────────────────────────────────────────────── reading level */

  // The words only. Web addresses, mentions and emoji are left out. A hashtag inside a sentence
  // stands as one short word, and hashtags after the last sentence are not part of any sentence.
  // Every line break ends an item, so a list without full stops is not read as one long sentence.
  const prose = tokens
    .map((token) => {
      if (token.kind === "text") return token.text
      if (token.kind === "newline") return "\n\n"
      if (token.kind === "hashtag") return token.start < lastWordEnd ? "tag" : " "
      return " "
    })
    .join("")
  const readability = analyseReadability(prose)
  const wordCount = readability.counts.words
  // The formulas, the syllable count and the word lists are English. Other languages are not scored.
  const proseWords = (prose.toLowerCase().match(/[a-z]{2,}/g) ?? []).filter((word) => word !== "tag")
  const english = proseWords.filter((word) => isKnownWord(word, data.words) || isKnownWord(word.replace(/s$/, ""), data.words)).length
  const notEnglish = proseWords.length >= 20 && english / proseWords.length < THRESHOLDS.englishShare
  const scored = wordCount >= READABILITY.minWordsForScores && !notEnglish

  for (const sentence of readability.byKind.longSentence.slice(0, 3)) {
    add("long-sentence", "check", "post", {
      title: `Long sentence${sentence.detail ? ` (${sentence.detail})` : ""}`,
      quote: sentence.excerpt,
      why: `${S508} says plain language is best for social media and names short sentences as part of it. ${GCS_START} suggests an average of 15 words. Neither sets a limit: ${READABILITY.longSentenceWords} words is the cut-off this site's Readability Checker uses.`,
      whatToDo: "Consider splitting it into two sentences, with one idea in each.",
      sources: src("s508", "gcs"),
    })
  }
  if (scored && readability.aboveLowerSecondary) {
    add("reading-level", "check", "post", {
      title: `Reading level about grade ${readability.scores.averageGrade}`,
      quote: `${fmt(wordCount)} words, average grade ${readability.scores.averageGrade}, reading age ${readability.readingAge.label}`,
      why: `WCAG 3.1.5 asks for supplemental content or a simpler version when text needs reading ability more advanced than the lower secondary education level. It is a Level AAA criterion. Taking that level as about grade ${LOWER_SECONDARY_GRADE} is this site's own reading, and the grade is an estimate from word and sentence length. ${S508} says not to assume all users will understand your jargon.`,
      whatToDo: "Consider shorter sentences and everyday words, and spell out uncommon abbreviations.",
      sources: src("wcag22", "s508"),
      wcag: ["3.1.5"],
    })
  }

  /* ────────────────────────────────────────────────────────────────────── report */

  const areaOrder: Record<FindingArea, number> = { post: 0, description: 1, media: 2 }
  const levelOrder: Record<Level, number> = { fix: 0, check: 1 }
  const ordered = findings
    .map((finding, index) => ({ finding, index }))
    .sort(
      (a, b) =>
        levelOrder[a.finding.level] - levelOrder[b.finding.level] ||
        areaOrder[a.finding.area] - areaOrder[b.finding.area] ||
        (a.finding.start ?? Number.MAX_SAFE_INTEGER) - (b.finding.start ?? Number.MAX_SAFE_INTEGER) ||
        a.index - b.index,
    )
    .map((entry) => entry.finding)

  return {
    text,
    description,
    findings: ordered,
    counts: {
      fix: ordered.filter((finding) => finding.level === "fix").length,
      check: ordered.filter((finding) => finding.level === "check").length,
    },
    emoji: [...emojiUses.values()],
    hashtags,
    preview: buildPreview(text, tokens, data, hashtagChecks),
    reading: {
      words: wordCount,
      sentences: readability.counts.sentences,
      minimumWords: READABILITY.minWordsForScores,
      longSentenceWords: READABILITY.longSentenceWords,
      averageGrade: scored ? readability.scores.averageGrade : null,
      readingAge: scored ? readability.readingAge.label : null,
      aboveLowerSecondary: scored && readability.aboveLowerSecondary,
      lowerSecondaryGrade: LOWER_SECONDARY_GRADE,
      notEnglish,
    },
    notes,
  }
}

export interface Choice {
  /** The finding the change belongs to. */
  id: string
  spans: { start: number; end: number }[]
  suggestion: string
}

/**
 * The post with the chosen changes made, and which of them were made. A change is left out when
 * it would alter nothing, or when part of it overlaps a change already made, so the count shown
 * to the writer is the count of changes actually in the text.
 */
export function applyChoices(text: string, chosen: Choice[]): { text: string; applied: string[]; skipped: string[] } {
  const taken: { start: number; end: number }[] = []
  const applied: Choice[] = []
  const skipped: string[] = []
  for (const choice of chosen) {
    const changes = choice.spans.some((span) => text.slice(span.start, span.end) !== choice.suggestion)
    const clashes = choice.spans.some((span) => taken.some((other) => span.start < other.end && span.end > other.start))
    if (!changes || clashes) {
      skipped.push(choice.id)
      continue
    }
    taken.push(...choice.spans)
    applied.push(choice)
  }
  return { text: applyReplacements(text, applied), applied: applied.map((choice) => choice.id), skipped }
}

/** The post with the given replacements applied. Where two overlap, the one that starts first is kept. */
export function applyReplacements(text: string, chosen: { spans: { start: number; end: number }[]; suggestion: string }[]): string {
  const edits = chosen
    .flatMap((choice) => choice.spans.map((span) => ({ ...span, suggestion: choice.suggestion })))
    .sort((a, b) => a.start - b.start)
  let result = ""
  let cursor = 0
  for (const edit of edits) {
    if (edit.start < cursor) continue
    result += text.slice(cursor, edit.start) + edit.suggestion
    cursor = edit.end
  }
  return result + text.slice(cursor)
}
