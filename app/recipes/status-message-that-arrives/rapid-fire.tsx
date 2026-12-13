"use client"

import { useEffect, useRef, useState } from "react"
import { Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import styles from "./announce.module.css"
import { SpeakAloud, speak } from "./speech"

/** About how long a screen reader takes to say "Quantity 7". */
const SPEAK_MS = 900
/** The recipe waits this long after the last press before it speaks. */
const SETTLE_MS = 500

type Line = { id: number; at: number; text: string }
let lineId = 0

/**
 * One stepper, announced two ways. "Every press" writes each value straight into its region, which
 * many screen readers queue and read one after another. "Settled" waits until the presses stop.
 */
function Stepper({ mode }: { mode: "every" | "settled" }) {
  const [qty, setQty] = useState(1)
  const [region, setRegion] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const queue = useRef<string[]>([])
  const speaking = useRef(false)
  const started = useRef<number | null>(null)
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const speakTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(
    () => () => {
      clearTimeout(settle.current)
      clearTimeout(speakTimer.current)
    },
    [],
  )

  // The simulated listener: say the next queued message, one at a time.
  const speakNext = () => {
    const next = queue.current.shift()
    if (next === undefined) {
      speaking.current = false
      return
    }
    speaking.current = true
    const at = started.current === null ? 0 : (performance.now() - started.current) / 1000
    setLines((l) => [...l, { id: ++lineId, at, text: next }].slice(-8))
    speak(next)
    speakTimer.current = setTimeout(speakNext, SPEAK_MS)
  }
  const hear = (text: string) => {
    queue.current.push(text)
    if (!speaking.current) speakNext()
  }

  const change = (delta: number) => {
    const next = Math.max(1, Math.min(20, qty + delta))
    if (next === qty) return
    if (started.current === null || (!speaking.current && queue.current.length === 0)) {
      started.current = performance.now()
      setLines([])
    }
    setQty(next)
    const message = `Quantity ${next}`
    if (mode === "every") {
      setRegion(message)
      hear(message)
    } else {
      clearTimeout(settle.current)
      settle.current = setTimeout(() => {
        setRegion(message)
        hear(message)
      }, SETTLE_MS)
    }
  }

  const title = mode === "every" ? "Announce every press" : "Announce once it settles"
  const note =
    mode === "every"
      ? "Each press writes the new value into the region straight away."
      : `The region is written ${SETTLE_MS} ms after the last press, so only the final value is spoken.`

  return (
    <div className="flex min-w-0 flex-col rounded-2xl border-2 border-slate-900 bg-white dark:border-slate-600 dark:bg-slate-900">
      <div className="p-5">
        <h3 className="text-lg font-black text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{note}</p>
        <div className="mt-4 inline-flex items-center rounded-xl border-2 border-slate-900 dark:border-slate-500" role="group" aria-label={`Quantity, ${title.toLowerCase()}`}>
          <button type="button" onClick={() => change(-1)} className="inline-flex h-11 w-11 items-center justify-center text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800">
            <Minus aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">Decrease quantity</span>
          </button>
          <span className="min-w-12 text-center font-mono text-lg font-bold text-slate-900 dark:text-white">{qty}</span>
          <button type="button" onClick={() => change(1)} className="inline-flex h-11 w-11 items-center justify-center text-slate-900 hover:bg-slate-100 dark:text-white dark:hover:bg-slate-800">
            <Plus aria-hidden="true" className="h-4 w-4" />
            <span className="sr-only">Increase quantity</span>
          </button>
        </div>
        <p role="status" aria-atomic="true" className="sr-only">
          {region}
        </p>
      </div>
      <div className="mt-auto border-t border-dashed border-slate-300 bg-slate-950 p-4 text-slate-100 dark:border-slate-700">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-lime-300">Likely to hear, seconds after your first press</p>
        <ol className="mt-2 min-h-[7.5rem] space-y-1 font-mono text-sm">
          {lines.length === 0 ? (
            <li className="text-slate-400">Press + five times, quickly.</li>
          ) : (
            lines.map((l) => (
              <li key={l.id} className={cn(styles.line, "text-lime-300")}>
                <span className="inline-block w-14 text-slate-400">{l.at.toFixed(1)}s</span>&quot;{l.text}&quot;
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  )
}

export function RapidFire() {
  return (
    <div className="space-y-5">
      <SpeakAloud />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Stepper mode="every" />
        <Stepper mode="settled" />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The timelines are a simulation that assumes each message is read in turn. Some screen readers queue every update like this;
        others drop or merge them. The steppers use real live regions, so you can also try them with your own screen reader.
      </p>
    </div>
  )
}
