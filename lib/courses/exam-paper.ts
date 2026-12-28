// Final exam papers: drawing, rendering without the key, and grading. Pure functions; the server
// stores the paper and the answer key never leaves it.
import { renderVariant, variantTypeForSection, type VariantType } from "./exam-variants"

export interface ExamBankQuestion {
  id: string
  sec: string
  stem: string
  code?: string
  options: string[]
  answer: number
  /** A short phrase naming what the question is about, for "what to study". It must not give the answer away. */
  topic?: string
}

/** The question as it was when the paper was drawn. */
type Snapshot = Omit<ExamBankQuestion, "id">

/** b = bank question, v = generated variant. o = the order options are shown in (indexes into the source). */
export type PaperItem = ({ k: "b"; id: string; o: number[] } | { k: "v"; t: VariantType; s: number; o: number[] }) & {
  /**
   * Stored with the attempt, on the server only, so an attempt keeps its own questions when the bank or a
   * template changes in a later edition. Papers drawn before December 2026 have none: see isMarkable.
   */
  q?: Snapshot
}

export interface PaperQuestionView {
  n: number
  stem: string
  code?: string
  options: string[]
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Shares a paper of `total` questions across the sections: every section gets the same whole-number
 * share, and what is left over goes one each to randomly chosen different sections. 48 questions over
 * 16 sections is 3 each; over 22 sections it is 2 each plus 4 sections with a third question.
 */
export function spreadCounts(sections: string[], total: number, random: () => number) {
  if (!sections.length) return {}
  const share = Math.floor(total / sections.length)
  const counts = Object.fromEntries(sections.map((s) => [s, share]))
  for (const s of shuffle(sections, random).slice(0, Math.max(0, total - share * sections.length))) counts[s]++
  return counts
}

/**
 * Draws counts[section] questions from each section. Questions this learner saw in earlier attempts
 * are used only when a section runs out of unseen ones. A section with a generated template and at
 * least two questions contributes one freshly generated question. Question and option order are shuffled.
 */
export function buildPaper(input: { bank: ExamBankQuestion[]; counts: Record<string, number>; seen: Set<string>; random: () => number }): PaperItem[] {
  const { bank, counts, seen, random } = input
  const items: PaperItem[] = []
  for (const [sec, n] of Object.entries(counts)) {
    const pool = bank.filter((q) => q.sec === sec)
    const variant = n >= 2 ? variantTypeForSection(sec) : null
    const fromBank = Math.min(pool.length, variant ? n - 1 : n)
    const unseen = shuffle(pool.filter((q) => !seen.has(q.id)), random)
    const reused = shuffle(pool.filter((q) => seen.has(q.id)), random)
    for (const { id, ...q } of [...unseen, ...reused].slice(0, fromBank)) items.push({ k: "b", id, o: shuffle([0, 1, 2, 3], random), q: snapshot(q) })
    if (variant) {
      const s = Math.floor(random() * 2 ** 31)
      items.push({ k: "v", t: variant, s, o: shuffle([0, 1, 2, 3], random), q: snapshot(renderVariant(variant, s)) })
    }
  }
  return shuffle(items, random)
}

function snapshot({ sec, stem, code, options, answer, topic }: Snapshot): Snapshot {
  return { sec, stem, options, answer, ...(code ? { code } : {}), ...(topic ? { topic } : {}) }
}

/**
 * Whether a paper can be shown and marked fairly: it holds every question as the learner saw it. A paper
 * drawn before December 2026 holds only ids and seeds, and looking those up in a later edition could show
 * a different question or mark a right answer wrong, so such an attempt is closed and given back instead.
 */
export function isMarkable(items: PaperItem[]) {
  return items.length > 0 && items.every((item) => Boolean(item.q))
}

function source(item: PaperItem): Snapshot {
  if (!item.q) throw new Error("This exam paper was stored without its questions")
  return item.q
}

/** What the learner's browser receives: no answer, no section, no source ids. */
export function viewPaper(items: PaperItem[]): PaperQuestionView[] {
  return items.map((item, i) => {
    const s = source(item)
    return { n: i + 1, stem: s.stem, ...(s.code ? { code: s.code } : {}), options: item.o.map((j) => s.options[j]) }
  })
}

export interface ExamResult {
  correct: number
  total: number
  percent: number
  passed: boolean
  sections: Record<string, { correct: number; total: number }>
}

/** answers maps question position (0-based) to the position of the chosen option as shown. */
export function gradePaper(items: PaperItem[], answers: Record<string, number>, passPercent: number): ExamResult {
  const sections: ExamResult["sections"] = {}
  let correct = 0
  items.forEach((item, i) => {
    const s = source(item)
    const chosen = answers[String(i)]
    const ok = Number.isInteger(chosen) && item.o[chosen] === s.answer
    sections[s.sec] ??= { correct: 0, total: 0 }
    sections[s.sec].total++
    if (ok) { sections[s.sec].correct++; correct++ }
  })
  const total = items.length
  const percent = total ? Math.floor((correct / total) * 100) : 0
  return { correct, total, percent, passed: total > 0 && correct / total >= passPercent / 100, sections }
}

/**
 * What to study after an attempt: for each section with a missed question, the topics of the questions
 * missed. Never the question or its answer. An unanswered question counts as missed. A question that was
 * not stored with the paper is left out, because what it asked can no longer be known.
 */
export function studyTopics(items: PaperItem[], answers: Record<string, number>) {
  const out: Record<string, string[]> = {}
  items.forEach((item, i) => {
    if (!item.q) return
    const s = item.q
    const chosen = answers[String(i)]
    if (Number.isInteger(chosen) && item.o[chosen] === s.answer) return
    const list = (out[s.sec] ??= [])
    if (s.topic && !list.includes(s.topic)) list.push(s.topic)
  })
  return out
}

export function paperQuestionIds(items: PaperItem[]) {
  return items.flatMap((i) => (i.k === "b" ? [i.id] : []))
}

/** Validates answers sent by the browser: position -> option index, within the paper. */
export function sanitizeAnswers(input: unknown, length: number): Record<string, number> {
  const out: Record<string, number> = {}
  if (!input || typeof input !== "object" || Array.isArray(input)) return out
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    const i = Number(k)
    if (Number.isInteger(i) && i >= 0 && i < length && Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 3) out[String(i)] = v as number
  }
  return out
}
