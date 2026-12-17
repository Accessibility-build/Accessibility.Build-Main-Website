import { getToolBySlug, type ToolCatalogItem } from "@/lib/tool-catalog"
import { guideCategories, type GuideEntry } from "@/lib/guides/catalog"
import { formatServicePrice, serviceStartingPrices } from "@/lib/service-pricing"

/**
 * Turns the two onboarding answers (role and goals, saved in users.metadata by
 * /api/user/onboarding) into what the dashboard shows first: one starting
 * action, up to six tools, three things to read and, only for people who asked
 * about professional help, one priced service.
 *
 * Pure: no database or request access, so the rules can be tested directly.
 * Tool names, guide titles, reading times and prices are read from their own
 * catalogs, never copied here.
 */

export const dashboardRoles = ["developer", "designer", "product", "content", "consultant", "other"] as const
export const dashboardGoals = ["wcag-aa", "audit-existing-site", "design-system", "documents", "training", "service-support"] as const

export type DashboardRole = (typeof dashboardRoles)[number]
export type DashboardGoal = (typeof dashboardGoals)[number]

export interface DashboardProfile {
  role: DashboardRole
  goals: DashboardGoal[]
}

/** How the role reads in "Picked for your work as ...". Null when it would read oddly. */
const roleWork: Record<DashboardRole, string | null> = {
  developer: "a developer",
  designer: "a designer",
  product: "a product, QA or project lead",
  content: "a content or document specialist",
  consultant: "an accessibility consultant",
  other: null,
}

export interface StartAction {
  title: string
  description: string
  href: string
  action: string
  /** A second, smaller link beside the main one. */
  secondary?: { label: string; href: string }
  icon: "scan" | "palette" | "document" | "checklist" | "book"
}

export interface ReadingPick {
  href: string
  title: string
  minutes: number
  demo: boolean
}

export interface ServicePick {
  label: string
  description: string
  href: string
}

export interface DashboardPlan {
  profile: DashboardProfile | null
  /** "Picked for your work as a designer." or a goal-based line for the "other" role. */
  summary: string | null
  start: StartAction
  tools: ToolCatalogItem[]
  reading: ReadingPick[]
  service: ServicePick | null
}

/** Reads the saved answers. Anything unexpected counts as not answered. */
export function readDashboardProfile(metadata: unknown): DashboardProfile | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null
  const saved = metadata as Record<string, unknown>
  if (saved.onboardingCompleted !== true) return null
  const role = saved.accessibilityRole
  if (typeof role !== "string" || !(dashboardRoles as readonly string[]).includes(role)) return null
  const goals = Array.isArray(saved.accessibilityGoals)
    ? saved.accessibilityGoals.filter((goal): goal is DashboardGoal => typeof goal === "string" && (dashboardGoals as readonly string[]).includes(goal))
    : []
  return { role: role as DashboardRole, goals: [...new Set(goals)] }
}

const starts = {
  audit: {
    title: "Check a website",
    description: "Find accessibility issues on a web page and get guidance on what to fix next.",
    href: "/tools/url-accessibility-auditor",
    action: "Start website audit",
    icon: "scan",
  },
  design: {
    title: "Build a palette that passes",
    description: "Build color scales that keep their contrast, preview them for color vision differences, and export them to your platform.",
    href: "/tools/accessible-palette-studio",
    action: "Open Palette Studio",
    secondary: { label: "Typography Studio", href: "/tools/accessible-typography-studio" },
    icon: "palette",
  },
  documents: {
    title: "Check a PDF or Office file",
    description: "Check a PDF for tagging, structure, language, image and form problems, or check a Word or PowerPoint file without it leaving your browser.",
    href: "/tools/pdf-accessibility-checker",
    action: "Check a PDF",
    secondary: { label: "Word or PowerPoint", href: "/tools/word-powerpoint-accessibility-checker" },
    icon: "document",
  },
  checklist: {
    title: "Work through WCAG 2.2 AA",
    description: "Every WCAG 2.2 success criterion, filterable by level. Track your progress, add notes and export to PDF or Excel.",
    href: "/checklists/wcag-2-2",
    action: "Open the checklist",
    secondary: { label: "Excel version", href: "/checklists/wcag-2-2/excel" },
    icon: "checklist",
  },
  learn: {
    title: "Learn by trying it",
    description: "Guides with live demos that put the accessible version beside a broken one, so you can try both with a keyboard or screen reader.",
    href: "/guides",
    action: "Browse the guides",
    secondary: { label: "WCAG 2.2 explained", href: "/wcag" },
    icon: "book",
  },
} satisfies Record<string, StartAction>

/** The one action at the top. Fixed order, so the same answers always give the same page. */
function pickStart(profile: DashboardProfile): StartAction {
  const has = (goal: DashboardGoal) => profile.goals.includes(goal)
  // Someone who came to audit a site, and whose job is testing or building, wants the auditor first.
  if (has("audit-existing-site") && profile.role !== "designer" && profile.role !== "content") return starts.audit
  if (profile.role === "designer" || has("design-system")) return starts.design
  if (profile.role === "content" || has("documents")) return starts.documents
  if (has("audit-existing-site")) return starts.audit
  if (has("wcag-aa")) return starts.checklist
  if (has("training")) return starts.learn
  return starts.audit
}

const roleTools: Record<DashboardRole, string[]> = {
  developer: ["focus-order-checker", "accessible-name-previewer", "accessibility-code-generator", "screen-reader-simulator", "heading-analyzer", "target-size-checker"],
  designer: ["contrast-checker", "accessible-typography-studio", "target-size-checker", "dark-mode-contrast-checker", "text-over-image-contrast-checker", "website-vision-simulator"],
  product: ["url-accessibility-auditor", "accessibility-maturity-assessment", "accessibility-statement-checker", "eaa-scope-checker", "ada-compliance-risks", "heading-analyzer"],
  content: ["alt-text-generator", "readability-checker", "word-powerpoint-accessibility-checker", "alt-text-checker", "heading-analyzer", "accessibility-statement-generator"],
  consultant: ["url-accessibility-auditor", "accessibility-audit-helper", "accessibility-report-generator", "focus-order-checker", "overlay-detector", "accessibility-statement-checker"],
  other: ["url-accessibility-auditor", "contrast-checker", "heading-analyzer", "alt-text-generator", "readability-checker", "focus-order-checker"],
}

const goalTools: Record<DashboardGoal, string[]> = {
  "audit-existing-site": ["url-accessibility-auditor", "focus-order-checker", "screen-reader-simulator"],
  "design-system": ["accessible-palette-studio", "accessible-typography-studio", "target-size-checker"],
  documents: ["pdf-accessibility-checker", "word-powerpoint-accessibility-checker", "alt-text-checker"],
  "wcag-aa": ["contrast-checker", "heading-analyzer", "focus-order-checker"],
  training: ["screen-reader-simulator", "website-vision-simulator"],
  "service-support": [],
}

const roleReading: Record<DashboardRole, string[]> = {
  developer: ["/guides/using-aria", "/guides/keyboard-accessibility", "/guides/focus-management"],
  designer: ["/guides/accessible-color-palettes", "/guides/accessible-typography-wcag", "/guides/fix-brand-colors-wcag"],
  product: ["/guides/wcag-2-2-aa-requirements", "/guides/how-to-audit-website-accessibility", "/guides/accessibility-rfp-clauses"],
  content: ["/guides/how-to-write-alt-text", "/guides/pdf-accessibility", "/guides/cognitive-accessibility"],
  consultant: ["/guides/automated-vs-manual-accessibility-testing", "/guides/accessibility-audit-report", "/guides/screen-reader-testing"],
  other: ["/guides/wcag-2-2-aa-requirements", "/guides/keyboard-accessibility", "/guides/how-to-write-alt-text"],
}

const goalReading: Record<DashboardGoal, string[]> = {
  "wcag-aa": ["/guides/wcag-2-2-aa-requirements"],
  "audit-existing-site": ["/guides/how-to-audit-website-accessibility", "/guides/automated-vs-manual-accessibility-testing"],
  "design-system": ["/guides/accessible-color-palettes", "/guides/keyboard-accessibility"],
  documents: ["/guides/pdf-accessibility", "/guides/accessible-word-documents"],
  training: ["/guides/screen-reader-testing"],
  "service-support": ["/guides/what-to-expect-accessibility-audit"],
}

/** Takes one from each list in turn, so the role and every goal get a say before any gets a second. */
function interleave(lists: string[][], skip: Set<string>, limit: number): string[] {
  const picked: string[] = []
  const seen = new Set(skip)
  for (let round = 0; picked.length < limit && lists.some((list) => round < list.length); round++) {
    for (const list of lists) {
      const item = list[round]
      if (!item || seen.has(item)) continue
      seen.add(item)
      picked.push(item)
      if (picked.length === limit) break
    }
  }
  return picked
}

/**
 * The role leads (it says what someone does every day), the goals follow one at
 * a time, and the rest of the role's list fills any room left.
 */
function blend(roleList: string[], goalLists: string[][], fallback: string[], lead: number, skip: Set<string>, limit: number): string[] {
  const seen = new Set(skip)
  const picked: string[] = []
  const add = (item: string) => {
    if (picked.length < limit && !seen.has(item)) {
      seen.add(item)
      picked.push(item)
    }
  }
  roleList.slice(0, lead).forEach(add)
  interleave(goalLists, seen, limit).forEach(add)
  roleList.slice(lead).forEach(add)
  fallback.forEach(add)
  return picked
}

const guidesByHref = new Map<string, GuideEntry>(guideCategories.flatMap((category) => category.guides.map((guide) => [guide.href, guide] as const)))

function pickService(profile: DashboardProfile): ServicePick | null {
  if (!profile.goals.includes("service-support")) return null
  if (profile.role === "designer" || profile.goals.includes("design-system")) {
    return {
      label: `Accessible design reviews from ${formatServicePrice(serviceStartingPrices.designReviews)}`,
      description: "Annotated feedback on your screens and components before they are built.",
      href: "/services/design-reviews",
    }
  }
  return {
    label: `Accessibility audits from ${formatServicePrice(serviceStartingPrices.audits)}`,
    description: "Manual and automated testing of an agreed sample, with a report your team can work from.",
    href: "/services/accessibility-audits",
  }
}

const defaultStart: StartAction = starts.audit
const defaultTools = ["contrast-checker", "alt-text-generator", "heading-analyzer"]
/** Fills any slots the role and goals leave empty, so every plan shows six tools and three guides. */
const fallbackTools = ["contrast-checker", "heading-analyzer", "focus-order-checker", "alt-text-generator", "readability-checker", "screen-reader-simulator", "target-size-checker"]
const fallbackReading = ["/guides/wcag-2-2-aa-requirements", "/guides/keyboard-accessibility", "/guides/how-to-write-alt-text", "/guides/how-to-audit-website-accessibility"]

/** Every list the rules draw from, for the catalog checks in scripts/account/test-account-ui.mjs. */
export const dashboardPickSources = {
  starts: Object.values(starts),
  tools: [...Object.values(roleTools), ...Object.values(goalTools), defaultTools, fallbackTools].flat(),
  reading: [...Object.values(roleReading), ...Object.values(goalReading), fallbackReading].flat(),
}

export function planDashboard(profile: DashboardProfile | null): DashboardPlan {
  const resolveTools = (slugs: string[]) => slugs.map(getToolBySlug).filter((tool): tool is ToolCatalogItem => Boolean(tool))

  if (!profile) {
    return { profile: null, summary: null, start: defaultStart, tools: resolveTools(defaultTools), reading: [], service: null }
  }

  const start = pickStart(profile)
  // The start action's own tool is already on screen, so it is not repeated in the list.
  const startTool = start.href.startsWith("/tools/") ? start.href.slice("/tools/".length) : ""
  const toolSlugs = blend(roleTools[profile.role], profile.goals.map((goal) => goalTools[goal]), fallbackTools, 3, new Set([startTool]), 6)

  const readingHrefs = blend(roleReading[profile.role], profile.goals.map((goal) => goalReading[goal]), fallbackReading, 2, new Set(), 3)
  const reading = readingHrefs.flatMap((href) => {
    const guide = guidesByHref.get(href)
    return guide ? [{ href, title: guide.title, minutes: guide.minutes, demo: Boolean(guide.demo) }] : []
  })

  const work = roleWork[profile.role]
  return {
    profile,
    summary: work ? `Picked for your work as ${work}.` : "Picked for the goals you chose.",
    start,
    tools: resolveTools(toolSlugs),
    reading,
    service: pickService(profile),
  }
}

