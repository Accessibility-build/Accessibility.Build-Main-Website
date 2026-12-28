"use client"
import { useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

type Layer = "headings" | "landmarks" | "order" | "names"
const LAYERS: Array<{ id: Layer; label: string; badge: string }> = [
  { id: "headings", label: "Headings and levels", badge: "bg-purple-700" },
  { id: "landmarks", label: "Landmarks", badge: "bg-teal-700" },
  { id: "order", label: "Focus order", badge: "bg-blue-700" },
  { id: "names", label: "Accessible names", badge: "bg-orange-700" },
]
const NOTES: Record<Layer, string[]> = {
  headings: ["H1: Care close to home", "H2: Our clinics", "H2: Health tips by email (footer)"],
  landmarks: ["header (banner) with nav labeled Main", "search region around the clinic search form", "main", "footer (contentinfo)"],
  order: ["1 Skip link", "2 Fernhill Clinic logo", "3 Find a clinic", "4 My visits", "5 Help", "6 Search field", "7 Search button", "8 First clinic card", "9 Second clinic card", "10 Email address field"],
  names: ["Search button (magnifier icon): \"Search clinics\"", "My visits link (calendar icon): \"My visits, 2 upcoming\"", "Clinic card photo: alt empty, the clinic name link names the card", "Search field and email field: named by their visible labels, \"Search by town or ZIP code\" and \"Email address\", so there is nothing to add"],
}

function Badge({ on, layer, children, className }: { on: boolean; layer: Layer; children: ReactNode; className?: string }) {
  if (!on) return null
  const color = LAYERS.find((l) => l.id === layer)!.badge
  return <span aria-hidden="true" className={cn("pointer-events-none absolute z-10 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold leading-4 text-white shadow", color, className)}>{children}</span>
}

export function AnnotationOverlay({ idPrefix }: { idPrefix: string }) {
  const [on, setOn] = useState<Record<Layer, boolean>>({ headings: true, landmarks: false, order: false, names: false })
  const box = (layer: Layer) => (on[layer] ? (layer === "landmarks" ? "outline outline-2 outline-offset-2 outline-teal-700" : "") : "")
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="text-sm font-semibold">Annotation layers</legend>
        <div className="mt-1 flex flex-wrap gap-x-6">
          {LAYERS.map((l) => (
            <label key={l.id} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={on[l.id]} onChange={(e) => setOn((p) => ({ ...p, [l.id]: e.target.checked }))} className="h-5 w-5 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
              <span aria-hidden="true" className={cn("h-3 w-3 rounded-sm", l.badge)} />{l.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div role="img" aria-label="Mock Fernhill Clinic home page with the selected annotation layers drawn on top. The annotations are listed in text below." className="relative overflow-hidden rounded-lg border border-slate-300 bg-white p-4 pt-8 text-slate-900 dark:border-slate-700">
        <div className={cn("relative flex flex-wrap items-center justify-between gap-3 rounded-md bg-[#12263F] px-4 py-3 text-white", box("landmarks"))}>
          <Badge on={on.landmarks} layer="landmarks" className="-top-5 left-0">header / nav</Badge>
          <span className="relative font-bold"><Badge on={on.order} layer="order" className="-left-3 -top-4">2</Badge>Fernhill Clinic</span>
          <span className="relative flex flex-wrap gap-4 text-sm">
            <span className="relative"><Badge on={on.order} layer="order" className="-left-3 -top-4">3</Badge>Find a clinic</span>
            <span className="relative">▦ 2<Badge on={on.order} layer="order" className="-left-3 -top-4">4</Badge></span>
            <span className="relative"><Badge on={on.order} layer="order" className="-left-3 -top-4">5</Badge>Help</span>
            {/* Under the group, not the item: beside the item it runs out of the frame on a phone. */}
            <Badge on={on.names} layer="names" className="right-0 top-full">“My visits, 2 upcoming”</Badge>
          </span>
        </div>
        <div className={cn("relative mt-8", box("landmarks"))}>
          <Badge on={on.landmarks} layer="landmarks" className="-top-5 left-0">search</Badge>
          <p className="text-sm font-semibold">Search by town or ZIP code</p>
          <div className="mt-2 flex gap-2">
          <span className="relative min-w-0 flex-1 rounded border border-slate-500 px-3 py-2"><Badge on={on.order} layer="order" className="-top-3 right-1">6</Badge></span>
          <span className="relative rounded bg-[#0F766E] px-3 py-2 text-white">⌕<Badge on={on.order} layer="order" className="-left-2 -top-3">7</Badge><Badge on={on.names} layer="names" className="right-0 top-10">“Search clinics”</Badge></span>
          </div>
        </div>
        <div className={cn("relative mt-12 rounded-md p-1", box("landmarks"))}>
          <Badge on={on.landmarks} layer="landmarks" className="-top-5 left-0">main</Badge>
          <p className="relative text-2xl font-bold"><Badge on={on.headings} layer="headings" className="-top-3 right-0">H1</Badge>Care close to home</p>
          <p className="relative mt-3 text-lg font-semibold"><Badge on={on.headings} layer="headings" className="-top-2 right-0">H2</Badge>Our clinics</p>
          <div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3">
            {["Fernhill Riverside", "Fernhill East"].map((t, i) => (
              <div key={t} className="relative rounded-md border border-slate-300 p-3">
                <Badge on={on.order} layer="order" className="-left-2 -top-3">{8 + i}</Badge>
                {i === 0 ? <Badge on={on.names} layer="names" className="right-1 top-1">img alt=""</Badge> : null}
                <div aria-hidden="true" className="h-14 rounded bg-teal-100" />
                <p className="mt-2 font-semibold underline">{t}</p>
              </div>
            ))}
          </div>
        </div>
        <div className={cn("relative mt-8 rounded-md bg-slate-100 p-3", box("landmarks"))}>
          <Badge on={on.landmarks} layer="landmarks" className="-top-5 left-0">footer</Badge>
          <p className="relative font-semibold"><Badge on={on.headings} layer="headings" className="-top-2 right-0">H2</Badge>Health tips by email</p>
          <p className="mt-2 text-sm">Email address</p>
          <span className="relative mt-2 block min-h-10 rounded border border-slate-500 bg-white"><Badge on={on.order} layer="order" className="-left-2 -top-3">10</Badge></span>
        </div>
        <Badge on={on.order} layer="order" className="right-2 top-1">1 skip link</Badge>
      </div>
      <div aria-live="polite" id={`${idPrefix}-notes`}>
        {LAYERS.filter((l) => on[l.id]).map((l) => (
          <div key={l.id} className="mt-3">
            <h4 className="text-sm font-semibold">{l.label}</h4>
            <ul className="mt-1 list-disc space-y-0.5 pl-6 text-sm">{NOTES[l.id].map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">Annotations tell developers what the visuals cannot: structure, order and names. Each layer here is something a design handoff should specify.</p>
    </div>
  )
}
