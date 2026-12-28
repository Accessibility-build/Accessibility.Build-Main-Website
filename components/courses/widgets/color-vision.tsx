"use client"
import { useState } from "react"
import { wLabel, wPair } from "./ui"

// Machado, Oliveira and Fernandes (2009), severity 1.0, applied in linear RGB: the same matrices Chrome and
// Firefox use in their own color vision simulators, so this tool agrees with the browser's. The last one is
// relative luminance. Do not swap in the "ColorMatrix" set (0.625 0.375 ...): its author called it inaccurate,
// and it shows red and green as clearly different. Real color vision varies; this is a design aid only.
const MODES = [
  { id: "none", label: "Typical color vision", matrix: null },
  { id: "protanopia", label: "Protanopia (no red cones)", matrix: "0.152286 1.052583 -0.204868 0 0 0.114503 0.786281 0.099216 0 0 -0.003882 -0.048116 1.051998 0 0 0 0 0 1 0" },
  { id: "deuteranopia", label: "Deuteranopia (no green cones)", matrix: "0.367322 0.860646 -0.227968 0 0 0.280085 0.672501 0.047413 0 0 -0.011820 0.042940 0.968881 0 0 0 0 0 1 0" },
  { id: "tritanopia", label: "Tritanopia (no blue cones)", matrix: "1.255528 -0.076749 -0.178779 0 0 -0.078411 0.930809 0.147602 0 0 0.004733 0.691367 0.303900 0 0 0 0 0 1 0" },
  { id: "achromatopsia", label: "Achromatopsia (no color)", matrix: "0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0" },
] as const

const SCENES = {
  chart: "Bar chart of monthly online bookings at two Fernhill clinics",
  status: "Today's status for three Fernhill clinics",
  form: "Fernhill booking form with one field in error",
  links: "Fernhill help paragraph with two links",
} as const
type Scene = keyof typeof SCENES

function SceneSvg({ scene, cues, pid }: { scene: Scene; cues: boolean; pid: string }) {
  const t = { fontFamily: "system-ui, sans-serif", fontSize: 14, fill: "#1f2937" }
  if (scene === "chart") {
    const riverside = [60, 90, 75, 110], east = [80, 70, 100, 95]
    return (
      <svg viewBox="0 0 360 220" className="h-auto w-full">
        {cues ? <defs><pattern id={pid} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#16a34a" /><rect width="3" height="6" fill="#ffffff" /></pattern></defs> : null}
        <line x1="40" y1="170" x2="340" y2="170" stroke="#4b5563" />
        {riverside.map((h, i) => <rect key={`r${i}`} x={52 + i * 72} y={170 - h} width="24" height={h} fill="#dc2626" />)}
        {east.map((h, i) => <rect key={`e${i}`} x={78 + i * 72} y={170 - h} width="24" height={h} fill={cues ? `url(#${pid})` : "#16a34a"} stroke={cues ? "#166534" : "none"} />)}
        {["Jan", "Feb", "Mar", "Apr"].map((q, i) => <text key={q} x={64 + i * 72} y="190" {...t}>{q}</text>)}
        {cues ? (
          <>
            {riverside.map((h, i) => <text key={`rl${i}`} x={56 + i * 72} y={164 - h} {...t} fontSize="11">R</text>)}
            {east.map((h, i) => <text key={`el${i}`} x={83 + i * 72} y={164 - east[i]} {...t} fontSize="11">E</text>)}
          </>
        ) : null}
        <rect x="30" y="202" width="14" height="14" fill="#dc2626" /><text x="50" y="214" {...t}>Riverside{cues ? " (R, solid)" : ""}</text>
        <rect x="205" y="202" width="14" height="14" fill={cues ? `url(#${pid})` : "#16a34a"} stroke={cues ? "#166534" : "none"} /><text x="225" y="214" {...t}>East{cues ? " (E, striped)" : ""}</text>
      </svg>
    )
  }
  if (scene === "status") {
    const rows = [["Riverside", "#16a34a", "Open", "✓"], ["Oak Street", "#dc2626", "Closed today", "✕"], ["East", "#ca8a04", "Long wait", "!"]] as const
    return (
      <svg viewBox="0 0 360 170" className="h-auto w-full">
        {rows.map(([name, color, label, glyph], i) => (
          <g key={name} transform={`translate(20 ${25 + i * 48})`}>
            <rect width="320" height="38" rx="6" fill="#f9fafb" stroke="#d1d5db" />
            <circle cx="22" cy="19" r="9" fill={color} />
            {cues ? <text x="17.5" y="24" fontFamily="system-ui, sans-serif" fontSize="13" fontWeight="700" fill="#ffffff">{glyph}</text> : null}
            <text x="42" y="24" {...t} fontWeight="600">{name}</text>
            {cues ? <text x="200" y="24" {...t}>{label}</text> : null}
          </g>
        ))}
      </svg>
    )
  }
  if (scene === "form") {
    return (
      <svg viewBox="0 0 360 200" className="h-auto w-full">
        <text x="20" y="30" {...t} fontWeight="600">Email</text>
        <rect x="20" y="40" width="320" height="38" rx="4" fill="#fff" stroke="#6b7280" strokeWidth="1.5" />
        <text x="32" y="64" {...t}>margaret.doyle@example.com</text>
        <text x="20" y="110" {...t} fontWeight="600">Phone</text>
        <rect x="20" y="120" width="320" height="38" rx="4" fill="#fff" stroke="#dc2626" strokeWidth={cues ? 2.5 : 1.5} />
        <text x="32" y="144" {...t}>12345</text>
        {cues ? <><circle cx="29" cy="178" r="8" fill="#b91c1c" /><text x="26" y="183" fontFamily="system-ui, sans-serif" fontSize="12" fontWeight="700" fill="#fff">!</text><text x="44" y="183" {...t} fill="#b91c1c">Enter a phone number with 10 digits</text></> : null}
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 360 120" className="h-auto w-full">
      <text x="20" y="40" {...t}>Read how to <tspan fill="#2563eb" textDecoration={cues ? "underline" : undefined}>prepare for your visit</tspan> before</text>
      <text x="20" y="64" {...t}>you come in, or <tspan fill="#2563eb" textDecoration={cues ? "underline" : undefined}>call your clinic</tspan>.</text>
    </svg>
  )
}

export function ColorVision({ preset, idPrefix }: { preset?: Record<string, string>; idPrefix: string }) {
  const scene: Scene = preset?.scene && preset.scene in SCENES ? (preset.scene as Scene) : "chart"
  const [mode, setMode] = useState<string>("deuteranopia")
  const [cues, setCues] = useState(false)
  const [all, setAll] = useState(false)
  const fid = (id: string) => `${idPrefix}-cv-${id}`.replace(/[^a-zA-Z0-9_-]/g, "")
  const shown = all ? MODES : MODES.filter((m) => m.id === "none" || m.id === mode)
  return (
    <div className="space-y-4">
      <svg aria-hidden="true" focusable="false" className="absolute h-0 w-0">
        <defs>{MODES.filter((m) => m.matrix).map((m) => <filter key={m.id} id={fid(m.id)} colorInterpolationFilters="linearRGB"><feColorMatrix type="matrix" values={m.matrix!} /></filter>)}</defs>
      </svg>
      <div className={wPair}>
        <fieldset>
          <legend className={wLabel}>Simulate</legend>
          <div className="mt-2 space-y-1">
            {MODES.filter((m) => m.matrix).map((m) => (
              <label key={m.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                <input type="radio" name={`${idPrefix}-mode`} value={m.id} checked={mode === m.id} disabled={all} onChange={() => setMode(m.id)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />{m.label}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={cues} onChange={(e) => setCues(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Add non-color cues (text, icons, patterns, underlines)</label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />Show all simulations side by side</label>
        </div>
      </div>
      <ul role="list" className={wPair} aria-label={`${SCENES[scene]}, ${cues ? "with" : "without"} non-color cues`}>
        {shown.map((m) => (
          <li key={m.id} className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-700">
            <p className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold dark:border-slate-800 dark:bg-slate-900">{m.label}</p>
            <div className="bg-white p-3" style={m.matrix ? { filter: `url(#${fid(m.id)})` } : undefined} role="img" aria-label={`${SCENES[scene]} as seen with ${m.label.toLowerCase()}`}>
              <SceneSvg scene={scene} cues={cues} pid={fid(`stripe-${m.id}`)} />
            </div>
          </li>
        ))}
      </ul>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        {cues
          ? "With text, icons, patterns or underlines, the information survives every simulation, including no color at all. That is what 1.4.1 Use of Color asks for."
          : "Compare the panels: when color is the only cue, some simulations make the categories hard or impossible to tell apart. Turn on non-color cues to see the difference."}
        {" "}Simulations are approximations. They help you spot problems; they cannot show how any individual sees.
      </p>
      <p className="sr-only" aria-live="polite">{cues ? "Non-color cues are on." : "Non-color cues are off."}</p>
    </div>
  )
}

