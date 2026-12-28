// Display settings in real Chrome, on every real lesson of a course.
//
// Needs a local server with the test page switched on (it is always a 404 on Vercel):
//   COURSE_DISPLAY_FIXTURE=1 npx next dev -p 3200
//   DISPLAY_BASE_URL=http://localhost:3200 node scripts/courses/test-display-browser.mjs
//
// For the course overview and every lesson, at desktop and phone width, it checks the default
// view and every setting at its strongest (largest text, wider spacing, more contrast, light and
// dark) for sideways scrolling and axe WCAG 2.2 AA violations. Each setting is also checked on
// its own on three pages. It then drives the dialog with a real keyboard and mouse, reloads to
// check persistence, and confirms nothing applies to public pages.
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import puppeteer from "puppeteer"

const require = createRequire(import.meta.url)
const BASE = (process.env.DISPLAY_BASE_URL || "http://localhost:3200").replace(/\/$/, "")
const SLUG = process.env.DISPLAY_COURSE || "accessible-design"
const fixture = (key) => `${BASE}/courses/${SLUG}/learn/display-fixture/${key}`
const STORAGE_KEY = "course-display:v1"
const viewports = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "phone", width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
]
const strongest = { textSize: "150", spacing: "wide", contrast: "more" }
const scenarios = {
  default: { prefs: {}, dark: false },
  "strongest, light": { prefs: strongest, dark: false },
  "strongest, dark": { prefs: strongest, dark: true },
}
const singles = {
  "text 115%": { prefs: { textSize: "115" }, dark: false },
  "text 130%": { prefs: { textSize: "130" }, dark: false },
  "text 150%": { prefs: { textSize: "150" }, dark: false },
  "wider spacing": { prefs: { spacing: "wide" }, dark: false },
  "more contrast, light": { prefs: { contrast: "more" }, dark: false },
  "more contrast, dark": { prefs: { contrast: "more" }, dark: true },
  "dark theme": { prefs: {}, dark: true },
}
const failures = []
const fail = (where, message) => { failures.push(`${where}: ${message}`); console.error(`FAILED ${where}: ${message}`) }

const browser = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-first-run", "--disable-extensions"] })
const page = await browser.newPage()
page.setDefaultTimeout(60_000)
const axeSource = require("fs").readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
const pageErrors = []
page.on("pageerror", (error) => pageErrors.push(error.message))
// The fixture has no signed-in learner, so progress saves fail and the lesson rightly warns before
// leaving with unsaved work (hooks/use-study-progress.ts). Leave, as a person would.
page.on("dialog", (dialog) => dialog.accept().catch(() => {}))

async function open(url) {
  // Content-ready, not "load": the full load waits on every image and embed, which this test does not need.
  const response = await page.goto(url, { waitUntil: "domcontentloaded" })
  assert(response && response.ok(), `${url} returned ${response?.status()} (is the server running with COURSE_DISPLAY_FIXTURE=1?)`)
  await page.waitForSelector("[data-course-workspace]")
  await page.evaluate(() => document.fonts.ready)
}

/** Apply a scenario exactly as the dialog does: the attributes on <html> and the theme class. */
async function apply({ prefs, dark }) {
  await page.evaluate(({ prefs, dark }) => {
    const r = document.documentElement
    const set = (name, value) => (value ? r.setAttribute(name, value) : r.removeAttribute(name))
    set("data-course-text", prefs.textSize && prefs.textSize !== "100" ? prefs.textSize : null)
    set("data-course-spacing", prefs.spacing === "wide" ? "wide" : null)
    set("data-course-contrast", prefs.contrast === "more" ? "more" : null)
    r.classList.toggle("dark", dark)
    r.classList.toggle("light", !dark)
    r.style.colorScheme = dark ? "dark" : "light"
  }, { prefs, dark })
  await new Promise((resolve) => setTimeout(resolve, 120))
}

async function checkLayout(where) {
  const overflow = await page.evaluate(() => {
    const width = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth <= width + 1) return null
    // Name the outermost elements that stick out past the viewport, skipping deliberate scroll regions.
    const scrolls = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const o = getComputedStyle(n).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true } return false }
    const out = []
    for (const el of document.querySelectorAll("[data-course-workspace] *")) {
      const box = el.getBoundingClientRect()
      if (box.right > width + 1 && box.width > 0 && !scrolls(el) && !(el.parentElement && el.parentElement.getBoundingClientRect().right > width + 1)) {
        out.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}.${String(el.className).split(" ").slice(0, 3).join(".")} right=${Math.round(box.right)} "${(el.textContent || "").trim().slice(0, 40)}"`)
      }
      if (out.length >= 4) break
    }
    return `page is ${document.documentElement.scrollWidth}px wide in a ${width}px viewport: ${out.join(" | ") || "offender not found"}`
  })
  if (overflow) fail(where, `sideways scrolling: ${overflow}`)
}

async function checkAxe(where) {
  if (!(await page.evaluate(() => Boolean(window.axe)))) await page.evaluate(axeSource)
  const violations = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }, resultTypes: ["violations"] })
    return result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}${v.id === "color-contrast" ? ` [${v.nodes[0]?.any?.[0]?.message?.slice(0, 120)}]` : ""}`)
  })
  for (const v of violations) fail(where, `axe ${v}`)
}

async function run(where, scenario) {
  await apply(scenario)
  await checkLayout(where)
  await checkAxe(where)
}

try {
  // Lesson list from the overview's curriculum.
  await page.setViewport(viewports[0])
  await open(fixture("overview"))
  const lessons = await page.$$eval(`a[href*="/courses/${SLUG}/learn/chapters/"]`, (links) => [...new Set(links.map((a) => a.getAttribute("href").split("/chapters/")[1].split(/[?#]/)[0]))])
  assert(lessons.length >= 5, `Expected the curriculum, found ${lessons.length} lessons`)
  console.log(`Checking the overview and ${lessons.length} lessons`)
  const pages = ["overview", ...lessons]
  const sample = ["overview", lessons[0], lessons[Math.floor(lessons.length / 2)]]

  for (const viewport of viewports) {
    await page.setViewport(viewport)
    for (const key of pages) {
      await open(fixture(key))
      for (const [name, scenario] of Object.entries(scenarios)) await run(`${viewport.name} ${key} [${name}]`, scenario)
      if (sample.includes(key)) for (const [name, scenario] of Object.entries(singles)) await run(`${viewport.name} ${key} [${name}]`, scenario)
      process.stdout.write(".")
    }
    console.log(` ${viewport.name} done`)
  }

  // The dialog, driven like a person would.
  for (const viewport of viewports) {
    const where = `${viewport.name} dialog`
    await page.setViewport(viewport)
    await open(fixture(lessons[0]))
    await page.evaluate((key) => { localStorage.removeItem(key); document.documentElement.removeAttribute("data-course-text") }, STORAGE_KEY)
    await page.reload({ waitUntil: "domcontentloaded" })
    const opener = await page.waitForSelector("xpath/.//button[normalize-space()='Display settings']")
    // On a busy computer the button is on the page before it works.
    await page.waitForFunction((b) => Object.keys(b).some((k) => k.startsWith("__reactProps")), {}, opener)
    await opener.focus()
    await page.keyboard.press("Enter")
    await page.waitForSelector('[role="dialog"]')
    const inside = () => page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')?.contains(document.activeElement)))
    assert(await inside(), `${where}: focus moves into the dialog`)
    for (let i = 0; i < 25; i++) { await page.keyboard.press("Tab"); if (!(await inside())) fail(where, `Tab ${i + 1} left the dialog`) }
    for (let i = 0; i < 5; i++) { await page.keyboard.down("Shift"); await page.keyboard.press("Tab"); await page.keyboard.up("Shift"); if (!(await inside())) fail(where, `Shift+Tab ${i + 1} left the dialog`) }
    await (await page.waitForSelector("xpath/.//label[.//span[normalize-space()='Largest']]")).click()
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("data-course-text")), "150", `${where}: Largest applies`)
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize), "24px", `${where}: root text is 150%`)
    const dialogFits = await page.evaluate(() => { const d = document.querySelector('[role="dialog"]').getBoundingClientRect(); return d.left >= -1 && d.right <= document.documentElement.clientWidth + 1 })
    if (!dialogFits) fail(where, "dialog is wider than the screen at the largest text size")
    await (await page.waitForSelector("xpath/.//label[.//span[normalize-space()='Wider']]")).click()
    await (await page.waitForSelector("xpath/.//label[.//span[normalize-space()='More contrast']]")).click()
    await checkAxe(`${where} open at strongest settings`)
    // Close with the X while it holds focus (the case jsdom cannot run).
    const x = await page.waitForSelector("xpath/.//button[.//span[normalize-space()='Close display settings']]")
    await x.focus()
    await page.keyboard.press("Enter")
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    const focused = await page.evaluate(() => document.activeElement?.textContent?.trim())
    if (focused !== "Display settings") fail(where, `closing with X left focus on "${focused}"`)
    // Saved and applied before paint on reload, and shown as selected.
    await page.reload({ waitUntil: "domcontentloaded" })
    const early = await page.evaluate(() => ({ text: document.documentElement.getAttribute("data-course-text"), spacing: document.documentElement.getAttribute("data-course-spacing"), contrast: document.documentElement.getAttribute("data-course-contrast") }))
    assert.deepEqual(early, { text: "150", spacing: "wide", contrast: "more" }, `${where}: settings applied by the before-paint script`)
    await page.waitForSelector("[data-course-workspace]")
    await (await page.waitForSelector("xpath/.//button[normalize-space()='Display settings']")).click()
    await page.waitForSelector('[role="dialog"]')
    assert(await page.$eval('input[name="course-text-size"][value="150"]', (el) => el.checked), `${where}: saved size shown as selected`)
    await page.keyboard.press("Escape")
    await page.waitForFunction(() => !document.querySelector('[role="dialog"]'))
    await new Promise((resolve) => setTimeout(resolve, 50))
    const afterEscape = await page.evaluate(() => document.activeElement?.textContent?.trim())
    if (afterEscape !== "Display settings") fail(where, `Escape left focus on "${afterEscape}"`)
    // Reset clears everything.
    await (await page.waitForSelector("xpath/.//button[normalize-space()='Display settings']")).click()
    await (await page.waitForSelector("xpath/.//button[normalize-space()='Reset to default']")).click()
    const cleared = await page.evaluate(() => ["data-course-text", "data-course-spacing", "data-course-contrast"].every((n) => !document.documentElement.hasAttribute(n)))
    if (!cleared) fail(where, "Reset left a setting applied")
    await page.keyboard.press("Escape")
    console.log(`Passed: ${where}`)
  }

  // A window as small as a laptop at 400% zoom, with the largest text: every control in the dialog can still be reached and seen.
  {
    const where = "dialog at 320 by 256"
    await page.setViewport({ width: 320, height: 256 })
    await open(fixture(lessons[0]))
    await apply(scenarios["strongest, light"])
    const opener = await page.waitForSelector("xpath/.//button[normalize-space()='Display settings']")
    await page.waitForFunction((b) => Object.keys(b).some((k) => k.startsWith("__reactProps")), {}, opener)
    await opener.focus(); await page.keyboard.press("Enter"); await page.waitForSelector('[role="dialog"]')
    const hidden = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button, [role="dialog"] input')].flatMap((el) => {
      const target = el.closest("label") ?? el
      target.scrollIntoView({ block: "center" })
      const box = target.getBoundingClientRect(), x = box.left + box.width / 2, y = box.top + box.height / 2
      const top = y > 0 && y < innerHeight ? document.elementFromPoint(x, y) : null
      return top && target.contains(top) ? [] : [target.textContent.trim().slice(0, 40)]
    }))
    if (hidden.length) fail(where, `cannot be reached: ${hidden.join(", ")}`)
    // Tab all the way round and back: the control with focus is always in view.
    for (const [width, height] of [[320, 256], [1280, 650], [1280, 900]]) {
      await page.setViewport({ width, height })
      const seen = new Set()
      for (const back of [false, true]) for (let i = 0; i < 9; i++) {
        if (back) await page.keyboard.down("Shift")
        await page.keyboard.press("Tab")
        if (back) await page.keyboard.up("Shift")
        const at = await page.evaluate(() => {
          const el = document.activeElement, box = (el.closest("label") ?? el).getBoundingClientRect()
          return { name: `${el.name ?? ""} ${(el.closest("label") ?? el).textContent.trim().slice(0, 40)}`.trim(), inDialog: Boolean(el.closest('[role="dialog"]')), inView: box.top >= 0 && box.bottom <= innerHeight + 1 }
        })
        seen.add(at.name)
        if (!at.inDialog || !at.inView) fail(`dialog at ${width} by ${height}`, `${back ? "Shift+Tab" : "Tab"} moves focus to "${at.name}", which is ${at.inDialog ? "off screen" : "outside the dialog"}`)
      }
      if (seen.size < 7) fail(`dialog at ${width} by ${height}`, `Tab reached only ${[...seen].join(", ")}`)
    }
    await page.keyboard.press("Escape")
    console.log(`Checked: ${where}, and Tab all the way round it in three window sizes`)
  }

  // Nothing leaks onto public pages, even with every setting saved and the attributes still on <html>.
  await page.evaluate((key) => localStorage.setItem(key, JSON.stringify({ textSize: "150", spacing: "wide", contrast: "more" })), STORAGE_KEY)
  const response = await page.goto(`${BASE}/courses`, { waitUntil: "domcontentloaded" })
  assert(response.ok(), "/courses loads")
  const publicSize = await page.evaluate(() => {
    const r = document.documentElement, p = document.querySelector("p") || document.body
    const before = { font: getComputedStyle(r).fontSize, letter: getComputedStyle(p).letterSpacing, color: getComputedStyle(p).color }
    r.setAttribute("data-course-text", "150"); r.setAttribute("data-course-spacing", "wide"); r.setAttribute("data-course-contrast", "more")
    const after = { font: getComputedStyle(r).fontSize, letter: getComputedStyle(p).letterSpacing, color: getComputedStyle(p).color }
    return { before, after }
  })
  for (const key of ["font", "letter", "color"]) if (publicSize.before[key] !== publicSize.after[key]) fail("public page", `${key} changed from ${publicSize.before[key]} to ${publicSize.after[key]}`)
  console.log("Passed: settings stay inside the course")

  const relevantErrors = pageErrors.filter((m) => !/progress|Unauthorized|401|403|fetch/i.test(m))
  for (const m of relevantErrors) fail("page error", m.slice(0, 200))
} finally {
  await browser.close()
}

if (failures.length) {
  console.error(`\n${failures.length} display check(s) failed.`)
  process.exit(1)
}
console.log("Display settings passed in Chrome: every lesson and the overview at desktop and phone width, default and strongest settings in light and dark, each setting alone, dialog keyboard and focus, persistence, reset, and no leak onto public pages.")
