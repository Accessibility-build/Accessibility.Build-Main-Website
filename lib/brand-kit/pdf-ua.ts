// Chrome's tagged PDFs miss a few things that PDF/UA-1 asks for. This adds them: the document's metadata, artifact marks
// around decoration, list bodies, a role map for <strong>, and a description on every link.
// After changing anything here run scripts/brand-kit/sample.mts and check the files with veraPDF (--flavour ua1).
import { unzlibSync, zlibSync } from "fflate"
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFStream, type PDFObject } from "pdf-lib"

const n = (name: string) => PDFName.of(name)
const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** Types PDF 1.7 defines (ISO 32000-1, 14.8.4). Anything else needs a role map entry. */
const STANDARD = new Set("Document Part Art Sect Div BlockQuote Caption TOC TOCI Index NonStruct Private P H H1 H2 H3 H4 H5 H6 L LI Lbl LBody Table TR TH TD THead TBody TFoot Span Quote Note Reference BibEntry Code Link Annot Ruby RB RT RP Warichu WT WP Figure Formula Form".split(" "))

const SPACE = new Set([0, 9, 10, 12, 13, 32])
const PAINTS = new Set(["f", "F", "f*", "S", "s", "B", "B*", "b", "b*"])

/**
 * Wraps everything that is drawn outside marked content in an /Artifact mark. Whole BT to ET blocks, whole paths and
 * single images are wrapped, so marks never cross a text object.
 */
export function markArtifacts(data: Uint8Array): Uint8Array {
  const spots: [at: number, text: string][] = []
  let depth = 0
  let path = -1
  let text = -1
  let textDrawn = false
  let operands = -1 // where the operands of the next operator begin
  let i = 0
  const wrap = (from: number, to: number) => void spots.push([from, "/Artifact BMC\n"], [to, "\nEMC\n"])
  while (i < data.length) {
    const c = data[i]
    if (SPACE.has(c)) {
      i++
      continue
    }
    const start = i
    if (operands < 0) operands = start
    if (c === 0x28) {
      for (let open = 0; i < data.length; i++) {
        if (data[i] === 0x5c) i++
        else if (data[i] === 0x28) open++
        else if (data[i] === 0x29 && --open === 0) break
      }
      i++
      continue
    }
    if (c === 0x3c && data[i + 1] !== 0x3c) {
      while (i < data.length && data[i] !== 0x3e) i++
      i++
      continue
    }
    if (c === 0x3c || c === 0x3e) {
      i += 2
      continue
    }
    if (c === 0x5b || c === 0x5d) {
      i++
      continue
    }
    i++
    while (i < data.length && !SPACE.has(data[i]) && !"()<>[]/".includes(String.fromCharCode(data[i]))) i++
    const word = String.fromCharCode(...data.subarray(start, i))
    if (/^[/+\-.\d]/.test(word) || word === "true" || word === "false" || word === "null") continue
    const from = operands
    operands = -1
    if (word === "BI") throw new Error("Inline images are not handled")
    if (word === "BDC" || word === "BMC") depth++
    else if (word === "EMC") depth--
    else if (depth > 0) continue
    else if (word === "BT") [text, textDrawn] = [from, false]
    else if (word === "ET") {
      if (textDrawn) wrap(text, i)
      text = -1
    } else if (word === "Tj" || word === "TJ" || word === "'" || word === '"') textDrawn = true
    else if (word === "m" || word === "re") path = path < 0 ? from : path
    else if (PAINTS.has(word)) {
      wrap(path < 0 ? from : path, i)
      path = -1
    } else if (word === "n") path = -1
    else if (word === "Do" || word === "sh") wrap(from, i)
  }
  if (depth !== 0) throw new Error("Marked content does not balance")
  if (!spots.length) return data
  const encoder = new TextEncoder()
  const parts: Uint8Array[] = []
  let at = 0
  for (const [spot, mark] of spots) {
    parts.push(data.subarray(at, spot), encoder.encode(mark))
    at = spot
  }
  parts.push(data.subarray(at))
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let offset = 0
  for (const p of parts) {
    out.set(p, offset)
    offset += p.length
  }
  return out
}

function contentOf(stream: PDFStream | undefined): Uint8Array {
  if (!(stream instanceof PDFRawStream)) throw new Error("Unexpected page content")
  const filter = stream.dict.get(n("Filter"))
  if (!filter) return stream.contents
  if (filter !== n("FlateDecode")) throw new Error("Unexpected content filter")
  return unzlibSync(stream.contents)
}

/** What a link says it opens. The visible text of the guide's links is only the criterion number. */
function linkText(uri: string): string {
  const page = /Understanding\/([a-z-]+)\.html$/.exec(uri)?.[1]
  return page ? `W3C explanation of ${page.replace(/-/g, " ")}` : uri
}

export async function finishPdf(bytes: Uint8Array, title: string, made: Date): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false })
  const { context, catalog } = doc

  for (const page of doc.getPages()) {
    const contents = page.node.get(n("Contents"))
    if (!(contents instanceof PDFRef)) throw new Error("Unexpected page content")
    const marked = zlibSync(markArtifacts(contentOf(context.lookup(contents) as PDFStream)), { level: 6 })
    context.assign(contents, PDFRawStream.of(context.obj({ Length: marked.length, Filter: "FlateDecode" }) as PDFDict, marked))
    const annots = page.node.lookupMaybe(n("Annots"), PDFArray)
    for (let i = 0; i < (annots?.size() ?? 0); i++) {
      const annot = annots!.lookup(i, PDFDict)
      const uri = annot.lookupMaybe(n("A"), PDFDict)?.get(n("URI"))
      if (annot.get(n("Subtype")) === n("Link") && uri) annot.set(n("Contents"), PDFHexString.fromText(linkText((uri as unknown as { decodeText(): string }).decodeText())))
    }
  }

  const root = catalog.lookup(n("StructTreeRoot"), PDFDict)
  const roles = new Set<string>()
  const kids = (el: PDFDict): PDFObject[] => {
    const k = el.get(n("K"))
    const value = k instanceof PDFRef ? context.lookup(k) : k
    return value instanceof PDFArray ? value.asArray() : k ? [k] : []
  }
  const typeOf = (o: PDFObject) => {
    const d = o instanceof PDFRef ? context.lookup(o) : o
    return d instanceof PDFDict ? (d.get(n("S")) as PDFName | undefined)?.decodeText() : undefined
  }
  const walk = (el: PDFDict, ref: PDFRef | null) => {
    const type = typeOf(el)
    if (type && !STANDARD.has(type)) roles.add(type)
    const children = kids(el)
    if (type === "LI" && ref && children.some((c) => !["Lbl", "LBody"].includes(typeOf(c) ?? ""))) {
      const body = context.obj({ Type: "StructElem", S: "LBody" }) as PDFDict
      const bodyRef = context.register(body)
      const labels = children.filter((c) => typeOf(c) === "Lbl")
      const rest = children.filter((c) => typeOf(c) !== "Lbl")
      body.set(n("P"), ref)
      body.set(n("K"), context.obj(rest))
      const pg = el.get(n("Pg"))
      if (pg) body.set(n("Pg"), pg)
      for (const c of rest) if (c instanceof PDFRef) (context.lookup(c) as PDFDict).set(n("P"), bodyRef)
      el.set(n("K"), context.obj([...labels, bodyRef]))
    }
    for (const c of children) {
      const child = c instanceof PDFRef ? context.lookup(c) : c
      if (child instanceof PDFDict && child.has(n("S"))) walk(child, c instanceof PDFRef ? c : null)
    }
  }
  walk(root, null)
  if (roles.size) {
    const map = root.lookupMaybe(n("RoleMap"), PDFDict) ?? (context.obj({}) as PDFDict)
    for (const role of roles) if (!map.has(n(role))) map.set(n(role), n("Span"))
    root.set(n("RoleMap"), map)
  }

  doc.setTitle(title, { showInWindowTitleBar: true })
  doc.setCreator("Accessibility.build")
  doc.setCreationDate(made)
  doc.setModificationDate(made)
  const date = made.toISOString().replace(/\.\d+Z$/, "Z")
  const meta = new TextEncoder().encode(
    `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:pdfuaid="http://www.aiim.org/pdfua/ns/id/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${xml(title)}</rdf:li></rdf:Alt></dc:title><dc:language><rdf:Bag><rdf:li>en</rdf:li></rdf:Bag></dc:language><xmp:CreatorTool>Accessibility.build</xmp:CreatorTool><xmp:CreateDate>${date}</xmp:CreateDate><xmp:ModifyDate>${date}</xmp:ModifyDate><pdfuaid:part>1</pdfuaid:part></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`
  )
  catalog.set(n("Metadata"), context.register(PDFRawStream.of(context.obj({ Type: "Metadata", Subtype: "XML", Length: PDFNumber.of(meta.length) }) as PDFDict, meta)))
  return doc.save({ useObjectStreams: true })
}
