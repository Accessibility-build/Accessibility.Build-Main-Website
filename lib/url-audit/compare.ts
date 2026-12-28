import type { AuditExtras, AuditFinding, Impact } from "@/lib/url-audit/types"

/**
 * Compares two audits of the same page: what is no longer found, what is new and what is still
 * there. Pure and client-safe, so the rules can be tested without a database or a browser.
 *
 * A scan that finds nothing is weak evidence, so an earlier problem only counts as "no longer
 * found" when the check that found it ran again on what looks like the same page. Everything else
 * goes to `unchecked`, with the reason. Nothing here is ever called "fixed".
 */

export interface RunSnapshot {
  auditId: string
  url: string
  /** ISO date the run finished. */
  at: string
  score: number
  findings: AuditFinding[]
  /** Absent on audits saved before November 2026, which ran axe-core only. */
  extras?: AuditExtras
}

export interface ChangeItem {
  ruleId: string
  title: string
  impact: Impact
  wcag: string[]
  /** Affected elements in the earlier run. Null when the rule did not fail then, or the audit is too old to have counted them. */
  before: number | null
  /** Affected elements in the later run, or null when the rule does not fail now. */
  after: number | null
  /** Why the item sits in this list, when the list's name does not say it. */
  note?: string
}

export interface RunChanges {
  /** `score` is null when the earlier audit ran fewer checks (before November 2026), so it does not compare. */
  previous: { auditId: string; at: string; score: number | null }
  score: number
  /** Failed before; the check ran again and found nothing. */
  gone: ChangeItem[]
  /** Fails now and did not before. */
  added: ChangeItem[]
  /** Fails in both runs. `before` and `after` say whether it spread or shrank. */
  same: ChangeItem[]
  /** Failed before, and this run cannot say whether it still does. */
  unchecked: ChangeItem[]
  /** Fails now, but the check did not run last time, so it may not be new. */
  firstChecked: ChangeItem[]
  /** Set when the later run does not look like the same page. */
  caution: string | null
  /** Set when axe-core itself changed between the runs. */
  engineNote: string | null
}

/** What the server answers. `changes` is null when there is no earlier audit of the page. */
export type AuditChangesReply = { ok: true; changes: RunChanges | null } | { ok: false }

type CheckId = "axe" | "dom" | "motion" | "keyboard" | "text-spacing" | "reflow"

const IMPACT_ORDER: Record<Impact, number> = { critical: 0, serious: 1, moderate: 2, minor: 3 }

/** Which step of the scan (lib/url-audit/run.ts) reports a rule. */
export function checkForRule(ruleId: string): CheckId {
  if (!ruleId.startsWith("ab-")) return "axe"
  if (ruleId.startsWith("ab-focus-") || ruleId.startsWith("ab-keyboard-")) return "keyboard"
  if (ruleId.startsWith("ab-reflow")) return "reflow"
  if (ruleId === "ab-text-spacing") return "text-spacing"
  if (ruleId === "ab-motion-ignored") return "motion"
  return "dom"
}

/**
 * The address two runs must share to be compared. The fragment, a trailing slash, letter case in
 * the host and http against https are ignored; the query is kept, because it can be another page.
 */
export function pageKey(url: string): string {
  try {
    const parsed = new URL(url)
    return `${parsed.host.toLowerCase()}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}`
  } catch {
    return url.trim()
  }
}

function checkRan(extras: AuditExtras | undefined, check: CheckId): boolean {
  if (check === "axe") return true
  if (!extras) return false
  // "Skipped" also covers a page with no looping animation left, which is an answer.
  if (check === "motion" && extras.facts.runningAnimations === 0) return true
  const row = extras.engine.checks.find((entry) => entry.id === check)
  return row?.status === "ok"
}

const pageSize = (extras: AuditExtras) => {
  const { links, buttons, formFields, images, headingCount } = extras.facts
  return links + buttons + formFields + images + headingCount
}

/** A sentence when the later run does not look like the page the earlier one saw. */
function differentPage(previous: RunSnapshot, current: RunSnapshot): string | null {
  if (!previous.extras || !current.extras) return null
  const before = previous.extras.facts.finalUrl
  const after = current.extras.facts.finalUrl
  if (before && after && pageKey(before) !== pageKey(after)) {
    return `This address now leads to a different page (${after}), so earlier problems could not be re-checked.`
  }
  const sizeBefore = pageSize(previous.extras)
  const sizeAfter = pageSize(current.extras)
  if (sizeBefore >= 20 && sizeAfter < sizeBefore * 0.3) {
    return `The page came back with far less on it than last time (${sizeAfter} links, headings, images and controls, against ${sizeBefore}). It may have been blocked, still loading or showing an error, so earlier problems could not be re-checked.`
  }
  return null
}

/**
 * Two of our checks were corrected in December 2026 and report less than they did.
 * ab-required-not-exposed no longer fails a label that says "required" or explains its asterisk,
 * and ab-focus-not-visible counts a text field's text cursor as its focus indicator. A finding the
 * earlier version saved can go missing, or cover fewer elements, with the page unchanged, so the
 * item says that the check changed. It stays in the list it would be in anyway: the rule is not
 * failing now, and page monitoring forgets a rule only when it is listed as no longer found. The
 * earlier version is recognised by what only it wrote: a violation of the first rule (it is review
 * only now), and for the second the sentence its notes carried on text fields. Returns the note to
 * show, or null for any other finding.
 */
function correctedSince(earlier: AuditFinding): string | null {
  if (earlier.ruleId === "ab-required-not-exposed" && earlier.outcome === "violation") {
    return "This check was corrected after that audit: a label that says “required” in words, or an asterisk the form explains, is no longer reported. The page itself may be unchanged."
  }
  const onTextField = (node: AuditFinding["nodes"][number]) => (node.note ?? "").includes("The blinking text cursor is not counted.") && /role="(?:textbox|searchbox|spinbutton|combobox)"/.test(node.html)
  if (earlier.ruleId === "ab-focus-not-visible" && earlier.nodes.some(onTextField)) {
    return "This check was corrected after that audit: a text field that shows its text cursor now counts as having visible focus. The page itself may be unchanged."
  }
  return null
}

/** One entry per rule: audits saved before November 2026 can hold several rows for one. */
function byRule(findings: AuditFinding[], outcome: AuditFinding["outcome"]): Map<string, AuditFinding> {
  const rules = new Map<string, AuditFinding>()
  for (const finding of findings) {
    if (finding.outcome !== outcome) continue
    const seen = rules.get(finding.ruleId)
    if (!seen) rules.set(finding.ruleId, finding)
  }
  return rules
}

const sortItems = (items: ChangeItem[]) => items.sort((a, b) => IMPACT_ORDER[a.impact] - IMPACT_ORDER[b.impact] || (b.after ?? b.before ?? 0) - (a.after ?? a.before ?? 0) || a.title.localeCompare(b.title))

export function compareRuns(previous: RunSnapshot, current: RunSnapshot): RunChanges {
  const before = byRule(previous.findings, "violation")
  const after = byRule(current.findings, "violation")
  const reviewBefore = byRule(previous.findings, "review")
  const reviewAfter = byRule(current.findings, "review")
  const caution = differentPage(previous, current)

  // Tabbing can stop early (a pop-up takes focus, time runs out). A focus problem further down the
  // page was then never reached, so its absence says nothing.
  const stopsBefore = previous.extras?.keyboard.stops ?? 0
  const stopsAfter = current.extras?.keyboard.stops ?? 0
  const keyboardCutShort = stopsBefore >= 5 && stopsAfter < stopsBefore * 0.6

  const gone: ChangeItem[] = []
  const added: ChangeItem[] = []
  const same: ChangeItem[] = []
  const unchecked: ChangeItem[] = []
  const firstChecked: ChangeItem[] = []

  const item = (finding: AuditFinding, counts: Pick<ChangeItem, "before" | "after">, note?: string): ChangeItem => ({
    ruleId: finding.ruleId,
    title: finding.title,
    impact: finding.impact,
    wcag: finding.wcag,
    ...counts,
    ...(note ? { note } : {}),
  })

  // Audits saved before November 2026 kept one example element per rule, not a count.
  const counted = (run: RunSnapshot, finding: AuditFinding) => (run.extras ? finding.nodeCount : null)

  for (const [ruleId, finding] of before) {
    const now = after.get(ruleId)
    const corrected = correctedSince(finding)
    if (now) {
      const both = { before: counted(previous, finding), after: counted(current, now) }
      // Fewer elements under a corrected check is not evidence that the page changed.
      const fewer = both.before !== null && both.after !== null && both.after < both.before
      same.push(item(now, both, fewer && corrected ? corrected : undefined))
      continue
    }
    const counts = { before: counted(previous, finding), after: null }
    const check = checkForRule(ruleId)
    if (caution) unchecked.push(item(finding, counts, "The page looked different this time."))
    else if (!checkRan(current.extras, check)) unchecked.push(item(finding, counts, "This check did not run this time."))
    else if (check === "keyboard" && keyboardCutShort) unchecked.push(item(finding, counts, `Tab reached ${stopsAfter} stops this time, against ${stopsBefore}.`))
    else if (reviewAfter.has(ruleId)) unchecked.push(item(finding, counts, "Now marked for a person to judge."))
    else gone.push(item(finding, counts, corrected ?? undefined))
  }

  for (const [ruleId, finding] of after) {
    if (before.has(ruleId)) continue
    const counts = { before: null, after: counted(current, finding) }
    if (!checkRan(previous.extras, checkForRule(ruleId))) firstChecked.push(item(finding, counts, "This check did not run last time."))
    else added.push(item(finding, counts, reviewBefore.has(ruleId) ? "Was marked for a person to judge last time." : undefined))
  }

  const axeBefore = previous.extras?.engine.axeVersion
  const axeAfter = current.extras?.engine.axeVersion
  const engineNote = axeBefore && axeAfter && axeBefore !== axeAfter ? `axe-core was updated between these runs (${axeBefore} to ${axeAfter}), which can add or remove findings on its own.` : null

  return {
    previous: { auditId: previous.auditId, at: previous.at, score: previous.extras && current.extras ? previous.score : null },
    score: current.score,
    gone: sortItems(gone),
    added: sortItems(added),
    same: sortItems(same),
    unchecked: sortItems(unchecked),
    firstChecked: sortItems(firstChecked),
    caution,
    engineNote,
  }
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** The comparison in one sentence. New problems come first, because they are what someone must act on. */
export function changesHeadline(changes: RunChanges): string {
  const { added, gone, same, unchecked, firstChecked } = changes
  // Blocked or replaced page: a count of what is missing would read like a result.
  if (changes.caution && !added.length && !same.length) return "We couldn’t compare this page this time."
  if (!added.length && !gone.length && !unchecked.length && !firstChecked.length) {
    if (!same.length) return "Nothing changed: no confirmed problems in either audit."
    const more = same.filter((item) => item.before !== null && item.after !== null && item.after > item.before).length
    const fewer = same.filter((item) => item.before !== null && item.after !== null && item.after < item.before).length
    if (!more && !fewer) return `Nothing changed: ${same.length === 1 ? "the same problem is" : `the same ${same.length} problems are`} still there.`
    const moved = [more ? `${more} on more elements` : "", fewer ? `${fewer} on fewer` : ""].filter(Boolean).join(" and ")
    return `No new problems, but ${same.length === 1 ? "the same one is" : `the same ${same.length} are`} still there: ${moved}.`
  }
  const parts: string[] = []
  if (added.length) parts.push(`${count(added.length, "new problem", "new problems")}`)
  if (gone.length) parts.push(`${gone.length} no longer found`)
  if (same.length) parts.push(`${same.length} still there`)
  if (firstChecked.length) parts.push(`${firstChecked.length} checked for the first time`)
  if (unchecked.length) parts.push(`${unchecked.length} we couldn’t re-check`)
  const sentence = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0]
  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`
}
