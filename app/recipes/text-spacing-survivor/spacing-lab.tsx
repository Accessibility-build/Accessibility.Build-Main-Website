"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import styles from "./spacing.module.css"

type Variant = "broken" | "survivor"
type Part = { key: string; label: string; lost: boolean }

const PARTS = [
  { key: "tile", label: "Description and price" },
  { key: "tabs", label: "Tab labels" },
  { key: "badge", label: "Badge" },
  { key: "cta", label: "Button label" },
  { key: "title", label: "Title clear of the badge" },
] as const

/** True when an element's content is bigger than the box that shows it. */
const overflows = (el: Element | null) =>
  !!el && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)

/** True when the visible text of `text` runs under `cover`. */
function textUnder(text: Element | null, cover: Element | null) {
  if (!text || !cover) return false
  const range = document.createRange()
  range.selectNodeContents(text)
  const c = cover.getBoundingClientRect()
  return [...range.getClientRects()].some((r) => r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom)
}

function measure(root: HTMLElement | null): Part[] {
  const q = (k: string) => root?.querySelectorAll(`[data-part="${k}"]`) ?? []
  const lost = {
    tile: [...q("tile")].some(overflows),
    tabs: [...q("tab")].some(overflows),
    badge: [...q("badge")].some(overflows),
    cta: [...q("cta")].some(overflows),
    title: textUnder(root?.querySelector('[data-part="title"]') ?? null, root?.querySelector('[data-part="badge"]') ?? null),
  }
  return PARTS.map((p) => ({ ...p, lost: lost[p.key] }))
}

function Specimen({ variant }: { variant: Variant }) {
  return (
    <div data-variant={variant} className={cn(styles.tile, styles[variant])} data-part="tile">
      <span className={styles.badge} data-part="badge">
        New
      </span>
      <h4 data-part="title">Split keyboard with wrist rest</h4>
      <div className={styles.tabs}>
        {["Overview", "Specs", "Reviews"].map((t) => (
          <span key={t} className={styles.tab} data-part="tab">
            {t}
          </span>
        ))}
      </div>
      <p>Two halves you can angle apart, quiet switches and a soft palm rest for long typing days.</p>
      <p className={styles.price}>$129</p>
      <span className={styles.cta} data-part="cta">
        Add to basket
      </span>
    </div>
  )
}

export function SpacingLab() {
  const [on, setOn] = useState(false)
  const [m, setM] = useState(1)
  const [results, setResults] = useState<Record<Variant, Part[]>>({ broken: [], survivor: [] })
  const [summary, setSummary] = useState("")
  const brokenRef = useRef<HTMLDivElement>(null)
  const survivorRef = useRef<HTMLDivElement>(null)
  const sliderId = useId()

  const run = useCallback(() => {
    const next = { broken: measure(brokenRef.current), survivor: measure(survivorRef.current) }
    setResults(next)
    const count = (v: Variant) => next[v].filter((p) => p.lost).length
    setSummary(
      on
        ? `Spacing at ${m === 1 ? "the WCAG minimum" : `${m} times the WCAG minimum`}. The px version loses ${count("broken")} of ${PARTS.length} parts. The survivor loses ${count("survivor")}.`
        : `Spacing off. The px version loses ${count("broken")} of ${PARTS.length} parts. The survivor loses ${count("survivor")}.`,
    )
  }, [on, m])

  // Measure after the browser has laid out the new spacing, and again whenever the columns resize.
  useEffect(() => {
    const frame = requestAnimationFrame(run)
    const ro = new ResizeObserver(() => requestAnimationFrame(run))
    if (brokenRef.current) ro.observe(brokenRef.current)
    if (survivorRef.current) ro.observe(survivorRef.current)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
    }
  }, [run])

  // Outline each lost part so the reader can see what disappeared.
  useEffect(() => {
    for (const root of [brokenRef.current, survivorRef.current]) {
      root?.querySelectorAll("[data-part]").forEach((el) => {
        const part = el.getAttribute("data-part")
        const lost = part === "title" ? false : overflows(el)
        el.classList.toggle(styles.clipped, on && lost)
      })
    }
  }, [results, on])

  const column = (variant: Variant, ref: React.RefObject<HTMLDivElement | null>, title: string, note: string) => {
    const lost = results[variant].filter((p) => p.lost).length
    return (
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-black text-stone-900 dark:text-white">{title}</h3>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 font-mono text-xs font-bold",
              lost ? "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200" : "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
            )}
          >
            {lost ? `${lost} lost` : "Nothing lost"}
          </span>
        </div>
        <p className="mb-4 text-sm text-stone-700 dark:text-stone-300">{note}</p>
        <div ref={ref} className={cn(on && styles.spaced)} style={{ ["--m" as string]: m }}>
          <Specimen variant={variant} />
        </div>
        <ul className="mt-4 space-y-1.5 text-sm">
          {results[variant].map((p) => (
            <li key={p.key} className="flex items-center justify-between gap-3 border-b border-dashed border-stone-300 pb-1.5 dark:border-stone-700">
              <span className="text-stone-800 dark:text-stone-200">{p.label}</span>
              <span className={cn("font-mono text-xs font-bold", p.lost ? "text-rose-700 dark:text-rose-300" : "text-emerald-800 dark:text-emerald-300")}>
                {p.lost ? (p.key === "title" ? "Overlapped" : "Clipped") : "Fits"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 rounded-3xl border-2 border-stone-900 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-stone-500 dark:bg-stone-900">
        <button
          type="button"
          aria-pressed={on}
          onClick={() => setOn((v) => !v)}
          className={cn(
            "inline-flex min-h-12 items-center gap-3 rounded-full border-2 px-5 text-base font-bold",
            on ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900" : "border-stone-900 bg-white text-stone-900 dark:border-stone-400 dark:bg-stone-950 dark:text-white",
          )}
        >
          <span aria-hidden="true" className={cn("relative h-6 w-11 rounded-full border-2", on ? "border-white bg-[#9d174d] dark:border-stone-900" : "border-stone-500 bg-stone-200 dark:bg-stone-700")}>
            <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-white", on ? "left-[1.375rem]" : "left-0.5")} />
          </span>
          Apply WCAG text spacing
        </button>
        <div className="min-w-0 sm:w-72">
          <label htmlFor={sliderId} className="flex justify-between text-sm font-semibold text-stone-900 dark:text-white">
            Push past the minimum
            <span className="font-mono text-stone-700 dark:text-stone-300">{m}×</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={1}
            max={2}
            step={0.25}
            value={m}
            disabled={!on}
            onChange={(e) => setM(Number(e.target.value))}
            aria-describedby={`${sliderId}-hint`}
            className="mt-2 w-full accent-[#9d174d] disabled:opacity-50"
          />
          <p id={`${sliderId}-hint`} className="mt-1 text-xs text-stone-600 dark:text-stone-400">
            1× is what WCAG asks for. Go further and the survivor keeps growing.
          </p>
        </div>
      </div>

      <p role="status" className="sr-only">
        {summary}
      </p>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {column("broken", brokenRef, "Sized in px", "Fixed heights and widths, with overflow hidden so nothing spills out.")}
        {column("survivor", survivorRef, "The survivor", "Minimum sizes and em padding: the text decides how big each box is.")}
      </div>
    </div>
  )
}
