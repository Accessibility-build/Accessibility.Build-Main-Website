import type { LookalikeData, LookalikeKind } from "./types"

// Finds text written with characters that only look like the letters they stand in for, and
// letters dressed up with combining marks. Every character is named from the Unicode Character
// Database (lib/social-post/lookalike-names.json).
//
// - Styled alphabets: mathematical bold, italic and script letters, circled and squared letters,
//   fullwidth forms, small capitals, raised and lowered letters.
// - Letters from two alphabets in one word, where Unicode lists them as confusable with Latin
//   letters: the example in W3C technique F71.
// - Upside-down text, which is made of "turned" letters.
// - Accent marks stacked on a letter, and strikethrough or underline made of a combining mark on
//   every letter.
//
// One mathematical letter is ordinary mathematics (x, the real numbers), and phonetic writing
// mixes small capitals and raised letters with ordinary ones, so each finder needs more than
// that before it says anything. All the numbers below are this tool's own cut-off points.

/** Fewest look-alike characters in a row that count as styled text. */
export const MIN_RUN = 3
/** A phrase needs this many before the checker can call it with confidence. */
export const CONFIDENT_LETTERS = 5
/** Combining marks on one letter before it counts as stacked. */
export const STACKED_MARKS = 3
/** Letters in a row that each carry the same line-drawing mark, or two or more marks. */
export const MARKED_LETTERS = 3
/** Turned letters in a post, in two or more words, before the checker asks about upside-down text. */
export const TURNED_LETTERS = 3

export interface NamedChar {
  char: string
  /** "U+1D5DB" */
  codePoint: string
  name: string
  block: string
  kind: LookalikeKind
  plain: string
}

/** How a phrase of look-alike characters is laid out. */
export type PhraseShape =
  /** Whole words in a styled alphabet. */
  | "styled"
  /** Single styled letters with spaces between them. */
  | "spaced"
  /** Styled letters mixed into words of ordinary letters. */
  | "mixed"

export interface LookalikePhrase {
  start: number
  end: number
  written: string
  /** The same phrase in ordinary letters. */
  plain: string
  /** How many look-alike characters it has. */
  letters: number
  /** Each distinct look-alike character, in order of first use. */
  chars: NamedChar[]
  kinds: LookalikeKind[]
  shape: PhraseShape
}

export interface MarkedWord {
  start: number
  end: number
  written: string
  /** The text with the flagged marks removed. */
  plain: string
  /** The most marks on any one letter. */
  mostMarks: number
  totalMarks: number
  /** Each distinct mark, in order of first use. */
  marks: NamedChar[]
  /** stacked: marks piled on letters. line: one line-drawing mark on letter after letter. */
  shape: "stacked" | "line"
}

export interface OddWord {
  start: number
  end: number
  written: string
  /** The word in ordinary letters, when every odd letter has an equivalent. Otherwise null. */
  plain: string | null
  /** The letters that are not what they look like, each once. */
  chars: NamedChar[]
}

const hexOf = (codePoint: number) => codePoint.toString(16).toUpperCase().padStart(4, "0")

export function blockOf(codePoint: number, data: LookalikeData): string {
  for (const [start, end, name] of data.blocks) if (codePoint >= start && codePoint <= end) return name
  return ""
}

/** "U+1D400 to U+1D7FF" for a block name, for the explanation. */
export function blockRange(blockName: string, data: LookalikeData): string {
  const block = data.blocks.find(([, , name]) => name === blockName)
  return block ? `U+${hexOf(block[0])} to U+${hexOf(block[1])}` : ""
}

export function lookUp(char: string, data: LookalikeData): NamedChar | null {
  const codePoint = char.codePointAt(0) ?? 0
  // Nothing below U+0180 is in the table, so ordinary text skips the lookup.
  if (codePoint < 0x180) return null
  const hex = hexOf(codePoint)
  const entry = data.chars[hex]
  if (!entry) return null
  return { char, codePoint: `U+${hex}`, name: entry[0], plain: entry[1], kind: entry[2] as LookalikeKind, block: blockOf(codePoint, data) }
}

const EAST_ASIAN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu

/** How many Chinese, Japanese or Korean characters the text has. */
export function countEastAsian(text: string): number {
  return (text.match(EAST_ASIAN) ?? []).length
}

/** Styled alphabets. Small capitals and raised letters count only in words made wholly of them. */
const ALWAYS_STYLED = new Set<LookalikeKind>(["math", "enclosed", "fullwidth"])
const STYLED = new Set<LookalikeKind>(["math", "letterlike", "enclosed", "fullwidth", "smallcap", "modifier"])

interface StyledWord {
  start: number
  end: number
  /** Look-alike characters in the word, in order. */
  chars: NamedChar[]
  /** Ordinary ASCII letters in the word. */
  plainLetters: number
}

/** A gap between two styled words that keeps them in one phrase: a space or two, or one punctuation mark. */
const PHRASE_GAP = /^(?:[ \t]{1,3}|[ \t]?[,.!?:;'’&-][ \t]?)$/

const distinct = (chars: NamedChar[]) => {
  const seen = new Map<string, NamedChar>()
  for (const char of chars) if (!seen.has(char.char)) seen.set(char.char, char)
  return [...seen.values()]
}

/**
 * Phrases written in look-alike characters. `skip` holds spans to leave alone (web addresses).
 *
 * Fullwidth letters are ordinary typography in Chinese, Japanese and Korean text, so they are
 * left alone when the post has at least as many characters of those scripts as fullwidth letters.
 */
export function findLookalikePhrases(text: string, data: LookalikeData, skip: { start: number; end: number }[] = []): LookalikePhrase[] {
  // Words: runs of ASCII letters and digits and styled characters that hold at least one styled one.
  const words: StyledWord[] = []
  let current: StyledWord | null = null
  let index = 0
  let fullwidthCount = 0
  for (const char of text) {
    const start = index
    index += char.length
    const skipped = skip.some((span) => start >= span.start && start < span.end)
    let named = skipped ? null : lookUp(char, data)
    if (named && !STYLED.has(named.kind)) named = null
    // Followed by the emoji presentation selector it is an emoji (the blood type and parking signs).
    if (named && text[index] === "\uFE0F") named = null
    if (named?.kind === "fullwidth") fullwidthCount += 1
    const plainLetter = !skipped && /^[A-Za-z0-9]$/.test(char)
    if (named || plainLetter) {
      if (!current || current.end !== start) {
        current = { start, end: start, chars: [], plainLetters: 0 }
        words.push(current)
      }
      current.end = index
      if (named) current.chars.push(named)
      else current.plainLetters += 1
    } else if (current && current.end === start && (char === "\uFE0E" || /\p{M}/u.test(char))) {
      // The text presentation selector some generators add, and marks on a letter, do not end a word.
      current.end = index
    }
  }

  const ignoreFullwidth = fullwidthCount > 0 && countEastAsian(text) >= fullwidthCount
  const styled = words
    .map((word) => (ignoreFullwidth ? { ...word, chars: word.chars.filter((char) => char.kind !== "fullwidth") } : word))
    .filter((word) => word.chars.length > 0)
    // Small capitals and raised or lowered letters beside ordinary letters are phonetic writing.
    .filter((word) => word.plainLetters === 0 || word.chars.some((char) => ALWAYS_STYLED.has(char.kind)))

  const isPure = (word: StyledWord) => word.plainLetters === 0
  // A phonetic transcription between slashes or square brackets: "[ɢʀɪɴ]".
  const isTranscription = (word: StyledWord) => {
    if (!word.chars.every((char) => char.kind === "smallcap" || char.kind === "modifier")) return false
    const before = text[word.start - 1] ?? ""
    const after = text[word.end] ?? ""
    return (before === "/" && after === "/") || (before === "[" && after === "]")
  }
  // Symbols from the Letterlike block on their own (the number sets, the Planck constant) are mathematics.
  const isCore = (word: StyledWord) =>
    isPure(word) && word.chars.length >= MIN_RUN && word.chars.some((char) => char.kind !== "letterlike") && !isTranscription(word)
  const isMixed = (word: StyledWord) => !isPure(word) && word.chars.length + word.plainLetters >= 3
  const isSingle = (word: StyledWord) => isPure(word) && word.chars.length === 1 && word.chars[0].kind !== "modifier"
  const gap = (a: StyledWord, b: StyledWord) => text.slice(a.end, b.start)

  const groups: { words: StyledWord[]; shape: PhraseShape }[] = []
  const used = new Set<StyledWord>()
  const grow = (group: StyledWord[], from: number, to: number) => {
    for (let next = to + 1; next < styled.length && !used.has(styled[next]); next += 1) {
      if (!PHRASE_GAP.test(gap(group[group.length - 1], styled[next]))) break
      group.push(styled[next])
      used.add(styled[next])
    }
    for (let previous = from - 1; previous >= 0 && !used.has(styled[previous]); previous -= 1) {
      if (!PHRASE_GAP.test(gap(styled[previous], group[0]))) break
      group.unshift(styled[previous])
      used.add(styled[previous])
    }
  }

  // 1. Whole words in a styled alphabet, with any styled neighbours ("𝗜 𝗮𝗺 𝗵𝗲𝗿𝗲").
  styled.forEach((word, position) => {
    if (used.has(word) || !isCore(word)) return
    const group = [word]
    used.add(word)
    grow(group, position, position)
    groups.push({ words: group, shape: "styled" })
  })

  // 2. Single styled letters with spaces between them ("𝗦 𝗔 𝗟 𝗘").
  for (let position = 0; position < styled.length; position += 1) {
    if (used.has(styled[position]) || !isSingle(styled[position])) continue
    let last = position
    while (
      last + 1 < styled.length &&
      !used.has(styled[last + 1]) &&
      isSingle(styled[last + 1]) &&
      /^[ \t]{1,3}$/.test(gap(styled[last], styled[last + 1]))
    ) {
      last += 1
    }
    if (last - position + 1 >= MIN_RUN) {
      const group = styled.slice(position, last + 1)
      for (const word of group) used.add(word)
      groups.push({ words: group, shape: "spaced" })
    }
    position = last
  }

  // 3. Styled letters mixed into ordinary words ("𝗛ello 𝘄orld"). One such word with one styled
  //    letter could be a variable in a formula, so it takes two words, or two styled letters in one.
  const mixed = styled.filter((word) => !used.has(word) && isMixed(word))
  const enough = mixed.length >= 2 || mixed.some((word) => word.chars.length >= 2 && word.plainLetters >= 2)
  if (enough) {
    styled.forEach((word, position) => {
      if (used.has(word) || !isMixed(word)) return
      const group = [word]
      used.add(word)
      grow(group, position, position)
      groups.push({ words: group, shape: "mixed" })
    })
  }

  return groups
    .map(({ words: group, shape }) => {
      const start = group[0].start
      const end = group[group.length - 1].end
      const written = text.slice(start, end)
      const all = group.flatMap((word) => word.chars)
      const plainOf = new Map(all.map((char) => [char.char, char.plain]))
      let plain = ""
      for (const char of written) plain += char === "\uFE0E" ? "" : (plainOf.get(char) ?? char)
      return { start, end, written, plain, letters: all.length, chars: distinct(all), kinds: [...new Set(all.map((char) => char.kind))], shape }
    })
    .sort((a, b) => a.start - b.start)
}

const LETTER_RUN = /[\p{L}\p{M}]+/gu
const scriptOf = (char: string): "Latin" | "Greek" | "Cyrillic" | null => {
  if (/\p{Script=Latin}/u.test(char)) return "Latin"
  if (/\p{Script=Greek}/u.test(char)) return "Greek"
  if (/\p{Script=Cyrillic}/u.test(char)) return "Cyrillic"
  return null
}

/**
 * Words that mix alphabets the way W3C technique F71 describes: "cook" spelled with a Greek
 * lunate sigma and Cyrillic and Greek letter o.
 *
 * A word counts when it has Greek and Cyrillic letters together, or Latin letters beside Greek or
 * Cyrillic ones that Unicode's confusables table lists as look-alikes of Latin letters. Greek
 * letters that look like nothing Latin (a wavelength, an angle) beside Latin ones are ordinary
 * science and are left alone.
 */
export function findMixedScriptWords(text: string, data: LookalikeData, skip: { start: number; end: number }[] = []): OddWord[] {
  const found: OddWord[] = []
  for (const match of text.matchAll(LETTER_RUN)) {
    const start = match.index ?? 0
    if (skip.some((span) => start >= span.start && start < span.end)) continue
    const allLetters = Array.from(match[0]).filter((char) => /\p{L}/u.test(char))
    if (allLetters.length < 3) continue
    // Styled letters ("ℓ") belong to no alphabet: they are left out of the count of alphabets.
    const letters = allLetters.filter((char) => scriptOf(char) !== null || !STYLED.has(lookUp(char, data)?.kind as LookalikeKind))
    const scripts = new Set(letters.map(scriptOf))
    // A letter of any other script (Han, Arabic, Devanagari) means this is not our case.
    if (scripts.has(null) || scripts.size < 2) continue
    const foreign = letters.filter((char) => scriptOf(char) !== "Latin").map((char) => lookUp(char, data))
    if (foreign.some((char) => !char)) continue
    const odd = foreign as NamedChar[]
    const allConfusable = odd.every((char) => char.plain !== "")
    const greekAndCyrillic = scripts.has("Greek") && scripts.has("Cyrillic")
    if (!(greekAndCyrillic || (scripts.has("Latin") && allConfusable))) continue
    const plainOf = new Map(odd.map((char) => [char.char, char.plain]))
    const plain = allConfusable ? Array.from(match[0]).map((char) => plainOf.get(char) ?? char).join("") : null
    found.push({ start, end: start + match[0].length, written: match[0], plain, chars: distinct(odd) })
  }
  return found
}

/**
 * Upside-down text: words holding "turned" letters, outside the slashes and square brackets that
 * mark phonetic transcription. Returns nothing unless there are enough of them to rule out a
 * single phonetic symbol.
 */
export function findTurnedText(text: string, data: LookalikeData, skip: { start: number; end: number }[] = []): OddWord[] {
  // Letters and marks that phonetic transcription uses and upside-down text generators do not.
  if (/[əɪʃʒŋðθæʊɛɑːˈˌ]/u.test(text)) return []
  const words: OddWord[] = []
  let turned = 0
  for (const match of text.matchAll(LETTER_RUN)) {
    const start = match.index ?? 0
    const end = start + match[0].length
    if (skip.some((span) => start >= span.start && start < span.end)) continue
    const chars = Array.from(match[0]).map((char) => lookUp(char, data)).filter((char): char is NamedChar => char?.kind === "turned")
    if (chars.length === 0) continue
    const before = text[start - 1] ?? ""
    const after = text[end] ?? ""
    if ((before === "/" && after === "/") || (before === "[" && after === "]")) continue
    turned += chars.length
    words.push({ start, end, written: match[0], plain: null, chars: distinct(chars) })
  }
  return turned >= TURNED_LETTERS && words.length >= 2 ? words : []
}

/** Marks that draw a line through, under or over a letter. */
const LINE_MARKS = new Set([0x0305, 0x0332, 0x0333, 0x0334, 0x0335, 0x0336, 0x0337, 0x0338, 0x033f])

/**
 * Words dressed with combining marks: three or more stacked on one letter, two or more on each of
 * several letters, or the same line-drawing mark on letter after letter (the strikethrough and
 * underline that text generators make). Words next to each other are returned as one phrase.
 */
export function findMarkedWords(text: string, data: LookalikeData): MarkedWord[] {
  interface Cluster {
    base: string
    markStart: number
    markEnd: number
    marks: NamedChar[]
  }
  const clusters: Cluster[] = []
  let cluster: Cluster | null = null
  let previous = ""
  let index = 0
  for (const char of text) {
    const start = index
    index += char.length
    const named = lookUp(char, data)
    if (named?.kind === "combining") {
      if (cluster && cluster.markEnd === start) {
        cluster.markEnd = index
        cluster.marks.push(named)
      } else {
        cluster = { base: previous, markStart: start, markEnd: index, marks: [named] }
        clusters.push(cluster)
      }
    } else {
      previous = char
    }
  }

  // The word around each cluster: back and forward to the nearest white space.
  const wordOf = (item: Cluster) => {
    let start = item.markStart
    while (start > 0 && !/\s/.test(text[start - 1])) start -= 1
    let end = item.markEnd
    while (end < text.length && !/\s/.test(text[end])) end += 1
    return { start, end }
  }
  const byWord = new Map<number, { start: number; end: number; clusters: Cluster[] }>()
  for (const item of clusters) {
    const span = wordOf(item)
    const word = byWord.get(span.start) ?? { ...span, clusters: [] }
    word.clusters.push(item)
    byWord.set(span.start, word)
  }

  const flagged: (MarkedWord & { remove: [number, number][] })[] = []
  for (const word of byWord.values()) {
    // Polytonic Greek can carry three marks on a vowel (breathing, accent, iota subscript).
    const heavy = word.clusters.filter((item) => item.marks.length >= (/\p{Script=Greek}/u.test(item.base) ? STACKED_MARKS + 1 : STACKED_MARKS))
    const double = word.clusters.filter((item) => item.marks.length >= 2 && /\p{Script=Latin}/u.test(item.base))
    const lineCounts = new Map<string, Cluster[]>()
    for (const item of word.clusters) {
      for (const mark of item.marks) {
        if (LINE_MARKS.has(mark.char.codePointAt(0) ?? 0)) lineCounts.set(mark.char, [...(lineCounts.get(mark.char) ?? []), item])
      }
    }
    const lined = [...lineCounts.values()].filter((items) => items.length >= MARKED_LETTERS).flat()

    let chosen: Cluster[] = []
    let shape: MarkedWord["shape"] = "stacked"
    if (heavy.length > 0) chosen = [...new Set([...heavy, ...(double.length >= MARKED_LETTERS ? double : [])])]
    else if (double.length >= MARKED_LETTERS) chosen = double
    else if (lined.length > 0) {
      chosen = [...new Set(lined)]
      shape = "line"
    }
    if (chosen.length === 0) continue
    const marks = distinct(chosen.flatMap((item) => item.marks))
    flagged.push({
      start: word.start,
      end: word.end,
      written: text.slice(word.start, word.end),
      plain: "",
      mostMarks: Math.max(...chosen.map((item) => item.marks.length)),
      totalMarks: chosen.reduce((sum, item) => sum + item.marks.length, 0),
      marks,
      shape,
      remove: chosen.map((item) => [item.markStart, item.markEnd] as [number, number]).sort((a, b) => a[0] - b[0]),
    })
  }
  flagged.sort((a, b) => a.start - b.start)

  // Neighbouring words of the same kind become one phrase: "w̶a̶s̶ f̶i̶f̶t̶y̶ p̶o̶u̶n̶d̶s̶".
  const phrases: (MarkedWord & { remove: [number, number][] })[] = []
  for (const word of flagged) {
    const last = phrases[phrases.length - 1]
    if (last && last.shape === word.shape && /^[ \t]{1,2}$/.test(text.slice(last.end, word.start))) {
      last.end = word.end
      last.written = text.slice(last.start, last.end)
      last.mostMarks = Math.max(last.mostMarks, word.mostMarks)
      last.totalMarks += word.totalMarks
      last.marks = distinct([...last.marks, ...word.marks])
      last.remove.push(...word.remove)
    } else {
      phrases.push({ ...word })
    }
  }

  return phrases.map(({ remove, ...phrase }) => {
    let plain = ""
    let cursor = phrase.start
    for (const [from, to] of remove) {
      plain += text.slice(cursor, from)
      cursor = to
    }
    plain += text.slice(cursor, phrase.end)
    return { ...phrase, plain }
  })
}
