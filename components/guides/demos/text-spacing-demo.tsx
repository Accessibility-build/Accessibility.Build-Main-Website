"use client"

import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import Link from "next/link"
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-typography-wcag: the WCAG 1.4.12 text
 * spacing values applied to one card built twice, once with fixed sizes and
 * hidden overflow and once with room to grow.
 *
 * What each card loses is measured from the rendered text (line boxes against
 * the card's edge, label width against its box), not scripted.
 */

type SpacingId = "line" | "letter" | "word" | "paragraph"
type Spacing = Record<SpacingId, boolean>

const VALUES: { id: SpacingId; label: string; css: string }[] = [
  { id: "line", label: "Line height", css: "1.5" },
  { id: "letter", label: "Letter spacing", css: "0.12em" },
  { id: "word", label: "Word spacing", css: "0.16em" },
  { id: "paragraph", label: "Space after paragraphs", css: "2em" },
]
const NONE: Spacing = { line: false, letter: false, word: false, paragraph: false }
const ALL: Spacing = { line: true, letter: true, word: true, paragraph: true }

const BUILDS = {
  fixed: {
    heading: "Fixed height",
    css: ".card {\n  height: 13.75rem;\n  overflow: hidden;\n}\n.title { white-space: nowrap }\n.label { width: 8rem }",
  },
  flexible: {
    heading: "Grows with its text",
    css: ".card  { min-height: 13.75rem }\n.title { /* free to wrap */ }\n.label { width: fit-content }",
  },
} as const
type BuildId = keyof typeof BUILDS

/** What is cut off, measured. A null result means the card has not been measured yet. */
interface Loss {
  label: boolean
  title: boolean
  lines: number
  price: boolean
}

function measure(card: HTMLElement): Loss {
  const part = (name: string) => card.querySelector<HTMLElement>(`[data-part="${name}"]`)
  const edge = card.getBoundingClientRect().top + card.clientTop + card.clientHeight
  const tooWide = (el: HTMLElement | null) => !!el && el.scrollWidth > el.clientWidth + 1
  // A line counts as hidden once its lower third is past the card's edge.
  const hiddenLines = (el: HTMLElement | null) => {
    if (!el) return 0
    const range = document.createRange()
    range.selectNodeContents(el)
    const tops = [...range.getClientRects()].filter((r) => r.bottom - r.height / 3 > edge).map((r) => Math.round(r.top))
    return new Set(tops).size
  }
  return {
    label: tooWide(part("label")),
    title: tooWide(part("title")),
    lines: hiddenLines(part("first")) + hiddenLines(part("second")),
    price: hiddenLines(part("price")) > 0,
  }
}

function describeLoss(loss: Loss): string[] {
  return [
    loss.label && "the label is cut off",
    loss.title && "the title is cut off",
    loss.lines > 0 && `${loss.lines} ${loss.lines === 1 ? "line" : "lines"} of the description hidden`,
    loss.price && "the price is hidden",
  ].filter((item): item is string => typeof item === "string")
}

export function TextSpacingDemo() {
  const [spacing, setSpacing] = useState(NONE)
  const [loss, setLoss] = useState<Record<BuildId, Loss> | null>(null)
  const [touched, setTouched] = useState(false)
  const fixedRef = useRef<HTMLDivElement>(null)
  const flexibleRef = useRef<HTMLDivElement>(null)
  const hintId = useId()

  // Read the rendered cards after each change, and once more when the web font arrives.
  useEffect(() => {
    let live = true
    const read = () => {
      if (live && fixedRef.current && flexibleRef.current) {
        setLoss({ fixed: measure(fixedRef.current), flexible: measure(flexibleRef.current) })
      }
    }
    const frame = requestAnimationFrame(read)
    void document.fonts.ready.then(read)
    return () => {
      live = false
      cancelAnimationFrame(frame)
    }
  }, [spacing])

  const change = (next: Spacing) => {
    setTouched(true)
    setSpacing(next)
  }
  const summary = (id: BuildId) => {
    const items = loss ? describeLoss(loss[id]) : []
    return `${BUILDS[id].heading}: ${items.length ? items.join(", ") : "nothing lost"}.`
  }
  const spoken = useSettledResult(touched && loss ? `${summary("fixed")} ${summary("flexible")}` : "")

  const text: CSSProperties = {
    lineHeight: spacing.line ? 1.5 : 1.35,
    letterSpacing: spacing.letter ? "0.12em" : undefined,
    wordSpacing: spacing.word ? "0.16em" : undefined,
  }
  const afterParagraph: CSSProperties = { marginBottom: spacing.paragraph ? "2em" : "0.6em" }

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Card, With and Without Room to Grow"
      intro={
        <p>
          Both cards hold the same text and look the same until a reader changes the spacing. Apply the WCAG 1.4.12 values
          one at a time, or all together, and see what each card does with the extra space the text needs.
        </p>
      }
      notice={[
        <>
          Letter spacing alone cuts the label and the title, because both sit on one line in a box that cannot widen. It also
          wraps the description onto an extra line, which pushes the price out of the card.
        </>,
        <>
          With all four applied, the end of the description goes too. There is no scrollbar and no ellipsis, so nothing on
          screen says that text is missing.
        </>,
        <>
          The flexible card gets taller. That is fine: 1.4.12 asks that no content or functionality is lost, not that the
          layout stays the same.
        </>,
        <>
          A screen reader can still read the hidden lines. The people who lose them are the ones reading by eye who needed the
          extra spacing.
        </>,
      ]}
      note={
        <>
          <strong>You do not have to ship these values.</strong> They are what a reader may apply, and your job is to leave
          room for them. The{" "}
          <Link href="/tools/accessible-typography-studio" className={demoLink}>
            Accessible Typography Studio
          </Link>{" "}
          has the same override as a toggle, for testing your own type scale.
        </>
      }
    >
      <fieldset className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
        {/* Floated, so the legend sits inside the panel like the other labels. */}
        <legend className="float-left w-full text-sm font-semibold text-slate-900 dark:text-white">
          Text spacing a reader can apply
        </legend>
        <div className="clear-both flex flex-wrap gap-2 pt-2">
          {VALUES.map((value) => (
            <label
              key={value.id}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100",
                spacing[value.id]
                  ? "border-slate-900 bg-slate-100 dark:border-slate-100 dark:bg-slate-800"
                  : "border-slate-400 hover:bg-slate-50 dark:border-slate-500 dark:hover:bg-slate-900",
              )}
            >
              <input
                type="checkbox"
                checked={spacing[value.id]}
                onChange={(event) => change({ ...spacing, [value.id]: event.target.checked })}
                className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)}
              />
              <span>
                {value.label} <code className="text-xs">{value.css}</code>
              </span>
            </label>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" onClick={() => change(ALL)}>
            Apply all four
          </Button>
          <Button type="button" variant="ghost" onClick={() => change(NONE)}>
            <RotateCcw aria-hidden="true" />
            Back to normal
          </Button>
        </div>
      </fieldset>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(["fixed", "flexible"] as const).map((id) => {
          const fixed = id === "fixed"
          return (
            <div
              key={id}
              className="min-w-0 rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"
            >
              <h3 id={`${hintId}-${id}`} className="text-base font-semibold text-slate-900 dark:text-white">
                {BUILDS[id].heading}
              </h3>
              <div className="mt-3 flex flex-col gap-5 xl:flex-row">
                {/* Room reserved for the growing card, so it does not move the rest of the page. */}
                <div className={cn("w-56 max-w-full shrink-0", !fixed && "min-h-[21.5rem]")}>
                  <div
                    ref={fixed ? fixedRef : flexibleRef}
                    role="group"
                    aria-labelledby={`${hintId}-${id}`}
                    className={cn(
                      "w-56 max-w-full rounded-lg border-2 border-slate-500 bg-slate-50 p-4 text-sm text-slate-900 dark:bg-slate-900 dark:text-slate-100",
                      fixed ? "h-[13.75rem] overflow-hidden" : "min-h-[13.75rem]",
                    )}
                    style={text}
                  >
                    <p
                      data-part="label"
                      className={cn(
                        "rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white dark:bg-slate-100 dark:text-slate-900",
                        fixed ? "w-32 overflow-hidden whitespace-nowrap" : "w-fit",
                      )}
                    >
                      Free cancellation
                    </p>
                    <p
                      data-part="title"
                      className={cn("mt-3 text-lg font-bold", fixed && "overflow-hidden whitespace-nowrap")}
                      style={{ marginBottom: "0.4em" }}
                    >
                      Evening canal walk
                    </p>
                    <p data-part="first" style={afterParagraph}>
                      See the old mill and the lock cottages as the evening lamps come on.
                    </p>
                    <p data-part="second" style={afterParagraph}>
                      The route is all step-free.
                    </p>
                    <p data-part="price" className="font-semibold">
                      $18 a person
                    </p>
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <LossList loss={loss?.[id] ?? null} />
                  <pre className="mt-4 whitespace-pre-wrap break-words rounded-md bg-slate-900 p-3 text-xs leading-relaxed text-slate-100">
                    <code>{BUILDS[id].css}</code>
                  </pre>
                </div>
              </div>
            </div>
          )
        })}
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </GuideLab>
  )
}

function LossList({ loss }: { loss: Loss | null }) {
  const rows = [
    { name: "Label", lost: loss?.label, problem: "cut off" },
    { name: "Title", lost: loss?.title, problem: "cut off" },
    {
      name: "Description",
      lost: loss ? loss.lines > 0 : undefined,
      problem: `${loss?.lines ?? 0} ${loss?.lines === 1 ? "line" : "lines"} hidden`,
    },
    { name: "Price", lost: loss?.price, problem: "hidden" },
  ]
  return (
    <ul className="space-y-1.5 text-sm text-slate-900 dark:text-slate-100">
      {rows.map((row) => {
        const Icon = row.lost ? XCircle : CheckCircle2
        return (
          <li key={row.name} className="flex items-start gap-2">
            {row.lost === undefined ? (
              <span className="h-5 w-5 shrink-0" />
            ) : (
              <Icon
                className={cn(
                  "h-5 w-5 shrink-0",
                  row.lost ? "text-red-700 dark:text-red-400" : "text-green-700 dark:text-green-400",
                )}
                aria-hidden="true"
              />
            )}
            <span>
              {row.name}:{" "}
              <strong>{row.lost === undefined ? "measuring" : row.lost ? row.problem : "all visible"}</strong>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
