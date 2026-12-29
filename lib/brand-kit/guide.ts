// The kit's PDF guide as one self-contained HTML document: A4 landscape, one <section class="page"> per page.
// Chrome prints it as a tagged PDF (lib/brand-kit/pdf.ts). It is a plain string, not a page of the site, so it needs
// no session, no signed link and no network, and scripts/brand-kit/sample.mts can draw it without a server.
import { CVD_LABELS, simulateHex } from "@/lib/color/cvd"
import { formatRatio } from "@/lib/color/contrast-result"
import { FONT_CSS } from "./font"
import { ENHANCED, LARGE, partnersFor, ratioOf, reach, STATUS_NAMES, TEXT, USE_LABEL, WHITE, type BrandKit, type KitColor, type PairUse, type Roles, type SafeVersion, type StatusName } from "./kit"
import { CVD_KINDS } from "./kit"

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
export const ratio = (n: number) => `${formatRatio(n)}:1`
const code = (hex: string) => hex.toUpperCase()
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")
const SHORT: Record<PairUse, string> = { text: "Text", large: "Large", decoration: "Decor" }
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** A small square of color. Its name and code are always written beside it, so it is hidden from screen readers. */
const chip = (hex: string) => `<span class="chip" aria-hidden="true" style="background:${hex}"></span>`

/** The best text color for a background, and what it can carry. */
function best(kit: BrandKit, bg: KitColor) {
  return partnersFor(kit, bg)[0]
}

function css(kit: BrandKit) {
  const l = kit.light
  return `${FONT_CSS}
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 10.5pt/1.5 "Mona Sans",sans-serif;color:${l.text};background:${WHITE}}
.page{position:relative;width:297mm;height:209.8mm;padding:15mm 16mm 17mm;overflow:hidden;break-after:page}
.page:last-child{break-after:auto}
h1,h2,h3{line-height:1.2;font-weight:650;letter-spacing:-.01em}
h2{font-size:22pt;margin-bottom:2.5mm;overflow-wrap:anywhere}
h3{font-size:12pt;margin-bottom:1.5mm}
.lead{max-width:185mm;font-size:11pt;color:${l.textMuted};margin-bottom:7mm}
.foot{position:absolute;left:16mm;right:16mm;bottom:7mm;display:flex;justify-content:space-between;font-size:8.5pt;color:${l.textMuted}}
.muted{color:${l.textMuted}}
.num{font-variant-numeric:tabular-nums}
.chip{display:inline-block;width:5mm;height:5mm;border-radius:1.2mm;border:.25mm solid ${l.controlBorder};vertical-align:-1.1mm;margin-right:2mm}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;vertical-align:middle;padding:1.7mm 3mm 1.7mm 0;border-bottom:.25mm solid ${l.divider}}
th{font-weight:600}
thead th{font-size:9pt;color:${l.textMuted}}
.cols{display:grid;gap:10mm}
.two{grid-template-columns:1fr 1fr}
.cover{background:${l.button};color:${l.buttonText};padding:20mm 20mm 0;display:flex;flex-direction:column}
.cover h1{font-size:46pt;line-height:1.05;letter-spacing:-.025em;font-weight:700;max-width:240mm;overflow-wrap:anywhere}
.cover .kind{font-size:19pt;margin-top:4mm}
.cover .by{margin-top:auto;font-size:10.5pt;padding-bottom:9mm}
.bars{display:flex;height:46mm;margin:0 -20mm;border-top:1mm solid ${WHITE};background:${WHITE}}
.bars span{flex:1}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;margin-bottom:8mm}
.stat{border-top:.7mm solid ${l.text};padding-top:3mm}
.stat b{display:block;font-size:30pt;line-height:1.05;font-weight:650;letter-spacing:-.02em}
.stat h3{margin:1.5mm 0 1mm}
.swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:7mm 5mm;list-style:none}
.swatches .box{height:27mm;border-radius:2mm;border:.25mm solid ${l.divider};display:flex;align-items:flex-end;padding:2.5mm 3mm;font-size:18pt;font-weight:600}
.swatches h3{margin:2.5mm 0 1mm;overflow-wrap:anywhere}
.swatches p{font-size:9pt;line-height:1.5}
.matrix{table-layout:fixed}
.matrix th,.matrix td{padding:0;border:0}
.matrix thead th{font-size:8.5pt;line-height:1.2;color:${l.text};padding:0 1.5mm 2mm 0;vertical-align:bottom;overflow-wrap:anywhere}
.matrix tbody th{font-size:9pt;line-height:1.2;padding-right:2.5mm;overflow-wrap:anywhere}
.cell{display:flex;align-items:center;gap:1.4mm;margin:0 1.2mm 1.2mm 0;font-size:8.5pt;line-height:1.25}
.aa{flex:none;width:10mm;display:flex;align-items:center;justify-content:center;font-size:12pt;font-weight:600;border-radius:1.2mm;border:.25mm solid ${l.divider}}
.cell b{display:block;font-weight:600}
.wide .aa{width:17mm;font-size:15pt}
.wide .cell{font-size:10pt;gap:2.5mm}
.matrix.wide th{font-size:10pt}
.onbg{display:grid;grid-template-columns:104mm 1fr;gap:9mm;height:74mm;margin:4mm 0 5mm}
.onbg .sample{border-radius:2.5mm;border:.25mm solid ${l.divider};padding:7mm;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.onbg .sample p:first-child{font-size:21pt;font-weight:650;line-height:1.15;letter-spacing:-.01em;overflow-wrap:anywhere}
.onbg table{align-self:start}
.onbg th,.onbg td{padding-top:0;padding-bottom:0;height:7.3mm;font-size:9.5pt}
.fix td,.fix th{height:12.6mm;padding-top:0;padding-bottom:0}
.fix td{white-space:nowrap}
.fix tbody th{overflow-wrap:anywhere;line-height:1.25}
.pill{display:inline-block;padding:1.1mm 3.2mm;border-radius:1.2mm;font-weight:600;border:.25mm solid ${l.divider}}
.ui{border-radius:3mm;padding:8mm;border:.25mm solid ${l.divider}}
.ui .panel{border-radius:2mm;padding:5mm 6mm;margin-top:5mm}
.btns{display:flex;gap:4mm;margin-top:3mm}
.btn{display:inline-block;padding:2mm 4.5mm;border-radius:1.6mm;font-weight:600;font-size:10pt;white-space:nowrap}
.tips{margin:6mm 0 0 5mm}
.tips li{margin-bottom:1.5mm}
.states{display:grid;grid-template-columns:repeat(4,auto);justify-content:start;gap:1.5mm 5mm;margin-top:5mm;font-size:9pt}
.field{display:block;width:78mm;height:9mm;border-radius:1.6mm;padding:0 3mm;line-height:8.4mm;margin-top:1mm;border:.35mm solid}
.roles td,.roles th{padding-top:0;padding-bottom:0;height:8.3mm;font-size:9.5pt}
.msg{border-radius:2mm;padding:3.2mm 4.5mm;margin-top:3mm;display:flex;gap:3mm;align-items:flex-start}
.msg svg{flex:none;width:5.5mm;height:5.5mm;margin-top:.2mm}
.mode{border-radius:3mm;padding:6mm 7mm;border:.25mm solid ${l.divider}}
.codes{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5mm 3mm;list-style:none;font-size:9pt;margin-top:3mm}
.vision td,.vision thead th{padding:0 1.5mm 2mm 0;border:0}
.vision tbody th{border:0;font-size:9.5pt;line-height:1.3;padding:0 4mm 2mm 0;width:50mm}
.vision thead th{font-size:8.5pt;line-height:1.2;color:${l.text};overflow-wrap:anywhere;vertical-align:bottom}
.vision .tile{display:block;height:14mm;border-radius:1.5mm;border:.25mm solid ${l.divider}}
.rules{columns:2;column-gap:12mm;list-style:none}
.rules li{break-inside:avoid;margin-bottom:5.5mm}
.checklist{list-style:none}
.checklist li{display:flex;gap:3.5mm;margin-bottom:3mm}
.checklist .tick{flex:none;width:4.6mm;height:4.6mm;border:.4mm solid ${l.text};border-radius:1mm;margin-top:.4mm}
a{color:${l.link};text-decoration:underline;text-underline-offset:.6mm}
.note{background:${l.surface};border-radius:2mm;padding:4mm 5mm;margin-top:5mm;font-size:10pt}`
}

type PageBody = { title: string; lead?: string; html: string }

function page(kit: BrandKit, n: number, { title, lead, html }: PageBody) {
  return `<section class="page" aria-labelledby="p${n}"><h2 id="p${n}">${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ""}${html}<div class="foot" aria-hidden="true"><span>${esc(kit.brand)} color accessibility guide</span><span>${n}</span></div></section>`
}

function cover(kit: BrandKit, date: string) {
  const bars = kit.colors.filter((c) => c.source === "brand")
  return `<section class="page cover" aria-labelledby="p1"><h1 id="p1">${esc(kit.brand)}</h1><p class="kind">Color accessibility guide</p><p class="by">Made on ${esc(date)}. Contrast measured against WCAG 2.2.</p><div class="bars" aria-hidden="true">${bars.map((c) => `<span style="background:${c.hex}"></span>`).join("")}</div></section>`
}

function start(kit: BrandKit): PageBody {
  const { counts, light: l } = kit
  const total = kit.pairs.length
  const stat = (n: number, use: PairUse, text: string) => `<div class="stat"><b class="num">${n}</b><h3>${USE_LABEL[use]}</h3><p>${text}</p></div>`
  const added = kit.colors.filter((c) => c.source === "added")
  return {
    title: "How to use this guide",
    lead: `Your colors make ${plural(total, "pair")}. Each pair is measured and given one of three labels. The label tells you what the pair can be used for.`,
    html: `<div class="stats">${stat(counts.text, "text", `${TEXT}:1 or more. Safe for text of any size.`)}${stat(counts.large, "large", `From ${LARGE}:1 up to ${TEXT}:1. Safe for text from 24 px, or from 18.66 px when bold, and for icons.`)}${stat(counts.decoration, "decoration", `Under ${LARGE}:1. Never for text, icons or anything people need to see.`)}</div>
<div class="cols two"><div><h3>Reach for these first</h3><table><thead><tr><th scope="col">Use</th><th scope="col">Color</th><th scope="col">On white</th></tr></thead><tbody>
${[["Text", l.text], ["Secondary text", l.textMuted], ["Links", l.link]].map(([name, hex]) => `<tr><th scope="row" style="color:${hex}">${name}</th><td class="num">${chip(hex)}${code(hex)}</td><td class="num">${ratio(ratioOf(hex, l.page))}</td></tr>`).join("")}
<tr><th scope="row"><span class="btn" style="background:${l.button};color:${l.buttonText}">Button</span></th><td class="num">${chip(l.button)}${code(l.button)}</td><td class="num">Label ${ratio(ratioOf(l.buttonText, l.button))}</td></tr></tbody></table></div>
<div><h3>Good to know</h3><p>A pair works both ways: blue text on white and white text on blue have the same ratio.</p><p style="margin-top:2.5mm">Ratios are cut to two decimals, never rounded up. A pair at 4.49:1 does not pass.</p>${added.length ? `<p style="margin-top:2.5mm">Your brand colors did not include ${added.map((c) => (c.id === "white" ? "white" : "a dark text color")).join(" or ")}, so we added ${added.map((c) => `${esc(c.name)} (${code(c.hex)})`).join(" and ")}.</p>` : ""}</div></div>`,
  }
}

function yourColors(kit: BrandKit): PageBody {
  return {
    title: "Your colors",
    lead: "Each swatch shows the text color that reads best on it.",
    html: `<ul class="swatches">${kit.colors
      .map((c) => {
        const top = best(kit, c)
        return `<li><div class="box" aria-hidden="true" style="background:${c.hex};color:${top.color.hex}">Aa</div><h3>${esc(c.name)}</h3><p class="num">${code(c.hex)}<br><span class="muted">RGB ${rgb(c.hex)}</span><br>Best text: ${esc(top.color.name)}, ${ratio(top.ratio)}${top.use === "text" ? "" : `<br>${USE_LABEL[top.use]}`}</p></li>`
      })
      .join("")}</ul>`,
  }
}

function matrix(kit: BrandKit): PageBody {
  const n = kit.colors.length
  const roomy = n < 7
  const height = roomy ? 17 : Math.floor((1240 - n * 12) / n) / 10
  return {
    title: "Every pair at a glance",
    lead: "Find the text color on the left and the background along the top.",
    html: `<table class="matrix${roomy ? " wide" : ""}"><colgroup><col style="width:${roomy ? 36 : 30}mm">${kit.colors.map(() => "<col>").join("")}</colgroup><thead><tr><th scope="col">Text color</th>${kit.colors.map((c) => `<th scope="col">On ${esc(c.name)}</th>`).join("")}</tr></thead><tbody>${kit.colors
      .map(
        (fg) =>
          `<tr><th scope="row">${esc(fg.name)}</th>${kit.colors
            .map((bg) => {
              if (bg === fg) return `<td><div class="cell muted" style="height:${height}mm">Same color</div></td>`
              const r = ratioOf(fg.hex, bg.hex)
              const use: PairUse = r >= TEXT ? "text" : r >= LARGE ? "large" : "decoration"
              return `<td><div class="cell" style="height:${height}mm"><span class="aa" aria-hidden="true" style="background:${bg.hex};color:${fg.hex};height:${height}mm">Aa</span><span class="num"><b>${formatRatio(r)}</b>${SHORT[use]}</span></div></td>`
            })
            .join("")}</tr>`
      )
      .join("")}</tbody></table><p class="muted" style="font-size:9pt;margin-top:2mm">Text: any size. Large: from 24 px, or 18.66 px bold, and icons. Decor: decoration only.</p>`,
  }
}

function backgrounds(kit: BrandKit, pair: KitColor[]): PageBody {
  const block = (bg: KitColor) => {
    const list = partnersFor(kit, bg)
    const top = list[0]
    const usable = list.filter((p) => p.use === "text")
    return `<div class="onbg"><div class="sample" style="background:${bg.hex};color:${top.color.hex}"><p>On ${esc(bg.name)}</p><p${usable.length ? "" : ` style="background:${kit.light.page};color:${kit.light.text};border-radius:1.5mm;padding:3mm 4mm"`}>${esc(top.color.name)} reads best here, at ${ratio(top.ratio)}. ${usable.length > 1 ? `${usable.length - 1} more ${usable.length === 2 ? "color works" : "colors work"} for text.` : usable.length ? "It is the only one for small text." : `No color in your set works for small text here. For white text, darken the background to ${code(reach(bg.hex, [WHITE], TEXT, "darker"))}.`}</p></div>
<table><caption class="cap">Colors on ${esc(bg.name)}</caption><thead><tr><th scope="col">Put this on it</th><th scope="col">Ratio</th><th scope="col">Use it for</th></tr></thead><tbody>${list.map((p) => `<tr><th scope="row">${chip(p.color.hex)}${esc(p.color.name)}</th><td class="num">${ratio(p.ratio)}</td><td>${USE_LABEL[p.use]}${p.ratio >= ENHANCED ? ` <span class="muted">(AAA)</span>` : ""}</td></tr>`).join("")}</tbody></table></div>`
  }
  return { title: `On ${pair.map((c) => esc(c.name)).join(" and ")}`, html: pair.map(block).join("") }
}

function fixes(kit: BrandKit): PageBody {
  const cell = (v: SafeVersion, r: Roles) => `<td><span class="pill" style="background:${r.page};color:${v.hex}">Sample text</span></td><td class="num">${chip(v.hex)}${code(v.hex)}</td><td>${v.same ? "Use as it is" : v.onPage ? "Only on panels" : `Now ${ratio(v.ratio)}`}</td>`
  const failing = kit.safe.filter((s) => !s.onLight.onPage).length
  const panels = kit.safe.some((s) => [s.onLight, s.onDark].some((v) => v.onPage && !v.same))
  return {
    title: "Text versions of your colors",
    lead: `${failing ? `${failing === kit.safe.length ? (failing === 1 ? "Your color is" : "None of your colors are") : failing === 1 ? "One of your colors is" : `${failing} of your colors are`} ${failing === kit.safe.length && failing > 1 ? "strong enough" : "too light"} for text on a light page.` : "Every one of your colors works as text on a light page."} Use these versions when you need the color as text. Each one keeps the hue and moves only as far as it has to.`,
    html: `<table class="fix"><thead><tr><th scope="col">Brand color</th><th scope="col">On light</th><th scope="col">Code</th><th scope="col">Change</th><th scope="col">On dark</th><th scope="col">Code</th><th scope="col">Change</th></tr></thead><tbody>${kit.safe.map((s) => `<tr><th scope="row">${chip(s.color.hex)}${esc(s.color.name)}</th>${cell(s.onLight, kit.light)}${cell(s.onDark, kit.dark)}</tr>`).join("")}</tbody></table>${panels ? `<p class="note">“Only on panels” means your own color passes on the plain page. Use the changed one on tinted panels.</p>` : ""}`,
  }
}

function interfacePage(kit: BrandKit, r: Roles): PageBody {
  const dark = r.mode === "dark"
  const btn = (bg: string, extra = "") => `<span class="btn" style="background:${bg};color:${r.buttonText};${r.buttonEdge ? `box-shadow:inset 0 0 0 .35mm ${r.buttonEdge};` : ""}${extra}">Save</span>`
  const row = (name: string, hex: string, measured: string) => `<tr><th scope="row">${name}</th><td class="num">${chip(hex)}${code(hex)}</td><td class="num">${measured}</td></tr>`
  const tips = [
    ...(r.buttonIsBrand ? [] : [`The button is a ${ratioOf(r.button, r.page) < ratioOf(kit.primary.hex, r.page) === dark ? "darker" : "lighter"} ${esc(kit.primary.name)}, because ${code(kit.primary.hex)} ${dark && ratioOf(kit.primary.hex, r.surface) < LARGE ? "is hard to see on a dark page" : "leaves its label under 4.5:1"}.`]),
    r.buttonEdge ? "Keep the thin outline on the button. Without it, the button fades into the page." : "The button does not need an outline. Its own color stands out from the page.",
    "The field border has at least 3:1, because it is what shows people where the field is.",
    "Keep a small gap between the button and its focus outline, so both can be seen.",
  ]
  const on = (hex: string) => ratio(Math.min(ratioOf(hex, r.page), ratioOf(hex, r.surface)))
  return {
    title: dark ? "Buttons, links and forms in dark mode" : "Buttons, links and forms",
    lead: dark ? "Dark mode needs its own versions. The same colors on a dark page often lose their contrast." : "These colors are ready to use together. Every pair below was measured.",
    html: `<div class="cols" style="grid-template-columns:132mm 1fr"><div><div class="ui" style="background:${r.page};color:${r.text}"><h3 style="font-size:17pt">Choose your plan</h3><p style="color:${r.textMuted}">You can change it at any time. <a style="color:${r.link}">Compare the plans</a></p>
<div class="panel" style="background:${r.surface}"><p style="font-weight:600">Email address</p><span class="field" style="border-color:${r.controlBorder};background:${r.page};color:${r.textMuted}">name@example.com</span><div style="border-top:.25mm solid ${r.divider};margin:4.5mm 0"></div><p>Secondary text looks like this. <span style="color:${r.textMuted}">It still passes.</span></p></div>
<div class="states"><span>${btn(r.button)}</span><span>${btn(r.buttonHover)}</span><span>${btn(r.buttonPressed)}</span><span>${btn(r.button, `outline:.7mm solid ${r.focus};outline-offset:.7mm;`)}</span><span>Default</span><span>Hover</span><span>Pressed</span><span>Focus</span></div></div><ul class="tips">${tips.map((t) => `<li>${t}</li>`).join("")}</ul></div>
<table class="roles"><thead><tr><th scope="col">Use</th><th scope="col">Code</th><th scope="col">Lowest ratio</th></tr></thead><tbody>${row("Page", r.page, "Background")}${row("Panel", r.surface, "Background")}${row("Text", r.text, on(r.text))}${row("Secondary text", r.textMuted, on(r.textMuted))}${row("Link", r.link, on(r.link))}${row("Link, hover", r.linkHover, on(r.linkHover))}${row("Button", r.button, `Label ${ratio(ratioOf(r.buttonText, r.button))}`)}${row("Button, hover", r.buttonHover, `Label ${ratio(ratioOf(r.buttonText, r.buttonHover))}`)}${row("Button, pressed", r.buttonPressed, `Label ${ratio(ratioOf(r.buttonText, r.buttonPressed))}`)}${row("Button label", r.buttonText, "See the buttons")}${r.buttonEdge ? row("Button outline", r.buttonEdge, on(r.buttonEdge)) : ""}${row("Focus outline", r.focus, on(r.focus))}${row("Field border", r.controlBorder, on(r.controlBorder))}${row("Divider", r.divider, "Decoration only")}</tbody></table></div>`,
  }
}

const ICON: Record<StatusName, string> = {
  error: '<circle cx="12" cy="12" r="10"/><path d="m8.5 8.5 7 7m0-7-7 7"/>',
  warning: '<path d="M12 3 2 21h20L12 3Zm0 7v5m0 2.6v.2"/>',
  success: '<circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-9.6v.2"/>',
}
const MESSAGE: Record<StatusName, [string, string]> = {
  error: ["Error", "Enter an email address, such as name@example.com."],
  warning: ["Warning", "Your card expires this month."],
  success: ["Saved", "Your changes are live."],
  info: ["Note", "New prices start on Monday."],
}

function statusPage(kit: BrandKit): PageBody {
  const panel = (r: Roles) =>
    `<div class="mode" style="background:${r.page};color:${r.text}"><h3>${r.mode === "light" ? "Light mode" : "Dark mode"}</h3>${STATUS_NAMES.map((s) => {
      const { text, background } = r.status[s]
      return `<div class="msg" style="background:${background};color:${text}"><svg viewBox="0 0 24 24" fill="none" stroke="${text}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[s]}</svg><p><strong>${MESSAGE[s][0]}.</strong> ${MESSAGE[s][1]}</p></div><p class="num" style="font-size:9pt;color:${r.textMuted};margin-top:1mm">Text ${code(text)} on ${code(background)}, ${ratio(ratioOf(text, background))}</p>`
    }).join("")}</div>`
  return {
    title: "Status messages",
    lead: "These four are not brand colors. People expect red for errors and green for success, so we kept the hues and tuned them to pass.",
    html: `<div class="cols two">${panel(kit.light)}${panel(kit.dark)}</div><p class="note">Always keep the icon and the word. Color alone does not tell everyone what kind of message it is.</p>`,
  }
}

const CHART_VALUES = [82, 64, 51, 40, 28, 17]

function chartPage(kit: BrandKit): PageBody {
  const panel = (r: Roles) => {
    const bars = r.charts.map((c, i) => {
      const y = 4 + i * 21
      const w = CHART_VALUES[i] * 2.6
      return `<rect x="66" y="${y}" width="${w}" height="15" rx="2" fill="${c}"/><text x="0" y="${y + 11.5}" fill="${r.text}">Group ${i + 1}</text><text x="${66 + w + 6}" y="${y + 11.5}" fill="${r.text}" font-weight="600">${CHART_VALUES[i]}%</text>`
    })
    const label = `Sample bar chart: ${CHART_VALUES.map((v, i) => `group ${i + 1}, ${v} percent`).join("; ")}.`
    return `<div class="mode" style="background:${r.page};color:${r.text}"><h3>${r.mode === "light" ? "Light mode" : "Dark mode"}</h3><svg role="img" aria-label="${label}" viewBox="0 0 330 130" style="width:100%;margin-top:3mm;font:400 11px 'Mona Sans',sans-serif">${bars.join("")}</svg><ul class="codes num">${r.charts.map((c, i) => `<li>${chip(c)}${i + 1}. ${code(c)}</li>`).join("")}</ul></div>`
  }
  return {
    title: "Charts",
    lead: `Six colors in order. Each has at least ${LARGE}:1 against the page, and they were picked to stay apart for people with a color vision deficiency.`,
    html: `<div class="cols two">${panel(kit.light)}${panel(kit.dark)}</div><div class="cols" style="grid-template-columns:repeat(3,1fr);margin-top:6mm"><div><h3>Label the data</h3><p>Write the name beside each bar or line. A color key alone makes people match shades.</p></div><div><h3>Leave a gap</h3><p>Separate touching bars and pie slices with a thin line in the page color.</p></div><div><h3>Stop at six</h3><p>With more groups, combine the small ones as “Other” or split the chart in two.</p></div></div>`,
  }
}

const CVD_PLAIN = { protanopia: "Protanopia, no red cones", deuteranopia: "Deuteranopia, no green cones", tritanopia: "Tritanopia, no blue cones" } satisfies Record<(typeof CVD_KINDS)[number], string>

function visionPage(kit: BrandKit): PageBody {
  const brand = kit.colors.filter((c) => c.source === "brand")
  const row = (label: string, see: (hex: string) => string) => `<tr><th scope="row">${label}</th>${brand.map((c) => `<td>${`<span class="tile" aria-hidden="true" style="background:${see(c.hex)}"></span>`}<span class="num" style="font-size:8.5pt">${code(see(c.hex))}</span></td>`).join("")}</tr>`
  const found = new Map<string, { a: KitColor; b: KitColor; types: string[] }>()
  for (const l of kit.lookAlikes) {
    const key = `${l.a.id}|${l.b.id}`
    const entry = found.get(key) ?? { a: l.a, b: l.b, types: [] }
    entry.types.push(CVD_LABELS[l.type].split(" ")[0].toLowerCase())
    found.set(key, entry)
  }
  const pairs = [...found.values()]
  const shown = pairs.slice(0, 4)
  const verdict = brand.length < 2
    ? "<p>With one brand color there is nothing to confuse it with. Keep using words and icons beside color.</p>"
    : pairs.length
      ? `<h3>Pairs that can look the same</h3><ul style="margin-left:5mm">${shown.map((p) => `<li>${esc(p.a.name)} and ${esc(p.b.name)} (${p.types.join(", ")})</li>`).join("")}</ul>${pairs.length > shown.length ? `<p>And ${pairs.length - shown.length} more.</p>` : ""}<p style="margin-top:2mm">Do not use these pairs to show a difference unless a label, icon or pattern shows it too.</p>`
      : "<p><strong>No two of your brand colors become look-alikes.</strong> Still add a label, icon or pattern whenever color shows a difference.</p>"
  return {
    title: "How people with color blindness see them",
    lead: "A simulation of the three strongest forms. Most people with color blindness have a milder form and see something between these rows and the first.",
    html: `<table class="vision" style="table-layout:fixed;width:${Math.min(265, 50 + brand.length * 36)}mm"><colgroup><col style="width:50mm">${brand.map(() => "<col>").join("")}</colgroup><thead><tr><th scope="col">Vision</th>${brand.map((c) => `<th scope="col">${esc(c.name)}</th>`).join("")}</tr></thead><tbody>${row("Typical color vision", (h) => h)}${CVD_KINDS.map((t) => row(CVD_PLAIN[t], (h) => simulateHex(h, t))).join("")}</tbody></table><div class="note">${verdict}</div>`,
  }
}

const su = (slug: string) => `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`
const sc = (number: string, slug: string) => `<a style="white-space:nowrap" href="${su(slug)}">WCAG ${number}</a>`

function rulesPage(): PageBody {
  const rule = (title: string, text: string) => `<li><h3>${title}</h3><p>${text}</p></li>`
  return {
    title: "Rules that a color pair cannot cover",
    html: `<ul class="rules" style="margin-top:5mm">${[
      rule("Underline links in text", `Color alone is easy to miss. An underline shows a link to everyone. ${sc("1.4.1", "use-of-color")}`),
      rule("Never rely on color alone", `Add a word, icon or pattern to required fields, errors, chart groups and selected items. ${sc("1.4.1", "use-of-color")}`),
      rule("Text over photos", `Test the lightest and darkest spot behind the text. The simplest fix is a solid panel behind it. ${sc("1.4.3", "contrast-minimum")}`),
      rule("Gradients", `Measure the text against the part of the gradient that is closest to it in lightness. ${sc("1.4.3", "contrast-minimum")}`),
      rule("Your logo", `Text that is part of a logo has no contrast rule. That covers the logo only, not headings set in the logo color. ${sc("1.4.3", "contrast-minimum")}`),
      rule("Unavailable buttons", `Controls that cannot be used have no contrast rule. Keep them readable anyway, or say why they are off. ${sc("1.4.3", "contrast-minimum")}`),
      rule("Focus outlines", `Keep a visible outline when people move with the keyboard. It needs 3:1 against what is around it. ${sc("1.4.11", "non-text-contrast")}`),
      rule("Print and projectors", "The same pairs work well on paper and slides, but ink and light change colors. Print a proof, and pick the higher ratio when you can."),
    ].join("")}</ul>`,
  }
}

function lastPage(kit: BrandKit, date: string): PageBody {
  const item = (text: string) => `<li><span class="tick" aria-hidden="true"></span><span>${text}</span></li>`
  return {
    title: "Check before you publish",
    html: `<div class="cols two" style="margin-top:5mm"><div><h3>Checklist</h3><ul class="checklist" style="margin-top:3mm">${[
      "Every text and background pair is labeled “All text” or, for large text, “Large text and icons”.",
      "Icons and field borders have at least 3:1 against what is behind them.",
      "Links inside text are underlined.",
      "Nothing depends on color alone.",
      "Buttons and links still pass on hover and focus.",
      "Dark mode uses the dark mode colors, not the light ones.",
      "Text over a photo or gradient was tested at its weakest spot.",
      "Charts have labels next to the data.",
    ].map(item).join("")}</ul></div><div><h3>How we measured</h3><p>We used the WCAG 2.2 contrast formula on the color codes you gave us, and the Machado (2009) model for color blindness. Large text means 24 CSS px, or 18.66 CSS px and bold.</p><h3 style="margin-top:5mm">What this guide does not do</h3><p>It covers color. Using these pairs does not make a website or document accessible by itself: headings, keyboard use, text alternatives and more also matter. It is not a certificate or legal advice.</p><h3 style="margin-top:5mm">Changed a color?</h3><p>Sign in at accessibility.build, change it in your kit and download a new copy.</p><p class="muted" style="margin-top:5mm">Made for ${esc(kit.brand)} on ${esc(date)} by <span style="white-space:nowrap">Accessibility.build</span>.</p></div></div>`,
  }
}

export function guideDate(d: Date) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(d)
}

export const guideTitle = (kit: BrandKit) => `${kit.brand} color accessibility guide`

export function guideHtml(kit: BrandKit, made: Date): string {
  const date = guideDate(made)
  const bodies: PageBody[] = [start(kit), yourColors(kit), matrix(kit)]
  for (let i = 0; i < kit.colors.length; i += 2) bodies.push(backgrounds(kit, kit.colors.slice(i, i + 2)))
  bodies.push(fixes(kit), interfacePage(kit, kit.light), interfacePage(kit, kit.dark), statusPage(kit), chartPage(kit), visionPage(kit), rulesPage(), lastPage(kit, date))
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(guideTitle(kit))}</title><style>${css(kit)}
.cap{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}</style></head><body><main>${cover(kit, date)}${bodies.map((b, i) => page(kit, i + 2, b)).join("")}</main></body></html>`
}
