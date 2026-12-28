"use client"

import { buildReviewIcs, reviewIcsFileName } from "@/lib/eaa-burden/ics"
import { groundsOf, renewalRuleApplies, reviewDate, type BurdenState } from "@/lib/eaa-burden/model"
import { recordFileStem, recordSheets } from "@/lib/eaa-burden/record"

// Downloads of the assessment record. Everything is built in the browser from the visitor's
// answers. The xlsx library is imported on demand, the way the maturity assessment does it, so it
// only loads for visitors who export.

/** Writes the record as an Excel workbook. Cells typed by the visitor are stored as text, never as formulas. */
export async function downloadExcel(state: BurdenState, todayIso: string) {
  const XLSX = await import("xlsx")
  const workbook = XLSX.utils.book_new()
  for (const sheet of recordSheets(state, todayIso)) {
    const worksheet = XLSX.utils.aoa_to_sheet(sheet.rows)
    worksheet["!cols"] = sheet.widths.map((wch) => ({ wch }))
    XLSX.utils.book_append_sheet(workbook, worksheet, sheet.name)
  }
  XLSX.writeFile(workbook, `${recordFileStem(state, todayIso)}.xlsx`)
}

/** Saves a calendar file for the review date. Returns false when there is no review date to save. */
export function downloadReviewReminder(state: BurdenState): boolean {
  const review = reviewDate(state)
  if (!review.date || !review.basis) return false
  const body = buildReviewIcs({
    reviewDate: review.date,
    basis: review.basis,
    grounds: groundsOf(state),
    renewalRule: renewalRuleApplies(state),
    assessmentDate: state.assessmentDate,
    subject: state.subject,
    operatorName: state.operatorName,
    stamp: new Date(),
  })
  if (!body) return false
  const url = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }))
  const link = document.createElement("a")
  link.href = url
  link.download = reviewIcsFileName(review.date)
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Give the browser a moment to start the download before the address is released.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return true
}
