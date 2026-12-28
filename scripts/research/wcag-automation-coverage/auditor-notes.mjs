// Where this site's own URL Accessibility Auditor is read more strictly than its code labels it.
//
// The auditor's rule table (lib/url-audit/rules.ts) calls some of its checks "violation". For a
// table that compares our tool with other people's, that label is not enough on its own: a check
// only counts as able to report a definite failure when nothing in the check's own code, and
// nothing in WCAG or its techniques, says its finding can still pass. Each entry below moves one
// rule to "review" for the criteria named, and gives the evidence.
//
// Evidence of kind "code" is a line of this repository. extract.mjs stops if that line is no
// longer in the file, so a change to the auditor makes someone look at the entry again.
// Evidence of kind "w3c" is a sentence on a W3C page, read by a person on the day in `checked`;
// verify.mjs looks for the sentence again and records the day it did.
//
// Nothing here edits the auditor. It only decides how the auditor is counted on the research page.

export const AUDITOR_ADJUSTMENTS = [
  {
    rule: "ab-focus-obscured",
    criteria: ["2.4.11"],
    to: "review",
    reason: "The check's own message says its finding can still pass, which is Note 2 of the criterion.",
    evidence: [
      {
        kind: "code",
        file: "lib/focus-order/focus-run.ts",
        quote: "If that layer can be closed without moving focus, for example with Escape, this can still pass.",
      },
      {
        kind: "w3c",
        url: "https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum",
        quote: "If the user can reveal the focused component without advancing the keyboard focus, the component with focus is not considered visually hidden due to author-created content.",
        checked: "2026-12-28",
      },
    ],
  },
  {
    rule: "ab-required-not-exposed",
    criteria: ["3.3.2"],
    to: "review",
    reason: "The check fails a field whose label says it is required. W3C technique H90 lists that pattern as a sufficient way to meet 3.3.2.",
    evidence: [
      {
        kind: "code",
        file: "lib/url-audit/page-checks.ts",
        quote: 'if (/\\*|\\(required\\)|\\brequired\\b/i.test(labelText) && isVisible(field)) add("ab-required-not-exposed"',
      },
      {
        kind: "w3c",
        url: "https://www.w3.org/WAI/WCAG22/Techniques/html/H90",
        quote: "This technique relates to 3.3.2 Labels or Instructions (Sufficient when used with G131: Providing descriptive labels).",
        checked: "2026-12-28",
      },
    ],
  },
]

// Rules that keep the outcome the code gives them, with a condition the reader has to know.
// `text` may use {n}, which is filled from the number captured by `pattern` in the same file.
export const AUDITOR_CAVEATS = [
  {
    rule: "ab-reflow",
    text: "A violation only when the page overflows a 320 pixel window by more than {n} pixels and text causes it. Otherwise the auditor reports it for review.",
    evidence: [
      {
        kind: "code",
        file: "lib/url-audit/run.ts",
        quote: 'outcome: reflow.textual && overflow > 20 ? "violation" : "review",',
        pattern: "reflow\\.textual && overflow > (\\d+) \\? \"violation\" : \"review\"",
      },
    ],
  },
  {
    rule: "ab-focus-not-visible",
    text: "The check does not count the blinking text cursor as a focus indicator, although WCAG's own examples for 2.4.7 accept it in a text field. A text field with no other indicator is reported as a violation.",
    evidence: [
      { kind: "code", file: "lib/focus-order/focus-run.ts", quote: '(typing ? " The blinking text cursor is not counted." : "")' },
      { kind: "code", file: "lib/focus-order/page-helpers.ts", quote: "caret-color: transparent !important;" },
      {
        kind: "w3c",
        url: "https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html",
        quote: "When text fields receive focus, a vertical bar is displayed in the field, indicating that the user can insert text, OR all of the text is highlighted, indicating that the user can type over the text.",
        checked: "2026-12-28",
      },
    ],
  },
]

// The time each optional step of the scan needs to have left, read from lib/url-audit/run.ts.
// `pattern` captures the number of milliseconds in the condition that guards the step.
export const AUDITOR_STEP_BUDGETS = [
  { step: "motion", label: "reduced motion", pattern: "runningAnimations > 0 && timeLeft\\(\\) > ([\\d_]+)" },
  { step: "keyboard", label: "keyboard pass", pattern: "if \\(timeLeft\\(\\) > ([\\d_]+)\\) \\{\\s*try \\{\\s*focus = await runFocusOrder" },
  { step: "text-spacing", label: "text spacing", pattern: "if \\(timeLeft\\(\\) > ([\\d_]+)\\) \\{\\s*try \\{\\s*await page\\.evaluate\\(probeTextSpacing" },
  { step: "reflow", label: "reflow", pattern: "if \\(timeLeft\\(\\) > ([\\d_]+)\\) \\{\\s*try \\{\\s*await page\\.setViewport\\(\\{ width: 320" },
]
