import { KIND_LABEL, OUTCOME_LABEL, VERDICT_LABEL, currentAltLabel } from "./csv"
import type { CheckedImage, ImageRole } from "./types"

// The fix pack: what to change on each image, in a form a developer can act on. Each image gets one
// action, the element's selector, the recommended text and a snippet with the change applied. It
// is built in the browser from the check results, so nothing extra is sent anywhere.

export type FixAction = "add-alt" | "replace-alt" | "make-decorative" | "add-long-description" | "keep" | "review"

export const ACTION_LABEL: Record<FixAction, string> = {
  "add-alt": "Add alt text",
  "replace-alt": "Replace the alt text",
  "make-decorative": 'Make decorative (alt="")',
  "add-long-description": "Keep the alt, add a long description",
  keep: "No change needed",
  review: "Review by hand",
}

export const ROLE_LABEL: Record<ImageRole, string> = {
  informative: "Informative",
  functional: "Link or button",
  decorative: "Decorative",
  text: "Image of text",
  complex: "Chart or diagram",
}

export interface Fix {
  page: string
  image: number
  element: string
  selector: string
  source: string
  currentAlt: string
  action: FixAction
  /** Recommended alt; "" means alt="". null when there is no AI verdict to recommend from. */
  recommendedAlt: string | null
  role: ImageRole | null
  longDescription: string
  reason: string
  snippet: string
  reused: boolean
}

function attr(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")
}

function shortSrc(src: string | null): string {
  if (!src) return "…"
  try {
    const url = new URL(src)
    return url.pathname.split("/").filter(Boolean).pop() || url.hostname
  } catch {
    return src
  }
}

/** The element with the recommended change applied, or "" when there is nothing to change. */
export function snippetFor(image: CheckedImage, alt: string | null, longDescription: string): string {
  if (alt === null) return ""
  const describedId = `img-${image.id}-description`
  const describedBy = longDescription ? ` aria-describedby="${describedId}"` : ""
  const description = longDescription ? `\n<p id="${describedId}">${attr(longDescription)}</p>` : ""
  if (image.kind === "svg") {
    return alt === "" ? `<svg aria-hidden="true" focusable="false">…</svg>` : `<svg role="img" aria-label="${attr(alt)}"${describedBy}>…</svg>${description}`
  }
  if (image.kind === "role-img") {
    return alt === "" ? `<${image.tag} aria-hidden="true">…</${image.tag}>` : `<${image.tag} role="img" aria-label="${attr(alt)}"${describedBy}>…</${image.tag}>${description}`
  }
  if (image.kind === "input-image") return `<input type="image" src="${attr(shortSrc(image.src))}" alt="${attr(alt)}">`
  if (image.kind === "area") return `<area href="${attr(image.control?.href ?? "…")}" alt="${attr(alt)}">`
  return `<img src="${attr(shortSrc(image.src))}" alt="${attr(alt)}"${describedBy}>${description}`
}

export function fixFor(image: CheckedImage, page: string): Fix {
  const ai = image.ai
  let action: FixAction
  if (!ai) action = image.outcome === "fail" || image.outcome === "review" ? "review" : "keep"
  else if (ai.verdict === "needs_alt") action = "add-alt"
  else if (ai.verdict === "incomplete" || ai.verdict === "inaccurate") action = "replace-alt"
  else if (ai.verdict === "should_be_decorative") action = "make-decorative"
  else if (ai.longDescription && !image.describedBy) action = "add-long-description"
  else action = "keep"
  const recommendedAlt = ai ? ai.suggestedAlt : null
  const longDescription = ai?.longDescription && !image.describedBy ? ai.longDescription : ""
  return {
    page,
    image: image.id,
    element: KIND_LABEL[image.kind],
    selector: image.selector,
    source: image.src ?? "",
    currentAlt: currentAltLabel(image),
    action,
    recommendedAlt,
    role: ai?.role ?? null,
    longDescription,
    reason: ai?.reason ?? image.findings.map((finding) => finding.title).join("; "),
    snippet: action === "keep" || action === "review" ? "" : snippetFor(image, recommendedAlt, longDescription),
    reused: Boolean(ai?.reused),
  }
}

const ORDER: FixAction[] = ["add-alt", "replace-alt", "make-decorative", "add-long-description", "review", "keep"]

export function buildFixes(pages: { url: string; images: CheckedImage[] }[]): Fix[] {
  return pages
    .flatMap((page) => page.images.map((image) => fixFor(image, page.url)))
    .sort((a, b) => ORDER.indexOf(a.action) - ORDER.indexOf(b.action) || a.page.localeCompare(b.page) || a.image - b.image)
}

function cell(value: string | number | null | undefined): string {
  let text = value == null ? "" : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function fixesToCsv(fixes: Fix[]): string {
  const header = ["Page", "Image", "Action", "Element", "Selector", "Current alt", "Recommended alt", "Role", "Long description", "Reason", "Snippet", "Source", "Reused from an earlier page"]
  const rows = fixes.map((fix) =>
    [
      fix.page,
      fix.image,
      ACTION_LABEL[fix.action],
      fix.element,
      fix.selector,
      fix.currentAlt,
      fix.recommendedAlt === null ? "" : fix.recommendedAlt || 'alt=""',
      fix.role ? ROLE_LABEL[fix.role] : "",
      fix.longDescription,
      fix.reason,
      fix.snippet,
      fix.source,
      fix.reused ? "yes" : "",
    ]
      .map(cell)
      .join(","),
  )
  return [header.map(cell).join(","), ...rows].join("\r\n")
}

/** A Markdown fix list grouped by action, for a ticket or a pull request description. */
export function fixesToMarkdown(fixes: Fix[], checkedAt: string): string {
  const lines: string[] = [`# Alt text fix pack`, "", `Generated by the Accessibility.build Alt Text Checker on ${checkedAt}.`, ""]
  const pages = Array.from(new Set(fixes.map((fix) => fix.page)))
  lines.push(`Pages: ${pages.map((page) => `<${page}>`).join(", ")}`, "")
  const counts = ORDER.map((action) => [action, fixes.filter((fix) => fix.action === action).length] as const).filter(([, count]) => count)
  lines.push(counts.map(([action, count]) => `- ${ACTION_LABEL[action]}: ${count}`).join("\n"), "")
  lines.push("AI suggestions are a second opinion from a vision model. Check each one against what the image is for before you change it.", "")
  for (const action of ORDER) {
    if (action === "keep") continue
    const group = fixes.filter((fix) => fix.action === action)
    if (!group.length) continue
    lines.push(`## ${ACTION_LABEL[action]} (${group.length})`, "")
    for (const fix of group) {
      lines.push(`### Image ${fix.image}${pages.length > 1 ? ` on ${fix.page}` : ""}`, "")
      lines.push(`- Selector: \`${fix.selector}\``)
      if (fix.source) lines.push(`- Source: ${fix.source}`)
      lines.push(`- Current: ${fix.currentAlt || "(none)"}`)
      if (fix.recommendedAlt !== null) lines.push(`- Recommended: ${fix.recommendedAlt === "" ? 'alt=""' : fix.recommendedAlt}`)
      if (fix.role) lines.push(`- Role: ${ROLE_LABEL[fix.role]}`)
      if (fix.reason) lines.push(`- Why: ${fix.reason}`)
      if (fix.longDescription) lines.push(`- Long description: ${fix.longDescription}`)
      if (fix.snippet) lines.push("", "```html", fix.snippet, "```")
      lines.push("")
    }
  }
  return lines.join("\n")
}

export function fixesToJson(fixes: Fix[], checkedAt: string): string {
  return JSON.stringify({ generator: "Accessibility.build Alt Text Checker", checkedAt, fixes }, null, 2)
}

export { OUTCOME_LABEL, VERDICT_LABEL }
