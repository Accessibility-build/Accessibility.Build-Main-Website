import type { FreeTest } from "./types"
import { cpaccFreeTest } from "./cpacc"
import { wasFreeTest } from "./was"

export type { FreeTest, FreeTestQuestion } from "./types"

/** The free practice test of each exam course, by course slug: /courses/<slug>/practice-test. */
export const FREE_TESTS: Record<string, FreeTest> = {
  "cpacc-crash-course": cpaccFreeTest,
  "was-crash-course": wasFreeTest,
}

export const practiceTestRoute = (slug: string) => `/courses/${slug}/practice-test`

/** Free pages on this site that teach a topic of the tests. Shown beside a topic someone missed. */
export const TOPIC_LINKS: Record<string, { href: string; label: string }> = {
  // CPACC
  "Visual disabilities": { href: "/tools/website-vision-simulator", label: "Website vision simulator" },
  "Auditory disabilities": { href: "/guides/accessible-video-player", label: "Accessible video players, captions and transcripts" },
  "Cognitive disabilities": { href: "/guides/cognitive-accessibility", label: "Cognitive accessibility guide" },
  "Disability demographics": { href: "/research/disability-statistics", label: "Disability statistics" },
  "WCAG principles": { href: "/wcag", label: "WCAG 2.2 by principle" },
  "National and domain-specific laws": { href: "/research/accessibility-laws", label: "Accessibility laws by country" },
  "ICT accessibility standards and regulations": { href: "/checklists/en-301-549", label: "EN 301 549 checklist" },
  "Accessibility maturity models": { href: "/guides/accessibility-maturity-model", label: "Accessibility maturity models" },
  // WAS
  "WCAG conformance levels": { href: "/wcag", label: "WCAG 2.2 by level and principle" },
  "Character key shortcuts": { href: "/wcag/2-1-4", label: "WCAG 2.1.4 Character Key Shortcuts" },
  "Accessible descriptions": { href: "/guides/aria-label", label: "aria-label, aria-labelledby and aria-describedby" },
  "Using ARIA states and properties": { href: "/guides/using-aria", label: "How to use ARIA" },
  "Single page applications": { href: "/guides/focus-management", label: "Focus management guide" },
  "Form labels for screen reader users": { href: "/guides/accessible-forms", label: "Accessible forms guide" },
  "Testing with a screen reader": { href: "/guides/screen-reader-testing", label: "Screen reader testing guide" },
  "Evaluation method and sampling": { href: "/guides/how-to-audit-website-accessibility", label: "How to audit a website" },
  "Focus after content is removed": { href: "/guides/focus-management", label: "Focus management guide" },
  "Native elements and custom controls": { href: "/guides/accessible-dialog", label: "Accessible dialog guide" },
  "Input methods and interoperability": { href: "/guides/keyboard-accessibility", label: "Keyboard accessibility guide" },
  "Limits of automated tools": { href: "/research/accessibility-testing-tools-benchmark", label: "Testing tools benchmark" },
  "Reading a vendor's conformance report": { href: "/guides/vpat-accessibility-conformance-report", label: "VPAT and conformance report guide" },
}
