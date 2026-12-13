/**
 * Colour suggestions for the contrast checker.
 *
 * Every suggestion is re-measured before it is returned, so a row can never claim a target it
 * does not meet. The checker used to invert the sRGB transfer function as
 * ((L + 0.055) / 1.055) ^ (1 / 2.4), which offered #737373 on white as a "7:1" grey when it
 * measures 4.74:1. The correct grey is #595959.
 *
 * A fix keeps the hue of the colour being changed: OKLCH lightness moves toward black or white
 * until the pair passes, and chroma only drops where the sRGB gamut forces it. A neutral grey is
 * the fallback when the colour has no hue to keep.
 */

import { apcaContrast } from "./apca"
import {
  formatTarget,
  targetsFor,
  type ContrastMetric,
  type TextSize,
} from "./contrast-result"
import { contrastRatioWCAG, hexToOklch, oklchToHex, relativeLuminance, type OKLCH } from "./oklch"

export type Side = "fg" | "bg"
export type Direction = "darker" | "lighter"

/** Contrast of text on a background under the chosen metric. APCA is unsigned here. */
export function measureContrast(fg: string, bg: string, metric: ContrastMetric = "wcag"): number {
  return metric === "wcag" ? contrastRatioWCAG(fg, bg) : Math.abs(apcaContrast(fg, bg))
}

/* ───────────────────────────────────────────────────────────── grey, closed form */

/**
 * Linear-light value (0 to 1) to an sRGB-encoded channel (0 to 1). This is the inverse of the
 * step WCAG uses to turn a channel into luminance: multiply by 12.92 below 0.0031308, and
 * 1.055 * L^(1/2.4) - 0.055 above it.
 */
export function linearToSrgb(linear: number): number {
  const value = Math.min(1, Math.max(0, linear))
  return value <= 0.0031308 ? value * 12.92 : 1.055 * Math.pow(value, 1 / 2.4) - 0.055
}

/**
 * The relative luminance a colour needs for `ratio` against a colour whose luminance is
 * `fixedLuminance`. Null when no colour on that side can reach it.
 */
export function luminanceForRatio(fixedLuminance: number, ratio: number, direction: Direction): number | null {
  const luminance =
    direction === "darker" ? (fixedLuminance + 0.05) / ratio - 0.05 : ratio * (fixedLuminance + 0.05) - 0.05
  if (luminance < -1e-9 || luminance > 1 + 1e-9) return null
  return Math.min(1, Math.max(0, luminance))
}

function greyHex(value: number): string {
  const byte = Math.min(255, Math.max(0, Math.round(value)))
  const pair = byte.toString(16).padStart(2, "0")
  return `#${pair}${pair}${pair}`
}

/**
 * The grey nearest the threshold that still meets a WCAG ratio against `fixedHex`, for example
 * #595959 for 7:1 on white. Solved in closed form, then re-measured, because rounding to 8 bits
 * can land one step short.
 */
export function greyForRatio(fixedHex: string, ratio: number, direction: Direction): string | null {
  const luminance = luminanceForRatio(relativeLuminance(fixedHex), ratio, direction)
  if (luminance === null) return null
  const exact = linearToSrgb(luminance) * 255
  const step = direction === "darker" ? -1 : 1
  let value = direction === "darker" ? Math.floor(exact) : Math.ceil(exact)
  while (value >= 0 && value <= 255) {
    const hex = greyHex(value)
    if (contrastRatioWCAG(hex, fixedHex) >= ratio) return hex
    value += step
  }
  return null
}

/** The same grey for a metric with no closed form (APCA): a search over the 256 greys. */
function greyBySearch(passes: (hex: string) => boolean, fixedHex: string, direction: Direction): string | null {
  const end = direction === "darker" ? 0 : 255
  if (!passes(greyHex(end))) return null
  // A grey with the fixed colour's own luminance has no contrast against it, so it fails.
  let fail = Math.round(linearToSrgb(relativeLuminance(fixedHex)) * 255)
  let pass = end
  while (Math.abs(fail - pass) > 1) {
    const mid = Math.round((fail + pass) / 2)
    if (passes(greyHex(mid))) pass = mid
    else fail = mid
  }
  return greyHex(pass)
}

/* ──────────────────────────────────────────────────────────── hue-preserving step */

/** Below this OKLCH chroma a colour reads as grey and its hue is noise. */
const ACHROMATIC_CHROMA = 0.01

/**
 * Move OKLCH lightness from `moving` toward black or white and return the nearest colour that
 * passes. The caller has already established that `moving` itself fails, which makes "passes" a
 * single run that starts at the black or white end. Every lightness kept as "pass" was measured,
 * so the returned hex is a measured pass even where 8-bit rounding makes the curve uneven.
 */
function stepLightness(moving: OKLCH, passes: (hex: string) => boolean, direction: Direction): string | null {
  const at = (l: number) => oklchToHex({ l, c: moving.c, h: moving.h })
  let pass = direction === "darker" ? 0 : 1
  if (!passes(at(pass))) return null
  let fail = moving.l
  for (let i = 0; i < 20; i++) {
    const mid = (fail + pass) / 2
    if (passes(at(mid))) pass = mid
    else fail = mid
  }
  return at(pass)
}

/* ───────────────────────────────────────────────────────────────────── suggestions */

export interface ContrastSuggestion {
  fg: string
  bg: string
  /** Which colour of the pair was changed. */
  changed: Side
  /** "hue": the original hue at a new lightness. "grey": the neutral fallback. */
  kind: "hue" | "grey"
  direction: Direction
  metric: ContrastMetric
  /** The target this suggestion was built for. */
  target: number
  /** Re-measured with the same metric, unrounded. Always at or above `target`. */
  value: number
}

export interface SuggestOptions {
  fg: string
  bg: string
  target: number
  /** The colour to change. The other one stays as it is. */
  side: Side
  metric?: ContrastMetric
}

function lightnessDistance(a: string, b: string): number {
  return Math.abs(hexToOklch(a).l - hexToOklch(b).l)
}

/**
 * Fixes for one side of a failing pair, nearest first. At most two: one darker, one lighter.
 * Empty when the pair already meets the target, or when no colour on that side can.
 */
export function suggestForTarget(options: SuggestOptions): ContrastSuggestion[] {
  const { fg, bg, target, side } = options
  const metric = options.metric ?? "wcag"
  if (measureContrast(fg, bg, metric) >= target) return []

  const movingHex = side === "fg" ? fg : bg
  const fixedHex = side === "fg" ? bg : fg
  const pairWith = (hex: string) => (side === "fg" ? { fg: hex, bg } : { fg, bg: hex })
  const measure = (hex: string) => {
    const pair = pairWith(hex)
    return measureContrast(pair.fg, pair.bg, metric)
  }
  const passes = (hex: string) => measure(hex) >= target

  const moving = hexToOklch(movingHex)
  const hasHue = moving.c >= ACHROMATIC_CHROMA
  const suggestions: ContrastSuggestion[] = []

  for (const direction of ["darker", "lighter"] as const) {
    let kind: ContrastSuggestion["kind"] = "hue"
    let hex = hasHue ? stepLightness(moving, passes, direction) : null
    if (hex === null) {
      kind = "grey"
      hex =
        metric === "wcag"
          ? greyForRatio(fixedHex, target, direction)
          : greyBySearch(passes, fixedHex, direction)
    }
    if (hex === null) continue
    const value = measure(hex)
    // Never hand back a colour that does not measure up.
    if (value < target) continue
    suggestions.push({ ...pairWith(hex), changed: side, kind, direction, metric, target, value })
  }

  return suggestions.sort(
    (a, b) =>
      lightnessDistance(a[side], movingHex) - lightnessDistance(b[side], movingHex)
  )
}

/**
 * The grey nearest the threshold that meets `target` against the colour that stays, whether or
 * not the current pair already passes. `prefer` picks the side to try first.
 */
export function greyAtLimit(options: SuggestOptions & { prefer?: Direction }): ContrastSuggestion | null {
  const { fg, bg, target, side } = options
  const metric = options.metric ?? "wcag"
  const fixedHex = side === "fg" ? bg : fg
  const pairWith = (hex: string) => (side === "fg" ? { fg: hex, bg } : { fg, bg: hex })
  const measure = (hex: string) => {
    const pair = pairWith(hex)
    return measureContrast(pair.fg, pair.bg, metric)
  }
  const first = options.prefer ?? (relativeLuminance(fixedHex) > 0.18 ? "darker" : "lighter")
  const order: Direction[] = first === "darker" ? ["darker", "lighter"] : ["lighter", "darker"]

  for (const direction of order) {
    const hex =
      metric === "wcag"
        ? greyForRatio(fixedHex, target, direction)
        : greyBySearch((candidate) => measure(candidate) >= target, fixedHex, direction)
    if (hex === null) continue
    const value = measure(hex)
    if (value < target) continue
    return { ...pairWith(hex), changed: side, kind: "grey", direction, metric, target, value }
  }
  return null
}

/* ─────────────────────────────────────────────────────────── rows for the checker */

export type RecommendationGroup = "keep-background" | "keep-foreground" | "alternative"

export interface Recommendation {
  id: string
  group: RecommendationGroup
  /** What the row is, in sentence case, for example "Nearest text color that meets 4.5:1". */
  title: string
  fg: string
  bg: string
  metric: ContrastMetric
  /** The target the title states (the pass target for the ready-made pairs). */
  target: number
  /** Measured with `metric`, unrounded. Always at or above `target`. */
  value: number
  meetsPrimary: boolean
  meetsEnhanced: boolean
}

/** Ready-made pairs. Each is measured before it is offered and dropped if it misses the target. */
const READY_MADE_PAIRS: readonly { fg: string; bg: string; title: string }[] = [
  { fg: "#000000", bg: "#ffffff", title: "Black on white" },
  { fg: "#ffffff", bg: "#000000", title: "White on black" },
  { fg: "#1f2937", bg: "#f9fafb", title: "Dark gray on light gray" },
  { fg: "#ffffff", bg: "#1f2937", title: "White on dark gray" },
  { fg: "#1e40af", bg: "#eff6ff", title: "Blue on light blue" },
  { fg: "#991b1b", bg: "#fef2f2", title: "Dark red on light red" },
  { fg: "#065f46", bg: "#ecfdf5", title: "Dark green on light green" },
  { fg: "#0f172a", bg: "#e2e8f0", title: "Slate on light slate" },
]

/** Ready-made pairs that meet `target` under `metric`. */
export function readyMadePairs(metric: ContrastMetric, target: number): { fg: string; bg: string; title: string; value: number }[] {
  return READY_MADE_PAIRS.map((pair) => ({ ...pair, value: measureContrast(pair.fg, pair.bg, metric) })).filter(
    (pair) => pair.value >= target
  )
}

export interface RecommendationOptions {
  fg: string
  bg: string
  textSize: TextSize
  metric?: ContrastMetric
  /** Rows per group. Default 3. */
  perGroup?: number
}

/**
 * The rows the checker lists: fixes that keep the background, fixes that keep the text colour,
 * and a few ready-made pairs. Rows for a failing pair come first (nearest colour that passes,
 * hue kept); greys at each limit fill the rest so the list is useful for a passing pair too.
 */
export function buildRecommendations(options: RecommendationOptions): Recommendation[] {
  const { fg, bg, textSize } = options
  const metric = options.metric ?? "wcag"
  const perGroup = options.perGroup ?? 3
  const { primary, enhanced } = targetsFor(metric, textSize)
  const rows: Recommendation[] = []

  const toRow = (
    group: RecommendationGroup,
    title: string,
    pair: { fg: string; bg: string },
    target: number
  ): Recommendation | null => {
    const value = measureContrast(pair.fg, pair.bg, metric)
    if (value < target) return null
    return {
      id: `${group}-${pair.fg.slice(1)}-${pair.bg.slice(1)}`,
      group,
      title,
      fg: pair.fg,
      bg: pair.bg,
      metric,
      target,
      value,
      meetsPrimary: value >= primary,
      meetsEnhanced: value >= enhanced,
    }
  }

  const sides: { side: Side; group: RecommendationGroup; noun: string; grey: string }[] = [
    { side: "fg", group: "keep-background", noun: "text color", grey: "Gray text" },
    { side: "bg", group: "keep-foreground", noun: "background", grey: "Gray background" },
  ]

  for (const { side, group, noun, grey } of sides) {
    const candidates: (Recommendation | null)[] = []
    const nearestPrimary = suggestForTarget({ fg, bg, target: primary, side, metric })
    const nearestEnhanced = suggestForTarget({ fg, bg, target: enhanced, side, metric })

    if (nearestPrimary[0]) {
      candidates.push(toRow(group, `Nearest ${noun} that meets ${formatTarget(metric, primary)}`, nearestPrimary[0], primary))
    }
    if (nearestEnhanced[0]) {
      candidates.push(toRow(group, `Nearest ${noun} that meets ${formatTarget(metric, enhanced)}`, nearestEnhanced[0], enhanced))
    }
    if (nearestPrimary[1]) {
      const option = nearestPrimary[1].direction
      candidates.push(
        toRow(group, `A ${option} ${noun} that meets ${formatTarget(metric, primary)}`, nearestPrimary[1], primary)
      )
    }
    // Keep the pair the way round it is now (dark on light stays dark on light) where that can pass.
    const movingLuminance = relativeLuminance(side === "fg" ? fg : bg)
    const fixedLuminance = relativeLuminance(side === "fg" ? bg : fg)
    const prefer: Direction | undefined =
      movingLuminance === fixedLuminance ? undefined : movingLuminance < fixedLuminance ? "darker" : "lighter"
    for (const target of [primary, enhanced]) {
      const limit = greyAtLimit({ fg, bg, target, side, metric, prefer })
      if (limit) candidates.push(toRow(group, `${grey} at the ${formatTarget(metric, target)} limit`, limit, target))
    }

    const seen = new Set<string>([`${fg}/${bg}`])
    let kept = 0
    for (const row of candidates) {
      if (!row || kept >= perGroup) continue
      const key = `${row.fg}/${row.bg}`
      if (seen.has(key)) continue
      seen.add(key)
      rows.push(row)
      kept++
    }
  }

  let kept = 0
  for (const pair of readyMadePairs(metric, primary)) {
    if (kept >= perGroup) break
    if (pair.fg === fg && pair.bg === bg) continue
    const row = toRow("alternative", pair.title, pair, primary)
    if (!row) continue
    rows.push(row)
    kept++
  }

  return rows
}
