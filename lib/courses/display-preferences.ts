/**
 * Reading preferences for the course workspace. Stored in this browser only, applied as data
 * attributes on <html>, and styled by components/courses/course-display.css. Every rule there is
 * scoped to pages that contain the course workspace, so nothing leaks into the public site.
 *
 * The theme is not stored here: it belongs to the site-wide theme (next-themes).
 */
export const DISPLAY_STORAGE_KEY = "course-display:v1"

export const TEXT_SIZES = ["100", "115", "130", "150"] as const
export const SPACINGS = ["default", "wide"] as const
export const CONTRASTS = ["default", "more"] as const

export interface DisplayPreferences {
  textSize: (typeof TEXT_SIZES)[number]
  spacing: (typeof SPACINGS)[number]
  contrast: (typeof CONTRASTS)[number]
}

export const DEFAULT_DISPLAY: DisplayPreferences = { textSize: "100", spacing: "default", contrast: "default" }

/** The <html> attribute for each preference. A default value removes the attribute. */
export const DISPLAY_ATTRIBUTES = {
  textSize: "data-course-text",
  spacing: "data-course-spacing",
  contrast: "data-course-contrast",
} as const

const pick = <T extends string>(allowed: readonly T[], value: unknown, fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback)

/** Anything unknown, malformed or from a later version falls back to the default, field by field. */
export function parseDisplayPreferences(raw: string | null | undefined): DisplayPreferences {
  let value: Record<string, unknown> = {}
  try {
    const parsed = raw ? JSON.parse(raw) : {}
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) value = parsed
  } catch {
    // A damaged value means defaults, never a broken page.
  }
  return {
    textSize: pick(TEXT_SIZES, value.textSize, DEFAULT_DISPLAY.textSize),
    spacing: pick(SPACINGS, value.spacing, DEFAULT_DISPLAY.spacing),
    contrast: pick(CONTRASTS, value.contrast, DEFAULT_DISPLAY.contrast),
  }
}

export function displayAttributeValues(prefs: DisplayPreferences): Record<string, string | null> {
  return {
    [DISPLAY_ATTRIBUTES.textSize]: prefs.textSize === "100" ? null : prefs.textSize,
    [DISPLAY_ATTRIBUTES.spacing]: prefs.spacing === "default" ? null : prefs.spacing,
    [DISPLAY_ATTRIBUTES.contrast]: prefs.contrast === "default" ? null : prefs.contrast,
  }
}

export function applyDisplayPreferences(prefs: DisplayPreferences, root: HTMLElement = document.documentElement) {
  for (const [name, value] of Object.entries(displayAttributeValues(prefs))) {
    if (value === null) root.removeAttribute(name)
    else root.setAttribute(name, value)
  }
}

export function readDisplayPreferences(): DisplayPreferences {
  try {
    return parseDisplayPreferences(window.localStorage.getItem(DISPLAY_STORAGE_KEY))
  } catch {
    return DEFAULT_DISPLAY
  }
}

/** Returns false when the browser refuses storage; the preference still applies to this page. */
export function saveDisplayPreferences(prefs: DisplayPreferences): boolean {
  try {
    window.localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(prefs))
    return true
  } catch {
    return false
  }
}

/**
 * Runs inline in the root layout's <head>, before the page paints, so a saved text size never makes
 * the page jump. It acts only on course learning pages (the same paths as isCourseLearningPath), is
 * dependency-free and defensive, and may only set the three known attributes to known values.
 */
export const DISPLAY_BOOT_SCRIPT = `(function(){try{if(!/^\\/courses\\/[^/]+\\/learn(?:\\/|$)/.test(location.pathname))return;var p=JSON.parse(localStorage.getItem(${JSON.stringify(DISPLAY_STORAGE_KEY)})||"{}")||{};var r=document.documentElement;function s(n,v,ok){if(ok.indexOf(v)>-1)r.setAttribute(n,v);}s(${JSON.stringify(DISPLAY_ATTRIBUTES.textSize)},p.textSize,${JSON.stringify(TEXT_SIZES.filter((v) => v !== "100"))});s(${JSON.stringify(DISPLAY_ATTRIBUTES.spacing)},p.spacing,["wide"]);s(${JSON.stringify(DISPLAY_ATTRIBUTES.contrast)},p.contrast,["more"]);}catch(e){}})();`
