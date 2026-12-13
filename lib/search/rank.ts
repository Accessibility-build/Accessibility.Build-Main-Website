// Ranking for the site search dialog. Pure functions with no browser or server APIs, so the
// same code runs in the dialog and in a plain Node check.
//
// How a query is matched:
//   - The query is split into words. Every word has to match the page somewhere (title, extra
//     keywords, path or description). If no page matches every word, pages that match most of
//     them are returned instead, so a long question still finds something.
//   - A word matches a page word that is the same, the same after dropping a plural ending
//     ("forms" and "form"), or that starts with it ("contr" finds "contrast"). It never matches
//     the middle of a word, so "form" does not find "information".
//   - Where it matches decides the score: title first, then keywords, then the path, then the
//     description. Short titles made mostly of the query, hub pages, the most used tools and a
//     page whose address is the query ("tools" for /tools) get a little extra.

import { SEARCH_SECTIONS, type SearchEntry, type SearchSection } from "./types"

const FIELD_SCORES = {
  title: { exact: 12, stem: 11, prefix: 8 },
  keywords: { exact: 7, stem: 6.5, prefix: 5 },
  path: { exact: 6, stem: 5.5, prefix: 4 },
  description: { exact: 3, stem: 2.5, prefix: 2 },
} as const

const STOPWORDS = new Set(
  "a an and are as at be by can do does for from how i in is it my of on or our the to what when where which why with you your".split(" "),
)

/** British and shorthand spellings folded into the ones the page titles use. */
const SPELLINGS: Record<string, string> = {
  colour: "color",
  colours: "colors",
  coloured: "colored",
  analyser: "analyzer",
  analysers: "analyzers",
  organisation: "organization",
  organisations: "organizations",
  behaviour: "behavior",
  licence: "license",
  licences: "licenses",
  centre: "center",
  catalogue: "catalog",
  programme: "program",
  a11y: "accessibility",
}

export function tokenize(text: string): string[] {
  const normalised = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    // "/wcag/1-4-3" and "1-4-3" mean success criterion 1.4.3.
    .replace(/\b(\d)-(\d{1,2})-(\d{1,2})\b/g, "$1.$2.$3")
  const tokens = normalised.match(/\d+(?:\.\d+)+|[a-z0-9]+/g) ?? []
  return tokens.map((token) => SPELLINGS[token] ?? token)
}

/** Drops a plural ending. Deliberately light: it only has to bring "forms" and "form" together. */
export function stem(token: string): string {
  if (token.length <= 3 || /\d/.test(token)) return token
  if (token.endsWith("ies")) return `${token.slice(0, -3)}y`
  if (/(ss|us|is)$/.test(token)) return token
  if (/(ches|shes|xes|sses|zes)$/.test(token)) return token.slice(0, -2)
  if (token.endsWith("s")) return token.slice(0, -1)
  return token
}

interface Field {
  tokens: string[]
  stems: string[]
}

export interface PreparedEntry {
  entry: SearchEntry
  title: Field
  keywords: Field
  path: Field
  description: Field
  /** The title's words joined by single spaces, for whole-phrase matches. */
  titleText: string
}

function field(text: string): Field {
  const tokens = tokenize(text)
  return { tokens, stems: tokens.map(stem) }
}

/** Tokenises every entry once, when the index arrives, so each keystroke only compares words. */
export function prepareEntries(entries: SearchEntry[]): PreparedEntry[] {
  return entries.map((entry) => {
    const title = field(entry.t)
    return {
      entry,
      title,
      keywords: field(entry.k ?? ""),
      path: field(entry.p),
      description: field(entry.d),
      titleText: title.tokens.join(" "),
    }
  })
}

type MatchKind = "exact" | "stem" | "prefix"

function matchField(target: Field, term: string, termStem: string): MatchKind | null {
  let best: MatchKind | null = null
  for (let i = 0; i < target.tokens.length; i++) {
    const token = target.tokens[i]
    if (token === term) return "exact"
    if (target.stems[i] === termStem) best = "stem"
    else if (!best && term.length >= 2 && token.startsWith(term)) best = "prefix"
  }
  return best
}

export interface SearchHit {
  entry: SearchEntry
  score: number
}

/** The words of a query that are worth matching. Stopwords go unless the query is only stopwords. */
export function queryTerms(query: string): string[] {
  const all = [...new Set(tokenize(query))]
  const useful = all.filter((term) => !STOPWORDS.has(term))
  return useful.length ? useful : all
}

function scoreEntry(prepared: PreparedEntry, terms: string[], stems: string[], phrase: string): { score: number; matched: number } {
  let score = 0
  let matched = 0
  let inTitle = 0
  for (let i = 0; i < terms.length; i++) {
    const term = terms[i]
    const termStem = stems[i]
    let best = 0
    const titleMatch = matchField(prepared.title, term, termStem)
    if (titleMatch) {
      best = FIELD_SCORES.title[titleMatch]
      inTitle++
    }
    if (best < FIELD_SCORES.keywords.exact) {
      const keywordMatch = matchField(prepared.keywords, term, termStem)
      if (keywordMatch) best = Math.max(best, FIELD_SCORES.keywords[keywordMatch])
    }
    if (best < FIELD_SCORES.path.exact) {
      const pathMatch = matchField(prepared.path, term, termStem)
      if (pathMatch) best = Math.max(best, FIELD_SCORES.path[pathMatch])
    }
    if (best < FIELD_SCORES.description.exact) {
      const descriptionMatch = matchField(prepared.description, term, termStem)
      if (descriptionMatch) best = Math.max(best, FIELD_SCORES.description[descriptionMatch])
    }
    if (best > 0) {
      matched++
      score += best
    }
  }
  if (!matched) return { score: 0, matched: 0 }

  if (inTitle) {
    // A title that is mostly the query beats a long title that merely contains it.
    score += 6 * Math.min(1, inTitle / Math.max(prepared.title.tokens.length, 1))
    if (terms.length > 1 && prepared.titleText.includes(phrase)) score += 6
    if (prepared.title.tokens[0] === terms[0] || prepared.title.stems[0] === stems[0]) score += 1
    score += prepared.entry.b ?? 0
  }
  // The query is the page's own address: "tools" for /tools, "pricing" for /pricing.
  const pathTokens = prepared.path
  if (
    pathTokens.tokens.length === terms.length &&
    terms.every((term, i) => pathTokens.tokens[i] === term || pathTokens.stems[i] === stems[i])
  ) {
    score += 8
  }
  return { score, matched }
}

function pathDepth(pathname: string): number {
  return pathname.split("/").length
}

/**
 * Every page that matches the query, best first. Ties keep a stable order: the earlier section,
 * a parent page before its children, the shorter title, then the path.
 */
export function rankEntries(prepared: PreparedEntry[], query: string): SearchHit[] {
  const terms = queryTerms(query)
  if (!terms.length) return []
  const stems = terms.map(stem)
  const phrase = terms.join(" ")

  const scored: { hit: SearchHit; matched: number }[] = []
  let mostMatched = 0
  for (const item of prepared) {
    const { score, matched } = scoreEntry(item, terms, stems, phrase)
    if (!matched) continue
    if (matched > mostMatched) mostMatched = matched
    scored.push({ hit: { entry: item.entry, score }, matched })
  }
  // Every word if any page has them all; otherwise the pages with the most words, as long as
  // that is at least half of them.
  const needed = mostMatched === terms.length ? terms.length : Math.max(mostMatched, Math.ceil(terms.length / 2))
  return scored
    .filter((item) => item.matched >= needed)
    .map((item) => item.hit)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.entry.s - b.entry.s ||
        pathDepth(a.entry.p) - pathDepth(b.entry.p) ||
        a.entry.t.length - b.entry.t.length ||
        a.entry.p.localeCompare(b.entry.p),
    )
}

export interface SearchGroup {
  section: SearchSection
  hits: SearchHit[]
}

export interface GroupedResults {
  groups: SearchGroup[]
  /** Results shown, across all groups. */
  shown: number
  /** Results that matched, including the ones not shown. */
  total: number
}

/**
 * The best hits grouped by section. Groups are ordered by their best hit, and no section takes
 * more than `perSection` places, so 87 WCAG pages cannot push every tool and guide off the list.
 */
export function groupHits(hits: SearchHit[], { limit = 24, perSection = 6 }: { limit?: number; perSection?: number } = {}): GroupedResults {
  const bySection = new Map<number, SearchHit[]>()
  let shown = 0
  for (const hit of hits) {
    if (shown >= limit) break
    const list = bySection.get(hit.entry.s) ?? []
    if (list.length >= perSection) continue
    list.push(hit)
    bySection.set(hit.entry.s, list)
    shown++
  }
  // Map keeps insertion order, and hits arrive best first, so groups are already in order of
  // their best hit.
  const groups = [...bySection.entries()].map(([section, list]) => ({
    section: SEARCH_SECTIONS[section] ?? SEARCH_SECTIONS[SEARCH_SECTIONS.length - 1],
    hits: list,
  }))
  return { groups, shown, total: hits.length }
}
