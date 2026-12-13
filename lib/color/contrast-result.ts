/**
 * How a measured contrast value is shown and judged.
 *
 * Two rules, both from the December 2026 audit of the contrast checker:
 *  1. Thresholds are compared with the unrounded value.
 *  2. The displayed figure is truncated, never rounded up. A ratio of 4.4996 fails 4.5:1, so it
 *     must not be printed as "4.5:1" next to "Not met".
 */

import type { ContrastMetric } from "./autofix"

export type { ContrastMetric }
export type TextSize = "normal" | "large"

/** WCAG 2.2: 1.4.3 (AA), 1.4.6 (AAA) and 1.4.11 (non-text, AA). */
export const WCAG_TARGETS = {
  aa: { normal: 4.5, large: 3 },
  aaa: { normal: 7, large: 4.5 },
  nonText: 3,
} as const

/**
 * Readability targets used for the experimental APCA reading. These are guidance for design
 * exploration, not conformance levels of any published standard.
 */
export const APCA_TARGETS = {
  primary: { normal: 60, large: 45 },
  enhanced: { normal: 75, large: 60 },
} as const

/** Drop digits past `decimals` without rounding up. */
export function truncateTo(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0
  const factor = 10 ** decimals
  // The tiny offset only repairs binary noise such as 4.35 * 100 = 434.99999999999994.
  return Math.floor(value * factor + 1e-9) / factor
}

/** "4.49" for 4.4996, "7.00" for 7.004, "21.00" for 21. */
export function formatRatio(ratio: number): string {
  return truncateTo(ratio, 2).toFixed(2)
}

/** APCA lightness contrast as an unsigned figure with one decimal, truncated. */
export function formatLc(lc: number): string {
  return truncateTo(Math.abs(lc), 1).toFixed(1)
}

export function metLabel(met: boolean): "Met" | "Not met" {
  return met ? "Met" : "Not met"
}

export interface WcagResult {
  /** Unrounded. */
  ratio: number
  /** Truncated to two decimals, without the ":1". */
  display: string
  aa: boolean
  aaa: boolean
  /** 1.4.11 Non-text Contrast: 3:1, whatever the text size. */
  nonText: boolean
}

export function wcagResult(ratio: number, textSize: TextSize): WcagResult {
  return {
    ratio,
    display: formatRatio(ratio),
    aa: ratio >= WCAG_TARGETS.aa[textSize],
    aaa: ratio >= WCAG_TARGETS.aaa[textSize],
    nonText: ratio >= WCAG_TARGETS.nonText,
  }
}

export interface ApcaResult {
  /** Unsigned and unrounded. */
  lc: number
  display: string
  primary: boolean
  enhanced: boolean
}

export function apcaResult(lc: number, textSize: TextSize): ApcaResult {
  const value = Math.abs(lc)
  return {
    lc: value,
    display: formatLc(value),
    primary: value >= APCA_TARGETS.primary[textSize],
    enhanced: value >= APCA_TARGETS.enhanced[textSize],
  }
}

/** The pass target and the stricter target for a metric and text size. */
export function targetsFor(metric: ContrastMetric, textSize: TextSize): { primary: number; enhanced: number } {
  return metric === "wcag"
    ? { primary: WCAG_TARGETS.aa[textSize], enhanced: WCAG_TARGETS.aaa[textSize] }
    : { primary: APCA_TARGETS.primary[textSize], enhanced: APCA_TARGETS.enhanced[textSize] }
}

/** "4.5:1" or "Lc 60". */
export function formatTarget(metric: ContrastMetric, target: number): string {
  return metric === "wcag" ? `${target}:1` : `Lc ${target}`
}

/** "7.00:1" or "Lc 75.2", from an unrounded measurement. */
export function formatMeasured(metric: ContrastMetric, value: number): string {
  return metric === "wcag" ? `${formatRatio(value)}:1` : `Lc ${formatLc(value)}`
}
