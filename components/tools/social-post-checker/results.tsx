"use client"

import { useId, useMemo, useState } from "react"
import Link from "next/link"
import { AlertTriangle, CheckCircle2, ClipboardCopy, ExternalLink, HelpCircle, Info } from "lucide-react"
import { applyChoices } from "@/lib/social-post/analyse"
import { previewText } from "@/lib/social-post/preview"
import { SOURCES } from "@/lib/social-post/sources"
import type { Finding, FindingArea, Level, PostReport, PreviewSegment } from "@/lib/social-post/types"
import type { WcagRef } from "@/lib/social-post/wcag-refs"
import { cn } from "@/lib/utils"

// The results of one check: findings grouped into "Fix" and "Check", the optional cleaned copy,
// the emoji names, the reading preview and the reading level.
//
// Focus is moved to the "Results" heading by the parent. Nothing here is a live region except the
// one-word "Copied" confirmations.

const LEVEL: Record<Level, { word: string; heading: string; intro: string; badge: string }> = {
  fix: {
    word: "Fix",
    heading: "To fix",
    intro:
      "Published guidance says to avoid or change these, and the tool is confident it has found one. Each finding names the guidance, and says so where a number is the tool's own.",
    badge: "border-red-300 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-100",
  },
  check: {
    word: "Check",
    heading: "To check",
    intro:
      "Questions, not faults. Either the tool cannot be sure what it found, the guidance lists the practice as optional, or the point is our own reading of the guidance. Read each one and decide.",
    badge: "border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100",
  },
}

const QUOTE_LABEL: Record<FindingArea, string> = {
  post: "In your post:",
  description: "In your description:",
  media: "",
}

const linkClass =
  "font-medium text-teal-800 underline underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300"
const h3Class = "mt-12 font-serif text-xl font-semibold text-slate-900 dark:text-white sm:text-2xl"
const noteClass = "text-sm leading-6 text-slate-600 dark:text-slate-400"

const fmt = (value: number) => value.toLocaleString("en-GB")

interface Choice {
  on: boolean
  value: string
}

function NewTab() {
  return (
    <>
      <ExternalLink className="ml-1 inline h-3.5 w-3.5 align-[-0.1em]" aria-hidden="true" />
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  )
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }
  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-[2.75rem] items-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
      >
        <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
        {copied ? "Copied" : label}
      </button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  )
}

function FindingItem({
  finding,
  wcag,
  choice,
  onChoice,
}: {
  finding: Finding
  wcag: Record<string, WcagRef>
  choice: Choice | undefined
  onChoice: (next: Choice) => void
}) {
  const id = useId()
  const level = LEVEL[finding.level]
  const Icon = finding.level === "fix" ? AlertTriangle : HelpCircle
  const refs = finding.wcag.map((number) => wcag[number]).filter(Boolean)
  const replacement = finding.replacement

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:p-5">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded border px-2 py-0.5 text-sm font-semibold", level.badge)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
          {level.word}
        </span>
        <h4 className="min-w-0 flex-1 basis-48 text-base font-semibold leading-7 text-slate-900 dark:text-white">{finding.title}</h4>
      </div>

      {finding.quote && (
        <div className="mt-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{QUOTE_LABEL[finding.area]}</p>
          <blockquote className="mt-1 whitespace-pre-wrap rounded-md border-l-4 border-slate-400 bg-slate-50 px-3 py-2 text-base leading-7 text-slate-900 [overflow-wrap:anywhere] dark:border-slate-500 dark:bg-slate-950 dark:text-slate-100">
            {finding.quote}
          </blockquote>
        </div>
      )}

      {finding.details.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
          {finding.details.map((detail, index) => (
            <li key={index}>{detail}</li>
          ))}
        </ul>
      )}

      <p className="mt-3 leading-7 text-slate-700 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">Why it matters: </span>
        {finding.why}
      </p>
      <p className="mt-2 leading-7 text-slate-700 [overflow-wrap:anywhere] dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">What to do: </span>
        {finding.whatToDo}
      </p>

      {replacement && choice && (
        <div className="mt-4 rounded-md border border-slate-300 p-3 dark:border-slate-700">
          <div className="flex items-start gap-3">
            <input
              id={`${id}-use`}
              type="checkbox"
              checked={choice.on}
              onChange={() => onChoice({ ...choice, on: !choice.on })}
              className="mt-0.5 h-6 w-6 shrink-0 accent-teal-700"
            />
            {/* The original is in the label so two findings never have tick boxes with the same name. */}
            <label htmlFor={`${id}-use`} className="min-w-0 text-base leading-7 text-slate-900 [overflow-wrap:anywhere] dark:text-white">
              {replacement.label} <span className="font-semibold">{replacement.original}</span> in the cleaned copy
            </label>
          </div>
          <div className="mt-3">
            <label htmlFor={`${id}-value`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Replace <span className="[overflow-wrap:anywhere]">{replacement.original}</span> with (you can edit this)
            </label>
            <input
              id={`${id}-value`}
              type="text"
              value={choice.value}
              onChange={(event) => onChoice({ ...choice, value: event.target.value })}
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className="mt-1 w-full max-w-md rounded-md border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>
        </div>
      )}

      {refs.length > 0 && (
        <p className={cn("mt-4", noteClass)}>
          <span className="font-medium text-slate-700 dark:text-slate-300">WCAG: </span>
          {refs.map((ref, index) => (
            <span key={ref.number}>
              {index > 0 && ", "}
              {ref.href ? (
                <Link href={ref.href} target="_blank" rel="noopener" className={linkClass}>
                  {ref.number} {ref.title}
                  <NewTab />
                </Link>
              ) : (
                <>
                  {ref.number} {ref.title}
                </>
              )}{" "}
              (Level {ref.level})
            </span>
          ))}
        </p>
      )}

      <p className={cn(refs.length > 0 ? "mt-1" : "mt-4", noteClass)}>
        <span className="font-medium text-slate-700 dark:text-slate-300">{finding.sources.length === 1 ? "Source: " : "Sources: "}</span>
        {finding.sources.map((sourceId, index) => {
          const source = SOURCES[sourceId]
          return (
            <span key={sourceId}>
              {index > 0 && "; "}
              <a href={source.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                {source.short}, {source.title}
                <NewTab />
              </a>
            </span>
          )
        })}
      </p>
    </li>
  )
}

function Preview({ lines }: { lines: PreviewSegment[][] }) {
  return (
    <div className="space-y-3 text-base leading-8 text-slate-900 [overflow-wrap:anywhere] dark:text-slate-100">
      {lines.map((line, lineIndex) =>
        line.length === 0 ? null : (
          <p key={lineIndex}>
            {line.map((segment, index) => {
              const key = `${lineIndex}-${index}`
              if (segment.kind === "text" || segment.kind === "mention") return <span key={key}>{segment.spoken}</span>
              const named = segment.kind === "emoji" || segment.kind === "symbol"
              return (
                <span key={key}>
                  <span
                    className={cn(
                      named &&
                        "mx-0.5 rounded border border-slate-400 bg-slate-50 px-1.5 py-0.5 text-[0.95em] italic dark:border-slate-500 dark:bg-slate-950",
                      segment.kind === "lookalike" && "underline decoration-dotted decoration-2 underline-offset-4",
                    )}
                  >
                    {segment.kind === "emoji" && (
                      <span aria-hidden="true" className="mr-1 not-italic">
                        {segment.written}
                      </span>
                    )}
                    {segment.spoken}
                  </span>
                  {segment.note && segment.kind !== "url" && <span className="text-sm text-slate-600 dark:text-slate-400"> ({segment.note})</span>}
                </span>
              )
            })}
          </p>
        ),
      )}
    </div>
  )
}

export function Results({
  report,
  wcag,
  headingRef,
}: {
  report: PostReport
  wcag: Record<string, WcagRef>
  headingRef: React.RefObject<HTMLHeadingElement | null>
}) {
  const id = useId()
  const withReplacement = report.findings.filter((finding) => finding.replacement)
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(withReplacement.map((finding) => [finding.id, { on: false, value: finding.replacement!.suggestion }])),
  )

  const chosen = withReplacement.filter((finding) => choices[finding.id]?.on && choices[finding.id].value.trim() !== "")
  // The count shown is the count of changes really made: a ticked change that alters nothing, or
  // that overlaps one already made, is left out and named below the box.
  const result = applyChoices(
    report.text,
    chosen.map((finding) => ({ id: finding.id, spans: finding.replacement!.spans, suggestion: choices[finding.id].value.trim() })),
  )
  const cleaned = result.text
  const applied = result.applied.length
  const leftOut = chosen.filter((finding) => result.skipped.includes(finding.id))
  const preview = useMemo(() => previewText(report.preview), [report.preview])
  const hasPreview = report.preview.some((line) => line.length > 0)
  const { reading } = report

  return (
    <section aria-labelledby={`${id}-heading`} className="mt-8">
      <h2
        id={`${id}-heading`}
        ref={headingRef}
        tabIndex={-1}
        className="scroll-mt-28 rounded-sm font-serif text-2xl font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white sm:text-3xl"
      >
        Results
      </h2>

      {report.findings.length === 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 leading-7 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-100">
          <CheckCircle2 className="mt-1 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            Nothing flagged in what you pasted. This tool reads text only: it cannot see an image, a video or your
            colours, and it cannot tell whether a description is accurate.
          </p>
        </div>
      ) : (
        <p className="mt-3 leading-7 text-slate-700 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">
            {fmt(report.counts.fix)} to fix, {fmt(report.counts.check)} to check.
          </span>{" "}
          Links to sources and WCAG pages open in a new tab, so your post stays here.
        </p>
      )}

      {(["fix", "check"] as const).map((level) => {
        const items = report.findings.filter((finding) => finding.level === level)
        if (items.length === 0) return null
        return (
          <div key={level}>
            <h3 className={cn(h3Class, "mt-8")}>
              {LEVEL[level].heading} ({fmt(items.length)})
            </h3>
            <p className={cn("mt-1", noteClass)}>{LEVEL[level].intro}</p>
            <ul className="mt-4 list-none space-y-4 p-0">
              {items.map((finding) => (
                <FindingItem
                  key={finding.id}
                  finding={finding}
                  wcag={wcag}
                  choice={choices[finding.id]}
                  onChoice={(next) => setChoices({ ...choices, [finding.id]: next })}
                />
              ))}
            </ul>
          </div>
        )
      })}

      {withReplacement.length > 0 && (
        <>
          <h3 className={h3Class}>Cleaned copy</h3>
          <p className="mt-2 max-w-[68ch] leading-7 text-slate-700 dark:text-slate-300">
            Only the changes you tick above are made. Everything else is your post exactly as you pasted it, so read it
            through before you publish.
          </p>
          {chosen.length === 0 ? (
            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
              <Info className="mt-1 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400" aria-hidden="true" />
              No change is ticked yet. Tick the box that ends &ldquo;in the cleaned copy&rdquo; on a finding above to build one.
            </p>
          ) : (
            <>
              <label htmlFor={`${id}-cleaned`} className="mt-4 block text-sm font-semibold text-slate-900 dark:text-white">
                {applied === 0 ? "Your post, unchanged" : `Your post with ${fmt(applied)} ${applied === 1 ? "change" : "changes"}`}
              </label>
              <textarea
                id={`${id}-cleaned`}
                readOnly
                value={cleaned}
                rows={Math.min(12, Math.max(4, cleaned.split("\n").length + 1))}
                className="mt-2 w-full rounded-md border border-slate-300 bg-slate-50 p-3 text-base leading-7 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {leftOut.length > 0 && (
                <p className="mt-2 flex items-start gap-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  <Info className="mt-1 h-4 w-4 shrink-0 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                  <span className="[overflow-wrap:anywhere]">
                    Not made: the change to {leftOut.map((finding) => finding.replacement!.original).join(" and to ")}. It either
                    overlaps a change already made or is the same as what you wrote. Untick the other change, or edit the
                    replacement, to use it.
                  </span>
                </p>
              )}
              <div className="mt-3">
                <CopyButton text={cleaned} label="Copy cleaned post" />
              </div>
            </>
          )}
        </>
      )}

      {report.emoji.length > 0 && (
        <>
          <h3 className={h3Class}>Emoji in this post and their names</h3>
          <p className={cn("mt-2 max-w-[68ch]", noteClass)}>
            These are the English short names in Unicode CLDR, which Unicode describes as names that can be used for
            text-to-speech. They are not the characters&apos; formal Unicode names, and a screen reader may use other
            wording. W3C notes that an emoji&apos;s built-in name does not always match what the author means, so check
            that each one says what you intend.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Each emoji in the post, its CLDR English short name and how often it is used"
            className="mt-4 max-w-2xl overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800"
          >
            <table className="w-full border-collapse text-sm">
              <caption className="sr-only">Each emoji in the post, its CLDR English short name and how often it is used</caption>
              <thead>
                <tr>
                  {["Emoji", "CLDR English short name", "Times used"].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-slate-700 dark:text-slate-300">
                {report.emoji.map((use) => (
                  <tr key={use.emoji} className="align-top">
                    <td className="border-b border-slate-200 px-4 py-3 text-xl dark:border-slate-800">{use.emoji}</td>
                    <th scope="row" className="border-b border-slate-200 px-4 py-3 text-left font-medium text-slate-900 dark:border-slate-800 dark:text-white">
                      {use.name}
                      {!use.fromCldr && <span className="block font-normal text-slate-600 dark:text-slate-400">Not a sequence CLDR names: built from the names of its parts.</span>}
                    </th>
                    <td className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">{fmt(use.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {hasPreview && (
        <>
          <h3 className={h3Class}>Roughly how a screen reader reads this</h3>
          <div className="mt-3 flex max-w-[72ch] items-start gap-3 rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm leading-6 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>
              An approximation, not a recording of any screen reader. Emoji and named symbols are replaced by their
              Unicode CLDR English short names, shown in boxes. Everything else is shown as you wrote it, with a note
              in brackets where the way it is read is known to vary. Each screen reader, voice and verbosity setting
              words emoji and punctuation differently, and in some, whether emoji are described at all and how much
              punctuation is spoken are settings. To know what your audience hears, listen with a real screen reader.
            </p>
          </div>
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6">
            <Preview lines={report.preview} />
          </div>
          <div className="mt-3">
            <CopyButton text={preview} label="Copy this preview as text" />
          </div>
        </>
      )}

      {reading.words > 0 && (
        <>
          <h3 className={h3Class}>Reading level</h3>
          <p className="mt-2 max-w-[68ch] leading-7 text-slate-700 dark:text-slate-300">
            {reading.notEnglish ? (
              <>
                This post has {fmt(reading.words)} words, and most of them are not in our English word list. The
                readability formulas only work for English, so no grade is given.
              </>
            ) : reading.averageGrade === null ? (
              <>
                This post has {fmt(reading.words)} {reading.words === 1 ? "word" : "words"}. Readability
                formulas swing a lot from one sentence to the next below about {fmt(reading.minimumWords)} words, so no
                grade is given. Sentences over {fmt(reading.longSentenceWords)} words are still listed above.
              </>
            ) : (
              <>
                {fmt(reading.words)} words. Average grade {reading.averageGrade}, reading age {reading.readingAge}.{" "}
                {reading.aboveLowerSecondary
                  ? `That is above about grade ${reading.lowerSecondaryGrade}, the lower secondary level WCAG 3.1.5 uses.`
                  : `That is at or below about grade ${reading.lowerSecondaryGrade}, the lower secondary level WCAG 3.1.5 uses.`}{" "}
                Every score is an estimate from word and sentence length, in English only.
              </>
            )}{" "}
            <Link href="/tools/readability-checker" target="_blank" rel="noopener" className={linkClass}>
              The Readability Checker gives all six scores
              <NewTab />
            </Link>
            .
          </p>
        </>
      )}

      {report.notes.length > 0 && (
        <>
          <h3 className={h3Class}>Not checked</h3>
          <ul className="mt-2 max-w-[68ch] list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">
            {report.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
