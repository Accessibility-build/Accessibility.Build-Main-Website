"use client"

import { useId, useState } from "react"
import Link from "next/link"
import { CheckCircle2, Shuffle, TriangleAlert, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { demoFocus, demoLink, useSettledResult } from "@/components/guides/demo/demo-kit"
import { formatRatio } from "@/lib/color/contrast-result"
import { linearToSrgb } from "@/lib/color/contrast-suggest"
import { simulateHex, type CVDType } from "@/lib/color/cvd"
import { deltaEOK, distinguishability, type DistinguishabilityLevel } from "@/lib/color/distance"
import { contrastRatioWCAG, relativeLuminance, rgbToHex } from "@/lib/color/oklch"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/color-blind-friendly-design: the status list and the
 * two-line chart from rules 4 and 5, seen through simulated colour vision,
 * with and without a second cue. Only the cue changes; the colours stay the
 * same, so the reader can see which part carries the meaning.
 *
 * The sample stays on white in both site themes and in forced colours, because
 * the figures below it are for these exact colours on white.
 */

const VIEWS: { id: CVDType; label: string }[] = [
  { id: "normal", label: "Typical colour vision" },
  { id: "protanopia", label: "Protanopia" },
  { id: "deuteranopia", label: "Deuteranopia" },
  { id: "tritanopia", label: "Tritanopia" },
  { id: "achromatopsia", label: "Achromatopsia" },
]

type StatusId = "ok" | "warn" | "down"

// Each has at least 3:1 on white, so the icons also pass 1.4.11.
const STATUS: Record<StatusId, { word: string; hex: string; Icon: typeof CheckCircle2 }> = {
  ok: { word: "Operational", hex: "#388E3C", Icon: CheckCircle2 },
  warn: { word: "Degraded", hex: "#B26A00", Icon: TriangleAlert },
  down: { word: "Down", hex: "#D32F2F", Icon: XCircle },
}
const STATUS_IDS: StatusId[] = ["ok", "warn", "down"]

const SERVICES = ["Payments API", "Search", "Email", "File storage"]
const ARRANGEMENTS: StatusId[][] = [
  ["ok", "warn", "down", "ok"],
  ["down", "ok", "ok", "warn"],
  ["ok", "down", "warn", "ok"],
  ["warn", "ok", "ok", "down"],
]

const CLOSENESS: Record<DistinguishabilityLevel, string> = {
  identical: "as good as the same colour",
  subtle: "very hard to tell apart",
  noticeable: "close, but different side by side",
  clear: "clearly different",
}

/**
 * The Machado, Oliveira and Fernandes matrices for the three cone types. For
 * achromatopsia, the grey with the same luminance, so the contrast between two
 * colours survives exactly as the guide describes.
 */
function seenAs(hex: string, view: CVDType): string {
  if (view !== "achromatopsia") return simulateHex(hex, view)
  const grey = linearToSrgb(relativeLuminance(hex))
  return rgbToHex({ r: grey, g: grey, b: grey })
}

/** The two status colours that end up closest together in this view. */
function closestPair(view: CVDType) {
  const pairs: [StatusId, StatusId][] = [
    ["ok", "down"],
    ["ok", "warn"],
    ["warn", "down"],
  ]
  return pairs
    .map(([a, b]) => {
      const x = seenAs(STATUS[a].hex, view)
      const y = seenAs(STATUS[b].hex, view)
      return { a, b, distance: deltaEOK(x, y), ratio: contrastRatioWCAG(x, y) }
    })
    .reduce((best, pair) => (pair.distance < best.distance ? pair : best))
}

export function ColorVisionDemo() {
  const [view, setView] = useState<CVDType>("normal")
  const [cue, setCue] = useState(false)
  const [arrangement, setArrangement] = useState(0)
  const viewName = useId()
  const cueHint = useId()

  const closest = closestPair(view)
  const viewLabel = VIEWS.find((v) => v.id === view)?.label ?? ""
  const summary = `Closest pair in this view: ${STATUS[closest.a].word} and ${STATUS[closest.b].word}, ${CLOSENESS[distinguishability(closest.distance)]}.`
  const statuses = ARRANGEMENTS[arrangement]
  const spoken = useSettledResult(
    `${viewLabel}. ${cue ? "Second cue on." : "Colour only."} ${summary} ${
      cue ? SERVICES.map((s, i) => `${s}: ${STATUS[statuses[i]].word}`).join(", ") : ""
    }`.trim(),
  )

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Status Page, Five Kinds of Colour Vision"
      intro={
        <p>
          Here is a small dashboard that relies on green, amber and red, plus a chart with a red line and a green line.
          Switch to deuteranopia, shuffle the statuses, and try to find the service that is down. Then add the second cue
          and try again. The colours are the same both times.
        </p>
      }
      notice={[
        <>
          With deuteranopia the three status colours all turn into similar olives. With protanopia red gets much darker,
          and green and amber move together instead.
        </>,
        <>
          With the second cue on, the simulation stops mattering: words, icon outlines, the dash pattern and the labels on
          the lines carry the meaning, and colour only reinforces it.
        </>,
        <>
          The colour-only dots hold no text, so a screen reader gets the service names and no status at all. The words fix
          that too.
        </>,
        <>
          The chart&apos;s legend is text, and it still fails. Once the two squares look alike, nothing links a name to a
          line.
        </>,
      ]}
      note={
        <>
          <strong>What this can and cannot show:</strong> these are full-strength simulations, and most people with a colour
          vision deficiency have a milder form. To check your own pages, use the{" "}
          <Link href="/tools/website-vision-simulator" className={demoLink}>
            Website Vision Simulator
          </Link>
          .
        </>
      }
    >
      <div className="rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-900 dark:text-white">See the page with</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {VIEWS.map((v) => (
              <label
                key={v.id}
                className={cn(
                  "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm text-slate-900 dark:text-slate-100",
                  v.id === view
                    ? "border-slate-900 bg-slate-100 font-semibold dark:border-slate-100 dark:bg-slate-800"
                    : "border-slate-400 hover:bg-slate-50 dark:border-slate-500 dark:hover:bg-slate-900",
                )}
              >
                <input
                  type="radio"
                  name={viewName}
                  value={v.id}
                  checked={v.id === view}
                  onChange={() => setView(v.id)}
                  className={cn("h-4 w-4 accent-blue-700 dark:accent-blue-400", demoFocus)}
                />
                {v.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div>
            <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <input
                type="checkbox"
                checked={cue}
                onChange={(event) => setCue(event.target.checked)}
                aria-describedby={cueHint}
                className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)}
              />
              Add a second cue
            </label>
            <p id={cueHint} className="text-sm text-muted-foreground">
              Words, icon shapes, line styles and labels
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setArrangement((n) => (n + 1) % ARRANGEMENTS.length)}
            className="border-slate-400 dark:border-slate-500"
          >
            <Shuffle aria-hidden="true" />
            Shuffle the statuses
          </Button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-slate-300 bg-white p-5 text-slate-900 forced-color-adjust-none">
          <p className="font-semibold">Service status</p>
          <ul className="mt-2 divide-y divide-slate-200">
            {SERVICES.map((service, i) => {
              const { word, hex, Icon } = STATUS[statuses[i]]
              const color = seenAs(hex, view)
              return (
                <li key={service} className="flex min-h-11 items-center gap-3 text-sm">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden="true">
                    {cue ? (
                      <Icon className="h-5 w-5" style={{ color }} strokeWidth={2.5} />
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: color }} />
                    )}
                  </span>
                  <span>{cue ? `${service}: ${word}` : service}</span>
                </li>
              )
            })}
          </ul>
        </div>
        <VisitsChart view={view} cue={cue} />
      </div>

      <div className="mt-4 rounded-lg border border-slate-300 bg-white p-4 dark:border-slate-700 dark:bg-slate-950">
        <table className="w-full text-left text-sm text-slate-800 dark:text-slate-200">
          <caption className="mb-2 text-left text-sm font-semibold text-slate-900 dark:text-white">
            The status colours in this view
          </caption>
          <thead className="text-slate-900 dark:text-white">
            <tr className="border-b border-slate-300 dark:border-slate-700">
              <th scope="col" className="py-2 pr-3 font-semibold">Status</th>
              <th scope="col" className="py-2 pr-3 font-semibold">Colour used</th>
              <th scope="col" className="py-2 font-semibold">Looks like</th>
            </tr>
          </thead>
          <tbody>
            {STATUS_IDS.map((id) => (
              <tr key={id} className="border-b border-slate-200 last:border-b-0 dark:border-slate-800">
                <th scope="row" className="py-2 pr-3 font-medium">{STATUS[id].word}</th>
                <td className="py-2 pr-3"><Swatch hex={STATUS[id].hex} /></td>
                <td className="py-2"><Swatch hex={seenAs(STATUS[id].hex, view)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 min-h-10 text-sm text-slate-900 dark:text-slate-100">
          <strong>{summary}</strong> Contrast between them: {formatRatio(closest.ratio)}:1.
        </p>
      </div>
      <p role="status" className="sr-only">{spoken}</p>
    </GuideLab>
  )
}

function Swatch({ hex }: { hex: string }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span
        aria-hidden="true"
        className="inline-block h-5 w-5 shrink-0 rounded border border-slate-500 forced-color-adjust-none"
        style={{ backgroundColor: hex }}
      />
      <code className="text-xs">{hex.toUpperCase()}</code>
    </span>
  )
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"]

/** Rule 5 of the guide: two solid lines and a legend, or direct labels and a dash pattern. */
function VisitsChart({ view, cue }: { view: CVDType; cue: boolean }) {
  const mobile = seenAs(STATUS.down.hex, view)
  const desktop = seenAs(STATUS.ok.hex, view)
  return (
    <div className="flex flex-col rounded-lg border border-slate-300 bg-white p-5 text-slate-900 forced-color-adjust-none">
      <p className="font-semibold">Visits by device</p>
      <svg
        role="img"
        aria-label="Line chart, January to June. Mobile visits rise steadily from 4,000 to 12,000. Desktop visits stay nearly flat, from 6,000 to 7,000."
        viewBox="0 0 360 170"
        className="mt-3 w-full"
      >
        {[20, 60, 100, 140].map((y) => (
          <line key={y} x1="10" x2="280" y1={y} y2={y} stroke="#CBD5E1" strokeWidth="1" />
        ))}
        {MONTHS.map((month, i) => (
          <text key={month} x={10 + i * 54} y="162" textAnchor={i === 0 ? "start" : "middle"} fontSize="13" fill="#475569">
            {month}
          </text>
        ))}
        <path d="M10 100 L64 90 L118 72 L172 58 L226 38 L280 20" fill="none" stroke={mobile} strokeWidth="3.5" />
        <path
          d="M10 80 L64 78 L118 81 L172 76 L226 74 L280 70"
          fill="none"
          stroke={desktop}
          strokeWidth="3.5"
          strokeDasharray={cue ? "9 6" : undefined}
        />
        {cue ? (
          <g fontSize="14" fontWeight="600" fill="#0F172A">
            <text x="288" y="25">Mobile</text>
            <text x="288" y="75">Desktop</text>
          </g>
        ) : null}
      </svg>
      {/* Keeps its height when the labels replace it, so nothing below moves. */}
      <ul className={cn("mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm", cue && "invisible")}>
        {[
          { name: "Mobile", color: mobile },
          { name: "Desktop", color: desktop },
        ].map((series) => (
          <li key={series.name} className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="h-3.5 w-3.5" style={{ backgroundColor: series.color }} />
            {series.name}
          </li>
        ))}
      </ul>
    </div>
  )
}
