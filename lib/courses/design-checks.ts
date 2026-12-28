// How the "design every state" and "design the error state" tools judge a design. Pure, so every combination
// can be tested: scripts/courses/test-design-checks.mjs.

// ── Component states ──

export type Cue = "none" | "color" | "outline" | "underline" | "icon" | "fill"
export const STATES = ["hover", "focus", "selected", "disabled"] as const
export type ComponentState = (typeof STATES)[number]
export interface Judgement { pass: boolean; note: string }

function judgeState(state: ComponentState, cue: Cue): Judgement {
  switch (state) {
    case "hover": return { pass: true, note: cue === "outline" ? "Optional, and allowed, but a ring is how people expect keyboard focus to look. A subtle color change is clearer for hover." : cue === "none" ? "Hover feedback is optional; WCAG does not require it. A subtle change still helps mouse users." : "Fine. Hover is a bonus cue; never rely on it alone, because touch and keyboard users never see it." }
    case "focus": switch (cue) {
      case "outline":
      case "fill": return { pass: true, note: "A clear, sizeable change: meets 2.4.7 Focus Visible and is the kind of indicator 2.4.13 Focus Appearance describes. Check it reaches 3:1 against what is around it." }
      case "underline": return { pass: false, note: "Visible, so it can meet 2.4.7, but a bar this thin covers less area than 2.4.13 Focus Appearance (AAA) asks for, and it is easy to confuse with selection. Use it with an outline ring, not instead of one." }
      case "icon": return { pass: false, note: "An icon or a new word reads as a change of state, not as focus. Use an outline ring." }
      case "color": return { pass: false, note: "A color change alone is often too subtle and fails for people who cannot tell the colors apart. Use an outline ring." }
      default: return { pass: false, note: "Fails 2.4.7 Focus Visible: keyboard users cannot see where they are." }
    }
    case "selected": switch (cue) {
      case "icon":
      case "underline":
      case "fill": return { pass: true, note: "Selection is shown by shape, an icon or a strong contrast change, not hue alone: meets 1.4.1 Use of Color. Annotate the state for developers: aria-selected on a tab, aria-pressed on a toggle button, checked on a checkbox." }
      case "outline": return { pass: false, note: "An outline is how people expect focus to look, so they cannot tell focus and selection apart. Use a different cue." }
      case "color": return { pass: false, note: "Fails 1.4.1 Use of Color: hue alone shows the selection." }
      default: return { pass: false, note: "People cannot tell which item is selected." }
    }
    case "disabled": switch (cue) {
      case "color": return { pass: true, note: "Muted colors are the usual sign. Disabled controls are exempt from contrast minimums (1.4.3 and 1.4.11), but keep the text readable and explain why the control is unavailable." }
      case "icon": return { pass: true, note: "Words say it plainly, without relying on color. Explain nearby why the control is unavailable." }
      case "outline": return { pass: false, note: "A ring looks like keyboard focus, not like a control people cannot use." }
      case "underline":
      case "fill": return { pass: false, note: "This draws the eye and looks selected or active, not unavailable. Mute the control or say it in words." }
      default: return { pass: false, note: "Disabled controls must look different, or people will keep trying to use them." }
    }
  }
}

/**
 * Judges each state, then focus and selected together: a cue that works alone still fails when the two
 * look the same, because a focused, selected item shows both at once. Hover is optional, but not when it looks selected.
 */
export function judgeStates(cues: Record<ComponentState, Cue>): Record<ComponentState, Judgement> {
  const own = Object.fromEntries(STATES.map((s) => [s, judgeState(s, cues[s])])) as Record<ComponentState, Judgement>
  if (cues.focus === cues.selected && (cues.focus === "fill" || cues.focus === "underline")) {
    const note = "Keyboard focus and selected look the same, so people cannot tell where they are from what is chosen. Give one of them a different cue."
    own.focus = { pass: false, note }
    own.selected = { pass: false, note }
  }
  if (cues.hover !== "none" && cues.hover === cues.selected) {
    own.hover = { pass: false, note: "Hover and selected look the same, so an item that people only point at looks selected. Give hover a different cue." }
  } else if (cues.hover === "fill" && cues.focus === "fill") {
    own.hover = { pass: true, note: "Optional, and allowed, but it looks the same as your keyboard focus, so two items can look focused at once. A subtle color change is clearer for hover." }
  }
  return own
}

// ── Form error ──

export type ErrorOption = "label" | "red" | "thick" | "icon" | "message" | "fix" | "linked" | "summary"

/** The words on screen for a set of choices: the message at the field, and the summary's one entry. */
export function errorTexts(on: Record<ErrorOption, boolean>) {
  const message = on.message ? (on.fix ? "Enter an email address like name@example.com" : "Invalid email address") : null
  return { message, summary: on.summary ? message ?? "Invalid email address" : null }
}

export function judgeErrorState(on: Record<ErrorOption, boolean>) {
  const { message, summary } = errorTexts(on)
  const inText = message !== null || summary !== null
  const fixed = on.message && on.fix
  const beyondColor = inText || on.icon || on.thick
  return [
    { sc: "3.3.2 Labels or Instructions (A)", pass: on.label, note: on.label ? "The label stays visible, so people know what the field is even after typing." : "Without a visible label, people lose track of what the field is for, especially once it has a value." },
    { sc: "1.4.1 Use of Color (A)", pass: beyondColor, note: inText || on.icon ? `The error is shown by ${inText && on.icon ? "text and an icon" : inText ? "text" : "an icon"}${on.red ? " as well as color" : ", not by color"}.` : on.thick ? "The thicker border is a cue besides color, so color is not the only sign. It is a weak one: nothing says what it means." : on.red ? "Color is the only sign of the error. Turn on “View without color” to see what some people see." : "Nothing shows the error yet." },
    { sc: "3.3.1 Error Identification (A)", pass: inText, note: message ? "The error is described in text." : summary ? "The error is described in text at the top of the form. Repeat it at the field, so people find it where they fix it." : "The error must be described to the user in text, not just signaled." },
    { sc: "3.3.3 Error Suggestion (AA)", pass: fixed, note: fixed ? "The message tells people how to correct the input." : inText ? "“Invalid email address” names a problem without a fix. When you know how to fix it, say so." : "Nothing says how to fix the problem yet." },
    { sc: "1.3.1 Info and Relationships (A)", pass: on.message && on.linked, note: !on.message ? "There is no message at the field to connect yet." : on.linked ? "Annotated so developers link the message to the field; screen readers then read it with the field." : "A message that is not connected to its field may never be read when a screen reader user returns to the field." },
    { sc: "Good practice: error summary", pass: on.summary, note: on.summary ? "A summary at the top lists every error with links to the fields, which helps on long forms." : "Not required by WCAG. GOV.UK always shows a linked summary, even for one error, and the WAI forms tutorial calls a list of errors at the top helpful." },
  ]
}

// ── The order in which Tab should visit a booking page ──

export type FocusStop = "skip" | "logo" | "help" | "name" | "dob" | "email" | "change" | "continue"

/**
 * What makes an order illogical. 2.4.3 asks for an order that preserves meaning and operability, not for one
 * exact sequence, so the two header links can swap, and the summary's Change link can come before the form or
 * on either side of Continue, which does not depend on it. Returns the first thing that breaks the order, or null.
 */
export function focusOrderProblem(order: readonly FocusStop[]): string | null {
  const at = (id: FocusStop) => order.indexOf(id)
  if (at("skip") !== 0) return "The skip link has to be the first stop, or people pass the header before they can skip it."
  if (Math.max(at("logo"), at("help")) > 2) return "The header comes before the main content, so its two links belong right after the skip link."
  if (!(at("name") < at("dob") && at("dob") < at("email"))) return "The form fields should follow each other from top to bottom, in the order they appear."
  if (at("change") > at("name") && at("change") < at("email")) return "Change appointment is not part of the form. Reaching it halfway through breaks up the fields."
  if (at("continue") < at("email")) return "Continue comes after the fields it depends on. Reached earlier, it sends a form that is not filled in."
  return null
}
