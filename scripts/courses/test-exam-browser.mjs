// A full practice exam under exam conditions, in real Chrome, for both exam courses.
//
// Needs a local server with the test page switched on (it is always a 404 on Vercel):
//   COURSE_DISPLAY_FIXTURE=1 npx next dev -p 3200
//   DISPLAY_BASE_URL=http://localhost:3200 npm run test:exam-browser
//
// Every screen of a sitting is checked with axe (WCAG 2.2 AA) and for sideways scrolling, on a
// desktop, on a phone and at 320 px with the course's largest text and wide spacing, light and dark.
// It also presses real keys, and checks that focus lands on each new screen's heading.
import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { readFileSync } from "node:fs"
import { mkdir } from "node:fs/promises"
import puppeteer from "puppeteer"

const require = createRequire(import.meta.url)
const BASE = (process.env.DISPLAY_BASE_URL || "http://localhost:3200").replace(/\/$/, "")
const SHOTS = process.env.EXAM_SHOTS
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8")
const looks = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "phone dark", width: 390, height: 844, dark: true },
  { name: "320 largest", width: 320, height: 640, largest: true },
  { name: "320 largest dark", width: 320, height: 640, largest: true, dark: true },
]
const failures = []
if (SHOTS) await mkdir(SHOTS, { recursive: true })
const browser = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-first-run", "--disable-extensions"] })

async function sit(slug, total) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  page.setDefaultTimeout(60_000)
  page.on("pageerror", (error) => failures.push(`${slug}: page error: ${error.message}`))
  page.on("dialog", (dialog) => dialog.accept().catch(() => {}))
  const main = "[data-practice-main]"
  const heading = () => page.$eval(`${main} h1`, (h) => h.textContent)
  const focused = () => page.evaluate(() => `${document.activeElement?.tagName}: ${document.activeElement?.textContent?.slice(0, 60)}`)
  const button = async (text, scope = ".practice-app") => {
    const handle = await page.evaluateHandle((t, s) => [...document.querySelectorAll(`${s} button`)].find((b) => b.textContent === t && b.getClientRects().length), text, scope)
    assert(handle.asElement(), `${slug}: no button "${text}" on "${await heading()}"`)
    return handle.asElement()
  }
  // Real keys, not clicks: a learner may have no pointer.
  const press = async (text, scope) => { await (await button(text, scope)).focus(); await page.keyboard.press("Enter") }

  async function check(screen) {
    for (const look of looks) {
      const where = `${slug}, ${screen}, ${look.name}`
      await page.setViewport({ width: look.width, height: look.height })
      await page.evaluate(({ dark, largest }) => {
        const r = document.documentElement
        largest ? r.setAttribute("data-course-text", "150") : r.removeAttribute("data-course-text")
        largest ? r.setAttribute("data-course-spacing", "wide") : r.removeAttribute("data-course-spacing")
        r.classList.toggle("dark", !!dark); r.classList.toggle("light", !dark)
        r.style.colorScheme = dark ? "dark" : "light"
      }, look)
      await new Promise((resolve) => setTimeout(resolve, 120))
      const wide = await page.evaluate(() => {
        const width = document.documentElement.clientWidth
        if (document.documentElement.scrollWidth <= width + 1) return null
        const out = [...document.querySelectorAll("[data-course-workspace] *")].filter((el) => el.getBoundingClientRect().right > width + 1 && el.getClientRects().length)
        return `${document.documentElement.scrollWidth}px: ${out.slice(0, 3).map((el) => `${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 30)}"`).join(" | ")}`
      })
      if (wide) failures.push(`${where}: scrolls sideways, ${wide}`)
      if (!(await page.evaluate(() => "axe" in window))) await page.evaluate(axeSource)
      const found = await page.evaluate(async () => (await window.axe.run("[data-course-workspace]", { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"], resultTypes: ["violations"] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(", ")}`))
      for (const f of found) failures.push(`${where}: ${f}`)
      if (SHOTS && look.name !== "320 largest dark") await page.screenshot({ path: `${SHOTS}/${slug.split("-")[0]}-${screen.replace(/\W+/g, "-")}-${look.name.replace(/\W+/g, "-")}.png`, clip: { x: 0, y: 0, width: look.width, height: Math.min(2600, await page.evaluate(() => document.documentElement.scrollHeight)) }, captureBeyondViewport: true })
    }
    await page.setViewport({ width: 1280, height: 900 })
  }
  const onScreen = async (expected) => {
    await page.waitForFunction((sel, text) => document.querySelector(sel)?.textContent?.includes(text), {}, `${main} h1`, expected)
    const at = await focused()
    if (!at.startsWith("H1") || !at.includes(expected.slice(0, 40))) failures.push(`${slug}: focus is not on the heading "${expected}" but on ${at}`)
  }

  const response = await page.goto(`${BASE}/courses/${slug}/learn/display-fixture/practice`, { waitUntil: "domcontentloaded" })
  assert(response?.ok(), `${slug}: ${response?.status()} (is the server running with COURSE_DISPLAY_FIXTURE=1?)`)
  await page.waitForSelector(`${main} .card button`)
  await page.evaluate(() => document.fonts.ready)
  await check("practice home")
  await press("Set up Mixed Exam"); await onScreen("Mixed Exam")
  await check("setup")
  await press("Continue"); await onScreen("Before you start")
  await check("instructions")
  await press("Start the exam"); await onScreen(`Question 1 of ${total}`)

  const visible = await page.evaluate(() => [...document.querySelectorAll("[data-exam-hide]")].filter((el) => [...el.querySelectorAll("*"), el].some((n) => n.getClientRects().length)).length)
  if (visible) failures.push(`${slug}: ${visible} parts of the course menu are still shown during the exam`)
  const text = await page.$eval(main, (el) => el.innerText)
  for (const secret of ["Domain", "confident", "Correct answer"]) if (text.includes(secret)) failures.push(`${slug}: the question screen shows "${secret}"`)

  // Arrow keys and Space choose an answer; the clock runs.
  const before = await page.$eval("#timer", (el) => el.textContent)
  await page.focus(`${main} input[name="opt"]`); await page.keyboard.press("Space"); await page.keyboard.press("ArrowDown")
  assert.equal(await page.$eval(`${main} input[name="opt"]:checked`, (el) => el.value !== ""), true)
  await check("question")
  // It ticks once a second, and the checks above can take less than that.
  await page.waitForFunction((was) => document.querySelector("#timer").textContent !== was, { timeout: 5000 }, before)
    .catch(() => assert.fail(`${slug}: the clock does not run`))
  await press("Flag for review"); await press("Next"); await onScreen(`Question 2 of ${total}`)
  await press("Take a break"); await onScreen("You are taking a break")
  await check("break")
  await press("Return to the exam"); await onScreen("Question 2")
  await press("Review screen"); await onScreen("Review your answers")
  await check("review screen")
  await press("Flagged (1)")
  assert.equal(await page.$$eval(`${main} .navlist button`, (b) => b.length), 1)
  await press("All questions (" + total + ")")

  // Answer everything, so that the results have something to say.
  await page.$eval(`${main} .navlist button`, (b) => b.click())
  for (let k = 1; k <= total; k++) {
    await page.waitForFunction((sel, t) => document.querySelector(sel)?.textContent === t, {}, `${main} h1`, `Question ${k} of ${total}`)
    await page.evaluate((sel, n) => { document.querySelectorAll(`${sel} input[name="opt"]`)[n % 4].click() }, main, k)
    if (k < total) await page.evaluate((sel) => [...document.querySelectorAll(`${sel} button`)].find((b) => b.textContent === "Next").click(), main)
  }
  await press("Review screen"); await onScreen("Review your answers")
  assert.match(await page.$eval(main, (el) => el.innerText), /Every question has an answer/)
  await press("End exam")
  await page.waitForSelector(".practice-app dialog[open]")
  await check("end dialog")
  await press("Finish and see results", ".practice-app dialog")
  await onScreen("Review: Mixed Exam")
  assert.equal(await page.$eval("html", (h) => h.hasAttribute("data-course-exam")), false)
  assert.match(await page.$eval(main, (el) => el.innerText), /What to study next/)
  await check("results")
  await context.close()
  return `${slug}: ${total} questions`
}

const done = await Promise.allSettled([sit("cpacc-crash-course", 100), sit("was-crash-course", 75)])
await browser.close()
for (const result of done) if (result.status === "rejected") failures.push(String(result.reason?.message ?? result.reason))
if (failures.length) { console.error(`FAILED (${failures.length}):\n${[...new Set(failures)].join("\n")}`); process.exit(1) }
console.log(`Practice exams passed in Chrome: ${done.map((d) => d.value).join(", ")}. Eight screens in four looks each: no axe violations, no sideways scrolling, focus on every new screen.`)
