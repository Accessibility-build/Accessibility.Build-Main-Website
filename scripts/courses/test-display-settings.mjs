// Display settings for the course workspace: the preference model, the before-paint script, the
// stylesheet's scoping, and the dialog's behavior. jsdom only; layout, contrast and real keyboard
// focus are covered by test-display-browser.mjs.
import assert from "node:assert/strict"
import { mkdtemp, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"
import { JSDOM } from "jsdom"

const require = createRequire(import.meta.url)
const temp = await mkdtemp(join(tmpdir(), "course-display-"))
const dom = new JSDOM("<!doctype html><html lang='en'><head><title>Display settings test</title></head><body><main><div data-course-workspace><div id='mount'></div></div></main></body></html>", { url: "https://example.test/courses/example/learn", pretendToBeVisual: true })
for (const key of ["window", "document", "Element", "HTMLElement", "HTMLInputElement", "HTMLButtonElement", "MutationObserver", "CustomEvent", "NodeFilter", "HTMLLabelElement", "PointerEvent", "Node", "Event", "MouseEvent", "KeyboardEvent", "FocusEvent", "localStorage", "getComputedStyle"]) globalThis[key] = key === "getComputedStyle" ? dom.window.getComputedStyle.bind(dom.window) : dom.window[key]
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
globalThis.IS_REACT_ACT_ENVIRONMENT = true
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window)
globalThis.cancelAnimationFrame = dom.window.cancelAnimationFrame.bind(dom.window)
window.matchMedia = () => ({ matches: false, media: "", addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
dom.window.HTMLElement.prototype.scrollIntoView = () => {}
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
globalThis.DOMRect = dom.window.DOMRect

await build({
  stdin: { resolveDir: process.cwd(), loader: "tsx", contents: 'export { act, createElement } from "react"; export { createRoot } from "react-dom/client"; export { ThemeProvider } from "next-themes"; export { DisplaySettings } from "@/components/courses/display-settings"; export * from "@/lib/courses/display-preferences";' },
  bundle: true, platform: "node", format: "cjs", outfile: join(temp, "display.cjs"), jsx: "automatic", logLevel: "silent",
  alias: { "@": process.cwd() }, loader: { ".css": "empty" },
  plugins: [{ name: "shared-react", setup(b) { b.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (args) => ({ path: require.resolve(args.path), external: true })) } }],
})
const m = require(join(temp, "display.cjs"))
const { act, createElement: h, createRoot, ThemeProvider, DisplaySettings } = m
const axe = require("axe-core")
const html = document.documentElement
const failures = []
async function test(name, run) {
  try { await run(); console.log(`Passed: ${name}`) }
  catch (error) { failures.push({ name, error }); console.error(`FAILED: ${name}: ${error.errors ? error.errors.map((e) => e.stack).join(" | ") : error.message || error.stack}`) }
  finally { if (cleanup) await cleanup() }
}
let cleanup = null
// Never pass DOM nodes to assert.equal/deepEqual: on failure Node prints both values in full, and a
// jsdom node reaches the whole window, which exhausts memory instead of reporting the failure.
const describe = (node) => (node ? `<${node.tagName.toLowerCase()}${node.id ? `#${node.id}` : ""}> "${(node.textContent || "").trim().slice(0, 40)}"` : "nothing")
const attrs = () => Object.fromEntries(Object.values(m.DISPLAY_ATTRIBUTES).map((name) => [name, html.getAttribute(name)]))
function clearAttrs() { for (const name of Object.values(m.DISPLAY_ATTRIBUTES)) html.removeAttribute(name) }
// Run with the page's own globals, as the inline <head> script runs in a browser.
// `with` resolves each name on the window when the script reads it, inside the script's own try/catch.
function runBoot() { new Function("win", `with (win) { ${m.DISPLAY_BOOT_SCRIPT} }`)(dom.window) }
const allPrefs = []
for (const textSize of m.TEXT_SIZES) for (const spacing of m.SPACINGS) for (const contrast of m.CONTRASTS) allPrefs.push({ textSize, spacing, contrast })

try {
  await test("damaged, unknown or partial saved values fall back to defaults field by field", () => {
    for (const raw of [null, "", "not json", "[]", "42", "null", '"text"', "{}"]) assert.deepEqual(m.parseDisplayPreferences(raw), m.DEFAULT_DISPLAY, `raw ${raw}`)
    assert.deepEqual(m.parseDisplayPreferences('{"textSize":"999","spacing":"huge","contrast":"max"}'), m.DEFAULT_DISPLAY)
    assert.deepEqual(m.parseDisplayPreferences('{"textSize":"130","reduceMotion":true,"extra":"ignored"}'), { ...m.DEFAULT_DISPLAY, textSize: "130" }, "Unknown keys, including retired settings, are dropped")
    assert.deepEqual(m.parseDisplayPreferences('{"textSize":130}'), m.DEFAULT_DISPLAY, "Numbers are not the stored string values")
  })

  await test("the before-paint script and the dialog apply identical attributes for all 16 combinations", () => {
    for (const prefs of allPrefs) {
      clearAttrs(); localStorage.setItem(m.DISPLAY_STORAGE_KEY, JSON.stringify(prefs)); runBoot(); const booted = attrs()
      clearAttrs(); m.applyDisplayPreferences(prefs); const applied = attrs()
      assert.deepEqual(booted, applied, JSON.stringify(prefs))
      assert.deepEqual(m.parseDisplayPreferences(JSON.stringify(prefs)), prefs, "Saved values round-trip")
    }
    clearAttrs(); m.applyDisplayPreferences(m.DEFAULT_DISPLAY)
    assert(Object.values(attrs()).every((v) => v === null), "Defaults leave no attributes on the page")
  })

  await test("the before-paint script never writes unknown values and survives broken or blocked storage", () => {
    clearAttrs()
    localStorage.setItem(m.DISPLAY_STORAGE_KEY, JSON.stringify({ textSize: '130" onload="x', spacing: "<script>", contrast: "more", underlineLinks: true }))
    runBoot()
    assert.deepEqual(attrs(), { "data-course-text": null, "data-course-spacing": null, "data-course-contrast": "more" })
    assert.equal(html.hasAttribute("data-course-underline"), false, "A retired setting in old saved data writes nothing")
    clearAttrs(); localStorage.setItem(m.DISPLAY_STORAGE_KEY, "{broken"); runBoot()
    assert(Object.values(attrs()).every((v) => v === null))
    const original = Object.getOwnPropertyDescriptor(dom.window, "localStorage")
    Object.defineProperty(dom.window, "localStorage", { configurable: true, get() { throw new Error("blocked") } })
    try { assert.doesNotThrow(runBoot) } finally { Object.defineProperty(dom.window, "localStorage", original) }
    localStorage.clear(); clearAttrs()
  })

  await test("the before-paint script does nothing outside course learning pages", () => {
    localStorage.setItem(m.DISPLAY_STORAGE_KEY, JSON.stringify({ textSize: "150", spacing: "wide", contrast: "more" }))
    try {
      for (const path of ["/", "/courses", "/courses/example", "/courses/example/learning", "/learn/modals"]) {
        dom.reconfigure({ url: `https://example.test${path}` }); clearAttrs(); runBoot()
        assert(Object.values(attrs()).every((v) => v === null), `Applied on ${path}`)
      }
      for (const path of ["/courses/example/learn", "/courses/example/learn/chapters/one"]) {
        dom.reconfigure({ url: `https://example.test${path}` }); clearAttrs(); runBoot()
        assert.equal(html.getAttribute("data-course-text"), "150", `Not applied on ${path}`)
      }
    } finally { dom.reconfigure({ url: "https://example.test/courses/example/learn" }); localStorage.clear(); clearAttrs() }
  })

  await test("every stylesheet rule is scoped to the course workspace and uses only real setting values", async () => {
    const css = await readFile("components/courses/course-display.css", "utf8")
    const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{[^{}]*\}/g)].map((r) => r[1].trim())
    assert(rules.length >= 6, "Expected the display rules")
    const values = { "data-course-text": m.TEXT_SIZES.filter((v) => v !== "100"), "data-course-spacing": ["wide"], "data-course-contrast": ["more"] }
    for (const rule of rules) for (const selector of rule.split(/,(?![^(]*\))/).map((s) => s.trim())) {
      assert(selector.includes("[data-course-workspace]"), `Unscoped selector would reach public pages: ${selector}`)
      const used = [...selector.matchAll(/\[(data-course-[a-z]+)="([^"]+)"\]/g)]
      assert(used.length, `Selector is not tied to a setting: ${selector}`)
      for (const [, name, value] of used) assert(values[name]?.includes(value), `${name}="${value}" is not a value the settings can produce`)
    }
    for (const [name, list] of Object.entries(values)) for (const value of list) assert(css.includes(`[${name}="${value}"]`), `No styles for ${name}="${value}"`)
  })

  const mount = document.getElementById("mount")
  let root = null
  cleanup = async () => { if (root) await unmount() }
  async function render() {
    root = createRoot(mount)
    await act(async () => root.render(h(ThemeProvider, { attribute: "class", defaultTheme: "system", enableSystem: true }, h(DisplaySettings))))
  }
  async function unmount() { await act(async () => root.unmount()); root = null; localStorage.clear(); clearAttrs(); html.classList.remove("dark", "light"); html.style.colorScheme = "" }
  const opener = () => [...mount.querySelectorAll("button")].find((b) => b.textContent.trim() === "Display settings")
  const dialog = () => document.querySelector('[role="dialog"]')
  const radio = (name, value) => document.querySelector(`input[name="${name}"][value="${value}"]`)
  async function click(el) { assert(el, "Expected an element"); await act(async () => el.click()) }
  const stored = () => JSON.parse(localStorage.getItem(m.DISPLAY_STORAGE_KEY))

  await test("the button names its dialog without pointing at content that is not in the page", async () => {
    await render()
    const button = opener()
    assert(button, "Display settings button")
    assert.equal(button.getAttribute("aria-haspopup"), "dialog")
    assert.equal(button.hasAttribute("aria-controls"), false)
    assert.equal(button.getAttribute("type"), "button")
    assert(!dialog(), "Closed by default")
  })

  await test("the dialog opens with a name, a description and focus inside, and passes axe", async () => {
    await render()
    await click(opener())
    const d = dialog()
    assert(d, "Dialog opens")
    assert.equal(document.getElementById(d.getAttribute("aria-labelledby")).textContent, "Display settings")
    assert.match(document.getElementById(d.getAttribute("aria-describedby")).textContent, /kept in this browser/)
    assert(d.contains(document.activeElement), "Focus moves into the dialog")
    assert.deepEqual([...d.querySelectorAll("legend")].map((l) => l.textContent), ["Text size", "Text spacing", "Contrast", "Color theme"])
    for (const input of d.querySelectorAll("input")) assert(d.querySelector(`label[for="${input.id}"]`), `Input ${input.id} has a label`)
    for (const el of d.querySelectorAll("[aria-describedby]")) for (const id of el.getAttribute("aria-describedby").split(" ")) assert(document.getElementById(id), `Missing description ${id}`)
    const results = await axe.run(d, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }, rules: { "color-contrast": { enabled: false }, region: { enabled: false } } })
    assert.deepEqual(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`), [])
  })

  await test("each text size, spacing and contrast choice applies at once and is saved", async () => {
    await render(); await click(opener())
    for (const size of [...m.TEXT_SIZES].reverse()) { // Default is already selected, so start from the largest
      await click(radio("course-text-size", size))
      assert.equal(html.getAttribute("data-course-text"), size === "100" ? null : size)
      assert.equal(stored().textSize, size)
      assert.equal(radio("course-text-size", size).checked, true)
    }
    await click(radio("course-spacing", "wide")); assert.equal(html.getAttribute("data-course-spacing"), "wide"); assert.equal(stored().spacing, "wide")
    await click(radio("course-spacing", "default")); assert.equal(html.getAttribute("data-course-spacing"), null)
    await click(radio("course-contrast", "more")); assert.equal(html.getAttribute("data-course-contrast"), "more"); assert.equal(stored().contrast, "more")
    await click(radio("course-contrast", "default")); assert.equal(html.getAttribute("data-course-contrast"), null)
  })

  await test("the color theme choice uses the site theme and reset restores every default", async () => {
    await render(); await click(opener())
    assert.equal(radio("course-theme", "system").checked, true)
    await click(radio("course-theme", "dark"))
    assert(html.classList.contains("dark"), "Dark theme applies to the page")
    assert.equal(localStorage.getItem("theme"), "dark", "Stored as the site-wide theme")
    await click(radio("course-text-size", "150")); await click(radio("course-contrast", "more"))
    await click([...dialog().querySelectorAll("button")].find((b) => b.textContent.includes("Reset to default")))
    assert(Object.values(attrs()).every((v) => v === null), "Reset removes every display attribute")
    assert.deepEqual(stored(), m.DEFAULT_DISPLAY)
    assert.equal(localStorage.getItem("theme"), "system")
    assert.equal(radio("course-text-size", "100").checked, true)
  })

  await test("saved settings are restored when the course loads, and shown as selected", async () => {
    localStorage.setItem(m.DISPLAY_STORAGE_KEY, JSON.stringify({ ...m.DEFAULT_DISPLAY, textSize: "130", contrast: "more", spacing: "wide" }))
    await render()
    assert.equal(html.getAttribute("data-course-text"), "130", "Applied on mount, which covers client-side navigation into the course")
    assert.equal(html.getAttribute("data-course-contrast"), "more")
    await click(opener())
    assert.equal(radio("course-text-size", "130").checked, true)
    assert.equal(radio("course-contrast", "more").checked, true)
    assert.equal(radio("course-spacing", "wide").checked, true)
  })

  for (const close of ["Escape", "Done"]) {
    // Each close method gets a fresh dialog. The X button is exercised in Chrome by
    // test-display-browser.mjs: clicking it hangs jsdom's focus handling, not browsers.
    await test(`${close} closes the dialog and returns focus to the button`, async () => {
      await render()
      await click(opener())
      assert(dialog())
      if (close === "Escape") await act(async () => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })))
      else await click([...dialog().querySelectorAll("button")].find((b) => b.textContent.trim() === "Done"))
      assert(!dialog(), `${close} closes; dialog still open`)
      // Radix restores focus from a zero-delay timer after the dialog unmounts.
      await act(async () => new Promise((resolve) => setTimeout(resolve, 0)))
      assert(document.activeElement === opener(), `${close} should return focus to the Display settings button; focus is on ${describe(document.activeElement)}`)
    })
  }

  await test("when the browser refuses storage, settings still apply and the dialog says so", async () => {
    await render(); await click(opener())
    const setItem = dom.window.Storage.prototype.setItem
    dom.window.Storage.prototype.setItem = () => { throw new Error("QuotaExceededError") }
    try {
      await click(radio("course-text-size", "115"))
      assert.equal(html.getAttribute("data-course-text"), "115")
      assert.match(dialog().querySelector('[role="status"]').textContent, /not saving settings/)
    } finally { dom.window.Storage.prototype.setItem = setItem }
  })
} finally {
  await rm(temp, { recursive: true, force: true })
}

if (failures.length) {
  console.error(`${failures.length} display settings check(s) failed.`)
  process.exit(1)
}
console.log("Display settings checks passed: preference parsing, before-paint script parity, stylesheet scoping, dialog semantics, every control, persistence, reset, focus return and blocked storage. Layout and contrast are checked in a real browser by test-display-browser.mjs.")
