// Step 6: independent cross-check of the Poppler/qpdf results with pdf.js.
//
// Usage: node crosscheck.mjs <work-dir> [n=150]
// Draws a seeded random sample of analysed files and re-reads tagging (MarkInfo
// Marked plus a structure tree), document language and title with pdf.js, the
// engine behind the free checker on /compliance/title-ii. Writes crosscheck.json
// and prints the agreement rate for each field.
import fs from "node:fs"
import path from "node:path"
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs"

const work = process.argv[2]
const n = Number(process.argv[3] ?? 150)
const rows = JSON.parse(fs.readFileSync(path.join(work, "results.json"), "utf8")).filter((r) => r.readable)

// Mulberry32, seeded, so the sample can be rebuilt.
let seed = 20261128
const rand = () => {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pool = [...rows]
const picked = []
while (picked.length < Math.min(n, pool.length)) picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0])

const out = []
for (const r of picked) {
  const file = path.join(work, "pdfs", r.entity, `${String(r.k).padStart(2, "0")}.pdf`)
  try {
    const doc = await getDocument({ data: new Uint8Array(fs.readFileSync(file)), isEvalSupported: false, disableFontFace: true, verbosity: 0 }).promise
    const mark = await doc.getMarkInfo().catch(() => null)
    const page = await doc.getPage(1)
    const tree = await page.getStructTree().catch(() => null)
    const meta = await doc.getMetadata().catch(() => null)
    const lang = (meta?.info?.Language ?? "").trim()
    const title = String(meta?.info?.Title ?? meta?.metadata?.get?.("dc:title") ?? "").trim()
    const pdfjsTagged = Boolean(mark?.Marked) && Boolean(tree && tree.children && tree.children.length)
    out.push({
      entity: r.entity,
      k: r.k,
      tagged: [r.tagged, pdfjsTagged],
      lang: [Boolean(r.lang), Boolean(lang)],
      title: [Boolean(r.title.trim()), Boolean(title)],
    })
    await doc.destroy()
  } catch (e) {
    out.push({ entity: r.entity, k: r.k, error: String(e).slice(0, 120) })
  }
}
fs.writeFileSync(path.join(work, "crosscheck.json"), JSON.stringify(out, null, 1))
const ok = out.filter((o) => !o.error)
for (const f of ["tagged", "lang", "title"]) {
  const agree = ok.filter((o) => o[f][0] === o[f][1]).length
  const dis = ok.filter((o) => o[f][0] !== o[f][1]).map((o) => `${o.entity}/${o.k}:${o[f]}`)
  console.log(`${f}: ${agree}/${ok.length} agree`, dis.slice(0, 10).join(" "))
}
console.log("errors", out.length - ok.length)
