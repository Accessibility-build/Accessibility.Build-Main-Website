/**
 * Draws sample kits into a folder, to look at and to check. No database, no account, no network.
 * Run: npx tsx --tsconfig tsconfig.json scripts/brand-kit/sample.mts <folder>
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import puppeteer from "puppeteer-core"
import { kitFiles, kitZip } from "../../lib/brand-kit/files"
import { guideHtml, guideTitle } from "../../lib/brand-kit/guide"
import { parseKitInput } from "../../lib/brand-kit/input"
import { buildKit } from "../../lib/brand-kit/kit"
import { printGuide } from "../../lib/brand-kit/pdf"

const out = path.resolve(process.argv[2] ?? "")
if (!process.argv[2]) throw new Error("Give the folder to write to")
const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if (!existsSync(chrome)) throw new Error("Set CHROME_PATH")

const BRANDS = {
  // An invented brand with a common problem: a bright orange that fails as text.
  northwind: { brand: "Harbor & Pine", colors: [["Pine", "#0f5c4d"], ["Marigold", "#f2a516"], ["Coral", "#f0705a"], ["Sea Mist", "#cfe5e1"], ["Deep Water", "#12263a"]] },
  // The fullest guide: eight colors with long names.
  full: { brand: "Metropolitan Museum of Everyday Design", colors: [["Institutional Red", "#e4002b"], ["Warm Orange", "#ff6a13"], ["Sunflower", "#ffc72c"], ["Leaf", "#43b02a"], ["Ocean", "#0085ca"], ["Ultraviolet", "#5f259f"], ["Slate", "#53565a"], ["Paper", "#f4f1ea"]] },
  // The smallest: one pale color.
  one: { brand: "Lumo", colors: [["Butter", "#ffe66d"]] },
}
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ["--force-color-profile=srgb"] })
mkdirSync(out, { recursive: true })
for (const [id, b] of Object.entries(BRANDS)) {
  const parsed = parseKitInput({ brand: b.brand, colors: b.colors.map(([name, hex]) => ({ name, hex })) })
  if (!parsed.ok) throw new Error(parsed.error)
  const kit = buildKit(parsed.input)
  const made = new Date()
  const pdf = await printGuide(browser as never, guideHtml(kit, made), guideTitle(kit), made)
  writeFileSync(path.join(out, `${id}.pdf`), pdf)
  writeFileSync(path.join(out, `${id}.zip`), kitZip(kit, pdf, made))
  for (const [name, data] of Object.entries(kitFiles(kit, pdf, made))) {
    const file = path.join(out, id, name)
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, data)
  }
}
await browser.close()
console.log("wrote", out)
