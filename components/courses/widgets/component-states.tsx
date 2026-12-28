"use client"
import { useState } from "react"
import { STATES, judgeStates, type ComponentState as State, type Cue } from "@/lib/courses/design-checks"
import { cn } from "@/lib/utils"
import { useAnnouncer } from "./use-announcer"
import { Verdict } from "./verdict"
import { wInput, wLabel } from "./ui"

const CUES: Array<{ id: Cue; label: string }> = [
  { id: "none", label: "No change" },
  { id: "color", label: "Color change only" },
  { id: "outline", label: "2 px outline ring" },
  { id: "underline", label: "Thick underline bar" },
  { id: "icon", label: "Check icon or text change" },
  { id: "fill", label: "Inverted fill (dark background, light text)" },
]
const STATE_LABEL: Record<State, string> = { hover: "Hover", focus: "Keyboard focus", selected: "Selected", disabled: "Disabled" }

function Preview({ component, state, cue }: { component: string; state: State | "default"; cue: Cue }) {
  const base = "inline-flex min-h-10 min-w-0 max-w-full items-center gap-2 rounded-md px-4 text-sm font-semibold [overflow-wrap:anywhere]"
  const styles: Record<Cue, string> = {
    none: "border border-slate-500 bg-white text-slate-900",
    color: "border border-blue-500 bg-blue-50 text-blue-900",
    outline: "border border-slate-500 bg-white text-slate-900 outline outline-2 outline-offset-2 outline-blue-800",
    underline: "border border-slate-500 bg-white text-slate-900 shadow-[inset_0_-4px_0_#1e3a8a]",
    icon: "border border-slate-500 bg-white text-slate-900",
    fill: "border border-slate-900 bg-slate-900 text-white",
  }
  const disabled = state === "disabled"
  const cls = state === "default" ? styles.none : disabled && cue === "color" ? "border border-slate-300 bg-slate-100 text-slate-600" : styles[cue]
  const check = cue === "icon" && !disabled ? "✓" : ""
  // Fernhill Clinic samples: the My visits tabs, a Find a clinic filter and a booking form option.
  const text = component === "tab" ? "Upcoming" : component === "checkbox" ? "Text me reminders" : "Open now"
  return <span className={cn(base, cls)}>{component === "checkbox" ? <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border-2 border-current text-[10px]">{check}</span> : check ? <span>{check}</span> : null}{text}{disabled && cue === "icon" ? " (unavailable)" : ""}</span>
}

export function ComponentStates({ idPrefix }: { idPrefix: string }) {
  const [component, setComponent] = useState("tab")
  const [cues, setCues] = useState<Record<State, Cue>>({ hover: "color", focus: "color", selected: "color", disabled: "none" })
  const verdicts = judgeStates(cues)
  const results = STATES.map((s) => ({ state: s, ...verdicts[s] }))
  const unclear = results.filter((r) => !r.pass)
  const allPass = !unclear.length
  // Names the state that was changed and what became of it: "some states need a clearer cue" alone is often true before and after.
  const [changed, setChanged] = useState<State | null>(null)
  const now = results.find((r) => r.state === changed)
  const spoken = useAnnouncer(now ? `${STATE_LABEL[now.state]}: ${!now.pass ? "unclear" : now.state === "hover" ? "optional" : "clear"}. ${now.note} ${allPass ? "Every required state is distinguishable." : `Still unclear: ${unclear.map((r) => STATE_LABEL[r.state].toLowerCase()).join(", ")}.`}` : "")
  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <label htmlFor={`${idPrefix}-comp`} className={wLabel}>Component</label>
        <select id={`${idPrefix}-comp`} value={component} onChange={(e) => setComponent(e.target.value)} className={wInput}>
          <option value="tab">Tab in a tab list</option>
          <option value="button">Toggle button</option>
          <option value="checkbox">Checkbox</option>
        </select>
      </div>
      {/* One set of controls: a row for each state where the tool has room for it, otherwise stacked. */}
      <div className="overflow-hidden rounded-lg border border-slate-300 [container-type:inline-size] dark:border-slate-700">
        <div aria-hidden="true" className="hidden grid-cols-[9rem_14rem_11rem_minmax(0,1fr)] gap-4 bg-slate-100 px-4 py-3 text-sm font-semibold dark:bg-slate-800 [@container_(min-width:50rem)]:grid">
          <span>State</span><span>How it is shown</span><span>Preview</span><span>Result</span>
        </div>
        <ul role="list" className="divide-y divide-slate-200 dark:divide-slate-800">
          <li className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4 py-4 [@container_(min-width:32rem)]:grid-cols-2 [@container_(min-width:32rem)]:items-start [@container_(min-width:32rem)]:gap-4 [@container_(min-width:50rem)]:grid-cols-[9rem_14rem_11rem_minmax(0,1fr)]">
            <h4 className="text-sm font-semibold">Default</h4>
            <p className="text-sm text-slate-600 dark:text-slate-400">Starting point</p>
            <div aria-hidden="true" className="rounded-md bg-white p-2"><Preview component={component} state="default" cue="none" /></div>
            <span className="hidden [@container_(min-width:50rem)]:block" />
          </li>
          {results.map((r) => (
            <li key={r.state} className="grid grid-cols-[minmax(0,1fr)] gap-3 px-4 py-4 [@container_(min-width:32rem)]:grid-cols-2 [@container_(min-width:32rem)]:items-start [@container_(min-width:32rem)]:gap-4 [@container_(min-width:50rem)]:grid-cols-[9rem_14rem_11rem_minmax(0,1fr)]">
              <h4 className="text-sm font-semibold">{STATE_LABEL[r.state]}</h4>
              <div>
                <label htmlFor={`${idPrefix}-${r.state}`} className="text-sm text-slate-700 dark:text-slate-300 [@container_(min-width:50rem)]:sr-only">How the {STATE_LABEL[r.state].toLowerCase()} state is shown</label>
                <select id={`${idPrefix}-${r.state}`} value={cues[r.state]} onChange={(e) => { setCues((p) => ({ ...p, [r.state]: e.target.value as Cue })); setChanged(r.state) }} className={cn(wInput, "[@container_(min-width:50rem)]:mt-0")}>
                  {CUES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
              </div>
              <div aria-hidden="true" className="rounded-md bg-white p-2"><Preview component={component} state={r.state} cue={cues[r.state]} /></div>
              <div className="text-sm"><Verdict pass={r.pass} passText={r.state === "hover" ? "Optional" : "Clear"} failText="Unclear" /><p className="mt-1 text-slate-700 dark:text-slate-300">{r.note}</p></div>
            </li>
          ))}
        </ul>
      </div>
      <p aria-live="polite" className="sr-only">{spoken}</p>
      <p className="flex items-center gap-2 text-sm font-semibold"><Verdict pass={allPass} passText="Every required state is distinguishable" failText="Some states need a clearer cue" /></p>
      <p className="text-sm text-slate-600 dark:text-slate-400">Design every state in your component library once, and document it, so each product team does not reinvent it. Check that focus and selected look different from each other, because a focused, selected tab shows both at once.</p>
    </div>
  )
}
