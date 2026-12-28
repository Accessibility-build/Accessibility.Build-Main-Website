"use client"
import { useEffect, useRef, useState } from "react"
import { useAnnouncer } from "./use-announcer"
import { Verdict } from "./verdict"
import { wLabel, wPair } from "./ui"

function Layout({ responsive }: { responsive: boolean }) {
  return (
    <div style={{ font: "16px/1.5 system-ui, sans-serif", color: "#111827", minWidth: responsive ? undefined : 900 }}>
      <div style={{ display: "flex", flexWrap: responsive ? "wrap" : "nowrap", gap: 16, alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "#12263F", color: "#fff" }}>
        <strong>Fernhill Clinic</strong>
        <span style={{ display: "flex", flexWrap: responsive ? "wrap" : "nowrap", gap: 16 }}><span>Find a clinic</span><span>My visits</span><span>Help</span><span>Sign in</span></span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: responsive ? "repeat(auto-fit, minmax(220px, 1fr))" : "260px 1fr 220px", gap: 16, padding: 16 }}>
        <div style={{ background: "#f1f5f9", padding: 12, borderRadius: 8 }}><strong>Filters</strong><p style={{ margin: "8px 0 0" }}>Open now, Saturday hours, step-free entrance</p></div>
        <div style={{ padding: 12, border: "1px solid #cbd5e1", borderRadius: 8 }}><strong>Fernhill Riverside</strong><p style={{ margin: "8px 0 0" }}>Open today 8:00 AM to 6:00 PM. Next available: Friday, March 6, 9:00 AM. Step-free entrance.</p></div>
        <div style={{ background: "#f1f5f9", padding: 12, borderRadius: 8 }}><strong>Your search</strong><p style={{ margin: "8px 0 0" }}>Flu shot, within 5 miles</p></div>
      </div>
    </div>
  )
}

export function Reflow({ idPrefix }: { idPrefix: string }) {
  const [width, setWidth] = useState(1280)
  const [responsive, setResponsive] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [available, setAvailable] = useState(640)
  const [height, setHeight] = useState(300)
  useEffect(() => {
    const el = frame.current, content = inner.current
    if (!el || !content) return
    const ro = new ResizeObserver(() => { setAvailable(el.clientWidth - 16); setHeight(content.offsetHeight) })
    ro.observe(el)
    ro.observe(content)
    return () => ro.disconnect()
  }, [])
  const scale = Math.min(1, available / width)
  const scrolls = !responsive && width < 900
  const zoom = Math.round((1280 / width) * 100)
  const spoken = useAnnouncer(`${width} CSS pixels wide, equivalent to ${zoom} percent zoom on a 1280 pixel window. ${scrolls ? "Needs horizontal scrolling." : "No horizontal scrolling."}`)
  return (
    <div className="space-y-4">
      <div className={wPair}>
        <div>
          <label htmlFor={`${idPrefix}-width`} className={wLabel}>Viewport width: {width} CSS px (about {zoom}% zoom on a 1280 px window)</label>
          <input id={`${idPrefix}-width`} type="range" min={320} max={1280} step={10} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="mt-3 w-full accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
        </div>
        <fieldset>
          <legend className={wLabel}>Layout</legend>
          <div className="mt-1 flex flex-wrap gap-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="radio" name={`${idPrefix}-layout`} checked={!responsive} onChange={() => setResponsive(false)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Fixed three columns</label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"><input type="radio" name={`${idPrefix}-layout`} checked={responsive} onChange={() => setResponsive(true)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Responsive</label>
          </div>
        </fieldset>
      </div>
      {/* Its size comes from the page, never from the preview inside it, which starts wider than a phone. */}
      <div ref={frame} className="overflow-hidden rounded-lg border [contain:inline-size] border-slate-300 bg-slate-100 p-2 dark:border-slate-700 dark:bg-slate-900">
        <div style={{ width: width * scale, height: height * scale }} className="mx-auto overflow-hidden">
          <div ref={inner} aria-label={`Preview of the Fernhill Clinic Find a clinic page at ${width} CSS pixels wide, scaled to fit. ${scrolls ? "The right side of the layout is cut off." : "All content fits the width."}`} role="img" className="overflow-hidden bg-white" style={{ width, transform: `scale(${scale})`, transformOrigin: "top left", outline: scrolls ? "3px dashed #b91c1c" : undefined, outlineOffset: -3 }}>
            <div style={{ overflow: "hidden", width }}><Layout responsive={responsive} /></div>
          </div>
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-2 text-sm"><Verdict pass={!scrolls} passText={width === 320 ? "Reflows: no horizontal scrolling at 320 px" : "Fits this width: no horizontal scrolling"} failText="Content is cut off: horizontal scrolling needed" />{scrolls ? "The dashed outline marks the visible viewport; the fixed layout is 900 px wide." : null}</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">1.4.10 Reflow (AA) asks that content works at 320 CSS px wide without scrolling in two directions, which is what a 1280 px window shows at 400% zoom. Data tables, maps and diagrams that need two dimensions are excepted.</p>
      <p aria-live="polite" className="sr-only">{spoken}</p>
    </div>
  )
}
