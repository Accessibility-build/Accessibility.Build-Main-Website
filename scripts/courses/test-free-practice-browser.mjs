// The free practice tests, taken with the keyboard in real Chrome: the start, a question, the finish
// screen, time running out, and the results. Each screen is checked with axe (WCAG 2.2 AA), for
// sideways scrolling and for where focus lands, in four looks.
//
// Needs a local server:  npx next dev -p 3200
//   DISPLAY_BASE_URL=http://localhost:3200 npm run test:free-practice-browser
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
  { name: "desktop dark", width: 1440, height: 900, dark: true },
  { name: "phone", width: 390, height: 844 },
  { name: "320 dark", width: 320, height: 640, dark: true },
]
const failures = []
if (SHOTS) await mkdir(SHOTS, { recursive: true })
const browser = await puppeteer.launch({ headless: true, executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--no-first-run", "--disable-extensions"] })
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function take(slug, exam) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  page.setDefaultTimeout(90_000)
  page.on("pageerror", (error) => failures.push(`${slug}: page error: ${error.message}`))
  page.on("console", (m) => { if (m.type() === "error" && /hydrat|did not match/i.test(m.text())) failures.push(`${slug}: ${m.text().slice(0, 200)}`) })
  page.on("dialog", (dialog) => dialog.accept().catch(() => {}))
  // A clock the test can move forward, to let the time run out.
  await page.evaluateOnNewDocument(() => { const real = Date.now.bind(Date); window.__skip = 0; Date.now = () => real() + window.__skip })

  const press = async (text) => {
    const handle = await page.evaluateHandle((t) => [...document.querySelectorAll("main button, #main-content button, button")].find((b) => b.textContent.trim() === t && b.getClientRects().length), text)
    assert(handle.asElement(), `${slug}: no button "${text}"`)
    await handle.asElement().focus(); await page.keyboard.press("Enter")
  }
  const on = async (expected) => {
    await page.waitForFunction((t) => [...document.querySelectorAll("h2")].some((h) => h.textContent.includes(t)), {}, expected)
    await wait(80)
    const at = await page.evaluate(() => `${document.activeElement?.tagName}: ${document.activeElement?.textContent?.slice(0, 70)}`)
    if (!at.startsWith("H2") || !at.includes(expected)) failures.push(`${slug}: focus is not on "${expected}" but on ${at}`)
  }
  async function check(screen) {
    for (const look of looks) {
      const where = `${exam}, ${screen}, ${look.name}`
      await page.setViewport({ width: look.width, height: look.height })
      await page.evaluate((dark) => { const c = document.documentElement.classList; c.toggle("dark", !!dark); c.toggle("light", !dark); document.documentElement.style.colorScheme = dark ? "dark" : "light" }, look.dark)
      await wait(120)
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      if (wide > 1) failures.push(`${where}: scrolls sideways by ${wide}px`)
      if (!(await page.evaluate(() => "axe" in window))) await page.evaluate(axeSource)
      const found = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"], resultTypes: ["violations"] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ") + " " + (n.any[0]?.message ?? "")).join(", ")}`))
      for (const f of found) failures.push(`${where}: ${f}`)
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/free-${exam}-${screen}-${look.name.replace(/\W+/g, "-")}.png`, clip: { x: 0, y: 0, width: look.width, height: Math.min(2600, await page.evaluate(() => document.documentElement.scrollHeight)) }, captureBeyondViewport: true })
    }
    await page.setViewport({ width: 1280, height: 900 })
  }

  const response = await page.goto(`${BASE}/courses/${slug}/practice-test`, { waitUntil: "networkidle2" })
  assert(response?.ok(), `${slug}: ${response?.status()}`)
  // This test switches theme in place; without this, axe measures colors half way through a fade.
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}" })
  const total = await page.$$eval("section[aria-labelledby=all] details", (d) => d.length)
  if (total !== 25) failures.push(`${slug}: ${total} questions listed under the test`)
  const reject = await page.evaluateHandle(() => [...document.querySelectorAll("button")].find((b) => /decline|reject|necessary/i.test(b.textContent)))
  if (reject.asElement()) { await reject.asElement().click(); await wait(300) }
  await check("start")

  await press("Start the 25 questions"); await on("Question 1 of 25")
  // Choose with the keyboard: Tab from the heading reaches the radio group, Space picks the first.
  await page.keyboard.press("Tab")
  if (await page.evaluate(() => document.activeElement?.tagName === "PRE")) await page.keyboard.press("Tab")
  await page.keyboard.press("Space")
  assert.equal(await page.evaluate(() => document.activeElement?.type), "radio", `${slug}: Tab reaches the answers`)
  assert(await page.evaluate(() => document.activeElement.checked), `${slug}: Space chooses an answer`)
  await page.keyboard.press("ArrowDown")
  await press("Flag for review")
  await press("Next"); await on("Question 2 of 25")
  assert.equal(await page.$$eval("input[type=radio]:checked", (r) => r.length), 0, `${slug}: a new question starts with no answer`)
  const listed = await page.$eval("nav[aria-label='Questions in this test'] li:first-child button", (b) => b.getAttribute("aria-label"))
  assert.equal(listed, "Question 1, answered, flagged")
  await check("question")
  await press("Previous"); await on("Question 1 of 25")
  assert.equal(await page.$$eval("input[type=radio]:checked", (r) => r.length), 1, `${slug}: the answer is kept`)
  await press("Finish the test"); await on("Finish the test?")
  assert(await page.evaluate(() => document.body.textContent.includes("24 questions have no answer")))
  await check("finish")

  // Let the clock run out.
  await page.evaluate(() => { window.__skip = 3 * 60 * 60 * 1000 })
  await on("Time is up")
  await check("time up")
  await press("Go on without the timer"); await on("Question 2 of 25")
  // Answer the rest: the right option for every second question.
  for (let k = 2; k <= 25; k += 1) {
    await page.evaluate((n) => { const inputs = [...document.querySelectorAll("fieldset input[type=radio]")]; inputs[n % 4].click() }, k)
    await press(k < 25 ? "Next" : "Finish the test")
    await on(k < 25 ? `Question ${k + 1} of 25` : "Finish the test?")
  }
  await press("See my result"); await on("Your result:")
  const score = await page.$$eval("h2", (h) => h.map((x) => x.textContent).find((t) => t.startsWith("Your result")))
  const marked = await page.evaluate(() => [...document.querySelectorAll("h4")].filter((h) => /incorrect|not answered/.test(h.textContent)).length)
  const right = Number(/(\d+) of 25/.exec(score)[1])
  assert.equal(marked, 25 - right, `${slug}: every wrong answer is explained (${score})`)
  await check("results")
  await press("Include the questions I got right")
  assert.equal(await page.$$eval("h4", (h) => h.filter((x) => /^Question \d+:/.test(x.textContent)).length), 25)
  await press("Take this test again"); await on("Start the test")
  console.log(`${exam}: ${score}`)
  await context.close()
}

try { await Promise.all([take("cpacc-crash-course", "CPACC"), take("was-crash-course", "WAS")]) }
finally { await browser.close() }
if (failures.length) { console.error(`${failures.length} problems:\n${[...new Set(failures)].slice(0, 40).join("\n")}`); process.exit(1) }
console.log("free practice tests in Chrome: ok")
