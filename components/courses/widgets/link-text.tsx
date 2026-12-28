"use client"
import { useState } from "react"
import { checkLinkText } from "@/lib/courses/writing-checks"
import { Verdict } from "./verdict"
import { wButton, wInput } from "./ui"

const LINKS = [
  { id: "pdf", before: "The new patient form is ready to print.", text: "Click here", after: "", target: "Downloads the new patient form as a 2 MB PDF", needsFormat: true, model: "Download the new patient form (PDF, 2 MB)" },
  { id: "card", before: "Fernhill East now opens at 7:00 AM on weekdays, with early blood tests every morning.", text: "Read more", after: "", target: "Opens the full news story about longer hours at Fernhill East", needsFormat: false, model: "Read about longer hours at Fernhill East" },
  { id: "url", before: "See opening hours near you with", text: "https://fernhill.example.com/find-a-clinic?ref=home", after: ".", target: "Opens the Find a clinic search", needsFormat: false, model: "the Find a clinic search" },
  { id: "here", before: "Questions about a bill? See", text: "here", after: ".", target: "Opens the billing help page", needsFormat: false, model: "our billing help page" },
  { id: "learn", before: "Some Fernhill clinics have moved their step-free entrances.", text: "Learn more", after: "", target: "Opens the step-free access guide", needsFormat: false, model: "See step-free entrances by clinic" },
]

export function LinkText({ idPrefix }: { idPrefix: string }) {
  const [text, setText] = useState<Record<string, string>>(Object.fromEntries(LINKS.map((l) => [l.id, l.text])))
  const [checked, setChecked] = useState(false)
  const values = LINKS.map((l) => text[l.id].trim())
  const results = LINKS.map((l, i) => ({ ...l, problems: checkLinkText(values[i], values, l.needsFormat) }))
  const good = results.filter((r) => !r.problems.length).length
  return (
    <div className="space-y-4">
      <p className="text-sm">Screen reader users can list all the links on a page, without the text around them.</p>
      <ol role="list" className="space-y-4">
        {LINKS.map((l, i) => (
          <li key={l.id} className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
            <p className="text-sm text-slate-700 dark:text-slate-300">{l.before} <span className="font-semibold text-blue-800 underline dark:text-blue-300">{values[i] || "(empty)"}</span>{l.after}</p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">Destination: {l.target}</p>
            <label htmlFor={`${idPrefix}-${l.id}`} className="mt-2 block text-sm font-semibold">Link text {i + 1}</label>
            <input id={`${idPrefix}-${l.id}`} value={text[l.id]} onChange={(e) => { setText((p) => ({ ...p, [l.id]: e.target.value })); setChecked(false) }} className={wInput} />
            {checked ? (
              <div className="mt-2 text-sm">
                <p className="flex items-center gap-2"><Verdict pass={!results[i].problems.length} passText="Clear" failText="Needs work" /></p>
                {results[i].problems.length ? <ul className="mt-1 list-disc pl-6">{results[i].problems.map((p) => <li key={p}>{p}</li>)}</ul> : null}
                <p className="mt-1 text-slate-600 dark:text-slate-400">One good answer: “{l.model}”</p>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      <button type="button" className={wButton} onClick={() => setChecked(true)}>Check my links</button>
      {/* Always on the page, so the result is announced when it is filled. One message, not one per link. */}
      <p aria-live="polite" className="text-sm font-semibold">{checked ? <>{good} of {LINKS.length} links are clear. 2.4.4 Link Purpose (In Context) is Level A; making links clear on their own (2.4.9, AAA) helps everyone who scans. The result for each link is under its field.</> : null}</p>
    </div>
  )
}
