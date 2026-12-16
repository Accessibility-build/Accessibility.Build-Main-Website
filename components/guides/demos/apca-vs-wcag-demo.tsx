"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { ArrowLeftRight, CheckCircle2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { apcaContrast } from "@/lib/color/apca"
import { formatLc, formatRatio } from "@/lib/color/contrast-result"
import { contrastRatioWCAG, hexToOklch, oklchToHex } from "@/lib/color/oklch"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/apca-vs-wcag-contrast: one color pair scored by the
 * WCAG 2.2 ratio and by APCA at the same time, for the three uses in the
 * guide's tables, so the pairs where the two disagree are easy to find.
 *
 * Several of these pairs are too faint to read on purpose. The sample is drawn
 * as an SVG picture whose text alternative gives both colors and both scores,
 * so no real text on the page falls below its requirement.
 */

const PRESETS = [
  { name: "Gray on white", text: "#767676", bg: "#FFFFFF" },
  { name: "Gray on navy", text: "#9CA3AF", bg: "#111827" },
  { name: "White on orange", text: "#FFFFFF", bg: "#FF6B00" },
  { name: "Black on orange", text: "#000000", bg: "#FF6B00" },
  { name: "White on blue", text: "#FFFFFF", bg: "#2563EB" },
]

/** AA thresholds, and the Lc levels the guide lists from "APCA in a Nutshell". */
const USES = [
  { name: "Body copy", ratio: 4.5, lc: 75 },
  { name: "Other content text", ratio: 4.5, lc: 60 },
  { name: "Large, heavy headline", ratio: 3, lc: 45 },
]

/** The hex drives the scores; lightness, chroma and hue drive the slider, so black and white do not lose their hue. */
interface Ink {
  hex: string
  l: number
  c: number
  h: number
}
const ink = (hex: string): Ink => ({ hex: hex.toUpperCase(), ...hexToOklch(hex) })

const signedLc = (lc: number) => `Lc ${lc < 0 ? "\u2212" : ""}${formatLc(lc)}`
/** For the status and the text alternative, where some screen readers skip a bare minus sign. */
const spokenLc = (lc: number) => `Lc ${lc < 0 ? "minus " : ""}${formatLc(lc)}`

const card = "rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950"

export function ApcaVsWcagDemo() {
  const [text, setText] = useState(() => ink(PRESETS[0].text))
  const [bg, setBg] = useState(PRESETS[0].bg)
  const textId = useId()
  const bgId = useId()
  const sliderId = useId()

  const ratio = contrastRatioWCAG(text.hex, bg)
  const lc = apcaContrast(text.hex, bg)
  const swappedLc = apcaContrast(bg, text.hex)
  const percent = Math.round(text.l * 100)
  const uses = USES.map((use) => {
    const wcag = ratio >= use.ratio
    const apca = Math.abs(lc) >= use.lc
    return { ...use, wcag, apca, agree: wcag === apca }
  })
  const disagreements = uses.filter((use) => !use.agree).length
  const verdict = disagreements
    ? `The two methods disagree on ${disagreements} of ${uses.length} uses`
    : `The two methods agree on all ${uses.length} uses`

  const spoken = useSettledResult(
    `${text.hex} on ${bg}. WCAG 2.2 ratio ${formatRatio(ratio)} to 1. APCA ${spokenLc(lc)}. ${verdict}.`,
  )

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Color Pair, Scored Both Ways"
      intro={
        <p>
          Start from a pair in this guide, or choose your own. Both scores update together, and the table shows what each
          method would say about using the pair for body copy, for other text and for a headline.
        </p>
      }
      notice={[
        <>
          Press <strong>Swap text and background</strong>. The ratio never moves. The Lc value does, and its sign flips,
          because APCA treats light on dark as a different case.
        </>,
        <>
          Gray on navy passes every WCAG 2.2 row and misses Lc 60. White on orange does the reverse for headlines: it fails
          3:1 and clears Lc 45.
        </>,
        <>
          On gray on navy, raise the text lightness until the APCA column catches up. The ratio keeps passing as you go, so
          both methods end up satisfied.
        </>,
      ]}
      note={
        <>
          <strong>Which column counts:</strong> only the WCAG 2.2 one, for audits, contracts and laws. APCA is not in any W3C
          standard, and its fuller tables adjust these levels by exact font size and weight; see{" "}
          <a href="#status" className={demoLink}>
            its status in WCAG 3
          </a>
          . The{" "}
          <Link href="/tools/contrast-checker" className={demoLink}>
            contrast checker
          </Link>{" "}
          gives both readings for any pair.
        </>
      }
    >
      <div className={card}>
        <p className="text-sm font-semibold text-slate-900 dark:text-white">Start from a pair in this guide</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <Button
              key={preset.name}
              type="button"
              variant="outline"
              onClick={() => {
                setText(ink(preset.text))
                setBg(preset.bg)
              }}
              className="border-slate-400 px-3 dark:border-slate-500"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-5 w-5 items-center justify-center rounded border border-slate-500 forced-color-adjust-none"
                style={{ backgroundColor: preset.bg }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: preset.text }} />
              </span>
              {preset.name}
            </Button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-x-6 gap-y-4">
          <ColorField id={textId} label="Text" value={text.hex} onChange={(hex) => setText(ink(hex))} />
          <ColorField id={bgId} label="Background" value={bg} onChange={(hex) => setBg(hex.toUpperCase())} />
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setText(ink(bg))
              setBg(text.hex)
            }}
            className="border-slate-400 dark:border-slate-500"
          >
            <ArrowLeftRight aria-hidden="true" />
            Swap text and background
          </Button>
          <div className="min-w-52 flex-1">
            <label
              htmlFor={sliderId}
              className="flex justify-between gap-3 text-sm font-semibold text-slate-900 dark:text-white"
            >
              Text lightness
              <span className="tabular-nums">{percent}%</span>
            </label>
            <input
              id={sliderId}
              type="range"
              min={0}
              max={100}
              value={percent}
              aria-valuetext={`${percent}%, ${text.hex}`}
              onChange={(event) => {
                const l = Number(event.target.value) / 100
                setText({ ...text, l, hex: oklchToHex({ l, c: text.c, h: text.h }).toUpperCase() })
              }}
              className={cn("mt-1.5 h-8 w-full cursor-pointer accent-blue-700 dark:accent-blue-400", demoFocus)}
            />
          </div>
        </div>
      </div>

      <svg
        role="img"
        aria-label={`Sample text in ${text.hex} on ${bg}, at headline, content and body sizes. WCAG 2.2 ratio ${formatRatio(ratio)} to 1, APCA ${spokenLc(lc)}.`}
        className="mt-4 block h-40 w-full rounded-lg border border-slate-400 dark:border-slate-600"
      >
        <rect width="100%" height="100%" fill={bg} />
        <g fill={text.hex}>
          <text x="20" y="50" fontSize="30" fontWeight="700">Morning ferry times</text>
          <text x="20" y="88" fontSize="18" fontWeight="500">Next departure: 7:40 from pier 2</text>
          <text x="20" y="116" fontSize="15">Bikes travel free on weekdays.</text>
          <text x="20" y="138" fontSize="15">Boarding closes two minutes before.</text>
        </g>
      </svg>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Score
          heading="WCAG 2.2 ratio"
          value={`${formatRatio(ratio)}:1`}
          swapped={`Swapped: ${formatRatio(ratio)}:1, the same`}
          // A log scale, because the ratio is a multiple: 3 to 6 is the same step as 6 to 12.
          position={Math.log(ratio) / Math.log(21)}
          ticks={[3, 4.5, 7].map((t) => ({ label: `${t}`, at: Math.log(t) / Math.log(21) }))}
        />
        <Score
          heading="APCA lightness contrast"
          value={signedLc(lc)}
          swapped={`Swapped: ${signedLc(swappedLc)}`}
          position={Math.abs(lc) / 108}
          ticks={[45, 60, 75, 90].map((t) => ({ label: `${t}`, at: t / 108 }))}
        />
      </div>

      <div className={cn(card, "mt-4")}>
        <table className="w-full table-fixed text-left text-sm text-slate-800 dark:text-slate-200">
          <caption className="mb-2 text-left text-sm font-semibold text-slate-900 dark:text-white">{verdict}</caption>
          <thead className="align-bottom text-slate-900 dark:text-white">
            <tr className="border-b border-slate-300 dark:border-slate-700">
              <th scope="col" className="py-2 pr-2 font-semibold">Used for</th>
              <th scope="col" className="py-2 pr-2 font-semibold">WCAG 2.2 AA</th>
              <th scope="col" className="py-2 pr-2 font-semibold">APCA guidance</th>
              <th scope="col" className="w-[4.5rem] py-2 font-semibold sm:w-1/4">Same answer?</th>
            </tr>
          </thead>
          <tbody>
            {uses.map((use) => (
              <tr key={use.name} className="border-b border-slate-200 align-top last:border-b-0 dark:border-slate-800">
                <th scope="row" className="py-2.5 pr-2 font-medium">{use.name}</th>
                <td className="py-2.5 pr-2">
                  <Verdict ok={use.wcag} yes="Passes" no="Fails" detail={`needs ${use.ratio}:1`} />
                </td>
                <td className="py-2.5 pr-2">
                  <Verdict ok={use.apca} yes="Meets" no="Below" detail={`Lc ${use.lc}`} />
                </td>
                <td className={cn("py-2.5", !use.agree && "font-bold text-slate-950 dark:text-white")}>
                  {use.agree ? "Yes" : "No"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p role="status" className="sr-only">
        {spoken}
      </p>
    </GuideLab>
  )
}

function ColorField({
  id,
  label,
  value,
  onChange,
}: {
  id: string
  label: string
  value: string
  onChange: (hex: string) => void
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-slate-900 dark:text-white">
        {label}
      </label>
      <span className="mt-1 flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={value.toLowerCase()}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            "h-10 w-14 cursor-pointer rounded-md border border-slate-500 bg-white p-1 dark:bg-slate-900",
            demoFocus,
          )}
        />
        <code className="text-sm text-slate-900 dark:text-slate-100">{value}</code>
      </span>
    </div>
  )
}

/** A share of the track. Rounded, because Math.log and Math.pow can differ in the last digit between server and browser. */
const percentOf = (share: number) => `${(Math.max(0, Math.min(1, share)) * 100).toFixed(2)}%`

function Score({
  heading,
  value,
  swapped,
  position,
  ticks,
}: {
  heading: string
  value: string
  swapped: string
  position: number
  ticks: { label: string; at: number }[]
}) {
  return (
    <div className={card}>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{heading}</h3>
      <p className="text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className="text-sm tabular-nums text-muted-foreground">{swapped}</p>
      {/* The same value as a picture; the figures above and the table below carry it in text. */}
      <div aria-hidden="true" className="mt-4">
        <div className="relative h-4 rounded-full border border-slate-500 bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-blue-700 dark:bg-blue-400 forced-colors:!bg-[color:Highlight]"
            style={{ width: percentOf(position) }}
          />
          {ticks.map((tick) => (
            <span
              key={tick.label}
              className="absolute -bottom-2 -top-1 w-0.5 bg-slate-900 ring-1 ring-white dark:bg-white dark:ring-slate-900 forced-colors:!bg-[color:CanvasText]"
              style={{ left: percentOf(tick.at) }}
            />
          ))}
        </div>
        <div className="relative mt-2.5 h-5 text-xs tabular-nums text-slate-700 dark:text-slate-300">
          {ticks.map((tick) => (
            <span key={tick.label} className="absolute -translate-x-1/2" style={{ left: percentOf(tick.at) }}>
              {tick.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function Verdict({ ok, yes, no, detail }: { ok: boolean; yes: string; no: string; detail: string }) {
  const Icon = ok ? CheckCircle2 : XCircle
  return (
    <>
      <span
        className={cn(
          "flex items-center gap-1 font-semibold",
          ok ? "text-green-800 dark:text-green-300" : "text-red-800 dark:text-red-300",
        )}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        {ok ? yes : no}
      </span>{" "}
      <span className="text-xs text-muted-foreground">{detail}</span>
    </>
  )
}
