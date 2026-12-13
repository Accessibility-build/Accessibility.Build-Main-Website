"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { AlertTriangle, Download, FileJson, FileText, Info, Loader2, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { UrlCheckForm } from "@/components/tools/url-check-form"
import { SiteScanHandoff } from "@/components/tools/site-scan-handoff"
import { ImageCard, OutcomeBadge } from "@/components/tools/alt-text-checker/image-card"
import { postTool } from "@/lib/render/client"
import { VERDICT_LABEL } from "@/lib/alt-text-audit/csv"
import { ACTION_LABEL, buildFixes, fixFor, fixesToCsv, fixesToJson, fixesToMarkdown, type FixAction } from "@/lib/alt-text-audit/fixpack"
import { filterGroupOf, type FilterGroup } from "@/lib/alt-text-audit/rules"
import type { AiVerdict, AiVerdictKind, AltTextCheckResponse } from "@/lib/alt-text-audit/types"
import { cn } from "@/lib/utils"

// Alt Text Checker: loads a page in a real browser on the server, checks every image's text
// alternative against rules that need no judgement (missing alt, an image link with no name, file
// names, placeholders and so on), and optionally asks a vision model to judge every image in
// context, in batches of eight. The rules run free on every check; the AI review is opt-in because
// it costs money and sends screenshots to a third party. Verdicts are kept for the session, so a
// logo or icon reviewed on one page is reused on the next instead of being sent and charged again,
// and the fix pack downloads cover every page checked in the session.

type Filter = "all" | "change" | FilterGroup

const FILTERS: { value: Filter; label: string; aiOnly?: boolean }[] = [
  { value: "all", label: "All" },
  { value: "change", label: "AI suggests a change", aiOnly: true },
  { value: "failures", label: "Rule failures" },
  { value: "review", label: "Needs review" },
  { value: "fine", label: "Fine by the rules" },
]

/** True when the AI review recommends changing this image. */
const suggestsChange = (image: AltTextCheckResponse["images"][number]) => {
  const action = fixFor(image, "").action
  return action !== "keep" && action !== "review"
}

/** Messages for the progress panel, by seconds elapsed. The server does not stream progress, so these are estimates. */
const STAGES: [number, string][] = [
  [0, "Opening the page in a real browser"],
  [8, "Scrolling so lazy images load"],
  [18, "Finding every image and checking it against the rules"],
  [28, "Capturing each image for the AI review"],
  [45, "The AI is reviewing images in batches of eight"],
  [120, "Still reviewing: large pages take up to three minutes"],
]

function pageLabel(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname === "/" ? "" : parsed.pathname}`
  } catch {
    return url
  }
}

export default function AltTextChecker() {
  const [url, setUrl] = useState("")
  const [aiReview, setAiReview] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AltTextCheckResponse | null>(null)
  // Every page checked in this session, newest last, and the verdicts reviewed so far by cache key.
  const [history, setHistory] = useState<AltTextCheckResponse[]>([])
  const verdictCache = useRef(new Map<string, AiVerdict>())
  const [filter, setFilter] = useState<Filter>("all")
  const [status, setStatus] = useState("")
  const [elapsed, setElapsed] = useState(0)
  const [wasAi, setWasAi] = useState(false)
  const controller = useRef<AbortController | null>(null)
  const resultsHeading = useRef<HTMLHeadingElement>(null)
  const aiId = useId()

  useEffect(() => () => controller.current?.abort(), [])

  useEffect(() => {
    if (!loading) return
    setElapsed(0)
    const started = Date.now()
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [loading])

  const check = async () => {
    if (!url.trim()) {
      setError("Enter a page address, for example https://example.com")
      return
    }
    controller.current?.abort()
    const current = new AbortController()
    controller.current = current
    setLoading(true)
    setWasAi(aiReview)
    setError(null)
    setResult(null)
    setFilter("all")
    setStatus(
      aiReview
        ? "Loading the page, checking its images and running the AI review on each one. This usually takes one to three minutes."
        : "Loading the page and checking its images. This usually takes 15 to 40 seconds.",
    )
    try {
      const known = aiReview ? Array.from(verdictCache.current.keys()) : []
      const data = await postTool<AltTextCheckResponse>("/api/tools/alt-text-checker", { url, ai: aiReview, known }, current.signal)
      // Reuse verdicts from earlier pages for images the server skipped, and remember new ones.
      let reusedHere = 0
      for (const image of data.images) {
        if (!image.cacheKey) continue
        if (image.ai && !image.ai.reused) verdictCache.current.set(image.cacheKey, image.ai)
        else if (!image.ai && aiReview && verdictCache.current.has(image.cacheKey)) {
          image.ai = { ...verdictCache.current.get(image.cacheKey)!, reused: true }
          reusedHere++
        }
      }
      if (reusedHere && data.ai.status === "done") data.ai = { ...data.ai, reused: reusedHere }
      setResult(data)
      setHistory((pages) => [...pages.filter((page) => page.url !== data.url), data])
      const { summary } = data
      setStatus(
        summary.total === 0
          ? "Check finished. No images that need alt text were found on that page."
          : `Check finished. ${summary.total} image${summary.total === 1 ? "" : "s"} checked: ${summary.fail} with failures, ${summary.review} to review, ${summary.decorative + summary.pass} fine by the rules.${
              data.ai.status === "done" ? ` The AI reviewed ${data.ai.reviewed}${reusedHere ? ` and ${reusedHere} were reused from earlier pages` : ""}.` : ""
            }`,
      )
      // Keyboard and screen reader users would otherwise be left at the button.
      requestAnimationFrame(() => resultsHeading.current?.focus())
    } catch (caught) {
      if ((caught as Error)?.name === "AbortError") return
      const message = caught instanceof Error ? caught.message : "The check failed. Please try again."
      setError(message)
      setStatus("")
    } finally {
      if (controller.current === current) setLoading(false)
    }
  }

  const groups = useMemo(() => {
    const counts: Record<Filter, number> = { all: 0, change: 0, failures: 0, review: 0, fine: 0 }
    for (const image of result?.images ?? []) {
      counts.all++
      counts[filterGroupOf(image)]++
      if (suggestsChange(image)) counts.change++
    }
    return counts
  }, [result])

  const shown = useMemo(
    () =>
      (result?.images ?? []).filter((image) =>
        filter === "all" ? true : filter === "change" ? suggestsChange(image) : filterGroupOf(image) === filter,
      ),
    [result, filter],
  )

  /** Downloads the fix pack for every page checked this session, in one of three formats. */
  const download = (format: "csv" | "md" | "json") => {
    if (!history.length) return
    const fixes = buildFixes(history.map((page) => ({ url: page.url, images: page.images })))
    const when = new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    // The byte order mark makes Excel read the CSV as UTF-8, so accented alt text survives.
    const body = format === "csv" ? `﻿${fixesToCsv(fixes)}` : format === "md" ? fixesToMarkdown(fixes, when) : fixesToJson(fixes, new Date().toISOString())
    const type = format === "csv" ? "text/csv;charset=utf-8" : format === "md" ? "text/markdown;charset=utf-8" : "application/json"
    const base = history.length > 1 ? `${pageLabel(history[0].url).split("/")[0]}-${history.length}-pages` : pageLabel(history[0].url)
    const link = document.createElement("a")
    link.href = URL.createObjectURL(new Blob([body], { type }))
    link.download = `alt-text-fixes-${base.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 60) || "page"}.${format}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    setStatus(`Fix pack downloaded as ${format.toUpperCase()}, covering ${history.length} page${history.length === 1 ? "" : "s"}.`)
  }

  const summary = result?.summary

  const actionTally = useMemo(() => {
    const counts = new Map<FixAction, number>()
    for (const image of result?.images ?? []) {
      if (!image.ai) continue
      const action = fixFor(image, "").action
      counts.set(action, (counts.get(action) ?? 0) + 1)
    }
    return (["add-alt", "replace-alt", "make-decorative", "add-long-description", "keep"] as FixAction[])
      .map((action) => ({ action, count: counts.get(action) ?? 0 }))
      .filter((entry) => entry.count > 0)
  }, [result])

  const verdictTally = useMemo(() => {
    const counts = new Map<AiVerdictKind, number>()
    for (const image of result?.images ?? []) if (image.ai) counts.set(image.ai.verdict, (counts.get(image.ai.verdict) ?? 0) + 1)
    return Array.from(counts, ([verdict, count]) => `${count} ${VERDICT_LABEL[verdict].toLowerCase()}`).join(", ")
  }, [result])

  return (
    <div className="space-y-8">
      <UrlCheckForm
        value={url}
        onChange={setUrl}
        onSubmit={check}
        loading={loading}
        submitLabel="Check the images"
        loadingLabel="Checking"
        help="A public page address. We load it in a real browser, scroll it so lazy images load, and check every image it shows."
        error={error}
      >
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-700 dark:bg-slate-900/40">
          <div className="flex items-start gap-3">
            <Checkbox
              id={aiId}
              aria-label="Also run the AI review on every image"
              checked={aiReview}
              onCheckedChange={(value) => setAiReview(value === true)}
              aria-describedby={`${aiId}-help`}
              className="mt-0.5 h-5 w-5 border-slate-500 data-[state=checked]:border-teal-700 data-[state=checked]:bg-teal-700 dark:border-slate-400"
            />
            <div className="min-w-0">
              <label htmlFor={aiId} className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                Also run the AI review on every image
              </label>
              <p id={`${aiId}-help`} className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                A vision model decides what each image does, whether it needs alt text at all, and writes the fix, with a
                long description for charts. 2 credits per 8 images, up to 16 credits a page; images already reviewed this
                session are reused free. Two free reviews a day of 8 images without an account.
              </p>
              <details className="group mt-2 text-sm">
                <summary className="cursor-pointer font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900 dark:text-teal-300">
                  What is sent to the AI
                </summary>
                <p className="mt-2 leading-6 text-slate-600 dark:text-slate-400">
                  A screenshot of each image as it appears on the page, its current alt, the link or button around it, its
                  caption, the nearest heading and nearby text, sent to a third-party AI model. Nothing is charged for
                  batches that do not complete. The rule checks are always free and run either way.
                </p>
              </details>
            </div>
          </div>
        </div>
      </UrlCheckForm>

      {loading && (
        <div aria-hidden="true" className="rounded-xl border border-teal-200 bg-teal-50/60 p-5 dark:border-teal-900 dark:bg-teal-950/30">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-teal-700 dark:text-teal-300" />
            <p className="font-medium text-slate-900 dark:text-white">
              {[...STAGES].reverse().find(([at]) => elapsed >= at && (wasAi || at < 28))?.[1] ?? STAGES[0][1]}
            </p>
            <span className="ml-auto font-mono text-sm tabular-nums text-slate-600 dark:text-slate-400">
              {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
            </span>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-teal-100 dark:bg-teal-900/60">
            <div
              className="h-full rounded-full bg-teal-600 transition-[width] duration-1000 ease-linear motion-reduce:transition-none dark:bg-teal-400"
              style={{ width: `${Math.min(95, (elapsed / (wasAi ? 120 : 35)) * 100)}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {wasAi ? "With the AI review this usually takes one to three minutes. You can keep this tab open and come back." : "This usually takes 15 to 40 seconds."}
          </p>
        </div>
      )}

      <div role="status" aria-live="polite" className={cn("text-sm text-slate-700 dark:text-slate-300", (!status || loading) && "sr-only")}>
        {status}
      </div>

      {result && summary && (
        <section aria-labelledby="alt-results-heading" className="space-y-6">
          <div>
            <h2
              id="alt-results-heading"
              ref={resultsHeading}
              tabIndex={-1}
              className="font-serif text-2xl font-semibold text-slate-900 [overflow-wrap:anywhere] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white sm:text-3xl"
            >
              Results for {pageLabel(result.url)}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 [overflow-wrap:anywhere] dark:text-slate-400">
              {result.title ? <>&ldquo;{result.title}&rdquo;, checked </> : "Checked "}
              {new Date(result.checkedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {(
              [
                ["fail", "Fail a rule", summary.fail],
                ["review", "Need review", summary.review],
                ["decorative", "Decorative and fine", summary.decorative],
                ["pass", "No rule problems", summary.pass],
              ] as const
            ).map(([outcome, label, count]) => (
              <div key={outcome} className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <dt>
                  <OutcomeBadge outcome={outcome} label={label} />
                </dt>
                <dd className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{count}</dd>
              </div>
            ))}
          </dl>

          <div className="space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
            <p>
              {summary.total} image{summary.total === 1 ? "" : "s"} checked
              {summary.truncated ? ` (the first ${summary.total} of ${summary.totalFound}, in page order)` : ""}.{" "}
              {summary.hidden + summary.tracking > 0 &&
                `Skipped ${summary.hidden} hidden from everyone or from assistive technology, and ${summary.tracking} tracking pixel${summary.tracking === 1 ? "" : "s"}. `}
            </p>
            {summary.backgroundImages > 0 && (
              <p>
                {summary.backgroundImages} element{summary.backgroundImages === 1 ? " uses" : "s use"} a CSS background image. Those
                have no alt attribute and are not checked here: if one carries information, that information needs to be in
                text as well.
              </p>
            )}
          </div>

          {result.ai.status === "done" && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-5 dark:border-teal-900 dark:bg-teal-950/30">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                  AI review: {result.ai.reviewed} image{result.ai.reviewed === 1 ? "" : "s"} reviewed
                  {result.ai.reused ? `, ${result.ai.reused} reused` : ""}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {result.ai.creditsUsed ? `${result.ai.creditsUsed} credits used` : "No credits used"}
                </p>
              </div>
              {actionTally.length > 0 && (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5" aria-label="What the AI recommends">
                  {actionTally.map(({ action, count }) => (
                    <li key={action} className="rounded-lg border border-teal-100 bg-white px-3 py-2 dark:border-teal-900/60 dark:bg-slate-900">
                      <span className="block font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">{count}</span>
                      <span className="text-sm text-slate-700 dark:text-slate-300">{ACTION_LABEL[action]}</span>
                    </li>
                  ))}
                </ul>
              )}
              {result.ai.notReviewed > 0 && (
                <p className="mt-4 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {result.ai.notReviewed} more image{result.ai.notReviewed === 1 ? " was" : "s were"} not reviewed
                  {result.ai.limitedBy === "trial"
                    ? ": free reviews cover 8 images. "
                    : result.ai.limitedBy === "credits"
                      ? " because your credits covered only part of the page. "
                      : result.ai.limitedBy === "cap"
                        ? ": one run reviews up to 64. "
                        : " because the page was slow to load. "}
                  {result.ai.limitedBy === "trial" && (
                    <Link href="/sign-up" className="font-semibold text-teal-800 underline underline-offset-2 dark:text-teal-200">
                      Create a free account
                    </Link>
                  )}
                  {result.ai.limitedBy === "credits" && (
                    <Link href="/billing" className="font-semibold text-teal-800 underline underline-offset-2 dark:text-teal-200">
                      Buy credits
                    </Link>
                  )}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">
                {verdictTally ? `Verdicts: ${verdictTally}. ` : ""}A second opinion from a model: it can misread an image or its
                purpose, so check each suggestion before you change anything.
              </p>
            </div>
          )}

          {(result.ai.status === "failed" || result.ai.status === "refused") && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                {result.ai.message}{" "}
                {result.ai.status === "refused" && result.ai.reason === "trial" && (
                  <Link href="/sign-up" className="font-semibold underline underline-offset-2">
                    Create a free account
                  </Link>
                )}
                {result.ai.status === "refused" && result.ai.reason === "credits" && (
                  <Link href="/billing" className="font-semibold underline underline-offset-2">
                    Buy credits
                  </Link>
                )}
              </p>
            </div>
          )}

          {summary.total > 0 ? (
            <>
              <div className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 dark:text-white">Fix pack</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                    Every image with its action, selector, recommended alt and an HTML snippet
                    {history.length > 1 ? `, for all ${history.length} pages checked this session` : ""}.
                  </p>
                </div>
                <div role="group" aria-label={`Download the fix pack for ${history.length} page${history.length === 1 ? "" : "s"}`} className="flex shrink-0 flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => download("csv")} className="focus-visible:ring-2 focus-visible:ring-teal-600">
                    <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    CSV
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => download("md")} className="focus-visible:ring-2 focus-visible:ring-teal-600">
                    <FileText className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    Markdown
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => download("json")} className="focus-visible:ring-2 focus-visible:ring-teal-600">
                    <FileJson className="mr-1.5 h-4 w-4" aria-hidden="true" />
                    JSON
                  </Button>
                </div>
              </div>

              <fieldset>
                <legend className="text-sm font-semibold text-slate-900 dark:text-white">Show</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {FILTERS.filter((option) => !option.aiOnly || result.ai.status === "done").map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        "inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-600 has-[:focus-visible]:ring-offset-2 dark:has-[:focus-visible]:ring-offset-slate-950",
                        filter === option.value
                          ? "border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-950"
                          : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800",
                      )}
                    >
                      <input
                        type="radio"
                        name="alt-filter"
                        value={option.value}
                        checked={filter === option.value}
                        onChange={() => {
                          setFilter(option.value)
                          setStatus(`Showing ${groups[option.value]} image${groups[option.value] === 1 ? "" : "s"}.`)
                        }}
                        className="sr-only"
                      />
                      {option.label} ({groups[option.value]})
                    </label>
                  ))}
                </div>
              </fieldset>

              {shown.length > 0 ? (
                <ol className="space-y-4" aria-label="Images on the page">
                  {shown.map((image) => (
                    <li key={image.id}>
                      <ImageCard image={image} onCopied={setStatus} />
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                  No images in this group.
                </p>
              )}
            </>
          ) : (
            <p className="flex items-start gap-2 rounded-lg border border-slate-200 p-4 text-sm text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              No images that need alt text were found. If the page shows pictures, they may be CSS backgrounds, inside a
              frame, or loaded only after an interaction this check does not perform.
            </p>
          )}

          {history.length > 1 && (
            <div className="rounded-lg border border-slate-200 p-4 text-sm leading-6 text-slate-700 dark:border-slate-800 dark:text-slate-300">
              <h3 className="font-semibold text-slate-900 dark:text-white">Pages checked this session ({history.length})</h3>
              <p className="mt-1">The fix pack downloads cover all of them. Check another page above to add it.</p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {history.map((page) => (
                  <li key={page.url} className="[overflow-wrap:anywhere]">
                    <button
                      type="button"
                      onClick={() => {
                        setResult(page)
                        setFilter("all")
                        setStatus(`Showing the results for ${pageLabel(page.url)}.`)
                        requestAnimationFrame(() => resultsHeading.current?.focus())
                      }}
                      aria-current={page.url === result.url ? "true" : undefined}
                      className="text-left font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300"
                    >
                      {pageLabel(page.url)}
                    </button>{" "}
                    <span className="text-slate-600 dark:text-slate-400">({page.summary.total} images)</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <SiteScanHandoff
            key={result.url}
            source="alt_text_checker"
            heading="Check the rest of this page"
            body="Alt text is one of many WCAG checks. Run the free scan for contrast, labels, headings and the other automated checks on the same page."
            defaultValue={result.url}
          />
        </section>
      )}
    </div>
  )
}
