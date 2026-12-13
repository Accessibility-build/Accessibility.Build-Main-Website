// Shapes shared by the site search: the index builder (server), the static route that serves
// the index, and the dialog that reads it (browser). No imports, so it is safe on both sides.

/** Where the dialog fetches the index from. Served by app/search-index.json/route.ts. */
export const SEARCH_INDEX_URL = "/search-index.json"

/** Result groups, in the order they appear when two groups tie. */
export const SEARCH_SECTIONS = [
  "Tools",
  "Guides and patterns",
  "WCAG",
  "Checklists and references",
  "Research and law",
  "Blog",
  "Services",
  "Products",
  "About and policies",
] as const

export type SearchSection = (typeof SEARCH_SECTIONS)[number]

/** One page in the index. Keys are single letters because every page repeats them. */
export interface SearchEntry {
  /** Path, for example "/guides/accessible-forms". */
  p: string
  /** Title shown in the results. */
  t: string
  /** One-line description shown under the title. */
  d: string
  /** Index into SEARCH_SECTIONS. */
  s: number
  /** Extra words to match that are in neither the title nor the description. */
  k?: string
  /** Ranking boost for hub pages and the most used tools. */
  b?: number
}

export interface SearchIndex {
  version: 1
  /** When the page list behind the index was generated. */
  generatedAt: string
  entries: SearchEntry[]
}
