"use client"

import { useId, useState, type ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { DIRECTIVE, type ProvisionPoint, type Quotation } from "@/lib/eaa-burden/directive"
import { formatAmount, parseAmount, type NumberKind } from "@/lib/eaa-burden/model"
import { cn } from "@/lib/utils"

// Form parts shared by the worksheet's steps. Every field has a visible label, says which
// provision it comes from, and ties its help and error text to the input with aria-describedby.

export const LINK = "font-medium text-teal-800 underline underline-offset-2 hover:decoration-2 dark:text-teal-300"
export const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
export const LABEL = "block text-sm font-semibold leading-6 text-slate-900 dark:text-white"
export const HINT = "mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400"
export const ERROR = "mt-1 text-sm font-medium leading-6 text-red-700 dark:text-red-300"
export const BODY = "leading-7 text-slate-700 dark:text-slate-300"
const CONTROL = "mt-2 h-11 bg-background text-base"
const TEXTAREA = cn(
  "mt-2 w-full rounded-md border border-input bg-background p-3 text-base leading-6 text-slate-900 dark:text-slate-100",
  FOCUS,
)

/** The provision a field or block comes from, as small text. */
export function Provision({ children }: { children: ReactNode }) {
  return <span className="font-normal text-slate-600 dark:text-slate-400">Source: {children}.</span>
}

interface QuoteProps {
  quote: Quotation
  /** Lettered points that follow the quoted sentence, for example Article 14(1)(a) and (b). */
  points?: ProvisionPoint[]
  /** Further subparagraphs of the same provision. */
  more?: string[]
  className?: string
}

/** A short exact quotation from the Directive, with its reference linked to EUR-Lex. */
export function Quote({ quote, points, more, className }: QuoteProps) {
  return (
    <figure className={cn("my-4 border-l-4 border-teal-700 bg-slate-50 py-3 pl-4 pr-3 dark:border-teal-400 dark:bg-slate-950/60 print:bg-transparent", className)}>
      <blockquote cite={DIRECTIVE.url} className="space-y-2 text-sm leading-6 text-slate-800 dark:text-slate-200">
        <p>{quote.text}</p>
        {points && points.length > 0 ? (
          <ul className="list-none space-y-1 p-0">
            {points.map((point) => (
              <li key={point.label} className="flex gap-2">
                <span className="shrink-0">{point.label}</span>
                <span>{point.text}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {more?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </blockquote>
      <figcaption className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-400">
        <a href={DIRECTIVE.url} rel="noopener" className={cn(LINK, "rounded-sm", FOCUS)}>
          {quote.ref}, Directive (EU) 2019/882
        </a>
        {quote.omitted ? <span>. {quote.omitted}.</span> : null}
      </figcaption>
    </figure>
  )
}

/** A boxed note in our own words. */
export function Note({ title, children, tone = "plain" }: { title?: string; children: ReactNode; tone?: "plain" | "attention" }) {
  return (
    <div
      className={cn(
        "my-4 rounded-lg border p-4 text-sm leading-6",
        tone === "attention"
          ? "border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
          : "border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200",
      )}
    >
      {title ? <p className="font-semibold">{title}</p> : null}
      <div className={cn("space-y-2", title && "mt-1")}>{children}</div>
    </div>
  )
}

interface BaseFieldProps {
  label: string
  /** The provision the field comes from, for example "Article 3(23)". */
  source?: string
  hint?: ReactNode
  className?: string
}

interface TextFieldProps extends BaseFieldProps {
  value: string
  onChange: (value: string) => void
  maxLength: number
  autoComplete?: string
  /** A narrow field for short codes. */
  narrow?: boolean
}

export function TextField({ label, source, hint, value, onChange, maxLength, autoComplete, narrow, className }: TextFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <Input
        id={id}
        type="text"
        value={value}
        maxLength={maxLength}
        autoComplete={autoComplete ?? "off"}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint || source ? `${id}-hint` : undefined}
        className={cn(CONTROL, narrow && "max-w-[8rem]")}
      />
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
    </div>
  )
}

interface TextAreaFieldProps extends BaseFieldProps {
  value: string
  onChange: (value: string) => void
  maxLength: number
  rows?: number
}

export function TextAreaField({ label, source, hint, value, onChange, maxLength, rows = 4, className }: TextAreaFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        rows={rows}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={hint || source ? `${id}-hint` : undefined}
        className={TEXTAREA}
      />
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
    </div>
  )
}

interface AmountFieldProps extends BaseFieldProps {
  /** The unit, shown in the label: a currency code, or "number of persons". */
  unit: string
  /** "count" for the number of persons, where a single separator is always the decimal mark. */
  kind?: NumberKind
  value: string
  onChange: (value: string) => void
}

/**
 * A number typed as people write it: a decimal comma or a decimal point, with or without
 * thousands separators. The field is a text input with a decimal keypad, never type="number",
 * which rejects "12,5" in some browsers and changes value when scrolled. An entry that cannot be
 * read gets an error in text, tied to the field, once the visitor leaves it.
 */
export function AmountField({ label, unit, kind = "amount", source, hint, value, onChange, className }: AmountFieldProps) {
  const id = useId()
  const [focused, setFocused] = useState(false)
  const parsed = parseAmount(value, kind)
  const showError = Boolean(parsed.error) && !focused
  const showReading = !parsed.error && parsed.hadSeparator && parsed.value !== null
  const describedBy = [showError ? `${id}-error` : null, showReading ? `${id}-read` : null, hint || source ? `${id}-hint` : null]
    .filter(Boolean)
    .join(" ")
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>
        {label} <span className="font-normal">({unit})</span>
      </label>
      <Input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        value={value}
        maxLength={40}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-invalid={showError ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={cn(CONTROL, "max-w-xs", showError && "border-red-700 dark:border-red-300")}
      />
      {showError ? (
        <p id={`${id}-error`} className={ERROR}>
          Error: {parsed.error}
        </p>
      ) : null}
      {showReading && parsed.value !== null ? (
        <p id={`${id}-read`} className={HINT}>
          Read as {formatAmount(parsed.value)}.
        </p>
      ) : null}
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
    </div>
  )
}

interface DateFieldProps extends BaseFieldProps {
  value: string
  onChange: (value: string) => void
  error?: string | null
  /** Something to check that does not make the entry invalid, shown as text tied to the field. */
  notice?: string | null
  /** Shown as a button that fills in today's date. */
  onToday?: () => void
}

export function DateField({ label, source, hint, value, onChange, error, notice, onToday, className }: DateFieldProps) {
  const id = useId()
  const describedBy = [error ? `${id}-error` : null, notice ? `${id}-notice` : null, hint || source ? `${id}-hint` : null].filter(Boolean).join(" ")
  return (
    <div className={className}>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Input
          id={id}
          type="date"
          value={value}
          min="1900-01-01"
          max="2200-12-31"
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn("h-11 w-auto min-w-[11rem] bg-background text-base", error && "border-red-700 dark:border-red-300")}
        />
        {onToday ? (
          <button
            type="button"
            onClick={onToday}
            className={cn(
              "inline-flex min-h-[2.75rem] items-center rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800",
              FOCUS,
            )}
          >
            Use today&apos;s date<span className="sr-only"> for: {label}</span>
          </button>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className={ERROR}>
          Error: {error}
        </p>
      ) : null}
      {notice ? (
        <p id={`${id}-notice`} className="mt-1 text-sm font-medium leading-6 text-amber-900 dark:text-amber-200">
          Check: {notice}
        </p>
      ) : null}
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
    </div>
  )
}

export interface ChoiceOption<T extends string> {
  value: T
  label: string
  description?: string
}

const CHOICE =
  "flex min-h-[2.75rem] cursor-pointer items-start gap-3 rounded-md border border-slate-300 px-3 py-2.5 text-slate-900 hover:border-teal-600 has-[:checked]:border-teal-700 has-[:checked]:bg-teal-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal-600 dark:border-slate-600 dark:text-slate-100 dark:has-[:checked]:border-teal-400 dark:has-[:checked]:bg-teal-950/50"

/**
 * The words beside a radio button or checkbox. The short label names the control and the longer
 * text describes it, so a screen reader announces "Importer" first and the definition after.
 */
function ChoiceText({ id, option }: { id: string; option: ChoiceOption<string> }) {
  return (
    <span>
      <span id={`${id}-label`} className="font-medium">
        {option.label}
      </span>
      {option.description ? (
        <span id={`${id}-description`} className="mt-0.5 block text-sm leading-6 text-slate-700 dark:text-slate-300">
          {option.description}
        </span>
      ) : null}
    </span>
  )
}

interface RadioGroupProps<T extends string> {
  legend: string
  source?: string
  hint?: ReactNode
  options: ChoiceOption<T>[]
  value: T | ""
  onChange: (value: T) => void
  className?: string
}

export function RadioGroup<T extends string>({ legend, source, hint, options, value, onChange, className }: RadioGroupProps<T>) {
  const id = useId()
  return (
    <fieldset className={className} aria-describedby={hint || source ? `${id}-hint` : undefined}>
      <legend className={LABEL}>{legend}</legend>
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
      <div className="mt-3 space-y-2">
        {options.map((option) => (
          <label key={option.value} className={CHOICE}>
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              aria-labelledby={`${id}-${option.value}-label`}
              aria-describedby={option.description ? `${id}-${option.value}-description` : undefined}
              className="mt-1 h-4 w-4 shrink-0 accent-teal-700"
            />
            <ChoiceText id={`${id}-${option.value}`} option={option} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

interface CheckboxGroupProps {
  legend: string
  source?: string
  hint?: ReactNode
  options: ChoiceOption<string>[]
  values: string[]
  onToggle: (value: string, checked: boolean) => void
  className?: string
}

export function CheckboxGroup({ legend, source, hint, options, values, onToggle, className }: CheckboxGroupProps) {
  const id = useId()
  return (
    <fieldset className={className} aria-describedby={hint || source ? `${id}-hint` : undefined}>
      <legend className={LABEL}>{legend}</legend>
      {hint || source ? (
        <p id={`${id}-hint`} className={HINT}>
          {hint} {source ? <Provision>{source}</Provision> : null}
        </p>
      ) : null}
      <div className="mt-3 space-y-2">
        {options.map((option) => (
          <label key={option.value} className={CHOICE}>
            <input
              type="checkbox"
              checked={values.includes(option.value)}
              onChange={(event) => onToggle(option.value, event.target.checked)}
              aria-labelledby={`${id}-${option.value}-label`}
              aria-describedby={option.description ? `${id}-${option.value}-description` : undefined}
              className="mt-1 h-4 w-4 shrink-0 accent-teal-700"
            />
            <ChoiceText id={`${id}-${option.value}`} option={option} />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** A computed figure with the sum behind it. Plain text, not a live region: it changes on every key press. */
export function Computed({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="rounded-lg border border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950/60">
      <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
      <p className="mt-1 break-words text-lg font-semibold text-slate-900 dark:text-white">{value}</p>
      {detail ? <p className="mt-1 break-words text-sm leading-6 text-slate-700 dark:text-slate-300">{detail}</p> : null}
    </div>
  )
}
