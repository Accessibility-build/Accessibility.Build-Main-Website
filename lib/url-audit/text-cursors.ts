// The keyboard pass (lib/focus-order) hides every text cursor while it compares screenshots, so a
// text field whose only focus indicator is that cursor comes back as "no visible focus". WCAG's own
// example of a visible indicator is that cursor (Understanding 2.4.7, technique G149), so each such
// stop is looked at again here: a field that shows its cursor is no longer a problem, and one where
// that cannot be told is left for a person. Used by the URL auditor and the Focus Order Checker, so
// the two tools agree.

import type { Page } from "puppeteer-core"
import { FREEZE_CSS, HELPERS_KEY } from "@/lib/focus-order/page-helpers"
import type { FocusStop, FocusSummary } from "@/lib/focus-order/types"
import { countTextCursors, probeTextCarets, type RawCaretFacts } from "@/lib/url-audit/page-checks"

/** Run straight after the keyboard pass, on the same page, while its helpers are still installed. */
export async function withTextCursors<Run extends { stops: FocusStop[]; summary: FocusSummary }>(page: Page, focus: Run): Promise<Run> {
  const bare = focus.stops.filter((stop) => stop.problems.some((problem) => problem.kind === "no-indicator"))
  if (bare.length === 0) return focus
  let facts: (RawCaretFacts | null)[] = []
  try {
    facts = await page.evaluate(probeTextCarets, bare.map((stop) => stop.selector), FREEZE_CSS, HELPERS_KEY)
  } catch (error) {
    console.error("Text cursor probe failed:", error)
  }
  return countTextCursors(focus, new Map(bare.map((stop, index) => [stop.index, facts[index] ?? null])))
}
