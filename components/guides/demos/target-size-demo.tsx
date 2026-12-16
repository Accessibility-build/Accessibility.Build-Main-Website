"use client"

import { useCallback, useEffect, useId, useRef, useState, type MouseEvent, type ReactNode } from "react"
import Link from "next/link"
import { Archive, CheckCircle2, Circle, Flag, Reply, Trash2, XCircle } from "lucide-react"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/mobile-accessibility, section 1: a crowded icon toolbar
 * the reader can enlarge and space apart. The WCAG 2.5.8 result is computed
 * from getBoundingClientRect() on the real buttons, including when the toolbar
 * wraps on a narrow screen, so it is a measurement and not a formula.
 */

const FLOOR = 24
// The same allowance axe-core uses for sub-pixel layout.
const SLACK = 0.05

const TOOLS = [
  { name: "Reply", Icon: Reply },
  { name: "Archive", Icon: Archive },
  { name: "Delete", Icon: Trash2 },
  { name: "Flag", Icon: Flag },
]

const PRESETS = [
  { name: "Crowded", size: 16, gap: 0 },
  { name: "Small but spaced", size: 16, gap: 8 },
  { name: "WCAG floor", size: 24, gap: 0 },
  { name: "Comfortable", size: 48, gap: 8 },
]

interface Box {
  x: number
  y: number
  w: number
  h: number
}

interface Result extends Box {
  how: "size" | "spacing" | "fail"
  /** Names of the targets this one's circle runs into. */
  hits: string[]
}

const isSmall = (b: Box) => b.w < FLOOR - SLACK || b.h < FLOOR - SLACK

/**
 * 2.5.8 for a set of targets. An undersized target passes when a 24px circle
 * centered on it touches no other target, and no other undersized target's circle.
 */
function checkTargets(boxes: Box[]): Result[] {
  const r = FLOOR / 2
  return boxes.map((a, i) => {
    if (!isSmall(a)) return { ...a, how: "size", hits: [] }
    const cx = a.x + a.w / 2
    const cy = a.y + a.h / 2
    const hits = boxes.flatMap((b, j) => {
      if (i === j) return []
      const dx = Math.max(b.x - cx, 0, cx - (b.x + b.w))
      const dy = Math.max(b.y - cy, 0, cy - (b.y + b.h))
      const meetsTarget = Math.hypot(dx, dy) < r - SLACK
      const meetsCircle = isSmall(b) && Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy) < FLOOR - SLACK
      return meetsTarget || meetsCircle ? [TOOLS[j].name] : []
    })
    return { ...a, how: hits.length ? "fail" : "spacing", hits }
  })
}

const START = { size: 44, gap: 8 }

// What the starting layout measures, so the server-rendered page already has the answer.
const FIRST: Result[] = TOOLS.map((_, i) => ({ x: i * 52, y: 0, w: 44, h: 44, how: "size", hits: [] }))

const px = (n: number) => `${Math.round(n * 10) / 10}`

export function TargetSizeDemo() {
  const [size, setSize] = useState(START.size)
  const [gap, setGap] = useState(START.gap)
  const [guides, setGuides] = useState(true)
  const [results, setResults] = useState<Result[]>(FIRST)
  const [pressed, setPressed] = useState("")
  const barRef = useRef<HTMLDivElement>(null)
  const uid = useId()

  const measure = useCallback(() => {
    const bar = barRef.current
    if (!bar) return
    const origin = bar.getBoundingClientRect()
    const boxes = [...bar.querySelectorAll("button")].map((button) => {
      const r = button.getBoundingClientRect()
      return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height }
    })
    setResults(checkTargets(boxes))
  }, [])

  // After each change has been laid out, and whenever the toolbar's width changes.
  useEffect(() => {
    const frame = requestAnimationFrame(measure)
    return () => cancelAnimationFrame(frame)
  }, [measure, size, gap])

  useEffect(() => {
    if (!barRef.current) return
    const observer = new ResizeObserver(measure)
    observer.observe(barRef.current)
    return () => observer.disconnect()
  }, [measure])

  const smallest = Math.min(...results.flatMap((r) => [r.w, r.h]))
  const failing = results.some((r) => r.how === "fail")
  const spaced = results.some((r) => r.how === "spacing")

  const onToolbarClick = (event: MouseEvent<HTMLDivElement>) => {
    const button = (event.target as Element).closest("button")
    setPressed(button ? `You pressed ${button.getAttribute("aria-label")}.` : "Missed. That landed between the targets, so nothing happened.")
  }

  return (
    <GuideLab
      id="try-it"
      title="Try It: Resize the Targets, Watch the 24px Check"
      intro={
        <p>
          This is a mail toolbar with four icon buttons. Change how big the
          targets are and how far apart they sit. The result is measured from the
          buttons on this page each time, the way{" "}
          <Link href="/wcag/2-5-8" className={demoLink}>
            2.5.8 Target Size (Minimum)
          </Link>{" "}
          describes it. If you are on a phone, try to press Archive with your
          thumb in each setting.
        </p>
      }
      notice={[
        <>
          <strong>The icon never grows.</strong> It stays 16px at every setting.
          Only the hit area changes, which is what the{" "}
          <code>.icon-button</code> code in{" "}
          <a href="#touch-targets" className={demoLink}>section 1</a> does.
        </>,
        <>
          <strong>Crowded fails, and 8px of space fixes it on paper.</strong> With
          16px targets and an 8px gap, the 24px circles no longer overlap, so the
          spacing exception applies. Each target is still only 16px to hit.
        </>,
        <>
          <strong>24px passes with no gap at all.</strong> A target that is big
          enough does not need space around it. It is still about half the 44pt and 48dp the platforms recommend.
        </>,
      ]}
      note={
        <>
          <strong>What an automated scan says:</strong> axe-core has a{" "}
          <code>target-size</code> rule, but it is switched off by default, so a
          clean scan tells you nothing about this until you turn it on.
          Lighthouse turns it on for you. The check here does not cover the
          other exceptions in 2.5.8, such as links inside a sentence, and it
          counts one CSS pixel as one pt or dp, which is true on a phone at the
          default zoom. To grow a target without changing how it looks, see{" "}
          <Link href="/recipes/invisible-hit-area" className={demoLink}>
            the invisible hit area
          </Link>
          .
        </>
      }
    >
      <fieldset>
        <legend className="text-sm font-semibold text-slate-900 dark:text-white">Start from a common toolbar</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((p) => {
            const on = p.size === size && p.gap === gap
            const Icon = on ? CheckCircle2 : Circle
            return (
              <button
                key={p.name}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSize(p.size)
                  setGap(p.gap)
                }}
                className={cn(
                  demoFocus,
                  "inline-flex min-h-11 items-center gap-1.5 rounded-md border px-3 py-1.5 text-left text-sm font-medium",
                  on
                    ? "border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
                    : "border-slate-500 bg-white text-slate-800 hover:bg-slate-100 dark:border-slate-400 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {p.name}: {p.size}px, {p.gap ? `${p.gap}px gap` : "no gap"}
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <ExamplePage label="Example toolbar" className="flex flex-col">
          <div className="grid min-h-[9.5rem] place-items-center py-4">
            {/* Clicks in the gaps count as misses, so the listener sits on the bar. Keyboard presses reach it as clicks on the buttons. */}
            <div
              ref={barRef}
              role="group"
              aria-label="Example mail toolbar"
              onClick={onToolbarClick}
              className="relative flex w-full flex-wrap justify-center"
              style={{ gap }}
            >
              {TOOLS.map(({ name, Icon }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  style={{ width: size, height: size }}
                  className={cn(
                    demoFocus,
                    "inline-flex shrink-0 touch-manipulation items-center justify-center rounded-[3px] bg-blue-100 text-blue-900 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-100 dark:hover:bg-blue-800",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ))}
              {guides ? (
                <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
                  <Circles results={results} />
                </svg>
              ) : null}
            </div>
          </div>
          <p role="status" className="min-h-10 text-sm text-muted-foreground">
            {pressed || "Press a button to see whether you hit the one you meant."}
          </p>
          <div className="mt-3 flex-1 border-t border-slate-200 pt-3 dark:border-slate-800">
            <p className="text-xs font-semibold text-muted-foreground">The same toolbar, enlarged</p>
            <Enlarged results={results} circles={guides} />
          </div>
        </ExamplePage>

        <div className="rounded-lg border border-slate-300 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
          <Slider id={`${uid}-size`} label="Target size" value={size} min={16} max={48} onChange={setSize} />
          <Slider id={`${uid}-gap`} label="Gap between targets" value={gap} min={0} max={24} onChange={setGap} />
          <label className="mt-3 flex min-h-10 cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={guides}
              onChange={(e) => setGuides(e.target.checked)}
              className={cn(demoFocus, "h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400")}
            />
            Show a 24px circle on each target
          </label>
          <ul className="mt-2 divide-y divide-slate-200 border-t border-slate-200 text-sm dark:divide-slate-800 dark:border-slate-800">
            <Standard pass={!failing} status>
              <strong>WCAG 2.5.8, 24px (AA):</strong>{" "}
              {failing ? "fails, the circles overlap" : spaced ? "passes on spacing alone" : "passes on size"}
            </Standard>
            <Standard pass={smallest >= 44 - SLACK}>
              <strong>Apple, 44pt:</strong> {smallest >= 44 - SLACK ? "met" : "not met"}
            </Standard>
            <Standard pass={smallest >= 48 - SLACK}>
              <strong>Google, 48dp:</strong> {smallest >= 48 - SLACK ? "met" : "not met"}
            </Standard>
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-slate-300 bg-white p-4 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:p-5">
        <table className="w-full text-left text-sm">
          <caption className="pb-2 text-left text-base font-semibold">Measured on this page</caption>
          <thead>
            <tr>
              <th scope="col" className="py-2 pr-3 font-semibold">Target</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Size in CSS px</th>
              <th scope="col" className="py-2 font-semibold">2.5.8</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={TOOLS[i].name} className="border-t border-slate-200 align-top dark:border-slate-800">
                <th scope="row" className="py-2 pr-3 font-normal">{TOOLS[i].name}</th>
                <td className="py-2 pr-3 tabular-nums">{px(r.w)} by {px(r.h)}</td>
                <td className="py-2">
                  {r.how === "size"
                    ? "Passes, 24px or more"
                    : r.how === "spacing"
                      ? "Passes, its circle is clear"
                      : `Fails, its circle meets ${r.hits.join(" and ")}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GuideLab>
  )
}

/** Drawn at the measured centers. Overlapping circles are solid red, clear ones dashed. */
function Circles({ results }: { results: Result[] }) {
  return results.map((r, i) => (
    <circle
      key={i}
      cx={r.x + r.w / 2}
      cy={r.y + r.h / 2}
      r={FLOOR / 2}
      fill="none"
      strokeWidth={r.how === "fail" ? 2 : 1.5}
      strokeDasharray={r.how === "fail" ? undefined : "3 2"}
      className={cn(
        "[vector-effect:non-scaling-stroke]",
        r.how === "fail" ? "stroke-red-700 dark:stroke-red-400" : "stroke-slate-700 dark:stroke-slate-200",
      )}
    />
  ))
}

/** The measured boxes again, scaled up to fit. A 16px target is hard to see at its real size. */
function Enlarged({ results, circles }: { results: Result[]; circles: boolean }) {
  const pad = 6
  const left = Math.min(...results.map((r) => r.x)) - pad
  const top = Math.min(...results.map((r) => r.y)) - pad
  const right = Math.max(...results.map((r) => r.x + r.w)) + pad
  const bottom = Math.max(...results.map((r) => r.y + r.h)) + pad
  return (
    <svg
      aria-hidden="true"
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      className="mt-2 h-32 w-full"
    >
      {results.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} className="fill-blue-200 stroke-blue-900 [vector-effect:non-scaling-stroke] dark:fill-blue-900 dark:stroke-blue-100" />
      ))}
      {circles ? <Circles results={results} /> : null}
    </svg>
  )
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}) {
  return (
    <div className="mb-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          {label}
        </label>
        <span aria-hidden="true" className="tabular-nums">{value}px</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        aria-valuetext={`${value} pixels`}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn(demoFocus, "mt-1 h-8 w-full cursor-pointer rounded accent-blue-700 dark:accent-blue-400")}
      />
    </div>
  )
}

function Standard({ pass, status, children }: { pass: boolean; status?: boolean; children: ReactNode }) {
  const Icon = pass ? CheckCircle2 : XCircle
  return (
    <li className="flex min-h-11 items-center gap-2 py-2">
      <Icon
        className={cn("h-5 w-5 shrink-0", pass ? "text-green-700 dark:text-green-400" : "text-red-700 dark:text-red-400")}
        aria-hidden="true"
      />
      {/* Only the 2.5.8 line is a status: it changes when the answer does, not on every step of a slider. */}
      <span role={status ? "status" : undefined}>{children}</span>
    </li>
  )
}
