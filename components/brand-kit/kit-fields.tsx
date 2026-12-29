"use client"

import { useRef, useState } from "react"
import { Plus, X } from "lucide-react"
import { SteadyButton } from "@/components/courses/steady-button"
import { MAX_COLOR_NAME, MAX_COLORS, MAX_NAME, type BrandKitInput, type ParsedKitInput } from "@/lib/brand-kit/input"
import { normalizeHexInput, parseColorInput } from "@/lib/color/parse-input"
import { cn } from "@/lib/utils"

export interface KitDraft {
  brand: string
  colors: { id: number; name: string; hex: string }[]
}
export type KitError = Extract<ParsedKitInput, { ok: false }>

export function draftOf(input: BrandKitInput | null): KitDraft {
  return { brand: input?.brand ?? "", colors: (input?.colors ?? [{ name: "", hex: "" }]).map((c, id) => ({ id, name: c.name, hex: c.hex })) }
}

/** Puts focus on the field an error is about. The message sits under that field. */
export function focusKitError(prefix: string, error: KitError) {
  document.getElementById(error.field === "brand" ? `${prefix}-brand` : `${prefix}-hex-${error.field === "colors" ? 0 : error.field}`)?.focus()
}

const field = "min-h-[44px] w-full rounded-lg border border-slate-500 bg-white px-3 text-slate-900 dark:border-slate-400 dark:bg-slate-900 dark:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
const label = "mb-1 block text-sm font-medium text-slate-900 dark:text-white"

/** The brand name and one to eight colors. Used before buying and again in the buyer's area. */
export function KitFields({ prefix, draft, onChange, error }: { prefix: string; draft: KitDraft; onChange: (draft: KitDraft) => void; error: KitError | null }) {
  const nextId = useRef(1000)
  const [status, setStatus] = useState("")
  const addButton = useRef<HTMLButtonElement>(null)
  const { colors } = draft
  const setColor = (index: number, change: Partial<KitDraft["colors"][number]>) => onChange({ ...draft, colors: colors.map((c, i) => (i === index ? { ...c, ...change } : c)) })
  const full = colors.length >= MAX_COLORS

  function add() {
    onChange({ ...draft, colors: [...colors, { id: nextId.current++, name: "", hex: "" }] })
    setStatus(`Color ${colors.length + 1} added`)
    requestAnimationFrame(() => document.getElementById(`${prefix}-hex-${colors.length}`)?.focus())
  }
  function remove(index: number) {
    onChange({ ...draft, colors: colors.filter((_, i) => i !== index) })
    setStatus(`Color ${index + 1} removed`)
    addButton.current?.focus()
  }
  const message = (at: KitError["field"], id: string) =>
    error?.field === at ? <p id={id} className="mt-1 text-sm font-medium text-red-800 dark:text-red-300">{error.error}</p> : null

  return (
    <div>
      <label htmlFor={`${prefix}-brand`} className={label}>Brand name</label>
      <input
        id={`${prefix}-brand`}
        className={field}
        value={draft.brand}
        maxLength={MAX_NAME}
        autoComplete="organization"
        aria-invalid={error?.field === "brand" || undefined}
        aria-describedby={error?.field === "brand" ? `${prefix}-brand-error` : undefined}
        onChange={(e) => onChange({ ...draft, brand: e.target.value })}
      />
      {message("brand", `${prefix}-brand-error`)}

      <p className="mt-6 text-sm text-slate-700 dark:text-slate-300">Put your main brand color first. Names are optional.</p>
      <ol className="mt-3 space-y-3" role="list">
        {colors.map((c, i) => {
          const n = i + 1
          const wrong = error?.field === i || (i === 0 && error?.field === "colors")
          const parsed = parseColorInput(c.hex)
          return (
            <li key={c.id}>
              <div role="group" aria-label={`Color ${n}`} className={cn(
                "grid items-end gap-2",
                colors.length > 1 ? "grid-cols-[44px_minmax(0,1fr)_44px] sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.3fr)_44px]" : "grid-cols-[44px_minmax(0,1fr)] sm:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.3fr)]",
              )}>
                {/* The code field beside it does the same job for the keyboard and for exact values. */}
                <input
                  type="color"
                  aria-label={`Pick color ${n}`}
                  value={parsed.ok ? parsed.hex : "#ffffff"}
                  onChange={(e) => setColor(i, { hex: e.target.value.toUpperCase() })}
                  className="h-11 w-11 cursor-pointer rounded-lg border border-slate-500 bg-white p-1 dark:border-slate-400 dark:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
                />
                <div className={cn(colors.length > 1 && "col-span-2 sm:col-span-1")}>
                  <label htmlFor={`${prefix}-hex-${i}`} className={label}>Code<span className="sr-only"> of color {n}</span></label>
                  <input
                    id={`${prefix}-hex-${i}`}
                    className={cn(field, "font-mono")}
                    value={c.hex}
                    placeholder={i === 0 ? "#1D4ED8" : undefined}
                    spellCheck={false}
                    autoComplete="off"
                    autoCapitalize="characters"
                    aria-invalid={wrong || undefined}
                    aria-describedby={wrong ? `${prefix}-color-error-${i}` : undefined}
                    onChange={(e) => setColor(i, { hex: e.target.value })}
                    onBlur={() => setColor(i, { hex: normalizeHexInput(c.hex)?.toUpperCase() ?? c.hex.trim() })}
                  />
                </div>
                <div className="col-start-2 sm:col-start-auto">
                  <label htmlFor={`${prefix}-name-${i}`} className={label}>Name<span className="sr-only"> of color {n}, optional</span></label>
                  <input id={`${prefix}-name-${i}`} className={field} value={c.name} maxLength={MAX_COLOR_NAME} autoComplete="off" onChange={(e) => setColor(i, { name: e.target.value })} />
                </div>
                {colors.length > 1 ? (
                  <button type="button" onClick={() => remove(i)} aria-label={`Remove color ${n}`} className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              {message(i, `${prefix}-color-error-${i}`)}
              {i === 0 ? message("colors", `${prefix}-color-error-0`) : null}
            </li>
          )
        })}
      </ol>
      <SteadyButton
        ref={addButton}
        off={full}
        onClick={add}
        className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-500 px-4 font-medium text-slate-900 hover:bg-slate-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 dark:border-slate-400 dark:text-white dark:hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {full ? `That is all ${MAX_COLORS} colors` : "Add a color"}
      </SteadyButton>
      <p role="status" className="sr-only">{status}</p>
    </div>
  )
}
