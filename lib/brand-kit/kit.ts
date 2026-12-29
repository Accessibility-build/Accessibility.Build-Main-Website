// The Accessible Brand Color Kit's engine: from a brand's colors to every fact the guide, the design files and the
// slides state. Pure and deterministic, so it can be tested over thousands of palettes (scripts/brand-kit/test-kit.mts).
//
// Rules it follows, each read on w3.org on 29 December 2026:
//  - 1.4.3: 4.5:1 for text, 3:1 for large text (24 CSS px, or 18.66 CSS px and bold). Ratios are never rounded up.
//  - 1.4.6: 7:1 is the stricter AAA level.
//  - 1.4.11: 3:1 for what identifies a control or its state, and for the parts of a graphic needed to understand it.
//    A button that its label already identifies does not need a contrasting background or border.
//  - 1.4.1: color is never the only way something is shown.
import { simulateHex, type CVDType } from "@/lib/color/cvd"
import { deltaEOK } from "@/lib/color/distance"
import { contrastRatioWCAG, hexToOklch, oklchToHex, type OKLCH } from "@/lib/color/oklch"
import type { BrandKitInput } from "./input"

export const TEXT = 4.5
export const LARGE = 3
export const ENHANCED = 7
export const WHITE = "#ffffff"

export type PairUse = "text" | "large" | "decoration"
export const USE_LABEL: Record<PairUse, string> = { text: "All text", large: "Large text and icons", decoration: "Decoration only" }
export const pairUse = (ratio: number): PairUse => (ratio >= TEXT ? "text" : ratio >= LARGE ? "large" : "decoration")
export const ratioOf = contrastRatioWCAG

export interface KitColor {
  id: string
  name: string
  hex: string
  /** White and the dark text color are added when the brand has none, and the guide says so. */
  source: "brand" | "added"
}
export interface KitPair {
  a: KitColor
  b: KitColor
  ratio: number
  use: PairUse
}
export interface SafeVersion {
  hex: string
  /** True when the brand color itself passes, so nothing had to change. */
  same: boolean
  /** True when the brand color passes on the page itself, and only misses on the slightly tinted panel. */
  onPage: boolean
  ratio: number
}
export interface SafeColor {
  color: KitColor
  onLight: SafeVersion
  onDark: SafeVersion
}
export interface StatusColors {
  text: string
  background: string
}
export type StatusName = "error" | "warning" | "success" | "info"
export interface Roles {
  mode: "light" | "dark"
  page: string
  surface: string
  text: string
  textMuted: string
  /** Hairlines between rows. Decoration: nothing may depend on seeing them. */
  divider: string
  /** The edge of a text field, checkbox or other control that has no label inside it. */
  controlBorder: string
  button: string
  buttonHover: string
  buttonPressed: string
  buttonText: string
  /** An outline for a button whose own color is under 3:1 against the page. Optional under WCAG, helpful in practice. */
  buttonEdge: string | null
  /** True when the button uses the brand color exactly as given. */
  buttonIsBrand: boolean
  link: string
  linkHover: string
  focus: string
  status: Record<StatusName, StatusColors>
  charts: string[]
}
export interface RoleCheck {
  what: string
  fg: string
  bg: string
  need: number
  ratio: number
  criterion: "1.4.3" | "1.4.11"
}
export interface LookAlike {
  type: Exclude<CVDType, "normal" | "achromatopsia">
  a: KitColor
  b: KitColor
}
export interface BrandKit {
  brand: string
  primary: KitColor
  colors: KitColor[]
  pairs: KitPair[]
  counts: Record<PairUse, number>
  safe: SafeColor[]
  light: Roles
  dark: Roles
  checks: { light: RoleCheck[]; dark: RoleCheck[] }
  lookAlikes: LookAlike[]
}

export const CVD_KINDS = ["protanopia", "deuteranopia", "tritanopia"] as const
export const CHART_COUNT = 6
export const STATUS_NAMES: StatusName[] = ["error", "warning", "success", "info"]
const STATUS_HUE: Record<StatusName, number> = { error: 25, warning: 70, success: 150, info: 245 }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const shift = (hex: string, by: number) => {
  const o = hexToOklch(hex)
  return oklchToHex({ ...o, l: clamp(o.l + by, 0, 1) })
}
/** The lowest ratio of a color against several backgrounds: a role must work on every one it can sit on. */
const worst = (hex: string, backgrounds: string[]) => Math.min(...backgrounds.map((b) => ratioOf(hex, b)))

/**
 * The nearest shade of the same hue that reaches `target` on every background, moving one way only.
 * Falls back to black or white, which always reaches 4.5:1 on the backgrounds this file makes.
 */
export function reach(hex: string, backgrounds: string[], target: number, direction: "darker" | "lighter"): string {
  if (worst(hex, backgrounds) >= target) return hex
  const from = hexToOklch(hex)
  const step = direction === "darker" ? -0.004 : 0.004
  for (let l = from.l + step; l > 0 && l < 1; l += step) {
    const candidate = oklchToHex({ ...from, l })
    if (worst(candidate, backgrounds) >= target) return candidate
  }
  return direction === "darker" ? "#000000" : WHITE
}

/** Neutral shades take a trace of the brand's hue, so they sit well beside it. A grey brand gets plain greys. */
function neutral(primary: OKLCH, l: number, maxChroma: number): string {
  return oklchToHex({ l, c: primary.c < 0.02 ? 0 : Math.min(primary.c * 0.2, maxChroma), h: primary.h })
}

const isPale = (hex: string) => ratioOf(hex, WHITE) < 1.15
const isInk = (hex: string) => ratioOf(hex, WHITE) >= 10 && hexToOklch(hex).c <= 0.08

/** The color that leads: the first one given that is neither white nor a text color, or simply the first. */
function pickPrimary(colors: KitColor[]): KitColor {
  return colors.find((c) => !isPale(c.hex) && !isInk(c.hex)) ?? colors.find((c) => !isPale(c.hex)) ?? colors[0]
}

function uniqueName(name: string, taken: KitColor[]) {
  return taken.some((c) => c.name.toLowerCase() === name.toLowerCase()) ? `${name} (added)` : name
}

/** White keeps the look most brands expect, so it wins whenever it passes. */
function labelOn(background: string, ink: string): string | null {
  if (ratioOf(WHITE, background) >= TEXT) return WHITE
  return ratioOf(ink, background) >= TEXT ? ink : null
}

function buttonColors(brand: string, ink: string) {
  let button = brand
  let label = labelOn(button, ink)
  if (!label) {
    // A few mid tones sit between the two labels. The smallest darker step lets white through.
    button = reach(button, [WHITE], TEXT, "darker")
    label = WHITE
  }
  // Hover and pressed get darker, as people expect, while the label still passes and the change can be seen. A light
  // button that turned lighter would end up white. Nearly black buttons have no room below, so they get lighter.
  const text = label
  const state = (amount: number) => {
    const seen = (hex: string) => deltaEOK(hex, button) >= amount * 0.6
    const passes = (hex: string) => ratioOf(text, hex) >= TEXT
    const [darker, lighter] = [shift(button, -amount), shift(button, amount)]
    if (seen(darker) && passes(darker)) return darker
    return passes(lighter) ? lighter : darker
  }
  return { button, buttonText: label, buttonHover: state(0.06), buttonPressed: state(0.12) }
}

/** A color as OKLab coordinates, for typical vision and then for each of the three dichromacies. */
type Views = [number, number, number][]
function viewsOf(hex: string): Views {
  return [hex, ...CVD_KINDS.map((t) => simulateHex(hex, t))].map((seen) => {
    const { l, c, h } = hexToOklch(seen)
    const angle = (h * Math.PI) / 180
    return [l, c * Math.cos(angle), c * Math.sin(angle)]
  })
}
function apartBy(a: Views, b: Views): number {
  let least = Infinity
  for (let i = 0; i < a.length; i++) least = Math.min(least, Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1], a[i][2] - b[i][2]))
  return least
}

/** The smallest difference between two colors across typical vision and the three dichromacies. */
export function seenApart(a: string, b: string): number {
  return apartBy(viewsOf(a), viewsOf(b))
}

/** Candidates for the chart colors a brand does not supply. The same for every kit, so worked out once per mode. */
const pools: Partial<Record<"light" | "dark", { hex: string; views: Views }[]>> = {}
function chartPool(mode: "light" | "dark") {
  if (!pools[mode]) {
    const hexes = new Set<string>()
    for (const l of mode === "light" ? [0.3, 0.38, 0.46, 0.54, 0.62] : [0.56, 0.64, 0.72, 0.8, 0.88])
      for (const c of [0.09, 0.14]) for (let h = 0; h < 360; h += 15) hexes.add(oklchToHex({ l, c, h }))
    pools[mode] = [...hexes].map((hex) => ({ hex, views: viewsOf(hex) }))
  }
  return pools[mode]
}

/**
 * Six chart colors: 3:1 or more against the page and the panel, and as far apart as they can be for people with and
 * without color vision deficiency. Brand colors go first when they fit; the rest are chosen to stand apart from them.
 */
function chartColors(brand: string[], page: string, surface: string, mode: "light" | "dark"): string[] {
  const direction = mode === "light" ? "darker" : "lighter"
  const picked: { hex: string; views: Views }[] = []
  const add = (hex: string, views = viewsOf(hex)) => picked.push({ hex, views })
  // Typical vision counts for less than it measures, or two greens of different lightness would pass as different colors.
  const apart = (views: Views) => Math.min(...picked.map((p) => Math.min(apartBy(p.views, views), 0.55 * apartBy([p.views[0]], [views[0]]))))
  for (const hex of brand) {
    if (picked.length === 3) break
    const usable = reach(hex, [page, surface], LARGE, direction)
    if (!picked.length || apart(viewsOf(usable)) >= 0.11) add(usable)
  }
  const usable = chartPool(mode).filter((c) => worst(c.hex, [page, surface]) >= LARGE)
  while (picked.length < CHART_COUNT) {
    let best = usable[0]
    let distance = -1
    for (const c of usable) {
      const d = apart(c.views)
      if (d > distance + 1e-9) [best, distance] = [c, d]
    }
    add(best.hex, best.views)
  }
  return picked.map((p) => p.hex)
}

function statusColors(mode: "light" | "dark", page: string, surface: string): Record<StatusName, StatusColors> {
  return Object.fromEntries(
    STATUS_NAMES.map((name) => {
      const h = STATUS_HUE[name]
      const background = oklchToHex(mode === "light" ? { l: 0.965, c: 0.025, h } : { l: 0.27, c: 0.05, h })
      const start = oklchToHex(mode === "light" ? { l: 0.47, c: 0.14, h } : { l: 0.84, c: 0.1, h })
      return [name, { background, text: reach(start, [background, page, surface], TEXT, mode === "light" ? "darker" : "lighter") }]
    })
  ) as Record<StatusName, StatusColors>
}

function lightRoles(primary: string, ink: string, brand: string[]): Roles {
  const p = hexToOklch(primary)
  const page = WHITE
  const surface = neutral(p, 0.972, 0.008)
  const on = [page, surface]
  const link = reach(primary, on, TEXT, "darker")
  const b = buttonColors(primary, ink)
  const controlBorder = reach(neutral(p, 0.62, 0.02), on, LARGE, "darker")
  return {
    mode: "light",
    page,
    surface,
    text: ink,
    textMuted: reach(neutral(p, 0.5, 0.02), on, TEXT, "darker"),
    divider: neutral(p, 0.9, 0.012),
    controlBorder,
    ...b,
    buttonEdge: worst(b.button, on) >= LARGE ? null : reach(primary, on, LARGE, "darker"),
    buttonIsBrand: b.button === primary,
    link,
    linkHover: shift(link, hexToOklch(link).l > 0.3 ? -0.08 : 0.1),
    focus: link,
    status: statusColors("light", page, surface),
    charts: chartColors(brand, page, surface, "light"),
  }
}

function darkRoles(primary: string, ink: string, brand: string[]): Roles {
  const p = hexToOklch(primary)
  const page = neutral(p, 0.18, 0.018)
  const surface = neutral(p, 0.235, 0.02)
  const on = [page, surface]
  const link = reach(primary, on, TEXT, "lighter")
  // A dark brand color disappears on a dark page, so the button is lifted until its shape can be seen.
  const b = buttonColors(reach(primary, on, LARGE, "lighter"), ink)
  return {
    mode: "dark",
    page,
    surface,
    text: neutral(p, 0.965, 0.006),
    textMuted: reach(neutral(p, 0.75, 0.015), on, TEXT, "lighter"),
    divider: neutral(p, 0.34, 0.02),
    controlBorder: reach(neutral(p, 0.58, 0.02), on, LARGE, "lighter"),
    ...b,
    buttonEdge: worst(b.button, on) >= LARGE ? null : reach(primary, on, LARGE, "lighter"),
    buttonIsBrand: b.button === primary,
    link,
    linkHover: shift(link, hexToOklch(link).l < 0.9 ? 0.07 : -0.07),
    focus: link,
    status: statusColors("dark", page, surface),
    charts: chartColors(brand, page, surface, "dark"),
  }
}

/** Every pair the guide tells people to use, measured. The test fails if any of them is under what it needs. */
export function roleChecks(r: Roles): RoleCheck[] {
  const out: RoleCheck[] = []
  const add = (what: string, fg: string, bg: string, need: number, criterion: RoleCheck["criterion"]) => out.push({ what, fg, bg, need, criterion, ratio: ratioOf(fg, bg) })
  for (const [place, bg] of [["page", r.page], ["panel", r.surface]] as const) {
    add(`Text on the ${place}`, r.text, bg, TEXT, "1.4.3")
    add(`Secondary text on the ${place}`, r.textMuted, bg, TEXT, "1.4.3")
    add(`Link on the ${place}`, r.link, bg, TEXT, "1.4.3")
    add(`Link on hover, on the ${place}`, r.linkHover, bg, TEXT, "1.4.3")
    add(`Field border on the ${place}`, r.controlBorder, bg, LARGE, "1.4.11")
    add(`Focus outline on the ${place}`, r.focus, bg, LARGE, "1.4.11")
  }
  add("Button label", r.buttonText, r.button, TEXT, "1.4.3")
  add("Button label on hover", r.buttonText, r.buttonHover, TEXT, "1.4.3")
  add("Button label when pressed", r.buttonText, r.buttonPressed, TEXT, "1.4.3")
  if (r.buttonEdge) add("Button outline on the page", r.buttonEdge, r.page, LARGE, "1.4.11")
  for (const s of STATUS_NAMES) {
    add(`${s[0].toUpperCase()}${s.slice(1)} text on its own background`, r.status[s].text, r.status[s].background, TEXT, "1.4.3")
    add(`${s[0].toUpperCase()}${s.slice(1)} text on the page`, r.status[s].text, r.page, TEXT, "1.4.3")
  }
  r.charts.forEach((c, i) => {
    add(`Chart color ${i + 1} on the page`, c, r.page, LARGE, "1.4.11")
    add(`Chart color ${i + 1} on the panel`, c, r.surface, LARGE, "1.4.11")
  })
  return out
}

/** Brand colors that people with typical vision tell apart and people with a color vision deficiency may not. */
function findLookAlikes(brand: KitColor[]): LookAlike[] {
  const out: LookAlike[] = []
  for (const type of CVD_KINDS)
    for (let i = 0; i < brand.length; i++)
      for (let j = i + 1; j < brand.length; j++) {
        const [a, b] = [brand[i], brand[j]]
        if (deltaEOK(a.hex, b.hex) >= 0.1 && deltaEOK(simulateHex(a.hex, type), simulateHex(b.hex, type)) < 0.06) out.push({ type, a, b })
      }
  return out
}

export function buildKit(input: BrandKitInput): BrandKit {
  const brand: KitColor[] = input.colors.map((c, i) => ({ id: `brand-${i + 1}`, name: c.name, hex: c.hex, source: "brand" }))
  const primary = pickPrimary(brand)
  const colors = [...brand]
  if (!brand.some((c) => deltaEOK(c.hex, WHITE) < 0.02)) colors.push({ id: "white", name: uniqueName("White", colors), hex: WHITE, source: "added" })
  let ink = brand.find((c) => isInk(c.hex))?.hex
  if (!ink) {
    ink = neutral(hexToOklch(primary.hex), 0.22, 0.035)
    colors.push({ id: "ink", name: uniqueName("Ink", colors), hex: ink, source: "added" })
  }
  const pairs: KitPair[] = []
  for (let i = 0; i < colors.length; i++)
    for (let j = i + 1; j < colors.length; j++) {
      const ratio = ratioOf(colors[i].hex, colors[j].hex)
      pairs.push({ a: colors[i], b: colors[j], ratio, use: pairUse(ratio) })
    }
  pairs.sort((x, y) => y.ratio - x.ratio)
  const counts: BrandKit["counts"] = { text: 0, large: 0, decoration: 0 }
  for (const p of pairs) counts[p.use]++

  const chromatic = [primary, ...brand.filter((c) => c !== primary && !isPale(c.hex) && !isInk(c.hex))].map((c) => c.hex)
  const light = lightRoles(primary.hex, ink, chromatic)
  const dark = darkRoles(primary.hex, ink, chromatic)
  const version = (hex: string, r: Roles, direction: "darker" | "lighter"): SafeVersion => {
    const safe = reach(hex, [r.page, r.surface], TEXT, direction)
    return { hex: safe, same: safe === hex, onPage: ratioOf(hex, r.page) >= TEXT, ratio: worst(safe, [r.page, r.surface]) }
  }
  return {
    brand: input.brand,
    primary,
    colors,
    pairs,
    counts,
    safe: brand.map((color) => ({ color, onLight: version(color.hex, light, "darker"), onDark: version(color.hex, dark, "lighter") })),
    light,
    dark,
    checks: { light: roleChecks(light), dark: roleChecks(dark) },
    lookAlikes: findLookAlikes(brand),
  }
}

/** Every other kit color on this background, best first. */
export function partnersFor(kit: BrandKit, background: KitColor): { color: KitColor; ratio: number; use: PairUse }[] {
  return kit.colors
    .filter((c) => c !== background)
    .map((color) => {
      const ratio = ratioOf(color.hex, background.hex)
      return { color, ratio, use: pairUse(ratio) }
    })
    .sort((a, b) => b.ratio - a.ratio)
}
