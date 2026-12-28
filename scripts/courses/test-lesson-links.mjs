// "(see Lesson title)" becomes a link when a lesson is shown. No browser, no database.
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "esbuild"

const temp = fs.mkdtempSync(path.join(os.tmpdir(), "course-links-"))
try {
  const out = path.join(temp, "links.mjs")
  await build({ entryPoints: ["lib/courses/lesson-links.ts"], outfile: out, bundle: true, platform: "node", format: "esm" })
  const { linkLessonReferences } = await import(pathToFileURL(out).href)
  const chapters = [{ key: "contrast", title: "Color and contrast" }, { key: "motion", title: "Motion and animation" }, { key: "content", title: "Content design: headings and links" }, { key: "ref-a", title: "Pattern reference: inputs" }, { key: "ref-b", title: "Pattern reference: feedback" }]
  const run = (text, current = "x") => linkLessonReferences([{ type: "p", text }], chapters, "/l", current)[0].text
  assert.equal(run("Needs 4.5:1 (1.4.3, see Color and contrast)."), "Needs 4.5:1 (1.4.3, see [[/l/contrast|Color and contrast]]).")
  assert.equal(run("(see Color and contrast, and Motion and animation)"), "(see [[/l/contrast|Color and contrast]], and [[/l/motion|Motion and animation]])")
  assert.equal(run("(see Content design)"), "(see [[/l/content|Content design]])", "a long title can be cited by its first half")
  assert.equal(run("(see Content design: headings and links)"), "(see [[/l/content|Content design: headings and links]])")
  assert.equal(run("(see Pattern reference: feedback)"), "(see [[/l/ref-b|Pattern reference: feedback]])")
  assert.equal(run("(see Pattern reference)"), "(see Pattern reference)", "an ambiguous first half is left alone")
  assert.equal(run("Color and contrast matter in motion."), "Color and contrast matter in motion.", "ordinary words are not links")
  assert.equal(run("(see Color and contrast)", "contrast"), "(see Color and contrast)", "a lesson does not link to itself")
  assert.equal(run("See Color and contrast. Color and contrast again."), "See [[/l/contrast|Color and contrast]]. Color and contrast again.", "only up to the end of the sentence")
  const table = linkLessonReferences([{ type: "table", caption: "see Color and contrast", headers: ["a"], rows: [["see Color and contrast"]] }], chapters, "/l", "x")[0]
  assert.equal(table.rows[0][0], "see [[/l/contrast|Color and contrast]]"); assert.equal(table.caption, "see Color and contrast", "captions name regions, so they stay plain")
  const figure = { type: "figure", caption: "c", alt: "see Color and contrast", svg: "<svg/>" }
  assert.deepEqual(linkLessonReferences([figure], chapters, "/l", "x")[0], figure, "alt text stays plain")

  // What the learner sees: a reference inside bold text is a link too, never the raw code.
  const view = path.join(temp, "view.cjs")
  await build({ stdin: { contents: 'import { renderToStaticMarkup } from "react-dom/server"; import { Inline } from "@/components/courses/chapter-blocks"; export const html = (text) => renderToStaticMarkup(<Inline text={text} />)', resolveDir: process.cwd(), loader: "tsx" }, outfile: view, bundle: true, platform: "node", format: "cjs", jsx: "automatic", tsconfig: "tsconfig.json", logLevel: "error" })
  const { html } = (await import(pathToFileURL(view).href)).default
  for (const text of ["Before (see Color and contrast) after", "**Check it (see Color and contrast).** Then go on", "**see Color and contrast**"]) {
    const shown = html(run(text))
    assert.match(shown, /<a [^>]*href="\/l\/contrast"[^>]*>Color and contrast<\/a>/, text)
    assert.ok(!/\[\[|\]\]|\|/.test(shown), `raw link code is shown: ${shown}`)
  }
  assert.match(html("**`aria-label`** is code"), /<strong[^>]*><code[^>]*>aria-label<\/code><\/strong>/)

  // An exam topic links to the lesson that teaches it, never to the introduction that shares its reference.
  const outline = path.join(temp, "outline.mjs")
  await build({ entryPoints: ["lib/courses/outline.ts"], outfile: outline, bundle: true, platform: "node", format: "esm" })
  const { lessonForSection } = await import(pathToFileURL(outline).href)
  const lessons = [{ key: "start-here", outlineRef: "I.A" }, { key: "foundations", outlineRef: "I.A" }, { key: "color", outlineRef: "I.B.1" }, { key: "mobile", outlineRef: "II", objectiveRefs: ["II.G"] }]
  assert.deepEqual(["I.A", "I.B", "II.G", "III.Z"].map((ref) => lessonForSection(lessons, ref)?.key), ["foundations", "color", "mobile", undefined])
  console.log("Lesson link checks passed.")
} finally { fs.rmSync(temp, { recursive: true, force: true }) }
