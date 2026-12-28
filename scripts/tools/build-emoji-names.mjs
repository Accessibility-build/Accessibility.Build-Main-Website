// Builds the data files the Social Media Post Accessibility Checker loads on demand.
//
//   node scripts/tools/build-emoji-names.mjs                 emoji names only (the default)
//   node scripts/tools/build-emoji-names.mjs --only=lookalikes
//   node scripts/tools/build-emoji-names.mjs --only=words
//   node scripts/tools/build-emoji-names.mjs --all
//
// Options: --cldr=<release tag of unicode-org/cldr-json>, --ucd=<Unicode version>,
// --scowl=<SCOWL version>, --known-words=<level>, --known-names=<level>, --place-population=<people>.
//
// 1. lib/data/emoji-names.json
//    English short names ("tts" annotations) for emoji and symbols, from the Unicode CLDR JSON
//    release: cldr-annotations-full (annotations) and cldr-annotations-derived-full
//    (annotationsDerived), locale "en". CLDR describes the tts value as "a short name, such as
//    one that can be used for text-to-speech" (UTS #35 Part 2, Annotations and Labels).
//
// 2. lib/social-post/lookalike-names.json
//    Unicode character names, from UnicodeData.txt and Blocks.txt in the Unicode Character
//    Database, for the characters people use to fake bold, italic, script, circled, fullwidth,
//    small capital, superscript and upside-down text, for the general combining marks, and for
//    Greek and Cyrillic letters. Each entry also has the plain letter it stands in for: from the
//    character's compatibility decomposition, from its name where it has none, or, for Greek and
//    Cyrillic letters, from Unicode's confusables.txt (UTS #39).
//
// 3. lib/social-post/hashtag-words.json
//    English words and names used to tell whether a one-case hashtag is several words. From the
//    official SCOWL (Spell Checker Oriented Word Lists) archive. The "words" category at levels
//    10, 20 and 35 becomes the "top", "common" and "more" tiers, which are the only words a split
//    may be made of. Rarer words up to level 70 and the proper-names, upper and special-hacker
//    categories up to level 80 become "known": a large list used only to recognise a hashtag as
//    one word, name, place or brand, so the checker leaves it alone. Only words of three or more
//    letters a to z are kept, in lower case. "places" adds one-word names of countries, capitals,
//    first-level regions and cities of 50,000 people or more from GeoNames (CC BY 4.0), used the
//    same way. GeoNames is updated daily and has no version number: the file records the date.
//
// Nothing here runs at build time or in the browser. Re-run by hand when CLDR or Unicode
// publishes a new version, then commit the JSON. Plain Node 18 or later, no dependencies.

import { mkdirSync, writeFileSync } from "node:fs"
import { gunzipSync, inflateRawSync } from "node:zlib"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..")
const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [key, value = "true"] = arg.replace(/^--/, "").split("=")
    return [key, value]
  }),
)

const CLDR_TAG = args.cldr ?? "49.1.0"
const UCD_VERSION = args.ucd ?? "18.0.0"
const SCOWL_VERSION = args.scowl ?? "2020.12.07"
/** Highest SCOWL level taken for the "known one word" list: ordinary words, and names. */
const KNOWN_WORDS_LEVEL = Number(args["known-words"] ?? 70)
const KNOWN_NAMES_LEVEL = Number(args["known-names"] ?? 80)
/** Smallest city (by population) whose name is taken from GeoNames. */
const PLACE_POPULATION = Number(args["place-population"] ?? 50000)
// The local calendar date, not UTC, so the stamp matches the day the script was run.
const TODAY = new Date().toLocaleDateString("en-CA")
const GENERATOR = "scripts/tools/build-emoji-names.mjs"

const only = args.all ? "all" : (args.only ?? "emoji")
const wants = (target) => only === "all" || only === target

async function get(url, as = "text") {
  const response = await fetch(url, { headers: { "user-agent": "data-build-script" } })
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  return as === "json" ? response.json() : response.text()
}

function write(relativePath, data) {
  const file = resolve(ROOT, relativePath)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, `${JSON.stringify(data)}\n`)
  console.log(`wrote ${relativePath}`)
}

const hex = (codePoint) => codePoint.toString(16).toUpperCase().padStart(4, "0")

/* ───────────────────────────────────────────────────────────── 1. emoji names (CLDR) */

async function buildEmojiNames() {
  const base = `https://raw.githubusercontent.com/unicode-org/cldr-json/${CLDR_TAG}/cldr-json`
  const urls = {
    annotations: `${base}/cldr-annotations-full/annotations/en/annotations.json`,
    annotationsDerived: `${base}/cldr-annotations-derived-full/annotationsDerived/en/annotations.json`,
    package: `${base}/cldr-annotations-full/package.json`,
  }
  const [plain, derived, pkg] = await Promise.all([
    get(urls.annotations, "json"),
    get(urls.annotationsDerived, "json"),
    get(urls.package, "json"),
  ])

  const names = {}
  let skipped = 0
  const add = (table) => {
    for (const [key, value] of Object.entries(table)) {
      const name = value?.tts?.[0]
      if (!name) continue
      // The emoji presentation selector is dropped so "❤" and "❤️" find the same name.
      const stripped = key.replace(/\uFE0F/g, "")
      const first = stripped.codePointAt(0) ?? 0
      // Single ASCII characters and the dashes are left out: the checker never names them.
      // Keycap sequences such as "#" plus U+20E3 start with an ASCII character and are kept.
      if ((first < 0x80 && stripped.length === 1) || (first >= 0x2012 && first <= 0x2015)) {
        skipped += 1
        continue
      }
      names[stripped] = name
    }
  }
  add(plain.annotations.annotations)
  add(derived.annotationsDerived.annotations)

  write("lib/data/emoji-names.json", {
    _meta: {
      title: "English short names for emoji and symbols",
      source: "Unicode CLDR, locale en: the tts (short name) annotations in annotations and annotationsDerived",
      cldrVersion: pkg.version,
      cldrJsonReleaseTag: CLDR_TAG,
      sourceRepository: "https://github.com/unicode-org/cldr-json",
      sourceUrls: [urls.annotations, urls.annotationsDerived],
      licence: `Unicode License V3 (SPDX ${pkg.license}), https://www.unicode.org/license.txt`,
      copyright: "Copyright Unicode, Inc. Used under the Unicode License V3.",
      generated: TODAY,
      generator: GENERATOR,
      count: Object.keys(names).length,
      notes: [
        "Keys have U+FE0F (the emoji presentation selector) removed. Remove it from a sequence before looking it up.",
        `${skipped} entries for single ASCII characters and dashes are left out.`,
      ],
    },
    names,
  })
}

/* ──────────────────────────────────────────────── 2. look-alike character names (UCD) */

const COMBINING_BLOCKS = new Set([
  "Combining Diacritical Marks",
  "Combining Diacritical Marks Extended",
  "Combining Diacritical Marks Supplement",
  "Combining Diacritical Marks for Symbols",
  "Combining Half Marks",
])

async function buildLookalikes() {
  const base = `https://www.unicode.org/Public/${UCD_VERSION}/ucd`
  const urls = {
    unicodeData: `${base}/UnicodeData.txt`,
    blocks: `${base}/Blocks.txt`,
    confusables: `https://www.unicode.org/Public/${UCD_VERSION}/security/confusables.txt`,
  }
  const [unicodeData, blocksText, confusablesText] = await Promise.all([get(urls.unicodeData), get(urls.blocks), get(urls.confusables)])

  // Unicode's own table of characters that can be mistaken for others (UTS #39). Kept: single
  // characters whose look-alike is one ASCII letter or digit.
  const confusableWith = new Map()
  for (const line of confusablesText.split("\n")) {
    const match = line.match(/^([0-9A-F]{4,6}) ;\t([0-9A-F]{4}) ;/)
    if (!match) continue
    const target = String.fromCodePoint(parseInt(match[2], 16))
    if (/^[A-Za-z0-9]$/.test(target)) confusableWith.set(parseInt(match[1], 16), target)
  }

  const blocks = blocksText
    .split("\n")
    .map((line) => line.match(/^([0-9A-F]+)\.\.([0-9A-F]+); (.+)$/))
    .filter(Boolean)
    .map((match) => ({ start: parseInt(match[1], 16), end: parseInt(match[2], 16), name: match[3].trim() }))
  const blockOf = (codePoint) => blocks.find((block) => codePoint >= block.start && codePoint <= block.end)?.name ?? ""

  /** Letters and digits the decomposition spells, when it is nothing but those and brackets. */
  const plainFromDecomposition = (field) => {
    if (!field.startsWith("<")) return ""
    const text = field
      .replace(/^<[^>]+>\s*/, "")
      .split(" ")
      .map((value) => String.fromCodePoint(parseInt(value, 16)))
      .join("")
    const letters = text.replace(/[().]/g, "")
    return /^[A-Za-z0-9]{1,2}$/.test(letters) ? letters : ""
  }

  const chars = {}
  const usedBlocks = new Set()
  for (const line of unicodeData.split("\n")) {
    const fields = line.split(";")
    if (fields.length < 6) continue
    const codePoint = parseInt(fields[0], 16)
    const name = fields[1]
    const category = fields[2]
    const decomposition = fields[5]
    const block = blockOf(codePoint)
    let kind = ""
    let plain = ""

    if (block === "Mathematical Alphanumeric Symbols") {
      kind = "math"
      plain = plainFromDecomposition(decomposition)
    } else if (block === "Letterlike Symbols" && decomposition.startsWith("<font>")) {
      plain = plainFromDecomposition(decomposition)
      if (/^[A-Za-z]$/.test(plain)) kind = "letterlike"
    } else if (block === "Enclosed Alphanumerics" && / LATIN (CAPITAL|SMALL) LETTER [A-Z]$/.test(name)) {
      kind = "enclosed"
      plain = plainFromDecomposition(decomposition)
    } else if (block === "Enclosed Alphanumeric Supplement" && / LATIN CAPITAL LETTER [A-Z]$/.test(name)) {
      kind = "enclosed"
      // Negative circled and negative squared letters have no decomposition: read the letter from the name.
      plain = plainFromDecomposition(decomposition) || name.slice(-1)
    } else if (block === "Halfwidth and Fullwidth Forms" && /^FULLWIDTH (LATIN (CAPITAL|SMALL) LETTER [A-Z]|DIGIT [A-Z]+)$/.test(name)) {
      kind = "fullwidth"
      plain = plainFromDecomposition(decomposition)
    } else if (/^LATIN LETTER SMALL CAPITAL [A-Z]$/.test(name)) {
      kind = "smallcap"
      plain = name.slice(-1).toLowerCase()
    } else if (
      /^MODIFIER LETTER (SMALL|CAPITAL) [A-Z]$/.test(name) ||
      /^LATIN SUBSCRIPT SMALL LETTER [A-Z]$/.test(name) ||
      /^SUPERSCRIPT LATIN SMALL LETTER [A-Z]$/.test(name)
    ) {
      kind = "modifier"
      plain = plainFromDecomposition(decomposition)
    } else if (COMBINING_BLOCKS.has(block) && (category === "Mn" || category === "Me")) {
      kind = "combining"
    } else if (/^LATIN SMALL LETTER TURNED [A-Z]$/.test(name)) {
      // The letters upside-down text is made of. The plain letter is read from the name.
      kind = "turned"
      plain = name.slice(-1).toLowerCase()
    } else if ((block === "Greek and Coptic" || block === "Cyrillic") && category.startsWith("L")) {
      // Letters of two other alphabets, so that a word mixing alphabets can be named letter by
      // letter. The plain equivalent is filled only where Unicode lists the letter as confusable
      // with an ASCII letter or digit.
      kind = "homoglyph"
      plain = confusableWith.get(codePoint) ?? ""
    }

    if (!kind) continue
    if (kind !== "combining" && kind !== "homoglyph" && !plain) continue
    chars[hex(codePoint)] = [name, plain, kind]
    usedBlocks.add(block)
  }

  const counts = {}
  for (const [, , kind] of Object.values(chars)) counts[kind] = (counts[kind] ?? 0) + 1

  write("lib/social-post/lookalike-names.json", {
    _meta: {
      title: "Unicode names of look-alike letters and general combining marks",
      source:
        "Unicode Character Database: UnicodeData.txt (names, compatibility decompositions) and Blocks.txt. Unicode Security Mechanisms (UTS #39): confusables.txt.",
      unicodeVersion: UCD_VERSION,
      sourceUrls: [urls.unicodeData, urls.blocks, urls.confusables],
      licence: "Unicode License V3 (SPDX Unicode-3.0), https://www.unicode.org/license.txt",
      copyright: "Copyright Unicode, Inc. Used under the Unicode License V3.",
      generated: TODAY,
      generator: GENERATOR,
      counts,
      notes: [
        "chars: code point in hexadecimal to [Unicode character name, plain equivalent, kind].",
        "The plain equivalent is the letter or digit in the character's compatibility decomposition. Small capitals, turned letters and the negative circled and squared letters have no decomposition, so theirs is read from the character name.",
        "kind homoglyph: every letter of the Greek and Coptic and the Cyrillic blocks. Its plain equivalent is the ASCII letter or digit confusables.txt gives as its look-alike, or empty when it has none.",
        "blocks: [first code point, last code point, block name] for every block a listed character is in.",
      ],
    },
    blocks: blocks.filter((block) => usedBlocks.has(block.name)).map((block) => [block.start, block.end, block.name]),
    chars,
  })
}

/* ───────────────────────────────────────────────────────── 3. hashtag word list (SCOWL) */

/** The files of a .tar.gz, as name to text. Plain tar: 512-byte headers, sizes in octal. */
function untar(buffer, wanted) {
  const files = new Map()
  let offset = 0
  while (offset + 512 <= buffer.length) {
    const header = buffer.subarray(offset, offset + 512)
    const name = header.subarray(0, 100).toString("latin1").replace(/\0.*$/s, "")
    if (!name) break
    const size = parseInt(header.subarray(124, 136).toString("latin1").replace(/\0.*$/s, "").trim() || "0", 8)
    const type = String.fromCharCode(header[156])
    if ((type === "0" || type === "\0") && wanted(name)) {
      // SCOWL's lists are ISO-8859-1.
      files.set(name, buffer.subarray(offset + 512, offset + 512 + size).toString("latin1"))
    }
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

/** The first file in a zip archive, as text. Enough for the one-file archives GeoNames publishes. */
function unzipFirst(buffer) {
  // End of central directory record, then the first central directory entry, then its local header.
  let end = buffer.length - 22
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end -= 1
  if (end < 0) throw new Error("not a zip archive")
  const entry = buffer.readUInt32LE(end + 16)
  if (buffer.readUInt32LE(entry) !== 0x02014b50) throw new Error("zip central directory not found")
  const method = buffer.readUInt16LE(entry + 10)
  const compressedSize = buffer.readUInt32LE(entry + 20)
  const local = buffer.readUInt32LE(entry + 42)
  const dataStart = local + 30 + buffer.readUInt16LE(local + 26) + buffer.readUInt16LE(local + 28)
  const data = buffer.subarray(dataStart, dataStart + compressedSize)
  if (method === 0) return data.toString("utf8")
  if (method === 8) return inflateRawSync(data).toString("utf8")
  throw new Error(`zip compression method ${method} is not supported`)
}

/**
 * Place names from GeoNames: countries, first-level regions (states, provinces) and cities of
 * PLACE_POPULATION people or more. One-word names only, accents removed, five letters or more.
 */
async function placeNames() {
  const base = "https://download.geonames.org/export/dump"
  const urls = { cities: `${base}/cities15000.zip`, countries: `${base}/countryInfo.txt`, regions: `${base}/admin1CodesASCII.txt` }
  const bytes = async (url) => {
    const response = await fetch(url, { headers: { "user-agent": "data-build-script" } })
    if (!response.ok) throw new Error(`${response.status} for ${url}`)
    return Buffer.from(await response.arrayBuffer())
  }
  const [cities, countries, regions] = await Promise.all([bytes(urls.cities), bytes(urls.countries), bytes(urls.regions)])
  const names = new Set()
  const add = (name) => {
    const plain = (name ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    if (/^[a-z]{5,}$/.test(plain)) names.add(plain)
  }
  // cities15000.txt: name, ASCII name and population are columns 2, 3 and 15.
  for (const line of unzipFirst(cities).split("\n")) {
    const fields = line.split("\t")
    if (fields.length > 14 && Number(fields[14]) >= PLACE_POPULATION) {
      add(fields[1])
      add(fields[2])
    }
  }
  // countryInfo.txt: country and capital are columns 5 and 6. Lines starting with # are comments.
  for (const line of countries.toString("utf8").split("\n")) {
    if (line.startsWith("#")) continue
    const fields = line.split("\t")
    if (fields.length > 5) {
      add(fields[4])
      add(fields[5])
    }
  }
  // admin1CodesASCII.txt: name and ASCII name are columns 2 and 3.
  for (const line of regions.toString("utf8").split("\n")) {
    const fields = line.split("\t")
    if (fields.length > 2) {
      add(fields[1])
      add(fields[2])
    }
  }
  return { names: [...names], urls: Object.values(urls) }
}

async function buildWords() {
  const url = `https://downloads.sourceforge.net/project/wordlist/SCOWL/${SCOWL_VERSION}/scowl-${SCOWL_VERSION}.tar.gz`
  const response = await fetch(url, { headers: { "user-agent": "data-build-script" } })
  if (!response.ok) throw new Error(`${response.status} for ${url}`)
  const files = untar(gunzipSync(Buffer.from(await response.arrayBuffer())), (name) => name.includes("/final/"))

  // Lowest SCOWL level each word appears at, per category. Lower case, letters a to z, three or more.
  const levelOf = { words: new Map(), names: new Map() }
  for (const [name, text] of files) {
    const match = name.match(/\/final\/[a-z_0-9]+-(words|upper|proper-names)\.(\d+)$/) ?? name.match(/\/final\/special-(hacker)\.(\d+)$/)
    if (!match) continue
    const level = Number(match[2])
    const target = match[1] === "words" ? levelOf.words : levelOf.names
    for (const line of text.split("\n")) {
      const word = line.trim().toLowerCase()
      if (!/^[a-z]{3,}$/.test(word)) continue
      const current = target.get(word)
      if (current === undefined || level < current) target.set(word, level)
    }
  }
  const pick = (map, low, high) => [...map].filter(([, level]) => level >= low && level <= high).map(([word]) => word)

  const top = pick(levelOf.words, 0, 10).sort()
  const seen = new Set(top)
  const fresh = (words) => {
    const kept = [...new Set(words)].filter((word) => !seen.has(word)).sort()
    for (const word of kept) seen.add(word)
    return kept
  }
  const common = fresh(pick(levelOf.words, 11, 20))
  const more = fresh(pick(levelOf.words, 21, 35))
  // Everything else the checker should recognise as one word: rarer words, and proper names and
  // upper-case words (places, people, brands), which the three tiers above leave out.
  const known = fresh([...pick(levelOf.words, 36, KNOWN_WORDS_LEVEL), ...pick(levelOf.names, 0, KNOWN_NAMES_LEVEL)])
  // Place names SCOWL does not have. Kept apart so the file shows where each word came from.
  const geonames = await placeNames()
  const places = fresh(geonames.names)

  write("lib/social-post/hashtag-words.json", {
    _meta: {
      title: "English words, names and place names for judging one-case hashtags",
      source: `SCOWL (Spell Checker Oriented Word Lists) ${SCOWL_VERSION}, the lists in its final/ directory, all spelling variants. Place names: the GeoNames geographical database, as downloaded on ${TODAY}.`,
      sourceUrls: [url, "http://wordlist.aspell.net/", ...geonames.urls, "https://www.geonames.org/"],
      notices: [
        "Place names (the places list) are from GeoNames, https://www.geonames.org/, licensed under a Creative Commons Attribution 4.0 License, https://creativecommons.org/licenses/by/4.0/. Changes made: one-word names only, accents removed, lower case, names already in the SCOWL lists left out. The data is provided as is, without warranty.",
        "The collective work is Copyright 2000-2018 by Kevin Atkinson as well as any of the copyrights mentioned below: Copyright 2000-2018 by Kevin Atkinson. Permission to use, copy, modify, distribute and sell these word lists, the associated scripts, the output created from the scripts, and its documentation for any purpose is hereby granted without fee, provided that the above copyright notice appears in all copies and that both that copyright notice and this permission notice appear in supporting documentation. Kevin Atkinson makes no representations about the suitability of this array for any purpose. It is provided \"as is\" without express or implied warranty.",
        "The lists draw on other sources, each named with its terms in the Copyright file of the SCOWL archive (Moby Words II, Brian Kelk's UK English Wordlist, 12Dicts, ENABLE, the 1990 US Census name lists, UKACD, VarCon, the Unofficial Jargon File Word Lists and others), with inflections added from a database built with WordNet. WordNet 1.6 Copyright 1997 by Princeton University. All rights reserved. The UK Advanced Cryptics Dictionary is Copyright (c) J Ross Beresford 1993-1999. All Rights Reserved.",
        `The full notices are in the file Copyright inside ${url}`,
      ],
      generated: TODAY,
      generator: GENERATOR,
      counts: { top: top.length, common: common.length, more: more.length, known: known.length, places: places.length },
      notes: [
        "top: the words category at level 10, the most common words. common: level 20. more: level 35. Each tier leaves out words already in an earlier one.",
        `known: the words category from level 40 to level ${KNOWN_WORDS_LEVEL}, and the upper, proper-names and special-hacker categories up to level ${KNOWN_NAMES_LEVEL}, that are not in the tiers. It is used only to recognise a hashtag as one word, name, place or brand, never as a piece of a split.`,
        `places: GeoNames countries, capitals, first-level regions and cities of ${PLACE_POPULATION.toLocaleString("en-GB")} people or more, one-word names of five letters or more, that are not in the lists above. Used the same way as known.`,
        "Lower case, letters a to z only, three letters or more. Each list is one string of words separated by spaces.",
      ],
    },
    top: top.join(" "),
    common: common.join(" "),
    more: more.join(" "),
    known: known.join(" "),
    places: places.join(" "),
  })
}

if (wants("emoji")) await buildEmojiNames()
if (wants("lookalikes")) await buildLookalikes()
if (wants("words")) await buildWords()
