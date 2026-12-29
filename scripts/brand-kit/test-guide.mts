/**
 * The PDF guide's pages in real Chrome: nothing is cut off or runs into the page number, no text is under the contrast
 * the guide itself asks for, and axe finds nothing. No database, no network.
 * Run: npx tsx --tsconfig tsconfig.json scripts/brand-kit/test-guide.mts
 */
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import puppeteer from "puppeteer-core"
import { guideHtml } from "../../lib/brand-kit/guide"
import { parseKitInput } from "../../lib/brand-kit/input"
import { buildKit } from "../../lib/brand-kit/kit"

const chrome = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
if (!existsSync(chrome)) throw new Error("Set CHROME_PATH")
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8")

const wide = "Commonwealth Museum of Modern Womenswear"
const long = "Supercalifragilisticexpialidocious"
const CASES: [string, [string, string][]][] = [
  ["Harbor & Pine", [["Pine", "#0f5c4d"], ["Marigold", "#f2a516"], ["Coral", "#f0705a"], ["Sea Mist", "#cfe5e1"], ["Deep Water", "#12263a"]]],
  // The longest names the form accepts, in the widest letters, with the most colors.
  [wide, ["#e4002b", "#ff6a13", "#ffc72c", "#43b02a", "#0085ca", "#5f259f", "#53565a", "#f4f1ea"].map((hex, i) => [i % 2 ? `Warm Womenswear Mahogany`.slice(0, 23) + i : long.slice(0, 23) + i, hex])],
  // Many look-alikes: the longest version of the color blindness page.
  ["Look-alikes", ["#b45309", "#4d7c0f", "#a16207", "#15803d", "#b91c1c", "#0f766e", "#9a3412", "#3f6212"].map((hex, i) => [`${long.slice(0, 23)}${i}`, hex])],
  ["Lumo", [["Butter", "#ffe66d"]]],
  ["Black", [["", "#000000"]]],
  ["White", [["", "#ffffff"]]],
  ["Grey", [["", "#777777"], ["", "#808080"]]],
  ["Neon", [["", "#00ff00"], ["", "#ffff00"], ["", "#ff00ff"]]],
]
const browser = await puppeteer.launch({ executablePath: chrome, headless: true })
const problems: string[] = []
try {
  await Promise.all(
    CASES.map(async ([brand, colors]) => {
      const parsed = parseKitInput({ brand, colors: colors.map(([name, hex]) => ({ name, hex })) })
      assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
      const page = await browser.newPage()
      await page.setViewport({ width: 1123, height: 794 })
      await page.setContent(guideHtml(buildKit(parsed.input), new Date("2026-12-29T12:00:00Z")), { waitUntil: "load" })
      const at = brand.slice(0, 14)
      const layout = await page.evaluate(() => {
        const out: string[] = []
        document.querySelectorAll<HTMLElement>(".page").forEach((p, i) => {
          const box = p.getBoundingClientRect()
          const foot = p.querySelector(".foot")?.getBoundingClientRect().top ?? box.bottom
          for (const el of p.querySelectorAll<HTMLElement>("*")) {
            if (el.closest(".foot,.cap,.bars")) continue
            const r = el.getBoundingClientRect()
            if (!r.width || !r.height) continue
            const name = `page ${i + 1} <${el.tagName.toLowerCase()} class="${el.getAttribute("class") ?? ""}"> ${(el.textContent ?? "").slice(0, 30)}`
            if (r.right > box.right - 40) out.push(`runs off the right: ${name}`)
            if (r.bottom > foot - 2 && !el.classList.contains("by")) out.push(`runs into the page number by ${Math.round(r.bottom - foot)}px: ${name}`)
          }
          // Text that is wider or taller than the box that holds it.
          for (const el of p.querySelectorAll<HTMLElement>("td,th,.sample,.box,.btn,.field,.ui,.mode,.cell,.msg,li")) {
            if (el.scrollWidth > el.clientWidth + 1) out.push(`text wider than its box: page ${i + 1} ${el.tagName} ${(el.textContent ?? "").slice(0, 30)}`)
            if (el.matches(".sample,.box,.cell,.ui") && el.scrollHeight > el.clientHeight + 1) out.push(`text taller than its box: page ${i + 1} ${el.className} ${(el.textContent ?? "").slice(0, 30)}`)
          }
        })
        // One line per kind and page: a table that is too tall reports all of its cells.
        const seen = new Set<string>()
        return out.filter((o) => {
          const key = o.replace(/ by \d+px/, "").split(" ").slice(0, 8).join(" ").split("<")[0]
          return seen.has(key) ? false : seen.add(key)
        })
      })
      problems.push(...layout.map((l) => `${at}: ${l}`))
      await page.evaluate(axe)
      // The matrix, the swatches and the simulations show weak pairs on purpose; they are hidden from screen readers and carry their ratio in words.
      const found = await page.evaluate(async () => {
        const r = await (window as unknown as { axe: { run: (c: unknown, o: unknown) => Promise<{ violations: { id: string; nodes: { target: unknown; failureSummary?: string }[] }[] }> } }).axe.run({ exclude: [[".aa"]] }, { resultTypes: ["violations"] })
        return r.violations.map((v) => `${v.id}: ${v.nodes.length}, ${String(v.nodes[0].target)} ${(v.nodes[0].failureSummary ?? "").replace(/\s+/g, " ").slice(0, 200)}`)
      })
      problems.push(...found.map((f) => `${at}: axe ${f}`))
      await page.close()
    })
  )
} finally {
  await browser.close()
}
if (problems.length) {
  console.error(problems.slice(0, 60).join("\n"))
  console.error(`${problems.length} problems`)
  process.exit(1)
}
console.log(`Brand kit guide: ok in ${CASES.length} brands.`)
