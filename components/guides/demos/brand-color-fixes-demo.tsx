"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { CheckCircle2, Minus, XCircle } from "lucide-react"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { nudgeForContrast } from "@/lib/color/autofix"
import { formatRatio } from "@/lib/color/contrast-result"
import { contrastRatioWCAG } from "@/lib/color/oklch"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/fix-brand-colors-wcag: one small page in the guide's
 * five example brand colours, where the reader switches on the guide's fixes
 * one at a time and sees which pairs still fail.
 *
 * The page starts broken, which is the point, so it is drawn as an SVG picture
 * with a text alternative that states every colour pair and ratio. No real
 * text on this guide is ever shown below its contrast requirement, and a
 * scanner has nothing to flag. The same figures are real text beside it.
 */

const DARK_TEXT = "#1A1A1A"
const WHITE = "#FFFFFF"
const PAGE = { light: "#FFFFFF", dark: "#121212" }
const PAGE_TEXT = { light: "#1A1A1A", dark: "#F2F2F2" }

type Theme = keyof typeof PAGE

/** Brand and ink values are the guide's own, from its tables. */
const BRANDS = [
  { id: "orange", name: "Orange", hex: "#FF7A1A", ink: "#B65200" },
  { id: "yellow", name: "Yellow", hex: "#FFC400", ink: "#8C6A00" },
  { id: "teal", name: "Teal", hex: "#1AB5A8", ink: "#007D74" },
  { id: "sky", name: "Sky blue", hex: "#3FA9F5", ink: "#0074B5" },
  { id: "green", name: "Light green", hex: "#6CC24A", ink: "#327F00" },
].map((brand) => ({
  ...brand,
  // Fix 4: same hue, darkened only until it reaches 3:1 on white. For orange this gives the guide's #F06F00.
  display: nudgeForContrast(brand.hex, WHITE, { target: 3 }).toUpperCase(),
}))

const FIXES = [
  { id: "label", label: "Fix 1: dark label on the button", hint: "The fill stays the brand colour" },
  { id: "ink", label: "Fix 2: ink shade for the link", hint: "Same hue, darkened to 5:1 on white" },
  { id: "display", label: "Fix 4: mid shade for the headline", hint: "Large bold text needs only 3:1" },
  { id: "dark", label: "Fix 5: own text colours in dark mode", hint: "Dark theme only: goes back to the brand colour" },
] as const

type FixId = (typeof FIXES)[number]["id"]

const card = "rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"

export function BrandColorFixesDemo() {
  const [brandId, setBrandId] = useState("orange")
  const [theme, setTheme] = useState<Theme>("light")
  const [on, setOn] = useState<Record<FixId, boolean>>({ label: false, ink: false, display: false, dark: false })
  const brandName = useId()
  const themeName = useId()
  const hintId = useId()

  const brand = BRANDS.find((b) => b.id === brandId) ?? BRANDS[0]
  const page = PAGE[theme]
  // Fix 5 gives dark mode its own values, so the light-mode shades stop carrying across.
  const ownDark = theme === "dark" && on.dark
  const colors = {
    headline: on.display && !ownDark ? brand.display : brand.hex,
    link: on.ink && !ownDark ? brand.ink : brand.hex,
    label: on.label ? DARK_TEXT : WHITE,
  }
  const pairs = [
    { name: "Headline, large and bold", fg: colors.headline, bg: page, needs: 3 },
    { name: "Link in the text", fg: colors.link, bg: page, needs: 4.5 },
    { name: "Button label on its fill", fg: colors.label, bg: brand.hex, needs: 4.5 },
  ].map((pair) => {
    const ratio = contrastRatioWCAG(pair.fg, pair.bg)
    return { ...pair, ratio, passes: ratio >= pair.needs }
  })
  const failing = pairs.filter((p) => !p.passes).length
  const verdict = failing ? `${failing} of ${pairs.length} pairs fail` : `All ${pairs.length} pairs pass`

  const spoken = useSettledResult(
    `${brand.name}, ${theme} theme. ${verdict}. ${pairs
      .map((p) => `${p.name}: ${formatRatio(p.ratio)} to 1, ${p.passes ? "passes" : "fails"}`)
      .join(". ")}.`,
  )

  return (
    <GuideLab
      id="try-it"
      title="Try It: Fix the Page, Keep the Colour"
      intro={
        <p>
          Here is a page that uses its brand colour the way many do: for the headline, the link and the button. Switch on
          the fixes from this guide one at a time and watch the logo, the fill and the shape in the corner. They never
          change.
        </p>
      }
      notice={[
        <>With no fixes on, all five brand colours fail all three pairs in the light theme, even the 3:1 for large text.</>,
        <>
          The headline shade is closer to the original than the link shade, because it only has to reach 3:1. Small text in
          that shade would fail.
        </>,
        <>
          Turn on fix 2, then switch to the dark theme. The ink that fixed the link on white now fails on {PAGE.dark}. Fix 5
          solves that by using the original brand colour there.
        </>,
        <>The white button label fails in both themes, because the fill behind it is the same in both.</>,
      ]}
      note={
        <>
          <strong>Not shown here:</strong> if your brand team insists on a white label, use the ink shade as the button fill
          (fix 2), and use tints for large surfaces (fix 3). Test your own pair in the{" "}
          <Link href="/tools/contrast-checker" className={demoLink}>
            contrast checker
          </Link>
          , or both themes at once in the{" "}
          <Link href="/tools/dark-mode-contrast-checker" className={demoLink}>
            dark mode contrast checker
          </Link>
          .
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className={card}>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Brand colour</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {BRANDS.map((b) => (
                <label
                  key={b.id}
                  className={cn(
                    "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100",
                    b.id === brandId
                      ? "border-slate-900 bg-slate-100 font-semibold dark:border-slate-100 dark:bg-slate-800"
                      : "border-slate-400 hover:bg-slate-50 dark:border-slate-500 dark:hover:bg-slate-900",
                  )}
                >
                  <input
                    type="radio"
                    name={brandName}
                    value={b.id}
                    checked={b.id === brandId}
                    onChange={() => setBrandId(b.id)}
                    className={cn("h-4 w-4 accent-blue-700 dark:accent-blue-400", demoFocus)}
                  />
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 rounded border border-slate-500 forced-color-adjust-none"
                    style={{ backgroundColor: b.hex }}
                  />
                  {b.name}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-4">
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Fixes to apply</legend>
            <div className="mt-1 space-y-1">
              {FIXES.map((fix) => (
                <div key={fix.id} className="flex items-start gap-3 py-1.5">
                  <input
                    id={`${hintId}-${fix.id}`}
                    type="checkbox"
                    checked={on[fix.id]}
                    aria-describedby={`${hintId}-${fix.id}-hint`}
                    onChange={(event) => setOn((prev) => ({ ...prev, [fix.id]: event.target.checked }))}
                    className={cn("mt-0.5 h-6 w-6 shrink-0 accent-blue-700 dark:accent-blue-400", demoFocus)}
                  />
                  <div className="min-w-0 text-sm">
                    <label
                      htmlFor={`${hintId}-${fix.id}`}
                      className="block cursor-pointer font-medium text-slate-900 dark:text-slate-100"
                    >
                      {fix.label}
                    </label>
                    <span id={`${hintId}-${fix.id}-hint`} className="text-muted-foreground">
                      {fix.hint}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-slate-900 dark:text-white">Page theme</legend>
            <div className="mt-1 flex flex-wrap gap-x-6">
              {(["light", "dark"] as const).map((t) => (
                <label
                  key={t}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm text-slate-900 dark:text-slate-100"
                >
                  <input
                    type="radio"
                    name={themeName}
                    value={t}
                    checked={theme === t}
                    onChange={() => setTheme(t)}
                    className={cn("h-4 w-4 accent-blue-700 dark:accent-blue-400", demoFocus)}
                  />
                  {t === "light" ? "Light" : `Dark (${PAGE.dark})`}
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <svg
            role="img"
            aria-label={`Sample page, ${theme} theme. ${pairs
              .map((p) => `${p.name}: ${p.fg} on ${p.bg}, ${formatRatio(p.ratio)} to 1`)
              .join(". ")}. The logo and a decorative shape stay ${brand.hex}.`}
            viewBox="0 0 400 270"
            className="block w-full rounded-lg border border-slate-400 dark:border-slate-600"
          >
            <rect width="400" height="270" fill={page} />
            <path d="M400 0v118c-46 12-88-4-104-38S300 12 286 0z" fill={brand.hex} />
            <circle cx="36" cy="34" r="11" fill={brand.hex} />
            <path d="M36 23a11 11 0 0 1 0 22z" fill={page} opacity="0.45" />
            <text x="54" y="40" fontSize="17" fontWeight="700" fill={brand.hex}>
              Cratewell
            </text>
            <text fontSize="29" fontWeight="700" fill={colors.headline}>
              <tspan x="24" y="98">Fruit by the crate,</tspan>
              <tspan x="24" y="132">picked this week</tspan>
            </text>
            <text fontSize="15" fill={PAGE_TEXT[theme]}>
              <tspan x="24" y="166">Delivered on Fridays.</tspan>
              <tspan dx="5" fill={colors.link} textDecoration="underline">
                See what is in season
              </tspan>
            </text>
            <rect x="24" y="190" width="136" height="48" rx="8" fill={brand.hex} />
            <text x="92" y="220" fontSize="16" fontWeight="600" textAnchor="middle" fill={colors.label}>
              Order a crate
            </text>
          </svg>

          <div className={card}>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{verdict}</h3>
            <ul className="mt-1 divide-y divide-slate-200 dark:divide-slate-800">
              {pairs.map((pair) => {
                const Icon = pair.passes ? CheckCircle2 : XCircle
                return (
                  <li
                    key={pair.name}
                    className="flex min-h-14 items-center justify-between gap-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  >
                    <span className="min-w-0">
                      {pair.name}
                      <span className="block text-xs text-muted-foreground">
                        <code>{pair.fg}</code> on <code>{pair.bg}</code>, needs {pair.needs}:1
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 tabular-nums">
                      {formatRatio(pair.ratio)}:1
                      <span
                        className={cn(
                          "inline-flex w-14 items-center gap-1 font-semibold",
                          pair.passes ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {pair.passes ? "Pass" : "Fail"}
                      </span>
                    </span>
                  </li>
                )
              })}
              <li className="flex min-h-14 items-center justify-between gap-3 py-1.5 text-sm text-slate-900 dark:text-slate-100">
                <span className="min-w-0">
                  Logo
                  <span className="block text-xs text-muted-foreground">
                    <code>{brand.hex}</code>, part of the brand name
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Minus className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Exempt
                </span>
              </li>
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
