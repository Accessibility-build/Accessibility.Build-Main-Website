// A one-page case study template (SVG) that a learner fills in with their own capstone work. It holds
// headings and prompts only, no course content. Every area is a named layer.

const FONT = "Inter, system-ui, sans-serif"
const INK = "#0f172a"
const BODY = "#334155"
const LINE = "#64748b"
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const text = (x: number, y: number, size: number, weight: number, fill: string, value: string) => `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(value)}</text>`

/** A titled area. Each prompt is its own text layer, to be typed over. */
function area(id: string, x: number, y: number, w: number, h: number, title: string, prompts: string[], dashed = false) {
  const frame = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#ffffff" stroke="${LINE}" stroke-width="2"${dashed ? ' stroke-dasharray="8 6"' : ""}/>`
  return `<g id="${id}">${frame}${text(x + 24, y + 38, 20, 800, INK, title)}${prompts.map((p, i) => `<g id="${id}-text-${i + 1}">${text(x + 24, y + 70 + i * 26, 16, 400, BODY, p)}</g>`).join("")}</g>`
}

export function caseStudySvg(courseTitle: string) {
  const W = 1200
  const third = 352
  const half = 540
  const parts = [
    `<g id="title">${text(48, 78, 34, 800, INK, "Project name: accessibility review")}${text(48, 112, 17, 400, BODY, "Your name, your role, the date, and the tools you used")}</g>`,
    area("problem", 48, 144, half, 176, "Problem", ["Who uses these screens, and what are they trying to do?", "What was about to happen, and why did a review matter now?", "Keep it to two or three sentences."]),
    area("scope", 612, 144, half, 176, "Scope", ["Which screens and states you reviewed.", "The standard and level you used, such as WCAG 2.2 Level AA.", "What you could not check in a design file."]),
    text(48, 368, 24, 800, INK, "Top three findings"),
    ...[0, 1, 2].map((i) => area(`finding-${i + 1}`, 48 + i * (third + 24), 388, third, 212, `Finding ${i + 1}`, ["What is wrong, in one sentence.", "Success criterion, name and level.", "Who is affected, and what stops them.", "What you changed.", "Why it came before the others."])),
    text(48, 650, 24, 800, INK, "Before and after"),
    area("before", 48, 670, half, 360, "Before", ["Place your screen here, with the findings numbered."], true),
    area("after", 612, 670, half, 360, "After", ["Place your corrected screen here, with the same numbers."], true),
    text(48, 1080, 24, 800, INK, "One decision, two ways"),
    area("option-a", 48, 1100, third, 260, "Option A", ["Place the first version here."], true),
    area("option-b", 48 + third + 24, 1100, third, 260, "Option B", ["Place the second version here."], true),
    area("decision", 48 + 2 * (third + 24), 1100, third, 260, "What I chose, and why", ["Both versions meet the criterion.", "What each one costs.", "Who each one helps more.", "What would change your mind."]),
    text(48, 1410, 24, 800, INK, "Handoff"),
    area("annotated", 48, 1430, half, 360, "Annotated screen", ["Place the screen you annotated for developers here."], true),
    area("testing", 612, 1430, half, 360, "What still needs testing", ["Keyboard and focus movement in the build.", "Screen reader names, states and messages.", "Text at 200%, reflow at 320 CSS px, timing.", "Sessions with disabled people.", "Say plainly what is not known yet.", "A design review is not a conformance claim."]),
    text(48, 1836, 14, 400, BODY, `Template from ${courseTitle}, Accessibility.build. Replace every prompt with your own words, and delete any area you do not need.`),
  ]
  const H = 1868
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>One-page accessibility case study template</title><rect id="page" width="${W}" height="${H}" fill="#f8fafc"/>${parts.join("")}</svg>\n`
}
