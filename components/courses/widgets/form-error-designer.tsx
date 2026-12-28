"use client"
import { useState } from "react"
import { errorTexts, judgeErrorState, type ErrorOption as Opt } from "@/lib/courses/design-checks"
import { cn } from "@/lib/utils"
import { Verdict } from "./verdict"
import { wLabel, wPair } from "./ui"

const OPTIONS: Array<{ id: Opt; label: string }> = [
  { id: "label", label: "Keep the visible label above the field" },
  { id: "red", label: "Turn the border red (#b91c1c)" },
  { id: "thick", label: "Make the border thicker (2 px)" },
  { id: "icon", label: "Add an error icon" },
  { id: "message", label: "Add an error message between the label and the field" },
  { id: "fix", label: "Make the message say how to fix it" },
  { id: "linked", label: "Annotate: connect the message to the field for screen readers" },
  { id: "summary", label: "Add an error summary at the top of the form" },
]

export function FormErrorDesigner({ idPrefix }: { idPrefix: string }) {
  const [on, setOn] = useState<Record<Opt, boolean>>({ label: false, red: true, thick: false, icon: false, message: false, fix: false, linked: false, summary: false })
  const [gray, setGray] = useState(false)
  const set = (id: Opt, v: boolean) => setOn((p) => ({ ...p, [id]: v, ...(id === "message" && !v ? { fix: false, linked: false } : {}) }))
  const { message, summary } = errorTexts(on)
  const checks = judgeErrorState(on)
  const score = checks.filter((c) => c.pass).length
  return (
    <div className="space-y-4">
      <div className={wPair}>
        <fieldset>
          <legend className={wLabel}>Design the error state for the Email field on Fernhill Clinic&apos;s Book an appointment form</legend>
          <div className="mt-2 space-y-1">
            {OPTIONS.map((o) => (
              <label key={o.id} className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
                <input id={`${idPrefix}-${o.id}`} type="checkbox" checked={on[o.id]} disabled={(o.id === "fix" || o.id === "linked") && !on.message} onChange={(e) => set(o.id, e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark] disabled:opacity-50" />
                <span className={cn("min-w-0 break-words", (o.id === "fix" || o.id === "linked") && !on.message && "opacity-60")}>{o.label}</span>
              </label>
            ))}
          </div>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={gray} onChange={(e) => setGray(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />View without color</label>
        </fieldset>
        <div role="img" aria-label={`Preview of the Email field in its error state. ${summary ? `An error summary box at the top lists: ${summary}. ` : ""}${on.label ? "Visible label Email. " : "No visible label. "}The field contains margaret.doyle@example and has a ${on.thick ? "2 pixel" : "1 pixel"} ${on.red ? "red" : "gray"} border${on.icon ? ", an error icon" : ""}${message ? `, and the message: ${message}` : ""}.`} className="rounded-lg border border-slate-300 bg-white p-5 text-slate-900" style={gray ? { filter: "grayscale(1)" } : undefined}>
          <div aria-hidden="true">
            {summary ? <div className="mb-4 rounded-md border-2 border-red-700 p-3 text-sm"><p className="font-bold">There is a problem</p><p className="mt-1 text-blue-800 underline [overflow-wrap:anywhere]">{summary}</p></div> : null}
            {on.label ? <p className="text-sm font-semibold">Email</p> : null}
            {message ? <p className="mt-1 text-sm font-medium text-red-800 [overflow-wrap:anywhere]">{message}</p> : null}
            <div className="mt-1 flex items-center gap-2 rounded-md bg-white px-3 py-2.5 text-base" style={{ border: `${on.thick ? 2 : 1}px solid ${on.red ? "#b91c1c" : "#6b7280"}` }}>
              <span className="min-w-0 flex-1 break-all">margaret.doyle@example</span>{on.icon ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-700 text-xs font-bold text-white">!</span> : null}
            </div>
          </div>
        </div>
      </div>
      <ul className="space-y-2" aria-live="polite">
        {checks.map((c) => (
          <li key={c.sc} className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
            <p className="flex flex-wrap items-center gap-2 font-semibold"><Verdict pass={c.pass} passText="Met" failText="Not yet" />{c.sc}</p>
            <p className="mt-1 text-slate-700 dark:text-slate-300">{c.note}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm font-semibold">{score} of {checks.length} met.</p>
    </div>
  )
}
