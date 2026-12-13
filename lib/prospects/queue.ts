// The prospects queue: which filters exist, how they are written to and read
// from the URL, the named presets, and the previous and next maths for the
// detail screen. Pure and client-safe. The SQL for the same filters is in
// queue-sql.ts.

import { PROSPECT_STATUS_VALUES, PROSPECT_TIER_VALUES } from "./pipeline"

export const PROSPECT_PAGE_SIZE = 50
export const PROSPECTS_PATH = "/admin/prospects"

export const PROSPECT_VIEWS = ["all", "ready", "inbound-open", "follow-up"] as const
export type ProspectView = (typeof PROSPECT_VIEWS)[number]

export const PROSPECT_SORTS = [
  "score-desc",
  "score-asc",
  "updated-desc",
  "newest",
  "company-asc",
  "scanned-desc",
  "sent-asc",
] as const
export type ProspectSort = (typeof PROSPECT_SORTS)[number]

export const PROSPECT_SORT_LABELS: Record<ProspectSort, string> = {
  "score-desc": "Score, highest first",
  "score-asc": "Score, lowest first",
  "updated-desc": "Last updated, newest first",
  newest: "Date added, newest first",
  "company-asc": "Company, A to Z",
  "scanned-desc": "Most recently scanned",
  "sent-asc": "Sent date, oldest first",
}

export const PROSPECT_ADDED = ["any", "24h", "7d", "30d"] as const
export type ProspectAdded = (typeof PROSPECT_ADDED)[number]

export const PROSPECT_ADDED_LABELS: Record<ProspectAdded, string> = {
  any: "Any time",
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
}

export const PROSPECT_ADDED_HOURS: Record<Exclude<ProspectAdded, "any">, number> = {
  "24h": 24,
  "7d": 24 * 7,
  "30d": 24 * 30,
}

export const PROSPECT_CAUTION = ["any", "none", "only"] as const
export type ProspectCaution = (typeof PROSPECT_CAUTION)[number]

export const PROSPECT_CAUTION_LABELS: Record<ProspectCaution, string> = {
  any: "With or without",
  none: "No caution note",
  only: "Has a caution note",
}

/** "none" selects rows where the column is empty. */
export const NONE_VALUE = "none"
export const ALL_VALUE = "all"

export type ProspectFilters = {
  view: ProspectView
  /** "all", "none" (untiered) or a tier. */
  tier: string
  /** "all" or a status. */
  status: string
  /** "all", "none" (not recorded) or a country code exactly as stored. */
  country: string
  /** Text the sector must contain. */
  sector: string
  /** Text the company, website or email address must contain. */
  q: string
  minScore: number | null
  maxScore: number | null
  added: ProspectAdded
  caution: ProspectCaution
  sort: ProspectSort
  /** 1-based. */
  page: number
}

type FixedField = "tier" | "status" | "caution"

export type ProspectPreset = {
  id: Exclude<ProspectView, "all">
  label: string
  /** What the preset selects, in words. */
  description: string
  /** Filters the preset decides for itself, so the form hides them. */
  fixes: readonly FixedField[]
  defaultSort: ProspectSort
}

/**
 * The named queues. What each one selects:
 *  - ready: tier send-now, status new, no caution note.
 *  - inbound-open: tier inbound with status new, plus any prospect whose inbound
 *    enquiry flag is still up. A prospect that was already in the list (any
 *    other tier or status) and has written in is listed first.
 *  - follow-up: status sent, and the follow-up date (7 days after the send unless
 *    it was pushed back) has arrived.
 */
export const PROSPECT_PRESETS: readonly ProspectPreset[] = [
  {
    id: "ready",
    label: "Ready to send",
    description: "Tier send now, status new, no caution note.",
    fixes: ["tier", "status", "caution"],
    defaultSort: "score-desc",
  },
  {
    id: "inbound-open",
    label: "Inbound, not answered",
    description: "Inbound leads with status new, and any existing prospect with a new enquiry.",
    fixes: ["tier", "status"],
    defaultSort: "updated-desc",
  },
  {
    id: "follow-up",
    label: "Sent, no reply after 7 days",
    description: "Status sent, with the follow-up date reached.",
    fixes: ["status"],
    defaultSort: "sent-asc",
  },
]

/** The filter values a preset stands for, where they can be written as ordinary filters. */
export const READY_PRESET_FILTER = { tier: "send-now", status: "new", caution: "none" } as const

/** How long a prospect counts as newly added, in hours: the "Added in the last 24 hours" panel and the New badge. */
export const RECENT_HOURS = 24

export function presetFor(view: ProspectView): ProspectPreset | null {
  return PROSPECT_PRESETS.find((preset) => preset.id === view) ?? null
}

export function viewLabel(view: ProspectView): string {
  return presetFor(view)?.label ?? "All prospects"
}

export function defaultSortFor(view: ProspectView): ProspectSort {
  return presetFor(view)?.defaultSort ?? "score-desc"
}

export function fixedFields(view: ProspectView): readonly FixedField[] {
  return presetFor(view)?.fixes ?? []
}

export function defaultFilters(view: ProspectView = "all"): ProspectFilters {
  return {
    view,
    tier: ALL_VALUE,
    status: ALL_VALUE,
    country: ALL_VALUE,
    sector: "",
    q: "",
    minScore: null,
    maxScore: null,
    added: "any",
    caution: "any",
    sort: defaultSortFor(view),
    page: 1,
  }
}

/** The filters behind "added in the last 24 hours", so a link from that panel opens the same queue. */
export const RECENT_ARRIVALS_FILTERS: ProspectFilters = { ...defaultFilters("all"), added: "24h" }

export type QueryInput = URLSearchParams | Record<string, string | string[] | undefined>

function reader(input: QueryInput): (key: string) => string {
  if (input instanceof URLSearchParams) return (key) => (input.get(key) ?? "").trim()
  return (key) => {
    const value = input[key]
    return (Array.isArray(value) ? (value[0] ?? "") : (value ?? "")).trim()
  }
}

function oneOf<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

function score(value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null
  return Math.min(100, Number.parseInt(value, 10))
}

/**
 * Reads filters from a query string. Anything unknown falls back to the
 * default, so a mistyped or stale link still opens a list. Filters a preset
 * fixes are dropped, which keeps one canonical URL per view.
 */
export function parseProspectFilters(input: QueryInput): ProspectFilters {
  const get = reader(input)
  const view = oneOf(get("view"), PROSPECT_VIEWS, "all")
  const filters = defaultFilters(view)
  const fixed = fixedFields(view)

  if (!fixed.includes("tier")) {
    filters.tier = oneOf<string>(get("tier"), [NONE_VALUE, ...PROSPECT_TIER_VALUES], ALL_VALUE)
  }
  if (!fixed.includes("status")) {
    filters.status = oneOf<string>(get("status"), PROSPECT_STATUS_VALUES, ALL_VALUE)
  }
  if (!fixed.includes("caution")) {
    filters.caution = oneOf(get("caution"), PROSPECT_CAUTION, "any")
  }

  const country = get("country").slice(0, 40)
  filters.country = country && country !== ALL_VALUE ? country : ALL_VALUE
  filters.sector = get("sector").slice(0, 100)
  filters.q = get("q").slice(0, 100)

  let min = score(get("min"))
  let max = score(get("max"))
  if (min !== null && max !== null && min > max) [min, max] = [max, min]
  // A floor of 0 or a ceiling of 100 selects everything, so it is not a filter.
  filters.minScore = min !== null && min > 0 ? min : null
  filters.maxScore = max !== null && max < 100 ? max : null

  filters.added = oneOf(get("added"), PROSPECT_ADDED, "any")
  filters.sort = oneOf(get("sort"), PROSPECT_SORTS, defaultSortFor(view))

  const page = get("page")
  filters.page = /^\d{1,5}$/.test(page) ? Math.max(1, Number.parseInt(page, 10)) : 1

  return filters
}

/**
 * The query string for a set of filters, without the leading "?". Defaults are
 * left out, so the plain list is just /admin/prospects. `page: null` leaves the
 * page out, which is what a link to a prospect wants.
 */
export function prospectQueryString(filters: ProspectFilters, options: { page?: number | null } = {}): string {
  const params = new URLSearchParams()
  const fixed = fixedFields(filters.view)

  if (filters.view !== "all") params.set("view", filters.view)
  if (!fixed.includes("tier") && filters.tier !== ALL_VALUE) params.set("tier", filters.tier)
  if (!fixed.includes("status") && filters.status !== ALL_VALUE) params.set("status", filters.status)
  if (filters.country !== ALL_VALUE) params.set("country", filters.country)
  if (filters.sector) params.set("sector", filters.sector)
  if (filters.q) params.set("q", filters.q)
  if (filters.minScore !== null) params.set("min", String(filters.minScore))
  if (filters.maxScore !== null) params.set("max", String(filters.maxScore))
  if (filters.added !== "any") params.set("added", filters.added)
  if (!fixed.includes("caution") && filters.caution !== "any") params.set("caution", filters.caution)
  if (filters.sort !== defaultSortFor(filters.view)) params.set("sort", filters.sort)

  const page = options.page === undefined ? filters.page : options.page
  if (page !== null && page > 1) params.set("page", String(page))

  return params.toString()
}

export function prospectListHref(filters: ProspectFilters, options: { page?: number | null } = {}): string {
  const query = prospectQueryString(filters, options)
  return query ? `${PROSPECTS_PATH}?${query}` : PROSPECTS_PATH
}

/**
 * A link to one prospect that remembers the queue it was opened from. `index`
 * is where the prospect sat in that queue (0-based); it is only used when the
 * prospect has since left the queue, to keep previous and next in place.
 */
export function prospectDetailHref(id: string, filters: ProspectFilters, index?: number | null): string {
  const params = new URLSearchParams(prospectQueryString(filters, { page: null }))
  if (typeof index === "number" && index >= 0) params.set("i", String(index))
  const query = params.toString()
  return query ? `${PROSPECTS_PATH}/${id}?${query}` : `${PROSPECTS_PATH}/${id}`
}

/** Reads the `i` hint written by prospectDetailHref. */
export function parseQueueHint(input: QueryInput): number | null {
  const value = reader(input)("i")
  return /^\d{1,6}$/.test(value) ? Number.parseInt(value, 10) : null
}

/** True when any filter narrows the view beyond its preset. */
export function hasExtraFilters(filters: ProspectFilters): boolean {
  const base = defaultFilters(filters.view)
  return (
    filters.tier !== base.tier ||
    filters.status !== base.status ||
    filters.country !== base.country ||
    filters.sector !== "" ||
    filters.q !== "" ||
    filters.minScore !== null ||
    filters.maxScore !== null ||
    filters.added !== "any" ||
    filters.caution !== base.caution
  )
}

export function pageCount(total: number, pageSize = PROSPECT_PAGE_SIZE): number {
  return Math.max(1, Math.ceil(Math.max(0, total) / pageSize))
}

/** The 1-based page that holds a 0-based position. */
export function pageForIndex(index: number, pageSize = PROSPECT_PAGE_SIZE): number {
  return Math.floor(Math.max(0, index) / pageSize) + 1
}

export type QueuePosition = {
  /** False when the prospect is not (or no longer) in the queue. */
  inQueue: boolean
  /** 0-based position of the prospect, or of the gap it left. */
  index: number
  total: number
  prevId: string | null
  prevIndex: number | null
  nextId: string | null
  nextIndex: number | null
}

/**
 * Where a prospect sits in an ordered queue and what is on either side.
 *
 * A prospect leaves "Ready to send" the moment it is sent. When that happens
 * the hint (its old position) stands in: the prospect that moved up into the
 * gap is "next" and the one before the gap is "previous", so working down the
 * queue never loses its place.
 */
export function queuePosition(ids: readonly string[], id: string, hint?: number | null): QueuePosition {
  const total = ids.length
  const found = ids.indexOf(id)

  if (found >= 0) {
    return {
      inQueue: true,
      index: found,
      total,
      prevId: found > 0 ? ids[found - 1] : null,
      prevIndex: found > 0 ? found - 1 : null,
      nextId: found < total - 1 ? ids[found + 1] : null,
      nextIndex: found < total - 1 ? found + 1 : null,
    }
  }

  const gap = Math.min(Math.max(0, hint ?? 0), total)
  return {
    inQueue: false,
    index: gap,
    total,
    prevId: gap > 0 ? ids[gap - 1] : null,
    prevIndex: gap > 0 ? gap - 1 : null,
    nextId: gap < total ? ids[gap] : null,
    nextIndex: gap < total ? gap : null,
  }
}

/** "12 of 209", or what to say when the prospect has left the queue. */
export function queuePositionLabel(position: QueuePosition): string {
  if (position.inQueue) return `${position.index + 1} of ${position.total}`
  if (position.total === 0) return "Not in this queue, which is now empty"
  return `Not in this queue, ${position.total} left`
}
