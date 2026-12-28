// The states and error tools must never say something that is not true of the design on screen. Every
// combination of choices is checked, not samples. No browser.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-design-"))
try {
  const out = path.join(temp, "checks.mjs")
  await build({ entryPoints: ["lib/courses/design-checks.ts"], outfile: out, bundle: true, platform: "node", format: "esm" })
  const { STATES, judgeStates, judgeErrorState, errorTexts, focusOrderProblem } = await import(pathToFileURL(out).href)

  const cues = ["none", "color", "outline", "underline", "icon", "fill"]
  let seen = 0
  for (const hover of cues) for (const focus of cues) for (const selected of cues) for (const disabled of cues) {
    const r = judgeStates({ hover, focus, selected, disabled })
    const what = JSON.stringify({ hover, focus, selected, disabled })
    for (const s of STATES) assert.ok(r[s].note.length > 20, what)
    // Hover is optional, but it may not look like selected: that is the only way it can fail.
    assert.equal(r.hover.pass, hover === "none" || hover !== selected, what)
    if (hover !== "none" && (hover === "outline" || (hover === "fill" && focus === "fill"))) assert.doesNotMatch(r.hover.note, /^Fine/, what)
    const same = focus === selected && ["fill", "underline"].includes(focus)
    // Lesson 9: a thin bar is a supplement, never the focus indicator on its own.
    assert.equal(r.focus.pass, ["outline", "fill"].includes(focus) && !same, what)
    assert.equal(r.selected.pass, ["icon", "underline", "fill"].includes(selected) && !same, what)
    assert.equal(r.disabled.pass, ["color", "icon"].includes(disabled), what)
    if (focus !== "color") assert.ok(!/color change/i.test(r.focus.note), `no advice about color when no color was chosen: ${what}`)
    assert.ok(!/thick bar/.test(JSON.stringify(r)), "the tool never recommends a bar for focus")
    seen++
  }
  assert.equal(seen, 6 ** 4)

  const options = ["label", "red", "thick", "icon", "message", "fix", "linked", "summary"]
  let forms = 0
  for (let n = 0; n < 2 ** options.length; n++) {
    const on = Object.fromEntries(options.map((o, i) => [o, Boolean(n & (1 << i))]))
    if (!on.message && (on.fix || on.linked)) continue // the tool switches these off without a message
    const what = JSON.stringify(on)
    const { message, summary } = errorTexts(on)
    const by = Object.fromEntries(judgeErrorState(on).map((c) => [c.sc.split(" ")[0], c]))
    const text = Boolean(message || summary)
    assert.equal(by["3.3.2"].pass, on.label, what)
    assert.equal(by["3.3.1"].pass, text, what)
    assert.equal(by["1.4.1"].pass, text || on.icon || on.thick, what)
    assert.equal(by["3.3.3"].pass, on.message && on.fix, what)
    assert.equal(by["1.3.1"].pass, on.message && on.linked, what)
    assert.equal(/only sign/.test(by["1.4.1"].note) && !by["1.4.1"].pass, on.red && !text && !on.icon && !on.thick, `color is called the only sign only when it is: ${what}`)
    assert.equal(/as well as color/.test(by["1.4.1"].note), on.red && (text || on.icon), what)
    const quoted = by["3.3.3"].note.match(/“([^”]+)”/)?.[1]
    if (quoted) assert.ok([message, summary].includes(quoted), `the tool quotes only words that are on screen: ${what}`)
    if (!text) assert.match(by["3.3.3"].note, /^Nothing says/, what)
    forms++
  }
  assert.equal(forms, 2 ** 5 + 2 ** 7)

  // Focus order: of all 40,320 sequences, only those that keep the page's meaning are accepted, and a reason is always true.
  const stops = ["skip", "logo", "help", "name", "dob", "email", "change", "continue"], accepted = []
  let orders = 0
  const visit = (order, rest) => {
    if (rest.length) { rest.forEach((stop, i) => visit([...order, stop], [...rest.slice(0, i), ...rest.slice(i + 1)])); return }
    orders++
    const problem = focusOrderProblem(order)
    if (!problem) accepted.push(order.join(" "))
    else if (problem.startsWith("Continue")) assert.ok(order.indexOf("continue") < order.indexOf("email"), order.join(" "))
  }
  visit([], stops)
  assert.equal(orders, 40320)
  const main = ["name dob email change continue", "name dob email continue change", "change name dob email continue"]
  assert.deepEqual(accepted.sort(), ["skip logo help", "skip help logo"].flatMap((top) => main.map((rest) => `${top} ${rest}`)).sort())
  console.log(`Design tool checks passed: ${seen} state designs, ${forms} error designs and ${orders} focus orders.`)
} finally { fs.rmSync(temp, { recursive: true, force: true }) }
