"use client"

import { useMemo, useState } from "react"
import { CalendarPlus, FileSpreadsheet, Printer } from "lucide-react"
import { DIRECTIVE } from "@/lib/eaa-burden/directive"
import { formatDate, reviewDate, toIsoDate, type BurdenState, type StepNumber } from "@/lib/eaa-burden/model"
import { buildRecord, type RecordSection } from "@/lib/eaa-burden/record"
import { cn } from "@/lib/utils"
import { downloadExcel, downloadReviewReminder } from "./exports"
import { BODY, FOCUS, LINK, Note, Quote } from "./fields"

// The assessment record: what the visitor entered, laid out as a document. It is plain semantic
// HTML (headings, definition lists, one table), so the browser's own Print and Save as PDF give a
// usable file. The Excel workbook is written from the same record, and the calendar file from the
// same review date.

const RECORD_ID = "eaa-burden-record"

/**
 * Print rules that Tailwind's print utilities cannot express from inside this component.
 *
 * The site header, footer and floating controls live in the root layout, outside this tool, so
 * these rules hide every element that is not the record, inside it or around it, and clear the
 * backgrounds of what is around it. The last one forces dark text on a clear background, because
 * a visitor in dark mode would otherwise print light text on white paper. Rendered only while the
 * record is on screen. Browsers without :has() skip those rules and print the whole page.
 */
const PRINT_CSS = `
@media print {
  html, body { background: #fff !important; }
  body *:not(:has(#${RECORD_ID})):not(#${RECORD_ID}):not(#${RECORD_ID} *) { display: none !important; }
  body *:has(#${RECORD_ID}) { background: transparent !important; border-color: transparent !important; box-shadow: none !important; }
  #${RECORD_ID}, #${RECORD_ID} * { color: #000 !important; background: transparent !important; border-color: #6b7280 !important; box-shadow: none !important; }
  @page { margin: 16mm; }
}
`

const ACTION =
  "inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
const ACTION_PRIMARY = "inline-flex min-h-[2.75rem] items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"

interface RecordViewProps {
  state: BurdenState
  headingRef: React.RefObject<HTMLHeadingElement | null>
  onEdit: (step: StepNumber) => void
}

export function RecordView({ state, headingRef, onEdit }: RecordViewProps) {
  // The record is only ever rendered in the browser, after a step change, so reading the clock
  // here cannot cause a hydration mismatch.
  const today = toIsoDate(new Date())
  const record = useMemo(() => buildRecord(state, today), [state, today])
  const review = reviewDate(state)
  const [status, setStatus] = useState("")
  const [busy, setBusy] = useState(false)

  const exportExcel = async () => {
    if (busy) return
    setBusy(true)
    setStatus("Preparing the Excel file.")
    try {
      await downloadExcel(state, today)
      setStatus("Excel file downloaded.")
    } catch (error) {
      console.error("EAA burden assessment export failed:", error)
      setStatus("The Excel download failed. Please try again.")
    } finally {
      setBusy(false)
    }
  }

  const exportCalendar = () => {
    setStatus(downloadReviewReminder(state) ? "Calendar file downloaded. Open it to add the review date to your calendar." : "There is no review date yet. Set one in step 5.")
  }

  const byStep = ([1, 2, 3, 4, 5] as StepNumber[])
    .map((step) => ({ step, items: record.checks.filter((item) => item.step === step) }))
    .filter((group) => group.items.length > 0)

  return (
    <section>
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />

      <div className="print:hidden">
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="scroll-mt-28 rounded-sm font-serif text-2xl font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-white"
        >
          Your assessment record
        </h2>
        <p className={cn("mt-3 max-w-[68ch]", BODY)}>
          This is everything you entered, set out as a document. Print it or save it as a PDF from your browser,
          download it as Excel, and take the review date as a calendar file. All three are made in your browser.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className={cn(ACTION_PRIMARY, FOCUS)} onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print or save as PDF
          </button>
          <button type="button" className={cn(ACTION, FOCUS)} onClick={exportExcel} disabled={busy}>
            <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
            Download Excel (.xlsx)
          </button>
          <button type="button" className={cn(ACTION, FOCUS)} onClick={exportCalendar}>
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            Download review reminder (.ics)
          </button>
        </div>
        <p role="status" aria-live="polite" className="mt-3 min-h-[1.5rem] text-sm text-slate-700 dark:text-slate-300">
          {status}
        </p>
        <p className="max-w-[68ch] text-sm leading-6 text-slate-600 dark:text-slate-400">
          {review.date
            ? `The reminder is for ${formatDate(review.date)}, with an alert 30 days before.${review.note ? ` ${review.note}` : ""}`
            : "There is no review date yet, so there is no reminder to download. Step 5 explains when Article 14 sets one and lets you choose your own."}{" "}
          To save a PDF, choose Print and pick &ldquo;Save as PDF&rdquo; as the printer.
        </p>

        <h3 className="mt-10 text-lg font-semibold text-slate-900 dark:text-white">Completeness check</h3>
        <p className={cn("mt-2 max-w-[68ch] text-sm", BODY)}>
          This looks at whether each part the Directive asks for has been filled in. It does not read or judge what
          you wrote, and it is not part of the printed record.
        </p>
        {byStep.length === 0 ? (
          <p className="mt-3 rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-200">
            Nothing is flagged.
          </p>
        ) : (
          <ul className="mt-3 list-none space-y-4 p-0">
            {byStep.map((group) => (
              <li key={group.step} className="rounded-lg border border-slate-300 p-4 dark:border-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="font-semibold text-slate-900 dark:text-white">Step {group.step}</p>
                  <button type="button" className={cn(ACTION, FOCUS)} onClick={() => onEdit(group.step)}>
                    Go to step {group.step}
                  </button>
                </div>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-800 dark:text-slate-200">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      {item.message} <span className="text-slate-600 dark:text-slate-400">({item.ref})</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>

      <article
        id={RECORD_ID}
        aria-labelledby={`${RECORD_ID}-title`}
        className="mt-10 rounded-xl border border-slate-300 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:p-8 print:mt-0 print:rounded-none print:border-0 print:p-0"
      >
        <header className="border-b border-slate-300 pb-5 dark:border-slate-700">
          <p className="text-sm font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">{record.provisions}</p>
          <h3 id={`${RECORD_ID}-title`} className="mt-2 font-serif text-2xl font-semibold">
            {record.title}
          </h3>
          <dl className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {[
              ["Economic operator", record.operator],
              ["Product or service", record.subject],
              ["Date of the assessment", record.assessmentDate],
              ["Record produced on", formatDate(record.generatedOn)],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="font-semibold">{label}</dt>
                <dd className="break-words text-slate-700 dark:text-slate-300">{value}</dd>
              </div>
            ))}
          </dl>
        </header>

        {record.sections.map((section) => (
          <RecordSectionView key={section.id} section={section} />
        ))}

        <footer className="mt-8 border-t border-slate-300 pt-5 text-sm leading-6 text-slate-700 dark:border-slate-700 dark:text-slate-300">
          <h4 className="font-semibold text-slate-900 dark:text-white">About this record</h4>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {record.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
            <li>
              The Directive on EUR-Lex:{" "}
              <a href={DIRECTIVE.url} rel="noopener" className={cn(LINK, "break-all")}>
                {DIRECTIVE.url}
              </a>
            </li>
          </ul>
        </footer>
      </article>

      <div className="print:hidden">
        <Note>
          <p>
            Your answers are still saved in this browser. Download the Excel file or save the PDF if you want a copy
            that does not depend on it.
          </p>
        </Note>
      </div>
    </section>
  )
}

function RecordSectionView({ section }: { section: RecordSection }) {
  return (
    <section className="mt-8" aria-labelledby={`${RECORD_ID}-${section.id}`}>
      <h4 id={`${RECORD_ID}-${section.id}`} className="text-lg font-semibold print:break-after-avoid">
        {section.title}
      </h4>
      {section.ref ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{section.ref}</p> : null}
      {section.quotes?.map((quote) => <Quote key={`${quote.ref}-${quote.text.slice(0, 24)}`} quote={quote} />)}

      {section.table ? (
        <div
          tabIndex={0}
          role="region"
          aria-label={section.table.caption}
          className="mt-4 overflow-x-auto rounded-lg border border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-700 print:overflow-visible"
        >
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm print:min-w-0">
            <caption className="border-b border-slate-300 p-3 text-left font-semibold dark:border-slate-700">{section.table.caption}</caption>
            <thead>
              <tr>
                {section.table.head.map((cell, index) => (
                  <th key={cell} scope="col" className={cn("border-b border-slate-300 p-3 font-semibold dark:border-slate-700", index === 2 && "text-right")}>
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row) => {
                const subtotal = row[1].startsWith("Subtotal")
                return (
                  <tr key={`${row[0]}-${row[1]}`} className={cn("border-b border-slate-200 last:border-0 dark:border-slate-800", subtotal && "font-semibold")}>
                    <th scope="row" className="whitespace-nowrap p-3 align-top font-medium">
                      {row[0]}
                    </th>
                    <td className="p-3 align-top">{row[1]}</td>
                    <td className="whitespace-nowrap p-3 text-right align-top">{row[2]}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      <dl className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
        {section.rows.map((row) => (
          <div key={row.label} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:gap-6 print:break-inside-avoid">
            <dt className="text-sm font-semibold">
              {row.label}
              {row.ref ? <span className="mt-0.5 block font-normal text-slate-600 dark:text-slate-400">{row.ref}</span> : null}
            </dt>
            <dd className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-800 dark:text-slate-200">{row.value}</dd>
          </div>
        ))}
      </dl>
      {section.note ? <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{section.note}</p> : null}
    </section>
  )
}
