"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { formatRatio } from "@/lib/color/contrast-result"
import { contrastRatioWCAG, hexToOklch, oklchToHex } from "@/lib/color/oklch"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-color-palettes: a small token set where
 * changing one role re-tests every pair that uses it, in light and dark mode
 * separately.
 *
 * Both modes start with every pair passing, so the preview is clean for readers
 * and for scanners when the page loads. A pair only fails after the reader
 * moves a token or picks one of the labeled mistakes.
 */

type Mode = "light" | "dark"
type TokenId = "page" | "surface" | "text" | "primary" | "border" | "ring"
/** Chroma and hue stay with the token, so a trip to black and back keeps its color. */
interface Token {
  hex: string
  l: number
  c: number
  h: number
}
type TokenSet = Record<TokenId, Token>

const token = (hex: string): Token => ({ hex, ...hexToOklch(hex) })

const TOKENS: { id: TokenId; label: string }[] = [
  { id: "page", label: "Page background" },
  { id: "surface", label: "Surface" },
  { id: "text", label: "Body text" },
  { id: "primary", label: "Primary" },
  { id: "border", label: "Input border" },
  { id: "ring", label: "Focus ring" },
]

const START: Record<Mode, TokenSet> = {
  light: {
    page: token("#F8FAFC"),
    surface: token("#FFFFFF"),
    text: token("#334155"),
    primary: token("#1D4ED8"),
    border: token("#64748B"),
    ring: token("#C2410C"),
  },
  dark: {
    page: token("#0F172A"),
    surface: token("#1E293B"),
    text: token("#E2E8F0"),
    primary: token("#7DB4FC"),
    border: token("#94A3B8"),
    ring: token("#FDBA74"),
  },
}

/** The button label is fixed per mode: white in light, near-black in dark. */
const BUTTON_LABEL: Record<Mode, string> = { light: "#FFFFFF", dark: "#0F172A" }

const MISTAKES: Record<Mode, { label: string; token: TokenId; hex: string }[]> = {
  light: [
    { label: "Bright accent", token: "primary", hex: "#0EA5E9" },
    { label: "Pale input border", token: "border", hex: "#CBD5E1" },
  ],
  dark: [
    { label: "Reuse the light-mode primary", token: "primary", hex: "#1D4ED8" },
    { label: "Lighter card surface", token: "surface", hex: "#475569" },
  ],
}

interface Pair {
  name: string
  needs: number
  uses: TokenId[]
  ratio: number
}

function testPairs(set: TokenSet, mode: Mode): Pair[] {
  const ratio = (a: string, b: string) => contrastRatioWCAG(a, b)
  return [
    { name: "Body text on surface", needs: 4.5, uses: ["text", "surface"], ratio: ratio(set.text.hex, set.surface.hex) },
    { name: "Link (primary) on surface", needs: 4.5, uses: ["primary", "surface"], ratio: ratio(set.primary.hex, set.surface.hex) },
    { name: "Button label on primary", needs: 4.5, uses: ["primary"], ratio: ratio(BUTTON_LABEL[mode], set.primary.hex) },
    { name: "Input border on surface", needs: 3, uses: ["border", "surface"], ratio: ratio(set.border.hex, set.surface.hex) },
    { name: "Focus ring on page background", needs: 3, uses: ["ring", "page"], ratio: ratio(set.ring.hex, set.page.hex) },
  ]
}

const card = "rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"

export function PaletteRolesDemo() {
  const [mode, setMode] = useState<Mode>("light")
  const [sets, setSets] = useState(START)
  const [selected, setSelected] = useState<TokenId>("primary")
  const modeName = useId()
  const tokenName = useId()
  const sliderId = useId()

  const set = sets[mode]
  const current = set[selected]
  const label = TOKENS.find((t) => t.id === selected)?.label ?? ""
  const percent = Math.round(current.l * 100)
  const pairs = testPairs(set, mode)
  const failing = pairs.filter((p) => p.ratio < p.needs)
  const touched = pairs.filter((p) => p.uses.includes(selected)).length

  const update = (id: TokenId, next: Token) =>
    setSets((prev) => ({ ...prev, [mode]: { ...prev[mode], [id]: next } }))

  const spoken = useSettledResult(
    `${mode === "light" ? "Light" : "Dark"} mode, ${label} ${current.hex}. ${
      failing.length
        ? `${failing.length} of ${pairs.length} pairs fail: ${failing.map((p) => `${p.name}, ${formatRatio(p.ratio)} to 1`).join("; ")}.`
        : `All ${pairs.length} pairs pass.`
    }`,
  )

  return (
    <GuideLab
      id="try-it"
      title="Try It: Change One Token, See Every Pair It Touches"
      intro={
        <p>
          A swatch cannot pass or fail on its own. Pick a color role, move its lightness, and watch the pairs that use it.
          Both modes start with every pair passing.
        </p>
      }
      notice={[
        <>
          One token is tested in several places. Primary is a link color and a button fill, so a bright accent fails twice.
        </>,
        <>
          The pale border looks fine as a swatch. It fails because it is the only thing that shows where the input is, which
          needs 3:1.
        </>,
        <>
          Switch modes after breaking one. The other is unaffected, because each mode has its own tokens and needs its own
          test.
        </>,
        <>In dark mode, making the card surface lighter hurts every pair that sits on it at once.</>,
      ]}
      note={
        <>
          <strong>Try your own colors:</strong> the{" "}
          <Link href="/tools/color-palette-generator" className={demoLink}>
            palette generator
          </Link>{" "}
          builds a token set from a brand color, and the{" "}
          <Link href="/tools/contrast-checker" className={demoLink}>
            contrast checker
          </Link>{" "}
          tests one pair at a time. Ratios here are cut off at two decimals, never rounded up, so 4.499:1 shows as 4.49:1 and
          fails.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Mode</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {(["light", "dark"] as const).map((m) => (
                <label key={m} className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                  <input
                    type="radio"
                    name={modeName}
                    value={m}
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className={cn("h-4 w-4 accent-blue-700 dark:accent-blue-400", demoFocus)}
                  />
                  {m === "light" ? "Light" : "Dark"}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Role to change</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {TOKENS.map((t) => (
                <label
                  key={t.id}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100",
                    t.id === selected
                      ? "border-slate-900 bg-slate-100 font-semibold dark:border-slate-100 dark:bg-slate-800"
                      : "border-slate-400 hover:bg-slate-50 dark:border-slate-500 dark:hover:bg-slate-900",
                  )}
                >
                  <input
                    type="radio"
                    name={tokenName}
                    value={t.id}
                    checked={t.id === selected}
                    onChange={() => setSelected(t.id)}
                    className={cn("h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400", demoFocus)}
                  />
                  <span className="min-w-0 flex-1">{t.label}</span>
                  <span
                    aria-hidden="true"
                    className="h-6 w-6 shrink-0 rounded border border-slate-500 forced-color-adjust-none"
                    style={{ backgroundColor: set[t.id].hex }}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <label
            htmlFor={sliderId}
            className="mt-4 flex flex-wrap justify-between gap-x-3 text-sm font-semibold text-slate-900 dark:text-white"
          >
            {label} lightness
            <span className="tabular-nums">
              {percent}% <code className="font-normal">{current.hex.toUpperCase()}</code>
            </span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={100}
            value={percent}
            aria-valuetext={`${percent}%, ${current.hex}`}
            onChange={(event) => {
              const l = Number(event.target.value) / 100
              update(selected, { ...current, l, hex: oklchToHex({ l, c: current.c, h: current.h }) })
            }}
            className={cn("mt-1.5 h-8 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
          />

          <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">Common mistakes to try</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {MISTAKES[mode].map((mistake) => (
              <Button
                key={mistake.label}
                type="button"
                variant="outline"
                onClick={() => {
                  setSelected(mistake.token)
                  update(mistake.token, token(mistake.hex))
                }}
                className="h-auto min-h-10 whitespace-normal border-slate-400 dark:border-slate-500"
              >
                {mistake.label}
              </Button>
            ))}
            <Button type="button" variant="ghost" onClick={() => setSets((prev) => ({ ...prev, [mode]: START[mode] }))}>
              <RotateCcw aria-hidden="true" />
              Reset {mode} mode
            </Button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {/* A picture of a form, not a form: nothing in it can be operated. */}
          <div
            role="img"
            aria-label={`Preview in ${mode} mode: a card with body text, a link and an input, and below it a button shown with its focus ring. The pairs it uses are listed next.`}
            className="rounded-lg border border-slate-400 p-5 text-sm dark:border-slate-600 forced-color-adjust-none"
            style={{ backgroundColor: set.page.hex, color: set.text.hex }}
          >
            <div className="rounded-lg p-4 shadow" style={{ backgroundColor: set.surface.hex }}>
              <p className="text-base font-semibold">Delivery updates</p>
              <p className="mt-1">
                We text you on the day it arrives.{" "}
                <span className="underline underline-offset-2" style={{ color: set.primary.hex }}>
                  How we use your number
                </span>
              </p>
              <p className="mt-3 font-medium">Mobile number</p>
              <div
                className="mt-1 h-10 max-w-60 rounded-md border-2 px-3 py-2 leading-5"
                style={{ borderColor: set.border.hex }}
              >
                555-0142
              </div>
            </div>
            <span
              className="mt-5 inline-block rounded-md px-4 py-2.5 font-semibold"
              style={{
                backgroundColor: set.primary.hex,
                color: BUTTON_LABEL[mode],
                outline: `3px solid ${set.ring.hex}`,
                outlineOffset: 3,
              }}
            >
              Save number
            </span>
          </div>

          <div className={card}>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {failing.length ? `${failing.length} of ${pairs.length} pairs fail` : `All ${pairs.length} pairs pass`}
            </h3>
            <p className="text-sm text-muted-foreground">
              {label} is used in {touched} of them, marked with a bar.
            </p>
            <ul className="mt-2 space-y-1">
              {pairs.map((pair) => {
                const passes = pair.ratio >= pair.needs
                const Icon = passes ? CheckCircle2 : XCircle
                const uses = pair.uses.includes(selected)
                return (
                  <li
                    key={pair.name}
                    className={cn(
                      "flex min-h-11 items-center justify-between gap-3 border-l-4 py-1 pl-3 text-sm text-slate-900 dark:text-slate-100",
                      uses ? "border-blue-700 dark:border-blue-400" : "border-transparent forced-colors:border-[color:Canvas]",
                    )}
                  >
                    <span className="min-w-0">
                      {pair.name}
                      <span className="block text-xs text-muted-foreground">
                        Needs {pair.needs}:1{uses ? <span className="sr-only">, uses {label}</span> : null}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 tabular-nums">
                      {formatRatio(pair.ratio)}:1
                      <span
                        className={cn(
                          "inline-flex w-14 items-center gap-1 font-semibold",
                          passes ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {passes ? "Pass" : "Fail"}
                      </span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </GuideLab>
  )
}
