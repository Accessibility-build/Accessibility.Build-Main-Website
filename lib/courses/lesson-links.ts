// Lessons point to each other by title, as in "(see Color and contrast)". This turns those titles into
// links when a lesson is shown. The stored text stays plain, so search, the study coach and exports are
// unaffected. Pure: tested in scripts/courses/test-lesson-links.mjs.
import type { CourseBlock } from "./types"

/** [[href|text]], written by linkLessonReferences and read by Inline in chapter-blocks.tsx. */
export const LESSON_LINK = /\[\[([^|\]]+)\|([^\]]+)\]\]/g

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export function linkLessonReferences(blocks: CourseBlock[], chapters: Array<{ key: string; title: string }>, base: string, currentKey: string): CourseBlock[] {
  const byTitle = new Map<string, string>()
  for (const c of chapters) {
    byTitle.set(c.title, c.key)
    // Long titles are usually cited by their first half: "Content design", not "Content design: headings, links...".
    const short = c.title.split(":")[0]
    if (short !== c.title && chapters.filter((x) => x.title.split(":")[0] === short).length === 1) byTitle.set(short, c.key)
  }
  const titles = [...byTitle.keys()].sort((a, b) => b.length - a.length)
  if (!titles.length) return blocks
  const title = new RegExp(`(?<![\\w|])(?:${titles.map(escape).join("|")})(?![\\w|])`, "g")
  // Only after the word "see", and only to the end of that bracket or sentence: a lesson title used as
  // ordinary words elsewhere is left alone.
  const link = (text: string) => text.replace(/\bsee [^();\n]{3,240}?(?=[();\n]|\. |\.$|$)/gi, (chunk) => chunk.replace(title, (m) => (byTitle.get(m) === currentKey ? m : `[[${base}/${byTitle.get(m)}|${m}]]`)))
  return blocks.map((b): CourseBlock => {
    switch (b.type) {
      case "p": return { ...b, text: link(b.text) }
      case "bullets":
      case "numbered": return { ...b, items: b.items.map(link) }
      case "callout": return { ...b, text: link(b.text) }
      case "table": return { ...b, rows: b.rows.map((r) => r.map((c) => (typeof c === "string" ? link(c) : c))) }
      case "compare": return { ...b, items: b.items.map((i) => ({ ...i, note: link(i.note) })) }
      default: return b
    }
  })
}
