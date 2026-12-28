"use client"
import { useState, type ReactNode } from "react"
import { ALT_TEXT_RULES, checkAltText, type AltTextScenario } from "@/lib/courses/writing-checks"
import { cn } from "@/lib/utils"
import { Verdict } from "./verdict"
import { wButton, wInput, wLabel } from "./ui"

type Scenario = { id: AltTextScenario; label: string; context: string; draw: ReactNode }

// What a good answer needs, and the model answers, are in lib/courses/writing-checks.ts.
const SCENARIOS: Scenario[] = [
  {
    id: "entrance", label: "Clinic photo",
    context: "On the Fernhill Riverside page of Find a clinic, this photo is the only place the step-free entrance is shown: a ramp leads up to an automatic sliding door. The clinic name and address are text next to it.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#e0f2f1" /><rect x="18" y="22" width="124" height="70" fill="#c8b8a6" /><rect x="18" y="16" width="124" height="10" fill="#12263F" /><rect x="40" y="30" width="54" height="9" rx="2" fill="#0F766E" /><rect x="96" y="44" width="34" height="48" fill="#bfe3e6" stroke="#12263F" strokeWidth="2" /><line x1="113" y1="44" x2="113" y2="92" stroke="#12263F" strokeWidth="2" /><path d="M20 92 L96 84 L96 92 Z" fill="#9ca3af" /><line x1="22" y1="84" x2="96" y2="77" stroke="#374151" strokeWidth="2" /><rect x="26" y="50" width="22" height="18" fill="#bfe3e6" /><rect x="58" y="50" width="22" height="18" fill="#bfe3e6" /><rect y="92" width="160" height="18" fill="#9ca3af" /></svg>,
  },
  {
    id: "decorative", label: "Decorative divider",
    context: "A thin leaf pattern sits between two sections of the “Prepare for your visit” page on the Fernhill Clinic website. It adds style and carries no information.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><path d="M20 55 C 50 40, 110 70, 140 55" fill="none" stroke="#00A3AD" strokeWidth="2.5" /><path d="M58 50 q 6 -10 14 -6 q -4 9 -14 6 Z" fill="#00A3AD" /><path d="M88 60 q 8 8 14 2 q -6 -8 -14 -2 Z" fill="#00A3AD" /></svg>,
  },
  {
    id: "icon-link", label: "Icon-only link",
    context: "A magnifier icon in the Fernhill Clinic header is a link that opens the site search page. It has no visible text.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#12263F" /><circle cx="74" cy="50" r="20" fill="none" stroke="#ffffff" strokeWidth="6" /><path d="m88 64 18 18" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" /></svg>,
  },
  {
    id: "chart", label: "Chart",
    context: "A Fernhill Clinic report shows a bar chart of appointments booked online each month: January 1,200, February 1,350, March 1,500, April 1,800. A data table with the same numbers follows the chart.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><line x1="20" y1="95" x2="150" y2="95" stroke="#374151" /><rect x="30" y="55" width="20" height="40" fill="#0F766E" /><rect x="60" y="50" width="20" height="45" fill="#0F766E" /><rect x="90" y="45" width="20" height="50" fill="#0F766E" /><rect x="120" y="35" width="20" height="60" fill="#0F766E" /></svg>,
  },
  {
    id: "logo", label: "Logo link",
    context: "The Fernhill Clinic logo (an image) in the header links to the home page.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><circle cx="38" cy="55" r="18" fill="#00A3AD" /><path d="M38 66 C 30 58, 30 48, 38 42 C 46 48, 46 58, 38 66 Z" fill="#ffffff" /><text x="62" y="52" fontFamily="system-ui, sans-serif" fontSize="18" fontWeight="700" fill="#12263F">Fernhill</text><text x="62" y="73" fontFamily="system-ui, sans-serif" fontSize="18" fontWeight="700" fill="#12263F">Clinic</text></svg>,
  },
]

export function AltTextWriter({ idPrefix }: { idPrefix: string }) {
  const [current, setCurrent] = useState<AltTextScenario>(SCENARIOS[0].id)
  const [text, setText] = useState<Record<string, string>>({})
  const [decorative, setDecorative] = useState<Record<string, boolean>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const s = SCENARIOS.find((x) => x.id === current)!
  const rules = ALT_TEXT_RULES[s.id]
  const isDecorative = Boolean(decorative[s.id])
  // Ticking the box empties the alt text, as its label says. What was typed comes back if it is unticked.
  const answer = isDecorative ? "" : text[s.id] ?? ""
  const results = checkAltText(rules, answer, isDecorative)
  const passed = results.every((r) => r.pass)
  // Results belong to the answer that was checked, so an edit clears them until the button is pressed again.
  const edited = () => setChecked((p) => ({ ...p, [s.id]: false }))
  const isGood = (id: AltTextScenario) => Boolean(checked[id]) && checkAltText(ALT_TEXT_RULES[id], decorative[id] ? "" : text[id] ?? "", Boolean(decorative[id])).every((r) => r.pass)
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Images to describe" className="flex flex-wrap gap-2">
        {SCENARIOS.map((x) => (
          <button key={x.id} role="tab" type="button" id={`${idPrefix}-tab-${x.id}`} aria-selected={x.id === current} aria-controls={`${idPrefix}-panel`} tabIndex={x.id === current ? 0 : -1}
            onClick={() => setCurrent(x.id)}
            onKeyDown={(e) => { const i = SCENARIOS.findIndex((y) => y.id === current); const n = e.key === "ArrowRight" ? (i + 1) % SCENARIOS.length : e.key === "ArrowLeft" ? (i - 1 + SCENARIOS.length) % SCENARIOS.length : -1; if (n >= 0) { e.preventDefault(); setCurrent(SCENARIOS[n].id); document.getElementById(`${idPrefix}-tab-${SCENARIOS[n].id}`)?.focus() } }}
            className={cn(wButton, x.id === current && "border-2 border-blue-700 bg-blue-50 text-blue-900 underline decoration-2 underline-offset-4 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-100")}>
            {x.label}{isGood(x.id) ? <span><span aria-hidden="true">✓</span><span className="sr-only">, good alt text</span></span> : null}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${idPrefix}-panel`} aria-labelledby={`${idPrefix}-tab-${s.id}`} className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 max-w-[20rem] flex-[1_1_14rem] overflow-hidden rounded-lg border border-slate-300 bg-white" style={{ aspectRatio: "160 / 110" }} aria-hidden="true">{s.draw}</div>
        <div className="min-w-0 flex-[3_1_16rem] space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300"><strong>Context:</strong> {s.context}</p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={isDecorative} onChange={(e) => { setDecorative((p) => ({ ...p, [s.id]: e.target.checked })); edited() }} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />This image is decorative (alt text left empty)</label>
          <div>
            <label htmlFor={`${idPrefix}-alt`} className={wLabel}>Alt text</label>
            <textarea id={`${idPrefix}-alt`} rows={2} disabled={isDecorative} value={answer} onChange={(e) => { setText((p) => ({ ...p, [s.id]: e.target.value })); edited() }} className={cn(wInput, "min-h-[4.5rem] disabled:opacity-60")} />
          </div>
          <button type="button" className={wButton} onClick={() => setChecked((p) => ({ ...p, [s.id]: true }))}>Check my alt text</button>
        </div>
      </div>
      <div aria-live="polite">
        {checked[s.id] ? (
          <div className="space-y-2 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
            <p className="flex items-center gap-2 font-semibold"><Verdict pass={passed} passText="Good alt text" failText="Not there yet" /></p>
            <ul className="space-y-1 text-sm">{results.map((r) => <li key={r.label} className="flex flex-wrap items-start gap-x-2"><Verdict pass={r.pass} passText="Yes" failText="No" /><span className="min-w-[min(100%,7rem)] flex-1 break-words">{r.label}</span></li>)}</ul>
            <p className="text-sm"><strong>One good answer:</strong> {rules.model}</p>
          </div>
        ) : null}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">The feedback checks for key information and common mistakes; it cannot judge every good answer. Alt text depends on context: the same entrance photo needs different alt text on Find a clinic and in a news story about the new ramp.</p>
    </div>
  )
}
