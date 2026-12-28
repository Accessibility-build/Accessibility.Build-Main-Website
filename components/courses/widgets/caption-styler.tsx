"use client"
import { useEffect, useRef, useState } from "react"
import { contrast, formatRatio, parseHex, toHex } from "./color"
import { useAnnouncer } from "./use-announcer"
import { Verdict } from "./verdict"
import { wLabel, wPair, wRing } from "./ui"
import { watchLayout } from "./watch-layout"

type Background = "none" | "translucent" | "solid"
type Position = "over" | "above" | "top"

// A line from Fernhill Clinic's "How to book" explainer video.
const CAPTION = "[phone chimes] Your visit is booked."
const TEXT = "#ffffff"
const SCENES = [
  { id: "light", name: "Bright waiting room", color: "#DCE6EA", shape: "#F5F9FB" },
  { id: "dark", name: "Dark app close-up", color: "#1B2733", shape: "#2A3A4A" },
]
const SIZES = [
  { value: 16, label: "Small, 16 px" },
  { value: 20, label: "Medium, 20 px" },
  { value: 28, label: "Large, 28 px" },
]
const BACKGROUNDS: Array<{ value: Background; label: string; alpha: number }> = [
  { value: "none", label: "None", alpha: 0 },
  { value: "translucent", label: "Translucent black, 40%", alpha: 0.4 },
  { value: "solid", label: "Solid black", alpha: 1 },
]
const POSITIONS: Array<{ value: Position; label: string }> = [
  { value: "over", label: "Bottom, over the controls" },
  { value: "above", label: "Bottom, above the controls" },
  { value: "top", label: "Top" },
]
const CONTROLS = 40

/** The color actually behind the caption text: black at the chosen opacity over the scene. */
function behind(scene: string, alpha: number) {
  const rgb = parseHex(scene) ?? [0, 0, 0]
  return toHex(rgb.map((c) => c * (1 - alpha)) as [number, number, number])
}

export function CaptionStyler({ idPrefix }: { idPrefix: string }) {
  const [size, setSize] = useState(16)
  const [background, setBackground] = useState<Background>("none")
  const [position, setPosition] = useState<Position>("over")
  const alpha = BACKGROUNDS.find((b) => b.value === background)?.alpha ?? 0
  // Large-scale text starts at 24 CSS px at regular weight, where 3:1 is enough.
  const threshold = size >= 24 ? 3 : 4.5
  const results = SCENES.map((scene) => {
    const ratio = contrast(TEXT, behind(scene.color, alpha)) ?? 1
    return { ...scene, ratio, pass: ratio >= threshold }
  })
  // Where the caption really lands depends on its size and on the width of the picture, so it is measured, not assumed.
  const frames = useRef<HTMLUListElement>(null)
  const [fit, setFit] = useState({ covers: true, cut: false })
  useEffect(() => {
    const el = frames.current
    if (!el) return
    return watchLayout(el, () => {
      let covers = false, cut = false
      for (const frame of el.querySelectorAll("[data-frame]")) {
        const f = frame.getBoundingClientRect()
        const c = frame.querySelector("[data-caption]")!.getBoundingClientRect()
        const b = frame.querySelector("[data-controls]")!.getBoundingClientRect()
        if (c.bottom > b.top + 1 && c.top < b.bottom - 1) covers = true
        if (c.top < f.top - 1 || c.bottom > f.bottom + 1 || c.left < f.left - 1 || c.right > f.right + 1) cut = true
      }
      setFit((previous) => (previous.covers === covers && previous.cut === cut ? previous : { covers, cut }))
    })
  }, [size, position])
  const placed = !fit.covers && !fit.cut
  const placement = placed ? "Controls stay clear" : fit.covers ? `Caption covers the player controls${fit.cut ? " and runs out of the picture" : ""}` : "Caption runs out of the picture"
  const spoken = useAnnouncer(`${results.map((r) => `${r.name}: ${formatRatio(r.ratio)}, ${r.pass ? "passes" : "fails"}`).join(". ")}. ${placement}.`)
  const select = `mt-1 block min-h-11 w-full overflow-hidden text-ellipsis rounded-md border border-slate-500 bg-white px-3 py-2 text-base text-slate-950 dark:bg-slate-900 dark:text-white ${wRing}`
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-4">
        <div>
          <label htmlFor={`${idPrefix}-size`} className={wLabel}>Caption text size</label>
          <select id={`${idPrefix}-size`} value={size} onChange={(e) => setSize(Number(e.target.value))} className={select}>{SIZES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-bg`} className={wLabel}>Caption background</label>
          <select id={`${idPrefix}-bg`} value={background} onChange={(e) => setBackground(e.target.value as Background)} className={select}>{BACKGROUNDS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}</select>
        </div>
        <div>
          <label htmlFor={`${idPrefix}-pos`} className={wLabel}>Caption position</label>
          <select id={`${idPrefix}-pos`} value={position} onChange={(e) => setPosition(e.target.value as Position)} className={select}>{POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
        </div>
      </div>
      <ul ref={frames} role="list" className={wPair}>
        {results.map((scene) => (
          <li key={scene.id} className="min-w-0 space-y-2">
            {/* 16:9, but tall enough on a phone that the largest caption can be placed clear of the controls. */}
            <div
              role="img"
              data-frame
              aria-label={`Frame from the How to book video, ${scene.name.toLowerCase()}. White caption text at ${size} pixels with ${background === "none" ? "no background" : background === "solid" ? "a solid black background" : "a translucent black background"}, ${position === "top" ? "at the top" : position === "above" ? "above the player controls" : "on top of the player controls"}.`}
              className="relative aspect-video min-h-52 w-full overflow-hidden rounded-lg border border-slate-400"
              style={{ background: scene.color, fontFamily: "system-ui, sans-serif" }}
            >
              <span aria-hidden="true" className="absolute rounded-full" style={{ left: "8%", top: "30%", width: "22%", height: "38%", background: scene.shape }} />
              <span aria-hidden="true" className="absolute rounded-md" style={{ right: "10%", top: "24%", width: "30%", height: "30%", background: scene.shape }} />
              <span aria-hidden="true" data-controls className="absolute inset-x-0 bottom-0 flex items-center gap-3 px-3" style={{ height: CONTROLS, background: "#0b1220", color: "#ffffff" }}>
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 4v16l13-8z" /></svg>
                <span className="h-1 flex-1 rounded-full" style={{ background: "#94a3b8" }}><span className="block h-1 w-1/3 rounded-full" style={{ background: "#ffffff" }} /></span>
                <span className="rounded border border-white px-1 text-xs font-bold">CC</span>
              </span>
              <span
                aria-hidden="true"
                data-caption
                className="absolute left-1/2 w-max max-w-[92%] -translate-x-1/2 rounded px-2 py-0.5 text-center"
                style={{ color: TEXT, fontSize: size, lineHeight: 1.3, background: `rgba(0,0,0,${alpha})`, ...(position === "top" ? { top: 10 } : { bottom: position === "above" ? CONTROLS + 8 : 6 }) }}
              >{CAPTION}</span>
            </div>
            <p className="flex flex-wrap items-center gap-2 text-sm"><span className="font-semibold">{scene.name}:</span> {formatRatio(scene.ratio)} <Verdict pass={scene.pass} passText={`Meets ${threshold}:1`} failText={`Below ${threshold}:1`} /></p>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-2 text-sm"><Verdict pass={placed} passText={placement} failText={placement} />{position === "top" ? "At the top, check that captions do not cover faces or on-screen text." : null}</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">The verdicts use the 1.4.3 Contrast (Minimum) thresholds for white caption text against the picture, or against the caption's own background over the picture: 4.5:1, or 3:1 for large text (24 CSS px and up at regular weight). They do not measure the player controls. Footage changes from shot to shot, so a caption style has to work on the brightest frame, not only the darkest.</p>
      <p aria-live="polite" className="sr-only">{spoken}</p>
    </div>
  )
}
