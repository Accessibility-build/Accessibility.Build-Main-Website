// Splits a post into the pieces the rules look at: web addresses, hashtags, mentions, emoji, line
// breaks and the ordinary text between them. Every token keeps its offsets in the analysed text,
// so a finding can quote exactly what was written and a replacement can be applied in place.

export type TokenKind = "text" | "url" | "hashtag" | "mention" | "emoji" | "newline"

export interface Token {
  kind: TokenKind
  text: string
  start: number
  end: number
  /** 0-based line of the post the token is on. */
  line: number
}

/**
 * Only line endings are changed. Zero-width joiners, variation selectors and combining marks are
 * part of what the rules need to see, so nothing else is touched. All offsets refer to this string.
 */
export function normalisePost(raw: string): string {
  return raw.replace(/\r\n?/g, "\n")
}

/** General link shorteners, whose addresses hide the destination. Our own short list of common ones. */
export const SHORTENER_HOSTS = [
  "bit.ly", "tinyurl.com", "t.co", "ow.ly", "buff.ly", "goo.gl", "is.gd", "rebrand.ly", "lnkd.in", "tiny.cc", "cutt.ly",
  "shorturl.at", "rb.gy", "t.ly", "dlvr.it", "trib.al", "bl.ink", "short.io",
]

// A web address: one that starts with http, https or www, or a shortener's address written bare
// ("bit.ly/3abcXYZ"). Other bare domains are left as text: too many ordinary words have a dot.
const ADDRESS_BODY = "[^\\s<>\"'`]+"
const URL_RE = new RegExp(
  `(?:https?:\\/\\/|www\\.)${ADDRESS_BODY}|(?:${SHORTENER_HOSTS.map((host) => host.replace(/\./g, "\\.")).join("|")})\\/${ADDRESS_BODY}`,
  "giu",
)
/** Letters, combining marks (Indic vowel signs and the like), digits and underscore. */
const HASHTAG_RE = /#[\p{L}\p{M}\p{N}_]+/gu
/** @name, @name.example.com (Bluesky) and @name@example.social (Mastodon). */
const MENTION_RE = /@[A-Za-z0-9_]+(?:\.[A-Za-z0-9_-]+)*(?:@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+)?/g

// An emoji as one unit: a flag, a keycap, or a pictograph with its optional presentation selector,
// skin tone, zero-width-joiner partners and tag sequence. Built from a string so the pattern is not
// checked against the TypeScript compile target.
const EMOJI_CANDIDATE_RE = new RegExp(
  [
    String.raw`\p{Regional_Indicator}{2}`,
    String.raw`[0-9#*]\uFE0F?\u20E3`,
    String.raw`(?:\p{Extended_Pictographic}|\p{Emoji_Modifier})[\uFE0F\uFE0E]?\p{Emoji_Modifier}?` +
      String.raw`(?:\u200D\p{Extended_Pictographic}[\uFE0F\uFE0E]?\p{Emoji_Modifier}?)*` +
      String.raw`(?:[\u{E0020}-\u{E007E}]+\u{E007F})?`,
  ].join("|"),
  "gu",
)

const EMOJI_PRESENTATION_START = /^\p{Emoji_Presentation}/u
const HAS_MODIFIER = /\p{Emoji_Modifier}/u
const FLAG_OR_KEYCAP = /^(?:\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3)$/u
const KNOWN_TO_RUNTIME = /^\p{Emoji}/u

/** The emoji presentation selector, which CLDR leaves out of its keys. */
export function stripPresentationSelector(sequence: string): string {
  return sequence.replace(/\uFE0F/g, "")
}

/**
 * True when a matched sequence is shown as an emoji. Characters such as the copyright sign and the
 * heart suit are pictographic in Unicode's data but are text by default: they count as emoji only
 * with the emoji presentation selector (U+FE0F), a skin tone or a joiner.
 */
export function isEmojiSequence(sequence: string, names?: Record<string, string>): boolean {
  if (FLAG_OR_KEYCAP.test(sequence)) return true
  if (sequence.endsWith("\uFE0E") && !sequence.includes("\u200D")) return false
  if (sequence.includes("\uFE0F") || sequence.includes("\u200D")) return true
  if (HAS_MODIFIER.test(sequence)) return true
  if (EMOJI_PRESENTATION_START.test(sequence)) return true
  // An emoji newer than this browser's Unicode data: the browser does not know it at all, but the
  // names file does. Without this, the same post would get different results in different browsers.
  return Boolean(names && (sequence.codePointAt(0) ?? 0) >= 0x1f000 && !KNOWN_TO_RUNTIME.test(sequence) && names[stripPresentationSelector(sequence)])
}

const WORD_CHAR = /[\p{L}\p{N}_]/u

function charBefore(text: string, index: number): string {
  if (index <= 0) return ""
  const previous = text.codePointAt(index - 1) ?? 0
  // A low surrogate: step back to the start of the pair.
  if (previous >= 0xdc00 && previous <= 0xdfff && index >= 2) return String.fromCodePoint(text.codePointAt(index - 2) ?? 0)
  return text[index - 1]
}

interface Span {
  kind: Exclude<TokenKind, "text" | "newline">
  start: number
  end: number
}

function overlaps(spans: Span[], start: number, end: number): boolean {
  return spans.some((span) => start < span.end && end > span.start)
}

/** Every web address in the text, with trailing sentence punctuation left outside it. */
function findUrls(text: string): Span[] {
  const spans: Span[] = []
  for (const match of text.matchAll(URL_RE)) {
    let value = match[0]
    // "Read it at example.com/page." ends the sentence, not the address.
    value = value.replace(/[.,;:!?'"”’»]+$/u, "")
    while (value.endsWith(")") && !value.includes("(")) value = value.slice(0, -1)
    if (value.replace(/^(?:https?:\/\/|www\.)/i, "").length < 3) continue
    const start = match.index ?? 0
    // A bare shortener address must start a word: "habit.ly/x" is not one.
    if (!/^(?:https?:|www\.)/i.test(value) && WORD_CHAR.test(charBefore(text, start))) continue
    spans.push({ kind: "url", start, end: start + value.length })
  }
  return spans
}

function findHashtags(text: string, taken: Span[]): Span[] {
  const spans: Span[] = []
  for (const match of text.matchAll(HASHTAG_RE)) {
    const start = match.index ?? 0
    const end = start + match[0].length
    if (overlaps(taken, start, end)) continue
    // "C#sharp" or "page#top" is not a hashtag, and a tag needs at least one letter ("#1" is a number).
    const before = charBefore(text, start)
    if (before && (WORD_CHAR.test(before) || before === "&" || before === "/")) continue
    if (!/\p{L}/u.test(match[0])) continue
    spans.push({ kind: "hashtag", start, end })
  }
  return spans
}

function findMentions(text: string, taken: Span[]): Span[] {
  const spans: Span[] = []
  for (const match of text.matchAll(MENTION_RE)) {
    const start = match.index ?? 0
    const end = start + match[0].length
    if (overlaps(taken, start, end)) continue
    // name@example.com is an email address, not a mention.
    const before = charBefore(text, start)
    if (before && (WORD_CHAR.test(before) || before === "." || before === "@")) continue
    spans.push({ kind: "mention", start, end })
  }
  return spans
}

function findEmoji(text: string, taken: Span[], names?: Record<string, string>): Span[] {
  const spans: Span[] = []
  for (const match of text.matchAll(EMOJI_CANDIDATE_RE)) {
    const start = match.index ?? 0
    const end = start + match[0].length
    if (overlaps(taken, start, end)) continue
    if (!isEmojiSequence(match[0], names)) continue
    spans.push({ kind: "emoji", start, end })
  }
  return spans
}

/**
 * The post as tokens, in order, covering every character. `emojiNames` (the CLDR names) lets an
 * emoji newer than the browser's own Unicode data be recognised.
 */
export function tokenise(text: string, emojiNames?: Record<string, string>): Token[] {
  const urls = findUrls(text)
  const hashtags = findHashtags(text, urls)
  const mentions = findMentions(text, [...urls, ...hashtags])
  const emoji = findEmoji(text, [...urls, ...hashtags, ...mentions], emojiNames)
  const spans = [...urls, ...hashtags, ...mentions, ...emoji].sort((a, b) => a.start - b.start)

  const tokens: Token[] = []
  let line = 0
  const pushText = (start: number, end: number) => {
    let cursor = start
    while (cursor < end) {
      const breakAt = text.indexOf("\n", cursor)
      if (breakAt === -1 || breakAt >= end) {
        tokens.push({ kind: "text", text: text.slice(cursor, end), start: cursor, end, line })
        return
      }
      if (breakAt > cursor) tokens.push({ kind: "text", text: text.slice(cursor, breakAt), start: cursor, end: breakAt, line })
      tokens.push({ kind: "newline", text: "\n", start: breakAt, end: breakAt + 1, line })
      line += 1
      cursor = breakAt + 1
    }
  }

  let cursor = 0
  for (const span of spans) {
    if (span.start < cursor) continue
    if (span.start > cursor) pushText(cursor, span.start)
    tokens.push({ kind: span.kind, text: text.slice(span.start, span.end), start: span.start, end: span.end, line })
    cursor = span.end
  }
  if (cursor < text.length) pushText(cursor, text.length)
  return tokens
}

/** True when a text token holds something a reader would call a word: a letter or a digit. */
export function hasWord(token: Token): boolean {
  return token.kind === "text" && /[\p{L}\p{N}]/u.test(token.text)
}

/** Tokens grouped by line, without the newline tokens. */
export function linesOf(tokens: Token[]): Token[][] {
  const lines: Token[][] = [[]]
  for (const token of tokens) {
    if (token.kind === "newline") lines.push([])
    else lines[lines.length - 1].push(token)
  }
  return lines
}
