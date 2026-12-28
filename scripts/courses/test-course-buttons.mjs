// A button that is waiting for the server must keep keyboard focus, ignore a second press, and recover when
// the connection fails. The exam also has to keep every answer when saves are slow, follow the server's clock,
// and start each attempt clean. React + jsdom with made-up data; the server is replaced by the test.
import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { createRequire } from "node:module"
import { build } from "esbuild"
import { JSDOM } from "jsdom"

const require = createRequire(import.meta.url)
const temp = await mkdtemp(join(tmpdir(), "course-buttons-"))
const dom = new JSDOM("<!doctype html><html lang='en'><head><title>Buttons</title></head><body><main id='mount'></main></body></html>", { url: "https://example.test/courses/example/learn", pretendToBeVisual: true })
for (const key of ["window", "document", "HTMLElement", "Element", "Event", "MouseEvent"]) globalThis[key] = dom.window[key]
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
globalThis.requestAnimationFrame = dom.window.requestAnimationFrame.bind(dom.window)
globalThis.IS_REACT_ACT_ENVIRONMENT = true
dom.window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", "") }
dom.window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open") }

await build({
  stdin: { resolveDir: process.cwd(), loader: "tsx", contents: `
    export { act, createElement } from "react";
    export { createRoot } from "react-dom/client";
    export { AdminExamSupport } from "./components/admin/admin-exam-support";
    export { CourseOverview } from "./components/courses/course-overview";
    export { CertificateDocument } from "./components/courses/certificate-document";
    export { CredentialPage } from "./components/courses/credential-page";
    export { CertificateClaim } from "./components/courses/certificate-claim";
    export { CourseTutor } from "./components/courses/course-tutor";
    export { CourseWorkspaceFrame } from "./components/courses/course-workspace-frame";
    export { ExamApp } from "./components/courses/exam-app";
    export { MarkDoneButton } from "./components/courses/mark-done-button";
    export { StudySaveStatus } from "./components/courses/study-save-status";
    export { TeamSeats } from "./components/courses/team-seats";
  ` }, bundle: true, platform: "node", format: "cjs", outfile: join(temp, "ui.cjs"), jsx: "automatic", logLevel: "silent",
  plugins: [{ name: "fixtures", setup(b) {
    b.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (args) => ({ path: require.resolve(args.path), external: true }))
    b.onResolve({ filter: /^next\/(link|navigation)$/ }, (args) => ({ path: args.path, namespace: "fixture" }))
    b.onLoad({ filter: /link$/, namespace: "fixture" }, () => ({ resolveDir: process.cwd(), loader: "js", contents: 'import {createElement} from "react"; export default function Link({href,children,...rest}){return createElement("a",{...rest,href},children)}' }))
    b.onLoad({ filter: /navigation$/, namespace: "fixture" }, () => ({ loader: "js", contents: "const router={refresh(){},push(){}}; export const useRouter=()=>router; export const usePathname=()=>globalThis.__path??'/'; export const useSearchParams=()=>new URLSearchParams()" }))
  } }],
})
const { act, createElement: h, createRoot, AdminExamSupport, CertificateClaim, CertificateDocument, CourseOverview, CourseTutor, CourseWorkspaceFrame, CredentialPage, ExamApp, MarkDoneButton, StudySaveStatus, TeamSeats } = require(join(temp, "ui.cjs"))

const mount = document.querySelector("#mount")
let root = createRoot(mount)
let calls = []
globalThis.fetch = (url, options = {}) => new Promise((resolve, reject) => { calls.push({ url: String(url), keepalive: options.keepalive ?? false, body: options.body ? JSON.parse(options.body) : null, reply: (data, status = 200) => resolve({ ok: status < 400, status, json: async () => data }), offline: () => reject(new TypeError("Failed to fetch")) }) })
const settle = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const render = (component, props) => act(async () => { root.render(h(component, props)) })
const clear = async () => { await act(async () => root.unmount()); root = createRoot(mount); calls = [] }
const button = (text) => [...mount.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(text))
const press = async (b) => { assert(b, "Missing button"); b.focus(); await act(async () => b.click()) }
const type = (element, value) => act(async () => {
  const prototype = element.tagName === "TEXTAREA" ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value)
  element.dispatchEvent(new window.Event("input", { bubbles: true }))
})
const alertText = () => mount.querySelector("[role=alert]")?.textContent ?? ""
/** Waiting: the same button is focused, says it is unavailable, and pressing it again asks the server nothing. */
async function waits(b, what) {
  assert.equal(calls.length, 1, `${what}: one request`)
  assert(!b.disabled, `${what}: a natively disabled button would lose focus`)
  assert.equal(b.getAttribute("aria-disabled"), "true", what)
  assert(document.activeElement === b, `${what}: focus stays on the button`)
  await act(async () => b.click())
  const form = b.closest("form")
  if (form) await act(async () => form.dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true })))
  assert.equal(calls.length, 1, `${what}: a second press is ignored`)
}
const ready = (b, what) => assert.equal(b.getAttribute("aria-disabled"), null, `${what}: usable again`)

try {
  await render(MarkDoneButton, { slug: "example", chapterKey: "one", initialDone: false })
  await press(button("Lesson read")); await waits(button("Lesson read"), "Lesson read")
  await act(async () => calls[0].reply({})); ready(button("Lesson read"), "Lesson read")
  assert.equal(button("Lesson read").getAttribute("aria-pressed"), "true")
  await clear()
  // Refused, not disconnected: it says which.
  for (const [status, text] of [[401, /You are signed out.*Sign in again in another tab/], [403, /no longer has access/], [500, /^Could not save\. Try again\.$/]]) {
    await render(MarkDoneButton, { slug: "example", chapterKey: "one", initialDone: false })
    await press(button("Lesson read")); await act(async () => calls[0].reply({ error: "x" }, status))
    const said = mount.querySelector("[role=status], [role=alert]").textContent; assert.match(said, text); assert.doesNotMatch(said, /connection/); await clear()
  }

  // Following a link and pressing Back within seconds: the page that was left shows its content, not "Loading".
  globalThis.__path = "/courses/example/learn/chapters/one"; window.history.replaceState(null, "", globalThis.__path)
  const frame = () => ({ homeRoute: "/courses/example/learn", header: null, sections: null, outline: null, mobileOutline: null, children: h("p", { id: "words" }, h("a", { href: "/courses/example/learn/chapters/two", onClick: (e) => e.preventDefault() }, "Next lesson")) })
  const hidden = () => { for (let n = mount.querySelector("#words"); n && n !== mount; n = n.parentElement) if (n.hidden || n.classList.contains("hidden")) return true; return !mount.querySelector("#words") }
  await render(CourseWorkspaceFrame, frame()); assert.equal(hidden(), false)
  await act(async () => mount.querySelector("#words a").click()); assert.equal(hidden(), true, "a placeholder while the next page loads")
  globalThis.__path = "/courses/example/learn/chapters/two"; await render(CourseWorkspaceFrame, frame()); assert.equal(hidden(), false)
  globalThis.__path = "/courses/example/learn/chapters/one"; await render(CourseWorkspaceFrame, frame()); assert.equal(hidden(), false, "Back within 15 seconds")
  globalThis.__path = "/"; window.history.replaceState(null, "", "/courses/example/learn"); await clear()

  await render(TeamSeats, { slug: "example", licenceId: "12345678-0000", seats: [], limit: 10 })
  await type(mount.querySelector("input"), "person@example.test")
  const add = mount.querySelector("button[type=submit]")
  await press(add); await waits(add, "Add a person")
  await act(async () => calls[0].offline()); ready(add, "Add a person")
  assert.match(alertText(), /^We could not confirm that person@example\.test was added\. Check the list above/, "no answer: it may have worked")
  await press(add); await act(async () => calls[1].reply({ error: "That person already has a seat." }, 409))
  assert.match(mount.textContent, /That person already has a seat\./); assert.doesNotMatch(mount.textContent, /could not confirm/)
  await clear()

  // The last free seat takes the form away, and removing someone from a full licence brings it back: focus goes to
  // the heading both times. A removal that fails says so by the list, not in a form that is not there.
  window.confirm = () => true
  const seat = (id) => ({ id, email: `${id}@example.test`, claimed: true, isOwner: id === "owner" })
  await render(TeamSeats, { slug: "example", licenceId: "12345678-0000", seats: [seat("owner")], limit: 2 })
  await type(mount.querySelector("input"), "last@example.test"); await press(mount.querySelector("button[type=submit]"))
  await act(async () => calls[0].reply({ seatId: "last", email: "last@example.test" }))
  assert.equal(mount.querySelector("form"), null); assert.equal(document.activeElement.textContent, "Add a colleague"); assert.match(mount.querySelector("[role=status]").textContent, /last@example\.test added/)
  await press(button("Remove")); await act(async () => calls[1].offline())
  assert.equal(alertText(), "We could not confirm that last@example.test was removed. Check the list above before you try again."); assert(mount.querySelector("[role=alert]").closest("section").querySelector("ul"), "beside the list of people")
  await press(button("Remove")); assert.equal(alertText(), "", "a new try clears the old message"); await act(async () => calls[2].reply({}))
  assert(mount.querySelector("form")); assert.equal(document.activeElement.textContent, "Add a colleague"); assert.match(mount.querySelector("[role=status]").textContent, /last@example\.test removed/)
  await clear()

  await render(CourseTutor, { slug: "example", chapterKey: "one" })
  await type(mount.querySelector("textarea"), "How does focus order work?")
  const send = mount.querySelector("button[type=submit]")
  await press(send); await waits(send, "Ask the coach")
  await press([...mount.querySelectorAll("button")].find((b) => /stop|cancel/i.test(b.textContent)))
  assert(document.activeElement === send, "Stopping the coach returns to the send button, because Stop disappears")
  ready(send, "Ask the coach"); await clear()

  const certificate = { slug: "example", homeRoute: "/courses/example/learn", courseTitle: "Example", suggestedName: "Sam Rivera", examPassed: true, renewal: null, certificate: null, status: { eligible: true, chaptersDone: 1, chaptersTotal: 1, activitiesDone: 1, activitiesTotal: 1, remainingChapters: [], remainingActivities: [] } }
  await render(CertificateClaim, certificate)
  const claim = mount.querySelector("button[type=submit]")
  await press(claim); await waits(claim, "Claim")
  await act(async () => calls[0].offline()); ready(claim, "Claim"); assert.match(mount.textContent, /Could not reach the server\. Check your connection/)
  // Issued: the form is replaced by the certificate, and focus follows to its heading.
  await press(claim); await act(async () => calls[1].reply({ code: "AB-2222-2222" }))
  const issued = (extra = {}) => ({ code: "AB-2222-2222", recipientName: "Sam Rivera", issuedAt: "2026-01-01T00:00:00Z", revokedAt: null, currentAsOf: null, summary: "A course.", skills: ["Focus"], ...extra })
  await render(CertificateClaim, { ...certificate, certificate: issued() })
  assert(document.activeElement === mount.querySelector("h1")); assert.match(document.activeElement.textContent, /Congratulations/)
  await clear()
  // Opening the page later does not move focus. However old it is, a certificate that is not revoked is valid and can be downloaded.
  const update = (extra = {}) => ({ attemptsLeft: 0, open: null, opens: { at: "2027-01-01T00:00:00Z", now: true }, priceUsd: 29, attemptsPerPurchase: 3, questions: 24, ...extra })
  await render(CertificateClaim, { ...certificate, certificate: issued({ issuedAt: "2016-01-01T00:00:00Z" }), renewal: update() })
  assert(document.activeElement !== mount.querySelector("h1")); assert.match(mount.textContent, /Your certificate does not expire/); assert.match(mount.textContent, /Valid, does not expire/); assert.match(mount.textContent, /Download your certificate|Download PDF|PDF/)
  assert.doesNotMatch(mount.textContent, /has expired|valid until|Current as of [A-Z]/i, "no end date, and no mark it has not earned"); await clear()
  // The optional update exam: what it is, that nothing is lost without it, and the one thing the holder can do now.
  for (const [extra, state, text, control] of [
    [{}, {}, /\$29 covers up to 3 attempts and one new date\. If you pass before you have used them all, the others end/, "Buy the update exam for $29"],
    [{}, { attemptsLeft: 2 }, /You have 2 attempts\./, "Take the update exam"],
    [{}, { attemptsLeft: 2, open: { expiresAt: "2027-02-01T10:00:00Z", timed: true, timeUp: false } }, /in progress\. It ends on February 1, 2027/, "Resume the update exam"],
    [{}, { attemptsLeft: 2, open: { expiresAt: "2027-02-01T10:00:00Z", timed: true, timeUp: true } }, /Time is up on your update exam\. Open it to have your saved answers marked/, "See your result"],
    [{}, { opens: { at: "2027-01-01T00:00:00Z", now: false } }, /You can take it from January 1, 2027, a year after your certificate was issued\. It costs \$29/, null],
    [{ currentAsOf: "2028-02-03T00:00:00Z" }, { attemptsLeft: 1, opens: { at: "2029-02-03T00:00:00Z", now: false } }, /Current as of February 3, 2028.*from February 3, 2029, a year after your last update\. You have 1 attempt left, kept for then/, null],
  ]) {
    await render(CertificateClaim, { ...certificate, certificate: issued(extra), renewal: update(state) })
    const panel = mount.querySelector("[aria-labelledby=update-heading]"); assert.match(panel.textContent, text); assert.match(panel.textContent, /If you do nothing, or do not pass, your certificate stays as it is/)
    assert.deepEqual([...panel.querySelectorAll("button, a[href*=mode]")].map((el) => el.textContent), control ? [control] : [], "one control, or none before it opens"); await clear()
  }
  await render(CertificateClaim, { ...certificate, certificate: issued({ revokedAt: "2026-02-01T00:00:00Z" }), renewal: update() }); assert.match(mount.querySelector("h1").textContent, /revoked/)
  assert.equal(mount.querySelector("[aria-labelledby=update-heading]"), null, "a revoked certificate offers no exam"); assert.doesNotMatch(mount.textContent, /does not expire/); await clear()

  // The certificate itself and its public page: the day it was issued, no end date, and the mark only once it was earned.
  const paperCopy = { code: "AB-2222-2222", recipientName: "Sam Rivera", courseTitle: "Example", courseRoute: "/courses/example", summary: "A course.", skills: ["Focus"], issuedAt: "2026-01-01T00:00:00Z", revokedAt: null, verifyUrl: "https://accessibility.build/certificates/AB-2222-2222" }
  for (const [name, Component, wrap] of [["certificate", CertificateDocument, (cert) => ({ cert })], ["public page", CredentialPage, (data) => ({ data })]]) {
    await render(Component, wrap({ ...paperCopy, currentAsOf: null }))
    assert.match(mount.textContent, /Issued.*January 1, 2026/, name); assert.doesNotMatch(mount.textContent, /Current as of|Completed on|valid until|expires on/i, name); await clear()
    await render(Component, wrap({ ...paperCopy, currentAsOf: "2028-02-03T00:00:00Z" }))
    assert.match(mount.textContent, /Current as of\s*February 3, 2028/, name); assert.match(mount.textContent, /January 1, 2026/, `${name}: the issue date stays`); await clear()
  }

  // Waiting after the last attempt: the page that asks for the exam says when it opens again.
  for (const eligible of [true, false]) {
    await render(CertificateClaim, { ...certificate, examPassed: false, examOpensAt: "2027-01-31T18:45:00Z", status: { ...certificate.status, eligible, remainingLessons: [], remainingActivities: [] } })
    assert.match(mount.textContent, /take the (final )?exam again from January 31, 2027/); await clear()
    await render(CertificateClaim, { ...certificate, examPassed: false, examOpensAt: "2027-01-31T18:45:00Z", status: { ...certificate.status, eligible, lessonsDone: eligible ? 9 : 7, lessonsTotal: 9, remainingLessons: [], remainingActivities: [] } })
    assert.equal(/Read again the lessons on the topics you missed; the rest of your progress is kept/.test(mount.textContent), !eligible, "only while lessons are left"); await clear()
  }

  // ── The exam ──
  const overview = { round: 1, attemptsUsed: 0, attemptsAllowed: 3, attemptsLeft: 3, cooldownUntil: null, passedAt: null, open: null, history: [] }
  const exam = { slug: "example", homeRoute: "/courses/example/learn", exam: { questions: 2, passPercent: 80, minutes: 60, attemptsPerRound: 3, cooldownDays: 30 }, timeOptions: [60, 90, 120, 0], untimedDays: 7, sectionTitles: {}, sectionLessons: {}, questionCount: 2, courseComplete: true, remaining: { lessons: 0, activities: 0 }, initial: overview }
  const paper = (ms) => ({ id: "a1", attemptNo: 1, timed: true, now: new Date(Date.now()).toISOString(), expiresAt: new Date(Date.now() + ms).toISOString(), answers: {}, questions: [{ n: 1, stem: "First?", options: ["A", "B"] }, { n: 2, stem: "Second?", options: ["A", "B"] }] })
  const body = (i) => calls.at(i).body?.action

  await render(ExamApp, exam)
  await act(async () => mount.querySelector("input[type=checkbox]").click())
  const start = mount.querySelector("button[type=submit]")
  await press(start); await waits(start, "Start the exam")
  // The reply never arrives, but the attempt was created: the page offers to resume it.
  await act(async () => calls[0].offline()); assert.equal(calls.length, 2)
  await act(async () => calls[1].reply({ ...overview, attemptsUsed: 1, attemptsLeft: 2, open: { id: "a1", answered: 0, total: 2, timed: true, expiresAt: new Date(Date.now() + 1e6).toISOString() } }))
  assert.match(alertText(), /Check your connection/)
  calls = []; const resume = button("Resume the exam")
  await press(resume); await waits(resume, "Resume")
  await act(async () => calls[0].reply(paper(1e6))); await settle(40)
  assert.match(document.activeElement.textContent, /Question 1 of 2/)
  for (const [name, focus] of [["Next", /Question 2 of 2/], ["Previous", /Question 1 of 2/], ["Review and submit", /Review before you submit/]]) { await press(button(name)); await settle(40); assert.match(document.activeElement.textContent, focus, `${name} moves focus to the new heading`) }
  calls = []; await press(button("Submit exam")); assert(mount.querySelector("dialog").open)
  await press([...mount.querySelectorAll("dialog button")].at(-1)); assert.equal(body(0), "submit")
  await act(async () => calls[0].offline()); assert.match(alertText(), /Keep this page open/)
  assert(mount.querySelector("h1").textContent.includes("Review"), "A failed submission keeps the learner in the exam")
  await clear()

  // Time runs out while offline: one message, a pause between tries, then the result.
  const realNow = Date.now; let ahead = 0; Date.now = () => realNow() + ahead
  await render(ExamApp, { ...exam, initial: { ...overview, open: { id: "a1", answered: 0, total: 2, timed: true, expiresAt: new Date(Date.now() + 1500).toISOString() } } })
  await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(500))); calls = []
  await settle(1100); assert.equal(calls.filter((c) => c.body?.action === "submit").length, 1, "Submitted when time ran out")
  await act(async () => calls[0].offline()); const message = mount.querySelector("[role=alert]"); assert.match(message.textContent, /Time is up/)
  await settle(2100); assert.equal(calls.length, 1, "It does not hammer the server every second")
  ahead = 16_000; await settle(1100); assert.equal(calls.length, 2, "It tries again after a pause"); assert(mount.querySelector("[role=alert]") === message, "and does not repeat the message")
  await act(async () => calls[1].reply({ percent: 50, correct: 1, total: 2, passed: false, sections: {}, roundFailed: false, endReason: "time_expired" })); await act(async () => calls[2].reply(overview)); await settle(40)
  assert.match(document.activeElement.textContent, /You did not pass this time/); assert.match(mount.textContent, /Time ran out/)
  assert.equal(calls[1].body.timeUp, true, "It says why it is submitted, so the server can check its own clock")
  calls = []; await press(button("Back to the exam overview")); await settle(40)
  assert(document.activeElement === mount.querySelector("h1"), "The results are replaced, so focus goes to the overview's heading")
  Date.now = realNow; await clear()

  // This device's clock is half an hour fast. The time left comes from the server, and nothing is submitted.
  const open = { ...exam, initial: { ...overview, open: { id: "a1", answered: 0, total: 2, timed: true, expiresAt: new Date(Date.now() + 6e5).toISOString() } } }
  const served = paper(6e5)
  Date.now = () => realNow() + 18e5
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(served)); calls = []
  await settle(1100); assert.equal(calls.length, 0, "A fast clock does not end the attempt"); assert.match(mount.textContent, /Time left: (10:00|9:5\d)/)
  // It jumps forward during the exam: the server refuses, says what time it is, and the learner carries on.
  Date.now = () => realNow() + 72e5; await settle(1100); assert.equal(body(0), "submit")
  await act(async () => calls[0].reply({ error: "There is still time left on this attempt.", code: "NOT_YET", now: new Date(realNow()).toISOString() }, 409))
  await settle(1100); assert.equal(calls.length, 1); assert.match(mount.textContent, /Time left: (10:00|9:5\d)/); assert.equal(alertText(), "")
  Date.now = realNow; await clear()

  // Slow and failed saves: one at a time, only what changed, nothing dropped, and said aloud once.
  const choose = (i) => act(async () => mount.querySelectorAll("input[type=radio]")[i].click())
  const live = () => mount.querySelector("[aria-live=polite]").textContent
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await choose(1); await settle(650); assert.deepEqual(calls[0].body.answers, { 0: 1 })
  await press(button("Next")); await settle(40); await choose(0); await settle(650)
  assert.equal(calls.length, 1, "The next save waits for the first, so an old one cannot land last")
  await act(async () => calls[0].reply({ saved: 1, now: new Date().toISOString() })); assert.deepEqual(calls[1].body.answers, { 1: 0 }, "Only what changed")
  await act(async () => calls[1].offline()); assert.match(live(), /not saved yet/); assert.match(mount.textContent, /Not saved yet\. Check your connection/)
  await press(button("Previous")); await settle(40); await choose(0); await settle(650)
  assert.deepEqual(calls[2].body.answers, { 0: 0, 1: 0 }, "The answers that failed go with the next save")
  await act(async () => calls[2].reply({ saved: 2, now: new Date().toISOString() })); assert.match(live(), /All answers are saved again/); assert.match(mount.textContent, /All answers saved/)

  // A new attempt carries nothing over from the last one.
  await press(button("Flag for review")); await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); calls = []
  await press([...mount.querySelectorAll("dialog button")].at(-1))
  assert.deepEqual(calls[0].body.answers, {}, "Answers the server already has are not sent again: another tab may have saved newer ones")
  await act(async () => calls[0].reply({ percent: 50, correct: 1, total: 2, passed: false, sections: {}, roundFailed: false, endReason: "submitted" })); await act(async () => calls[1].reply({ ...overview, attemptsUsed: 1, attemptsLeft: 2 })); await settle(40)
  await press(button("Back to the exam overview")); await settle(40)
  assert.equal(mount.querySelector("input[type=checkbox]").checked, false, "The rules are confirmed again")
  await act(async () => mount.querySelector("input[type=checkbox]").click()); calls = []
  await press(mount.querySelector("button[type=submit]")); await act(async () => calls[0].reply({ id: "a2" })); await act(async () => calls[1].reply({ ...paper(2e6), id: "a2", attemptNo: 2 })); await settle(40)
  assert.match(mount.textContent, /attempt 2/); assert.equal(button("Flag for review").getAttribute("aria-pressed"), "false"); assert.doesNotMatch(mount.textContent, /All answers saved/); assert.equal(live(), "")
  await clear()

  // Leaving with an answer the server has not confirmed: the browser asks first, and the answer is sent on the way out.
  // Submitting sends what is on its way as well as what is still waiting.
  const closing = () => { const e = new window.Event("beforeunload", { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented }
  await render(ExamApp, open); assert.equal(closing(), false, "Nothing is open yet")
  await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  assert.equal(closing(), false); await choose(1); assert.equal(closing(), true, "Chosen, not saved yet")
  window.dispatchEvent(new window.Event("pagehide")); assert.deepEqual([body(0), calls[0].body.answers, calls[0].keepalive], ["save", { 0: 1 }, true])
  await settle(650); assert.equal(calls.length, 2); assert.equal(closing(), true, "On its way, not confirmed")
  await press(button("Next")); await settle(40); await choose(0); await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); await press([...mount.querySelectorAll("dialog button")].at(-1))
  assert.deepEqual([body(-1), calls.at(-1).body.answers], ["submit", { 0: 1, 1: 0 }])
  await act(async () => calls[1].reply({ saved: 1, now: new Date().toISOString() }))
  await act(async () => calls.at(-1).reply({ percent: 50, correct: 1, total: 2, passed: false, sections: {}, roundFailed: false, endReason: "submitted" })); assert.equal(closing(), false, "The attempt is over")
  await clear()
  // The attempt ended elsewhere: nothing can be saved any more, so nothing asks to stay.
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await choose(1); await settle(650); await act(async () => calls[0].reply({ error: "This attempt has ended.", code: "ENDED" }, 409)); assert.equal(closing(), false); assert.match(mount.textContent, /This attempt has ended/)
  await clear(); assert.equal(calls.length, 0, "and leaving sends nothing")
  // Moving to another page of the course sends it too.
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await choose(1); await act(async () => root.unmount()); assert.deepEqual([body(0), calls[0].body.answers], ["save", { 0: 1 }]); root = createRoot(mount); await clear()

  // The result says what is left, although the overview behind it could not be read again.
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); await press([...mount.querySelectorAll("dialog button")].at(-1))
  const failed = { percent: 50, correct: 1, total: 2, passed: false, sections: {}, study: {}, roundFailed: false, endReason: "submitted", attemptsLeft: 1, attemptsAllowed: 3, renewalAttemptsLeft: 0, cooldownUntil: null }
  await act(async () => calls[0].reply(failed)); await settle(40)
  assert.match(document.activeElement.textContent, /You did not pass this time/, "focus does not wait for the overview")
  await act(async () => calls[1].offline()); assert.match(mount.textContent, /1 attempt left/); await clear()
  // An attempt that ended in another tab is not offered again.
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply({ error: "This attempt has ended.", code: "ENDED" }, 409))
  await act(async () => calls[1].reply({ ...overview, attemptsUsed: 1, attemptsLeft: 2 })); assert.equal(button("Resume the exam"), undefined); assert(mount.querySelector("button[type=submit]"))
  assert(document.activeElement === mount.querySelector("h1"), "the button that had focus is gone, so focus goes to the heading"); await clear()

  // Saving and submitting are refused because the learner signed out or lost access: neither blames the connection.
  for (const [status, text] of [[401, /You are signed out/], [403, /no longer has access/]]) {
    await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
    await choose(1); await settle(650); assert.equal(body(0), "save"); await act(async () => calls[0].reply({ error: "Sign in required" }, status))
    assert.match(mount.textContent, text); assert.doesNotMatch(mount.textContent, /Check your connection/)
    await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); await press([...mount.querySelectorAll("dialog button")].at(-1))
    await act(async () => calls.at(-1).reply({ error: "Sign in required" }, status)); assert.match(alertText(), text); assert.doesNotMatch(alertText(), /connection|Sign in required/)
    if (status === 401 || status === 403) { // Signed in again, or access is back: once an answer is saved, the page no longer says otherwise.
      calls = []; await press(button("Previous") ?? button("1")); await choose(0); await settle(650); assert.equal(body(0), "save"); await act(async () => calls[0].reply({ now: new Date().toISOString() }))
      assert.doesNotMatch(mount.textContent, /signed out|no longer has access/); assert.match(mount.textContent, /All answers saved/)
    }
    await clear(); calls = []
  }

  // A save fails and the learner leaves the exam. The page they left must not go on retrying: after a newer answer, it would bring the old one back.
  const later = globalThis.setTimeout; globalThis.setTimeout = (f, ms, ...rest) => later(f, ms === 10_000 ? 60 : ms, ...rest)
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await choose(1); await settle(650); await act(async () => calls[0].offline()); await settle(100); assert.deepEqual([calls.length, body(1)], [2, "save"], "it retries while the page is open")
  await act(async () => calls[1].offline()); await clear(); await settle(200); assert.equal(calls.length, 0, "and stops once it is left"); globalThis.setTimeout = later

  // An attempt without a timer whose days are over is marked when it is opened, like any other.
  await render(ExamApp, { ...exam, initial: { ...overview, open: { id: "a1", answered: 1, total: 2, timed: false, timeUp: true, expiresAt: new Date(Date.now() - 3e4).toISOString() } } })
  await press(button("See your result")); await act(async () => calls[0].reply({ ...paper(-3e4), timed: false })); await settle(40)
  assert.deepEqual([body(-1), calls.at(-1).body.timeUp], ["submit", true]); await clear()

  // The last attempt of a round: the wait is shown although the overview could not be read again.
  await render(ExamApp, open); await press(button("Resume the exam")); await act(async () => calls[0].reply(paper(6e5))); calls = []
  await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); await press([...mount.querySelectorAll("dialog button")].at(-1))
  await act(async () => calls[0].reply({ ...failed, roundFailed: true, attemptsUsed: 3, attemptsLeft: 0, cooldownUntil: "2099-01-31T18:45:00Z" })); await act(async () => calls[1].offline()); await settle(40)
  await press(button("Back to the exam overview")); await settle(40)
  assert.match(mount.textContent, /You can take the exam again from/); assert.equal(button("Start the exam"), undefined); assert.equal(button("Resume the exam"), undefined); await clear()

  // The attempt started but its questions did not arrive: it says so, offers to resume, and focus is not lost with the form.
  for (const answered of [true, false]) {
    await render(ExamApp, exam); await act(async () => mount.querySelector("input[type=checkbox]").click())
    await press(mount.querySelector("button[type=submit]")); await act(async () => calls[0].reply({ id: "a1" })); await act(async () => calls[1].offline())
    await act(async () => answered ? calls[2].reply(open.initial) : calls[2].offline()); await settle(40)
    assert.match(alertText(), /Your attempt has started and its time is running/); assert(button("Resume the exam")); assert.equal(button("Start the exam"), undefined)
    assert(document.activeElement === mount.querySelector("h1")); await clear()
  }
  // Time is up and the answers are not marked yet: neither page says the exam is running.
  await render(ExamApp, { ...exam, initial: { ...overview, open: { id: "a1", answered: 1, total: 2, timed: true, timeUp: true, expiresAt: new Date(Date.now() - 3e4).toISOString() } } })
  assert.match(mount.textContent, /Time is up on your attempt: 1 of 2 answered/); assert(button("See your result")); await clear()
  // Someone who already holds a certificate is told what this exam does for it.
  for (const holds of [true, false]) {
    await render(ExamApp, { ...exam, initial: { ...overview, holds } }); assert.equal(/You already hold the certificate.*Passing it does not change your certificate/.test(mount.textContent), holds); await clear()
  }

  // A seat whose removal was not confirmed is gone after all: focus goes to a heading, not to the top of the page.
  const seats = ["one", "two"].map((id) => ({ id, email: `${id}@example.test`, claimed: false, isOwner: false })), team = { slug: "example", licenceId: "12345678-0000", limit: 5 }
  await render(TeamSeats, { ...team, seats }); await press(button("Remove")); await act(async () => calls[0].offline())
  await render(TeamSeats, { ...team, seats: seats.slice(1) }); assert.equal(document.activeElement.tagName, "H2"); await clear()

  // Support acts on the learner on the screen, even after the form was changed, and a second press after a lost reply is the same press.
  const found = { email: "one@example.test", status: { round: 1, attemptsUsed: 1, extraAttempts: 0, renewalAttemptsLeft: 0, cooldownUntil: null, passedAt: null, history: [] }, attempts: [], holdsCertificate: false, updateAttempts: 3, exam: { attemptsPerRound: 3 } }
  await render(AdminExamSupport, { courses: [{ slug: "accessible-design", title: "Accessible Design for Designers" }] })
  const email = mount.querySelector("input[type=email]")
  await type(email, "one@example.test"); await press(button("Look up")); await act(async () => calls[0].reply(found))
  await type(email, "two@example.test"); const why = mount.querySelector("input:not([type=email])")
  await type(why, "Browser crashed during the exam"); calls = []
  const extra = button("Grant one extra attempt"); await press(extra); await waits(extra, "Grant")
  assert.equal(calls[0].body.email, "one@example.test"); assert.equal(calls[0].body.courseSlug, "accessible-design")
  await act(async () => calls[0].offline()); assert.match(alertText(), /will not be done twice/)
  await press(extra); assert.equal(calls[1].body.request, calls[0].body.request, "the same press")
  await act(async () => calls[1].reply({ ok: true })); await act(async () => calls[2].reply(found)); assert.match(mount.textContent, /one@example\.test: granted one extra attempt/)
  await type(why, "Browser crashed during the exam"); await press(extra); assert.notEqual(calls[3].body.request, calls[0].body.request, "a new press"); await clear()
  // A free update exam is for anyone who holds a certificate, with or without a pass on record, and for no one else.
  for (const [passedAt, holdsCertificate] of [[null, true], ["2026-01-01T00:00:00Z", true], ["2026-01-01T00:00:00Z", false], [null, false]]) {
    await render(AdminExamSupport, { courses: [{ slug: "accessible-design", title: "Accessible Design for Designers" }] })
    await type(mount.querySelector("input[type=email]"), "one@example.test"); await press(button("Look up")); await act(async () => calls.at(-1).reply({ ...found, status: { ...found.status, passedAt }, holdsCertificate }))
    assert.equal(/Grant a free update exam \(3 attempts\)/.test(mount.textContent), holdsCertificate); await clear()
  }

  // The course home: what it says to someone who has read every lesson, for each place they can stand.
  const chapter = (key, number) => ({ key, number, title: key, part: "Part", outlineRef: "I.A", bokPages: "", readingMinutes: 5, activityIds: number === 1 ? ["a1", "a2"] : [], activityVersions: number === 1 ? { a1: "1", a2: "1" } : {} })
  const meta = { slug: "accessible-design", edition: "1.2", chapters: [chapter("one", 1), chapter("two", 2)], sections: [{ ref: "I.A", domain: 1, title: "Basics" }], built: "2026-12-28", parts: [{ title: "Part", chapters: ["one", "two"] }], questionCount: 0, flashcardCount: 0, activityCount: 2 }
  const finished = { version: "1", answers: {}, checked: [], reflection: "x", criteria: [], manual: [], completedAt: "2026-12-01T00:00:00Z" }
  const home = (standing, activities) => ({ course: { slug: "accessible-design", kind: "skills", title: "Accessible Design for Designers", homeRoute: "/courses/accessible-design/learn", certificate: { renewal: {} }, finalExam: {}, exam: { mock: [1, 1], mockMinutes: 60, domains: [] } }, meta, progress: { chaptersDone: ["one", "two"], study: { activities: Object.fromEntries(activities.map((id) => [id, finished])) } }, firstName: "Sam", teamLicence: false, userId: "u", standing })
  const at = new Date("2027-01-31T18:45:00Z"), none = { passed: false, cooldownUntil: null, open: null, certificate: null }
  const cases = [
    [none, ["a1", "a2"], /Take the final exam to earn your certificate/, "/exam", /Open/],
    [none, ["a1"], /Finish the remaining design activity to open the final exam/, "/certificate", /Locked/],
    [{ ...none, cooldownUntil: at }, ["a1", "a2"], /again from January 31, 2027.*6:45 PM UTC/, "/exam", /Waiting/],
    [{ ...none, open: { kind: "final", expiresAt: at } }, ["a1", "a2"], /final exam in progress.*January 31, 2027/, "/exam", /In progress/],
    [{ ...none, open: { kind: "final", expiresAt: at, timeUp: true } }, ["a1", "a2"], /Time is up on your final exam/, "/exam", /See your result|Time is up/],
    [{ ...none, open: { kind: "renewal", expiresAt: at, timeUp: true } }, ["a1", "a2"], /Time is up on your update exam/, "/exam?mode=renewal", /Open/],
    [{ ...none, cooldownUntil: at }, ["a1"], /Finish the remaining design activity to open the final exam\. You can take it again from January 31, 2027/, "/certificate", /Waiting/],
    [{ ...none, roundFailed: true }, ["a1"], /Finish the remaining design activity/, "/certificate", /Locked/],
    [{ ...none, passed: true, certificate: { state: "revoked", currentAsOf: null } }, ["a1", "a2"], /no longer active/, "/certificate", /Your certificate is no longer active/],
    [{ ...none, passed: true }, ["a1", "a2"], /Your certificate is ready/, "/certificate", /Claim your certificate/],
    [{ ...none, passed: true }, [], /that result is kept\. Finish the remaining 2 design activities/, "/certificate", /Passed/],
    [{ ...none, passed: true, certificate: { state: "valid", currentAsOf: at } }, ["a1"], /You hold the certificate for this course, current as of January 31, 2027\. 1 design activity is not complete in this edition/, "/certificate", /Passed/],
    [{ ...none, passed: true, certificate: { state: "valid", currentAsOf: null } }, ["a1", "a2"], /You hold the certificate for this course\./, "/certificate", /See your certificate/],
    [{ ...none, passed: true, open: { kind: "renewal", expiresAt: at }, certificate: { state: "valid", currentAsOf: null } }, ["a1", "a2"], /update exam in progress/, "/exam?mode=renewal", /Passed/],
  ]
  for (const [standing, activities, text, path, tile] of cases) {
    await render(CourseOverview, home(standing, activities))
    assert.match(mount.textContent, text); assert.match(mount.textContent, tile)
    assert(mount.querySelector(`a[href="/courses/accessible-design/learn${path}"]`), `${text} links to ${path}`); await clear()
  }

  // Every attempt was used: the home page says why some lessons are unread again, only then, and only while some are.
  for (const [standing, text] of [[{ roundFailed: true, cooldownUntil: at }, /You used your attempts.*lessons on the topics you missed are marked as unread.*The rest of your progress.*are kept.*from January 31, 2027/], [{ roundFailed: true }, /marked as unread.*You can take the exam again once every/], [{ roundFailed: false }, null]]) {
    const props = home({ ...none, ...standing }, ["a1", "a2"])
    await render(CourseOverview, { ...props, progress: { ...props.progress, chaptersDone: ["one"] } })
    if (text) assert.match(mount.textContent, text); else assert.doesNotMatch(mount.textContent, /marked as unread/); await clear()
    await render(CourseOverview, props); assert.doesNotMatch(mount.textContent, /marked as unread/, "every lesson is read again"); await clear()
  }

  // What is left to do, and when the exam can be taken again.
  for (const [remaining, text] of [[{ lessons: 1, activities: 0 }, "1 lesson is left"], [{ lessons: 2, activities: 1 }, "2 lessons and 1 activity are left"], [{ lessons: 0, activities: 3 }, "3 activities are left"]]) {
    await render(ExamApp, { ...exam, courseComplete: false, remaining }); assert(mount.textContent.includes(text), text); await clear()
  }
  await render(ExamApp, { ...exam, initial: { ...overview, attemptsUsed: 3, attemptsLeft: 0, cooldownUntil: "2027-01-31T18:45:00Z" } }); assert.match(mount.textContent, /You can take the exam again from .*\d{1,2}:\d\d/, "the time is given, not only the day"); assert.match(mount.textContent, /nothing else you have to do before then/); await clear()
  await render(ExamApp, { ...exam, courseComplete: false, remaining: { lessons: 2, activities: 0 }, initial: { ...overview, attemptsUsed: 3, attemptsLeft: 0, cooldownUntil: "2027-01-31T18:45:00Z" } }); assert.match(mount.textContent, /read again the lessons on the topics you missed\. 2 lessons are left/); assert.doesNotMatch(mount.textContent, /nothing else/); await clear()

  // The time options are named, whatever the exam's length, and the option without a timer says when it ends.
  const labels = () => [...mount.querySelectorAll("label")].map((l) => l.textContent).filter((t) => /min|timer/.test(t))
  const rules = { minutes: 45, passPercent: 80, questions: 24, attemptsPerPurchase: 3 }
  const overviewNow = { certificate: { code: "AB-1", state: "valid", currentAsOf: null }, opens: { at: "2026-01-01T00:00:00Z", now: true }, attemptsLeft: 3, open: null, history: [] }
  await render(ExamApp, { ...exam, mode: "renewal", timeOptions: [45, 68, 90, 0], renewal: { overview: overviewNow, rules } })
  assert.deepEqual(labels(), ["45 min (standard)", "1 h 8 min (time and a half)", "1 h 30 min (double time)", "No timer (finish within 7 days)"])
  assert.equal(mount.querySelector("input[type=radio]:checked").closest("label").textContent, "45 min (standard)", "The update exam starts from its own standard time")
  assert.match(mount.textContent, /Your certificate does not expire, so you never have to take this exam/); assert.match(mount.textContent, /If you pass before you have used them all, the others end/)
  const updating = (extra) => ({ ...exam, mode: "renewal", timeOptions: [45, 0], renewal: { overview: { ...overviewNow, ...extra }, rules } })
  await clear()
  for (const [extra, text] of [
    [{ certificate: { ...overviewNow.certificate, state: "revoked" } }, /no longer active.*Contact us/],
    [{ opens: { at: "2027-06-01T00:00:00Z", now: false } }, /You can take it from June 1, 2027, a year after your certificate was issued\. You have 3 attempts left, kept for then/],
    [{ attemptsLeft: 0 }, /You can buy the update exam on your certificate page/],
    [{ certificate: null, opens: null }, /You need a certificate before you can take the update exam/],
  ]) { await render(ExamApp, updating(extra)); assert.match(mount.textContent, text); assert.equal(mount.querySelector("form"), null); await clear() }
  /** Takes the exam from its first page to the reply to "Submit exam". */
  const take = async (reply) => {
    await render(ExamApp, updating({})); await act(async () => mount.querySelector("input[type=checkbox]").click()); await press(mount.querySelector("button[type=submit]")); assert.equal(calls[0].body.minutes, 45)
    await act(async () => calls[0].reply({ id: "r1" })); await act(async () => calls[1].reply({ ...paper(6e5), id: "r1", kind: "renewal", timed: false })); await settle(40); assert.match(mount.textContent, /Update exam · attempt 1/); assert.match(mount.textContent, /No timer\. Open until/)
    await press(button("Review and submit")); await settle(40); await press(button("Submit exam")); calls = []; await press([...mount.querySelectorAll("dialog button")].at(-1))
    await act(async () => calls[0].reply({ kind: "renewal", correct: 2, total: 2, sections: {}, endReason: "submitted", ...reply })); await act(async () => calls[1].reply({ ...overviewNow, attemptsLeft: reply.renewalAttemptsLeft })); await settle(40)
  }
  await take({ percent: 90, passed: true, currentAsOf: "2028-02-03T10:00:00Z", renewalAttemptsLeft: 0 })
  assert.match(mount.querySelector("h1").textContent, /You passed the update exam/); assert.match(mount.textContent, /Your certificate now says Current as of February 3, 2028, with the same credential ID/); await clear()
  await take({ percent: 90, passed: true, currentAsOf: null, renewalAttemptsLeft: 2 })
  assert.match(mount.textContent, /The date was not added, because your certificate is no longer active/); assert.doesNotMatch(mount.textContent, /now says/); await clear()
  await take({ percent: 50, passed: false, currentAsOf: null, renewalAttemptsLeft: 2 })
  assert.match(mount.textContent, /Your certificate stays as it was\. You have 2 attempts left/); await clear()

  // Buttons that disappear once pressed hand focus to the message that says what happened.
  let restored = null
  await render(StudySaveStatus, { state: { status: "saved", message: "Saved", recovery: true, exportLocal: () => null, recover: (v) => { restored = v }, retry() {}, resolve() {} } })
  await press(button("Restore local work")); assert.equal(restored, true); assert(document.activeElement === mount.querySelector("[role=status]"))
  await clear()
  console.log("Course button and exam connection checks passed.")
} finally { await act(async () => root.unmount()); await rm(temp, { recursive: true, force: true }) }
process.exit(0)
