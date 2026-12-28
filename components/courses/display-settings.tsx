"use client"

import { useEffect, useRef, useState } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { useTheme } from "next-themes"
import { RotateCcw, SlidersHorizontal, X } from "lucide-react"
import {
  DEFAULT_DISPLAY,
  applyDisplayPreferences,
  readDisplayPreferences,
  saveDisplayPreferences,
  type DisplayPreferences,
} from "@/lib/courses/display-preferences"
import { cn } from "@/lib/utils"
import "./course-display.css"

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
const control = cn("inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-500 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-500 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900", ring)

type Option<T extends string> = { value: T; label: string; hint?: string }

const textSizes: Option<DisplayPreferences["textSize"]>[] = [
  { value: "100", label: "Default" },
  { value: "115", label: "Large" },
  { value: "130", label: "Larger" },
  { value: "150", label: "Largest" },
]
const spacings: Option<DisplayPreferences["spacing"]>[] = [
  { value: "default", label: "Default" },
  { value: "wide", label: "Wider", hint: "More space between lines, words and letters" },
]
const contrasts: Option<DisplayPreferences["contrast"]>[] = [
  { value: "default", label: "Default" },
  { value: "more", label: "More contrast", hint: "Grey text becomes darker and borders stronger" },
]
const themes: Option<string>[] = [
  { value: "system", label: "Match my device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

function Choice<T extends string>({ name, legend, options, value, onChange }: { name: string; legend: string; options: Option<T>[]; value: T; onChange: (value: T) => void }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-semibold text-slate-950 dark:text-white">{legend}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const id = `${name}-${option.value}`
          const selected = option.value === value
          return (
            <label key={option.value} htmlFor={id} className={cn("flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm", selected ? "border-blue-700 bg-blue-50 text-slate-950 dark:border-blue-400 dark:bg-blue-950 dark:text-white" : "border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900")}>
              <input id={id} type="radio" name={name} value={option.value} checked={selected} onChange={() => onChange(option.value)} aria-describedby={option.hint ? `${id}-hint` : undefined} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400 dark:[color-scheme:dark]" />
              <span className="min-w-0">
                <span className="block font-medium">{option.label}</span>
                {option.hint ? <span id={`${id}-hint`} className="mt-0.5 block text-slate-700 dark:text-slate-300">{option.hint}</span> : null}
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/** A "Display settings" button and dialog for the course workspace. Changes apply as they are made. */
export function DisplaySettings() {
  const [open, setOpen] = useState(false)
  const [prefs, setPrefs] = useState<DisplayPreferences>(DEFAULT_DISPLAY)
  const [saved, setSaved] = useState(true)
  const { theme, setTheme } = useTheme()
  const opener = useRef<HTMLButtonElement>(null)
  const byPointer = useRef(false)

  useEffect(() => {
    // The inline boot script has already applied saved preferences to a fresh page. Applying them
    // again covers client-side navigation into the course, and keeps state in step with them.
    const stored = readDisplayPreferences()
    applyDisplayPreferences(stored)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore browser-only state after the hydration-safe first render.
    setPrefs(stored)
  }, [])

  function change(patch: Partial<DisplayPreferences>) {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    applyDisplayPreferences(next)
    setSaved(saveDisplayPreferences(next))
  }

  function reset() {
    change(DEFAULT_DISPLAY)
    setTheme("system")
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {/* A plain button, not Dialog.Trigger: the trigger's aria-controls would name a dialog that is not in the page while closed. */}
      <button ref={opener} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={control}>
        <SlidersHorizontal aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5" />
        Display settings
      </button>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/30" />
        {/* When Tab goes round from the last button to the first, or back, the dialog moves focus without scrolling to it.
            Not while a pointer is used: scrolling during a press would move the button away from it. :focus-visible cannot
            tell the two apart here, because after a click Safari does not match it when a script moves focus. */}
        <Dialog.Content
          onCloseAutoFocus={(event) => { event.preventDefault(); opener.current?.focus() }}
          onPointerDownCapture={() => { byPointer.current = true }}
          onKeyDownCapture={() => { byPointer.current = false }}
          onFocus={({ target }) => { if (!byPointer.current) (target.closest("label") ?? target).scrollIntoView({ block: "nearest" }) }}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-slate-300 bg-white text-slate-900 shadow-xl focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
          <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-5 dark:border-slate-800">
            <div className="min-w-0">
              <Dialog.Title className="text-xl font-bold text-slate-950 dark:text-white">Display settings</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                Changes apply straight away and are kept in this browser for every course page.
              </Dialog.Description>
            </div>
            <Dialog.Close className={cn(control, "scroll-my-5")}>
              <X aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-5 w-5" />
              <span className="sr-only">Close display settings</span>
            </Dialog.Close>
          </div>
          {/* On a short window (or at 400% zoom) the whole panel scrolls, or large text would leave no room for the options. */}
          <div className="flex-1 space-y-6 p-5 [@media(min-height:45rem)]:min-h-0 [@media(min-height:45rem)]:overflow-y-auto">
            <Choice name="course-text-size" legend="Text size" options={textSizes} value={prefs.textSize} onChange={(textSize) => change({ textSize })} />
            <Choice name="course-spacing" legend="Text spacing" options={spacings} value={prefs.spacing} onChange={(spacing) => change({ spacing })} />
            <Choice name="course-contrast" legend="Contrast" options={contrasts} value={prefs.contrast} onChange={(contrast) => change({ contrast })} />
            <Choice name="course-theme" legend="Color theme" options={themes} value={theme && themes.some((t) => t.value === theme) ? theme : "system"} onChange={(value) => setTheme(value)} />
            {saved ? null : <p role="status" className="rounded-lg border border-amber-700 p-3 text-sm text-amber-900 dark:border-amber-400 dark:text-amber-200">This browser is not saving settings, so they apply to this page only.</p>}
            <p className="text-sm text-slate-700 dark:text-slate-300">Your browser and device settings for zoom, reduced motion, high contrast and color filters work on these pages too.</p>
          </div>
          <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 p-5 dark:border-slate-800">
            <button type="button" onClick={reset} className={cn(control, "scroll-my-5")}>
              <RotateCcw aria-hidden="true" focusable="false" strokeWidth={1.75} className="h-4 w-4" />
              Reset to default
            </button>
            <Dialog.Close className={cn("inline-flex min-h-[44px] scroll-my-5 items-center rounded-lg bg-blue-700 px-5 font-semibold text-white hover:bg-blue-800", ring)}>Done</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
