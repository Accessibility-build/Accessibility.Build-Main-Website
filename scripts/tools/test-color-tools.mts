// Checks for the colour tools: contrast checker suggestions and display, colour input parsing,
// and the palette generator. Pure logic only: no browser, no network, no database.
//
// Run:  npx tsx --tsconfig tsconfig.json scripts/tools/test-color-tools.mts
// Exits 1 on the first failure.
//
// Every assertion compares primitives (strings, numbers, booleans). Never pass objects or
// arrays to assert: a failed deep comparison of a large structure can use a great deal of memory.

import assert from "node:assert/strict"

import { apcaContrast } from "@/lib/color/apca"
import {
  apcaResult,
  formatLc,
  formatMeasured,
  formatRatio,
  metLabel,
  targetsFor,
  truncateTo,
  wcagResult,
} from "@/lib/color/contrast-result"
import {
  buildRecommendations,
  greyAtLimit,
  greyForRatio,
  linearToSrgb,
  luminanceForRatio,
  measureContrast,
  readyMadePairs,
  suggestForTarget,
} from "@/lib/color/contrast-suggest"
import {
  COLOR_HARMONIES,
  generateHarmonyPalette,
  generateShades,
  hexToHsl,
  hslToHex,
  paletteShades,
  shadeLightnesses,
  type ColorHarmony,
  type HarmonyPalette,
} from "@/lib/color/harmony-palette"
import { compositeOver, hexToOklch } from "@/lib/color/oklch"
import { normalizeHexInput, parseColorInput } from "@/lib/color/parse-input"

/* ───────────────────────────────────────────────────────────────────────── helpers */

const HEX6 = /^#[0-9a-f]{6}$/

/** Deterministic random numbers, so a failure can be reproduced. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function randomHex(random: () => number): string {
  return `#${Math.floor(random() * 0x1000000)
    .toString(16)
    .padStart(6, "0")}`
}

/**
 * WCAG 2 relative luminance and contrast ratio written out again here, straight from the
 * definition, so the suggestions are not marked by the code that produced them.
 */
function luminance(hex: string): number {
  const channel = (start: number) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

function ratio(a: string, b: string): number {
  const la = luminance(a)
  const lb = luminance(b)
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/** Smallest angle between two hues, in degrees. */
function hueDistance(a: number, b: number): number {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

let checks = 0
function check(condition: boolean, message: string): void {
  checks++
  assert.ok(condition, message)
}
function same(actual: string | number | boolean | null, expected: string | number | boolean | null, message: string): void {
  checks++
  assert.strictEqual(actual, expected, message)
}

const sections: string[] = []
function section(name: string, run: () => void): void {
  const before = checks
  run()
  sections.push(`ok  ${name} (${checks - before} checks)`)
}

/* ───────────────────────────────────────────── 1. suggestions meet their target */

const WCAG_TARGETS_TESTED = [3, 4.5, 7]
const PAIRS = 300

section("suggestions meet the stated WCAG target", () => {
  const random = mulberry32(20261213)
  let offered = 0
  let hueKept = 0
  let worstHueDrift = 0

  for (let i = 0; i < PAIRS; i++) {
    const fg = randomHex(random)
    const bg = randomHex(random)

    for (const target of WCAG_TARGETS_TESTED) {
      for (const side of ["fg", "bg"] as const) {
        const label = `${fg} on ${bg}, target ${target}, changing ${side}`
        const suggestions = suggestForTarget({ fg, bg, target, side })
        const moving = side === "fg" ? fg : bg
        const fixed = side === "fg" ? bg : fg

        if (ratio(fg, bg) >= target) {
          same(suggestions.length, 0, `${label}: a passing pair needs no fix`)
          continue
        }

        // When nothing is offered, nothing can work: black and white both miss the target.
        if (suggestions.length === 0) {
          check(
            ratio("#000000", fixed) < target && ratio("#ffffff", fixed) < target,
            `${label}: no suggestion although black or white would pass`
          )
          continue
        }
        check(suggestions.length <= 2, `${label}: at most one darker and one lighter fix`)

        for (const suggestion of suggestions) {
          offered++
          check(HEX6.test(suggestion.fg) && HEX6.test(suggestion.bg), `${label}: not a hex pair`)
          const measured = ratio(suggestion.fg, suggestion.bg)
          check(
            measured >= target,
            `${label}: ${suggestion.fg} on ${suggestion.bg} measures ${measured}, below ${target}`
          )
          check(Math.abs(suggestion.value - measured) < 1e-9, `${label}: reported value differs from the measurement`)
          same(suggestion.target, target, `${label}: target not carried through`)
          same(side === "fg" ? suggestion.bg : suggestion.fg, fixed, `${label}: the other colour was changed`)

          // The hue of the colour being changed is kept wherever it still has a hue.
          const before = hexToOklch(moving)
          const after = hexToOklch(side === "fg" ? suggestion.fg : suggestion.bg)
          if (suggestion.kind === "hue" && before.c > 0.05 && after.c > 0.05) {
            const drift = hueDistance(before.h, after.h)
            worstHueDrift = Math.max(worstHueDrift, drift)
            hueKept++
            // 8-bit rounding moves the hue a little (under 2 degrees in this sample).
            check(drift < 4, `${label}: hue moved ${drift.toFixed(1)} degrees`)
          }
          if (suggestion.kind === "grey") {
            check(before.c < 0.01, `${label}: grey offered for a colour that has a hue`)
          }
        }

        // Nearest first.
        if (suggestions.length === 2) {
          const distance = (hex: string) => Math.abs(hexToOklch(hex).l - hexToOklch(moving).l)
          const first = distance(side === "fg" ? suggestions[0].fg : suggestions[0].bg)
          const second = distance(side === "fg" ? suggestions[1].fg : suggestions[1].bg)
          check(first <= second, `${label}: suggestions are not ordered nearest first`)
        }
      }
    }
  }

  check(PAIRS >= 200, "fewer than 200 random pairs were tested")
  check(offered > 1000, `only ${offered} suggestions were produced, the sample is too thin`)
  check(hueKept > 500, `only ${hueKept} hue-preserving suggestions were checked`)
  sections.push(
    `    ${PAIRS} random pairs, ${offered} suggestions, worst hue drift ${worstHueDrift.toFixed(2)} degrees`
  )
})

section("recommendation rows meet the target they state", () => {
  const random = mulberry32(7)
  for (let i = 0; i < 200; i++) {
    const fg = randomHex(random)
    const bg = randomHex(random)
    for (const textSize of ["normal", "large"] as const) {
      const { primary, enhanced } = targetsFor("wcag", textSize)
      const rows = buildRecommendations({ fg, bg, textSize })
      const ids = new Set(rows.map((row) => row.id))
      same(ids.size, rows.length, `${fg} on ${bg}: duplicate row ids`)
      for (const row of rows) {
        const measured = ratio(row.fg, row.bg)
        const label = `${fg} on ${bg} (${textSize}) row "${row.title}" ${row.fg} on ${row.bg}`
        check(measured >= row.target, `${label}: measures ${measured}, below its target ${row.target}`)
        check(measured >= primary, `${label}: listed although it misses ${primary}:1`)
        same(row.meetsEnhanced, measured >= enhanced, `${label}: wrong AAA flag`)
        check(row.title.includes(`${row.target}:1`) || row.group === "alternative", `${label}: title does not state its target`)
        if (row.group === "keep-background") same(row.bg, bg, `${label}: background changed`)
        if (row.group === "keep-foreground") same(row.fg, fg, `${label}: text colour changed`)
      }

      // APCA rows are held to the APCA targets with the same rule.
      const apcaTargets = targetsFor("apca", textSize)
      for (const row of buildRecommendations({ fg, bg, textSize, metric: "apca" })) {
        const lc = Math.abs(apcaContrast(row.fg, row.bg))
        check(lc >= row.target, `${fg} on ${bg} APCA row "${row.title}": Lc ${lc} is below ${row.target}`)
        check(lc >= apcaTargets.primary, `${fg} on ${bg} APCA row "${row.title}": below the primary target`)
      }
    }
  }
})

/* ─────────────────────────────────────────────────────── 2. the grey on white case */

section("greys at the limit, including #595959 for 7:1 on white", () => {
  same(greyForRatio("#ffffff", 7, "darker"), "#595959", "7:1 grey on white")
  same(greyForRatio("#ffffff", 4.5, "darker"), "#767676", "4.5:1 grey on white")
  same(greyForRatio("#ffffff", 3, "darker"), "#949494", "3:1 grey on white")
  same(greyForRatio("#000000", 4.5, "lighter"), "#757575", "4.5:1 grey on black")
  same(greyForRatio("#ffffff", 7, "lighter"), null, "nothing is lighter than white")
  same(greyForRatio("#777777", 7, "darker"), null, "7:1 is out of reach below #777777")

  check(ratio("#595959", "#ffffff") >= 7, "#595959 on white must reach 7:1")
  check(ratio("#5a5a5a", "#ffffff") < 7, "#5a5a5a is one step too light for 7:1")
  // The grey the tool used to offer as "AAA".
  check(ratio("#737373", "#ffffff") < 4.75, "#737373 on white is about 4.74:1, nowhere near 7:1")

  // The closed form itself: 7:1 on white needs luminance 0.1, which is sRGB 89.04 of 255.
  const needed = luminanceForRatio(1, 7, "darker")
  check(needed !== null && Math.abs(needed - 0.1) < 1e-12, "luminance for 7:1 on white is 0.1")
  check(Math.abs(linearToSrgb(0.1) * 255 - 89.04) < 0.01, "inverse sRGB transfer of 0.1")
  check(Math.abs(linearToSrgb(0.002) - 0.002 * 12.92) < 1e-12, "linear segment multiplies by 12.92")
  same(linearToSrgb(0), 0, "black stays black")
  check(Math.abs(linearToSrgb(1) - 1) < 1e-12, "white stays white")

  // Round trip against the forward step for every 8-bit value.
  for (let value = 0; value <= 255; value++) {
    const hex = `#${value.toString(16).padStart(2, "0").repeat(3)}`
    check(Math.round(linearToSrgb(luminance(hex)) * 255) === value, `inverse transfer does not round trip at ${value}`)
  }

  // What the checker lists for its default colours.
  const rows = buildRecommendations({ fg: "#000000", bg: "#ffffff", textSize: "normal" })
  const sevenToOne = rows.find((row) => row.group === "keep-background" && row.target === 7)
  same(sevenToOne?.fg ?? null, "#595959", "default view lists #595959 as the 7:1 grey")
  check(!rows.some((row) => row.fg === "#737373"), "the old wrong grey is gone")

  const limit = greyAtLimit({ fg: "#3b82f6", bg: "#ffffff", target: 7, side: "fg" })
  same(limit?.fg ?? null, "#595959", "greyAtLimit agrees")

  // Ready-made pairs are measured, not trusted.
  const ready = readyMadePairs("wcag", 4.5)
  check(ready.length >= 6, `only ${ready.length} ready-made pairs pass 4.5:1`)
  for (const pair of ready) {
    check(ratio(pair.fg, pair.bg) >= 4.5, `ready-made pair ${pair.title} fails 4.5:1`)
  }
  check(ratio("#dc2626", "#fef2f2") < 4.5, "the red pair the button used to offer fails 4.5:1")
  check(!ready.some((pair) => pair.fg === "#dc2626" && pair.bg === "#fef2f2"), "failing red pair is not offered")
  same(measureContrast("#000000", "#ffffff"), 21, "black on white is 21:1")
})

/* ──────────────────────────────────────────────────────── 3. display truncation */

section("ratios are truncated for display and judged unrounded", () => {
  const nearMiss = wcagResult(4.4996, "normal")
  same(nearMiss.display, "4.49", "4.4996 is shown as 4.49")
  same(nearMiss.aa, false, "4.4996 fails AA for normal text")
  same(metLabel(nearMiss.aa), "Not met", "4.4996 reads Not met")
  same(nearMiss.nonText, true, "4.4996 passes 3:1 non-text contrast")
  same(wcagResult(4.4996, "large").aa, true, "4.4996 passes AA for large text")

  same(formatRatio(4.5), "4.50", "4.5")
  same(wcagResult(4.5, "normal").aa, true, "exactly 4.5 passes")
  same(formatRatio(6.9999), "6.99", "6.9999")
  same(wcagResult(6.9999, "normal").aaa, false, "6.9999 fails AAA")
  same(metLabel(wcagResult(7, "normal").aaa), "Met", "7 passes AAA")
  same(formatRatio(7.0047), "7.00", "7.0047")
  same(formatRatio(21), "21.00", "21")
  same(formatRatio(1), "1.00", "1")
  same(formatRatio(4.35), "4.35", "binary noise in 4.35 * 100 does not lose a cent")
  same(formatRatio(2.9999), "2.99", "2.9999")
  same(wcagResult(2.9999, "normal").nonText, false, "2.9999 fails non-text contrast")
  same(truncateTo(Number.NaN, 2), 0, "NaN never reaches the screen")

  same(formatLc(-59.96), "59.9", "APCA is unsigned and truncated")
  same(apcaResult(59.96, "normal").primary, false, "Lc 59.96 misses the Lc 60 target")
  same(apcaResult(-75.01, "normal").enhanced, true, "Lc -75.01 meets the Lc 75 target")
  same(formatMeasured("wcag", 7.0047), "7.00:1", "measured WCAG label")
  same(formatMeasured("apca", 75.21), "Lc 75.2", "measured APCA label")

  // No rounding up anywhere near a threshold.
  for (const threshold of [3, 4.5, 7]) {
    for (let step = 1; step <= 200; step++) {
      const value = threshold - step * 0.00005
      check(Number.parseFloat(formatRatio(value)) < threshold, `${value} is displayed as ${formatRatio(value)}`)
      check(Number.parseFloat(formatRatio(value)) <= value, `${value} is displayed above itself`)
    }
  }
})

/* ───────────────────────────────────────────────────────── 4. input normalisation */

section("colour input is normalised or rejected", () => {
  // [typed, hex, alpha]
  const accepted: [string, string, number][] = [
    ["1a73e8", "#1a73e8", 1],
    ["#1a73e8", "#1a73e8", 1],
    ["#1A73E8", "#1a73e8", 1],
    ["  #1a73e8  ", "#1a73e8", 1],
    ["#fff", "#ffffff", 1],
    ["FFF", "#ffffff", 1],
    ["000", "#000000", 1],
    ["#1a73e880", "#1a73e8", 128 / 255],
    ["1a73e8ff", "#1a73e8", 1],
    ["#f008", "#ff0000", 136 / 255],
    ["rgb(26, 115, 232)", "#1a73e8", 1],
    ["RGB(26,115,232)", "#1a73e8", 1],
    ["rgb(26 115 232)", "#1a73e8", 1],
    ["rgba(26, 115, 232, 0.5)", "#1a73e8", 0.5],
    ["rgb(26 115 232 / 50%)", "#1a73e8", 0.5],
    ["rgb(100% 0% 0%)", "#ff0000", 1],
    ["rgb(300, -5, 127.6)", "#ff0080", 1],
    ["hsl(0, 100%, 50%)", "#ff0000", 1],
    ["hsl(120deg 100% 25%)", "#008000", 1],
    ["hsl(240 100% 50% / 0.25)", "#0000ff", 0.25],
    ["hsla(0, 0%, 100%, 1)", "#ffffff", 1],
    ["hsl(0.5turn 100% 50%)", "#00ffff", 1],
    ["hsl(-120, 100%, 50%)", "#0000ff", 1],
  ]
  for (const [typed, hex, alpha] of accepted) {
    const parsed = parseColorInput(typed)
    same(parsed.ok, true, `"${typed}" should be accepted`)
    if (parsed.ok) {
      same(parsed.hex, hex, `"${typed}" hex`)
      check(Math.abs(parsed.alpha - alpha) < 1e-9, `"${typed}" alpha is ${parsed.alpha}, expected ${alpha}`)
    }
  }

  const rejected = [
    "#",
    "#1",
    "#12",
    "#12345",
    "#1234567",
    "1a73e8ff00",
    "#gggggg",
    "blue",
    "transparent",
    "rgb(1,2)",
    "rgb(1 2 3 4)",
    "rgb(a, b, c)",
    "rgb(1, 2, 3",
    "rgb()",
    "hsl(120)",
    "hsl(120, 50, )",
    "hsl(red, 50%, 50%)",
    "#fff #000",
    "NaN",
  ]
  for (const typed of rejected) {
    const parsed = parseColorInput(typed)
    same(parsed.ok, false, `"${typed}" should be rejected`)
    if (!parsed.ok) same(parsed.reason, "invalid", `"${typed}" reason`)
  }
  for (const typed of ["", "   "]) {
    const parsed = parseColorInput(typed)
    same(parsed.ok, false, "an empty field is not a colour")
    if (!parsed.ok) same(parsed.reason, "empty", "an empty field is empty, not invalid")
  }

  // The palette generator takes opaque hex only.
  const hexOnly: [string, string | null][] = [
    ["3b82f6", "#3b82f6"],
    ["#3B82F6", "#3b82f6"],
    ["#fff", "#ffffff"],
    ["fff", "#ffffff"],
    [" #3b82f6 ", "#3b82f6"],
    ["blue", null],
    ["", null],
    ["#fff8", null],
    ["#3b82f6ff", null],
    ["rgb(59, 130, 246)", null],
    ["#3b82f", null],
    ["#ggg", null],
  ]
  for (const [typed, expected] of hexOnly) {
    same(normalizeHexInput(typed), expected, `normalizeHexInput("${typed}")`)
  }

  // A translucent foreground is flattened onto the background before it is measured.
  const half = parseColorInput("#00000080")
  check(half.ok && Math.abs(half.alpha - 128 / 255) < 1e-9, "50% black parses")
  if (half.ok) {
    const flat = compositeOver(half.hex, half.alpha, "#ffffff")
    same(flat, "#7f7f7f", "50% black over white")
    check(ratio(flat, "#ffffff") < ratio("#000000", "#ffffff"), "the blend has less contrast than solid black")
  }
})

/* ─────────────────────────────────────────────────────────── 5 to 7. the palette */

function groupsOf(palette: HarmonyPalette) {
  return [
    ["primary", palette.primary],
    ["secondary", palette.secondary],
    ["accent", palette.accent],
    ["neutral", palette.neutral],
  ] as const
}

function checkPalette(palette: HarmonyPalette, label: string): void {
  for (const [name, shades] of groupsOf(palette)) {
    same(shades.length, 5, `${label} ${name}: five shades`)
    same(new Set(shades.map((shade) => shade.hex)).size, 5, `${label} ${name}: duplicate shades ${shades.map((shade) => shade.hex).join(" ")}`)
    same(shades.filter((shade) => shade.role === "base").length, 1, `${label} ${name}: exactly one base shade`)
    for (let i = 0; i < shades.length; i++) {
      const shade = shades[i]
      check(HEX6.test(shade.hex), `${label} ${name}: "${shade.hex}" is not a hex colour`)
      check(
        [shade.hsl.h, shade.hsl.s, shade.hsl.l, shade.rgb.r, shade.rgb.g, shade.rgb.b].every(Number.isFinite),
        `${label} ${name}: a number is not finite`
      )
      check(!shade.name.includes("undefined") && !shade.name.includes("NaN"), `${label} ${name}: bad name "${shade.name}"`)
      if (i > 0) {
        check(luminance(shades[i - 1].hex) < luminance(shade.hex), `${label} ${name}: shades are not ordered dark to light`)
      }
    }
  }
  check(!JSON.stringify(palette).includes("NaN"), `${label}: NaN in the palette`)
}

section("the base colour is kept exactly, for 500 random colours", () => {
  const random = mulberry32(1368)
  for (let i = 0; i < 500; i++) {
    const base = randomHex(random)
    const harmony: ColorHarmony = COLOR_HARMONIES[i % COLOR_HARMONIES.length]
    const palette = generateHarmonyPalette(base, harmony)
    check(palette !== null, `${base} ${harmony}: no palette`)
    if (!palette) continue
    same(palette.base, base, `${base} ${harmony}: base changed`)
    same(palette.primary.find((shade) => shade.role === "base")?.hex ?? null, base, `${base} ${harmony}: base swatch differs from the entered colour`)
    same(palette.harmony, harmony, `${base}: harmony changed`)
    checkPalette(palette, `${base} ${harmony}`)
  }

  // The example from the audit: #3b82f6 used to come back as #3c83f6.
  const audited = generateHarmonyPalette("#3b82f6", "complementary")
  check(audited !== null && audited.primary.some((shade) => shade.hex === "#3b82f6"), "#3b82f6 is in its own palette")
  check(audited !== null && !audited.primary.some((shade) => shade.hex === "#3c83f6"), "#3c83f6 is not")

  // Bare and 3-digit hex mean the same colour as the full form.
  same(
    JSON.stringify(generateHarmonyPalette("3b82f6", "triadic")),
    JSON.stringify(generateHarmonyPalette("#3B82F6", "triadic")),
    "3b82f6 and #3B82F6 give the same palette"
  )
  same(
    JSON.stringify(generateHarmonyPalette("#fff", "analogous")),
    JSON.stringify(generateHarmonyPalette("#ffffff", "analogous")),
    "#fff and #ffffff give the same palette"
  )
})

section("shades are never duplicated, at any lightness", () => {
  // Every grey, then every lightness for a spread of hues and saturations, for every harmony.
  const bases: string[] = []
  for (let value = 0; value <= 255; value++) bases.push(`#${value.toString(16).padStart(2, "0").repeat(3)}`)
  for (const hue of [0, 45, 60, 120, 217, 300]) {
    for (const saturation of [5, 50, 100]) {
      for (let lightness = 0; lightness <= 100; lightness += 1) bases.push(hslToHex(hue, saturation, lightness))
    }
  }
  bases.push("#000000", "#ffffff", "#000001", "#fffffe", "#ffff00", "#00ffff", "#fde68a", "#0a0a0a", "#f5f5f5")

  let tested = 0
  for (const base of bases) {
    for (const harmony of COLOR_HARMONIES) {
      const palette = generateHarmonyPalette(base, harmony)
      check(palette !== null, `${base} ${harmony}: no palette`)
      if (!palette) continue
      same(palette.primary.find((shade) => shade.role === "base")?.hex ?? null, base, `${base} ${harmony}: base lost`)
      checkPalette(palette, `${base} ${harmony}`)
      tested++
    }
  }
  check(tested > 10000, `only ${tested} palettes tested`)

  // The lightness ladder itself: strictly increasing, the base lightness untouched.
  for (let lightness = 0; lightness <= 100; lightness += 0.5) {
    const { values, baseIndex } = shadeLightnesses(lightness)
    same(values.length, 5, `lightness ${lightness}: five values`)
    same(values[baseIndex], lightness, `lightness ${lightness}: base moved`)
    for (let i = 1; i < values.length; i++) {
      check(values[i] - values[i - 1] >= 5 - 1e-9, `lightness ${lightness}: steps ${values.join(", ")} are closer than 5 points`)
    }
    check(values[0] >= 0 && values[4] <= 100, `lightness ${lightness}: out of range`)
  }

  // A light base used to be clamped into two identical swatches.
  same(new Set(generateShades("#fde68a").map((shade) => shade.hex)).size, 5, "#fde68a has five different shades")
  check(Math.abs(hexToHsl("#3b82f6").l - 59.8) < 0.1, "HSL is not rounded to whole numbers")
})

section("bad input never produces a NaN swatch", () => {
  const bad = ["blue", "", "   ", "#", "#12", "#gggggg", "rgb(59, 130, 246)", "#fff8", "#3b82f6ff", "NaN", "undefined", "#NaNNaNNaN"]
  for (const typed of bad) {
    for (const harmony of COLOR_HARMONIES) {
      same(generateHarmonyPalette(typed, harmony) === null, true, `"${typed}" must not produce a palette`)
    }
  }
  same(generateHarmonyPalette("#3b82f6", "rainbow" as ColorHarmony) === null, true, "an unknown harmony is refused")

  for (const typed of ["#fff", "FFF", "3b82f6", "#000", "#3B82F6"]) {
    for (const harmony of COLOR_HARMONIES) {
      const palette = generateHarmonyPalette(typed, harmony)
      check(palette !== null, `"${typed}" ${harmony}: should produce a palette`)
      if (!palette) continue
      checkPalette(palette, `"${typed}" ${harmony}`)
      for (const shade of paletteShades(palette)) {
        check(!shade.hex.includes("NaN"), `"${typed}" ${harmony}: ${shade.hex}`)
      }
    }
  }
})

for (const line of sections) console.log(line)
console.log(`all colour tool checks passed (${checks} assertions)`)
