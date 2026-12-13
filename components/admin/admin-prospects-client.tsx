"use client"

import { useId, useState, useTransition, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, Filter, Info, Sparkles } from "lucide-react"
import {
  FOCUSABLE_HEADING,
  FollowUpDueBadge,
  InboundOpenBadge,
  LINK_FOCUS,
  MUTED_TEXT,
  NewBadge,
  SELECT_CLASSES,
  STATUS_LABELS,
  StatusBadge,
  TIER_LABELS,
  TierBadge,
  formatDay,
  isPlainClick,
  markHeadingFocus,
  queueName,
  useHeadingFocus,
} from "@/components/admin/prospect-ui"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { ProspectArrival, ProspectCounts, ProspectListRow } from "@/lib/prospects/queries"
import {
  ALL_VALUE,
  NONE_VALUE,
  PROSPECTS_PATH,
  PROSPECT_ADDED,
  PROSPECT_ADDED_LABELS,
  PROSPECT_CAUTION,
  PROSPECT_CAUTION_LABELS,
  PROSPECT_PRESETS,
  PROSPECT_SORTS,
  PROSPECT_SORT_LABELS,
  RECENT_ARRIVALS_FILTERS,
  RECENT_HOURS,
  defaultFilters,
  fixedFields,
  hasExtraFilters,
  pageCount,
  parseProspectFilters,
  presetFor,
  prospectDetailHref,
  prospectListHref,
  prospectQueryString,
  type ProspectFilters,
  type ProspectView,
} from "@/lib/prospects/queue"
import { cn } from "@/lib/utils"

// The prospects queue. The server reads the filters from the query string,
// filters, sorts and pages in the database, and passes one page here. This
// component only draws it and turns the filter form into a new query string.

export type ProspectsListData = {
  rows: ProspectListRow[]
  total: number
  pageSize: number
  counts: ProspectCounts
  countries: string[]
  arrivals: ProspectArrival[]
  /** The daily outreach limit in force. */
  cap: number
  /** ISO time the page was read, so "new" and "due" agree between the server and the browser. */
  now: string
}

const REGION_FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950"

/** The form's values, as text, exactly as the query string carries them. */
type Draft = {
  q: string
  tier: string
  status: string
  country: string
  sector: string
  min: string
  max: string
  added: string
  caution: string
  sort: string
}

function toDraft(filters: ProspectFilters): Draft {
  return {
    q: filters.q,
    tier: filters.tier,
    status: filters.status,
    country: filters.country,
    sector: filters.sector,
    min: filters.minScore === null ? "" : String(filters.minScore),
    max: filters.maxScore === null ? "" : String(filters.maxScore),
    added: filters.added,
    caution: filters.caution,
    sort: filters.sort,
  }
}

/** Reads the form through the same parser as the URL, so the form can never produce a filter the server would not. */
function draftToFilters(view: ProspectView, draft: Draft): ProspectFilters {
  const params = new URLSearchParams()
  if (view !== "all") params.set("view", view)
  for (const [key, value] of Object.entries(draft)) {
    if (value.trim()) params.set(key, value.trim())
  }
  return { ...parseProspectFilters(params), page: 1 }
}

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`

export function AdminProspectsClient({
  filters,
  data,
  loadError,
}: {
  filters: ProspectFilters
  data: ProspectsListData | null
  loadError: string | null
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const uid = useId()
  const fieldId = (name: string) => `${uid}-${name}`

  const queryKey = prospectQueryString(filters)
  const resultsRef = useHeadingFocus<HTMLHeadingElement>("results", queryKey)

  // The form follows the URL: when a link or the back button changes the query, the fields change with it.
  const [draft, setDraft] = useState<Draft>(() => toDraft(filters))
  const [draftKey, setDraftKey] = useState(queryKey)
  if (draftKey !== queryKey) {
    setDraftKey(queryKey)
    setDraft(toDraft(filters))
  }

  const update = (key: keyof Draft) => (event: { target: { value: string } }) => {
    const value = event.target.value
    setDraft((previous) => ({ ...previous, [key]: value }))
  }

  const navigate = (href: string) => {
    startTransition(() => {
      router.push(href, { scroll: false })
    })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return
    navigate(prospectListHref(draftToFilters(filters.view, draft)))
  }

  const fixed = fixedFields(filters.view)
  const preset = presetFor(filters.view)
  const name = queueName(filters)
  const extraFilters = hasExtraFilters(filters)
  const clearHref = prospectListHref(defaultFilters(filters.view))

  const counts = data?.counts ?? null
  const nowMs = data ? Date.parse(data.now) : 0
  const today = data ? data.now.slice(0, 10) : ""
  const newSince = nowMs - RECENT_HOURS * 3_600_000

  const total = data?.total ?? 0
  const pageSize = data?.pageSize ?? 1
  const pages = pageCount(total, pageSize)
  const from = total === 0 ? 0 : (filters.page - 1) * pageSize + 1
  const to = Math.min(total, filters.page * pageSize)
  const pastEnd = total > 0 && filters.page > pages

  const queues: Array<{ view: ProspectView; label: string; description: string; count: number | null }> = [
    ...PROSPECT_PRESETS.map((entry) => ({
      view: entry.id,
      label: entry.label,
      description: entry.description,
      count: counts
        ? entry.id === "ready"
          ? counts.ready
          : entry.id === "inbound-open"
            ? counts.inboundOpen
            : counts.followUp
        : null,
    })),
    { view: "all", label: "All prospects", description: "Every prospect, inbound and outbound.", count: counts?.total ?? null },
  ]

  const countryOptions = data ? [...data.countries] : []
  if (filters.country !== ALL_VALUE && filters.country !== NONE_VALUE && !countryOptions.includes(filters.country)) {
    countryOptions.push(filters.country)
  }

  const statusLine = pending
    ? "Loading the list."
    : total === 0
      ? "No prospects in this list."
      : pastEnd
        ? `This page is past the end of the list, which has ${plural(total, "prospect", "prospects")}.`
        : `Showing ${from.toLocaleString("en-GB")} to ${to.toLocaleString("en-GB")} of ${plural(total, "prospect", "prospects")}.`

  const markResults = (event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) => {
    if (isPlainClick(event)) markHeadingFocus("results")
  }

  const arrivalsCount = counts?.addedInDay ?? 0

  return (
    <div className="space-y-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase text-teal-700 dark:text-teal-300">Outreach</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950 dark:text-white">Prospects</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
          Inbound leads and researched outreach prospects, each with a drafted email. Open a prospect to read its
          finding, edit the draft and send it from its page. Every send is checked against the unsubscribe list, the
          caution note and the daily limit{data ? ` of ${data.cap} emails` : ""}.
        </p>
      </header>

      {loadError ? (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-50"
        >
          <p>
            <strong>Prospects could not be loaded.</strong> {loadError}
          </p>
        </div>
      ) : null}

      <nav aria-labelledby={fieldId("queues")}>
        <h2 id={fieldId("queues")} className="text-lg font-semibold">
          Queues
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {queues.map((queue) => {
            const current = filters.view === queue.view && !extraFilters
            return (
              <li key={queue.view}>
                <Link
                  href={prospectListHref(defaultFilters(queue.view))}
                  scroll={false}
                  aria-current={current ? "page" : undefined}
                  onClick={markResults}
                  className={cn(
                    "flex h-full flex-col rounded-md border bg-white p-4 dark:bg-slate-900",
                    current
                      ? "border-2 border-teal-700 dark:border-teal-300"
                      : "border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800",
                    LINK_FOCUS,
                  )}
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold underline underline-offset-4">{queue.label}</span>
                    {queue.count !== null ? (
                      <span className="text-2xl font-semibold tabular-nums">
                        <span className="sr-only">, </span>
                        {queue.count.toLocaleString("en-GB")}
                      </span>
                    ) : null}
                  </span>
                  <span className={cn("mt-1 text-sm", MUTED_TEXT)}>{queue.description}</span>
                  {current ? (
                    <span className="mt-2 text-xs font-semibold text-teal-800 dark:text-teal-200">Showing now</span>
                  ) : null}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {counts && data ? (
        <section aria-labelledby={fieldId("summary")}>
          <h2 id={fieldId("summary")} className="sr-only">
            Pipeline summary
          </h2>
          <dl className="grid overflow-hidden rounded-md border border-slate-200 bg-white sm:grid-cols-2 xl:grid-cols-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="border-b border-slate-200 p-5 sm:border-r xl:border-b-0 dark:border-slate-800">
              <dt className={cn("text-sm", MUTED_TEXT)}>Total prospects</dt>
              <dd className="mt-2">
                <span className="block text-2xl font-semibold">{counts.total.toLocaleString("en-GB")}</span>
                <span className={cn("mt-1 block text-xs", MUTED_TEXT)}>
                  {counts.withAddress.toLocaleString("en-GB")} with a published address,{" "}
                  {(counts.total - counts.withAddress).toLocaleString("en-GB")} for LinkedIn
                </span>
              </dd>
            </div>
            <div className="border-b border-slate-200 p-5 xl:border-b-0 xl:border-r dark:border-slate-800">
              <dt className={cn("text-sm", MUTED_TEXT)}>Added in the last 24 hours</dt>
              <dd className="mt-2 text-2xl font-semibold">{counts.addedInDay.toLocaleString("en-GB")}</dd>
            </div>
            <div className="border-b border-slate-200 p-5 sm:border-r xl:border-b-0 dark:border-slate-800">
              <dt className={cn("text-sm", MUTED_TEXT)}>Sent in the last 24 hours</dt>
              <dd className="mt-2">
                <span className="block text-2xl font-semibold">
                  {counts.sentInWindow.toLocaleString("en-GB")} of {data.cap}
                </span>
                <span className={cn("mt-1 block text-xs", MUTED_TEXT)}>
                  Daily outreach limit. Prospects marked Sent by hand do not count.
                </span>
              </dd>
            </div>
            <div className="p-5">
              <dt className={cn("text-sm", MUTED_TEXT)}>By status</dt>
              <dd className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {Object.entries(STATUS_LABELS).map(([key, label]) => (
                  <span key={key}>
                    <span className="font-semibold">{(counts.byStatus[key] ?? 0).toLocaleString("en-GB")}</span>{" "}
                    <span className={MUTED_TEXT}>{label.toLowerCase()}</span>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </section>
      ) : null}

      {data ? (
        // The daily routine adds a few prospects each evening. They are worth acting on first, so they
        // get their own panel rather than waiting for somebody to set the "added" filter.
        <section
          aria-labelledby={fieldId("arrivals")}
          className="overflow-hidden rounded-md border-2 border-teal-700 bg-white dark:border-teal-500 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-teal-800 px-5 py-3 text-white dark:bg-teal-900">
            <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 id={fieldId("arrivals")} className="text-base font-semibold">
              Added in the last 24 hours
            </h2>
            <span className="text-sm">
              {arrivalsCount === 0 ? "Nothing new yet" : plural(arrivalsCount, "prospect", "prospects")}
            </span>
          </div>

          <div className="p-5">
            {data.arrivals.length === 0 ? (
              <p className={cn("text-sm", MUTED_TEXT)}>
                No prospects were added in the last 24 hours. The daily routine adds new ones each evening, and they
                appear here first.
              </p>
            ) : (
              <>
                <ul className="space-y-3">
                  {data.arrivals.map((arrival, index) => (
                    <li
                      key={arrival.id}
                      className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 rounded-md border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={prospectDetailHref(arrival.id, RECENT_ARRIVALS_FILTERS, index)}
                            onClick={(event) => {
                              if (isPlainClick(event)) markHeadingFocus(arrival.id)
                            }}
                            className={cn("font-semibold underline underline-offset-4", LINK_FOCUS)}
                          >
                            {arrival.company}
                          </Link>
                          <TierBadge tier={arrival.tier} />
                        </div>
                        <p className={cn("mt-1 text-sm", MUTED_TEXT)}>
                          {[arrival.country, arrival.sector].filter(Boolean).join(", ") || "Country and sector not recorded"}
                        </p>
                        {arrival.caution ? (
                          <p className="mt-2 text-sm font-semibold text-red-700 dark:text-red-300">
                            Caution: {arrival.caution}
                          </p>
                        ) : null}
                      </div>
                      <p className={cn("text-sm", MUTED_TEXT)}>
                        {arrival.emailAddress ? (
                          <span className="break-all">{arrival.emailAddress}</span>
                        ) : (
                          "No published address, use LinkedIn"
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
                {arrivalsCount > data.arrivals.length ? (
                  <p className="mt-4">
                    <Link
                      href={prospectListHref(RECENT_ARRIVALS_FILTERS)}
                      scroll={false}
                      onClick={markResults}
                      className={cn("text-sm font-medium underline underline-offset-4", LINK_FOCUS)}
                    >
                      Show all {arrivalsCount.toLocaleString("en-GB")} added in the last 24 hours
                    </Link>
                  </p>
                ) : null}
              </>
            )}
          </div>
        </section>
      ) : null}

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-lg font-semibold leading-none tracking-tight">
            <Filter className="h-5 w-5" aria-hidden="true" />
            Filter and sort
          </h2>
        </CardHeader>
        <CardContent>
          {preset ? (
            <p className={cn("mb-4 text-sm", MUTED_TEXT)}>
              {preset.label}: {preset.description} The filters below narrow it further.
            </p>
          ) : null}
          {/* A plain GET form, so it also works before the script loads. With the script, the
              same values become a tidy query string and the list updates in place. */}
          <form
            action={PROSPECTS_PATH}
            method="get"
            onSubmit={handleSubmit}
            className="grid gap-4 md:grid-cols-2 xl:grid-cols-4"
          >
            {filters.view !== "all" ? <input type="hidden" name="view" value={filters.view} /> : null}

            <div className="md:col-span-2">
              <Label htmlFor={fieldId("q")}>Search company, website or email address</Label>
              <Input
                id={fieldId("q")}
                name="q"
                type="search"
                value={draft.q}
                onChange={update("q")}
                maxLength={100}
                className="mt-1.5"
              />
            </div>

            {fixed.includes("tier") ? null : (
              <div>
                <Label htmlFor={fieldId("tier")}>Tier</Label>
                <select
                  id={fieldId("tier")}
                  name="tier"
                  className={cn(SELECT_CLASSES, "mt-1.5")}
                  value={draft.tier}
                  onChange={update("tier")}
                >
                  <option value={ALL_VALUE}>All tiers</option>
                  {Object.entries(TIER_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                  <option value={NONE_VALUE}>Untiered</option>
                </select>
              </div>
            )}

            {fixed.includes("status") ? null : (
              <div>
                <Label htmlFor={fieldId("status")}>Status</Label>
                <select
                  id={fieldId("status")}
                  name="status"
                  className={cn(SELECT_CLASSES, "mt-1.5")}
                  value={draft.status}
                  onChange={update("status")}
                >
                  <option value={ALL_VALUE}>All statuses</option>
                  {Object.entries(STATUS_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <Label htmlFor={fieldId("country")}>Country</Label>
              <select
                id={fieldId("country")}
                name="country"
                className={cn(SELECT_CLASSES, "mt-1.5")}
                value={draft.country}
                onChange={update("country")}
              >
                <option value={ALL_VALUE}>All countries</option>
                {countryOptions.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
                <option value={NONE_VALUE}>Not recorded</option>
              </select>
            </div>

            <div>
              <Label htmlFor={fieldId("sector")}>Sector contains</Label>
              <Input
                id={fieldId("sector")}
                name="sector"
                value={draft.sector}
                onChange={update("sector")}
                maxLength={100}
                className="mt-1.5"
              />
            </div>

            <fieldset className="md:col-span-2 xl:col-span-1">
              <legend className="text-sm font-medium leading-none">Score, 0 to 100</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor={fieldId("min")} className="text-xs font-normal">
                    Lowest
                  </Label>
                  <Input
                    id={fieldId("min")}
                    name="min"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    step={1}
                    value={draft.min}
                    onChange={update("min")}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor={fieldId("max")} className="text-xs font-normal">
                    Highest
                  </Label>
                  <Input
                    id={fieldId("max")}
                    name="max"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    step={1}
                    value={draft.max}
                    onChange={update("max")}
                    className="mt-1"
                  />
                </div>
              </div>
            </fieldset>

            <div>
              <Label htmlFor={fieldId("added")}>Added</Label>
              <select
                id={fieldId("added")}
                name="added"
                className={cn(SELECT_CLASSES, "mt-1.5")}
                value={draft.added}
                onChange={update("added")}
              >
                {PROSPECT_ADDED.map((key) => (
                  <option key={key} value={key}>
                    {PROSPECT_ADDED_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            {fixed.includes("caution") ? null : (
              <div>
                <Label htmlFor={fieldId("caution")}>Caution note</Label>
                <select
                  id={fieldId("caution")}
                  name="caution"
                  className={cn(SELECT_CLASSES, "mt-1.5")}
                  value={draft.caution}
                  onChange={update("caution")}
                >
                  {PROSPECT_CAUTION.map((key) => (
                    <option key={key} value={key}>
                      {PROSPECT_CAUTION_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <Label htmlFor={fieldId("sort")}>Sort by</Label>
              <select
                id={fieldId("sort")}
                name="sort"
                className={cn(SELECT_CLASSES, "mt-1.5")}
                value={draft.sort}
                onChange={update("sort")}
              >
                {PROSPECT_SORTS.map((key) => (
                  <option key={key} value={key}>
                    {PROSPECT_SORT_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-end gap-2 md:col-span-2 xl:col-span-4">
              <Button
                type="submit"
                aria-disabled={pending}
                className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
              >
                {pending ? "Applying…" : "Apply filters"}
              </Button>
              {extraFilters || filters.sort !== defaultFilters(filters.view).sort ? (
                <Link
                  href={clearHref}
                  scroll={false}
                  onClick={markResults}
                  className={cn(buttonVariants({ variant: "outline" }), LINK_FOCUS)}
                >
                  Clear filters
                </Link>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      <section aria-labelledby={fieldId("results")} aria-busy={pending}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id={fieldId("results")}
            ref={resultsRef}
            tabIndex={-1}
            className={cn("text-xl font-semibold", FOCUSABLE_HEADING)}
          >
            {name}
          </h2>
          <p role="status" className={cn("text-sm", MUTED_TEXT)}>
            {statusLine}
          </p>
        </div>

        {counts && filters.view === "all" && filters.tier === "inbound" && counts.inboundFlaggedElsewhere > 0 ? (
          <div className="mt-4 flex gap-3 rounded-md border border-violet-300 bg-violet-50 p-4 text-sm text-violet-950 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-50">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              {plural(counts.inboundFlaggedElsewhere, "more prospect has", "more prospects have")} a new inbound
              enquiry but {counts.inboundFlaggedElsewhere === 1 ? "is" : "are"} not in this list, because{" "}
              {counts.inboundFlaggedElsewhere === 1 ? "its" : "their"} tier or status is different.{" "}
              <Link
                href={prospectListHref(defaultFilters("inbound-open"))}
                scroll={false}
                onClick={markResults}
                className={cn("font-semibold underline underline-offset-4", LINK_FOCUS)}
              >
                Open Inbound, not answered
              </Link>{" "}
              to see every open enquiry.
            </p>
          </div>
        ) : null}

        {!data ? null : total === 0 && filters.view === "all" && !extraFilters ? (
          <div className="mt-4 rounded-md border border-dashed border-slate-400 p-8 text-center dark:border-slate-600">
            <p className="font-medium">No prospects yet.</p>
            <p className={cn("mt-2 text-sm", MUTED_TEXT)}>
              Load your researched leads with{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-900 dark:bg-slate-800 dark:text-slate-100">
                node --env-file=.env.local scripts/seed-prospects.mjs --file ./data/prospects.seed.json
              </code>
              . The data file is gitignored and never leaves this machine.
            </p>
          </div>
        ) : total === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-slate-400 p-8 text-center dark:border-slate-600">
            <p className="font-medium">
              {extraFilters ? "No prospects match these filters." : "Nothing is waiting in this queue."}
            </p>
            {extraFilters ? (
              <Link
                href={clearHref}
                scroll={false}
                onClick={markResults}
                className={cn(buttonVariants({ variant: "outline" }), "mt-4", LINK_FOCUS)}
              >
                Clear filters
              </Link>
            ) : null}
          </div>
        ) : pastEnd ? (
          <p className="mt-4 text-sm">
            <Link
              href={prospectListHref(filters, { page: 1 })}
              scroll={false}
              onClick={markResults}
              className={cn("font-medium underline underline-offset-4", LINK_FOCUS)}
            >
              Go to the first page
            </Link>
          </p>
        ) : (
          <div
            role="region"
            aria-labelledby={fieldId("caption")}
            tabIndex={0}
            className={cn(
              "relative mt-4 overflow-x-auto rounded-md border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900",
              REGION_FOCUS,
            )}
          >
            <table className="w-full min-w-[1100px] caption-top text-sm">
              <caption id={fieldId("caption")} className={cn("px-4 py-3 text-left text-sm", MUTED_TEXT)}>
                {name}, {PROSPECT_SORT_LABELS[filters.sort].toLowerCase()}. Page {filters.page} of {pages}. Select a
                company to read its finding and send its email.
              </caption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">Company</TableHead>
                  <TableHead scope="col">Tier</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">Country</TableHead>
                  <TableHead scope="col">Sector</TableHead>
                  <TableHead scope="col">Email address</TableHead>
                  <TableHead scope="col" className="text-right">
                    Score
                  </TableHead>
                  <TableHead scope="col">Added</TableHead>
                  <TableHead scope="col">Last updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((row, index) => {
                  const position = (filters.page - 1) * pageSize + index
                  const isNew = Date.parse(row.createdAt) >= newSince
                  const followUpDue = row.status === "sent" && row.followUpOn !== null && row.followUpOn <= today
                  return (
                    <TableRow key={row.id}>
                      <TableHead scope="row" className="h-auto min-w-[14rem] py-3 font-normal text-foreground">
                        <Link
                          href={prospectDetailHref(row.id, filters, position)}
                          onClick={(event) => {
                            if (isPlainClick(event)) markHeadingFocus(row.id)
                          }}
                          className={cn("font-medium underline underline-offset-4 [overflow-wrap:anywhere]", LINK_FOCUS)}
                        >
                          {row.company}
                        </Link>
                        {row.inboundOpen || isNew || followUpDue ? (
                          <span className="mt-1.5 flex flex-wrap gap-1">
                            {row.inboundOpen ? <InboundOpenBadge /> : null}
                            {isNew ? <NewBadge /> : null}
                            {followUpDue ? <FollowUpDueBadge /> : null}
                          </span>
                        ) : null}
                        {row.caution ? (
                          <span className="mt-1.5 block text-xs font-semibold text-red-700 dark:text-red-300">
                            Caution: {row.caution}
                          </span>
                        ) : null}
                      </TableHead>
                      <TableCell>
                        <TierBadge tier={row.tier} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={row.status} />
                        {row.sentAt ? (
                          <span className={cn("mt-1 block whitespace-nowrap text-xs", MUTED_TEXT)}>
                            Sent {formatDay(row.sentAt)}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell>{row.country ?? "Not recorded"}</TableCell>
                      <TableCell className="max-w-[16rem]">{row.sector ?? "Not recorded"}</TableCell>
                      <TableCell>
                        {row.emailAddress ? (
                          <span className="break-all">{row.emailAddress}</span>
                        ) : (
                          <span className={MUTED_TEXT}>None, use LinkedIn</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{row.score}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDay(row.createdAt)}</TableCell>
                      <TableCell className="whitespace-nowrap">{formatDay(row.updatedAt)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </table>
          </div>
        )}

        {data && pages > 1 && !pastEnd ? (
          <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              Page {filters.page} of {pages}
            </p>
            <div className="flex flex-wrap gap-2">
              {filters.page > 1 ? (
                <Link
                  href={prospectListHref(filters, { page: filters.page - 1 })}
                  scroll={false}
                  onClick={markResults}
                  className={cn(buttonVariants({ variant: "outline" }), LINK_FOCUS)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous page
                </Link>
              ) : null}
              {filters.page < pages ? (
                <Link
                  href={prospectListHref(filters, { page: filters.page + 1 })}
                  scroll={false}
                  onClick={markResults}
                  className={cn(buttonVariants({ variant: "outline" }), LINK_FOCUS)}
                >
                  Next page
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </div>
  )
}
