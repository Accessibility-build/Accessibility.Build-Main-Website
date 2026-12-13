/**
 * The colour-harmony palette behind /tools/color-palette-generator.
 *
 * Rules this module exists to keep (December 2026 audit):
 *  - The colour a person enters appears in the palette byte for byte. HSL used to be rounded to
 *    whole numbers and every shade rebuilt from it, so #3b82f6 came back as #3c83f6.
 *  - All maths is floating point. Only the figures shown to people are rounded.
 *  - The shades in a group are always different colours. Lightness used to be clamped to
 *    10% to 90%, which gave light or dark base colours two identical swatches.
 *  - Bad input gives null, never a "#NaNNaNNaN" swatch.
 */

import { hslToRgbBytes, normalizeHexInput, rgbBytesToHex } from "./parse-input"

export const COLOR_HARMONIES = [
  "complementary",
  "analogous",
  "triadic",
  "monochromatic",
  "split-complementary",
  "tetradic",
] as const

export type ColorHarmony = (typeof COLOR_HARMONIES)[number]

export function isColorHarmony(value: string | null | undefined): value is ColorHarmony {
  return COLOR_HARMONIES.includes(value as ColorHarmony)
}

/** Hue in degrees (0 to 360), saturation and lightness as percentages (0 to 100). Not rounded. */
export interface Hsl {
  h: number
  s: number
  l: number
}

export interface ShadeData {
  hex: string
  /** Rounded for display and export. */
  hsl: Hsl
  rgb: { r: number; g: number; b: number }
  name: string
  role: "base" | "dark" | "light"
}

export interface HarmonyPalette {
  primary: ShadeData[]
  secondary: ShadeData[]
  accent: ShadeData[]
  neutral: ShadeData[]
  name: string
  harmony: ColorHarmony
  /** The base colour, normalised to "#rrggbb". It is always one of the primary shades. */
  base: string
}

const NEUTRAL_BASE = "#6b7280"

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  }
}

/** Expects "#rrggbb". Use normalizeHexInput on anything a person typed. */
export function hexToHsl(hex: string): Hsl {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex)
  const r = r255 / 255
  const g = g255 / 255
  const b = b255 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: l * 100 }

  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
  else if (max === g) h = (b - r) / d + 2
  else h = (r - g) / d + 4
  return { h: h * 60, s: s * 100, l: l * 100 }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** h in degrees, s and l as percentages. Out-of-range values are clamped, hue wraps. */
export function hslToHex(h: number, s: number, l: number): string {
  const [r, g, b] = hslToRgbBytes(h, clamp(s, 0, 100) / 100, clamp(l, 0, 100) / 100)
  return rgbBytesToHex(r, g, b)
}

export function roundHsl(hsl: Hsl): Hsl {
  return { h: Math.round(hsl.h) % 360, s: Math.round(hsl.s), l: Math.round(hsl.l) }
}

/** A plain description such as "Medium Bright Blue". */
export function describeColor(hex: string): string {
  const { h, s, l } = hexToHsl(hex)

  let hueName: string
  if (h < 15 || h >= 345) hueName = "Red"
  else if (h < 45) hueName = "Orange"
  else if (h < 75) hueName = "Yellow"
  else if (h < 165) hueName = "Green"
  else if (h < 195) hueName = "Cyan"
  else if (h < 255) hueName = "Blue"
  else if (h < 285) hueName = "Purple"
  else if (h < 315) hueName = "Magenta"
  else hueName = "Pink"

  let lightness: string
  if (l < 20) lightness = "Very Dark"
  else if (l < 40) lightness = "Dark"
  else if (l < 60) lightness = "Medium"
  else if (l < 80) lightness = "Light"
  else lightness = "Very Light"

  let saturation: string
  if (s < 20) saturation = "Muted"
  else if (s < 60) saturation = "Soft"
  else if (s < 80) saturation = "Vivid"
  else saturation = "Bright"

  return `${lightness} ${saturation} ${hueName}`
}

/* ───────────────────────────────────────────────────────────────────────── shades */

/** Shades stay inside this lightness band unless the base colour itself sits outside it. */
const SHADE_L_MIN = 10
const SHADE_L_MAX = 90
/** The usual gap between neighbouring shades, in lightness points. */
const SHADE_STEP = 20
/** The smallest gap allowed. Five points of lightness always changes the hex. */
const SHADE_MIN_STEP = 5

/**
 * Lightness values for a group of shades, darkest first, with the base lightness kept exactly.
 * Normally two shades sit below the base and two above, 20 points apart. Near either end the
 * steps shrink to fit, and when there is no room left on one side the shades move to the other,
 * so two shades never collapse into the same colour.
 */
export function shadeLightnesses(baseLightness: number, count = 5): { values: number[]; baseIndex: number } {
  const steps = Math.max(0, count - 1)
  const roomBelow = Math.max(0, baseLightness - SHADE_L_MIN)
  const roomAbove = Math.max(0, SHADE_L_MAX - baseLightness)
  const maxBelow = Math.floor(roomBelow / SHADE_MIN_STEP)
  const maxAbove = Math.floor(roomAbove / SHADE_MIN_STEP)

  let below = Math.min(Math.floor(steps / 2), maxBelow)
  let above = steps - below
  if (above > maxAbove) {
    above = maxAbove
    below = steps - above
  }

  const stepBelow = below > 0 ? Math.min(SHADE_STEP, roomBelow / below) : 0
  const stepAbove = above > 0 ? Math.min(SHADE_STEP, roomAbove / above) : 0

  const values: number[] = []
  for (let i = below; i >= 1; i--) values.push(baseLightness - i * stepBelow)
  values.push(baseLightness)
  for (let i = 1; i <= above; i++) values.push(baseLightness + i * stepAbove)
  return { values, baseIndex: below }
}

function toShade(hex: string, role: ShadeData["role"]): ShadeData {
  return { hex, hsl: roundHsl(hexToHsl(hex)), rgb: hexToRgb(hex), name: describeColor(hex), role }
}

/**
 * Shades of one colour, darkest first. `baseHex` is returned untouched as the "base" shade; the
 * others share its hue and saturation.
 */
export function generateShades(baseHex: string, count = 5): ShadeData[] {
  const base = hexToHsl(baseHex)
  const { values, baseIndex } = shadeLightnesses(base.l, count)
  return values.map((lightness, index) => {
    if (index === baseIndex) return toShade(baseHex, "base")
    return toShade(hslToHex(base.h, base.s, lightness), index < baseIndex ? "dark" : "light")
  })
}

/* ──────────────────────────────────────────────────────────────────────── harmony */

/**
 * The key colours of a harmony. The first is always `baseHex` itself; the rest rotate its hue
 * (or, for monochromatic, move its lightness to two values that differ from the base).
 */
export function harmonyColors(baseHex: string, harmony: ColorHarmony): string[] {
  const { h, s, l } = hexToHsl(baseHex)
  const rotate = (degrees: number) => hslToHex(h + degrees, s, l)

  switch (harmony) {
    case "complementary":
      return [baseHex, rotate(180)]
    case "analogous":
      return [baseHex, rotate(30), rotate(-30)]
    case "triadic":
      return [baseHex, rotate(120), rotate(240)]
    case "split-complementary":
      return [baseHex, rotate(150), rotate(210)]
    case "tetradic":
      return [baseHex, rotate(90), rotate(180), rotate(270)]
    case "monochromatic": {
      // A darker and a lighter relative. Where the base leaves no room, step the other way.
      const darker = l - 30 >= SHADE_L_MIN ? l - 30 : l + 15
      const lighter = l + 30 <= SHADE_L_MAX ? l + 30 : l - 15
      return [baseHex, hslToHex(h, s, darker), hslToHex(h, s, lighter)]
    }
  }
}

/**
 * Build the four groups of the palette. Accepts what normalizeHexInput accepts ("3b82f6",
 * "#3b82f6", "fff", "#fff"); anything else returns null.
 */
export function generateHarmonyPalette(baseInput: string, harmony: ColorHarmony): HarmonyPalette | null {
  const base = normalizeHexInput(baseInput)
  if (base === null || !isColorHarmony(harmony)) return null

  const colors = harmonyColors(base, harmony)
  const { h } = hexToHsl(base)

  return {
    name: `${harmony.charAt(0).toUpperCase() + harmony.slice(1)} Palette`,
    harmony,
    base,
    primary: generateShades(base),
    secondary: generateShades(colors[1] ?? hslToHex(h, 50, 50)),
    accent: generateShades(colors[2] ?? hslToHex(h + 60, 70, 60)),
    neutral: generateShades(NEUTRAL_BASE),
  }
}

/** Every swatch of a palette, in display order. */
export function paletteShades(palette: HarmonyPalette): ShadeData[] {
  return [...palette.primary, ...palette.secondary, ...palette.accent, ...palette.neutral]
}
