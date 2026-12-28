import type { SourceId } from "./sources"

// Shapes shared by the Social Media Post Accessibility Checker's rules, its preview and its
// React component. Nothing here imports React or reads the DOM.

/**
 * fix: the sources say plainly not to do this, and the checker is sure it found it.
 * check: the checker cannot be sure, or the advice depends on what the writer meant. It asks.
 */
export type Level = "fix" | "check"

export type RuleId =
  | "hashtag-case"
  | "hashtag-count"
  | "hashtag-placement"
  | "emoji-run"
  | "emoji-count"
  | "emoji-repeat"
  | "emoji-bullets"
  | "emoji-mid-text"
  | "emoji-start"
  | "emoticon"
  | "lookalike-text"
  | "stacked-marks"
  | "all-caps"
  | "spaced-letters"
  | "ascii-art"
  | "separator"
  | "long-url"
  | "url-shortener"
  | "image-no-description"
  | "description-not-a-description"
  | "description-redundant-phrase"
  | "description-repeats-post"
  | "description-all-caps"
  | "description-keywords"
  | "description-too-long"
  | "image-text"
  | "video-captions"
  | "video-audio-description"
  | "video-flashing"
  | "gif-motion"
  | "gif-flashing"
  | "long-sentence"
  | "reading-level"

/** Which box the triggering text came from. "media" is a reminder about something ticked. */
export type FindingArea = "post" | "description" | "media"

/** A change the checker can make for the writer, shown first and applied only when ticked. */
export interface Replacement {
  /** Every place the original appears, as offsets in the post text as analysed. */
  spans: { start: number; end: number }[]
  original: string
  suggestion: string
  /** The start of the tick box's label, which goes on to name the original: "Capitalise each word of". */
  label: string
  /** True when the writer may need to correct the guess (word boundaries in a hashtag). */
  editable: boolean
}

export interface Finding {
  /** Stable within one report: the rule plus a counter. */
  id: string
  rule: RuleId
  level: Level
  area: FindingArea
  title: string
  /** The exact text that triggered the finding. Empty for reminders about ticked media. */
  quote: string
  /** Facts about the quoted text: each emoji with its CLDR short name, each character with its Unicode name. */
  details: string[]
  why: string
  whatToDo: string
  sources: SourceId[]
  /** WCAG success criterion numbers, such as "1.1.1". Titles are looked up, never typed. */
  wcag: string[]
  /** Where the quoted text starts in the post, for ordering. Absent for descriptions and reminders. */
  start?: number
  replacement?: Replacement
}

export interface PostInput {
  text: string
  /** The image description (alt text) the writer plans to use. May be empty. */
  description: string
  contains: { image: boolean; video: boolean; gif: boolean; link: boolean }
}

/* ─────────────────────────────────────────────────────────────── data loaded on demand */

export type LookalikeKind =
  | "math"
  | "letterlike"
  | "enclosed"
  | "fullwidth"
  | "smallcap"
  | "modifier"
  | "combining"
  /** A "turned" Latin letter, as used for upside-down text. */
  | "turned"
  /** A Greek or Cyrillic letter. Its plain equivalent is set only when Unicode lists it as confusable with a Latin letter. */
  | "homoglyph"

/** lib/social-post/lookalike-names.json */
export interface LookalikeData {
  /** [first code point, last code point, block name] */
  blocks: [number, number, string][]
  /** Hexadecimal code point to [Unicode character name, plain equivalent, kind]. */
  chars: Record<string, [string, string, string]>
}

/** lib/social-post/hashtag-words.json, turned into sets. */
export interface WordLists {
  /** SCOWL level 10: the most common words. */
  top: ReadonlySet<string>
  /** Level 20. */
  common: ReadonlySet<string>
  /** Level 35. */
  more: ReadonlySet<string>
  /**
   * Rarer words, proper names and upper-case words (places, people, brands). Used only to
   * recognise a hashtag as one word, never as a piece of a split.
   */
  known: ReadonlySet<string>
}

export interface AnalysisData {
  /** lib/data/emoji-names.json `names`: emoji or symbol (U+FE0F removed) to its CLDR short name. */
  emojiNames: Record<string, string>
  lookalikes: LookalikeData
  words: WordLists
}

/* ───────────────────────────────────────────────────────────────────────── the report */

export interface EmojiUse {
  emoji: string
  /** CLDR English short name, or a name built from its parts when CLDR has none. */
  name: string
  /** False when the name was put together from parts or is missing. */
  fromCldr: boolean
  count: number
}

export type PreviewKind = "text" | "emoji" | "symbol" | "hashtag" | "mention" | "url" | "lookalike" | "decoration"

export interface PreviewSegment {
  kind: PreviewKind
  /** The characters as written in the post. */
  written: string
  /** What the preview shows in their place. The same as `written` when nothing is substituted. */
  spoken: string
  /** Why it may be read differently: shown in brackets after the segment. */
  note?: string
}

export interface ReadingSummary {
  words: number
  sentences: number
  /** Below this many words the formulas are not steady enough to show a grade. */
  minimumWords: number
  /** A sentence over this many words is listed as long. */
  longSentenceWords: number
  /** Null when the post is too short to score. */
  averageGrade: number | null
  readingAge: string | null
  aboveLowerSecondary: boolean
  lowerSecondaryGrade: number
  /** True when most of the words are not English, so the English-only formulas were not used. */
  notEnglish: boolean
}

export interface PostReport {
  /** The post text as analysed. Replacement offsets refer to this string. */
  text: string
  description: string
  findings: Finding[]
  counts: { fix: number; check: number }
  emoji: EmojiUse[]
  hashtags: string[]
  /** One array of segments per line of the post. An empty array is a blank line. */
  preview: PreviewSegment[][]
  reading: ReadingSummary
  /** Things the writer ticked or pasted that the checker had nothing to test. */
  notes: string[]
}
