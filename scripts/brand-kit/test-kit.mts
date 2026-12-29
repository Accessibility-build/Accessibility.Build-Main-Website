/**
 * The Accessible Brand Color Kit's engine: whatever colors a buyer brings, every pair the kit tells them to use passes.
 * No database, no network, no browser. Run: npx tsx --tsconfig tsconfig.json scripts/brand-kit/test-kit.mts
 */
import assert from "node:assert/strict"
import { deltaEOK } from "../../lib/color/distance"
import { parseKitInput } from "../../lib/brand-kit/input"
import { buildKit, CHART_COUNT, LARGE, ratioOf, seenApart, TEXT, pairUse, type BrandKit } from "../../lib/brand-kit/kit"

const kitOf = (brand: string, ...hexes: string[]): BrandKit => {
  const parsed = parseKitInput({ brand, colors: hexes.map((hex) => ({ hex })) })
  assert.ok(parsed.ok, `${hexes}: ${parsed.ok ? "" : parsed.error}`)
  return buildKit(parsed.input)
}

let closestChart = { d: 9, at: "" }
let closestHover = { d: 9, at: "" }
function check(kit: BrandKit, at: string) {
  for (const mode of ["light", "dark"] as const) {
    for (const c of kit.checks[mode]) assert.ok(c.ratio >= c.need, `${at}, ${mode}: ${c.what} is ${c.ratio.toFixed(3)} and needs ${c.need} (${c.fg} on ${c.bg})`)
    const r = kit[mode]
    assert.equal(r.charts.length, CHART_COUNT)
    for (let i = 0; i < CHART_COUNT; i++) for (let j = i + 1; j < CHART_COUNT; j++) {
      const d = seenApart(r.charts[i], r.charts[j])
      if (d < closestChart.d) closestChart = { d, at: `${at} ${mode} ${r.charts[i]} ${r.charts[j]}` }
    }
    const hover = deltaEOK(r.button, r.buttonHover)
    if (hover < closestHover.d) closestHover = { d: hover, at: `${at} ${mode} ${r.button} ${r.buttonHover}` }
  }
  for (const s of kit.safe) {
    for (const [v, r] of [[s.onLight, kit.light], [s.onDark, kit.dark]] as const) {
      assert.ok(ratioOf(v.hex, r.page) >= TEXT && ratioOf(v.hex, r.surface) >= TEXT, `${at}: ${s.color.hex} text version ${v.hex}`)
      assert.equal(v.same, v.hex === s.color.hex)
    }
  }
  for (const p of kit.pairs) assert.equal(p.use, pairUse(ratioOf(p.a.hex, p.b.hex)))
  assert.equal(kit.pairs.length, (kit.colors.length * (kit.colors.length - 1)) / 2)
  assert.equal(kit.counts.text + kit.counts.large + kit.counts.decoration, kit.pairs.length)
  assert.ok(kit.pairs.some((p) => p.use === "text"), `${at}: every kit has at least one pair for text`)
}

// Awkward single colors: black, white, greys, neon, the mid tones where neither label passes easily.
for (const hex of ["#000000", "#ffffff", "#777777", "#767676", "#808080", "#ffff00", "#00ff00", "#ff0000", "#0000ff", "#00ffff", "#ff00ff", "#fefefe", "#010101", "#e4002b", "#ff6600", "#0099cc", "#f5f5dc"]) check(kitOf("Edge", hex), hex)
// Every 17th step of the RGB cube, one color at a time.
for (let r = 0; r < 256; r += 51) for (let g = 0; g < 256; g += 51) for (let b = 0; b < 256; b += 51) {
  const hex = `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`
  check(kitOf("Cube", hex), hex)
}
// Random palettes of one to eight colors, the same ones on every run.
let seed = 20261229
const random = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32)
for (let n = 0; n < 400; n++) {
  const hexes = new Set<string>()
  const size = 1 + Math.floor(random() * 8)
  while (hexes.size < size) hexes.add(`#${Math.floor(random() * 0xffffff).toString(16).padStart(6, "0")}`)
  check(kitOf("Random", ...hexes), [...hexes].join(" "))
}
assert.ok(closestChart.d >= 0.06, `chart colors too close: ${closestChart.d} ${closestChart.at}`)
assert.ok(closestHover.d >= 0.03, `hover too close to rest: ${closestHover.d} ${closestHover.at}`)

// Thresholds use the exact ratio: 4.499 is not 4.5.
assert.equal(pairUse(4.4999), "large")
assert.equal(pairUse(TEXT), "text")
assert.equal(pairUse(2.9999), "decoration")
assert.equal(pairUse(LARGE), "large")

// A brand with its own white and dark text color gets nothing added; others get exactly what is missing.
assert.deepEqual(kitOf("Own", "#1d4ed8", "#ffffff", "#0f172a").colors.map((c) => c.source), ["brand", "brand", "brand"])
assert.deepEqual(kitOf("Bare", "#1d4ed8").colors.map((c) => c.id), ["brand-1", "white", "ink"])
// White or a text color listed first is not taken for the main color.
assert.equal(kitOf("Order", "#ffffff", "#0f172a", "#e4002b").primary.hex, "#e4002b")
// A brand color that already works is used exactly as given.
const blue = kitOf("Blue", "#1d4ed8")
assert.equal(blue.light.button, "#1d4ed8")
assert.ok(blue.light.buttonIsBrand && blue.safe[0].onLight.same)
// Red and green of a similar lightness are the classic look-alikes.
assert.ok(kitOf("Look", "#b45309", "#4d7c0f").lookAlikes.some((l) => l.type === "deuteranopia" || l.type === "protanopia"))

// Input rules.
const bad = (raw: unknown, field: unknown) => {
  const p = parseKitInput(raw)
  assert.ok(!p.ok, JSON.stringify(raw))
  assert.equal(p.field, field)
}
bad({}, "brand")
bad({ brand: "  ", colors: [{ hex: "#fff" }] }, "brand")
bad({ brand: "x".repeat(41), colors: [{ hex: "#fff" }] }, "brand")
bad({ brand: "株式会社", colors: [{ hex: "#fff" }] }, "brand")
bad({ brand: "<b>A</b>", colors: [{ hex: "#fff" }] }, "brand")
bad({ brand: "A", colors: [] }, "colors")
bad({ brand: "A", colors: Array.from({ length: 9 }, (_, i) => ({ hex: `#00000${i}` })) }, "colors")
bad({ brand: "A", colors: [{ hex: "#fff" }, { hex: "nope" }] }, 1)
bad({ brand: "A", colors: [{ hex: "#fff" }, { hex: "#ffffff" }] }, 1)
bad({ brand: "A", colors: [{ hex: "#1d4ed880" }] }, 0)
const named = parseKitInput({ brand: "Café & Söhne", colors: [{ name: "Blue", hex: "1D4ED8" }, { name: "blue", hex: "rgb(0, 0, 255)" }] })
assert.ok(named.ok)
assert.deepEqual(named.input.colors, [{ name: "Blue", hex: "#1d4ed8" }, { name: "blue 2", hex: "#0000ff" }])

console.log(`Brand kit engine: ok. Closest chart colors ${closestChart.d.toFixed(3)} (${closestChart.at}); smallest hover change ${closestHover.d.toFixed(3)} (${closestHover.at}).`)
