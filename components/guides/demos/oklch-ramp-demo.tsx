"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { apcaContrast } from "@/lib/color/apca"
import { formatLc, formatRatio } from "@/lib/color/contrast-result"
import { hslToHex } from "@/lib/color/harmony-palette"
import { contrastRatioWCAG, hexToRgb, oklchToHex } from "@/lib/color/oklch"
import { generateScale, STOPS } from "@/lib/color/scales"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/oklch-apca-color-systems: the guide's 11-stop ramp,
 * driven by lightness (the stop), chroma and hue. The chosen stop is repeated
 * at twelve hues in OKLCH and in HSL, with white-text contrast plotted for
 * each, so the reader can see what equal lightness buys and where it stops.
 *
 * No text sits on the swatches, so nothing here depends on reading a low
 * contrast sample.
 */

const WHITE = "#FFFFFF"
const HUES = Array.from({ length: 12 }, (_, i) => i * 30)
/** Target lightness for stops 50 to 950, from the table in the guide. */
const STOP_LIGHTNESS = [0.985, 0.965, 0.925, 0.87, 0.78, 0.68, 0.585, 0.5, 0.42, 0.34, 0.23]
const TEXT_MINIMUM = 4.5

const onWhiteText = (hex: string) => contrastRatioWCAG(WHITE, hex)

const card = "rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"

export function OklchRampDemo() {
  const [step, setStep] = useState(7)
  const [chroma, setChroma] = useState(0.17)
  const [hue, setHue] = useState(260)

  const stop = STOPS[step]
  const ramp = generateScale({ hue, peakChroma: chroma })
  const chosen = ramp[stop]
  // Equal OKLCH lightness: the same stop of the same ramp, at twelve hues.
  const oklchRow = HUES.map((h) => generateScale({ hue: h, peakChroma: chroma })[stop])
  // Equal HSL lightness. Both rows start from the same gray, so they are comparable.
  const lightness = STOP_LIGHTNESS[step]
  const hslLightness = Math.round(hexToRgb(oklchToHex({ l: lightness, c: 0, h: 0 })).r * 100)
  const hslRow = HUES.map((h) => hslToHex(h, 80, hslLightness))

  const oklch = describeRow(oklchRow)
  const hsl = describeRow(hslRow)
  const firstPassing = STOPS.find((s) => onWhiteText(ramp[s]) >= TEXT_MINIMUM)

  const spoken = useSettledResult(
    `Stop ${stop}, hue ${hue}: white text ${formatRatio(onWhiteText(chosen))} to 1. Across twelve hues, OKLCH runs from ${oklch.low} to ${oklch.high} and ${oklch.passing} pass; HSL runs from ${hsl.low} to ${hsl.high} and ${hsl.passing} pass.`,
  )

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Lightness, Twelve Hues"
      intro={
        <p>
          The three sliders are the three parts of an OKLCH color. Move the hue and watch the numbers under the ramp: they
          shift only slightly. Then compare the two rows below it, where the same step is repeated around the color wheel in OKLCH
          and in HSL.
        </p>
      }
      notice={[
        <>
          At stop 700, white text passes 4.5:1 at all twelve OKLCH hues. At the matching HSL lightness it passes at some
          hues and fails at others, so each one needs its own fix.
        </>,
        <>
          Move lightness to stop 600. At the starting chroma its ratios run from 3.90:1 to 4.56:1, and only 3 of the 12 hues
          reach 4.5:1. Predictable means close together, not equal: grade every pairing before you ship it.
        </>,
        <>
          Chroma moves the ratios slightly too. OKLCH lightness tracks how light a color looks, while the WCAG ratio uses
          relative luminance, and the two are not the same measure.
        </>,
      ]}
      note={
        <>
          <strong>Build the whole system:</strong> the{" "}
          <Link href="/tools/accessible-palette-studio" className={demoLink}>
            Accessible Palette Studio
          </Link>{" "}
          generates this same ramp for every color family and grades the pairings with WCAG 2.2 and APCA. Ratios here are cut
          off at two decimals, never rounded up.
        </>
      }
    >
      <div className={cn(card, "grid gap-x-6 gap-y-3 lg:grid-cols-3")}>
        <Slider
          label="Lightness (L)"
          readout={`stop ${stop}, ${lightness.toFixed(3)}`}
          min={0}
          max={STOPS.length - 1}
          value={step}
          onChange={setStep}
        />
        <Slider
          label="Chroma (C)"
          readout={`${chroma.toFixed(2)} at the peak`}
          min={0.08}
          max={0.25}
          step={0.01}
          value={chroma}
          onChange={setChroma}
        />
        <Slider label="Hue (H)" readout={`${hue}°`} min={0} max={359} value={hue} onChange={setHue} />
      </div>

      <div className={cn(card, "mt-4")}>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Your ramp, with white text on each stop</h3>
        <ol className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-11">
          {STOPS.map((s) => {
            const ratio = onWhiteText(ramp[s])
            const isChosen = s === stop
            return (
              <li
                key={s}
                aria-current={isChosen ? "true" : undefined}
                className={cn(
                  "rounded-md border-2 p-1 text-center text-xs text-slate-900 dark:text-slate-100",
                  isChosen ? "border-slate-900 dark:border-white" : "border-transparent forced-colors:border-[color:Canvas]",
                )}
              >
                <span
                  aria-hidden="true"
                  className="block h-12 rounded border border-slate-500 forced-color-adjust-none"
                  style={{ backgroundColor: ramp[s] }}
                />
                <span className={cn("mt-1 block", isChosen && "font-bold")}>{s}</span>
                <span className={cn("block tabular-nums", ratio >= TEXT_MINIMUM && "font-semibold")}>
                  {formatRatio(ratio)}:1
                </span>
              </li>
            )
          })}
        </ol>
        <p className="mt-3 min-h-10 text-sm text-slate-900 dark:text-slate-100">
          <strong>White text passes 4.5:1 from stop {firstPassing} to 950.</strong> At stop {stop}: {formatRatio(onWhiteText(chosen))}
          :1, APCA Lc {formatLc(apcaContrast(WHITE, chosen))}.
        </p>
      </div>

      <div className={cn(card, "mt-4")}>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">The same lightness at twelve hues</h3>
        <div className="mt-3 grid gap-x-8 gap-y-6 lg:grid-cols-2">
          <HueRow name={`OKLCH, stop ${stop}`} code={`oklch(${lightness.toFixed(3)} C H)`} colors={oklchRow} summary={oklch} />
          <HueRow name="HSL, same starting gray" code={`hsl(H 80% ${hslLightness}%)`} colors={hslRow} summary={hsl} />
        </div>
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </GuideLab>
  )
}

interface RowSummary {
  low: string
  high: string
  passing: number
}

function describeRow(colors: string[]): RowSummary {
  const ratios = colors.map(onWhiteText)
  return {
    low: formatRatio(Math.min(...ratios)),
    high: formatRatio(Math.max(...ratios)),
    passing: ratios.filter((r) => r >= TEXT_MINIMUM).length,
  }
}

function Slider({
  label,
  readout,
  min,
  max,
  step = 1,
  value,
  onChange,
}: {
  label: string
  readout: string
  min: number
  max: number
  step?: number
  value: number
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div>
      <label
        htmlFor={id}
        className="flex flex-wrap justify-between gap-x-3 text-sm font-semibold text-slate-900 dark:text-white"
      >
        {label}
        <span className="font-normal tabular-nums">{readout}</span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={readout}
        onChange={(event) => onChange(Number(event.target.value))}
        className={cn("mt-1.5 h-8 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
      />
    </div>
  )
}

/**
 * Where a white-text ratio falls on a log scale from 1:1 to 21:1, as an x position in the plot.
 * Rounded, because Math.log can differ in the last digit between the server and the browser.
 */
const plotX = (ratio: number) => Math.round((10 + (Math.log(ratio) / Math.log(21)) * 340) * 10) / 10

function HueRow({
  name,
  code,
  colors,
  summary,
}: {
  name: string
  code: string
  colors: string[]
  summary: RowSummary
}) {
  return (
    <div className="min-w-0">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm font-semibold text-slate-900 dark:text-white">
        {name}
        <code className="text-xs font-normal">{code}</code>
      </p>
      <div aria-hidden="true" className="mt-2 flex h-10 overflow-hidden rounded border border-slate-500 forced-color-adjust-none">
        {colors.map((hex, i) => (
          <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
        ))}
      </div>
      <svg
        role="img"
        aria-label={`White text contrast at twelve hues, from ${summary.low} to 1 up to ${summary.high} to 1.`}
        viewBox="0 0 360 62"
        className="mt-2 block w-full max-w-md text-slate-900 dark:text-slate-100"
      >
        <line x1="10" x2="350" y1="28" y2="28" stroke="currentColor" strokeWidth="1" />
        <line x1={plotX(4.5)} x2={plotX(4.5)} y1="6" y2="44" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" />
        {colors.map((hex, i) => (
          <circle key={i} cx={plotX(onWhiteText(hex))} cy="28" r="7" fill={hex} stroke="currentColor" strokeWidth="1.5" />
        ))}
        <g fontSize="13" fill="currentColor" textAnchor="middle">
          <text x="18" y="58">1:1</text>
          <text x={plotX(4.5)} y="58">4.5:1</text>
          <text x="338" y="58">21:1</text>
        </g>
      </svg>
      <p className="mt-1 text-sm tabular-nums text-slate-900 dark:text-slate-100">
        {summary.low}:1 to {summary.high}:1. <strong>{summary.passing} of 12 hues pass</strong> with white text.
      </p>
    </div>
  )
}
