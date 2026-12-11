"use client"

import { useSyncExternalStore } from "react"
import { Volume2, VolumeX } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * "Speak aloud": reads the demo's announcements out with the browser's own voice (the Web Speech
 * API), so sighted testers can hear what gets said and what never arrives. Off by default, shared by
 * every demo on the page, and only ever speaks after a button press.
 */
let enabled = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
const supported = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined"

function setEnabled(on: boolean) {
  enabled = on
  if (!on && supported()) window.speechSynthesis.cancel()
  emit()
}

/** Queue a message, as a polite live region would. Does nothing while speech is off. */
export function speak(text: string) {
  if (!enabled || !supported()) return
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  window.speechSynthesis.speak(u)
}

export function SpeakAloud() {
  const on = useSyncExternalStore(subscribe, () => enabled, () => false)
  const canSpeak = useSyncExternalStore(subscribe, supported, () => true)

  if (!canSpeak) {
    return <p className="text-sm text-slate-700 dark:text-slate-300">This browser cannot speak aloud, so the demos show the text only.</p>
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button
        type="button"
        aria-pressed={on}
        onClick={() => setEnabled(!on)}
        className={cn(
          "inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 font-bold",
          on
            ? "border-slate-900 bg-lime-300 text-slate-950 dark:border-lime-300"
            : "border-slate-900 bg-white text-slate-900 dark:border-slate-500 dark:bg-slate-950 dark:text-white",
        )}
      >
        {on ? <Volume2 aria-hidden="true" className="h-4 w-4" /> : <VolumeX aria-hidden="true" className="h-4 w-4" />}
        Speak aloud
      </button>
      <p className="max-w-xl text-sm text-slate-700 dark:text-slate-300">
        Reads each announcement with your browser&apos;s voice, for sighted testers. If you use a screen reader, leave this off and listen
        to the real live regions instead.
      </p>
    </div>
  )
}
