"use client"

import { useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react"
import { DIRECTIVE } from "@/lib/eaa-burden/directive"
import { completenessCheck, isEmptyState, type StepNumber } from "@/lib/eaa-burden/model"
import { cn } from "@/lib/utils"
import { FOCUS, LINK } from "./fields"
import { RecordView } from "./record-view"
import { StepConclusion, StepCriteria, StepGate, StepOperator, StepRecordKeeping } from "./steps"
import { clearState, isStorageUnavailable, useBurdenState } from "./store"

// EAA Article 14 worksheet (fundamental alteration and disproportionate burden). Five steps that follow Article 14 and Annex VI of
// Directive (EU) 2019/882, then a record of what was entered. It works out the two ratios Annex
// VI names and the dates Article 14 sets, shows the provision behind every field, and leaves the
// conclusion to the visitor. Answers are saved in this browser as they are typed and never sent
// anywhere.

const STEPS: { number: StepNumber; title: string }[] = [
  { number: 1, title: "Who you are" },
  { number: 2, title: "Before any calculation" },
  { number: 3, title: "Annex VI criteria" },
  { number: 4, title: "Reasoning and conclusion" },
  { number: 5, title: "Keeping the record" },
]
const RECORD = 6
type Position = StepNumber | typeof RECORD

const NAV_BUTTON = "inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg px-5 py-2.5 font-medium"
const PRIMARY = cn(NAV_BUTTON, "bg-teal-700 text-white hover:bg-teal-800", FOCUS)
const SECONDARY = cn(
  NAV_BUTTON,
  "border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800",
  FOCUS,
)

export default function EaaBurdenWorksheet() {
  const state = useBurdenState()
  const [position, setPosition] = useState<Position>(1)
  const [status, setStatus] = useState("")
  const headingRef = useRef<HTMLHeadingElement>(null)
  const flagged = completenessCheck(state)
  const empty = isEmptyState(state)

  const goTo = (next: Position) => {
    setPosition(next)
    setStatus("")
    // Focus the new step's heading so keyboard and screen reader users start at the top of it.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  const clearAnswers = () => {
    if (!window.confirm("Clear every answer in this worksheet from this browser? This cannot be undone.")) return
    clearState()
    goTo(1)
    setStatus("Your answers have been cleared from this browser.")
  }

  const current = STEPS.find((step) => step.number === position)
  const progress = current ? `Step ${current.number} of ${STEPS.length}: ${current.title}` : "Assessment record"
  const stepProps = { state, headingRef }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8 print:border-0 print:p-0 print:shadow-none">
      <div className="print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{progress}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {empty
              ? "Nothing entered yet"
              : flagged.length === 0
                ? "Nothing flagged by the completeness check"
                : `${flagged.length} ${flagged.length === 1 ? "item" : "items"} flagged by the completeness check`}
          </p>
        </div>

        <nav aria-label="Worksheet steps" className="mt-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <ol className="flex list-none flex-wrap gap-2 p-0">
            {STEPS.map((step) => (
              <li key={step.number}>
                <button
                  type="button"
                  aria-current={position === step.number ? "step" : undefined}
                  onClick={() => goTo(step.number)}
                  className={cn(
                    "inline-flex min-h-[2.75rem] items-center rounded-md border px-3 py-1.5 text-left text-sm",
                    position === step.number
                      ? "border-teal-700 bg-teal-50 font-semibold text-teal-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-100"
                      : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800",
                    FOCUS,
                  )}
                >
                  {step.number}. {step.title}
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                aria-current={position === RECORD ? "step" : undefined}
                onClick={() => goTo(RECORD)}
                className={cn(
                  "inline-flex min-h-[2.75rem] items-center rounded-md border px-3 py-1.5 text-left text-sm",
                  position === RECORD
                    ? "border-teal-700 bg-teal-50 font-semibold text-teal-900 dark:border-teal-400 dark:bg-teal-950/50 dark:text-teal-100"
                    : "border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800",
                  FOCUS,
                )}
              >
                Record
              </button>
            </li>
          </ol>
        </nav>

        <p role="status" aria-live="polite" className={cn("text-sm font-medium text-slate-900 dark:text-white", status && "mt-4")}>
          {status}
        </p>

        {isStorageUnavailable() ? (
          <p className="mt-4 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
            This browser is blocking storage, so your answers will be lost if you leave or reload the page. Download
            the Excel file from the record to keep them.
          </p>
        ) : null}
      </div>

      <div className="mt-6 print:mt-0">
        {position === 1 ? <StepOperator {...stepProps} /> : null}
        {position === 2 ? <StepGate {...stepProps} /> : null}
        {position === 3 ? <StepCriteria {...stepProps} /> : null}
        {position === 4 ? <StepConclusion {...stepProps} /> : null}
        {position === 5 ? <StepRecordKeeping {...stepProps} /> : null}
        {position === RECORD ? <RecordView state={state} headingRef={headingRef} onEdit={goTo} /> : null}
      </div>

      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 dark:border-slate-800 print:hidden">
        <div className="flex flex-wrap gap-3">
          {position > 1 ? (
            <button type="button" className={SECONDARY} onClick={() => goTo((position - 1) as Position)}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {position === RECORD ? "Back to step 5" : `Back to step ${position - 1}`}
            </button>
          ) : null}
          {position < RECORD ? (
            <button type="button" className={PRIMARY} onClick={() => goTo((position + 1) as Position)}>
              {position === 5 ? "See the assessment record" : `Next: step ${position + 1}`}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {!empty ? (
          <button type="button" className={SECONDARY} onClick={clearAnswers}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear my answers
          </button>
        ) : null}
      </div>

      <p className="mt-6 text-xs leading-5 text-slate-600 dark:text-slate-400 print:hidden">
        Saved in this browser only. Nothing you type into this worksheet is sent to us or to anyone else. Quotations
        are from{" "}
        <a href={DIRECTIVE.url} rel="noopener" className={LINK}>
          Directive (EU) 2019/882 on EUR-Lex
        </a>
        , read on {DIRECTIVE.textCheckedLabel}. This worksheet is not legal advice and does not decide anything.
      </p>
    </div>
  )
}
