// Figma variables, as Figma's own "Import modes" reads them: one file per mode, in the Design Tokens format 2025.10
// (colors as sRGB components). A variable is made only for names that are in every file, so both modes hold the same ones.
import { STATUS_NAMES, type BrandKit, type Roles } from "./kit"

interface ColorToken {
  $type: "color"
  $value: { colorSpace: "srgb"; components: [number, number, number]; alpha: 1; hex: string }
}
type Group = { [name: string]: ColorToken | Group }

export function colorToken(hex: string): ColorToken {
  const part = (i: number) => Math.round((parseInt(hex.slice(i, i + 2), 16) / 255) * 1e5) / 1e5
  return { $type: "color", $value: { colorSpace: "srgb", components: [part(1), part(3), part(5)], alpha: 1, hex: hex.toUpperCase() } }
}

/** The format forbids a leading $ and any { } or dot in a name, and Figma reads / as a group. */
function tokenNames(names: string[]): string[] {
  const taken = new Set<string>()
  return names.map((name) => {
    const base = name.replace(/[.{}/\\$]/g, " ").replace(/\s+/g, " ").trim() || "Color"
    let unique = base
    for (let n = 2; taken.has(unique.toLowerCase()); n++) unique = `${base} ${n}`
    taken.add(unique.toLowerCase())
    return unique
  })
}

export function figmaMode(kit: BrandKit, mode: "light" | "dark"): Group {
  const r: Roles = kit[mode]
  const t = colorToken
  const names = tokenNames(kit.colors.map((c) => c.name))
  const nameOf = (id: string) => names[kit.colors.findIndex((c) => c.id === id)]
  return {
    Brand: Object.fromEntries(kit.colors.map((c, i) => [names[i], t(c.hex)])),
    "Brand as text": Object.fromEntries(kit.safe.map((s) => [nameOf(s.color.id), t(mode === "light" ? s.onLight.hex : s.onDark.hex)])),
    Background: { Page: t(r.page), Panel: t(r.surface) },
    Text: { Default: t(r.text), Secondary: t(r.textMuted) },
    Link: { Default: t(r.link), Hover: t(r.linkHover) },
    // Where a mode needs no outline, the outline takes the button's own color, so the name exists in both.
    Button: { Default: t(r.button), Hover: t(r.buttonHover), Pressed: t(r.buttonPressed), Label: t(r.buttonText), Outline: t(r.buttonEdge ?? r.button) },
    Border: { Field: t(r.controlBorder), Focus: t(r.focus), Divider: t(r.divider) },
    Status: Object.fromEntries(STATUS_NAMES.map((s) => [s[0].toUpperCase() + s.slice(1), { Text: t(r.status[s].text), Background: t(r.status[s].background) }])),
    Chart: Object.fromEntries(r.charts.map((c, i) => [String(i + 1), t(c)])),
  }
}
