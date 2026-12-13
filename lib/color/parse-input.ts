/**
 * Colour text typed or pasted into a tool field, turned into a solid sRGB hex plus alpha.
 *
 * The contrast checker used to accept only values that started with "#": a pasted "1a73e8" was
 * dropped, the field could not be emptied, and anything it could not read was measured as black.
 * This parser is pure so the accepted formats are covered by scripts/tools/test-color-tools.mts.
 */

export type ColorInputFormat = "hex" | "rgb" | "hsl"

export type ParsedColorInput =
  | {
      ok: true
      /** Always "#rrggbb", lower case, without the alpha channel. */
      hex: string
      /** 0 to 1. 1 when the input carried no alpha. */
      alpha: number
      format: ColorInputFormat
    }
  | { ok: false; reason: "empty" | "invalid" }

const INVALID: ParsedColorInput = { ok: false, reason: "invalid" }

const HEX_DIGITS = /^[0-9a-f]+$/i
const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)$/

function byteToHex(value: number): string {
  const byte = Math.min(255, Math.max(0, Math.round(value)))
  return byte.toString(16).padStart(2, "0")
}

export function rgbBytesToHex(r: number, g: number, b: number): string {
  return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`
}

function parseHex(body: string): ParsedColorInput {
  if (!HEX_DIGITS.test(body)) return INVALID
  if (body.length === 3 || body.length === 4) {
    const [r, g, b, a] = body.split("").map((digit) => Number.parseInt(digit + digit, 16))
    return {
      ok: true,
      hex: rgbBytesToHex(r, g, b),
      alpha: a === undefined ? 1 : a / 255,
      format: "hex",
    }
  }
  if (body.length === 6 || body.length === 8) {
    const r = Number.parseInt(body.slice(0, 2), 16)
    const g = Number.parseInt(body.slice(2, 4), 16)
    const b = Number.parseInt(body.slice(4, 6), 16)
    const alpha = body.length === 8 ? Number.parseInt(body.slice(6, 8), 16) / 255 : 1
    return { ok: true, hex: rgbBytesToHex(r, g, b), alpha, format: "hex" }
  }
  return INVALID
}

/** "50%" gives 0.5, "0.5" gives 0.5. Null when it is not a number. */
function parseAlpha(token: string | undefined): number | null {
  if (token === undefined) return 1
  const percent = token.endsWith("%")
  const raw = percent ? token.slice(0, -1) : token
  if (!NUMBER.test(raw)) return null
  const value = Number.parseFloat(raw) / (percent ? 100 : 1)
  return Math.min(1, Math.max(0, value))
}

/**
 * Split the inside of rgb() or hsl() into three channels and an optional alpha. Both the legacy
 * comma form "26, 115, 232, 0.5" and the modern space form "26 115 232 / 50%" are accepted.
 */
function splitChannels(inner: string): { channels: string[]; alpha: string | undefined } | null {
  const text = inner.trim()
  if (text.includes(",")) {
    if (text.includes("/")) return null
    const parts = text.split(",").map((part) => part.trim())
    if (parts.length !== 3 && parts.length !== 4) return null
    if (parts.some((part) => part === "" || /\s/.test(part))) return null
    return { channels: parts.slice(0, 3), alpha: parts[3] }
  }
  const [main, alpha, ...rest] = text.split("/").map((part) => part.trim())
  if (rest.length > 0 || alpha === "") return null
  const channels = main.split(/\s+/).filter(Boolean)
  if (channels.length !== 3) return null
  return { channels, alpha }
}

function parseRgb(inner: string): ParsedColorInput {
  const split = splitChannels(inner)
  if (!split) return INVALID
  const bytes: number[] = []
  for (const token of split.channels) {
    const percent = token.endsWith("%")
    const raw = percent ? token.slice(0, -1) : token
    if (!NUMBER.test(raw)) return INVALID
    const value = Number.parseFloat(raw)
    bytes.push(percent ? (value / 100) * 255 : value)
  }
  const alpha = parseAlpha(split.alpha)
  if (alpha === null) return INVALID
  return { ok: true, hex: rgbBytesToHex(bytes[0], bytes[1], bytes[2]), alpha, format: "rgb" }
}

const HUE = /^([+-]?(?:\d+\.?\d*|\.\d+))(deg|grad|rad|turn)?$/i

function parseHue(token: string): number | null {
  const match = HUE.exec(token)
  if (!match) return null
  const value = Number.parseFloat(match[1])
  const unit = (match[2] ?? "deg").toLowerCase()
  const degrees =
    unit === "turn" ? value * 360 : unit === "rad" ? (value * 180) / Math.PI : unit === "grad" ? value * 0.9 : value
  return ((degrees % 360) + 360) % 360
}

/** HSL with h in degrees and s, l from 0 to 1, to sRGB bytes that are not yet rounded. */
export function hslToRgbBytes(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360
  const chroma = (1 - Math.abs(2 * l - 1)) * s
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = l - chroma / 2
  const [r, g, b] =
    hue < 60
      ? [chroma, x, 0]
      : hue < 120
        ? [x, chroma, 0]
        : hue < 180
          ? [0, chroma, x]
          : hue < 240
            ? [0, x, chroma]
            : hue < 300
              ? [x, 0, chroma]
              : [chroma, 0, x]
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255]
}

function parseHsl(inner: string): ParsedColorInput {
  const split = splitChannels(inner)
  if (!split) return INVALID
  const hue = parseHue(split.channels[0])
  if (hue === null) return INVALID
  const fractions: number[] = []
  for (const token of split.channels.slice(1)) {
    const raw = token.endsWith("%") ? token.slice(0, -1) : token
    if (!NUMBER.test(raw)) return INVALID
    fractions.push(Math.min(1, Math.max(0, Number.parseFloat(raw) / 100)))
  }
  const alpha = parseAlpha(split.alpha)
  if (alpha === null) return INVALID
  const [r, g, b] = hslToRgbBytes(hue, fractions[0], fractions[1])
  return { ok: true, hex: rgbBytesToHex(r, g, b), alpha, format: "hsl" }
}

/**
 * Read a colour as people type or paste it: "1a73e8", "#fff", "#1a73e8", "#1a73e880",
 * "rgb(26, 115, 232)", "rgb(26 115 232 / 50%)", "hsl(217, 82%, 51%)", "hsl(217deg 82% 51%)".
 * Named colours are not accepted, so a half-typed word is never mistaken for a colour.
 */
export function parseColorInput(raw: string): ParsedColorInput {
  const text = raw.trim()
  if (text === "") return { ok: false, reason: "empty" }

  const functional = /^(rgba?|hsla?)\(\s*([^()]*)\)$/i.exec(text)
  if (functional) {
    return functional[1].toLowerCase().startsWith("rgb") ? parseRgb(functional[2]) : parseHsl(functional[2])
  }

  return parseHex(text.startsWith("#") ? text.slice(1) : text)
}

/**
 * Hex only, for tools that take one opaque colour: "3b82f6", "#3b82f6", "fff" and "#fff" all give
 * "#rrggbb". Everything else, including hex with an alpha channel, gives null.
 */
export function normalizeHexInput(raw: string): string | null {
  const text = raw.trim()
  const body = text.startsWith("#") ? text.slice(1) : text
  if (body.length !== 3 && body.length !== 6) return null
  const parsed = parseHex(body)
  return parsed.ok ? parsed.hex : null
}
