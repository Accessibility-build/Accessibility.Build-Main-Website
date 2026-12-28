"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Form controls for the law finder. Native inputs inside a fieldset with a
// visible legend, so every group has a programmatic name and works with the
// keyboard as the browser provides. An error is text under the legend, tied to
// the group with aria-describedby.
//
// The question and its hint keep a readable line length. The options sit in a
// grid that goes to two, three or four columns as the window widens, so a wide
// screen is used and a phone still gets one option per row. The order in the
// page is the reading order: left to right, then down.

const optionClass =
  "flex items-start gap-3 rounded-lg border border-slate-300 dark:border-slate-600 p-4 cursor-pointer hover:border-blue-500 dark:hover:border-blue-400 has-[:checked]:border-blue-700 has-[:checked]:bg-blue-50 dark:has-[:checked]:border-blue-400 dark:has-[:checked]:bg-blue-950/40 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-blue-700 dark:has-[:focus-visible]:outline-blue-300"

const legendClass = "max-w-3xl text-lg font-semibold text-slate-900 dark:text-white"
const hintClass = "mt-1 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-400"
const errorClass = "mt-2 max-w-3xl text-sm font-medium text-red-700 dark:text-red-300"

/** How many options sit side by side on the widest screens. */
export type Columns = 1 | 2 | 3 | 4

const COLUMN_CLASS: Record<Columns, string> = {
  1: "",
  2: "md:grid-cols-2",
  3: "sm:grid-cols-2 xl:grid-cols-3",
  4: "sm:grid-cols-2 xl:grid-cols-4",
}

export interface Option<T extends string> {
  value: T
  label: string
  detail?: string
}

interface GroupProps {
  /** Also the id the error summary links to. */
  id: string
  legend: string
  hint?: ReactNode
  error?: string | null
  /** Options per row on the widest screens. Defaults to 2. */
  columns?: Columns
  children: ReactNode
}

function Group({ id, legend, hint, error, columns = 2, children }: GroupProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined
  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={describedBy} className="min-w-0 scroll-mt-28 outline-none">
      <legend className={legendClass}>{legend}</legend>
      {hint ? (
        <p id={`${id}-hint`} className={hintClass}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className={errorClass}>
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
      <div className={cn("mt-3 grid gap-3", COLUMN_CLASS[columns])}>{children}</div>
    </fieldset>
  )
}

function OptionText({ label, detail }: { label: string; detail?: string }) {
  return (
    <span>
      <span className="block text-slate-900 dark:text-slate-100">{label}</span>
      {detail ? <span className="block text-sm text-slate-600 dark:text-slate-400">{detail}</span> : null}
    </span>
  )
}

interface RadioGroupProps<T extends string> extends Omit<GroupProps, "children"> {
  options: readonly Option<T>[]
  value: T | null
  onChange: (value: T) => void
}

export function RadioGroup<T extends string>({ options, value, onChange, ...group }: RadioGroupProps<T>) {
  return (
    <Group {...group}>
      {options.map((option) => (
        <label key={option.value} className={optionClass}>
          <input
            type="radio"
            name={group.id}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            className="mt-1 h-4 w-4 shrink-0 accent-blue-700 outline-none"
          />
          <OptionText label={option.label} detail={option.detail} />
        </label>
      ))}
    </Group>
  )
}

interface CheckGroupProps<T extends string> extends Omit<GroupProps, "children"> {
  options: readonly Option<T>[]
  values: readonly T[]
  onToggle: (value: T) => void
  /** An extra "None of these" style box that clears the others. */
  none?: { label: string; checked: boolean; onToggle: () => void }
}

export function CheckGroup<T extends string>({ options, values, onToggle, none, ...group }: CheckGroupProps<T>) {
  return (
    <Group {...group}>
      {options.map((option) => (
        <label key={option.value} className={optionClass}>
          <input
            type="checkbox"
            checked={values.includes(option.value)}
            onChange={() => onToggle(option.value)}
            className="mt-1 h-4 w-4 shrink-0 accent-blue-700 outline-none"
          />
          <OptionText label={option.label} detail={option.detail} />
        </label>
      ))}
      {none ? (
        <label className={optionClass}>
          <input type="checkbox" checked={none.checked} onChange={none.onToggle} className="mt-1 h-4 w-4 shrink-0 accent-blue-700 outline-none" />
          <OptionText label={none.label} />
        </label>
      ) : null}
    </Group>
  )
}

interface NumberFieldProps {
  id: string
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  error?: string | null
}

export function NumberField({ id, label, hint, value, onChange, error }: NumberFieldProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined
  return (
    <div className="scroll-mt-28">
      <label htmlFor={id} className={cn(legendClass, "block")}>
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className={hintClass}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className={errorClass}>
          <span className="sr-only">Error: </span>
          {error}
        </p>
      ) : null}
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        className={cn(
          "mt-3 block w-40 rounded-lg border bg-white px-3 py-2.5 text-slate-900 dark:bg-slate-900 dark:text-white",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300",
          error ? "border-red-700 dark:border-red-300" : "border-slate-500 dark:border-slate-400",
        )}
      />
    </div>
  )
}

export const primaryButtonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 font-medium text-white hover:bg-blue-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"

export const secondaryButtonClass =
  "inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-400 dark:border-slate-500 px-5 py-2.5 font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"

export const linkClass =
  "text-blue-700 dark:text-blue-300 underline underline-offset-2 hover:decoration-2 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:focus-visible:outline-blue-300"
