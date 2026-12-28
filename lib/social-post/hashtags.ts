import type { WordLists } from "./types"

// Works out whether a hashtag written in one case is really several words, and, only when it is
// sure enough, suggests where the capitals go.
//
// The rule that shapes everything here: telling someone to change a hashtag that is fine is worse
// than missing one that is not. So:
//
// 1. A tag that is one known word, name, place or brand is always left alone. `lists.known` is a
//    large list (SCOWL words, proper names and upper-case words) used for nothing else.
// 2. A split is only ever proposed when every piece is a word the checker trusts: a very common
//    word, or a longer word from the wider lists. The big list of names is never used for pieces.
// 3. "Fix" needs more than that: three or more pieces, or two pieces in a long tag, at most one
//    very short piece, and no ending that is typical of place names and surnames.
// 4. Anything less certain is at most a question, and where the pieces are doubtful the question
//    comes without a proposed spelling.
//
// The word lists come from lib/social-post/hashtag-words.json (SCOWL). The lists the readability
// checker uses (lib/readability/word-list.ts) hold wordy phrases with plainer alternatives, not a
// dictionary, so they cannot split a hashtag.

/** Two-letter words allowed as a piece. The lists hold only words of three letters or more. */
const SHORT_WORDS = new Set([
  "am", "an", "as", "at", "be", "by", "do", "go", "he", "if", "in", "is", "it", "me", "my", "no", "of", "ok", "on", "or",
  "so", "to", "up", "us", "we",
])

/**
 * Words the checker trusts as pieces although SCOWL's common tiers leave them out. Our own list:
 * days and months (the tiers drop words that are normally capitalised), a few newer everyday
 * words, and words this subject uses a lot.
 */
const EXTRA_WORDS = new Set([
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december",
  "app", "apps", "blog", "blogs", "emoji", "emojis", "hashtag", "hashtags", "meme", "memes", "online", "podcast",
  "podcasts", "selfie", "tech", "web", "webinar", "webinars",
  "accessibility", "accessible", "autism", "autistic", "neurodiversity",
])

/**
 * Tags that are one word and are newer than the word lists or missing from them. Our own list. It
 * only ever makes the checker stay quiet: these are never used as pieces of a split.
 */
const EXTRA_ONE_WORD = new Set([
  // Platforms and brands.
  "airbnb", "aliexpress", "bluesky", "canva", "chatgpt", "deliveroo", "discord", "duolingo", "etsy", "fitbit", "instagram",
  "linkedin", "mastodon", "medium", "onlyfans", "pinterest", "reddit", "shopify", "snapchat", "spotify", "substack",
  "telegram", "tiktok", "tumblr", "twitch", "uber", "wechat", "whatsapp", "xbox", "zoom",
  // Newer everyday words and compounds that are written closed.
  "adhd", "bitcoin", "blockchain", "chatbot", "covid", "crowdfunding", "crypto", "cyber", "cyberbullying", "cybersecurity",
  "deafblind", "ecommerce", "fintech", "homeschool", "homeschooling", "livestream", "livestreaming", "lockdown",
  "neurodivergent", "podcasting", "smartwatch", "startup", "startups", "vlog", "wellbeing", "wifi",
  // Well-known hashtag coinages and names the lists lack.
  "beyonce", "caturday", "eurovision", "friyay", "instagood", "instadaily", "wimbledon",
])

/**
 * Last pieces that make a split doubtful. Our own list. They are endings typical of English place
 * names and surnames ("here ford shire", "hills borough", "black burn"), and words that are also
 * suffixes ("author is able", "center less", "protestant like"). A split that ends in one of
 * these is never proposed.
 */
const DOUBTFUL_ENDINGS = new Set([
  // Place names and surnames.
  "berg", "borough", "bridge", "brook", "burgh", "burn", "bury", "castle", "chester", "church", "combe", "cote", "dale",
  "den", "field", "ford", "gate", "ham", "haven", "head", "hill", "holme", "house", "hurst", "kirk", "land", "lands", "ley",
  "man", "men", "minster", "moor", "more", "mouth", "pool", "port", "shire", "side", "smith", "son", "stead", "stein",
  "stock", "stone", "thorpe", "ton", "town", "vale", "ville", "wall", "ward", "water", "way", "well", "wells", "wick",
  "wood", "worth",
  // Suffixes that are also words.
  "able", "abilities", "ability", "age", "ally", "ant", "ate", "fold", "fully", "fulness", "graphical", "hood", "ion",
  "ions", "ism", "ist", "kin", "less", "let", "like", "ling", "logical", "logically", "most", "ness", "proof", "ship",
  "ships", "some", "wards", "wise", "worthy",
])

/**
 * First pieces that are also prefixes. Our own list. A two-piece split that starts with one
 * ("over capitalization", "photo bacterium") is never called with confidence.
 */
const PREFIX_WORDS = new Set([
  "anti", "auto", "counter", "down", "electro", "extra", "fore", "hydro", "hyper", "inter", "intra", "mega", "micro", "mid",
  "mini", "mis", "mono", "multi", "neo", "non", "out", "over", "pan", "para", "photo", "poly", "post", "pre", "pro", "proto",
  "pseudo", "psycho", "quasi", "radio", "self", "semi", "socio", "sub", "super", "techno", "tele", "thermo", "trans", "ultra",
  "under", "uni",
])

/** Two-letter words a two-piece tag may start with: "be kind", "no filter", "go vegan". Ours. */
const LEADING_SHORT_WORDS = new Set(["be", "do", "go", "my", "no", "we"])
/** Two-letter words that join longer tags: "women in tech", "open to work", "never give up". Ours. */
const JOINING_SHORT_WORDS = new Set(["at", "be", "by", "do", "go", "in", "is", "it", "my", "no", "of", "on", "or", "to", "up", "we"])
/** Endings a word takes without becoming another word: "customers", "cared". */
const INFLECTIONS = new Set(["s", "es", "d", "ed", "r", "er", "y", "ly", "n", "en"])

/** Shortest run of letters worth checking: "bekind" is two words, "love" is not. */
export const MIN_CHUNK_LETTERS = 5
/** A run of letters this long that the checker cannot place is worth a question. Ours. */
export const UNKNOWN_CHUNK_LETTERS = 12
/** A two-piece split is only called with confidence in a run at least this long. Ours. */
export const TWO_PIECE_FIX_LETTERS = 14
/** A split into three or more words needs this many letters before the checker is confident. */
export const THREE_PIECE_FIX_LETTERS = 10
const MAX_WORD_LETTERS = 24
/** A run of letters longer than this is not split: no real hashtag is that long. */
const MAX_CHUNK_LETTERS = 60

export type HashtagVerdict =
  /** Not Latin letters, already has capitals inside, or one known word, name, place or brand. */
  | "fine"
  /** Every piece is a trusted word and the split is long or has three or more pieces: several words. */
  | "several-words"
  /** Every piece is a trusted word, but the tag is short and has two pieces: probably several words. */
  | "probably-several-words"
  /** The checker cannot tell. It asks, and does not propose a spelling. */
  | "maybe-several-words"

export interface HashtagCheck {
  verdict: HashtagVerdict
  /** The tag with each word capitalised, only when every piece is a trusted word. Includes the "#". */
  suggestion: string | null
  /** The words found, for the explanation. Empty when no spelling is proposed. */
  words: string[]
}

/** True for a tag the checker treats as one word: in any tier, or in the large list of words and names. */
export function isKnownWord(word: string, lists: WordLists): boolean {
  return (
    lists.top.has(word) ||
    lists.common.has(word) ||
    lists.more.has(word) ||
    lists.known.has(word) ||
    EXTRA_WORDS.has(word) ||
    EXTRA_ONE_WORD.has(word) ||
    SHORT_WORDS.has(word)
  )
}

/** A common English word of any length, for telling shouted words from abbreviations. */
export function isEverydayWord(word: string, lists: WordLists): boolean {
  return lists.top.has(word) || lists.common.has(word) || lists.more.has(word) || EXTRA_WORDS.has(word) || SHORT_WORDS.has(word)
}

/** A piece the checker trusts on its own. Short words must be very common to count. */
function isStrong(word: string, lists: WordLists): boolean {
  if (SHORT_WORDS.has(word)) return true
  if (word.length < 3) return false
  if (lists.top.has(word) || EXTRA_WORDS.has(word)) return true
  if (word.length >= 4 && lists.common.has(word)) return true
  return word.length >= 6 && lists.more.has(word)
}

interface Split {
  words: string[]
  /** Sum of squared word lengths: among splits with the same number of words, longer words win. */
  weight: number
}

/** For every prefix length, the split into accepted words with the fewest pieces, or null. */
function prefixSplits(letters: string, accept: (word: string) => boolean): (Split | null)[] {
  const best: (Split | null)[] = new Array(letters.length + 1).fill(null)
  best[0] = { words: [], weight: 0 }
  for (let end = 1; end <= letters.length; end += 1) {
    for (let start = Math.max(0, end - MAX_WORD_LETTERS); start < end; start += 1) {
      const before = best[start]
      if (!before || end - start < 2) continue
      const word = letters.slice(start, end)
      if (!accept(word)) continue
      const count = before.words.length + 1
      const weight = before.weight + word.length * word.length
      const current = best[end]
      if (!current || count < current.words.length || (count === current.words.length && weight > current.weight)) {
        best[end] = { words: [...before.words, word], weight }
      }
    }
  }
  return best
}

/** For every start position, whether the rest of the run splits into accepted words, and how. */
function suffixSplits(letters: string, accept: (word: string) => boolean): (Split | null)[] {
  const best: (Split | null)[] = new Array(letters.length + 1).fill(null)
  best[letters.length] = { words: [], weight: 0 }
  for (let start = letters.length - 1; start >= 0; start -= 1) {
    for (let end = start + 2; end <= Math.min(letters.length, start + MAX_WORD_LETTERS); end += 1) {
      const after = best[end]
      if (!after) continue
      const word = letters.slice(start, end)
      if (!accept(word)) continue
      const count = after.words.length + 1
      const weight = after.weight + word.length * word.length
      const current = best[start]
      if (!current || count < current.words.length || (count === current.words.length && weight > current.weight)) {
        best[start] = { words: [word, ...after.words], weight }
      }
    }
  }
  return best
}

/** The split into trusted words with the fewest pieces, or null. Exported for the tests. */
export function splitIntoWords(letters: string, lists: WordLists): string[] | null {
  return prefixSplits(letters, (word) => isStrong(word, lists))[letters.length]?.words ?? null
}

/**
 * Trusted words around one piece the lists do not have: "thank you" plus "nhs", "gaad" plus
 * "pledge". The known words must cover most of the run, and one stray short word is not enough,
 * so "bey" plus "once" is not raised.
 */
function hasWordsAroundUnknown(letters: string, lists: WordLists): boolean {
  const strong = (word: string) => isStrong(word, lists)
  const prefix = prefixSplits(letters, strong)
  const suffix = suffixSplits(letters, strong)
  for (let start = 0; start < letters.length; start += 1) {
    const left = prefix[start]
    if (!left) continue
    for (let end = start + 3; end <= letters.length; end += 1) {
      const right = suffix[end]
      if (!right) continue
      const known = [...left.words, ...right.words]
      if (known.length === 0) continue
      const knownLetters = start + (letters.length - end)
      if (knownLetters / letters.length < 0.6) continue
      const longest = Math.max(...known.map((word) => word.length))
      if (known.length >= 2 ? longest >= 4 : longest >= 6) return true
    }
  }
  return false
}

/**
 * True when a longer known word lies across one of the cuts: "disc on firm" hides "confirm",
 * "bitter sweetness" hides "bittersweet", "chlorophyl lose" hides "chlorophyll". A piece with an
 * ordinary ending added ("customers" across "customer service") does not count.
 */
function hidesLongerWord(letters: string, words: string[], lists: WordLists): boolean {
  let cut = 0
  for (let index = 0; index < words.length - 1; index += 1) {
    const pieceStart = cut
    cut += words[index].length
    const nextEnd = cut + words[index + 1].length
    for (let start = Math.max(0, cut - MAX_WORD_LETTERS); start < cut; start += 1) {
      for (let end = cut + 1; end <= Math.min(letters.length, start + MAX_WORD_LETTERS); end += 1) {
        if (end - start < 5 || (start === 0 && end === letters.length)) continue
        const left = cut - start
        const right = end - cut
        // Three letters or more from each side, or a whole piece with one or two letters of its
        // neighbour that are not an ordinary ending.
        const across = left >= 3 && right >= 3
        const pieceAndMore = right <= 2 && start === pieceStart && !INFLECTIONS.has(letters.slice(cut, end))
        const moreAndPiece = left <= 2 && end === nextEnd && !INFLECTIONS.has(letters.slice(start, cut))
        if ((across || pieceAndMore || moreAndPiece) && isKnownWord(letters.slice(start, end), lists)) return true
      }
    }
  }
  return false
}

type ChunkVerdict =
  | { kind: "one" }
  | { kind: "several" | "probably"; words: string[] }
  | { kind: "maybe" }

function judgeChunk(letters: string, lists: WordLists): ChunkVerdict {
  if (letters.length < MIN_CHUNK_LETTERS || isKnownWord(letters, lists)) return { kind: "one" }
  const long = letters.length >= UNKNOWN_CHUNK_LETTERS
  const unsure: ChunkVerdict = long ? { kind: "maybe" } : { kind: "one" }
  if (letters.length > MAX_CHUNK_LETTERS) return { kind: "maybe" }
  // Accented and other non-English Latin letters: the English lists cannot judge the run.
  if (!/^[a-z]+$/.test(letters)) return unsure

  const veryCommon = (word: string) => lists.top.has(word) || EXTRA_WORDS.has(word) || SHORT_WORDS.has(word)
  const words = splitIntoWords(letters, lists)
  if (words && words.length > 1) {
    const first = words[0]
    const last = words[words.length - 1]
    const veryShort = words.filter((word) => word.length <= 3).length
    const twoLetter = words.filter((word) => word.length === 2)
    // Patterns that are usually one name or one derived word, not several words.
    if (DOUBTFUL_ENDINGS.has(last)) return unsure
    if (twoLetter.length > 1 || (words.length === 2 && veryShort === 2)) return unsure
    if (twoLetter.length === 1) {
      const others = words.filter((word) => word.length !== 2)
      // "be kind" yes, "an chat" no. In a longer tag the little word needs very common neighbours:
      // "women in tech" yes, "visit an dine" no.
      const believable =
        words.length === 2
          ? LEADING_SHORT_WORDS.has(first) && others[0].length >= 4 && (lists.top.has(others[0]) || (others[0].length >= 5 && lists.common.has(others[0])))
          : JOINING_SHORT_WORDS.has(twoLetter[0]) && others.every(veryCommon)
      if (!believable) return unsure
    }
    if (hidesLongerWord(letters, words, lists)) return unsure
    // "Fix" asks for more: short pieces must be very common words, and the shape must be a clear one.
    const solid = words.every((word) => word.length >= 6 || veryCommon(word))
    const clearShape =
      words.length >= 3 ? letters.length >= THREE_PIECE_FIX_LETTERS : letters.length >= TWO_PIECE_FIX_LETTERS && !PREFIX_WORDS.has(first)
    return { kind: solid && veryShort <= 1 && clearShape ? "several" : "probably", words }
  }

  // No split into trusted words. A long run is worth a question, and so are words around one unknown piece.
  if (long || hasWordsAroundUnknown(letters, lists)) return { kind: "maybe" }
  return { kind: "one" }
}

const capitalise = (word: string) => word.charAt(0).toUpperCase() + word.slice(1)

const LATIN_RUN = /^[\p{Script=Latin}\p{M}]+$/u
const DIGITS = /^\p{N}+$/u

/**
 * Checks one hashtag, given with or without its "#".
 *
 * Left alone: tags in scripts other than Latin (capitals cannot mark their words, or we have no
 * word list for them), tags that already have a capital inside (#GlobalAccessibilityAwarenessDay,
 * #a11yDay, #iPhone), and tags with underscores, whose word breaks are already marked.
 */
export function checkHashtag(tag: string, lists: WordLists): HashtagCheck {
  const body = tag.replace(/^#/, "")
  const fine: HashtagCheck = { verdict: "fine", suggestion: null, words: [] }
  if (body.includes("_")) return fine
  // Split at digits: "cop26summit" is "cop", "26", "summit".
  const chunks = body.match(/\p{N}+|[^\p{N}]+/gu) ?? []
  const letterChunks = chunks.filter((chunk) => !DIGITS.test(chunk))
  if (letterChunks.length === 0 || letterChunks.some((chunk) => !LATIN_RUN.test(chunk))) return fine

  // A capital next to a lower-case letter after the first letter marks a word break.
  const hasInnerCapital = letterChunks.some(
    (chunk) => /\p{Ll}\p{Lu}|\p{Lu}\p{Ll}/u.test(Array.from(chunk).slice(1).join("")) || /^\p{Lu}{2,}\p{Ll}/u.test(chunk),
  )
  if (hasInnerCapital) return fine
  const anyLower = letterChunks.some((chunk) => /\p{Ll}/u.test(chunk))
  // Several letter chunks with digits between them and a capital on a later chunk: #Web3Summit.
  if (letterChunks.length > 1 && anyLower && letterChunks.slice(1).some((chunk) => /^\p{Lu}\p{Ll}/u.test(chunk))) return fine

  let several = false
  let probably = false
  let maybe = false
  const allWords: string[] = []
  const rebuilt: string[] = []

  for (const chunk of chunks) {
    if (DIGITS.test(chunk)) {
      rebuilt.push(chunk)
      continue
    }
    // An all-capital chunk in a tag that also has lower-case letters is an abbreviation: #COP26climatesummit.
    if (anyLower && !/\p{Ll}/u.test(chunk)) {
      rebuilt.push(chunk)
      allWords.push(chunk)
      continue
    }
    const letters = chunk.toLowerCase()
    const verdict = judgeChunk(letters, lists)
    if (verdict.kind === "one") {
      // One word. In a tag with digits between its words, give this one its capital too.
      rebuilt.push(letterChunks.length > 1 ? capitalise(letters) : chunk)
      if (letterChunks.length > 1) allWords.push(letters)
    } else if (verdict.kind === "maybe") {
      maybe = true
      rebuilt.push(chunk)
    } else {
      if (verdict.kind === "several") several = true
      else probably = true
      allWords.push(...verdict.words)
      rebuilt.push(verdict.words.map(capitalise).join(""))
    }
  }

  // One doubtful chunk makes the whole tag a question, with no spelling proposed.
  if (maybe) return { verdict: "maybe-several-words", suggestion: null, words: [] }
  if (!several && !probably) return fine
  return { verdict: probably ? "probably-several-words" : "several-words", suggestion: `#${rebuilt.join("")}`, words: allWords }
}

/** Turns the JSON file's space-separated strings into sets. */
export function wordListsFrom(data: { top: string; common: string; more: string; known?: string; places?: string }): WordLists {
  const toSet = (text: string | undefined) => new Set((text ?? "").split(" ").filter(Boolean))
  const known = toSet(data.known)
  // Place names are used exactly as the other known words are: to leave a one-word tag alone.
  for (const place of toSet(data.places)) known.add(place)
  return { top: toSet(data.top), common: toSet(data.common), more: toSet(data.more), known }
}

/** True when a tag is written in one case with no mark of where its words are. For the preview. */
export function isOneCase(tag: string): boolean {
  const body = tag.replace(/^#/, "")
  if (body.includes("_")) return false
  const letters = Array.from(body).filter((char) => /\p{L}/u.test(char))
  if (letters.length === 0) return false
  const inner = letters.slice(1).join("")
  return !(/\p{Ll}\p{Lu}|\p{Lu}\p{Ll}/u.test(inner) || /^\p{Lu}{2,}\p{Ll}/u.test(letters.join("")))
}
