// Shapes and labels shared by the server code that builds the matrix on
// /research/wcag-automation-coverage (./coverage.ts) and the client component that filters it
// (./coverage-matrix.tsx). Client-safe: nothing here imports the dataset.

/** What one rule can report, as recorded in lib/data/wcag-automation-coverage.json. */
export type RuleOutcome = "failure" | "review" | "none"

/**
 * One engine's standing on one criterion. Worked out from the rules the engine itself maps to the
 * criterion, deprecated rules left out. The first that applies wins.
 *
 * fail        a rule that can report a definite failure is in the engine's default output.
 * fail-off    a rule that can report a failure exists, but not in the default output.
 * review      no failure rule; a rule that raises something short of a failure is in the default output.
 * review-off  no failure rule; such a rule exists, but not in the default output.
 * none        the engine maps no current rule to the criterion.
 */
export type CellStatus = "fail" | "fail-off" | "review" | "review-off" | "none"

export type WcagLevel = "A" | "AA" | "AAA"

export interface MatrixEngine {
  id: string
  /** Full name, for notes and the rule lists. */
  name: string
  /** Column heading. */
  label: string
  /** Second line of the column heading: the version, or what stands in for one. */
  versionLabel: string
  /** True for this site's own auditor, which is kept apart from the engines other people publish. */
  own: boolean
  /** Where the engine's own documentation of its rules is, when the rule lists send the reader there. */
  docsUrl?: string
}

export interface MatrixRule {
  id: string
  outcome: RuleOutcome
  /** The engine's own words for the outcome. */
  says: string
  /** Why the rule is not in the engine's default output, when it is not. */
  off?: string
  deprecated?: boolean
  /** A condition or correction the reader has to know. Only on this site's own rules. */
  note?: string
}

export interface MatrixCell {
  status: CellStatus
  /** How many rules the status rests on: default failure rules for "fail", and so on. */
  counted: number
  /** A short line under the label: why the rules are not default, or that they are of a weaker kind. */
  why?: string
  /** Set when every rule a review standing rests on is of a weaker kind: the engine's word for it, in the plural. */
  weak?: string
  rules: MatrixRule[]
}

export interface ActLink {
  id: string
  url: string
}

export interface MatrixRow {
  number: string
  title: string
  level: WcagLevel
  /** "Perceivable", "Operable", "Understandable" or "Robust". */
  principle: string
  href: string
  /** One cell per engine, in the order of the engines array. */
  cells: MatrixCell[]
  act: {
    /** Approved ACT rules that test the criterion. */
    approved: ActLink[]
    /** Approved ACT rules that list the criterion as a secondary requirement. */
    secondary: ActLink[]
    /** Proposed rules that name the criterion, not yet approved. */
    proposed: number
  }
}

export const STATUS_ORDER: CellStatus[] = ["fail", "fail-off", "review", "review-off", "none"]

export const STATUS_TEXT: Record<CellStatus, { label: string; meaning: string }> = {
  fail: {
    label: "Fails",
    meaning:
      "The engine maps at least one rule to this criterion that can report a definite failure with nobody's help, and the engine's default run both runs that rule and reports it.",
  },
  "fail-off": {
    label: "Fails, not default",
    meaning:
      "A rule that can report a definite failure exists, but the engine's default output does not include it. The rule is shipped switched off, is experimental, belongs to a standard that has to be chosen, or is run but left out of the engine's own report. The line under the label says which.",
  },
  review: {
    label: "Review only",
    meaning:
      "No rule here can report a failure on its own. At least one rule in the default output raises something short of a failure: a needs-review result, a warning, a notice, an alert, a recommendation, an item to verify, or a question it could not settle. When every such rule is of a weaker kind, such as a recommendation, the line under the label says so.",
  },
  "review-off": {
    label: "Review, not default",
    meaning:
      "No rule here can report a failure on its own, and the rules that could raise something for a person are not in the default output. They are off, experimental, part of another standard, or stay silent until a person answers their questions.",
  },
  none: {
    label: "No rule",
    meaning:
      "The engine maps no current rule to this criterion. A deprecated rule may still be listed under the row. It is not counted.",
  },
}

export const OUTCOME_TEXT: Record<RuleOutcome, string> = {
  failure: "can fail",
  review: "review only",
  none: "cannot report, not counted",
}
