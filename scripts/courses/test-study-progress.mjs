// Exercises the actual React hook in a DOM, including Strict Mode and lost responses.
// Only synthetic study data and mocked HTTP requests are used.
import assert from "node:assert/strict"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"

const require = createRequire(import.meta.url)
const { JSDOM } = require("jsdom")
const React = require("react")
const { createRoot } = require("react-dom/client")
const { act } = React
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), "course-study-tests-"))
await fs.symlink(path.join(process.cwd(), "node_modules"), path.join(scratch, "node_modules"), "dir")
async function bundle(file, name) {
  const outfile = path.join(scratch, `${name}.cjs`)
  await build({ entryPoints: [file], outfile, bundle: true, platform: "node", format: "cjs", packages: "external" })
  return require(outfile)
}
const later = () => new Promise((resolve) => setImmediate(resolve))
const originalFetch = globalThis.fetch
const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://course.test" })
globalThis.window = dom.window
globalThis.document = dom.window.document
globalThis.localStorage = dom.window.localStorage
globalThis.sessionStorage = dom.window.sessionStorage
globalThis.IS_REACT_ACT_ENVIRONMENT = true
let mounted = null

try {
  await bundle("hooks/use-study-progress.ts", "hook")
  let useStudyProgress
  /** A new visit: the page's memory is empty and only the device's storage is left. */
  function loadPage() {
    const file = require.resolve(path.join(scratch, "hook.cjs"))
    delete require.cache[file]
    useStudyProgress = require(file).useStudyProgress
  }
  loadPage()
  const model = await bundle("lib/courses/progress-model.ts", "model")
  let state
  async function mount({ initial = {}, userId = "synthetic-user", strict = false, recordLocation = false } = {}) {
    const host = document.createElement("div")
    document.body.append(host)
    const root = createRoot(host)
    function Harness() {
      const current = useStudyProgress("synthetic-course", userId, initial)
      state = current
      React.useEffect(() => { if (recordLocation) current.change({ kind: "location", chapterKey: "lesson-one" }) }, [])
      return React.createElement("p", { role: "status" }, current.recovery ? "Recovery available" : current.status)
    }
    await act(async () => root.render(strict ? React.createElement(React.StrictMode, null, React.createElement(Harness)) : React.createElement(Harness)))
    mounted = { root, host }
  }
  async function unmount() {
    if (!mounted) return
    await act(async () => { mounted.root.unmount(); await later() })
    mounted.host.remove(); mounted = null
  }
  const acknowledge = (server, body) => {
    const question = body.change.kind === "check" ? { id: body.change.questionId, set: "drill", answer: 2 } : undefined
    const result = model.applyStudyChange(server.value, body.change, body.requestId, undefined, question)
    server.value = result.data
    return Response.json({ ok: true, revision: result.revision, progress: model.publicProgress(result.data) })
  }

  // Changes typed during a slow save remain separate from that immutable request.
  const slowServer = { value: {} }
  const slowCalls = []
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body)
    if (!slowCalls.length) return new Promise((resolve) => slowCalls.push({ body, resolve }))
    slowCalls.push({ body })
    return acknowledge(slowServer, body)
  }
  await mount()
  await act(async () => { state.change({ kind: "note", key: "lesson-one", text: "First draft" }); void state.flush() })
  await act(async () => {
    state.change({ kind: "note", key: "lesson-one", text: "Revised draft" })
    state.change({ kind: "note", key: "lesson-two", text: "Independent note" })
  })
  assert.equal(slowCalls.length, 1)
  await act(async () => { slowCalls[0].resolve(acknowledge(slowServer, slowCalls[0].body)); await state.flush() })
  assert.equal(slowCalls[1].body.change.baseRevision, 1)
  assert.equal(slowServer.value.study.notes["lesson-one"], "Revised draft")
  assert.equal(slowServer.value.study.notes["lesson-two"], "Independent note")
  assert.equal(state.status, "saved")
  await unmount()

  // Opening a lesson saves the place without a message; work, and any failure, is always reported.
  loadPage()
  const placeServer = { value: {} }
  globalThis.fetch = async (_url, init) => acknowledge(placeServer, JSON.parse(init.body))
  await mount({ recordLocation: true })
  assert.equal(state.message, "", "opening a lesson says nothing")
  await act(async () => { await state.flush() })
  assert.equal(placeServer.value.study.lastLocation.chapterKey, "lesson-one"); assert.equal(state.status, "saved")
  assert.equal(state.message, "", "saving the place says nothing")
  await act(async () => { state.change({ kind: "note", key: "lesson-one", text: "A note" }) })
  assert.equal(state.message, "Saving your work…")
  await act(async () => { await state.flush() })
  assert.equal(state.message, "Saved to your account.")
  await unmount()
  // Work added while the place is still being saved is reported when it is safe.
  let release
  globalThis.fetch = async (_url, init) => { const body = JSON.parse(init.body); if (body.change.kind === "location") await new Promise((resolve) => { release = resolve }); return acknowledge(placeServer, body) }
  await mount({ initial: model.publicProgress(placeServer.value).study, recordLocation: true })
  let saving
  await act(async () => { saving = state.flush(); await later() })
  await act(async () => { state.change({ kind: "note", key: "lesson-one", text: "Second note" }) })
  assert.equal(state.message, "Saving your work…")
  await act(async () => { release(); await saving; await state.flush() })
  assert.equal(state.message, "Saved to your account."); assert.equal(placeServer.value.study.notes["lesson-one"], "Second note")
  await unmount()
  // A place that cannot be saved is reported, and the message is corrected after a retry.
  let offline = true
  globalThis.fetch = async (_url, init) => { if (offline) throw new Error("offline"); return acknowledge(placeServer, JSON.parse(init.body)) }
  await mount({ initial: model.publicProgress(placeServer.value).study, recordLocation: true })
  await act(async () => { await state.flush() })
  assert.equal(state.status, "error"); assert.match(state.message, /has not reached your account/)
  offline = false
  await act(async () => { state.retry(); await state.flush() })
  assert.equal(state.status, "saved"); assert.equal(state.message, "Saved to your account.")
  await unmount()

  // A server commit with a lost response must retry its original request ID before later edits.
  loadPage()
  const lostServer = { value: {} }
  const lostCalls = []
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body); lostCalls.push(body)
    const result = acknowledge(lostServer, body)
    if (lostCalls.length === 1) throw new Error("Synthetic response loss")
    return result
  }
  await mount()
  await act(async () => { state.change({ kind: "note", key: "lesson-one", text: "Before disconnect" }); await state.flush() })
  assert.equal(state.status, "error")
  await act(async () => {
    state.change({ kind: "note", key: "lesson-one", text: "Written while offline" })
    state.change({ kind: "bookmark", key: "lesson-two", bookmarked: true })
    state.retry(); await state.flush()
  })
  assert.equal(lostCalls[0].requestId, lostCalls[1].requestId)
  assert.equal(lostCalls[2].change.baseRevision, 1)
  assert.equal(lostServer.value.study.revisions["note:lesson-one"], 2)
  assert.equal(lostServer.value.study.notes["lesson-one"], "Written while offline")
  assert.deepEqual(lostServer.value.study.bookmarks, ["lesson-two"])
  assert.equal(state.status, "saved")
  await unmount()

  // Accepting the remote version of one note must preserve unrelated queued work.
  loadPage()
  const conflictServer = { value: model.applyStudyChange({}, { kind: "note", key: "lesson-one", text: "Other device's note", baseRevision: 0 }, "external-note-1").data }
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body)
    try { return acknowledge(conflictServer, body) }
    catch (error) {
      if (!(error instanceof model.ProgressConflictError)) throw error
      return Response.json({ error: error.message, code: "PROGRESS_CONFLICT", revision: error.revision, progress: error.progress }, { status: 409 })
    }
  }
  await mount()
  await act(async () => {
    state.change({ kind: "note", key: "lesson-one", text: "Conflicting local note" })
    state.change({ kind: "note", key: "lesson-two", text: "Keep this unrelated work" })
    await state.flush()
  })
  assert.equal(state.status, "conflict")
  assert.match(state.exportLocal(), /Conflicting local note/)
  await act(async () => { state.resolve(false); await state.flush() })
  assert.equal(state.study.notes["lesson-one"], "Other device's note")
  assert.equal(conflictServer.value.study.notes["lesson-two"], "Keep this unrelated work")
  assert.equal(state.status, "saved")
  await unmount()

  // Recovery is discovered before a lesson's location effect; Strict Mode must not erase it.
  loadPage()
  localStorage.clear(); sessionStorage.clear()
  const recoveryKey = "course-study-v2:synthetic-user:synthetic-course:closed-tab"
  const recoveryValue = { version: 2, savedAt: new Date().toISOString(), active: { change: { kind: "note", key: "lesson-one", text: "Unsaved note from last visit", baseRevision: 0 }, requestId: "recovery-note-0001" }, changes: [] }
  const rawRecovery = JSON.stringify(recoveryValue)
  localStorage.setItem(recoveryKey, rawRecovery)
  const recoveryServer = { value: {} }
  let recoveryCalls = 0
  globalThis.fetch = async (_url, init) => { recoveryCalls++; return acknowledge(recoveryServer, JSON.parse(init.body)) }
  await mount({ strict: true, recordLocation: true })
  assert.equal(state.recovery, true)
  assert.equal(recoveryCalls, 0)
  assert.equal(localStorage.getItem(recoveryKey), rawRecovery)
  await unmount()
  assert.equal(localStorage.getItem(recoveryKey), rawRecovery)
  await mount({ userId: "different-user", strict: true })
  assert.equal(state.recovery, false, "A different signed-in account cannot discover the note")
  await unmount()
  await mount({ strict: true, recordLocation: true })
  await act(async () => { state.recover(true); await state.flush() })
  assert.equal(recoveryCalls, 1)
  assert.equal(recoveryServer.value.study.notes["lesson-one"], "Unsaved note from last visit")
  assert.equal(localStorage.getItem(recoveryKey), null)
  assert.equal(state.recovery, false)
  assert.equal(state.status, "saved")
  await unmount()

  // A normal Strict Mode mount with a location write must not invent a recovery prompt.
  loadPage()
  localStorage.clear(); sessionStorage.clear()
  const strictServer = { value: {} }
  globalThis.fetch = async (_url, init) => acknowledge(strictServer, JSON.parse(init.body))
  await mount({ strict: true, recordLocation: true })
  await act(async () => { await state.flush() })
  assert.equal(state.recovery, false)
  assert.equal(state.status, "saved")
  assert.equal(strictServer.value.study.lastLocation.chapterKey, "lesson-one")
  await unmount()
  // Inline check events are persisted without changing the note/activity workspace state.
  loadPage()
  const inlineServer = { value: {} }
  globalThis.fetch = async (_url, init) => acknowledge(inlineServer, JSON.parse(init.body))
  await mount({ initial: { notes: { "lesson-one": "Keep this note" } } })
  await act(async () => { state.change({ kind: "check", questionId: "D001", answer: 2, confidence: "high" }); await state.flush() })
  assert.equal(state.study.notes["lesson-one"], "Keep this note")
  assert.equal(inlineServer.value.questionReview.D001.successes, 1)
  assert.equal(inlineServer.value.study.revisions["check:D001"], 1)
  await act(async () => { state.change({ kind: "check", questionId: "D001", answer: 2, confidence: "high" }); await state.flush() })
  assert.equal(inlineServer.value.questionReview.D001.successes, 1)
  assert.equal(inlineServer.value.exposure.D001, 2)
  assert.equal(state.status, "saved")
  await unmount()
  // A recovered check older than the receipt window must not add recall, and asks nothing: the account has the answer.
  loadPage()
  localStorage.clear(); sessionStorage.clear()
  const staleCheck = { kind: "check", questionId: "D001", answer: 2, confidence: "high", baseRevision: 0 }
  const staleQuestion = { id: "D001", set: "drill", answer: 2 }
  const staleServer = { value: model.applyStudyChange({}, staleCheck, "stale-inline-001", "2026-01-01T00:00:00.000Z", staleQuestion).data }
  for (let i = 0; i < 90; i++) staleServer.value = model.applyStudyChange(staleServer.value, { kind: "location", chapterKey: "lesson-one" }, `stale-receipt-pruning-${i}`).data
  const staleRecovery = {
    version: 2, savedAt: new Date().toISOString(), active: { change: staleCheck, requestId: "stale-inline-001" },
    changes: [{ change: { kind: "note", key: "lesson-two", text: "Preserve this queued note", baseRevision: 0 }, requestId: "stale-note-001" }],
  }
  localStorage.setItem("course-study-v2:synthetic-user:synthetic-course:closed-tab", JSON.stringify(staleRecovery))
  globalThis.fetch = async (_url, init) => {
    try { return acknowledge(staleServer, JSON.parse(init.body)) }
    catch (error) {
      if (!(error instanceof model.ProgressConflictError)) throw error
      return Response.json({ error: error.message, code: "PROGRESS_CONFLICT", revision: error.revision, progress: error.progress }, { status: 409 })
    }
  }
  await mount({ initial: model.publicProgress(staleServer.value).study })
  await act(async () => { state.recover(true); await state.flush() })
  assert.equal(state.status, "saved")
  assert.equal(staleServer.value.exposure.D001, 1)
  assert.equal(staleServer.value.questionReview.D001.successes, 1)
  assert.equal(staleServer.value.practiceRevision, 1)
  assert.equal(staleServer.value.study.notes["lesson-two"], "Preserve this queued note")
  await unmount()

  // Moving on while a note is still being sent: the next lesson takes over the queue and asks nothing.
  localStorage.clear(); sessionStorage.clear(); loadPage()
  const onServer = { value: {} }
  const calls = []
  let answer = null
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body); calls.push(body)
    if (answer) await answer
    try { return acknowledge(onServer, body) }
    catch (error) {
      if (!(error instanceof model.ProgressConflictError)) throw error
      return Response.json({ error: error.message, revision: error.revision, progress: error.progress }, { status: 409 })
    }
  }
  const noteOf = (key, text) => ({ kind: "note", key, text })
  let letThrough
  answer = new Promise((resolve) => { letThrough = resolve })
  await mount({ strict: true })
  await act(async () => { state.change(noteOf("lesson-one", "Typed just before moving on")) })
  await unmount()
  assert.equal(calls.length, 1, "leaving a lesson sends its work at once")
  await mount({ strict: true, recordLocation: true })
  assert.equal(state.recovery, false, "work this page is still sending is not from an earlier visit")
  assert.equal(state.status, "saving"); assert.equal(state.message, "Saving your work…")
  await act(async () => { letThrough(); await state.flush() })
  assert.equal(state.message, "Saved to your account.")
  assert.deepEqual(calls.map((c) => c.change.kind), ["note", "location"], "the note is sent once")
  assert.equal(localStorage.length, 0)
  await unmount()
  answer = null

  // Back shows a lesson as it was first loaded. What was written since is still there, and can be edited.
  await mount({ initial: {} })
  assert.equal(state.study.notes["lesson-one"], "Typed just before moving on")
  await act(async () => { state.change(noteOf("lesson-one", "Edited after going back")); await state.flush() })
  assert.equal(state.status, "saved", "no false report of a change on another device")
  assert.equal(onServer.value.study.notes["lesson-one"], "Edited after going back")
  await unmount()
  // A newer version from another device wins, and stays when an older copy of the page is shown again.
  onServer.value = model.applyStudyChange(onServer.value, { ...noteOf("lesson-one", "Written on a phone"), baseRevision: 2 }, "phone-note-001").data
  await mount({ initial: model.publicProgress(onServer.value).study })
  assert.equal(state.study.notes["lesson-one"], "Written on a phone")
  await unmount()
  await mount({ initial: {} })
  assert.equal(state.study.notes["lesson-one"], "Written on a phone")
  await act(async () => { state.change(noteOf("lesson-one", "And edited here")); await state.flush() })
  assert.equal(state.status, "saved"); assert.equal(onServer.value.study.notes["lesson-one"], "And edited here")
  await unmount()

  // A save that failed in the last lesson is reported in the next one, where it can be tried again.
  const working = globalThis.fetch
  globalThis.fetch = async () => { throw new Error("offline") }
  await mount()
  await act(async () => { state.change(noteOf("lesson-two", "Written on a train")); await state.flush() })
  await unmount()
  await mount({ initial: model.publicProgress(onServer.value).study })
  assert.equal(state.recovery, false); assert.equal(state.status, "error"); assert.match(state.message, /has not reached your account/)
  assert.equal(state.study.notes["lesson-two"], "Written on a train")
  globalThis.fetch = working
  await act(async () => { state.retry(); await state.flush() })
  assert.equal(state.status, "saved"); assert.equal(onServer.value.study.notes["lesson-two"], "Written on a train")
  await unmount()

  // Someone else signs in on the same page: the first person's waiting work is not sent for them.
  globalThis.fetch = async () => { throw new Error("offline") }
  await mount()
  await act(async () => { state.change(noteOf("lesson-three", "Private to the first person")); await state.flush() })
  await unmount()
  calls.length = 0
  globalThis.fetch = working
  await mount({ userId: "someone-else" })
  assert.equal(state.recovery, false); assert.equal(state.study.notes, undefined)
  await act(async () => { state.change(noteOf("lesson-one", "From the second person")); await state.flush() })
  assert.ok(calls.every((c) => c.change.text !== "Private to the first person"))
  await unmount()

  // After a new visit, only work that is not in the account yet is offered back.
  const stored = "course-study-v2:synthetic-user:synthetic-course:closed-tab"
  const leave = (active, changes = []) => { localStorage.clear(); sessionStorage.clear(); loadPage(); localStorage.setItem(stored, JSON.stringify({ version: 2, savedAt: new Date().toISOString(), active, changes })) }
  const item = (change, requestId = "left-over-0001") => ({ change, requestId })
  leave(item({ kind: "location", chapterKey: "lesson-one" }))
  await mount()
  assert.equal(state.recovery, false, "the reader's place alone is not unsaved work"); assert.equal(localStorage.getItem(stored), null)
  await unmount()
  const work = { version: "1", answers: { a: "1", bb: "2" }, checked: ["a"], reflection: "Why", criteria: [], manual: [] }
  const reordered = { reflection: "Why", manual: [], checked: ["a"], version: "1", criteria: [], answers: { bb: "2", a: "1" } }
  leave(item({ kind: "activity", key: "case-one", value: work, baseRevision: 0 }), [item({ kind: "bookmark", key: "lesson-one", bookmarked: true }, "left-over-0002")])
  await mount({ initial: { activities: { "case-one": reordered }, bookmarks: ["lesson-one"], revisions: { "activity:case-one": 1, "bookmark:lesson-one": 1 } } })
  assert.equal(state.recovery, false, "a save that landed without an answer is not offered again")
  await unmount()
  leave(item({ kind: "activity", key: "case-one", value: { ...work, reflection: "Why not" }, baseRevision: 0 }))
  await mount({ initial: { activities: { "case-one": reordered }, revisions: { "activity:case-one": 1 } } })
  assert.equal(state.recovery, true, "work that differs from the account is still offered")
  await unmount()
  // The first version landed, a later one never left: restoring sends both in order, without a conflict.
  const first = item({ ...noteOf("lesson-one", "First version"), baseRevision: 0 })
  const landed = { value: model.applyStudyChange({}, first.change, first.requestId).data }
  leave(first, [item({ kind: "location", chapterKey: "lesson-nine" }, "left-over-0002"), item({ ...noteOf("lesson-one", "Later version"), baseRevision: 0 }, "left-over-0003")])
  globalThis.fetch = async (_url, init) => acknowledge(landed, JSON.parse(init.body))
  await mount({ initial: model.publicProgress(landed.value).study })
  assert.equal(state.recovery, true)
  await act(async () => { state.recover(true); await state.flush() })
  assert.equal(state.status, "saved"); assert.equal(landed.value.study.notes["lesson-one"], "Later version")
  assert.equal(landed.value.study.lastLocation, undefined, "an old reading place does not replace the current one")
  assert.equal(localStorage.length, 0)
  await unmount()

  // Two tabs opened from each other share a copy of sessionStorage, but never a recovery copy.
  localStorage.clear(); sessionStorage.clear(); loadPage()
  globalThis.fetch = async () => { throw new Error("offline") }
  await mount()
  await act(async () => { state.change(noteOf("lesson-one", "From the first tab")); await state.flush() })
  await unmount(); loadPage(); await mount({ userId: "synthetic-user" })
  assert.equal(state.recovery, true)
  await act(async () => { state.recover(false) })
  assert.equal(state.status, "saved"); assert.equal(state.message, "Using the version saved to your account."); assert.equal(localStorage.length, 0)
  await act(async () => { state.change(noteOf("lesson-one", "Second")); await state.flush() })
  const keysOne = Object.keys(localStorage)
  const hookOne = useStudyProgress; loadPage(); assert.notEqual(hookOne, useStudyProgress)
  await unmount(); await mount()
  await act(async () => { state.recover(true); await state.flush() })
  assert.equal(Object.keys(localStorage).length, 1); assert.notEqual(Object.keys(localStorage)[0], keysOne[0], "each page load has a key of its own")
  await unmount()

  // The account already says the same (saved from another tab): the conflict settles itself, and later work follows it.
  localStorage.clear(); sessionStorage.clear(); loadPage()
  const elsewhere = { value: model.applyStudyChange({}, { ...noteOf("lesson-one", "Same words"), baseRevision: 0 }, "other-tab-0001").data }
  const strict = (server) => async (_url, init) => {
    const body = JSON.parse(init.body)
    try { return acknowledge(server, body) } catch (error) {
      if (!(error instanceof model.ProgressConflictError)) throw error
      return Response.json({ error: "Changed", progress: model.publicProgress(server.value) }, { status: 409 })
    }
  }
  globalThis.fetch = strict(elsewhere)
  await mount()
  await act(async () => { state.change(noteOf("lesson-one", "Same words")); await state.flush() })
  assert.equal(state.status, "saved", "nothing to choose between")
  await act(async () => { state.change(noteOf("lesson-one", "New words")); await state.flush() })
  assert.equal(state.status, "saved"); assert.equal(elsewhere.value.study.notes["lesson-one"], "New words")
  await unmount()

  // Answers to lesson questions left behind are sent without a question; anything else is offered first.
  const reply = (id, requestId) => ({ change: { kind: "check", questionId: id, answer: 2, confidence: "high", baseRevision: 0 }, requestId })
  leave(reply("q-one", "left-over-0001"), [reply("q-two", "left-over-0002")])
  const answers = { value: {} }
  globalThis.fetch = strict(answers)
  await mount()
  assert.equal(state.recovery, false, "answers are not a choice between two versions")
  await act(async () => { await state.flush(); await later() })
  assert.equal(answers.value.exposure["q-one"], 1); assert.equal(answers.value.exposure["q-two"], 1)
  assert.equal(state.status, "saved"); assert.equal(localStorage.length, 0)
  await unmount()
  // The question was answered again elsewhere since: the old answer is dropped without asking.
  leave(item({ kind: "check", questionId: "q-one", answer: 1, confidence: "low", baseRevision: 0 }, "left-over-0003"))
  await mount({ initial: model.publicProgress(answers.value).study })
  await act(async () => { await state.flush(); await later() })
  assert.equal(state.status, "saved"); assert.equal(answers.value.exposure["q-one"], 1); assert.equal(localStorage.length, 0)
  await unmount()
  leave(reply("q-one", "left-over-0001"), [item({ ...noteOf("lesson-one", "A note too"), baseRevision: 0 }, "left-over-0002")])
  await mount()
  assert.equal(state.recovery, true)
  await unmount()
  // A new edition retired the question: its answer is dropped, and the note behind it is still saved.
  localStorage.clear(); sessionStorage.clear(); loadPage()
  const later1 = { value: {} }, asked = []
  globalThis.fetch = async (_url, init) => {
    const body = JSON.parse(init.body); asked.push(body.change.kind)
    if (body.change.kind === "check") return Response.json({ error: "This question is not available as a lesson check." }, { status: 400 })
    return acknowledge(later1, body)
  }
  await mount()
  await act(async () => { state.change({ kind: "check", questionId: "gone", answer: 1, confidence: "high" }); state.change(noteOf("lesson-one", "Written after it")); await state.flush(); await later() })
  assert.equal(later1.value.study.notes["lesson-one"], "Written after it"); assert.equal(state.status, "saved")
  assert.deepEqual(asked, ["check", "note"], "the refused answer is not sent again"); assert.equal(localStorage.length, 0)
  await unmount()
  // A note refused for the same reason is never thrown away.
  globalThis.fetch = async () => Response.json({ error: "Bad request" }, { status: 400 })
  await mount(); await act(async () => { state.change(noteOf("lesson-one", "Keep me")); await state.flush(); await later() })
  assert.equal(state.status, "error"); assert.match(localStorage.getItem(localStorage.key(0)), /Keep me/)
  await unmount()
  // Signed out, or without a seat any more: retrying cannot help until that is put right, so the message says what to do.
  for (const [code, says] of [[401, /You are signed out.*Sign in again in another tab, then retry\./], [403, /no longer has access to the course.*contact us/]]) {
    localStorage.clear(); sessionStorage.clear(); loadPage()
    globalThis.fetch = async () => Response.json({ error: "No" }, { status: code })
    await mount(); await act(async () => { state.change(noteOf("lesson-one", "Keep me")); await state.flush(); await later() })
    assert.equal(state.status, "error"); assert.match(state.message, says)
    globalThis.fetch = async () => { throw new TypeError("offline") }
    await act(async () => { state.retry(); await state.flush(); await later() }); assert.match(state.message, /Retry before switching devices/, "the message follows the latest reason")
    await unmount()
  }
  console.log("Study progress DOM checks passed: slow-save ordering, lost-response replay, independent edits, explicit conflicts, account-scoped recovery, Strict Mode/location safety, moving on, Back and leftovers.")
} finally {
  if (mounted) await act(async () => mounted.root.unmount())
  globalThis.fetch = originalFetch
  dom.window.close()
  delete globalThis.window; delete globalThis.document; delete globalThis.localStorage; delete globalThis.sessionStorage; delete globalThis.IS_REACT_ACT_ENVIRONMENT
  await fs.rm(scratch, { recursive: true, force: true })
}
