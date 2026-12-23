import { createHash } from "node:crypto"

/**
 * The daily light check: a page's HTML reduced to three hashes, so "did anything change?" costs one
 * plain request instead of a browser. It sees the HTML the server sends, not what scripts draw
 * afterwards, which is why every monitored page also gets a full audit at least once a month.
 */

export interface Fingerprint {
  /** Visible words. Numbers are ignored, so prices, dates and counters do not count as a change. */
  text: string
  /** Headings, links, buttons, form fields, image descriptions, roles and labels. */
  structure: string
  /** The site's own stylesheets and scripts, which change when a new version is released. */
  assets: string
  /** How many structural elements there are, to spot a page that came back nearly empty. */
  size: number
  /** How many of the site's own files it loads. A page drawn by scripts has little else to go on. */
  files: number
}

export type ChangedPart = "text" | "structure" | "assets"

const hash = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32)
const squash = (value: string) =>
  value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&[a-z]+;|&#x?[0-9a-f]+;/gi, "·")
    .replace(/\d+/g, "#")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()

function attributes(tag: string): Record<string, string> {
  const found: Record<string, string> = {}
  for (const match of tag.matchAll(/([a-z][a-z0-9:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/gi)) {
    const name = match[1].toLowerCase()
    if (!(name in found)) found[name] = match[2] ?? match[3] ?? match[4] ?? ""
  }
  return found
}

/** The path only: query strings and fragments carry sessions, campaigns and cache busters. */
function pathOf(href: string, base: URL): { host: string; path: string } | null {
  try {
    const url = new URL(href, base)
    if (url.protocol !== "http:" && url.protocol !== "https:") return { host: "", path: url.protocol }
    return { host: url.host.toLowerCase(), path: url.pathname }
  } catch {
    return null
  }
}

export function fingerprintHtml(html: string, pageUrl: string): Fingerprint {
  const base = new URL(pageUrl)
  const assets = new Set<string>()
  const structure: string[] = []

  const source = html.replace(/<!--[\s\S]*?-->/g, " ")
  for (const match of source.matchAll(/<(script|link)\b([^>]*)>/gi)) {
    const attrs = attributes(match[2])
    const isStyles = match[1].toLowerCase() === "link" && /\bstylesheet\b/i.test(attrs.rel ?? "")
    const target = pathOf((match[1].toLowerCase() === "script" ? attrs.src : isStyles ? attrs.href : "") ?? "", base)
    if ((attrs.src || (isStyles && attrs.href)) && target?.host === base.host.toLowerCase()) assets.add(target.path)
  }

  // Everything inside these is either not shown or, for svg, drawing instructions.
  const visible = source.replace(/<(script|style|noscript|template|svg|head)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
  const title = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(source)?.[1] ?? ""
  const lang = attributes(/<html\b([^>]*)>/i.exec(source)?.[1] ?? "").lang ?? ""
  structure.push(`title:${squash(title)}`, `lang:${lang.toLowerCase()}`)

  for (const match of visible.matchAll(/<(h[1-6]|a|button|input|select|textarea|img|iframe|video|audio|dialog|form|main|nav|table|[a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const name = match[1].toLowerCase()
    const attrs = attributes(match[2])
    const tracked = /^(h[1-6]|a|button|input|select|textarea|img|iframe|video|audio|dialog|form|main|nav|table)$/.test(name)
    if (!tracked && !attrs.role && !attrs["aria-label"]) continue
    if (name === "input" && attrs.type?.toLowerCase() === "hidden") continue
    const parts = [name]
    if (name === "a" && attrs.href) parts.push(pathOf(attrs.href, base)?.path ?? "")
    if (name === "iframe" && attrs.src) parts.push(pathOf(attrs.src, base)?.host ?? "")
    if (name === "img") parts.push("alt" in attrs ? `alt=${attrs.alt}` : "no-alt")
    if (/^(input|select|textarea)$/.test(name)) parts.push(attrs.type ?? "", attrs.name ?? "", "required" in attrs ? "required" : "", attrs.autocomplete ?? "")
    if (attrs.role) parts.push(`role=${attrs.role}`)
    if (attrs["aria-label"]) parts.push(`label=${attrs["aria-label"]}`)
    structure.push(squash(parts.join("|")))
  }

  const text = squash(visible.replace(/<[^>]+>/g, " "))
  return { text: hash(text), structure: hash(structure.join("\n")), assets: hash([...assets].sort().join("\n")), size: structure.length, files: assets.size }
}

export function changedParts(before: Fingerprint, after: Fingerprint): ChangedPart[] {
  return (["text", "structure", "assets"] as const).filter((part) => before[part] !== after[part])
}

/**
 * A page that suddenly has almost nothing on it was probably blocked or broken, not redesigned. A
 * page that never had much, because scripts draw it, is fine: its files show when it changes.
 */
export function looksEmpty(before: Fingerprint | null, after: Fingerprint): boolean {
  if (before && before.size >= 20) return after.size < before.size * 0.3
  return after.size < 4 && after.files === 0
}

/** The site a page belongs to: its host without "www.", so example.com and www.example.com are one. */
export const siteOf = (url: string): string => new URL(url).hostname.toLowerCase().replace(/\.$/, "").replace(/^www\./, "")
