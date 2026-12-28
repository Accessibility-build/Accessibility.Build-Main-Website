// Toolkit downloads and design audits: signed print links, the annotation kit SVG, audit validation, the capstone
// files and the audit on the page. No database.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"
import { JSDOM } from "jsdom"
import { validateCourse } from "./course-content.mjs"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-toolkit-"))
try {
  const stub = path.join(temp, "server-only.js"); fs.writeFileSync(stub, "export {}")
  const bundle = async (entry, name) => { const out = path.join(temp, name); await build({ entryPoints: [entry], outfile: out, bundle: true, platform: "node", format: "esm", alias: { "server-only": stub } }); return import(pathToFileURL(out).href) }
  process.env.TOOLKIT_SIGNING_SECRET = "test-secret-not-real"
  const token = await bundle("lib/courses/toolkit-token.ts", "token.mjs")
  const t = token.toolkitToken("accessible-design", 60)
  assert.ok(token.verifyToolkitToken("accessible-design", t), "a fresh token verifies")
  assert.ok(!token.verifyToolkitToken("was-crash-course", t), "a token is bound to its course")
  assert.ok(!token.verifyToolkitToken("accessible-design", t.replace(/.$/, (c) => (c === "A" ? "B" : "A"))), "a tampered token fails")
  assert.ok(!token.verifyToolkitToken("accessible-design", token.toolkitToken("accessible-design", -5)), "an expired token fails")
  assert.ok(!token.verifyToolkitToken("accessible-design", null))

  const kit = await bundle("lib/courses/annotation-kit.ts", "kit.mjs")
  const svg = kit.annotationKitSvg("Accessible Design for Designers")
  const doc = new JSDOM(svg, { contentType: "image/svg+xml" }).window.document
  assert.equal(doc.documentElement.nodeName, "svg", "well-formed SVG")
  for (const id of ["heading-h1", "landmark-main", "focus-1", "focus-24", "name-callout", "alt-callout", "role-button", "state-expanded", "key-esc", "target-24", "note-reduced-motion"]) assert.ok(doc.getElementById(id), `named layer ${id}`)
  assert.ok(doc.querySelector("title")?.textContent.includes("annotation kit"), "the file has a title")

  // Audits validate: a valid audit passes; unsafe or incomplete ones fail.
  const el = (id, extra = {}) => ({ id, kind: "box", x: 0, y: 0, w: 10, h: 10, name: `Element ${id}`, ...extra })
  const audit = { type: "audit", title: "Audit", intro: "Find the 1 issue.", alt: "A screen.", canvas: { w: 100, h: 100 }, elements: [el("a", { issue: { title: "Low contrast", sc: "1.4.3 Contrast (Minimum) (AA)", explanation: "Why." } }), el("b")] }
  const course = (blocks) => ({ slug: "s", chapters: [{ key: "a", blocks }], sections: [{ ref: "I.A", domain: 1, title: "A" }], questions: [{ id: "q1", set: "drill", d: 1, sec: "I.A", stem: "Q?", exp: "E", options: ["a", "b", "c", "d"], answer: 0 }], flashcards: [] })
  assert.deepEqual(validateCourse(course([audit])), [])
  assert.ok(validateCourse(course([{ ...audit, elements: [el("a"), el("a")] }])).length, "duplicate ids fail")
  assert.ok(validateCourse(course([{ ...audit, elements: [el("a")] }])).length, "an audit needs at least one issue")
  assert.ok(validateCourse(course([{ ...audit, elements: [el("a", { kind: "script", issue: audit.elements[0].issue })] }])).length, "unknown element kinds fail")
  assert.ok(validateCourse(course([{ ...audit, elements: [el("a", { name: undefined, issue: audit.elements[0].issue })] }])).length, "selectable elements need a name")

  // Build notes, reasons and the marked solution are optional, but never half filled in.
  const withSolution = { ...audit, elements: [{ ...audit.elements[0], buildNote: "Coded as a link.", fixed: { color: "#111827", name: "dark text" } }, el("b", { pass: "It is 7:1.", fixed: null }), el("c", { pass: "Fine." })], fixedCanvas: { w: 100, h: 120 }, fixedExtra: [{ id: "ring", kind: "box", x: 0, y: 0, w: 20, h: 20 }], annotations: [{ n: 1, target: "a", text: "Heading level 1: Title", focus: 1 }, { n: 2, target: "ring", text: "Focus ring" }] }
  assert.deepEqual(validateCourse(course([withSolution])), [])
  const broken = (patch) => validateCourse(course([{ ...withSolution, ...patch }])).length
  const swap = (patch) => ({ elements: [{ ...withSolution.elements[0], ...patch }, ...withSolution.elements.slice(1)] })
  assert.ok(broken(swap({ pass: "Fine." })), "an element with an issue cannot also be fine")
  assert.ok(broken(swap({ buildNote: " " })), "a build note is not empty")
  assert.ok(broken(swap({ fixed: { kind: "script" } })) && broken(swap({ fixed: { w: "10" } })) && broken(swap({ fixed: { id: "x" } })), "a correction must still be a drawable element, with the same id")
  assert.ok(broken({ fixedExtra: [{ id: "a", kind: "box", x: 0, y: 0, w: 1, h: 1 }] }), "an added element needs its own id")
  assert.ok(broken({ annotations: [{ n: 1, target: "b", text: "Gone" }] }), "a handoff note cannot name an element that the correction removed")
  assert.ok(broken({ annotations: [{ n: 2, target: "a", text: "Starts at 2" }] }), "handoff notes are numbered from 1")
  assert.ok(broken({ annotations: [{ n: 1, target: "a", text: "A", focus: 1 }, { n: 2, target: "c", text: "B", focus: 1 }] }), "a focus position is used once")

  // Written answer fields: optional; ids are stable keys for saved answers.
  const activity = (reflection) => ({ ...course([audit]), chapters: [{ key: "a", blocks: [audit], activities: [{ id: "act", version: "1", kind: "case", title: "T", brief: "B", steps: [{ id: "s1", options: [{ id: "a", text: "A", feedback: "F" }, { id: "b", text: "B", feedback: "F" }], answer: "a" }], reflection: { prompt: "P", criteria: ["C"], example: "E", ...reflection }, transfer: { options: [{ text: "A", feedback: "F" }, { text: "B", feedback: "F" }], answer: 0 } }] }] })
  const field = (id, extra = {}) => ({ id, label: "Label", example: "Example", ...extra })
  assert.deepEqual(validateCourse(activity({})), [])
  assert.deepEqual(validateCourse(activity({ fields: [field("focus-order", { hint: "Number every stop." }), field("headings")] })), [])
  for (const [fields, why] of [[[], "not empty"], [[field("a"), field("a")], "unique ids"], [[field("Focus Order")], "kebab-case ids"], [[field("a", { example: "" })], "an example"], [[field("a", { hint: "" })], "no empty hint"]]) assert.ok(validateCourse(activity({ fields })).length, `written answer fields: ${why}`)

  // Video blocks: only a complete, https-linked YouTube reference with a written summary is accepted.
  const video = { type: "video", provider: "youtube", videoId: "abcDEF12345", title: "Demo", duration: "3:41", credit: "Publisher", license: "Creative Commons Attribution", url: "https://www.youtube.com/watch?v=abcDEF12345", sourceUrl: "https://example.org/post", summary: "What the video shows." }
  assert.deepEqual(validateCourse(course([video])), [])
  assert.ok(validateCourse(course([{ ...video, videoId: "short" }])).length, "a video needs an 11-character id")
  assert.ok(validateCourse(course([{ ...video, summary: "" }])).length, "a video needs a written summary")
  assert.ok(validateCourse(course([{ ...video, url: "http://insecure.example" }])).length, "video links must be https")
  assert.ok(validateCourse(course([{ ...video, provider: "other" }])).length, "only the known provider is accepted")

  // Capstone files: the working file carries the flawed design and its build notes, and nothing else. The
  // solution shows each screen before and after, the findings, and the annotated screen.
  const drawing = await bundle("lib/courses/audit-svg.ts", "audit-svg.mjs")
  const screen = { title: "Home <page>", canvas: { w: 400, h: 300 }, elements: [
    { id: "logo", kind: "text", x: 20, y: 20, w: 200, h: 30, text: "Clinic & co", size: 22, weight: 700, color: "#111827", name: "Logo text, dark on white", buildNote: "Links to the home page.", pass: "PASS-REASON" },
    { id: "cta", kind: "button", x: 20, y: 80, w: 160, h: 44, text: "Book now", fill: "#9ca3af", color: "#ffffff", name: "Button", buildNote: "Coded as a <div>.", issue: { title: "Low contrast label", sc: "1.4.3 Contrast (Minimum) (AA)", explanation: "White on light gray is hard to read for people with low vision. Darken the button fill until the label reaches 4.5:1." }, fixed: { fill: "#1e3a8a", text: "Book a visit", name: "white on navy." } },
    { id: "search", kind: "icon", x: 300, y: 20, w: 18, h: 18, icon: "search", color: "#111827", name: "Icon", issue: { title: "Target too small", sc: "2.5.8 Target Size (Minimum) (AA)", explanation: "The target is under 24 by 24 CSS px." }, fixed: { w: 44, h: 44 } },
    { id: "photo", kind: "image", x: 220, y: 80, w: 160, h: 120, fill: "#93c5fd", name: "Photo", fixed: null },
    { id: "bar", kind: "bar", x: 20, y: 200, w: 40, h: 60, fill: "#2563eb", pattern: "stripes", name: "Bar" },
    { id: "rule", kind: "line", x: 0, y: 290, w: 400, h: 0, selectable: false },
  ] }
  const solved = { ...screen, fixedCanvas: { w: 400, h: 340 }, fixedExtra: [{ id: "help", kind: "text", x: 20, y: 300, w: 200, h: 20, text: "Added help link", underline: true }], annotations: [{ n: 1, target: "cta", text: "Button name: the visible words", focus: 1 }, { n: 2, target: "help", text: "Help link", focus: 2 }] }
  const plain = drawing.auditScreensSvg({ heading: "Screens", note: "Note", screens: [solved, { ...solved, title: "Second" }] })
  const marked = drawing.auditScreensSvg({ heading: "Solution", note: "Note", screens: [solved], solution: true })
  const parse = (text) => new JSDOM(text, { contentType: "image/svg+xml" }).window.document
  for (const [label, text] of [["screens", plain], ["solution", marked]]) {
    const d = parse(text)
    assert.equal(d.documentElement.nodeName, "svg", `${label}: well-formed SVG`)
    assert.ok(d.getElementById("s1-cta") && d.getElementById("s1-logo") && d.getElementById("s1-design"), `${label}: elements are named layers`)
    const ids = [...d.querySelectorAll("[id]")].map((e) => e.id)
    assert.equal(new Set(ids).size, ids.length, `${label}: ids are unique`)
    assert.ok(!/<script|\son[a-z]+=|javascript:/i.test(text), `${label}: nothing executable`)
  }
  assert.ok(plain.includes("Clinic &amp; co") && plain.includes("Home &lt;page&gt;") && plain.includes("Coded as a &lt;div&gt;."), "text is escaped")
  // Even when the solution is in the data it is given, the working file must not show any of it.
  for (const secret of ["Low contrast label", "1.4.3", "finding", "PASS-REASON", "Book a visit", "Added help link", "white on navy", "Button name"]) assert.ok(!plain.includes(secret), `the screens file does not reveal "${secret}"`)
  const plainDoc = parse(plain)
  assert.ok(plainDoc.getElementById("s2-cta"), "each screen gets its own layer prefix")
  assert.ok(plainDoc.getElementById("s1-build-note-1") && plainDoc.getElementById("s1-build-note-marker-2") && !plainDoc.getElementById("s1-build-note-3"), "every build note is printed with a number, on fine elements too")
  assert.ok(plainDoc.getElementById("s1-build-notes").textContent.includes("Logo text") && plainDoc.getElementById("s1-build-notes").textContent.includes("Links to the home page."), "a build note says which element it is about")
  const solutionDoc = parse(marked)
  assert.ok(solutionDoc.getElementById("s1-finding-1") && solutionDoc.getElementById("s1-finding-2") && !solutionDoc.getElementById("s1-finding-3"), "one numbered finding per issue")
  assert.ok(marked.includes("Low contrast label") && marked.includes("2.5.8 Target Size (Minimum) (AA)") && marked.includes("Corrected: white on navy."), "findings are listed with their criterion and the correction")
  assert.ok(solutionDoc.getElementById("s1-cta").textContent === "Book now" && solutionDoc.getElementById("s1-after-cta").textContent === "Book a visit", "the flawed and the corrected element are both drawn")
  assert.ok(solutionDoc.getElementById("s1-photo") && !solutionDoc.getElementById("s1-after-photo") && solutionDoc.getElementById("s1-after-help"), "removed elements go, added elements appear")
  assert.ok(solutionDoc.getElementById("s1-fix-1") && solutionDoc.getElementById("s1-fix-2"), "each fix carries the number of its finding")
  assert.ok(solutionDoc.getElementById("a1-annotation-1") && solutionDoc.getElementById("a1-focus-2") && solutionDoc.getElementById("a1-handoff-2"), "the annotated screen has notes and a focus order")
  assert.deepEqual(drawing.wrapAuditText("one two three four", 70, 16), ["one two", "three", "four"])

  // The lesson itself is sent to the browser whole, so the solution must be taken out of it first.
  const lesson = [{ type: "p", text: "Text" }, { type: "audit", intro: "I", alt: "A", ...solved }]
  const open = drawing.withoutAuditSolutions(lesson)
  const sent = JSON.stringify(open)
  for (const secret of ["fixed", "annotations", "Book a visit", "Added help link", "white on navy", "Button name"]) assert.ok(!sent.includes(secret), `a lesson page does not carry "${secret}"`)
  assert.ok(sent.includes("PASS-REASON") && sent.includes("Coded as a <div>.") && sent.includes("Low contrast label"), "what the audit itself shows stays")
  assert.ok(lesson[1].elements[1].fixed && lesson[1].annotations.length === 2, "the stored lesson is not changed")
  assert.ok(/withoutAuditSolutions\(/.test(fs.readFileSync("components/courses/lesson-view.tsx", "utf8")), "the lesson page removes the solution before it renders")

  const study = await bundle("app/api/courses/[slug]/toolkit/case-study.ts", "case-study.mjs")
  const studyDoc = parse(study.caseStudySvg("Design & access"))
  for (const id of ["problem", "scope", "finding-3", "before", "after", "option-b", "decision", "annotated", "testing"]) assert.ok(studyDoc.getElementById(id), `case study area ${id}`)

  // The audit on the page, in a synthetic DOM.
  const dom = new JSDOM('<!doctype html><html lang="en"><head><title>Audit test</title></head><body><main><h1>Course</h1><h2>Lesson</h2><div id="root"></div></main></body></html>', { url: "https://example.com/courses/demo/learn/chapters/capstone" })
  for (const name of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "MouseEvent"]) Object.defineProperty(globalThis, name, { value: dom.window[name], configurable: true, writable: true })
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }
  globalThis.requestAnimationFrame = (callback) => setTimeout(callback, 0)
  const uiFile = path.join(temp, "audit-ui.mjs")
  await build({ stdin: { contents: 'export { createElement, act, Fragment } from "react"; export { createRoot } from "react-dom/client"; export { DesignAudit } from "./components/courses/design-audit";', resolveDir: process.cwd(), loader: "tsx" }, outfile: uiFile, bundle: true, platform: "node", format: "esm", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "silent" })
  const { createElement, act, Fragment, createRoot, DesignAudit } = await import(pathToFileURL(uiFile).href)
  const elements = open[1].elements
  let owner = "person-one"
  const audits = () => createElement(Fragment, null, ["c1-4", "c1-7"].map((headingId, i) => createElement(DesignAudit, { key: headingId, headingId, owner, title: `Screen ${i + 1}`, intro: "Look.", alt: "A screen.", canvas: screen.canvas, elements })))
  const mount = async () => { const root = createRoot(document.getElementById("root")); await act(async () => root.render(audits())); return root }
  const part = (i) => document.querySelectorAll("section")[i]
  const press = async (i, label) => { const node = [...part(i).querySelectorAll("button")].find((b) => b.textContent.startsWith(label)); assert.ok(node, `button ${label}`); await act(async () => node.click()) }
  const tick = async (i, label) => { const node = [...part(i).querySelectorAll("label")].find((l) => l.textContent.startsWith(label)); assert.ok(node, `element ${label}`); await act(async () => node.querySelector("input").click()) }
  const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 5)) })
  let root = await mount()
  assert.ok(part(0).textContent.includes("Logo text, dark on white. Build note: Links to the home page."), "a build note follows the element name inside its label")
  assert.ok(!part(0).textContent.includes("PASS-REASON") && !part(0).textContent.includes("Low contrast label"), "nothing is given away before the check")
  await tick(0, "Logo text"); await tick(0, "Button")
  await press(0, "Check my audit"); await settle()
  assert.ok(document.activeElement === part(0).querySelector("h4"), "focus moves to the result")
  assert.ok(part(0).textContent.includes("You found 1 of 2 issues and flagged 1 element that is fine."))
  assert.ok(part(0).textContent.includes("Why it is fine: PASS-REASON"), "a wrong pick is explained")
  assert.ok(!document.body.textContent.includes("First pass on all"), "no lesson score until every audit is checked")
  await press(0, "Start again")
  assert.ok(part(0).textContent.includes("First pass on this screen: 1 of 2 issues found") && part(0).textContent.includes("0 selected"), "starting again keeps the first-pass score")
  await tick(0, "Button"); await tick(0, "Icon"); await press(0, "Check my audit")
  await tick(1, "Icon"); await tick(1, "Button"); await press(1, "Check my audit")
  assert.ok(part(0).textContent.includes("First pass on all 2 screens: 3 of 4 issues found") && part(1).textContent.includes("First pass on all 2 screens: 3 of 4 issues found"), "the lesson score adds up first passes, not second tries")
  await act(async () => root.unmount())
  root = await mount()
  assert.ok(part(0).textContent.includes("You found 2 of 2 issues") && part(1).textContent.includes("First pass on all 2 screens: 3 of 4 issues found"), "results are still there after a reload")
  // Someone else signs in on the same browser: no ticks, no answers and no score of the first person.
  await act(async () => root.unmount()); owner = "person-two"; root = await mount()
  assert.ok(part(0).textContent.includes("0 selected") && !document.body.textContent.includes("First pass on") && !document.body.textContent.includes("PASS-REASON"), "another person starts from nothing")
  await act(async () => root.unmount()); owner = "person-one"; root = await mount()
  assert.ok(part(0).textContent.includes("You found 2 of 2 issues"), "and the first person's results are still theirs")
  const axe = (await import("axe-core")).default
  const found = await axe.run(document, { rules: { "color-contrast": { enabled: false } } })
  assert.deepEqual(found.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((node) => node.target) })), [], "the audit has no detectable structural accessibility violations")
  await act(async () => root.unmount())
  // Storage that throws (blocked cookies, private windows) changes nothing else.
  Object.defineProperty(dom.window, "localStorage", { get() { throw new Error("blocked") }, configurable: true })
  root = await mount()
  await tick(0, "Button"); await press(0, "Check my audit"); await settle()
  assert.ok(part(0).textContent.includes("You found 1 of 2 issues"), "the audit works without storage")
  await act(async () => root.unmount())
  dom.window.close()

  console.log("Toolkit checks passed: signed print links (course-bound, expiring, tamper-proof), annotation kit layers, design audit, written answer and video validation, capstone design files with the solution kept out of the working file and the lesson page, the case study template, and the audit on the page with saved results.")
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
// React's bundled scheduler can keep this process open. A failed assertion has already been thrown by now.
process.exit(0)
