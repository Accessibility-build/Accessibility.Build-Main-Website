// The free practice tests are public, so these checks keep them fair and keep the paid course out of them.
// Run: node scripts/courses/test-free-practice.mjs   (part of npm run test:courses)
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { createRequire } from "node:module"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { build } from "esbuild"

const require = createRequire(import.meta.url)
const temp = await mkdtemp(join(tmpdir(), "free-practice-"))
await build({
  stdin: {
    contents: `export * from "./lib/courses/free-tests/index"; export { COURSES } from "./lib/courses/config"; export { IAAP_EXAMS } from "./lib/data/iaap-exams"; export * as routes from "./lib/site-routes"`,
    resolveDir: process.cwd(), loader: "ts",
  },
  bundle: true, platform: "node", format: "cjs", outfile: join(temp, "free.cjs"), logLevel: "silent", alias: { "@": process.cwd() },
})
const { FREE_TESTS, TOPIC_LINKS, practiceTestRoute, COURSES, IAAP_EXAMS, routes } = require(join(temp, "free.cjs"))
await rm(temp, { recursive: true, force: true })
const siteRoutes = JSON.stringify(routes)

const words = (s) => s.toLowerCase().match(/[a-z0-9]+/g) ?? []
const seen = new Set()
for (const [slug, test] of Object.entries(FREE_TESTS)) {
  const course = COURSES[slug]
  const exam = IAAP_EXAMS[test.exam]
  assert.ok(course && exam, `${slug}: course and exam exist`)
  assert.equal(test.slug, slug)
  assert.equal(test.questions.length, 25, `${slug}: 25 questions`)
  assert.deepEqual(test.domains, course.exam.domains, `${slug}: same domain names as the course`)
  assert.deepEqual(exam.weights, course.exam.weights, `${slug}: same weights as the course`)
  assert.equal(exam.practiceTest, practiceTestRoute(slug))

  // The pace and the weights of the real exam, as the page says.
  assert.equal((test.minutes * 60) / 25, (exam.minutes * 60) / exam.questions, `${slug}: exam pace`)
  const share = [1, 2, 3].map((d) => (test.questions.filter((q) => q.d === d).length * 100) / 25)
  assert.deepEqual(share, exam.weights, `${slug}: exam weighting`)

  const places = [0, 0, 0, 0]
  let longest = 0
  for (const q of test.questions) {
    assert.ok(!seen.has(q.id), `${q.id}: id is used once`); seen.add(q.id)
    assert.equal(q.options.length, 4, `${q.id}: four options`)
    assert.equal(new Set(q.options.map((o) => o.trim().toLowerCase())).size, 4, `${q.id}: options differ`)
    assert.ok(q.stem.trim().endsWith("?"), `${q.id}: asks a question`)
    assert.ok(words(q.exp).length >= 40, `${q.id}: explains the answer`)
    assert.ok(q.ref && q.page && q.topic, `${q.id}: says where to read more`)
    assert.equal(["One", "Two", "Three"][q.d - 1], /^Domain (\w+)/.exec(q.ref)?.[1], `${q.id}: its domain is the one its reference names`)
    const text = [q.stem, q.exp, ...q.options].join(" ")
    assert.doesNotMatch(text, /[\u2013\u2014]| - /, `${q.id}: no dashes in prose`)
    assert.doesNotMatch(text, /\b(option [a-d]|all of the above|none of the above|first option|last option)\b/i, `${q.id}: no reference to option positions, which the page does not show`)
    places[q.answer] += 1
    const lengths = q.options.map((o) => o.length)
    if (lengths.every((n, i) => i === q.answer || n < lengths[q.answer])) longest += 1
  }
  assert.ok(Math.max(...places) <= 9 && Math.min(...places) >= 4, `${slug}: right answers are spread (${places})`)
  assert.ok(longest <= 8, `${slug}: the right answer is not usually the longest (${longest})`)

  // Where the private course is on this machine, none of its questions may be in the public test.
  const file = join(homedir(), "accessibility-build-products", test.exam.toLowerCase(), "build/out/course.json")
  if (existsSync(file)) {
    const paid = JSON.parse(readFileSync(file, "utf8")).questions
    for (const q of test.questions) {
      const mine = new Set(words(q.stem))
      for (const p of paid) {
        const theirs = new Set(words(String(p.q ?? p.stem ?? p.question ?? "")))
        assert.ok(theirs.size, "the course's question text can be read")
        const shared = [...mine].filter((w) => theirs.has(w)).length
        assert.ok(shared / (mine.size + theirs.size - shared) < 0.6, `${q.id} is too close to course question ${p.id}`)
      }
    }
    console.log(`${test.exam}: compared with ${paid.length} course questions`)
  }
  console.log(`${test.exam}: 25 questions, right answers at ${places.join("/")}, longest ${longest}`)
}

const topics = new Set(Object.values(FREE_TESTS).flatMap((t) => t.questions.map((q) => q.topic)))
for (const [topic, link] of Object.entries(TOPIC_LINKS)) {
  assert.ok(topics.has(topic), `"${topic}" is a topic of a test`)
  assert.ok(siteRoutes.includes(`"${link.href}"`) || existsSync(`app${link.href}/page.tsx`), `${link.href} exists`)
}
console.log("free practice tests: ok")
