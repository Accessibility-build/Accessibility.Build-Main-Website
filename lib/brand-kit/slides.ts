// The kit's slide templates: a .pptx written part by part, so it needs no library and every color can be a theme color.
// New text, shapes and charts then take the kit's colors by themselves. Google Slides and Keynote open the same file.
// scripts/brand-kit/sample.mts writes one to check; validate its XML after changing anything here.
import { strToU8, zipSync } from "fflate"
import { formatRatio } from "@/lib/color/contrast-result"
import { CHART_COUNT, partnersFor, USE_LABEL, type BrandKit } from "./kit"

const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const hex = (h: string) => h.slice(1).toUpperCase()
const rgb = (h: string) => `<a:solidFill><a:srgbClr val="${hex(h)}"/></a:solidFill>`
const theme = (name: string) => `<a:solidFill><a:schemeClr val="${name}"/></a:solidFill>`
const rels = (list: [type: string, target: string][]) =>
  `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${type.startsWith("http") ? type : `${REL}/${type}`}" Target="${target}"/>`).join("")}</Relationships>`

// Slide geometry in EMU: 13.33 by 7.5 inches.
const W = 12192000
const H = 6858000
const M = 762000
const xfrm = (x: number, y: number, w: number, h: number, tag = "a") => `<${tag}:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${w}" cy="${h}"/></${tag}:xfrm>`
const TITLE = [M, 533400, W - 2 * M, 914400] as const
const BODY = [M, 1676400, W - 2 * M, 4419600] as const
const HALF = (W - 2 * M - 457200) / 2
const tree = (inner: string) => `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>${inner}</p:spTree>`

const run = (text: string, props = "") => `<a:r><a:rPr lang="en-US"${props ? "" : "/"}${props ? `${props}` : ""}>${props ? "</a:rPr>" : ""}<a:t>${esc(text)}</a:t></a:r>`
const para = (text: string) => `<a:p>${run(text)}</a:p>`

interface Holder {
  id: number
  name: string
  type: "title" | "ctrTitle" | "subTitle" | "body" | "obj" | "sldNum"
  idx?: number
  box?: readonly [number, number, number, number]
  /** Paragraphs. Without them the shape shows its prompt. */
  text?: string
  body?: string
  list?: string
}
function holder({ id, name, type, idx, box, text, body = "<a:bodyPr/>", list = "<a:lstStyle/>" }: Holder) {
  const ph = `<p:ph${type === "obj" ? "" : ` type="${type}"`}${type === "sldNum" ? ' sz="quarter"' : ""}${idx === undefined ? "" : ` idx="${idx}"`}/>`
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>${ph}</p:nvPr></p:nvSpPr><p:spPr>${box ? xfrm(...box) : ""}</p:spPr><p:txBody>${body}${list}${text ?? "<a:p><a:endParaRPr lang=\"en-US\"/></a:p>"}</p:txBody></p:sp>`
}
const slideNumber = (id: number, box?: Holder["box"]) =>
  holder({
    id, name: "Slide number", type: "sldNum", idx: 12, box,
    list: box ? `<a:lstStyle><a:lvl1pPr algn="r"><a:defRPr sz="1200">${theme("tx1")}</a:defRPr></a:lvl1pPr></a:lstStyle>` : "<a:lstStyle/>",
    text: '<a:p><a:fld id="{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}" type="slidenum"><a:rPr lang="en-US"/><a:t>‹#›</a:t></a:fld><a:endParaRPr lang="en-US"/></a:p>',
  })
const NUMBER = [W - M - 1524000, 6248400, 1524000, 304800] as const

function themeXml(kit: BrandKit, mode: "light" | "dark") {
  const r = kit[mode]
  // Names stay tied to lightness, as Office expects: dk1 and dk2 are the dark pair. The dark deck swaps them in its color map.
  const slots = mode === "light"
    ? { dk1: r.text, lt1: r.page, dk2: r.link, lt2: r.surface }
    : { dk1: r.page, lt1: r.text, dk2: r.surface, lt2: r.link }
  const colors = [...Object.entries(slots), ...r.charts.map((c, i) => [`accent${i + 1}`, c]), ["hlink", r.link], ["folHlink", r.linkHover]]
  const line = (w: number) => `<a:ln w="${w}" cap="flat" cmpd="sng" algn="ctr"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:prstDash val="solid"/></a:ln>`
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'
  const effect = "<a:effectStyle><a:effectLst/></a:effectStyle>"
  const font = '<a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/>'
  // Office fills a new shape with accent 1 and light text, which can fail. This makes it a panel with normal text instead.
  return `${X}<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="${esc(kit.brand)} ${mode}"><a:themeElements><a:clrScheme name="${esc(kit.brand)} ${mode}">${colors.map(([slot, c]) => `<a:${slot}><a:srgbClr val="${hex(c)}"/></a:${slot}>`).join("")}</a:clrScheme><a:fontScheme name="Arial"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme><a:fmtScheme name="Plain"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${line(9525)}${line(19050)}${line(28575)}</a:lnStyleLst><a:effectStyleLst>${effect.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults><a:spDef><a:spPr>${theme("bg2")}<a:ln w="12700">${theme("tx2")}</a:ln></a:spPr><a:bodyPr rtlCol="0" anchor="ctr"/><a:lstStyle><a:defPPr algn="ctr"><a:defRPr sz="1800">${theme("tx1")}</a:defRPr></a:defPPr></a:lstStyle><a:style><a:lnRef idx="1"><a:schemeClr val="tx2"/></a:lnRef><a:fillRef idx="1"><a:schemeClr val="bg2"/></a:fillRef><a:effectRef idx="0"><a:schemeClr val="bg2"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="tx1"/></a:fontRef></a:style></a:spDef></a:objectDefaults><a:extraClrSchemeLst/></a:theme>`
}

const LAYOUTS = ["title", "obj", "twoObj", "titleOnly"] as const

function masterXml(mode: "light" | "dark") {
  const map = mode === "light" ? 'bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2"' : 'bg1="dk1" tx1="lt1" bg2="dk2" tx2="lt2"'
  const level = (n: number, size: number) => `<a:lvl${n}pPr marL="${285750 * n}" indent="-285750" algn="l"><a:spcBef><a:spcPts val="${n === 1 ? 1200 : 600}"/></a:spcBef><a:buFont typeface="Arial"/><a:buChar char="•"/><a:defRPr sz="${size}">${theme("tx1")}<a:latin typeface="+mn-lt"/></a:defRPr></a:lvl${n}pPr>`
  return `${X}<p:sldMaster ${NS}><p:cSld><p:bg><p:bgPr>${theme("bg1")}<a:effectLst/></p:bgPr></p:bg>${tree(
    holder({ id: 2, name: "Title", type: "title", box: TITLE, body: '<a:bodyPr lIns="0" rIns="0" anchor="b"><a:normAutofit/></a:bodyPr>', text: para("Click to add a title") }) +
      holder({ id: 3, name: "Text", type: "body", idx: 1, box: BODY, body: '<a:bodyPr lIns="0" rIns="0"><a:normAutofit/></a:bodyPr>', text: para("Click to add text") }) +
      slideNumber(4, NUMBER)
  )}</p:cSld><p:clrMap ${map} accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst>${LAYOUTS.map((_, i) => `<p:sldLayoutId id="${2147483649 + i}" r:id="rId${i + 1}"/>`).join("")}</p:sldLayoutIdLst><p:txStyles><p:titleStyle><a:lvl1pPr algn="l"><a:lnSpc><a:spcPct val="95000"/></a:lnSpc><a:buNone/><a:defRPr sz="3600" b="1">${theme("tx1")}<a:latin typeface="+mj-lt"/></a:defRPr></a:lvl1pPr></p:titleStyle><p:bodyStyle>${[2200, 2000, 1800, 1800, 1800].map((s, i) => level(i + 1, s)).join("")}</p:bodyStyle><p:otherStyle><a:lvl1pPr algn="l"><a:defRPr sz="1800">${theme("tx1")}</a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>`
}

function layoutXml(kit: BrandKit, mode: "light" | "dark", type: (typeof LAYOUTS)[number]) {
  const r = kit[mode]
  const wrap = (name: string, inner: string, bg = "") => `${X}<p:sldLayout ${NS} type="${type}" preserve="1"><p:cSld name="${name}">${bg}${tree(inner)}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`
  const title = holder({ id: 2, name: "Title", type: "title", text: para("Click to add a title") })
  if (type === "title") {
    // The one place with fixed colors: the cover is the button color with its measured label color, not a chart color.
    const style = (size: number, bold: boolean) => `<a:lstStyle><a:lvl1pPr marL="0" indent="0" algn="l"><a:buNone/><a:defRPr sz="${size}"${bold ? ' b="1"' : ""}>${rgb(r.buttonText)}</a:defRPr></a:lvl1pPr></a:lstStyle>`
    return wrap(
      "Title slide",
      holder({ id: 2, name: "Title", type: "ctrTitle", box: [M, 1600200, W - 2 * M, 1981200], body: '<a:bodyPr anchor="b"><a:normAutofit/></a:bodyPr>', list: style(5400, true), text: para("Click to add a title") }) +
        holder({ id: 3, name: "Subtitle", type: "subTitle", idx: 1, box: [M, 3810000, W - 2 * M, 1066800], list: style(2400, false), text: para("Click to add a subtitle") }),
      `<p:bg><p:bgPr>${rgb(r.button)}<a:effectLst/></p:bgPr></p:bg>`
    )
  }
  if (type === "obj") return wrap("Title and content", title + holder({ id: 3, name: "Content", type: "obj", idx: 1, text: para("Click to add content") }) + slideNumber(4))
  if (type === "twoObj")
    return wrap(
      "Two columns",
      title +
        holder({ id: 3, name: "Left column", type: "obj", idx: 1, box: [M, BODY[1], HALF, BODY[3]], text: para("Click to add content") }) +
        holder({ id: 4, name: "Right column", type: "obj", idx: 2, box: [M + HALF + 457200, BODY[1], HALF, BODY[3]], text: para("Click to add content") }) +
        slideNumber(5)
    )
  return wrap("Title only", title + slideNumber(3))
}

const slideXml = (inner: string) => `${X}<p:sld ${NS}><p:cSld>${tree(inner)}</p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
const heading = (text: string) => holder({ id: 2, name: "Title", type: "title", text: para(text) })
const list = (id: number, name: string, idx: number, items: string[]) => holder({ id, name, type: "obj", idx, text: items.map(para).join("") })

function tableXml(kit: BrandKit) {
  const widths = [3962400, 3200400, 1447800, W - 2 * M - 8610600]
  const none = ["L", "R", "T"].map((s) => `<a:ln${s} w="0"><a:noFill/></a:ln${s}>`).join("")
  const edge = `<a:lnB w="9525">${theme("tx1")}</a:lnB>`
  const cell = (text: string, o: { bold?: boolean; fill?: string; color?: string } = {}) =>
    `<a:tc><a:txBody><a:bodyPr/><a:lstStyle/><a:p>${`<a:r><a:rPr lang="en-US" sz="1600"${o.bold ? ' b="1"' : ""}>${o.color ? rgb(o.color) : theme("tx1")}</a:rPr><a:t>${esc(text)}</a:t></a:r>`}</a:p></a:txBody><a:tcPr anchor="ctr">${none}${edge}${o.fill ? rgb(o.fill) : "<a:noFill/>"}</a:tcPr></a:tc>`
  const height = 396000
  const row = (cells: string) => `<a:tr h="${height}">${cells}</a:tr>`
  const rows = kit.colors.map((c) => {
    const top = partnersFor(kit, c)[0]
    return row(cell(`${c.name}  ${c.hex.toUpperCase()}`, { bold: true, fill: c.hex, color: top.color.hex }) + cell(top.color.name) + cell(`${formatRatio(top.ratio)}:1`) + cell(USE_LABEL[top.use]))
  })
  return `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="3" name="Color pairs" descr="Each brand color with the text color that reads best on it, their contrast ratio and what the pair can be used for."/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${xfrm(M, BODY[1], W - 2 * M, height * (rows.length + 1), "p")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="1"/><a:tblGrid>${widths.map((w) => `<a:gridCol w="${w}"/>`).join("")}</a:tblGrid>${row(["Background", "Best text color", "Ratio", "Use it for"].map((t) => cell(t, { bold: true })).join(""))}${rows.join("")}</a:tbl></a:graphicData></a:graphic></p:graphicFrame>`
}

const VALUES = [82, 64, 51, 40, 28, 17].slice(0, CHART_COUNT)
const chartFrame = `<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="3" name="Sample chart" descr="Sample bar chart. ${VALUES.map((v, i) => `Group ${i + 1}: ${v}`).join(", ")}. Replace this description with what your own chart shows."/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>${xfrm(...BODY, "p")}<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" r:id="rId2"/></a:graphicData></a:graphic></p:graphicFrame>`

function chartXml() {
  const text = (size: number, bold = false) => `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${size}" b="${bold ? 1 : 0}">${theme("tx1")}</a:defRPr></a:pPr><a:endParaRPr lang="en-US"/></a:p></c:txPr>`
  const points = VALUES.map((_, i) => `<c:dPt><c:idx val="${i}"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/><c:spPr>${theme(`accent${i + 1}`)}</c:spPr></c:dPt>`).join("")
  return `${X}<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}"><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/><c:barChart><c:barDir val="bar"/><c:grouping val="clustered"/><c:varyColors val="0"/><c:ser><c:idx val="0"/><c:order val="0"/><c:tx><c:strRef><c:f>Sheet1!$B$1</c:f><c:strCache><c:ptCount val="1"/><c:pt idx="0"><c:v>Value</c:v></c:pt></c:strCache></c:strRef></c:tx><c:spPr>${theme("accent1")}</c:spPr><c:invertIfNegative val="0"/>${points}<c:dLbls><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${text(1600, true)}<c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="0"/><c:showBubbleSize val="0"/></c:dLbls><c:cat><c:strRef><c:f>Sheet1!$A$2:$A$${VALUES.length + 1}</c:f><c:strCache><c:ptCount val="${VALUES.length}"/>${VALUES.map((_, i) => `<c:pt idx="${i}"><c:v>Group ${i + 1}</c:v></c:pt>`).join("")}</c:strCache></c:strRef></c:cat><c:val><c:numRef><c:f>Sheet1!$B$2:$B$${VALUES.length + 1}</c:f><c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="${VALUES.length}"/>${VALUES.map((v, i) => `<c:pt idx="${i}"><c:v>${v}</c:v></c:pt>`).join("")}</c:numCache></c:numRef></c:val></c:ser><c:gapWidth val="45"/><c:axId val="111111111"/><c:axId val="222222222"/></c:barChart><c:catAx><c:axId val="111111111"/><c:scaling><c:orientation val="maxMin"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${text(1600)}<c:crossAx val="222222222"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx><c:valAx><c:axId val="222222222"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="1"/><c:axPos val="t"/><c:numFmt formatCode="General" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="111111111"/><c:crosses val="autoZero"/><c:crossBetween val="between"/></c:valAx></c:plotArea><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart>${text(1600)}<c:externalData r:id="rId1"><c:autoUpdate val="0"/></c:externalData></c:chartSpace>`
}

/** The small workbook behind the chart, so "Edit data" works. */
function workbook(): Uint8Array {
  const S = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
  const text = (ref: string, v: string) => `<c r="${ref}" t="inlineStr"><is><t>${v}</t></is></c>`
  return zipParts({
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
    "_rels/.rels": rels([["officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": `${X}<workbook ${S} xmlns:r="${REL}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": rels([["worksheet", "worksheets/sheet1.xml"], ["styles", "styles.xml"]]),
    "xl/styles.xml": `${X}<styleSheet ${S}><fonts count="1"><font><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${X}<worksheet ${S}><sheetData><row r="1">${text("A1", "Group")}${text("B1", "Value")}</row>${VALUES.map((v, i) => `<row r="${i + 2}">${text(`A${i + 2}`, `Group ${i + 1}`)}<c r="B${i + 2}"><v>${v}</v></c></row>`).join("")}</sheetData></worksheet>`,
  })
}

function zipParts(parts: Record<string, string | Uint8Array>): Uint8Array {
  // A fixed date keeps the same kit byte for byte the same.
  return zipSync(Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])), { level: 6, mtime: new Date(2026, 0, 1) })
}

export function slidesFile(kit: BrandKit, mode: "light" | "dark", made: Date): Uint8Array {
  const slides: { xml: string; layout: number; chart?: boolean }[] = [
    { layout: 1, xml: slideXml(holder({ id: 2, name: "Title", type: "ctrTitle", text: para(kit.brand) }) + holder({ id: 3, name: "Subtitle", type: "subTitle", idx: 1, text: para("Replace this with your presentation title") })) },
    {
      layout: 2,
      xml: slideXml(
        heading("How these slides work") +
          list(3, "Content", 1, [
            "New text and charts take your safe colors by themselves.",
            "For text, pick Text 1 or Text 2 in the color menu.",
            "Accents 1 to 6 are for charts and icons. As text, use them only from 18\u00a0pt, or 14\u00a0pt bold.",
            "Give every slide a title, and every picture or chart a description.",
            "To use your brand font, change it once in the slide master.",
          ]) +
          slideNumber(4)
      ),
    },
    { layout: 4, xml: slideXml(heading("The best text color on each brand color") + tableXml(kit) + slideNumber(4)) },
    { layout: 4, chart: true, xml: slideXml(heading("A chart with your six chart colors") + chartFrame + slideNumber(4)) },
    {
      layout: 3,
      xml: slideXml(
        heading("Use two columns to compare") +
          list(3, "Left column", 1, ["Put the first option here.", "Keep each point to one line or two."]) +
          list(4, "Right column", 2, ["Put the second option here.", "Use the same order on both sides."]) +
          slideNumber(5)
      ),
    },
  ]
  const P = "application/vnd.openxmlformats-officedocument.presentationml"
  const types: [string, string][] = [
    ["/ppt/presentation.xml", `${P}.presentation.main+xml`],
    ["/ppt/slideMasters/slideMaster1.xml", `${P}.slideMaster+xml`],
    ...LAYOUTS.map((_, i): [string, string] => [`/ppt/slideLayouts/slideLayout${i + 1}.xml`, `${P}.slideLayout+xml`]),
    ...slides.map((_, i): [string, string] => [`/ppt/slides/slide${i + 1}.xml`, `${P}.slide+xml`]),
    ["/ppt/theme/theme1.xml", "application/vnd.openxmlformats-officedocument.theme+xml"],
    ["/ppt/presProps.xml", `${P}.presProps+xml`],
    ["/ppt/viewProps.xml", `${P}.viewProps+xml`],
    ["/ppt/tableStyles.xml", `${P}.tableStyles+xml`],
    ["/ppt/charts/chart1.xml", "application/vnd.openxmlformats-officedocument.drawingml.chart+xml"],
    ["/docProps/core.xml", "application/vnd.openxmlformats-package.core-properties+xml"],
    ["/docProps/app.xml", "application/vnd.openxmlformats-officedocument.extended-properties+xml"],
  ]
  const stamp = made.toISOString().replace(/\.\d+Z$/, "Z")
  return zipParts({
    "[Content_Types].xml": `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="xlsx" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"/>${types.map(([part, type]) => `<Override PartName="${part}" ContentType="${type}"/>`).join("")}</Types>`,
    "_rels/.rels": rels([["officeDocument", "ppt/presentation.xml"], ["http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties", "docProps/core.xml"], ["extended-properties", "docProps/app.xml"]]),
    "docProps/core.xml": `${X}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(kit.brand)} slides, ${mode}</dc:title><dc:language>en-US</dc:language><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`,
    "docProps/app.xml": `${X}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Accessibility.build</Application></Properties>`,
    "ppt/presentation.xml": `${X}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${slides.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join("")}</p:sldIdLst><p:sldSz cx="${W}" cy="${H}"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    "ppt/_rels/presentation.xml.rels": rels([["slideMaster", "slideMasters/slideMaster1.xml"], ...slides.map((_, i): [string, string] => ["slide", `slides/slide${i + 1}.xml`]), ["presProps", "presProps.xml"], ["viewProps", "viewProps.xml"], ["theme", "theme/theme1.xml"], ["tableStyles", "tableStyles.xml"]]),
    "ppt/presProps.xml": `${X}<p:presentationPr ${NS}/>`,
    "ppt/viewProps.xml": `${X}<p:viewPr ${NS}/>`,
    "ppt/tableStyles.xml": `${X}<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>`,
    "ppt/theme/theme1.xml": themeXml(kit, mode),
    "ppt/slideMasters/slideMaster1.xml": masterXml(mode),
    "ppt/slideMasters/_rels/slideMaster1.xml.rels": rels([...LAYOUTS.map((_, i): [string, string] => ["slideLayout", `../slideLayouts/slideLayout${i + 1}.xml`]), ["theme", "../theme/theme1.xml"]]),
    ...Object.fromEntries(
      LAYOUTS.flatMap((type, i) => [
        [`ppt/slideLayouts/slideLayout${i + 1}.xml`, layoutXml(kit, mode, type)],
        [`ppt/slideLayouts/_rels/slideLayout${i + 1}.xml.rels`, rels([["slideMaster", "../slideMasters/slideMaster1.xml"]])],
      ])
    ),
    ...Object.fromEntries(
      slides.flatMap((s, i) => [
        [`ppt/slides/slide${i + 1}.xml`, s.xml],
        [`ppt/slides/_rels/slide${i + 1}.xml.rels`, rels([["slideLayout", `../slideLayouts/slideLayout${s.layout}.xml`], ...(s.chart ? [["chart", "../charts/chart1.xml"] as [string, string]] : [])])],
      ])
    ),
    "ppt/charts/chart1.xml": chartXml(),
    "ppt/charts/_rels/chart1.xml.rels": rels([["package", "../embeddings/chart-data.xlsx"]]),
    "ppt/embeddings/chart-data.xlsx": workbook(),
  })
}
