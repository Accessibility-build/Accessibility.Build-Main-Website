"use client"
import { useEffect, useRef, useState } from "react"
import { wPair } from "./ui"
import { Verdict } from "./verdict"
import { watchLayout } from "./watch-layout"

// From Fernhill Clinic's "Prepare for your visit" page.
const COPY = "Arrive 10 minutes early. Bring your insurance card and a list of the medicines you take, then check in at the desk or in the app."

function Card({ title, fixed, spaced, onClip }: { title: string; fixed: boolean; spaced: boolean; onClip: (clipped: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const last = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Cut off means text, not just the space under it, falls outside the card.
    return watchLayout(el, () => onClip(Boolean(last.current && last.current.getBoundingClientRect().bottom > el.getBoundingClientRect().bottom + 1)))
  }, [spaced, fixed, onClip])
  // Letter and word spacing are inherited, so the design states its own even where it adds none.
  const design = { lineHeight: 1.25, letterSpacing: "normal", wordSpacing: "normal", fontSize: 16 }
  const spacing = spaced ? { lineHeight: 1.5, letterSpacing: "0.12em", wordSpacing: "0.16em", fontSize: 16 } : design
  return (
    <div className="rounded-lg border border-slate-300 bg-white p-0 text-slate-900 dark:border-slate-700">
      <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold">{title}</p>
      <div className="relative">
        {/* The fixed card is as tall as the text it was designed for, at any width: an unseen copy sets the height. */}
        {fixed ? (
          <div aria-hidden="true" data-own-spacing className="invisible p-4" style={design}>
            <p className="font-semibold" style={{ marginBottom: "0.5em" }}>Before your visit</p>
            <p style={{ marginBottom: 0 }}>{COPY}</p>
          </div>
        ) : null}
        <div ref={ref} data-own-spacing className={fixed ? "absolute inset-0 overflow-hidden p-4" : "p-4"} style={spacing}>
          <p className="font-semibold" style={{ marginBottom: spaced ? "2em" : "0.5em" }}>Before your visit</p>
          <p ref={last} style={{ marginBottom: spaced ? "2em" : 0 }}>{COPY}</p>
        </div>
      </div>
    </div>
  )
}

export function TextSpacing() {
  const [spaced, setSpaced] = useState(false)
  const [clip, setClip] = useState<{ fixed: boolean; flex: boolean }>({ fixed: false, flex: false })
  return (
    <div className="space-y-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={spaced} onChange={(e) => setSpaced(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Apply the 1.4.12 text spacing values</label>
      <p className="text-sm text-slate-700 dark:text-slate-300">Line height 1.5 times the font size, paragraph spacing 2 times, letter spacing 0.12 times, word spacing 0.16 times. People apply these with a browser extension or user style sheet; your design must not lose content when they do.</p>
      <div className={wPair}>
        <div className="space-y-2">
          <Card title="Card with a fixed height" fixed spaced={spaced} onClip={(c) => setClip((p) => (p.fixed === c ? p : { ...p, fixed: c }))} />
          <p className="flex items-center gap-2 text-sm"><Verdict pass={!clip.fixed} passText="All text visible" failText="Text is cut off" /></p>
        </div>
        <div className="space-y-2">
          <Card title="Card that grows with its content" fixed={false} spaced={spaced} onClip={(c) => setClip((p) => (p.flex === c ? p : { ...p, flex: c }))} />
          <p className="flex items-center gap-2 text-sm"><Verdict pass={!clip.flex} passText="All text visible" failText="Text is cut off" /></p>
        </div>
      </div>
      <p aria-live="polite" className="sr-only">{spaced ? `Spacing applied. Fixed-height card: ${clip.fixed ? "text cut off" : "all text visible"}. Flexible card: all text visible.` : "Spacing removed."}</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">Design containers to grow (min-height, not height) and avoid truncating with ellipses where the full text matters.</p>
    </div>
  )
}
