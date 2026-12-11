"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { cn } from "@/lib/utils"

/**
 * The tiles beside the sign-in and sign-up forms: small, live versions of the site's own tools.
 * Purely decorative (the whole panel is aria-hidden and holds nothing focusable), hidden below lg,
 * and every animation stops when the visitor prefers reduced motion.
 */

// Contrast pairs in the site palette, with their real WCAG ratios.
const PAIRS = [
  { bg: "#020617", fg: "#f8fafc", ratio: "19.3:1", level: "AAA" },
  { bg: "#2563eb", fg: "#ffffff", ratio: "5.2:1", level: "AA" },
  { bg: "#1e3a8a", fg: "#bfdbfe", ratio: "7.3:1", level: "AAA" },
  { bg: "#dbeafe", fg: "#1d4ed8", ratio: "5.5:1", level: "AA" },
] as const

const ALT_TEXT = "A refreshable braille display, its pins raised to form a line of braille."
const SCREEN_READER = [
  ["heading, level 1,", "Sign in"],
  ["button,", "Continue with Google"],
  ["edit text,", "Email address, required"],
  ["link,", "Forgot password?"],
] as const
const KEYS = ["Search", "Pricing", "Sign in"]

const MOTION_QUERY = "(prefers-reduced-motion: reduce)"
const canQuery = () => typeof window !== "undefined" && typeof window.matchMedia === "function"
function subscribeMotion(onChange: () => void) {
  if (!canQuery()) return () => {}
  const query = window.matchMedia(MOTION_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
/** True when the visitor prefers reduced motion, or when it cannot be known (then nothing moves). */
function useReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => !canQuery() || window.matchMedia(MOTION_QUERY).matches, () => true)
}

const tile = "relative flex min-h-0 flex-col justify-between overflow-hidden rounded-[22px] p-5 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:fill-mode-both motion-safe:duration-700"
const label = "text-[11px] font-semibold uppercase tracking-[0.08em] opacity-75"

export function AuthShowcase() {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [score, setScore] = useState(0)
  const [typed, setTyped] = useState(0)
  const [lines, setLines] = useState(0)

  useEffect(() => {
    if (reduced) return
    const timers: ReturnType<typeof setTimeout>[] = []
    const cycle = setInterval(() => setStep((s) => s + 1), 1800)
    const count = setInterval(() => setScore((s) => (s >= 98 ? 98 : s + 2)), 24)
    const type = setInterval(() => setTyped((n) => Math.min(n + 1, ALT_TEXT.length)), 38)
    SCREEN_READER.forEach((_, i) => timers.push(setTimeout(() => setLines(i + 1), 600 + i * 700)))
    // The count-up and typing finish within a few seconds; stop their timers then.
    timers.push(setTimeout(() => clearInterval(count), 49 * 24 + 200))
    timers.push(setTimeout(() => clearInterval(type), ALT_TEXT.length * 38 + 200))
    return () => {
      clearInterval(cycle)
      clearInterval(count)
      clearInterval(type)
      timers.forEach(clearTimeout)
    }
  }, [reduced])

  // With reduced motion, show the finished state straight away.
  const shownScore = reduced ? 98 : score
  const shownTyped = reduced ? ALT_TEXT.length : typed
  const shownLines = reduced ? SCREEN_READER.length : lines
  const pair = PAIRS[step % PAIRS.length]
  const focused = step % KEYS.length

  return (
    <div
      aria-hidden="true"
      className="grid h-full min-h-[600px] grid-cols-6 grid-rows-6 gap-3 rounded-[28px] border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950"
    >
      {/* Headline */}
      <div className="col-span-4 row-span-2 flex items-start px-3.5 py-4">
        <p className="text-[clamp(2.5rem,4.2vw,3.9rem)] font-bold leading-[1.02] tracking-[-0.045em] text-slate-950 dark:text-white">
          The tools to build for <span className="text-blue-600 dark:text-blue-400">everyone.</span>
        </p>
      </div>

      {/* Keyboard: a focus ring moving through three controls */}
      <div className={cn(tile, "col-span-2 row-span-2 bg-blue-600 text-white [animation-delay:60ms]")}>
        <p className={label}>Keyboard</p>
        <div className="grid gap-2">
          {KEYS.map((k, i) => (
            <div
              key={k}
              className={cn(
                "flex h-[34px] items-center rounded-[9px] px-3 text-[13px] font-medium text-slate-950 transition-[box-shadow,background-color] duration-200",
                i === focused ? "bg-white shadow-[0_0_0_3px_#020617,0_0_0_6px_#ffffff]" : "bg-white/80",
              )}
            >
              {k}
            </div>
          ))}
        </div>
        <div className="flex gap-1.5 text-xs font-semibold">
          {["Tab", "⇧", "↵"].map((k) => (
            <span key={k} className="rounded-[7px] border-[1.5px] border-b-[3px] border-white px-2 py-0.5">
              {k}
            </span>
          ))}
        </div>
      </div>

      {/* Contrast checker */}
      <div
        className={cn(tile, "col-span-3 row-span-4 transition-colors duration-500 dark:ring-1 dark:ring-inset dark:ring-slate-800 [animation-delay:120ms]")}
        style={{ backgroundColor: pair.bg, color: pair.fg }}
      >
        <p className={label}>Contrast checker</p>
        <p className="text-[clamp(4.5rem,8vw,8rem)] font-bold leading-none tracking-[-0.05em]">Aa</p>
        <div className="flex items-end justify-between">
          <span className="text-4xl font-semibold tabular-nums tracking-[-0.03em]">{pair.ratio}</span>
          <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: pair.fg, color: pair.bg }}>
            {pair.level}
          </span>
        </div>
      </div>

      {/* Audit score */}
      <div className={cn(tile, "col-span-1 row-span-2 border border-slate-200 bg-white text-slate-950 dark:border-slate-800 dark:bg-slate-900 dark:text-white [animation-delay:180ms]")}>
        <p className={label}>Audit score</p>
        <div>
          <p className="text-6xl font-bold leading-none tracking-[-0.05em] tabular-nums">{shownScore}</p>
          <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">WCAG 2.2 AA</p>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div className="h-full rounded-full bg-slate-950 transition-[width] duration-[1600ms] ease-out dark:bg-blue-400" style={{ width: `${shownScore}%` }} />
        </div>
      </div>

      {/* Alt text: a real photo (CC0, Wikimedia Commons) in the site's blue duotone */}
      <div className={cn(tile, "col-span-2 row-span-2 bg-slate-100 text-slate-950 dark:bg-slate-900 dark:text-white [animation-delay:240ms]")}>
        <p className={label}>Alt text</p>
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative, fixed-size local asset */}
        <img
          src="/images/auth/braille-display-duotone.webp"
          alt=""
          width={960}
          height={480}
          className="my-3 min-h-0 w-full flex-1 rounded-[14px] object-cover object-top"
        />
        <p className="min-h-[2.9em] text-[13px] leading-snug">
          <span className="font-semibold">Generated:</span> {ALT_TEXT.slice(0, shownTyped)}
          {shownTyped < ALT_TEXT.length ? <span className="ml-px inline-block h-[1em] w-0.5 translate-y-0.5 animate-pulse bg-slate-950 dark:bg-white" /> : null}
        </p>
      </div>

      {/* Screen reader transcript */}
      <div className={cn(tile, "col-span-3 row-span-2 bg-slate-950 text-slate-50 dark:border dark:border-slate-800 dark:bg-slate-900 [animation-delay:300ms]")}>
        <p className={label}>Screen reader</p>
        <ol className="grid gap-1.5 font-mono text-[13px]">
          {SCREEN_READER.map(([role, name], i) => (
            <li key={name} className={cn("transition-all duration-400", i < shownLines ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0")}>
              <span className="text-blue-400">{role}</span> {name}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
