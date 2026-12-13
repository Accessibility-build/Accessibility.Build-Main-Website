/**
 * CSV writing for admin exports. Pure, so it is tested without a database.
 *
 * Two things go wrong when a spreadsheet opens a naive export:
 * - a cell that starts with = + - or @ is run as a formula, so a sign-up name
 *   such as =HYPERLINK(...) becomes a live link or a command;
 * - a comma, quote or line break inside a value shifts every later column.
 */

export type CsvValue = string | number | boolean | Date | null | undefined

/** Text a spreadsheet would treat as a formula, with or without spaces in front. */
const FORMULA_START = /^(?:[=+\-@\t\r]|\s+[=+\-@])/

/**
 * Makes text safe to open in a spreadsheet: a leading apostrophe tells Excel,
 * Numbers, LibreOffice and Google Sheets to show the cell as text.
 */
export function neutralizeFormula(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text
}

/**
 * One cell. Numbers are written bare so a spreadsheet can add them up; a number
 * typed as a number is never a formula. Everything else is quoted, with quotes
 * doubled, after the formula check.
 */
export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '""'
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '""'
  if (typeof value === 'boolean') return value ? '"true"' : '"false"'

  const text = value instanceof Date ? (Number.isNaN(value.getTime()) ? '' : value.toISOString()) : value
  return `"${neutralizeFormula(text).replace(/"/g, '""')}"`
}

export function csvRow(values: readonly CsvValue[]): string {
  return values.map(csvCell).join(',')
}

/** Rows end with CRLF, as RFC 4180 asks, including the last one. */
export function toCsv(headers: readonly string[], rows: ReadonlyArray<readonly CsvValue[]>): string {
  return [csvRow(headers), ...rows.map(csvRow)].join('\r\n') + '\r\n'
}

/** A byte order mark in front makes Excel read the file as UTF-8, so accented names survive. */
export const CSV_BOM = '﻿'
