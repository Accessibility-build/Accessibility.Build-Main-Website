"use client"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Verdict } from "./verdict"
import { wButton, wInput, wLabel } from "./ui"

type Scenario = {
  id: string
  label: string
  context: string
  draw: ReactNode
  decorative: boolean
  /** Each group needs at least one match (lower case, regular expressions). */
  must: Array<{ label: string; any: RegExp }>
  avoid?: Array<{ label: string; re: RegExp }>
  maxLength: number
  model: string
}

const SCENARIOS: Scenario[] = [
  {
    id: "entrance", label: "Clinic photo", decorative: false, maxLength: 150,
    context: "On the Fernhill Riverside page of Find a clinic, this photo is the only place the step-free entrance is shown: a ramp leads up to an automatic sliding door. The clinic name and address are text next to it.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#e0f2f1" /><rect x="18" y="22" width="124" height="70" fill="#c8b8a6" /><rect x="18" y="16" width="124" height="10" fill="#12263F" /><rect x="40" y="30" width="54" height="9" rx="2" fill="#0F766E" /><rect x="96" y="44" width="34" height="48" fill="#bfe3e6" stroke="#12263F" strokeWidth="2" /><line x1="113" y1="44" x2="113" y2="92" stroke="#12263F" strokeWidth="2" /><path d="M20 92 L96 84 L96 92 Z" fill="#9ca3af" /><line x1="22" y1="84" x2="96" y2="77" stroke="#374151" strokeWidth="2" /><rect x="26" y="50" width="22" height="18" fill="#bfe3e6" /><rect x="58" y="50" width="22" height="18" fill="#bfe3e6" /><rect y="92" width="160" height="18" fill="#9ca3af" /></svg>,
    must: [{ label: "Says what it shows (the entrance)", any: /entrance|entry|door|way in/ }, { label: "Mentions the ramp (step-free access)", any: /ramp|step-free|step free|no steps|level access|wheelchair/ }, { label: "Mentions the automatic door", any: /automatic|sliding|power/ }],
    model: "Step-free entrance: a ramp leads up to an automatic sliding door",
  },
  {
    id: "decorative", label: "Decorative divider", decorative: true, maxLength: 0,
    context: "A thin leaf pattern sits between two sections of the “Prepare for your visit” page on the Fernhill Clinic website. It adds style and carries no information.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><path d="M20 55 C 50 40, 110 70, 140 55" fill="none" stroke="#00A3AD" strokeWidth="2.5" /><path d="M58 50 q 6 -10 14 -6 q -4 9 -14 6 Z" fill="#00A3AD" /><path d="M88 60 q 8 8 14 2 q -6 -8 -14 -2 Z" fill="#00A3AD" /></svg>,
    must: [], model: "Mark it decorative: empty alt (alt=\"\"), so screen readers skip it.",
  },
  {
    id: "icon-link", label: "Icon-only link", decorative: false, maxLength: 40,
    context: "A magnifier icon in the Fernhill Clinic header is a link that opens the site search page. It has no visible text.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#12263F" /><circle cx="74" cy="50" r="20" fill="none" stroke="#ffffff" strokeWidth="6" /><path d="m88 64 18 18" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" /></svg>,
    must: [{ label: "Names the function (search)", any: /search/ }],
    avoid: [{ label: "Describes the picture instead of the function (magnifier, magnifying glass, icon)", re: /magnif|glass|icon/ }],
    model: "Search",
  },
  {
    id: "chart", label: "Chart", decorative: false, maxLength: 160,
    context: "A Fernhill Clinic report shows a bar chart of appointments booked online each month: January 1,200, February 1,350, March 1,500, April 1,800. A data table with the same numbers follows the chart.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><line x1="20" y1="95" x2="150" y2="95" stroke="#374151" /><rect x="30" y="55" width="20" height="40" fill="#0F766E" /><rect x="60" y="50" width="20" height="45" fill="#0F766E" /><rect x="90" y="45" width="20" height="50" fill="#0F766E" /><rect x="120" y="35" width="20" height="60" fill="#0F766E" /></svg>,
    must: [{ label: "Says what is measured (appointments booked online)", any: /appointment|booking|booked/ }, { label: "Gives the main finding (it rises)", any: /ris|increas|grew|grow|up |upward|climb/ }, { label: "Includes the range or change (1,200 to 1,800, or 50%)", any: /1,?200|1,?800|50 ?%|50 percent/ }],
    model: "Bar chart: appointments booked online rose every month, from 1,200 in January to 1,800 in April, a 50% increase. Full figures in the table below.",
  },
  {
    id: "logo", label: "Logo link", decorative: false, maxLength: 40,
    context: "The Fernhill Clinic logo (an image) in the header links to the home page.",
    draw: <svg viewBox="0 0 160 110" className="h-full w-full"><rect width="160" height="110" fill="#ffffff" /><circle cx="38" cy="55" r="18" fill="#00A3AD" /><path d="M38 66 C 30 58, 30 48, 38 42 C 46 48, 46 58, 38 66 Z" fill="#ffffff" /><text x="62" y="52" fontFamily="system-ui, sans-serif" fontSize="18" fontWeight="700" fill="#12263F">Fernhill</text><text x="62" y="73" fontFamily="system-ui, sans-serif" fontSize="18" fontWeight="700" fill="#12263F">Clinic</text></svg>,
    must: [{ label: "Includes the clinic name (Fernhill)", any: /fernhill/ }],
    avoid: [{ label: "Uses the word logo, which adds nothing for most users", re: /\blogo\b/ }],
    model: "Fernhill Clinic home",
  },
]

const COMMON_AVOID = [{ label: "Starts with “image of”, “picture of” or “photo of” (screen readers already say image)", re: /^(an? )?(image|picture|photo|graphic) (of|showing)/ }]

export function AltTextWriter({ idPrefix }: { idPrefix: string }) {
  const [current, setCurrent] = useState(SCENARIOS[0].id)
  const [text, setText] = useState<Record<string, string>>({})
  const [decorative, setDecorative] = useState<Record<string, boolean>>({})
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const s = SCENARIOS.find((x) => x.id === current)!
  const value = (text[s.id] ?? "").trim()
  const lower = value.toLowerCase()
  const isDecorative = Boolean(decorative[s.id])
  const results: Array<{ label: string; pass: boolean }> = s.decorative
    ? [{ label: "Marked as decorative", pass: isDecorative }, { label: "No alt text written", pass: !value }]
    : [
        { label: "Not marked as decorative (it carries information)", pass: !isDecorative },
        ...s.must.map((m) => ({ label: m.label, pass: m.any.test(lower) })),
        ...[...COMMON_AVOID, ...(s.avoid ?? [])].map((a) => ({ label: `Avoids: ${a.label}`, pass: !a.re.test(lower) })),
        { label: `Concise (${value.length} of about ${s.maxLength} characters)`, pass: value.length > 0 && value.length <= s.maxLength },
      ]
  const passed = results.every((r) => r.pass)
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Images to describe" className="flex flex-wrap gap-2">
        {SCENARIOS.map((x) => (
          <button key={x.id} role="tab" type="button" id={`${idPrefix}-tab-${x.id}`} aria-selected={x.id === current} aria-controls={`${idPrefix}-panel`} tabIndex={x.id === current ? 0 : -1}
            onClick={() => setCurrent(x.id)}
            onKeyDown={(e) => { const i = SCENARIOS.findIndex((y) => y.id === current); const n = e.key === "ArrowRight" ? (i + 1) % SCENARIOS.length : e.key === "ArrowLeft" ? (i - 1 + SCENARIOS.length) % SCENARIOS.length : -1; if (n >= 0) { e.preventDefault(); setCurrent(SCENARIOS[n].id); document.getElementById(`${idPrefix}-tab-${SCENARIOS[n].id}`)?.focus() } }}
            className={cn(wButton, x.id === current && "border-blue-700 bg-blue-50 text-blue-900 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-100")}>
            {x.label}{checked[x.id] ? " ✓" : ""}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${idPrefix}-panel`} aria-labelledby={`${idPrefix}-tab-${s.id}`} className="grid gap-4 md:grid-cols-[14rem_1fr]">
        <div className="overflow-hidden rounded-lg border border-slate-300 bg-white" style={{ aspectRatio: "160 / 110" }} aria-hidden="true">{s.draw}</div>
        <div className="space-y-3">
          <p className="text-sm text-slate-700 dark:text-slate-300"><strong>Context:</strong> {s.context}</p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm"><input type="checkbox" checked={isDecorative} onChange={(e) => setDecorative((p) => ({ ...p, [s.id]: e.target.checked }))} className="h-5 w-5 accent-blue-700" />This image is decorative (alt text left empty)</label>
          <div>
            <label htmlFor={`${idPrefix}-alt`} className={wLabel}>Alt text</label>
            <textarea id={`${idPrefix}-alt`} rows={2} disabled={isDecorative} value={text[s.id] ?? ""} onChange={(e) => setText((p) => ({ ...p, [s.id]: e.target.value }))} className={cn(wInput, "min-h-[4.5rem] disabled:opacity-60")} />
          </div>
          <button type="button" className={wButton} onClick={() => setChecked((p) => ({ ...p, [s.id]: true }))}>Check my alt text</button>
        </div>
      </div>
      <div aria-live="polite">
        {checked[s.id] ? (
          <div className="space-y-2 rounded-lg border border-slate-300 p-4 dark:border-slate-700">
            <p className="flex items-center gap-2 font-semibold"><Verdict pass={passed} passText="Good alt text" failText="Not there yet" /></p>
            <ul className="space-y-1 text-sm">{results.map((r) => <li key={r.label} className="flex items-start gap-2"><Verdict pass={r.pass} passText="Yes" failText="No" /><span>{r.label}</span></li>)}</ul>
            <p className="text-sm"><strong>One good answer:</strong> {s.model}</p>
          </div>
        ) : null}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">The feedback checks for key information and common mistakes; it cannot judge every good answer. Alt text depends on context: the same entrance photo needs different alt text on Find a clinic and in a news story about the new ramp.</p>
    </div>
  )
}
