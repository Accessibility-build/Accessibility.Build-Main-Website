"use client"
import { useRef, useState } from "react"
import { RotateCcw, Undo2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { SteadyButton } from "../steady-button"
import { Verdict } from "./verdict"
import { focusOrderProblem, type FocusStop } from "@/lib/courses/design-checks"
import { wButton, wRing } from "./ui"

// Fernhill Clinic's two-column Book an appointment page (Step 2 of 3). The logical order follows reading order: header, then the form column, then the summary column.
const ITEMS = [
  { id: "skip", label: "Skip to main content link", area: "top", why: "A skip link is the first stop so keyboard users can bypass the header." },
  { id: "logo", label: "Fernhill Clinic logo, links to home", area: "header", why: "Header items follow in visual reading order, left to right." },
  { id: "help", label: "Help link", area: "header", why: "Header items follow in visual reading order, left to right." },
  { id: "name", label: "Full name field", area: "form", why: "The form is the main task; its fields follow top to bottom." },
  { id: "dob", label: "Date of birth field", area: "form", why: "Fields follow the order they appear in." },
  { id: "email", label: "Email field", area: "form", why: "Fields follow the order they appear in." },
  { id: "change", label: "Change appointment link", area: "summary", why: "The appointment summary comes after the form, top to bottom." },
  { id: "continue", label: "Continue to step 3 button", area: "summary", why: "The final action comes after the fields it depends on. Here it is also last on the page." },
] as const satisfies ReadonlyArray<{ id: FocusStop; label: string; area: string; why: string }>
const LOGICAL = ITEMS.map((i) => i.id)
type Id = (typeof ITEMS)[number]["id"]
const wIdle = cn(wButton, "aria-disabled:cursor-not-allowed aria-disabled:opacity-60")

export function FocusOrder() {
  const [order, setOrder] = useState<Id[]>([])
  const [checked, setChecked] = useState(false)
  const resultRef = useRef<HTMLDivElement>(null)
  const pick = (id: Id) => { setChecked(false); setOrder((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id])) }
  const pos = (id: Id) => order.indexOf(id) + 1
  const complete = order.length === ITEMS.length
  const problem = complete ? focusOrderProblem(order) : null
  const correct = complete && !problem
  const usual = correct && order.every((id, i) => id === LOGICAL[i])
  const btn = (id: Id, className?: string) => {
    const item = ITEMS.find((i) => i.id === id)!
    const n = pos(id)
    return (
      <button key={id} type="button" aria-pressed={n > 0} onClick={() => pick(id)} className={cn("relative flex min-h-11 w-full flex-col items-start gap-x-2 gap-y-1 rounded-md border-2 border-dashed border-slate-500 bg-white px-1.5 py-2 [@container_(min-width:12rem)]:flex-row [@container_(min-width:12rem)]:items-center [@container_(min-width:12rem)]:px-3 text-left text-sm text-slate-900 hover:bg-blue-50", n > 0 && "border-solid border-blue-700 bg-blue-50", wRing, className)}>
        <span aria-hidden="true" className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold", n ? "bg-blue-700 text-white" : "border border-slate-400 text-slate-500")}>{n || "·"}</span>
        <span className="min-w-0 [overflow-wrap:anywhere]">{item.label}<span className="sr-only">{n ? `, position ${n}` : ", not numbered yet"}</span></span>
      </button>
    )
  }
  return (
    <div className="space-y-4">
      <p className="text-sm">Activate the elements in the order a keyboard user should reach them. Activate a numbered element again to remove it.</p>
      {/* The number moves above the label when the plan is very narrow: a small phone with large text. */}
      <div className="space-y-3 rounded-lg border border-slate-300 bg-slate-100 p-2 text-slate-900 [container-type:inline-size] sm:p-3 dark:border-slate-700">
        {btn("skip")}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-2 rounded-md bg-[#12263F] p-1.5 [@container_(min-width:12rem)]:p-2" aria-label="Header" role="group">{btn("logo")}{btn("help")}</div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3">
          <div role="group" aria-label="Your details form" className="space-y-2 rounded-md bg-white p-1 [@container_(min-width:12rem)]:p-3 shadow-sm"><p className="text-base font-bold">Book an appointment</p><p className="text-sm">Step 2 of 3: Your details</p>{btn("name")}{btn("dob")}{btn("email")}</div>
          <div role="group" aria-label="Appointment summary" className="space-y-2 rounded-md bg-white p-1 [@container_(min-width:12rem)]:p-3 shadow-sm"><p className="text-base font-bold">Your appointment</p><p className="text-sm">Flu shot, Friday, March 6, 9:00 AM, Fernhill Riverside</p>{btn("change")}{btn("continue")}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <SteadyButton type="button" className={wIdle} off={!order.length} onClick={() => { setOrder((o) => o.slice(0, -1)); setChecked(false) }}><Undo2 aria-hidden="true" focusable="false" className="h-4 w-4" />Undo last</SteadyButton>
        <SteadyButton type="button" className={wIdle} off={!order.length} onClick={() => { setOrder([]); setChecked(false) }}><RotateCcw aria-hidden="true" focusable="false" className="h-4 w-4" />Start again</SteadyButton>
        <button type="button" className={cn(wButton, "border-blue-700 bg-blue-700 text-white hover:bg-blue-800 dark:border-blue-400 dark:bg-blue-400 dark:text-slate-950")} onClick={() => { setChecked(true); requestAnimationFrame(() => resultRef.current?.focus()) }}>Check my order ({order.length} of {ITEMS.length})</button>
      </div>
      <div ref={resultRef} tabIndex={-1} aria-live="polite" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
        {checked ? (
          <div className="space-y-2 rounded-lg border border-slate-300 p-4 text-sm dark:border-slate-700">
            <p className="flex flex-wrap items-center gap-2 font-semibold"><Verdict pass={correct} passText="Logical order" failText={complete ? "Not yet logical" : "Not finished"} />{!complete ? `Number all ${ITEMS.length} elements first.` : problem ?? (usual ? "Your order matches the visual reading order." : "This works too: the header links and the form fields stay together, and Continue comes after the fields it depends on. The usual choice is the reading order below.")}</p>
            <details><summary className="cursor-pointer font-semibold">Show the usual order and why</summary><ol className="mt-2 list-decimal space-y-1 pl-6">{ITEMS.map((i) => <li key={i.id}><strong>{i.label}.</strong> {i.why}</li>)}</ol></details>
            <p className="text-slate-600 dark:text-slate-400">2.4.3 Focus Order asks that focus order preserves meaning and operability. Put the same order in your annotations so developers match the DOM to it.</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
