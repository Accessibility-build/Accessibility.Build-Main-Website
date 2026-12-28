// Rules for sitting a full practice exam the way the real one is sat: which questions go on a
// mixed paper, how a result is read by domain, and what to study next. Pure, so it is tested
// without a browser (scripts/courses/test-exam-simulation.mjs).
import type { CourseAttemptSnapshot } from "./practice-types"
import type { CourseQuestion } from "./types"
import { shuffle } from "./practice-state"

type DomainCounts = [number, number, number]

/** Share `total` places between groups in proportion to their size, at least one each when there is room. */
export function sharePlaces(sizes: number[], total: number): number[] {
  const available = sizes.reduce((sum, n) => sum + n, 0)
  const places = Math.min(total, available)
  if (!places) return sizes.map(() => 0)
  const exact = sizes.map((n) => (n * places) / available)
  const shares = exact.map((n, i) => Math.min(sizes[i], Math.max(places >= sizes.length && sizes[i] ? 1 : 0, Math.floor(n))))
  const rank = exact.map((n, i) => ({ i, rest: n - Math.floor(n) })).sort((a, b) => b.rest - a.rest || sizes[b.i] - sizes[a.i])
  let left = places - shares.reduce((sum, n) => sum + n, 0)
  while (left > 0) {
    const before = left
    for (const { i } of rank) {
      if (left > 0 && shares[i] < sizes[i]) { shares[i]++; left-- }
    }
    if (left === before) break
  }
  // The guaranteed places can overshoot; take them back from the largest shares.
  while (left < 0) {
    const largest = shares.indexOf(Math.max(...shares))
    shares[largest]--; left++
  }
  return shares
}

const answerText = (q: CourseQuestion) => q.options[q.answer].toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()

/**
 * A full paper drawn from the drill questions, so the two reserved mock exams stay unseen. It has the
 * published number of questions for each domain, spread over that domain's sections, and takes the
 * questions this learner has met least often first. Questions with the same right answer are kept apart
 * where there is a choice, because one would give the other away.
 */
export function drawMixedPaper(questions: CourseQuestion[], counts: DomainCounts, exposure: Record<string, number> = {}, random: () => number = Math.random): string[] {
  const paper: CourseQuestion[] = []
  const answers = new Set<string>()
  counts.forEach((count, index) => {
    const drills = questions.filter((q) => q.set === "drill" && q.d === index + 1)
    const sections = [...new Set(drills.map((q) => q.sec))]
    const pools = sections.map((sec) => shuffle(drills.filter((q) => q.sec === sec), random).sort((a, b) => (exposure[a.id] ?? 0) - (exposure[b.id] ?? 0)))
    const shares = sharePlaces(pools.map((pool) => pool.length), count)
    pools.forEach((pool, i) => {
      const chosen: CourseQuestion[] = []
      const repeated: CourseQuestion[] = []
      for (const q of pool) {
        if (chosen.length === shares[i]) break
        if (answers.has(answerText(q))) { repeated.push(q); continue }
        chosen.push(q); answers.add(answerText(q))
      }
      paper.push(...chosen, ...repeated.slice(0, shares[i] - chosen.length))
    })
  })
  return shuffle(paper, random).map((q) => q.id)
}

export type DomainBand = "strong" | "close" | "weak"

/** Our own bands. IAAP reports above, near or below standard by domain and does not publish the cut-offs. */
export const BAND_FLOOR = { strong: 80, close: 65 } as const
export const BAND_TEXT: Record<DomainBand, string> = {
  strong: `Strong: ${BAND_FLOOR.strong}% or more`,
  close: `Close: ${BAND_FLOOR.close}% to ${BAND_FLOOR.strong - 1}%`,
  weak: `Needs work: under ${BAND_FLOOR.close}%`,
}

export function percent(correct: number, total: number) {
  return total ? Math.round((100 * correct) / total) : 0
}

export function domainBand(correct: number, total: number): DomainBand {
  const score = percent(correct, total)
  return score >= BAND_FLOOR.strong ? "strong" : score >= BAND_FLOOR.close ? "close" : "weak"
}

export interface StudyTarget { sec: string; title: string; correct: number; total: number; lessonKey?: string }

type Marked = Pick<CourseAttemptSnapshot, "questions" | "answers">

/** The sections that cost the most marks, worst first. */
export function studyTargets(attempt: Marked, limit = 5): StudyTarget[] {
  const bySection = new Map<string, StudyTarget>()
  for (const q of attempt.questions) {
    const target = bySection.get(q.sec) ?? { sec: q.sec, title: q.secTitle, correct: 0, total: 0, lessonKey: undefined }
    target.total++
    if (attempt.answers[q.id] === q.answer) target.correct++
    else target.lessonKey ??= q.lessonKey
    bySection.set(q.sec, target)
  }
  return [...bySection.values()]
    .filter((t) => t.correct < t.total)
    .sort((a, b) => (b.total - b.correct) - (a.total - a.correct) || a.correct / a.total - b.correct / b.total)
    .slice(0, limit)
}

/** Seconds for each question: what was used on average, and what the time limit allows. */
export function pace(elapsedSeconds: number, answered: number, total: number, limitSeconds: number) {
  return {
    used: answered ? Math.round(elapsedSeconds / answered) : 0,
    allowed: total && limitSeconds ? Math.round(limitSeconds / total) : 0,
  }
}
