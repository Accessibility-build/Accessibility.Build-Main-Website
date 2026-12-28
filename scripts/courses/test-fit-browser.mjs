// Does every lesson fit the room it has? In real Chrome, at eight window widths, three text sizes and both
// spacings: no text leaves its card or is cut off by it, no value is wider than its field, and nothing scrolls sideways.
// The window alone says little: with the outline open and the text at 150%, a tool on a 1280 px laptop has 354 px.
//
// Same server as test-display-browser.mjs:
//   COURSE_DISPLAY_FIXTURE=1 npx next dev -p 3200
//   DISPLAY_BASE_URL=http://localhost:3200 npm run test:fit
import puppeteer from "puppeteer"

const BASE = (process.env.DISPLAY_BASE_URL || "http://localhost:3200").replace(/\/$/, "")
const SLUG = process.env.DISPLAY_COURSE || "accessible-design"
const root = `${BASE}/courses/${SLUG}/learn/display-fixture`
const widths = [320, 768, 1024, 1280, 1366, 1440, 1600, 1920]
const settings = ["100", "130", "150"].flatMap((size) => ["default", "wide"].map((spacing) => ({ size, spacing })))

/** Runs in the page: what does not fit at this setting. */
async function measure({ size, spacing }) {
  const html = document.documentElement
  if (size === "100") html.removeAttribute("data-course-text"); else html.setAttribute("data-course-text", size)
  if (spacing === "wide") html.setAttribute("data-course-spacing", "wide"); else html.removeAttribute("data-course-spacing")
  await new Promise((done) => setTimeout(done, 250)) // previews that measure themselves catch up
  const found = []
  if (html.scrollWidth > html.clientWidth) found.push(`the page scrolls sideways by ${html.scrollWidth - html.clientWidth} px`)
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const text = walker.currentNode, parent = text.parentElement
    // A sample with its own spacing (data-own-spacing) shows text that is cut off on purpose, and scaled previews are pictures.
    if (!text.data.trim() || !parent || parent.closest("svg,script,style,.sr-only,option,[hidden],noscript,nextjs-portal,[data-own-spacing],[role=img]")) continue
    if (getComputedStyle(parent).visibility === "hidden") continue
    const range = document.createRange()
    range.selectNodeContents(text)
    const right = Math.max(...[...range.getClientRects()].filter((r) => r.width > 1).map((r) => r.right), -Infinity)
    for (let box = parent; right > 0 && box && box !== document.body; box = box.parentElement) {
      const style = getComputedStyle(box), edge = box.getBoundingClientRect()
      if (/auto|scroll/.test(style.overflowX)) break
      const card = /hidden|clip/.test(style.overflowX) || parseFloat(style.borderRightWidth) > 0 || (style.display !== "inline" && style.backgroundColor !== "rgba(0, 0, 0, 0)")
      if (card && edge.width > 2 && right > edge.right + 1.5) { found.push(`"${text.data.trim().slice(0, 50)}" leaves its box`); break }
    }
  }
  // At 320 px a native select cannot always show its whole value; its list does. A web address scrolls in its field.
  if (innerWidth > 320) {
    const pen = document.createElement("canvas").getContext("2d")
    for (const field of document.querySelectorAll("input:not([type=checkbox],[type=radio],[type=range],[type=color]),select")) {
      const value = field.tagName === "SELECT" ? field.selectedOptions[0]?.textContent ?? "" : field.value
      if (!value || /^https?:/.test(value) || !field.getBoundingClientRect().width) continue
      const style = getComputedStyle(field)
      pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      const needs = pen.measureText(value).width + (parseFloat(style.letterSpacing) || 0) * value.length
      if (needs > field.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) + 1) found.push(`the field with "${value.slice(0, 40)}" is too narrow for it`)
    }
  }
  return found
}

const launch = () => puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-first-run", "--disable-extensions"] })
const problems = new Map()
let views = 0
async function check(browser, key) {
  const page = await browser.newPage()
  page.setDefaultTimeout(60_000)
  try {
    await page.setViewport({ width: 1280, height: 900 })
    await page.goto(`${root}/${key}`, { waitUntil: "load" })
    await new Promise((done) => setTimeout(done, 900))
    await page.evaluate(() => {
      document.querySelectorAll("details").forEach((d) => { d.open = true })
      document.querySelectorAll("button").forEach((b) => { if (/^Check my/.test(b.textContent.trim())) b.click() })
    })
    for (const width of widths) {
      await page.setViewport({ width, height: 900 })
      for (const setting of settings) {
        views++
        for (const what of await page.evaluate(measure, setting)) {
          const at = problems.get(`${key}: ${what}`) ?? []
          problems.set(`${key}: ${what}`, [...at, `${width} px ${setting.size}%${setting.spacing === "wide" ? " wide" : ""}`])
        }
      }
    }
  } finally { await page.close() }
}
const browser = await launch()
const first = await browser.newPage()
const response = await first.goto(`${root}/overview`, { waitUntil: "load", timeout: 120_000 })
if (!response?.ok()) { console.error(`${root}/overview answered ${response?.status()}. Is the server running with COURSE_DISPLAY_FIXTURE=1?`); process.exit(2) }
const lessons = await first.$$eval(`a[href*="/courses/${SLUG}/learn/chapters/"]`, (links) => [...new Set(links.map((a) => a.getAttribute("href").split("/chapters/")[1].split(/[?#]/)[0]))])
await browser.close()
const wait = ["overview", ...lessons]
const total = wait.length
// A browser each: Chrome slows down pages in tabs that are not in front.
await Promise.all(Array.from({ length: 5 }, async () => {
  const own = await launch()
  try { while (wait.length) await check(own, wait.shift()) } finally { await own.close() }
}))
for (const [what, at] of problems) console.error(`FAILED ${what} (${at.slice(0, 4).join(", ")}${at.length > 4 ? ` and ${at.length - 4} more` : ""})`)
if (total < 10) { console.error(`Only ${total} pages were found.`); process.exit(1) }
if (problems.size) process.exit(1)
console.log(`Everything fits: ${total} pages, ${views} views.`)
process.exit(0) // A closed browser can leave a pipe open, and the test would never end.
