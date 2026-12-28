// Draws "spot the issues" audit screens as a standalone SVG document, so learners can open the same
// screens in their own design tool (each element arrives as a named layer). The element data stays in
// the private course store; this file only knows how to draw it.
import type { AuditAnnotation, AuditElement, CourseBlock } from "./types"

export const AUDIT_ICONS: Record<string, string> = {
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-3.5-3.5",
  heart: "M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z",
  cart: "M3 3h2l2.4 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6M9 21h.01M18 21h.01",
  close: "M18 6 6 18M6 6l12 12",
  menu: "M4 6h16M4 12h16M4 18h16",
  info: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 16v-4M12 8h.01",
  check: "M20 6 9 17l-5-5",
  alert: "M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0ZM12 9v4M12 17h.01",
  star: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2 1.2-6.8-5-4.9 6.9-1Z",
  chevron: "m9 18 6-6-6-6",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 8 0 0 1 16 0",
  play: "M6 4l14 8-14 8Z",
  filter: "M3 5h18l-7 8v6l-4 2v-8Z",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
}

/** Breaks text into lines that fit a width, at about 0.55 of the font size per character. */
export function wrapAuditText(text: string, width: number, size: number) {
  const per = Math.max(4, Math.floor(width / (size * 0.55)))
  const lines: string[] = []
  let line = ""
  for (const word of text.split(/\s+/)) {
    if ((line + " " + word).trim().length > per && line) { lines.push(line); line = word } else line = (line + " " + word).trim()
  }
  if (line) lines.push(line)
  return lines
}

export interface AuditScreen {
  title: string
  canvas: { w: number; h: number; bg?: string }
  elements: AuditElement[]
  /** Marked solution only. */
  fixedCanvas?: { w: number; h: number; bg?: string }
  fixedExtra?: AuditElement[]
  annotations?: AuditAnnotation[]
}

/**
 * Lesson blocks without the marked solution. A lesson's blocks are sent to the browser whole, so the
 * corrected screens and the model annotations must go before that. The findings and the reasons a fine
 * element is fine stay: the audit itself shows them.
 */
export function withoutAuditSolutions(blocks: CourseBlock[]): CourseBlock[] {
  return blocks.map((block) => {
    if (block.type !== "audit") return block
    const open = { ...block, elements: block.elements.map((e) => { const element = { ...e }; delete element.fixed; return element }) }
    delete open.fixedCanvas
    delete open.fixedExtra
    delete open.annotations
    return open
  })
}

/** The corrected screen: every element with its `fixed` changes applied, then the added elements on top. */
export function fixedElements(screen: Pick<AuditScreen, "elements" | "fixedExtra">): AuditElement[] {
  return [...screen.elements.flatMap((e) => (e.fixed === null ? [] : [{ ...e, ...e.fixed }])), ...(screen.fixedExtra ?? [])]
}

/** What an element is, without its measurements: the part of its name before the first comma, colon or semicolon. */
const shortName = (e: AuditElement) => (e.name ?? e.id).split(/[,:;]/)[0].trim()

const FONT = "Inter, system-ui, sans-serif"
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const layer = (s: string) => esc(s.replace(/[^a-zA-Z0-9 _-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "layer")
const n = (v: number) => String(Math.round(v * 100) / 100)

function lines(text: string, x: number, top: number, lh: number, attrs: string, anchor = "start") {
  return `<text ${attrs} text-anchor="${anchor}">${text.split("\n").map((l, i) => `<tspan x="${n(x)}" y="${n(top + i * lh)}">${esc(l)}</tspan>`).join("")}</text>`
}

function shape(e: AuditElement, prefix: string) {
  const size = e.size ?? 16
  const font = (fill: string) => `font-family="${FONT}" font-size="${size}" font-weight="${e.weight ?? 400}" fill="${esc(fill)}"${e.underline ? ' text-decoration="underline"' : ""}`
  const label = (t: string, anchor: "start" | "middle", x: number) => {
    const wrapped = wrapAuditText(t, e.w - (anchor === "start" ? 24 : 16), size)
    const lh = size * 1.3
    const top = e.y + e.h / 2 - ((wrapped.length - 1) * lh) / 2 + size * 0.35
    return lines(wrapped.join("\n"), x, top, lh, font(e.color ?? "#111827"), anchor)
  }
  const rect = (rx: number, fill: string, stroke: string) => `<rect x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" rx="${rx}" fill="${esc(fill)}" stroke="${esc(stroke)}" stroke-width="${e.strokeWidth ?? 1}"/>`
  switch (e.kind) {
    case "box":
      return rect(e.radius ?? 0, e.fill ?? "#f9fafb", e.stroke ?? "none") + (e.text ? label(e.text, e.align ?? "start", e.align === "middle" ? e.x + e.w / 2 : e.x + 12) : "")
    case "text": {
      const anchor = e.align ?? "start"
      return lines(wrapAuditText(e.text ?? "", e.w, size).join("\n"), anchor === "middle" ? e.x + e.w / 2 : e.x, e.y + size, size * 1.3, font(e.color ?? "#111827"), anchor)
    }
    case "button":
      return rect(e.radius ?? 6, e.fill ?? "#1d4ed8", e.stroke ?? "none") + label(e.text ?? "", "middle", e.x + e.w / 2)
    case "input":
      return rect(e.radius ?? 4, e.fill ?? "#ffffff", e.stroke ?? "#6b7280") + `<text ${font(e.color ?? (e.value ? "#111827" : "#6b7280"))} x="${n(e.x + 12)}" y="${n(e.y + e.h / 2 + size * 0.35)}">${esc(e.value ?? e.placeholder ?? "")}</text>`
    case "icon": {
      const s = Math.min(e.w, e.h) * (e.fill ? 0.6 : 0.9)
      return (e.fill ? `<rect x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" rx="${e.radius ?? 6}" fill="${esc(e.fill)}"/>` : "") +
        `<g transform="translate(${n(e.x + (e.w - s) / 2)} ${n(e.y + (e.h - s) / 2)}) scale(${n(s / 24)})"><path d="${AUDIT_ICONS[e.icon ?? "info"] ?? AUDIT_ICONS.info}" fill="none" stroke="${esc(e.color ?? "#111827")}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>`
    }
    case "image": {
      const id = `${prefix}-g-${e.id}`
      const p = (fx: number, fy: number) => `${n(e.x + e.w * fx)} ${n(e.y + e.h * fy)}`
      return `<defs><linearGradient id="${esc(id)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${esc(e.fill ?? "#93c5fd")}"/><stop offset="1" stop-color="#1e3a8a" stop-opacity="0.55"/></linearGradient></defs>` +
        `<rect x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" rx="${e.radius ?? 8}" fill="url(#${esc(id)})"/>` +
        `<path d="M${p(0.15, 0.8)} L${p(0.4, 0.45)} L${p(0.55, 0.62)} L${p(0.7, 0.38)} L${p(0.88, 0.8)} Z" fill="#ffffff" fill-opacity="0.55"/>` + (e.text ? label(e.text, "middle", e.x + e.w / 2) : "")
    }
    case "bar": {
      const id = `${prefix}-p-${e.id}`
      const defs = e.pattern ? `<defs><pattern id="${esc(id)}" width="8" height="8" patternUnits="userSpaceOnUse"${e.pattern === "stripes" ? ' patternTransform="rotate(45)"' : ""}><rect width="8" height="8" fill="${esc(e.fill ?? "#2563eb")}"/>${e.pattern === "stripes" ? '<rect width="3" height="8" fill="#ffffff" fill-opacity="0.7"/>' : '<circle cx="4" cy="4" r="1.6" fill="#ffffff" fill-opacity="0.8"/>'}</pattern></defs>` : ""
      return defs + `<rect x="${n(e.x)}" y="${n(e.y)}" width="${n(e.w)}" height="${n(e.h)}" fill="${e.pattern ? `url(#${esc(id)})` : esc(e.fill ?? "#2563eb")}" stroke="${esc(e.stroke ?? "none")}"/>`
    }
    case "line":
      return `<line x1="${n(e.x)}" y1="${n(e.y)}" x2="${n(e.x + e.w)}" y2="${n(e.y + e.h)}" stroke="${esc(e.stroke ?? "#d1d5db")}" stroke-width="${e.strokeWidth ?? 1}"/>`
    default:
      return ""
  }
}

const GAP = 96
const MARGIN = 48
const HEAD = 170
const NOTE = 15
const LINE = NOTE * 1.4
const INK = "#0f172a"
const BODY = "#334155"
const RED = "#b91c1c"
const GREEN = "#166534"
const BLUE = "#1d4ed8"
const SLATE = "#334155"

const say = (text: string, x: number, y: number, size: number, weight: number, fill: string) => `<text x="${n(x)}" y="${n(y)}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`

/** A numbered marker, white on a dark fill, with a white line so it stands out on a dark screen too. */
function marker(id: string, value: number, x: number, y: number, fill: string, square = false) {
  const plate = (r: number, attrs: string) => (square ? `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(r * 2)}" height="${n(r * 2)}" rx="4" ${attrs}/>` : `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" ${attrs}/>`)
  return `<g id="${id}">${plate(13, `fill="${fill}" stroke="#ffffff" stroke-width="2"`)}<text x="${n(x)}" y="${n(y + 5)}" text-anchor="middle" font-family="${FONT}" font-size="14" font-weight="800" fill="#ffffff">${value}</text></g>`
}

/** A numbered paragraph with a bold first line and, in the solution, a last line saying what the corrected screen shows. */
function note(id: string, value: number, title: string, sub: string, text: string, x: number, y: number, width: number, fill: string, square = false, result = "") {
  const parts = [marker(`${id}-marker`, value, x + 13, y - 5, fill, square)]
  const at = x + 38
  let top = y
  // Bold type is wider than the wrapping estimate, so titles get a little less room.
  const head = wrapAuditText(title, (width - 38) * 0.94, 16)
  parts.push(lines(head.join("\n"), at, top, 21, `font-family="${FONT}" font-size="16" font-weight="800" fill="${INK}"`))
  top += head.length * 21
  if (sub) { parts.push(say(sub, at, top, NOTE, 700, RED)); top += LINE }
  if (text) {
    const body = wrapAuditText(text, width - 38, NOTE)
    parts.push(lines(body.join("\n"), at, top, LINE, `font-family="${FONT}" font-size="${NOTE}" fill="${BODY}"`))
    top += body.length * LINE
  }
  if (result) {
    const last = wrapAuditText(result, (width - 38) * 0.96, NOTE)
    parts.push(lines(last.join("\n"), at, top, LINE, `font-family="${FONT}" font-size="${NOTE}" font-weight="700" fill="${GREEN}"`))
    top += last.length * LINE
  }
  return { svg: `<g id="${id}">${parts.join("")}</g>`, bottom: top + 16 }
}

const frame = (id: string, canvas: { w: number; h: number; bg?: string }) => `<rect id="${id}" x="-1" y="-1" width="${n(canvas.w + 2)}" height="${n(canvas.h + 2)}" fill="${esc(canvas.bg ?? "#ffffff")}" stroke="#64748b" stroke-width="2"/>`
const drawn = (elements: AuditElement[], prefix: string) => elements.map((e) => `<g id="${prefix}-${layer(e.id)}">${shape(e, prefix)}</g>`).join("")
/** Markers sit just outside an element's top right corner; on the edge of the screen they may hang over it. */
const corner = (e: AuditElement, canvas: { w: number }) => ({ x: Math.min(e.x + e.w + 9, canvas.w + 9), y: Math.max(e.y - 5, 9) })

/** Where an element's note number covers no other element: at its left, else above its left corner, else at its right. */
function clearSpot(e: AuditElement, elements: AuditElement[]): [number, number] {
  const middle = e.y + Math.max(e.h, 1) / 2
  const spots: Array<[number, number]> = [[e.x - 16, middle], [e.x + 6, e.y - 10], [e.x + e.w + 16, middle]]
  const overlaps = ([x, y]: [number, number]) => elements.some((o) => o.id !== e.id && o.selectable !== false && !(o.x <= e.x && o.x + o.w >= e.x + e.w && o.y <= e.y && o.y + o.h >= e.y + e.h) && Math.min(x + 13, o.x + o.w) - Math.max(x - 13, o.x) > 5 && Math.min(y + 13, o.y + o.h) - Math.max(y - 13, o.y) > 5)
  return spots.find((spot) => !overlaps(spot)) ?? spots[0]
}

/** The flawed screen with its numbered build notes, for the learner to fix. */
function workingScreen(screen: AuditScreen, prefix: string) {
  const { w, h } = screen.canvas
  const noted = screen.elements.filter((e) => e.selectable !== false && e.buildNote)
  let y = h + 46
  let out = `${frame(`${prefix}-frame`, screen.canvas)}<g id="${prefix}-design">${drawn(screen.elements, prefix)}</g>`
  if (noted.length) {
    const width = Math.max(w, 560)
    out += `<g id="${prefix}-build-note-markers">${noted.map((e, i) => marker(`${prefix}-build-note-marker-${i + 1}`, i + 1, ...clearSpot(e, screen.elements), SLATE, true)).join("")}</g>`
    const list = [say("Build notes", 0, y, 18, 800, INK)]
    y += 34
    noted.forEach((e, i) => { const item = note(`${prefix}-build-note-${i + 1}`, i + 1, shortName(e), "", e.buildNote!, 0, y, width, SLATE, true); list.push(item.svg); y = item.bottom })
    out += `<g id="${prefix}-build-notes">${list.join("")}</g>`
    return { svg: out, width, bottom: y }
  }
  return { svg: out, width: w, bottom: h }
}

/** Before with numbered findings, after with the same numbers on each fix, and the findings underneath. */
function solvedScreen(screen: AuditScreen, prefix: string) {
  const after = screen.fixedCanvas ?? screen.canvas
  const inner = 64
  const left = screen.canvas.w
  const right = left + inner
  const issues = screen.elements.filter((e) => e.selectable !== false && e.issue)
  const corrected = fixedElements(screen)
  const outlines = issues.map((e, i) => {
    const at = corner(e, screen.canvas)
    return `<g id="${prefix}-finding-${i + 1}"><rect x="${n(e.x - 5)}" y="${n(e.y - 5)}" width="${n(e.w + 10)}" height="${n(Math.max(e.h, 1) + 10)}" rx="6" fill="none" stroke="${RED}" stroke-width="3"/>${marker(`${prefix}-finding-${i + 1}-marker`, i + 1, at.x, at.y, RED)}</g>`
  }).join("")
  const fixes = issues.map((e, i) => {
    const now = corrected.find((x) => x.id === e.id)
    if (!now) return ""
    const at = corner(now, after)
    return marker(`${prefix}-fix-${i + 1}`, i + 1, at.x, at.y, GREEN)
  }).join("")
  let out = `${say("Before: numbered findings", 0, -14, 16, 700, RED)}${frame(`${prefix}-frame`, screen.canvas)}<g id="${prefix}-design">${drawn(screen.elements, prefix)}</g><g id="${prefix}-finding-markers">${outlines}</g>`
  out += `<g id="${prefix}-after" transform="translate(${n(right)} 0)">${say("After: the same numbers mark each fix", 0, -14, 16, 700, GREEN)}${frame(`${prefix}-after-frame`, after)}<g id="${prefix}-after-design">${drawn(corrected, `${prefix}-after`)}</g><g id="${prefix}-fix-markers">${fixes}</g></g>`
  const start = Math.max(screen.canvas.h, after.h) + 46
  const half = Math.ceil(issues.length / 2)
  const bottoms = [start, start]
  const list = issues.map((e, i) => {
    const column = i < half ? 0 : 1
    const item = note(`${prefix}-note-${i + 1}`, i + 1, e.issue!.title, e.issue!.sc, e.issue!.explanation, column ? right : 0, bottoms[column], column ? after.w : left, RED, false, e.fixed?.name ? `Corrected: ${e.fixed.name}` : "")
    bottoms[column] = item.bottom
    return item.svg
  }).join("")
  out += `<g id="${prefix}-findings">${list}</g>`
  return { svg: out, width: right + after.w, bottom: Math.max(...bottoms) }
}

/** The corrected screen with numbered handoff notes beside it. Square markers are notes, round ones the focus order. */
function annotatedScreen(screen: AuditScreen, prefix: string) {
  const canvas = screen.fixedCanvas ?? screen.canvas
  const elements = fixedElements(screen)
  const notes = [...(screen.annotations ?? [])].sort((a, b) => a.n - b.n)
  const width = 600
  const left = canvas.w + 56
  const taken: Array<{ x: number; y: number }> = []
  // Two notes on one element, or neighbors that touch, must not draw their markers over each other.
  const place = (x: number, y: number, step: number) => { while (taken.some((t) => Math.abs(t.x - x) < 28 && Math.abs(t.y - y) < 28)) x += step; taken.push({ x, y }); return { x, y } }
  // The focus number goes after the words of a text element, and inside the right end of a field or button.
  const end = (e: AuditElement) => (e.kind === "text" ? e.x + Math.max(...wrapAuditText(e.text ?? "", e.w, e.size ?? 16).map((l) => l.length)) * (e.size ?? 16) * 0.55 + 18 : e.x + e.w - 18)
  const marks = notes.map((a) => {
    const e = elements.find((x) => x.id === a.target)
    if (!e) return ""
    const middle = e.y + Math.max(e.h, 1) / 2
    const tag = place(Math.max(e.x - 16, 14), middle, 30)
    const stop = a.focus === undefined ? null : place(Math.min(end(e), canvas.w - 14), middle, -30)
    return marker(`${prefix}-annotation-${a.n}`, a.n, tag.x, tag.y, SLATE, true) + (stop ? marker(`${prefix}-focus-${a.focus}`, a.focus!, stop.x, stop.y, BLUE) : "")
  }).join("")
  let y = 14
  const list = notes.map((a) => {
    const cut = a.text.indexOf(": ")
    const item = note(`${prefix}-handoff-${a.n}`, a.n, cut > 0 ? a.text.slice(0, cut) : a.text, "", cut > 0 ? a.text.charAt(cut + 2).toUpperCase() + a.text.slice(cut + 3) : "", left, y, width, SLATE, true)
    y = item.bottom
    return item.svg
  }).join("")
  const key = `<g id="${prefix}-key">${marker(`${prefix}-key-note`, 1, 14, canvas.h + 34, SLATE, true)}${say("Handoff note, explained at the right", 36, canvas.h + 39, NOTE, 400, BODY)}${marker(`${prefix}-key-focus`, 1, 14, canvas.h + 68, BLUE)}${say("Position in the focus order", 36, canvas.h + 73, NOTE, 400, BODY)}</g>`
  return { svg: `${frame(`${prefix}-frame`, canvas)}<g id="${prefix}-design">${drawn(elements, prefix)}</g><g id="${prefix}-markers">${marks}</g><g id="${prefix}-notes">${list}</g>${key}`, width: left + width, bottom: Math.max(y, canvas.h + 90) }
}

/**
 * All screens side by side in one document. The working file shows each screen with its build notes. With
 * `solution`, each screen is drawn before (findings outlined and numbered) and after (corrected), with the
 * findings listed below, and any screen that has annotations is drawn once more, annotated for handoff.
 */
export function auditScreensSvg(input: { heading: string; note: string; screens: AuditScreen[]; solution?: boolean }) {
  const { heading, note: about, screens, solution = false } = input
  const parts: string[] = []
  let x = MARGIN
  let bottom = 0
  const add = (title: string, made: { svg: string; width: number; bottom: number }) => {
    parts.push(`<g id="${layer(title)}" transform="translate(${n(x)} ${HEAD})">${say(title, 0, -44, 22, 800, INK)}${made.svg}</g>`)
    x += made.width + GAP
    bottom = Math.max(bottom, made.bottom)
  }
  screens.forEach((screen, i) => {
    add(`Screen ${i + 1}: ${screen.title}`, solution ? solvedScreen(screen, `s${i + 1}`) : workingScreen(screen, `s${i + 1}`))
  })
  if (solution) screens.forEach((screen, i) => { if (screen.annotations?.length) add(`Screen ${i + 1}, corrected and annotated for handoff`, annotatedScreen(screen, `a${i + 1}`)) })
  const width = Math.max(x - GAP + MARGIN, 900)
  const height = HEAD + bottom + MARGIN
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(width)} ${n(height)}" width="${n(width)}" height="${n(height)}"><title>${esc(heading)}</title><rect id="page" width="${n(width)}" height="${n(height)}" fill="#f1f5f9"/><g id="about">${say(heading, MARGIN, 54, 30, 800, INK)}${say(about, MARGIN, 84, 15, 400, BODY)}</g>${parts.join("")}</svg>\n`
}
