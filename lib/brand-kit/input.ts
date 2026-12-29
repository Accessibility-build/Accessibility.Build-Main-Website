// What a buyer types in for an Accessible Brand Color Kit: one brand name and up to eight colors.
// Shared by the page, the API and the generator, so all three accept and refuse the same things.
import { describeHex } from "@/lib/color/names"
import { parseColorInput } from "@/lib/color/parse-input"

export const MAX_COLORS = 8
export const MAX_NAME = 40
/** Color names head narrow table columns in the guide. */
export const MAX_COLOR_NAME = 24

export interface BrandColorInput {
  name: string
  hex: string
}
export interface BrandKitInput {
  brand: string
  /** The first color is the main brand color: it colors the buttons and links in the guide. */
  colors: BrandColorInput[]
}
export type ParsedKitInput = { ok: true; input: BrandKitInput } | { ok: false; field: "brand" | "colors" | number; error: string }

const clean = (v: unknown) =>
  typeof v === "string"
    ? v
        .normalize("NFC")
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : ""

/** The guide's font covers Latin letters only; anything else would print as empty boxes. */
const PRINTABLE = /^[\p{Script=Latin}\p{Mn}0-9 .,:;!?&'’"“”()+\-–/#@%*_|·®™©°]*$/u

export function parseKitInput(raw: unknown): ParsedKitInput {
  const body = (raw && typeof raw === "object" ? raw : {}) as { brand?: unknown; colors?: unknown }
  const brand = clean(body.brand)
  if (!brand) return { ok: false, field: "brand", error: "Enter your brand name." }
  if (brand.length > MAX_NAME) return { ok: false, field: "brand", error: `Use ${MAX_NAME} characters or fewer for the brand name.` }
  if (!PRINTABLE.test(brand)) return { ok: false, field: "brand", error: "Write the brand name in Latin letters. The guide cannot print other scripts yet." }
  if (!Array.isArray(body.colors) || !body.colors.length) return { ok: false, field: "colors", error: "Add at least one brand color." }
  if (body.colors.length > MAX_COLORS) return { ok: false, field: "colors", error: `Use up to ${MAX_COLORS} colors.` }

  const colors: BrandColorInput[] = []
  const names = new Set<string>()
  for (const [i, entry] of body.colors.entries()) {
    const c = (entry && typeof entry === "object" ? entry : {}) as { name?: unknown; hex?: unknown }
    const parsed = parseColorInput(typeof c.hex === "string" ? c.hex.slice(0, 60) : "")
    if (!parsed.ok) return { ok: false, field: i, error: `Color ${i + 1}: enter a color code such as #1D4ED8.` }
    if (parsed.alpha < 1) return { ok: false, field: i, error: `Color ${i + 1}: use a solid color. Contrast cannot be measured on a see-through one.` }
    const hex = parsed.hex.toLowerCase()
    const twin = colors.findIndex((x) => x.hex === hex)
    if (twin >= 0) return { ok: false, field: i, error: `Color ${i + 1} is the same as color ${twin + 1}.` }
    const given = clean(c.name)
    if (given.length > MAX_COLOR_NAME) return { ok: false, field: i, error: `Color ${i + 1}: use ${MAX_COLOR_NAME} characters or fewer for the name.` }
    if (!PRINTABLE.test(given)) return { ok: false, field: i, error: `Color ${i + 1}: write the name in Latin letters.` }
    let name = given || describeHex(hex)
    // Two colors called "Blue" could not be told apart in the tables.
    for (let n = 2, base = name; names.has(name.toLowerCase()); n++) name = `${base} ${n}`
    names.add(name.toLowerCase())
    colors.push({ name, hex })
  }
  return { ok: true, input: { brand, colors } }
}
