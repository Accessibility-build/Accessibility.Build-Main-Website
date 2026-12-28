"use client"
import { useEffect, useRef, useState } from "react"
import { Square, Volume2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { wButton, wLabel, wPair } from "./ui"

const FIXES = [
  { id: "heading", label: "Appointment name is marked up as a heading (level 2)" },
  { id: "alt", label: "Clinic photo has a text alternative" },
  { id: "divider", label: "Decorative divider is hidden from screen readers" },
  { id: "price", label: "Old time, new time and Changed label are read as one phrase" },
  { id: "wishlist", label: "Bell icon button has a name and a pressed state" },
  { id: "cta", label: "Main action says what it does instead of “Click here”" },
] as const
type FixId = (typeof FIXES)[number]["id"]

function announcements(on: Record<FixId, boolean>) {
  const list: Array<{ part: string; text: string; problem: boolean }> = []
  list.push(on.alt ? { part: "photo", text: "Image, Fernhill Riverside entrance with a ramp and an automatic door", problem: false } : { part: "photo", text: "Image, IMG underscore 4821 dot jpg", problem: true })
  list.push(on.heading ? { part: "title", text: "Heading level 2, Flu shot, Friday, March 6", problem: false } : { part: "title", text: "Flu shot, Friday, March 6", problem: true })
  if (!on.divider) list.push({ part: "divider", text: "Image, leaf divider", problem: true })
  if (on.price) list.push({ part: "price", text: "Time changed. Was 8:30 AM, now 9:00 AM", problem: false })
  else list.push({ part: "price", text: "9:00 AM", problem: true }, { part: "price", text: "Deleted, 8:30 AM", problem: true }, { part: "price", text: "Changed", problem: true })
  list.push(on.wishlist ? { part: "wishlist", text: "Remind me about my flu shot, toggle button, not pressed", problem: false } : { part: "wishlist", text: "Button", problem: true })
  list.push(on.cta ? { part: "cta", text: "Check in for flu shot, button", problem: false } : { part: "cta", text: "Click here, link", problem: true })
  return list
}

export function ScreenReaderPreview({ idPrefix }: { idPrefix: string }) {
  const [on, setOn] = useState<Record<FixId, boolean>>({ heading: false, alt: false, divider: false, price: false, wishlist: false, cta: false })
  const [speaking, setSpeaking] = useState<number | null>(null)
  const [canSpeak, setCanSpeak] = useState(false)
  const cancelled = useRef(false)
  useEffect(() => { setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window); return () => { if ("speechSynthesis" in window) window.speechSynthesis.cancel() } }, [])
  const items = announcements(on)
  const fixed = Object.values(on).filter(Boolean).length
  const highlight = speaking !== null ? items[speaking]?.part : null

  function speak() {
    if (!canSpeak) return
    window.speechSynthesis.cancel(); cancelled.current = false
    const next = (i: number) => {
      if (cancelled.current || i >= items.length) { setSpeaking(null); return }
      setSpeaking(i)
      const u = new SpeechSynthesisUtterance(items[i].text)
      u.rate = 1.05
      u.onend = () => next(i + 1)
      u.onerror = () => setSpeaking(null)
      window.speechSynthesis.speak(u)
    }
    next(0)
  }
  function stop() { cancelled.current = true; if (canSpeak) window.speechSynthesis.cancel(); setSpeaking(null) }
  /** A fix changes the list, so reading stops: the voice would go on with the old one while the page shows the new one. */
  function apply(next: Record<FixId, boolean>) { stop(); setOn(next) }

  const ringFor = (part: string) => (highlight === part ? "outline outline-[3px] outline-offset-2 outline-amber-500" : "")
  return (
    <div className="space-y-4">
      <div className={wPair}>
        <div role="img" aria-label={`Fernhill Clinic app appointment card: photo of the Fernhill Riverside entrance with a bell button in its corner, the title Flu shot, Friday, March 6 in large bold text, a decorative leaf divider, the time 9:00 AM next to 8:30 AM struck through and a red Changed tag, and a navy button labeled ${on.cta ? "Check in" : "Click here"}.`} className="min-w-0 rounded-lg border border-slate-300 bg-white p-4 text-slate-900">
          <div aria-hidden="true">
            <div className={cn("relative h-36 rounded-md bg-gradient-to-br from-teal-200 to-[#0F766E]", ringFor("photo"))}>
              <span className={cn("absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white", ringFor("wishlist"))}><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#12263F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" /></svg></span>
            </div>
            <p className={cn("mt-3 text-xl font-bold", ringFor("title"))}>Flu shot, Friday, March 6</p>
            <p className={cn("my-2 text-center text-slate-500", ringFor("divider"))}>~ ~ ~</p>
            <p className={cn("flex flex-wrap items-center gap-x-2 gap-y-1", ringFor("price"))}><span className="text-lg font-bold">9:00 AM</span><span className="text-slate-600 line-through">8:30 AM</span><span className="rounded bg-red-700 px-2 py-0.5 text-xs font-bold text-white">Changed</span></p>
            <p className={cn("mt-3 inline-block rounded-md bg-[#12263F] px-4 py-2 text-sm font-semibold text-white", ringFor("cta"))}>{on.cta ? "Check in" : "Click here"}</p>
          </div>
        </div>
        <div className="min-w-0 rounded-lg border border-slate-300 bg-slate-950 p-4 text-slate-100">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">What a screen reader announces, in order</p>
          <ol className="mt-3 space-y-2 font-mono text-sm">
            {items.map((a, i) => (
              <li key={`${a.part}-${i}`} className={cn("rounded px-2 py-1 [overflow-wrap:anywhere]", speaking === i ? "bg-amber-400 text-slate-950" : a.problem ? "bg-slate-800" : "")}>
                <span className="sr-only">{a.problem ? "Problem: " : "Clear: "}</span>“{a.text}”{a.problem ? <span aria-hidden="true" className="ml-2 text-amber-300">⚠</span> : null}
              </li>
            ))}
          </ol>
        </div>
      </div>
      <fieldset>
        <legend className={wLabel}>Design fixes ({fixed} of {FIXES.length} applied)</legend>
        <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-1">
          {FIXES.map((f) => (
            <label key={f.id} className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
              <input type="checkbox" id={`${idPrefix}-${f.id}`} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" checked={on[f.id]} onChange={(e) => apply({ ...on, [f.id]: e.target.checked })} /><span className="min-w-0 break-words">{f.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={wButton} onClick={speaking === null ? speak : stop} disabled={!canSpeak}>{speaking === null ? <Volume2 aria-hidden="true" className="h-4 w-4" /> : <Square aria-hidden="true" className="h-4 w-4" />}{speaking === null ? "Read it aloud" : "Stop"}</button>
        <button type="button" className={wButton} onClick={() => apply({ heading: true, alt: true, divider: true, price: true, wishlist: true, cta: true })}>Apply all fixes</button>
        <button type="button" className={wButton} onClick={() => apply({ heading: false, alt: false, divider: false, price: false, wishlist: false, cta: false })}>Remove all fixes</button>
      </div>
      <p aria-live="polite" className="sr-only">{fixed} of {FIXES.length} fixes applied. {items.length} announcements.</p>
      <p className="text-sm text-slate-600 dark:text-slate-400">{canSpeak ? "Read aloud uses your browser's synthesized voice, not a real screen reader. " : "Your browser does not offer speech, so read the list instead. "}Real screen readers word things differently (NVDA, JAWS, VoiceOver and TalkBack each have their own phrasing), but the problems are the same: a missing name, a missing heading or a jumbled time cannot be fixed by the screen reader. Each fix here is something a designer specifies in the annotations.</p>
    </div>
  )
}
