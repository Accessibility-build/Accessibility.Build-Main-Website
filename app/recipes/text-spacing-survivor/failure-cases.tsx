"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import styles from "./spacing.module.css"

const code = "rounded bg-stone-100 px-1 font-mono text-[0.9em] text-stone-900 dark:bg-stone-800 dark:text-stone-100"

/*
 * Each example is drawn at a fixed size in rem, the way a design sizes a part to fit its text, so it
 * behaves the same on every screen: it fits at normal spacing and runs out of room with WCAG's.
 * Every verdict is measured live, never assumed.
 */

const overflows = (el: Element | null) => !!el && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)

function textUnder(text: Element | null, cover: Element | null) {
  if (!text || !cover) return false
  const range = document.createRange()
  range.selectNodeContents(text)
  const c = cover.getBoundingClientRect()
  return [...range.getClientRects()].some((r) => r.right > c.left && r.left < c.right && r.bottom > c.top && r.top < c.bottom)
}

/** True when the placeholder is wider than the room inside the field. Measured with a mirror. */
function placeholderCut(input: HTMLInputElement | null, mirror: HTMLElement | null) {
  if (!input || !mirror) return false
  const cs = getComputedStyle(input)
  // From the border box: input clientWidth is unreliable across browsers.
  const room =
    input.getBoundingClientRect().width -
    ["borderLeftWidth", "borderRightWidth", "paddingLeft", "paddingRight"].reduce((sum, k) => sum + parseFloat(cs[k as keyof CSSStyleDeclaration] as string), 0)
  return mirror.getBoundingClientRect().width > room + 1
}

// One string for the pixels and for the text alternative, so the two cannot drift apart.
const CANVAS_TEXT = "Sales up 12% this quarter"

/**
 * Real canvas text: it is pixels, so no style override can respace it.
 * Drawn once and never animated, so there is no motion for prefers-reduced-motion to stop.
 */
function CanvasLabel() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const ratio = window.devicePixelRatio || 1
    canvas.width = 240 * ratio
    canvas.height = 44 * ratio
    ctx.scale(ratio, ratio)
    ctx.fillStyle = "#f5f5f4"
    ctx.beginPath()
    ctx.roundRect(0, 0, 240, 44, 8)
    ctx.fill()
    ctx.fillStyle = "#1c1917"
    ctx.font = "600 14px system-ui, sans-serif"
    ctx.fillText(CANVAS_TEXT, 12, 27)
  }, [])
  return <canvas ref={ref} role="img" aria-label={CANVAS_TEXT} className="h-11 w-[240px] max-w-full" />
}

type Verdict = "Clipped" | "Overlapped" | "Cut off" | "Fits" | "Not covered" | ""

export function FailureCases() {
  const [on, setOn] = useState(false)
  const [v, setV] = useState<Record<string, Verdict>>({})
  const clampRef = useRef<HTMLParagraphElement>(null)
  const titleRef = useRef<HTMLParagraphElement>(null)
  const badgeRef = useRef<HTMLSpanElement>(null)
  const navRef = useRef<HTMLUListElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mirrorRef = useRef<HTMLSpanElement>(null)

  const run = useCallback(() => {
    setV({
      clamp: overflows(clampRef.current) ? "Clipped" : "Fits",
      overlay: textUnder(titleRef.current, badgeRef.current) ? "Overlapped" : "Fits",
      nav: overflows(navRef.current) ? "Cut off" : "Fits",
      placeholder: placeholderCut(inputRef.current, mirrorRef.current) ? "Cut off" : "Fits",
      canvas: "Not covered",
    })
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(run)
    return () => cancelAnimationFrame(frame)
  }, [on, run])

  const CASES = [
    {
      id: "clamp",
      kind: "Fails",
      title: "Truncated text loses words",
      body: (
        <>
          A <code className={code}>line-clamp</code> of two lines holds fewer words once spacing widens the text, and the rest is hidden.
          W3C says truncation fails unless there is a way to show the rest, such as a Read more link.
        </>
      ),
      demo: (
        <p ref={clampRef} className={cn(styles.clamp, "w-[16rem] max-w-full text-sm text-stone-800 dark:text-stone-200")}>
          Quiet switches, a soft palm rest and two halves you can angle apart.
        </p>
      ),
    },
    {
      id: "overlay",
      kind: "Fails",
      title: "Positioned labels cover text",
      body: (
        <>
          A label placed with <code className={code}>position: absolute</code> stays put while the text beside it grows, so the two
          overlap. W3C names this in failure F104. Reserve room for the label, or put it in the flow.
        </>
      ),
      demo: (
        <div className="relative w-[15rem] max-w-full rounded-xl border border-stone-300 p-3 dark:border-stone-700">
          <span ref={badgeRef} className="absolute right-3 top-3 rounded-full bg-[#9d174d] px-2 text-xs font-bold text-white">
            Sale
          </span>
          <p ref={titleRef} className="m-0 whitespace-nowrap text-sm font-semibold text-stone-900 dark:text-white">
            Wireless travel mouse
          </p>
        </div>
      ),
    },
    {
      id: "nav",
      kind: "Fails",
      title: "A row that cannot wrap hides its last item",
      body: (
        <>
          A menu sized to its labels, with <code className={code}>overflow: hidden</code> and no wrapping, pushes its last link out of
          sight once the labels widen. Let the row wrap, or give it room to scroll.
        </>
      ),
      demo: (
        <ul ref={navRef} className="m-0 flex w-[14.5rem] max-w-full list-none gap-1 overflow-hidden whitespace-nowrap rounded-lg bg-stone-100 p-0 dark:bg-stone-800">
          {["Home", "Shop", "Deals", "Help"].map((t) => (
            <li key={t} className="px-2 py-1.5 text-sm font-semibold text-stone-900 dark:text-white">
              {t}
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "placeholder",
      kind: "Fails",
      title: "Placeholders are cut off in fixed-width fields",
      body: (
        <>
          A field sized to its placeholder cuts the hint short once the letters spread, and the reader cannot scroll to the rest. Give
          fields room to grow, and keep instructions in a visible label rather than the placeholder.
        </>
      ),
      demo: (
        <div className="relative">
          <input
            ref={inputRef}
            aria-label="Search recipes"
            placeholder="Search all recipes"
            className="block w-[10rem] max-w-full rounded-lg border border-stone-500 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-600 dark:bg-stone-950 dark:text-white dark:placeholder:text-stone-400"
          />
          {/* An invisible copy of the placeholder, measured to see whether it still fits. */}
          <span ref={mirrorRef} aria-hidden="true" className="invisible absolute left-0 top-0 whitespace-nowrap text-sm">
            Search all recipes
          </span>
        </div>
      ),
    },
    {
      id: "canvas",
      kind: "Out of scope",
      title: "Text drawn in canvas never moves",
      body: (
        <>
          W3C treats canvas text as an image of text, so 1.4.12 does not cover it, but readers still cannot respace it. Keep real text in
          HTML (see 1.4.5 Images of Text).
        </>
      ),
      demo: (
        <figure className="m-0">
          <CanvasLabel />
          <figcaption className="mt-1 text-xs text-stone-600 dark:text-stone-400">Drawn in a canvas element</figcaption>
        </figure>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => setOn((x) => !x)}
        className={cn(
          "inline-flex min-h-11 items-center rounded-full border-2 px-5 font-bold",
          on ? "border-stone-900 bg-stone-900 text-white dark:border-white dark:bg-white dark:text-stone-900" : "border-stone-900 bg-white text-stone-900 dark:border-stone-400 dark:bg-stone-950 dark:text-white",
        )}
      >
        Apply WCAG text spacing to these examples
      </button>
      {/* grid-cols-1 and min-w-0: without them the 16rem example below sets the column width and the page scrolls sideways at 320px. */}
      <ol className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {CASES.map((c, i) => {
          const verdict = v[c.id] ?? ""
          const bad = verdict && verdict !== "Fits" && verdict !== "Not covered"
          return (
            <li key={c.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-stone-300 bg-white p-5 dark:border-stone-700 dark:bg-stone-900">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#9d174d] dark:text-pink-300">
                  {c.kind} · {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-1 text-lg font-black text-stone-900 dark:text-white">{c.title}</h3>
                <p className="mt-2 text-stone-700 dark:text-stone-300">{c.body}</p>
              </div>
              <div className="mt-auto space-y-2">
                {/* Under 375px the panel runs to the card's edges, which leaves 262px inside at a 320px
                    screen: room for the widest example (16rem) at its full size, so the verdicts stay true. */}
                <div className={cn("-mx-5 bg-stone-50 p-3 xs2:mx-0 xs2:rounded-xl dark:bg-stone-950", on && styles.spaced)}>{c.demo}</div>
                <p className="flex justify-between text-sm">
                  <span className="text-stone-700 dark:text-stone-300">With spacing {on ? "on" : "off"}</span>
                  <span
                    className={cn(
                      "font-mono text-xs font-bold",
                      bad ? "text-rose-700 dark:text-rose-300" : "text-emerald-800 dark:text-emerald-300",
                      verdict === "Not covered" && "text-stone-700 dark:text-stone-300",
                    )}
                  >
                    {verdict}
                  </span>
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
