/**
 * The Brand Color Kit's sales page in real Chrome: layout from 320 px up, axe in light and dark, and the form by keyboard.
 * Nothing is bought: requests to /api/checkout are answered here.
 * Run against a local server: BASE_URL=http://localhost:3000 node scripts/brand-kit/test-pages.mjs [folder for screenshots]
 */
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import puppeteer from "puppeteer"

const base = process.env.BASE_URL ?? "http://localhost:3000"
const shots = process.argv[2]
const axe = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8")
const mac = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const browser = await puppeteer.launch({ headless: true, executablePath: existsSync(mac) ? mac : undefined })

async function open(path, { width = 1280, height = 900, dark = false } = {}) {
  // A profile of its own: tabs of one profile share the saved theme, so a light view could turn dark.
  const page = await (await browser.createBrowserContext()).newPage()
  page.sent = []
  await page.setViewport({ width, height })
  await page.evaluateOnNewDocument((theme) => localStorage.setItem("theme", theme), dark ? "dark" : "light")
  await page.setRequestInterception(true)
  page.on("request", (r) => {
    if (!r.url().endsWith("/api/checkout")) return void r.continue()
    page.sent.push(JSON.parse(r.postData()))
    void r.respond({ status: 503, contentType: "application/json", body: '{"error":"Checkout is off in this test."}' })
  })
  await page.goto(base + path, { waitUntil: "networkidle2", timeout: 60_000 })
  await page.waitForSelector("#kit-brand")
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("dark")), dark, "the page shows the theme under test")
  return page
}
async function check(page, name) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  assert.equal(wide, 0, `${name}: the page scrolls sideways by ${wide} px`)
  await page.evaluate(axe)
  const found = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] })).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`))
  assert.deepEqual(found, [], name)
  if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true })
}
const text = (page, selector) => page.$eval(selector, (el) => el.textContent)
/** By keyboard: the consent banner covers the bottom of the window, so a mouse click there can miss. */
const press = async (page, selector) => {
  await page.focus(selector)
  await page.keyboard.press("Enter")
}
const focused = (page) => page.evaluate(() => document.activeElement?.id)

try {
  await Promise.all([320, 768, 1280, 1920].flatMap((width) => [false, true].map(async (dark) => {
    const page = await open("/brand-color-kit", { width, dark })
    await check(page, `${dark ? "dark" : "light"}-${width}`)
    await page.close()
  })))

  // Buying with nothing filled in says what is missing, in order, and sends nothing.
  const page = await open("/brand-color-kit")
  const buy = await page.waitForSelector('button[aria-label^="Buy the kit"]')
  await buy.focus()
  await page.keyboard.press("Enter")
  await page.waitForSelector("#kit-brand-error")
  assert.equal(await focused(page), "kit-brand")
  await page.keyboard.type("Acme")
  await buy.focus()
  await page.keyboard.press("Enter")
  await page.waitForSelector("#kit-color-error-0")
  assert.equal(await focused(page), "kit-hex-0")
  await check(page, "with-error")
  await page.keyboard.type("1d4ed8")
  await page.keyboard.press("Tab")
  assert.equal(await page.$eval("#kit-hex-0", (el) => el.value), "#1D4ED8", "a code is tidied when the field is left")
  await page.waitForFunction(() => !document.body.textContent.includes("This is an example brand"))

  // Adding moves to the new field, removing goes back to the button, and eight is the most.
  for (let n = 1; n < 8; n++) {
    await page.evaluate(() => [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Add a color")).focus())
    await page.keyboard.press("Enter")
    await page.waitForFunction((id) => document.activeElement?.id === id, {}, `kit-hex-${n}`)
    await page.keyboard.type(`#${(n * 0x1f2b3d).toString(16).padStart(6, "0")}`)
  }
  assert.ok(await page.evaluate(() => [...document.querySelectorAll("button")].some((b) => b.textContent === "That is all 8 colors" && b.getAttribute("aria-disabled") === "true")))
  await check(page, "eight-colors")
  await page.focus('button[aria-label="Remove color 8"]')
  await page.keyboard.press("Enter")
  await page.waitForFunction(() => document.activeElement?.textContent === "Add a color")
  assert.equal(page.sent.length, 0)
  await buy.focus()
  await page.keyboard.press("Enter")
  await page.waitForFunction(() => document.body.textContent.includes("Checkout is off in this test."))
  assert.equal(page.sent[0].item, "template:brand-color-kit:one-brand")
  assert.equal(page.sent[0].brandKit.brand, "Acme")
  assert.equal(page.sent[0].brandKit.colors.length, 7)
  assert.equal(page.sent[0].brandKit.colors[0].hex, "#1d4ed8")

  // Coming back from checkout in the same tab finds the colors again.
  await page.reload({ waitUntil: "networkidle2" })
  await page.waitForFunction(() => document.querySelector("#kit-brand").value === "Acme" && document.querySelector("#kit-hex-6"))
  await page.close()

  // The palette generator's link brings its colors along, and Back from checkout keeps what was typed since.
  const palette = await (await browser.createBrowserContext()).newPage()
  await palette.goto(`${base}/tools/color-palette-generator`, { waitUntil: "networkidle2", timeout: 60_000 })
  const href = await palette.$$eval("a", (links) => links.find((a) => a.textContent === "Try it with these colors")?.getAttribute("href"))
  assert.match(href, /^\/brand-color-kit#colors=[0-9a-f]{6}(,[0-9a-f]{6}){2}$/i)
  const codes = (page) => page.$$eval('[id^="kit-hex-"]', (els) => els.map((e) => e.value.slice(1).toLowerCase()))
  const expected = href.split("=")[1].toLowerCase().split(",")
  await palette.evaluate(() => [...document.querySelectorAll("a")].find((a) => a.textContent === "Try it with these colors").click())
  await palette.waitForSelector("#kit-hex-2", { timeout: 30_000 })
  assert.deepEqual(await codes(palette), expected, "by a click on the link")
  await palette.close()

  const linked = await open(href)
  await linked.waitForSelector("#kit-hex-2")
  assert.deepEqual(await codes(linked), expected, "by opening the address")
  await linked.type("#kit-name-0", "Синий")
  await press(linked, 'button[aria-label="Remove color 3"]')
  assert.equal(await linked.evaluate(() => document.body.textContent.includes("This is an example brand")), false, "a name that cannot be printed does not bring the example back")
  await linked.type("#kit-brand", "Acme")
  await press(linked, 'button[aria-label^="Buy the kit"]')
  await linked.waitForSelector("#kit-color-error-0")
  assert.match(await text(linked, "#kit-color-error-0"), /Latin letters/)
  await linked.$eval("#kit-name-0", (el) => el.select())
  await linked.keyboard.press("Backspace")
  await press(linked, 'button[aria-label^="Buy the kit"]')
  await linked.waitForFunction(() => document.body.textContent.includes("Checkout is off in this test."))
  await linked.reload({ waitUntil: "networkidle2" })
  await linked.waitForSelector("#kit-hex-1")
  assert.deepEqual(await codes(linked), expected.slice(0, 2), "the colors as they were when Buy was pressed")
  console.log("Brand Color Kit pages: ok at 4 widths in light and dark, form by keyboard, link from the palette generator")
} finally {
  await browser.close()
}
