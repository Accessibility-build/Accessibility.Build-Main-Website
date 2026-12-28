// Final exam engine: paper drawing, no key in the browser view, grading, generated variants. No database.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-exam-"))
try {
  const bundle = async (entry, name) => { const out = path.join(temp, name); await build({ entryPoints: [entry], outfile: out, bundle: true, platform: "node", format: "esm" }); return import(pathToFileURL(out).href) }
  const paperMod = await bundle("lib/courses/exam-paper.ts", "paper.mjs")
  const variants = await bundle("lib/courses/exam-variants.ts", "variants.mjs")
  const model = await bundle("lib/courses/progress-model.ts", "model.mjs")
  const { buildPaper, viewPaper, gradePaper, isMarkable, paperQuestionIds, sanitizeAnswers, spreadCounts, studyTopics } = paperMod
  const { renderVariant, VARIANT_SECTIONS, ratioOf } = variants

  // A synthetic bank: 16 sections x 8 questions; correct option is index 0 in the source.
  const sections = ["I.A", "I.B", "I.C", "I.D", "I.E", "I.F", "II.A", "II.B", "II.C", "II.D", "II.E", "II.F", "III.A", "III.B", "III.C", "III.D"]
  const bank = sections.flatMap((sec) => Array.from({ length: 8 }, (_, i) => ({ id: `${sec}-${i}`, sec, stem: `Question ${sec} ${i}?`, options: [`right ${sec}${i}`, `wrong a ${sec}${i}`, `wrong b ${sec}${i}`, `wrong c ${sec}${i}`], answer: 0 })))
  let seed = 42; const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

  const paper = buildPaper({ bank, counts: spreadCounts(sections, 48, random), seen: new Set(), random })
  assert.equal(paper.length, 48, "48 questions")
  const perSec = {}
  const view = viewPaper(paper)
  const graded = gradePaper(paper, {}, 80)
  for (const [sec, s] of Object.entries(graded.sections)) perSec[sec] = s.total
  assert.deepEqual(Object.values(perSec), Array(16).fill(3), "3 per section")
  assert.equal(paper.filter((p) => p.k === "v").length, Object.keys(VARIANT_SECTIONS).length, "one generated question per templated section")
  assert.ok(view.every((q) => !("answer" in q) && !("sec" in q) && !("id" in q)), "the browser view carries no key, section or id")
  assert.ok(!JSON.stringify(view).includes('"answer"'))
  assert.ok(view.every((q) => q.options.length === 4 && new Set(q.options).size === 4))

  // Perfect answers pass; a blank paper fails; 80% is the line (39 of 48).
  const perfect = Object.fromEntries(paper.map((item, i) => [String(i), item.o.indexOf(item.k === "b" ? 0 : renderVariant(item.t, item.s).answer)]))
  const best = gradePaper(paper, perfect, 80)
  assert.equal(best.correct, 48); assert.ok(best.passed)
  assert.equal(gradePaper(paper, {}, 80).passed, false)
  const keys = Object.keys(perfect)
  const wrongOne = (n) => Object.fromEntries(keys.map((k, i) => [k, i < n ? (perfect[k] + 1) % 4 : perfect[k]]))
  assert.equal(gradePaper(paper, wrongOne(9), 80).passed, true, "39 of 48 (81%) passes")
  assert.equal(gradePaper(paper, wrongOne(10), 80).passed, false, "38 of 48 (79%) fails")

  // Option order is shuffled per paper, and retakes prefer unseen questions.
  const seen = new Set(paperQuestionIds(paper))
  const second = buildPaper({ bank, counts: spreadCounts(sections, 48, random), seen, random })
  const reused = paperQuestionIds(second).filter((id) => seen.has(id)).length
  assert.equal(reused, 0, "with enough questions, a retake reuses none")
  assert.ok(paper.some((p) => p.o.join() !== "0,1,2,3"), "options are shuffled")

  // Renewal paper: 24 questions, every section at least once, no section more than twice.
  const counts = spreadCounts(sections, 24, random)
  assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), 24)
  assert.ok(Object.values(counts).every((n) => n === 1 || n === 2))
  const renewal = buildPaper({ bank, counts, seen: new Set([...seen, ...paperQuestionIds(second)]), random })
  assert.equal(renewal.length, 24)
  const renewalSecs = gradePaper(renewal, {}, 80).sections
  assert.equal(Object.keys(renewalSecs).length, 16, "every section appears")

  // A course with more sections keeps a 48-question paper: every section two or three times.
  const wide = [...sections, "I.G", "II.G", "II.H", "III.E", "III.F", "III.G"]
  const wideCounts = spreadCounts(wide, 48, random)
  assert.equal(Object.keys(wideCounts).length, 22)
  assert.equal(Object.values(wideCounts).reduce((a, b) => a + b, 0), 48, "48 questions over 22 sections")
  assert.ok(Object.values(wideCounts).every((n) => n === 2 || n === 3), "an even share, then one extra for a few sections")
  assert.equal(Object.values(wideCounts).filter((n) => n === 3).length, 4)
  const wideRenewal = spreadCounts(wide, 24, random)
  assert.equal(Object.values(wideRenewal).reduce((a, b) => a + b, 0), 24)
  assert.ok(Object.values(wideRenewal).every((n) => n === 1 || n === 2), "renewal still reaches every section")
  assert.deepEqual(spreadCounts([], 48, random), {})

  // Readiness check: one question per section in section order, only from the readiness pool.
  const { drawReadiness } = await bundle("lib/courses/readiness.ts", "readiness.mjs")
  const secs = [{ ref: "I.A", domain: 1, title: "A" }, { ref: "I.B", domain: 1, title: "B" }, { ref: "II.A", domain: 2, title: "C" }]
  const rq = (id, sec, use) => ({ id, sec, use, set: "drill", d: 1, secTitle: "", ref: sec, stem: "Q?", options: ["a", "b", "c", "d"], answer: 0, exp: "", page: "" })
  const pool = [rq("r1", "I.A", "readiness"), rq("r2", "I.A", "readiness"), rq("lesson", "I.A"), rq("r3", "II.A", "readiness"), rq("lesson2", "I.B")]
  assert.deepEqual(drawReadiness(pool, secs, () => 0).map((q) => q.id), ["r1", "r3"], "lesson checks are never drawn; a section with no readiness question is skipped")
  assert.deepEqual(drawReadiness(pool, secs, (n) => n - 1).map((q) => q.id), ["r2", "r3"])
  assert.deepEqual(drawReadiness(pool, secs, () => 99).map((q) => q.id), ["r2", "r3"], "an out-of-range pick is clamped")
  assert.deepEqual(drawReadiness([], secs, () => 0), [])

  // Browser answers are sanitized: no out-of-range positions or options.
  assert.deepEqual(sanitizeAnswers({ 0: 1, 1: 7, 99: 2, x: 1, 2: -1, 3: 2.5 }, 48), { 0: 1 })

  // Generated questions: deterministic, four distinct options, and the keyed answer independently correct.
  const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  for (const type of Object.keys(VARIANT_SECTIONS)) {
    for (let s = 1; s <= 400; s++) {
      const q = renderVariant(type, s * 7777)
      assert.deepEqual(q, renderVariant(type, s * 7777), `${type} is deterministic`)
      assert.equal(new Set(q.options).size, 4, `${type} options distinct`)
      assert.ok(q.answer >= 0 && q.answer < 4)
      const right = q.options[q.answer]
      if (type === "contrast-text" || type === "focus-contrast") {
        const [fg, bg] = q.stem.match(/#[0-9A-F]{6}/g).slice(type === "contrast-text" ? 0 : 0, 2).map(hexToRgb)
        const colors = type === "contrast-text" ? [fg, bg] : [bg, fg]
        const r = ratioOf(...colors)
        assert.ok(right.includes(`${(Math.floor(r * 100) / 100).toFixed(2)}:1`), `${type} keyed option states the true ratio`)
        if (type === "contrast-text") {
          const px = Number(q.stem.match(/(\d+) px (bold|regular)/)[1]); const bold = q.stem.includes(" px bold")
          const large = px >= 24 || (bold && px >= 18.67)
          assert.ok(right.includes(large ? "large text, which needs 3:1" : "normal text, which needs 4.5:1"), "correct size category")
          assert.equal(right.startsWith("It passes"), r >= (large ? 3 : 4.5), "correct verdict")
          assert.ok(Math.abs(r - (large ? 3 : 4.5)) >= 0.19, "never near the threshold")
        } else {
          assert.equal(right.startsWith("It is enough"), r >= 3)
          assert.ok(right.endsWith("needs 3:1."), "the focus rule is 3:1")
        }
      }
      if (type === "target-size") {
        const [, size, gap] = q.stem.match(/is (\d+) by \d+ CSS px with (\d+) CSS px/).map(Number)
        const expected = size >= 24 ? "at least 24 by 24" : size + gap >= 24 ? "spacing exception" : "circles overlap"
        assert.ok(right.includes(expected), `target ${size}/${gap}`)
      }
      if (type === "text-spacing") {
        const f = Number(q.stem.match(/is (\d+) px/)[1]); const n = (x) => `${Number((x * f).toFixed(2))} px`
        assert.equal(right, `Line height ${n(1.5)}, paragraph spacing ${n(2)}, letter spacing ${n(0.12)}, word spacing ${n(0.16)}`)
      }
      if (type === "reflow-zoom") {
        const w = Number(q.stem.match(/is (\d+) CSS px wide/)[1])
        assert.equal(right, `${Math.round((w / 320) * 100)}%`)
      }
    }
  }

  // The options must not give a generated question away: choosing the option most like the others, or the
  // longest one, stays close to chance. Before December 2026 the first solved two templates 93 to 100% of the time.
  const wordsOf = (o) => new Set(o.toLowerCase().match(/[a-z0-9.:]+/g))
  const alike = (a, b) => { const x = wordsOf(a), y = wordsOf(b); const both = [...x].filter((w) => y.has(w)).length; return both / (x.size + y.size - both) }
  const bestOf = (scores) => { const top = Math.max(...scores); return scores.flatMap((v, i) => (Math.abs(v - top) < 1e-9 ? [i] : [])) }
  for (const type of ["contrast-text", "focus-contrast"]) {
    let similar = 0, longest = 0
    const N = 2000
    for (let s = 1; s <= N; s++) {
      const q = renderVariant(type, s * 104729)
      const bySimilarity = bestOf(q.options.map((o, i) => q.options.reduce((t, p, j) => t + (i === j ? 0 : alike(o, p)), 0)))
      const byLength = bestOf(q.options.map((o) => o.length))
      if (bySimilarity.includes(q.answer)) similar += 1 / bySimilarity.length
      if (byLength.includes(q.answer)) longest += 1 / byLength.length
    }
    assert.ok(similar / N < 0.4, `${type}: the most similar option is right ${Math.round((similar / N) * 100)}% of the time`)
    assert.ok(longest / N < 0.4, `${type}: the longest option is right ${Math.round((longest / N) * 100)}% of the time`)
  }

  // An attempt keeps its own questions: retiring or rewording a question later cannot break or change it.
  assert.deepEqual(viewPaper(paper), view, "a paper is shown from what was stored with it")
  assert.equal(gradePaper(paper, perfect, 80).correct, 48, "and graded from it")
  const oldPaper = paper.map(({ q: _q, ...item }) => item)
  // Papers from before December 2026 hold ids and seeds only. They are never marked by looking those up, because
  // the question may have been retired or reworded since: the attempt is closed and given back (test-exam-db.mts).
  assert.equal(isMarkable(paper), true)
  assert.equal(isMarkable(oldPaper), false)
  assert.equal(isMarkable([...paper.slice(1), oldPaper[0]]), false, "one question without its text is enough")
  assert.equal(isMarkable([]), false)
  assert.throws(() => gradePaper(oldPaper, perfect, 80)); assert.throws(() => viewPaper(oldPaper))
  assert.ok(!JSON.stringify(viewPaper(paper)).includes("topic"), "topics stay on the server until the attempt is over")

  // What to study: topics of missed questions only, grouped by section, never the question.
  const topical = bank.map((q) => ({ ...q, topic: `Topic ${q.id}` }))
  const drawn = buildPaper({ bank: topical, counts: spreadCounts(sections, 48, random), seen: new Set(), random })
  const right = Object.fromEntries(drawn.map((item, i) => [String(i), item.o.indexOf(item.q.answer)]))
  assert.deepEqual(studyTopics(drawn, right), {}, "nothing to study after a perfect paper")
  const missedOne = { ...right, 0: (right[0] + 1) % 4 }
  assert.deepEqual(studyTopics(drawn, missedOne), { [drawn[0].q.sec]: [drawn[0].q.topic] })
  assert.equal(Object.values(studyTopics(drawn, {})).flat().length, 48, "unanswered questions count as missed")
  assert.deepEqual(studyTopics(oldPaper, {}), {}, "an old paper names nothing to study, rather than guessing")

  // After a failed round only the lessons on missed topics are unread again; everything else stays as it was.
  const progress = { chaptersDone: ["a", "b", "c"], study: { notes: { a: "My note" }, bookmarks: ["a-1"], lastLocation: { chapterKey: "b", anchor: "c2-3" }, activities: { act: { version: "2", answers: { s1: "a" }, checked: ["s1", "transfer"], reflection: "My reasoning here", completedAt: "2026-11-21T00:00:00Z" } }, revisions: { "activity:act": 4 } } }
  const before = JSON.stringify(progress)
  const again = model.applyUnreadLessons(progress, ["b", "never-read"])
  assert.deepEqual(again.chaptersDone, ["a", "c"])
  assert.equal(again.study.lastLocation, undefined, "the course opens at the start of a lesson to read again, not inside it")
  assert.deepEqual({ ...again.study, lastLocation: progress.study.lastLocation }, progress.study, "notes, bookmarks, activities and answers are untouched")
  assert.equal(JSON.stringify(progress), before, "the saved progress is not changed in place")
  assert.deepEqual(model.applyUnreadLessons(progress, ["a"]).study.lastLocation, progress.study.lastLocation, "a place in another lesson is kept")
  assert.deepEqual(model.applyUnreadLessons(progress, []), progress, "nothing missed, nothing changed")
  assert.deepEqual(model.applyUnreadLessons({}, ["a"]), { chaptersDone: [] })

  // Which lessons those are. "Start here" shares the first topic's reference and is never one of them, and a topic with an
  // extra reference chapter leads to its main lesson only.
  const { lessonsForSections } = await bundle("lib/courses/outline.ts", "outline.mjs")
  const lessons = [{ key: "start-here", outlineRef: "I.A" }, { key: "one", outlineRef: "I.A" }, { key: "two", outlineRef: "I.B" }, { key: "two-extra", outlineRef: "I.B" }, { key: "three", objectiveRefs: ["II.A"] }]
  assert.deepEqual(lessonsForSections(lessons, ["II.A", "I.A", "I.A"]), ["one", "three"], "each once, in course order")
  assert.deepEqual(lessonsForSections(lessons, ["I.B"]), ["two"]); assert.deepEqual(lessonsForSections(lessons, ["IX.Z"]), []); assert.deepEqual(lessonsForSections([], ["I.A"]), [])

  // Refunds: the oldest attempts are used first, whatever order the two clocks wrote things down in.
  const { attemptsAfterPass, unusedAttempts } = await bundle("lib/courses/renewal-attempts.ts", "renewals.mjs")
  const at = (minute) => new Date(Date.UTC(2027, 0, 1, 0, minute)).toISOString()
  const bought = (minute, order, attempts = 3) => ({ at: at(minute), kind: "granted", order, attempts }), used = (minute) => ({ at: at(minute), kind: "used" })
  assert.equal(unusedAttempts([bought(0, "a")], "a"), 3)
  assert.equal(unusedAttempts([bought(0, "a"), used(1), used(2), used(3), bought(4, "b")], "a"), 0)
  assert.equal(unusedAttempts([bought(0, "a"), used(1), used(2), used(3), bought(4, "b"), used(5)], "b"), 2)
  assert.equal(unusedAttempts([bought(0, "a"), { at: at(1), kind: "refunded", order: "a" }], "a"), 0, "never twice")
  assert.equal(unusedAttempts([bought(0, "a"), { at: at(1), kind: "refunded", order: "a" }, bought(2, "b"), used(3)], "b"), 2)
  assert.equal(unusedAttempts([used(0), bought(1, "a")], "a"), 2, "an attempt dated just before its own purchase still counts")
  assert.equal(unusedAttempts([bought(0, undefined, 2), bought(1, "a"), used(2)], "a"), 3, "support's attempts were there first")

  // One payment gives one mark: a pass ends what is left of the payment it came from, and of no other.
  const passed = (minute) => ({ ...used(minute), passed: true })
  assert.equal(attemptsAfterPass([bought(0, "a"), passed(1)], 2), 0, "passed at the first try: the other two end")
  assert.equal(attemptsAfterPass([bought(0, "a"), used(1), used(2), passed(3)], 0), 0)
  assert.equal(attemptsAfterPass([bought(0, "a"), bought(1, undefined, 2), passed(2)], 4), 2, "two from support stay for the next mark")
  assert.equal(attemptsAfterPass([bought(0, "a"), used(1), used(2), used(3), bought(4, "b"), passed(5)], 2), 0)
  assert.equal(attemptsAfterPass([passed(0), bought(1, "a")], 2), 0, "also when the two clocks disagree")
  assert.equal(attemptsAfterPass([passed(0)], 2), 0, "attempts with no payment on record end too")
  assert.equal(unusedAttempts([bought(0, "a"), passed(1)], "a"), 0, "so a refund after the pass takes nothing from a later payment")
  assert.equal(unusedAttempts([bought(0, "a"), passed(1), bought(2, "b"), used(3)], "b"), 2)

  console.log("Exam checks passed: 48-question stratified papers, no key in the browser view, 80% pass line, unseen-first retakes, answer sanitizing, 2,000 generated questions verified independently and not guessable from their wording, attempts that keep their own questions, study topics, the lessons to read again, and one mark for each payment.")
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
