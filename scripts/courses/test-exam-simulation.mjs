// Full practice exams under exam conditions: the rules (paper, bands, study advice) and a whole
// sitting in the page. Synthetic course fixtures only; no private paid content or learner records.
import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"
import { JSDOM } from "jsdom"

const require = createRequire(import.meta.url)
const temp = await mkdtemp(join(tmpdir(), "course-exam-simulation-"))
await build({ entryPoints: ["exam-simulation", "practice-engine", "practice-state", "attempt-validation"].map((f) => `lib/courses/${f}.ts`), bundle: true, platform: "node", format: "cjs", outdir: temp, logLevel: "silent" })
const sim = require(join(temp, "exam-simulation.js"))
const state = require(join(temp, "practice-state.js"))
const { validateAttempt } = require(join(temp, "attempt-validation.js"))
const { mountPractice } = require(join(temp, "practice-engine.js"))

let made = 0
const question = (set, d, sec, answerText = `Right answer ${made}`) => {
  const n = made++
  const answer = n % 4
  const options = [0, 1, 2, 3].map((k) => (k === answer ? answerText : `Wrong ${n}-${k}`))
  return { id: `q-${n}`, set, d, sec, secTitle: `Section ${sec}`, ref: sec, page: "1", version: "v1", stem: `Synthetic question ${n}?`, options, answer, exp: "Synthetic explanation.", lessonKey: `lesson-${sec.toLowerCase().replace(".", "-")}` }
}
const layout = { 1: { "I.A": 20, "I.B": 9, "I.C": 3 }, 2: { "II.A": 14, "II.B": 14 }, 3: { "III.A": 7, "III.B": 6 } }
const questions = Object.entries(layout).flatMap(([d, secs]) => Object.entries(secs).flatMap(([sec, n]) => Array.from({ length: n }, () => question("drill", Number(d), sec))))
questions.push(...["A", "B"].flatMap((set) => [question(set, 1, "I.A"), question(set, 1, "I.B"), question(set, 2, "II.A"), question(set, 3, "III.A")]))
const byId = new Map(questions.map((q) => [q.id, q]))
const COUNTS = [10, 10, 5]

try {
  // Sharing places
  for (const [sizes, total] of [[[20, 9, 3], 10], [[1, 1, 1], 3], [[100, 1, 1], 5], [[5, 5], 40], [[0, 4], 2], [[50, 3, 3, 3], 5]]) {
    const shares = sim.sharePlaces(sizes, total)
    assert.equal(shares.reduce((a, b) => a + b, 0), Math.min(total, sizes.reduce((a, b) => a + b, 0)), `every place is given: ${sizes}/${total} -> ${shares}`)
    shares.forEach((n, i) => assert(n >= 0 && n <= sizes[i], `never more than a section has: ${shares}`))
    if (total >= sizes.length) shares.forEach((n, i) => assert(!sizes[i] || n >= 1, `every section is on the paper: ${shares}`))
  }

  // Mixed papers
  const usage = new Map()
  for (let run = 0; run < 200; run++) {
    const ids = sim.drawMixedPaper(questions, COUNTS)
    assert.equal(new Set(ids).size, 25, "no question appears twice")
    const paper = ids.map((id) => byId.get(id))
    assert(paper.every((q) => q.set === "drill"), "reserved mock questions are never used")
    assert.deepEqual([1, 2, 3].map((d) => paper.filter((q) => q.d === d).length), COUNTS, "the published share of each domain")
    assert.equal(new Set(paper.map((q) => q.sec)).size, 7, "every section is on the paper")
    ids.forEach((id) => usage.set(id, (usage.get(id) ?? 0) + 1))
  }
  assert.equal(usage.size, questions.filter((q) => q.set === "drill").length, "every drill can be drawn")
  const first = sim.drawMixedPaper(questions, COUNTS)
  const second = sim.drawMixedPaper(questions, COUNTS, Object.fromEntries(first.map((id) => [id, 1])))
  const repeats = second.filter((id) => first.includes(id))
  assert(repeats.every((id) => { const { sec } = byId.get(id); return questions.filter((q) => q.set === "drill" && q.sec === sec && !first.includes(q.id)).every((q) => second.includes(q.id)) }), "a question comes back only when its section has nothing unseen left")
  const twins = [...Array.from({ length: 6 }, () => question("drill", 1, "I.A", "Operable")), ...Array.from({ length: 6 }, () => question("drill", 1, "I.A"))]
  for (let run = 0; run < 50; run++) {
    const ids = sim.drawMixedPaper(twins, [6, 0, 0])
    assert.equal(ids.length, 6)
    assert(ids.filter((id) => twins.find((q) => q.id === id).options.includes("Operable")).length <= 1, "questions with the same answer are kept apart while there is a choice")
  }
  assert.equal(sim.drawMixedPaper(twins, [12, 0, 0]).length, 12, "and used when there is none")

  // Bands, advice and pace
  assert.deepEqual([[80, 100], [79, 100], [65, 100], [64, 100], [0, 0]].map(([a, b]) => sim.domainBand(a, b)), ["strong", "close", "close", "weak", "weak"])
  const [a1, a2, b1, c1] = [question("drill", 1, "I.A"), question("drill", 1, "I.A"), question("drill", 1, "I.B"), question("drill", 2, "II.A")]
  const targets = sim.studyTargets({ questions: [a1, a2, b1, c1], answers: { [c1.id]: c1.answer, [b1.id]: (b1.answer + 1) % 4 } })
  assert.deepEqual(targets.map((t) => [t.sec, t.correct, t.total, t.lessonKey]), [["I.A", 0, 2, "lesson-i-a"], ["I.B", 0, 1, "lesson-i-b"]], "most marks lost first; a perfect section is not listed")
  assert.deepEqual(sim.pace(3600, 50, 100, 7200), { used: 72, allowed: 72 })
  assert.deepEqual(sim.pace(0, 0, 100, 0), { used: 0, allowed: 0 })

  // Stored shapes
  const session = state.makeSession({ title: "Mock Exam A", mode: "exam", conditions: "exam", ids: [a1.id], limit: 7200, edition: "1", questions: [a1] })
  assert.equal(state.reconcileSession(structuredClone(session), [a1], "1").session.conditions, "exam", "exam conditions survive a reload")
  assert.equal(state.reconcileSession({ ...session, conditions: "nonsense" }, [a1], "1").session.conditions, undefined)
  const snapshot = state.finishSnapshot(session, [a1])
  assert.equal(validateAttempt(JSON.parse(JSON.stringify(snapshot))).conditions, "exam", "the server keeps the conditions")
  assert.equal(state.historyEntry(snapshot, []).conditions, "exam")
  assert.equal("conditions" in state.finishSnapshot(state.makeSession({ title: "Quick quiz", mode: "study", ids: [a1.id], edition: "1", questions: [a1] }), [a1]), false)

  // A whole sitting
  const dom = new JSDOM("<!doctype html><html><body><div id='root'></div></body></html>", { url: "https://example.test/courses/example/learn/practice" })
  Object.assign(globalThis, { window: dom.window, document: dom.window.document, CustomEvent: dom.window.CustomEvent })
  dom.window.scrollTo = () => {}
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true }
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new dom.window.Event("close")) }
  const root = document.querySelector("#root")
  root.innerHTML = '<div data-practice-main></div><div data-practice-live></div><dialog><h2 data-dlg-title tabindex="-1"></h2><div data-dlg-body></div><div data-dlg-btns></div></dialog>'
  const attempts = []
  let saved = null
  const mount = (initial = {}) => mountPractice({
    root, slug: "example", edition: "1", courseTitle: "Synthetic course",
    exam: { name: "Example", domains: { 1: "Domain names stay hidden one", 2: "Domain names stay hidden two", 3: "Domain names stay hidden three" }, weights: [40, 40, 20], mock: COUNTS, quick: [1, 1, 1] },
    bank: { questions, flashcards: [], sections: Object.entries(layout).flatMap(([d, secs]) => Object.keys(secs).map((ref) => ({ ref, domain: Number(d), title: `Section ${ref}` }))) },
    initial, onSave(value) { saved = value }, onRoute() {}, async onAttempt(value) { attempts.push(value); return true }, async onLoadAttempt() { return attempts[0] }, async onListAttempts() { return { attempts: [], nextOffset: null } },
  })
  let engine = mount()
  const main = () => root.querySelector("[data-practice-main]")
  const heading = () => main().querySelector("h1").textContent
  const find = (text) => [...root.querySelectorAll("button")].find((b) => b.textContent === text)
  const click = (text) => { const b = find(text); assert(b, `Missing button: ${text} on ${heading()}`); assert(!b.disabled, `Disabled button: ${text}`); b.click() }
  const examAttribute = () => document.documentElement.hasAttribute("data-course-exam")
  const choose = (k) => { const radio = main().querySelector(`input[name="opt"][value="${k}"]`); radio.checked = true; radio.dispatchEvent(new dom.window.Event("change")) }

  click("Set up Mixed Exam")
  click("Continue")
  assert.equal(heading(), "Before you start Mixed Exam")
  assert.equal(saved, null, "reading the instructions starts nothing")
  assert(main().textContent.includes("non-disclosure agreement"))
  assert.equal(examAttribute(), false)
  click("Start the exam")
  assert.equal(heading(), "Question 1 of 25")
  assert.equal(examAttribute(), true, "the course menu is hidden during the exam")
  for (const hidden of ["Domain names stay hidden", "Section ", "How confident are you"]) assert(!main().textContent.includes(hidden), `the exam does not show: ${hidden}`)
  for (const absent of ["Pause timer", "Question list", "Finish exam", "Check answer"]) assert(!find(absent), `not in exam conditions: ${absent}`)
  assert(main().querySelector("#timer"))
  const paper = () => { engine.suspend(); return saved.session }
  const ids = paper().ids
  engine.navigate({ session: saved.session.id })
  assert.equal(paper().everPaused, true, "leaving is recorded")
  engine.navigate({ session: saved.session.id })
  choose(byId.get(ids[0]).answer)
  click("Flag for review"); click("Next")
  choose((byId.get(ids[1]).answer + 1) % 4)
  click("Take a break")
  assert.equal(heading(), "You are taking a break")
  assert.equal(main().querySelectorAll('input[name="opt"]').length, 0, "a break hides the question")
  assert(main().querySelector("#timer"), "and the clock stays in view")
  click("Return to the exam")
  assert.equal(heading(), "Question 2 of 25")
  click("Review screen")
  assert.equal(heading(), "Review your answers")
  assert.equal(main().querySelectorAll(".navlist button").length, 25)
  click("Not answered (23)")
  assert.equal(main().querySelectorAll(".navlist button").length, 23)
  assert.equal(find("Not answered (23)").getAttribute("aria-pressed"), "true")
  click("Flagged (1)")
  const flagged = main().querySelectorAll(".navlist button")
  assert.deepEqual([...flagged].map((b) => b.getAttribute("aria-label")), ["Question 1, answered, flagged"])
  flagged[0].click()
  assert.equal(heading(), "Question 1 of 25", "the review screen goes back to the question")
  click("Review screen"); click("End exam")
  assert.match(root.querySelector("dialog").textContent, /End the exam\?.*23 of 25 questions are not answered/s)
  click("Keep working")
  assert.equal(heading(), "Review your answers")
  click("End exam"); click("Finish and see results")
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(examAttribute(), false, "the course menu is back")
  assert.equal(attempts.length, 1)
  assert.equal(attempts[0].conditions, "exam")
  assert.equal(attempts[0].correct, 1)
  assert.match(heading(), /Review: Mixed Exam/)
  assert(main().textContent.includes("Exam conditions"))
  assert(main().textContent.includes("What to study next"))
  assert(main().textContent.includes("Needs work: under 65%"))
  assert(!main().textContent.includes("Confidence:"), "no confidence was asked for, so none is shown")
  engine.suspend()
  assert(!(ids[0] in saved.missed) && !(ids[0] in saved.questionReview), "a right answer is not sent back for review")
  assert(ids[1] in saved.missed && ids[1] in saved.questionReview, "a wrong one is")
  assert.equal(saved.history[0].conditions, "exam")
  click("Drill this topic")
  assert.equal(heading(), "Topic practice")
  assert.equal(main().querySelectorAll('input[name="sec"]:checked').length, 1)
  engine.navigate({})
  assert(main().textContent.includes("Latest result: 4%"))

  // Time runs out while a break or the review screen is open
  for (const screen of ["Take a break", "Review screen"]) {
    engine.destroy()
    const running = state.makeSession({ title: "Mixed Exam", mode: "exam", conditions: "exam", ids: ids.slice(0, 5), limit: 7200, edition: "1", questions })
    engine = mount({ session: { ...running, left: 0.4 } })
    click("Resume")
    click(screen)
    await new Promise((resolve) => setTimeout(resolve, 1150))
    assert(root.querySelector("dialog").open && root.querySelector("dialog").textContent.includes("Time is up"), `time runs out during: ${screen}`)
    assert.equal(heading(), "Session paused", "the questions are hidden when time is up")
    click("Continue without timer")
    assert.match(heading(), /^Question 1 of 5/)
    assert.equal(main().querySelector("#timer"), null)
    click("Review screen"); click("End exam"); click("Finish and see results")
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(attempts.at(-1).timing.continuedUntimed, true)
  }
  engine.destroy()
  assert.equal(examAttribute(), false)
  dom.window.close()
  console.log("Exam simulation passed: balanced papers, unseen questions first, reserved mocks untouched, hidden topics, breaks, review screen, time up, results by domain and study advice.")
} finally { await rm(temp, { recursive: true, force: true }) }
