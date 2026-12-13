"use client"

import { useEffect, useRef, useState } from "react"
import { ShoppingBasket } from "lucide-react"
import { cn } from "@/lib/utils"
import styles from "./announce.module.css"
import { SpeakAloud, speak } from "./speech"

const MESSAGE = "Added to basket."

type Line = { id: number; heard: boolean; text: string }
type Way = "injected" | "unchanged" | "recipe"

const WAYS: { way: Way; label: string; title: string; how: string }[] = [
  {
    way: "injected",
    label: "A",
    title: "Region added with the message",
    how: "Each click adds a new role=\"status\" element that already holds the message.",
  },
  {
    way: "unchanged",
    label: "B",
    title: "Region in place, same words",
    how: "The region is there from the start, and each click writes the same words into it.",
  },
  {
    way: "recipe",
    label: "C",
    title: "The recipe",
    how: "The region is there from the start. Each click clears it, then writes the message a moment later.",
  },
]

let lineId = 0

function Basket({ way, label, title, how }: (typeof WAYS)[number]) {
  const [count, setCount] = useState(0)
  const [text, setText] = useState("")
  const [lines, setLines] = useState<Line[]>([])
  const injectHost = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const log = (heard: boolean, t: string) => {
    setLines((l) => [{ id: ++lineId, heard, text: t }, ...l].slice(0, 5))
    // Speak only what would be heard; the silent cases stay silent.
    if (heard) speak(t)
  }

  const add = () => {
    setCount((c) => c + 1)
    if (way === "injected") {
      // A brand new live region that arrives already holding its message.
      const host = injectHost.current
      if (host) {
        host.replaceChildren()
        const p = document.createElement("p")
        p.setAttribute("role", "status")
        p.className = "text-sm font-semibold text-slate-900 dark:text-white"
        p.textContent = MESSAGE
        host.append(p)
      }
      log(false, "Often nothing. The region arrived with its message already inside, so there was no change to announce.")
    } else if (way === "unchanged") {
      // The region exists, but writing identical text changes nothing in the page.
      const first = text !== MESSAGE
      setText(MESSAGE)
      log(first, first ? MESSAGE : "Nothing. The words did not change, so the page sent no update.")
    } else {
      // The recipe: clear, then write after a beat, so even the same words are new.
      clearTimeout(timer.current)
      setText("")
      timer.current = setTimeout(() => {
        setText(MESSAGE)
        log(true, MESSAGE)
      }, 150)
    }
  }

  return (
    <div className="flex min-w-0 flex-col rounded-2xl border-2 border-slate-900 bg-white dark:border-slate-600 dark:bg-slate-900">
      <div className="border-b-2 border-slate-900 p-5 dark:border-slate-600">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Version {label}</p>
        <h3 className="mt-1 text-lg font-black text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{how}</p>
      </div>
      <div className="space-y-3 p-5">
        <button
          type="button"
          onClick={add}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-4 font-bold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          <ShoppingBasket aria-hidden="true" className="h-4 w-4" />
          Add to basket
          <span className="sr-only">, version {label}</span>
        </button>
        <p className="text-sm text-slate-700 dark:text-slate-300">
          In basket: <span className="font-mono font-bold text-slate-900 dark:text-white">{count}</span>
        </p>
        {/* The visible message is the live region itself. */}
        <div className="min-h-6">
          {way === "injected" ? (
            <div ref={injectHost} />
          ) : (
            <p role="status" aria-atomic="true" className="text-sm font-semibold text-slate-900 dark:text-white">
              {text}
            </p>
          )}
        </div>
      </div>
      <div className="mt-auto border-t border-dashed border-slate-300 bg-slate-950 p-4 text-slate-100 dark:border-slate-700">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-lime-300">Likely to hear</p>
        <ol className="mt-2 min-h-[5.5rem] space-y-1.5 font-mono text-sm">
          {lines.length === 0 ? (
            <li className="text-slate-400">Press Add to basket a few times.</li>
          ) : (
            lines.map((l) => (
              <li key={l.id} className={cn(styles.line, l.heard ? "text-lime-300" : "text-slate-300")}>
                <span aria-hidden="true">{l.heard ? "▶ " : "· "}</span>
                {l.heard ? `"${l.text}"` : l.text}
              </li>
            ))
          )}
        </ol>
      </div>
    </div>
  )
}

export function CartTrio() {
  return (
    <div className="space-y-5">
      <SpeakAloud />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {WAYS.map((w) => (
          <Basket key={w.way} {...w} />
        ))}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The dark panels are a simulation of what is commonly heard, newest first; real results vary by screen reader and browser. The
        buttons use real live regions, so you can also try them with your own screen reader.
      </p>
    </div>
  )
}
