"use client"
import { useRef, useState } from "react"
import { ArrowLeftRight, Wand2 } from "lucide-react"
import { contrast, formatRatio, luminance, parseHex, suggest } from "./color"
import { useAnnouncer } from "./use-announcer"
import { Verdict } from "./verdict"
import { wButton, wInput, wLabel, wPair, wPanel, wRing } from "./ui"

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value)
  const [shown, setShown] = useState(value)
  if (shown !== value) { setShown(value); setText(value) }
  const valid = Boolean(parseHex(text))
  return (
    <div className="min-w-0 flex-[1_1_14rem]">
      <label htmlFor={`${id}-hex`} className={wLabel}>{label}</label>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <input type="color" aria-label={`${label}, color picker`} value={parseHex(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-slate-500 bg-white p-1 dark:bg-slate-900" />
        <input
          id={`${id}-hex`}
          value={text}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-err`}
          onChange={(e) => { setText(e.target.value); const v = e.target.value.trim(); if (parseHex(v)) onChange(v.startsWith("#") ? v : `#${v}`) }}
          className={wInput + " mt-0 min-w-0 flex-[1_1_8rem] font-mono"}
        />
      </div>
      {!valid ? <p id={`${id}-err`} className="mt-1 text-sm font-medium text-red-800 dark:text-red-300">Enter a hex color such as #1a1a1a or #fff.</p> : null}
    </div>
  )
}

// Color pairs from the Fernhill Clinic brand, the course's running example. Ratios are computed live, never stated here.
const FERNHILL_PAIRS = [
  { label: "Navy text on white", fg: "#12263f", bg: "#ffffff" },
  { label: "Teal text on navy", fg: "#0f766e", bg: "#12263f" },
  { label: "Brand teal icon on white", fg: "#00a3ad", bg: "#ffffff" },
  { label: "White label on coral button", fg: "#ffffff", bg: "#f26b4f" },
  { label: "White label on darker coral", fg: "#ffffff", bg: "#bf3b20" },
]

export function ContrastChecker({ preset, idPrefix }: { preset?: Record<string, string>; idPrefix: string }) {
  const [fg, setFg] = useState(preset?.fg && parseHex(preset.fg) ? preset.fg : "#767676")
  const [bg, setBg] = useState(preset?.bg && parseHex(preset.bg) ? preset.bg : "#ffffff")
  const ratio = contrast(fg, bg) ?? 1
  const rows: Array<[string, string, number]> = [
    ["Normal text, AA", "1.4.3", 4.5],
    ["Large text, AA", "1.4.3", 3],
    ["Normal text, AAA", "1.4.6", 7],
    ["Large text, AAA", "1.4.6", 4.5],
    ["UI components and graphics, AA", "1.4.11", 3],
  ]
  const spoken = useAnnouncer(`Contrast ${formatRatio(ratio)}. Normal text AA ${ratio >= 4.5 ? "passes" : "fails"}. Large text and graphics ${ratio >= 3 ? "pass" : "fail"}.`)
  /** Focus goes here when the suggestion is taken, because its button goes away with the problem. */
  const ratioRef = useRef<HTMLDivElement>(null)
  const fix = ratio < 4.5 ? suggest(fg, bg, 4.5) : null
  const darker = fix !== null && luminance(parseHex(fix)!) < luminance(parseHex(fg)!)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <ColorField id={`${idPrefix}-fg`} label="Text or graphic color" value={fg} onChange={setFg} />
        <button type="button" className={wButton} onClick={() => { setFg(bg); setBg(fg) }}><ArrowLeftRight aria-hidden="true" focusable="false" className="h-4 w-4" />Swap</button>
        <ColorField id={`${idPrefix}-bg`} label="Background color" value={bg} onChange={setBg} />
      </div>
      <div role="group" aria-labelledby={`${idPrefix}-pairs`}>
        <p id={`${idPrefix}-pairs`} className={wLabel}>Try a Fernhill Clinic pair</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {FERNHILL_PAIRS.map((p) => (
            <button key={p.label} type="button" className={wButton} onClick={() => { setFg(p.fg); setBg(p.bg) }}>
              <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border border-slate-500 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>A</span>{p.label}
            </button>
          ))}
        </div>
      </div>
      <div className={wPair}>
        <div className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
          <svg role="img" aria-label={`Preview of ${fg} text, a large heading, an outlined button and a search icon on ${bg}. The ratio and results are listed next to it.`} viewBox="0 0 320 170" className="block h-auto w-full">
            <rect width="320" height="170" fill={bg} />
            <g fill={fg} fontFamily="system-ui, sans-serif">
              <text x="20" y="30" fontSize="13" fontWeight="600">Preview</text>
              <text x="20" y="56" fontSize="16">Your flu shot is Friday at 9:00 AM.</text>
              <text x="20" y="92" fontSize="24" fontWeight="700">Book an appointment</text>
            </g>
            <rect x="21" y="113" width="132" height="38" rx="6" fill="none" stroke={fg} strokeWidth="2" />
            <text x="35" y="137" fill={fg} fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="600">Find a clinic</text>
            <g fill="none" stroke={fg} strokeWidth="2.5" transform="translate(172 116)"><circle cx="13" cy="13" r="9" /><path d="m30 30-10-10" /></g>
          </svg>
        </div>
        <div ref={ratioRef} role="group" aria-label="Contrast ratio" tabIndex={-1} className={`${wPanel} ${wRing}`}>
          <p className="text-sm font-semibold">Contrast ratio</p>
          <p className="whitespace-nowrap text-4xl font-bold tabular-nums">{formatRatio(ratio)}</p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Shown to two decimals, never rounded up: 4.49:1 fails a 4.5:1 requirement.</p>
        </div>
      </div>
      {/* A list, not a table: with large text on a phone the result goes under its use instead of off to the side. */}
      <ul role="list" aria-label={`Contrast results for ${fg} on ${bg}`} className="divide-y divide-slate-200 rounded-lg border border-slate-300 text-sm dark:divide-slate-800 dark:border-slate-700">
        {rows.map(([use, sc, need]) => (
          <li key={use} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3">
            <span className="min-w-0 break-words"><span className="font-medium">{use}</span> <span className="block text-slate-600 dark:text-slate-400">Needs {need}:1 ({sc})</span></span>
            <Verdict pass={ratio >= need} />
          </li>
        ))}
      </ul>
      {fix ? (
        <p className="flex flex-wrap items-center gap-3 text-sm">
          <span>{darker ? "Darkened" : "Lightened"} just enough to reach 4.5:1 on this background, the text color becomes <code className="font-mono font-semibold">{fix}</code>.</span>
          <button type="button" className={wButton} onClick={() => { ratioRef.current?.focus(); setFg(fix) }}><Wand2 aria-hidden="true" focusable="false" className="h-4 w-4" />Use {fix}</button>
        </p>
      ) : null}
      <p className="text-sm text-slate-600 dark:text-slate-400">Large text means at least 18 point (about 24 CSS pixels) regular, or 14 point (about 18.66 CSS pixels) bold. A passing ratio is one check, not proof that text is readable in every state.</p>
      <p aria-live="polite" className="sr-only">{spoken}</p>
    </div>
  )
}
