"use client"
import { useState } from "react"
import { useAnnouncer } from "./use-announcer"
import { Verdict } from "./verdict"
import { wLabel, wPair } from "./ui"

const ICONS = [
  // Actions on a Fernhill Clinic appointment card in the app.
  { name: "Call the clinic", d: "M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z" },
  { name: "Directions", d: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" },
  { name: "Add to calendar", d: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" },
  { name: "Share", d: "M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" },
]

export function TargetSize({ idPrefix }: { idPrefix: string }) {
  const [size, setSize] = useState(20)
  const [gap, setGap] = useState(2)
  const [circles, setCircles] = useState(true)
  const minSize = size >= 24
  // Undersized targets pass by spacing when a 24 px circle centered on each one does not
  // intersect another target or another target's circle. For an evenly spaced row this
  // reduces to: center-to-center distance (size + gap) of at least 24 px.
  const spacing = !minSize && size + gap >= 24
  const aa = minSize || spacing
  const aaa = size >= 44
  const spoken = useAnnouncer(`Targets ${size} pixels, gap ${gap}. 2.5.8 ${aa ? "met" : "not met"}. 2.5.5 ${aaa ? "met" : "not met"}.`)
  const scale = 2
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
        <div>
          <label htmlFor={`${idPrefix}-size`} className={wLabel}>Target size: {size} × {size} CSS px</label>
          <input id={`${idPrefix}-size`} type="range" min={12} max={56} value={size} onChange={(e) => setSize(Number(e.target.value))} className="mt-3 w-full accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
        </div>
        <div>
          <label htmlFor={`${idPrefix}-gap`} className={wLabel}>Space between targets: {gap} CSS px</label>
          <input id={`${idPrefix}-gap`} type="range" min={0} max={24} value={gap} onChange={(e) => setGap(Number(e.target.value))} className="mt-3 w-full accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 self-end text-sm font-semibold"><input type="checkbox" checked={circles} onChange={(e) => setCircles(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Show 24 px spacing circles</label>
      </div>
      <div className="overflow-hidden rounded-lg border border-slate-300 bg-white p-6 dark:border-slate-700" role="img" aria-label={`Four icon buttons on a Fernhill Clinic appointment card (call the clinic, directions, add to calendar, share), each ${size} by ${size} CSS pixels with ${gap} pixels between them, drawn at twice actual size.`}>
        {/* On a narrow screen the row wraps. The space between rows is the same, so the result stays true. */}
        <div className="relative flex flex-wrap items-center" style={{ gap: gap * scale }}>
          {ICONS.map((icon) => (
            <span key={icon.name} className="relative inline-flex items-center justify-center rounded-md bg-slate-200 text-slate-900" style={{ width: size * scale, height: size * scale }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" style={{ width: Math.min(size * scale * 0.6, 40), height: Math.min(size * scale * 0.6, 40) }}><path d={icon.d} /></svg>
              {circles && !minSize ? <span aria-hidden="true" className="pointer-events-none absolute rounded-full border-2 border-dashed" style={{ width: 24 * scale, height: 24 * scale, borderColor: spacing ? "#047857" : "#b91c1c" }} /> : null}
            </span>
          ))}
        </div>
        <p className="mt-4 text-xs text-slate-700">Drawn at 2× actual size. Dashed circles: 24 CSS px diameter, centered on each undersized target.</p>
      </div>
      <dl className={wPair}>
        <div className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
          <dt className="text-sm font-semibold">2.5.8 Target Size (Minimum), AA</dt>
          <dd className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Verdict pass={aa} passText="Met" failText="Not met" />{minSize ? "Each target is at least 24 by 24 CSS px." : spacing ? "Met through the spacing exception: the circles do not overlap other targets or circles." : "Too small, and the spacing circles overlap. Enlarge the targets or add space."}</dd>
        </div>
        <div className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
          <dt className="text-sm font-semibold">2.5.5 Target Size (Enhanced), AAA</dt>
          <dd className="mt-2 flex flex-wrap items-center gap-2 text-sm"><Verdict pass={aaa} passText="Met" failText="Not met" />{aaa ? "At least 44 by 44 CSS px." : "Needs 44 by 44 CSS px; spacing does not count here."}</dd>
        </div>
      </dl>
      <p className="text-sm text-slate-600 dark:text-slate-400">2.5.8 also has exceptions for an equivalent control elsewhere on the page, targets inside a sentence, size set by the browser, and essential presentation. Platform guidance is larger still: Apple suggests 44 by 44 points, Material Design 48 by 48 dp.</p>
      <p aria-live="polite" className="sr-only">{spoken}</p>
    </div>
  )
}
