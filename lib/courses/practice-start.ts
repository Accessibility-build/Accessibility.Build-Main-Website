import type { PracticeStart } from "./practice-types"

export interface PracticeSearchParams { view?: string; topic?: string; attempt?: string; session?: string; mock?: string }

const VIEWS = ["flashcards", "topics", "review", "history"] as const
const PAPERS = ["A", "B", "mixed"] as const

/** What the address of the practice area asks for. Anything unknown is ignored. */
export function practiceStart(sp: PracticeSearchParams, sections: Array<{ ref: string }>): PracticeStart {
  return {
    view: VIEWS.find((view) => view === sp.view),
    topics: (sp.topic ?? "").split(",").map((t) => t.trim()).filter((t) => sections.some((s) => s.ref === t)),
    attempt: sp.attempt,
    session: sp.session,
    mock: PAPERS.find((paper) => paper === sp.mock),
  }
}
