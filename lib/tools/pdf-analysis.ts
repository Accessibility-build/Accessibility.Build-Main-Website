import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFNumber,
  ParseSpeeds,
  PDFRawStream,
  PDFRef,
  PDFStream,
  PDFString,
  decodePDFRawStream,
  type PDFContext,
  type PDFObject,
} from "pdf-lib"

/**
 * The structural half of the PDF Accessibility Checker. Everything here is read through pdf-lib's
 * object model, never by searching the file's bytes: a PDF saved with object streams keeps its
 * structure tree, fonts and form fields inside compressed streams, where a byte search sees nothing.
 *
 * Results are counts ("3 of 5 images have alternative text") and a check passes only when every
 * item does. Where the file does not let the count be established, the check says it could not be
 * made instead of passing or failing.
 *
 * No network, no model, no database: bytes in, findings out.
 */

export type CheckStatus = "pass" | "fail" | "not_checked"

export interface PDFCheck {
  id: string
  category: "structure" | "text" | "navigation" | "metadata" | "images"
  name: string
  description: string
  wcagCriteria: string
  severity: "critical" | "serious" | "moderate" | "minor"
  /** pass, fail, or not_checked when the file did not let the check be made. */
  status: CheckStatus
  /** True only for a pass. Kept for readers of the earlier result shape. */
  passed: boolean
  details: string
}

export function makeCheck(check: Omit<PDFCheck, "passed">): PDFCheck {
  return { ...check, passed: check.status === "pass" }
}

export interface PdfCheckSummary {
  total: number
  passed: number
  failed: number
  notChecked: number
  critical: number
  serious: number
  moderate: number
  minor: number
}

const SEVERITY_WEIGHT = { critical: 20, serious: 10, moderate: 5, minor: 2 } as const

/** Counts and the 0 to 100 score. Checks that could not be made count neither for nor against. */
export function summarizeChecks(checks: PDFCheck[]): { summary: PdfCheckSummary; score: number } {
  const failed = checks.filter((check) => check.status === "fail")
  const decided = checks.filter((check) => check.status !== "not_checked")
  const summary: PdfCheckSummary = {
    total: checks.length,
    passed: checks.filter((check) => check.status === "pass").length,
    failed: failed.length,
    notChecked: checks.length - decided.length,
    critical: failed.filter((check) => check.severity === "critical").length,
    serious: failed.filter((check) => check.severity === "serious").length,
    moderate: failed.filter((check) => check.severity === "moderate").length,
    minor: failed.filter((check) => check.severity === "minor").length,
  }
  const max = decided.reduce((sum, check) => sum + SEVERITY_WEIGHT[check.severity], 0)
  const lost = failed.reduce((sum, check) => sum + SEVERITY_WEIGHT[check.severity], 0)
  return { summary, score: max > 0 ? Math.round(((max - lost) / max) * 100) : 100 }
}

// ---------------------------------------------------------------------------
// Reading objects
// ---------------------------------------------------------------------------

const name = (value: string) => PDFName.of(value)
const K = {
  Alt: name("Alt"),
  ActualText: name("ActualText"),
  AcroForm: name("AcroForm"),
  Annots: name("Annots"),
  BaseFont: name("BaseFont"),
  Contents: name("Contents"),
  Count: name("Count"),
  DescendantFonts: name("DescendantFonts"),
  Differences: name("Differences"),
  Encoding: name("Encoding"),
  F: name("F"),
  FT: name("FT"),
  Fields: name("Fields"),
  First: name("First"),
  Flags: name("Flags"),
  Font: name("Font"),
  FontDescriptor: name("FontDescriptor"),
  FontFile: name("FontFile"),
  FontFile2: name("FontFile2"),
  FontFile3: name("FontFile3"),
  K: name("K"),
  Kids: name("Kids"),
  Lang: name("Lang"),
  MCID: name("MCID"),
  MarkInfo: name("MarkInfo"),
  Marked: name("Marked"),
  Name: name("Name"),
  Next: name("Next"),
  Obj: name("Obj"),
  Outlines: name("Outlines"),
  Pg: name("Pg"),
  Properties: name("Properties"),
  Resources: name("Resources"),
  RoleMap: name("RoleMap"),
  S: name("S"),
  Stm: name("Stm"),
  StructParents: name("StructParents"),
  StructTreeRoot: name("StructTreeRoot"),
  Subtype: name("Subtype"),
  Suspects: name("Suspects"),
  T: name("T"),
  TU: name("TU"),
  ToUnicode: name("ToUnicode"),
  Type: name("Type"),
  XFA: name("XFA"),
  XObject: name("XObject"),
}

function resolve(context: PDFContext, value: PDFObject | undefined): PDFObject | undefined {
  return value instanceof PDFRef ? context.lookup(value) : value
}

/** The dictionary behind a value: a dictionary itself, a stream's dictionary, or a reference to either. */
function dictOf(context: PDFContext, value: PDFObject | undefined): PDFDict | undefined {
  const target = resolve(context, value)
  if (target instanceof PDFDict) return target
  if (target instanceof PDFStream) return target.dict
  return undefined
}

function arrayOf(context: PDFContext, value: PDFObject | undefined): PDFArray | undefined {
  const target = resolve(context, value)
  return target instanceof PDFArray ? target : undefined
}

function nameOf(context: PDFContext, value: PDFObject | undefined): string | undefined {
  const target = resolve(context, value)
  return target instanceof PDFName ? target.decodeText() : undefined
}

function numberOf(context: PDFContext, value: PDFObject | undefined): number | undefined {
  const target = resolve(context, value)
  return target instanceof PDFNumber ? target.asNumber() : undefined
}

/** A text string's value. A string that will not decode (an encrypted file) still counts as present. */
function textOf(context: PDFContext, value: PDFObject | undefined): string {
  const target = resolve(context, value)
  if (!(target instanceof PDFString) && !(target instanceof PDFHexString)) return ""
  try {
    return target.decodeText().trim()
  } catch {
    return "(unreadable text)"
  }
}

function clip(text: string, max = 80): string {
  const single = text.replace(/\s+/g, " ").trim()
  return single.length > max ? `${single.slice(0, max - 3)}...` : single
}

function listNames(names: string[], max = 5): string {
  const shown = names.slice(0, max).map((entry) => clip(entry, 40))
  return names.length > max ? `${shown.join(", ")} and ${names.length - max} more` : shown.join(", ")
}

// ---------------------------------------------------------------------------
// Structure tree
// ---------------------------------------------------------------------------

/** What is known about one structure element once the tree has been walked. */
interface StructNode {
  id: number
  type: string
  /** This element or one above it carries Alt or ActualText. */
  described: boolean
  /** Nearest Figure at or above this element. */
  figureId: number | null
  /** Nearest Table at or above this element. */
  tableId: number | null
}

interface StructureTree {
  elementCount: number
  counts: Record<string, number>
  figures: StructNode[]
  altSamples: string[]
  /** Table id to the number of TH cells inside it. */
  tableHeaders: Map<number, number>
  /** "<owner object> <mcid>" to the element that owns that piece of page content. */
  byMarkedContent: Map<string, StructNode>
  /** Object reference to the element that points at it (an annotation, a widget, an XObject). */
  byObjectRef: Map<string, StructNode>
  truncated: boolean
}

const STANDARD_TYPES = new Set([
  "Document", "Part", "Art", "Sect", "Div", "BlockQuote", "Caption", "TOC", "TOCI", "Index", "NonStruct", "Private",
  "P", "H", "H1", "H2", "H3", "H4", "H5", "H6", "L", "LI", "Lbl", "LBody", "Table", "TR", "TH", "TD", "THead", "TBody",
  "TFoot", "Span", "Quote", "Note", "Reference", "BibEntry", "Code", "Link", "Annot", "Ruby", "RB", "RT", "RP", "Warichu",
  "WT", "WP", "Figure", "Formula", "Form",
])
const MAX_STRUCT_ELEMENTS = 250_000

function walkStructureTree(context: PDFContext, root: PDFDict): StructureTree {
  const tree: StructureTree = {
    elementCount: 0,
    counts: {},
    figures: [],
    altSamples: [],
    tableHeaders: new Map(),
    byMarkedContent: new Map(),
    byObjectRef: new Map(),
    truncated: false,
  }
  const roleMap = dictOf(context, root.get(K.RoleMap))
  const standardType = (raw: string): string => {
    let current = raw
    for (let hop = 0; hop < 6 && !STANDARD_TYPES.has(current); hop++) {
      const mapped = roleMap ? nameOf(context, roleMap.get(name(current))) : undefined
      if (!mapped || mapped === current) break
      current = mapped
    }
    return current
  }

  interface Frame {
    dict: PDFDict
    ref: PDFRef | null
    parent: StructNode | null
    page: string | null
  }
  const stack: Frame[] = []
  const seen = new Set<PDFDict>()

  // Sorts one K entry: a marked-content id, a marked-content or object reference, or a child element.
  const addKid = (value: PDFObject | undefined, parent: StructNode | null, page: string | null, depth = 0): void => {
    if (!value || depth > 4) return
    const ref = value instanceof PDFRef ? value : null
    const target = resolve(context, value)
    if (target instanceof PDFArray) {
      for (let index = 0; index < target.size(); index++) addKid(target.get(index), parent, page, depth + 1)
      return
    }
    if (target instanceof PDFNumber) {
      if (parent && page) tree.byMarkedContent.set(`${page} ${target.asNumber()}`, parent)
      return
    }
    const dict = target instanceof PDFDict ? target : undefined
    if (!dict) return
    const type = nameOf(context, dict.get(K.Type))
    if (type === "MCR") {
      const mcid = numberOf(context, dict.get(K.MCID))
      const stream = dict.get(K.Stm)
      const ownPage = dict.get(K.Pg)
      const owner = stream instanceof PDFRef ? stream.tag : ownPage instanceof PDFRef ? ownPage.tag : page
      if (parent && owner && mcid !== undefined) tree.byMarkedContent.set(`${owner} ${mcid}`, parent)
      return
    }
    if (type === "OBJR") {
      const object = dict.get(K.Obj)
      if (parent && object instanceof PDFRef) tree.byObjectRef.set(object.tag, parent)
      return
    }
    if (dict.has(K.S) && !seen.has(dict)) {
      seen.add(dict)
      stack.push({ dict, ref, parent, page })
    }
  }

  addKid(root.get(K.K), null, null)
  let nextId = 1
  while (stack.length > 0) {
    if (tree.elementCount >= MAX_STRUCT_ELEMENTS) {
      tree.truncated = true
      break
    }
    const frame = stack.pop() as Frame
    const type = standardType(nameOf(context, frame.dict.get(K.S)) ?? "")
    const alt = textOf(context, frame.dict.get(K.Alt)) || textOf(context, frame.dict.get(K.ActualText))
    const pageRef = frame.dict.get(K.Pg)
    const node: StructNode = {
      id: nextId++,
      type,
      described: alt.length > 0 || Boolean(frame.parent?.described),
      figureId: frame.parent?.figureId ?? null,
      tableId: frame.parent?.tableId ?? null,
    }
    tree.elementCount += 1
    tree.counts[type] = (tree.counts[type] || 0) + 1
    if (type === "TH" && node.tableId !== null) tree.tableHeaders.set(node.tableId, (tree.tableHeaders.get(node.tableId) || 0) + 1)
    if (type === "Table") {
      node.tableId = node.id
      tree.tableHeaders.set(node.id, 0)
    }
    if (type === "Figure") {
      node.figureId = node.id
      tree.figures.push(node)
      if (alt && tree.altSamples.length < 3) tree.altSamples.push(clip(alt))
    }
    addKid(frame.dict.get(K.K), node, pageRef instanceof PDFRef ? pageRef.tag : frame.page)
  }
  return tree
}

// ---------------------------------------------------------------------------
// Page content
// ---------------------------------------------------------------------------

type Token = { kind: "name"; value: string } | { kind: "number"; value: number } | { kind: "dictOpen" } | { kind: "dictClose" } | { kind: "other" }

const WHITE = new Set([0, 9, 10, 12, 13, 32])
const DELIMITER = new Set([40, 41, 60, 62, 91, 93, 123, 125, 47, 37]) // ( ) < > [ ] { } / %
const NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

/**
 * Walks a content stream and reports each operator with its operands, and each inline image.
 * Strings and inline image data are skipped, so nothing inside them is mistaken for an operator.
 */
function scanContentStream(bytes: Uint8Array, onOperator: (operator: string, operands: Token[]) => void, onInlineImage: () => void): void {
  const length = bytes.length
  let operands: Token[] = []
  let inInlineImage = false
  let i = 0
  const readRegular = (): string => {
    const start = i
    while (i < length && !WHITE.has(bytes[i]) && !DELIMITER.has(bytes[i])) i++
    let text = ""
    for (let index = start; index < i; index++) text += String.fromCharCode(bytes[index])
    return text
  }
  while (i < length) {
    const byte = bytes[i]
    if (WHITE.has(byte)) {
      i++
    } else if (byte === 37) {
      while (i < length && bytes[i] !== 10 && bytes[i] !== 13) i++
    } else if (byte === 47) {
      i++
      const raw = readRegular()
      operands.push({ kind: "name", value: raw.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16))) })
    } else if (byte === 40) {
      let depth = 1
      i++
      while (i < length && depth > 0) {
        if (bytes[i] === 92) i++
        else if (bytes[i] === 40) depth++
        else if (bytes[i] === 41) depth--
        i++
      }
      operands.push({ kind: "other" })
    } else if (byte === 60) {
      if (bytes[i + 1] === 60) {
        operands.push({ kind: "dictOpen" })
        i += 2
      } else {
        while (i < length && bytes[i] !== 62) i++
        i++
        operands.push({ kind: "other" })
      }
    } else if (byte === 62) {
      if (bytes[i + 1] === 62) {
        operands.push({ kind: "dictClose" })
        i += 2
      } else {
        i++
      }
    } else if (DELIMITER.has(byte)) {
      operands.push({ kind: "other" })
      i++
    } else {
      const word = readRegular()
      if (!word) {
        i++
      } else if (NUMBER.test(word)) {
        operands.push({ kind: "number", value: Number(word) })
      } else if (word === "BI") {
        inInlineImage = true
        operands = []
      } else if (word === "ID" && inInlineImage) {
        // One white-space byte, then raw image data up to an "EI" that stands alone.
        let end = i + 1
        while (end < length - 1) {
          if (bytes[end] === 69 && bytes[end + 1] === 73 && WHITE.has(bytes[end - 1]) && (end + 2 >= length || WHITE.has(bytes[end + 2]))) break
          end++
        }
        i = Math.min(length, end + 2)
        inInlineImage = false
        operands = []
        onInlineImage()
      } else {
        if (!inInlineImage) onOperator(word, operands)
        operands = []
      }
    }
  }
}

/** One time an image is painted on a page. */
interface ImagePlacement {
  /** The image object, or a made-up key for an inline image. */
  key: string
  /** Painted inside content marked as an artifact (decoration, a header, a background). */
  artifact: boolean
  /** The page or form whose marked-content ids apply, and the id, when the image sits in tagged content. */
  owner: string
  mcid: number | null
}

interface FontUse {
  visible: boolean
  invisible: boolean
}

interface PageScan {
  placements: ImagePlacement[]
  fontUse: Map<PDFDict, FontUse>
  /** Every font and image object listed in the resources of a page or of a form drawn on one. */
  fonts: Set<PDFDict>
  imageObjects: Set<string>
  linkAnnotations: PDFRef[]
  /** Link annotations written inline, which nothing can point at. */
  inlineLinks: number
  /** False when some page content could not be decoded, so the placement and font-use lists are partial. */
  complete: boolean
}

const MAX_SCANNED_BYTES = 96 * 1024 * 1024
const MAX_FORM_DEPTH = 8

function decodeStream(stream: PDFObject | undefined): Uint8Array | null {
  try {
    if (stream instanceof PDFRawStream) return decodePDFRawStream(stream).decode()
    // Streams made in memory and not yet saved (never the case for an uploaded file) expose their bytes directly.
    const unencoded = (stream as unknown as { getUnencodedContents?: () => Uint8Array } | undefined)?.getUnencodedContents
    if (stream instanceof PDFStream && typeof unencoded === "function") return unencoded.call(stream)
  } catch {
    return null
  }
  return null
}

function scanPages(context: PDFContext, doc: PDFDocument, encrypted: boolean): PageScan {
  const scan: PageScan = {
    placements: [],
    fontUse: new Map(),
    fonts: new Set(),
    imageObjects: new Set(),
    linkAnnotations: [],
    inlineLinks: 0,
    complete: !encrypted,
  }
  let scannedBytes = 0
  let inlineImages = 0
  const inventoried = new Set<PDFDict>()
  const activeForms = new Set<string>()

  // Lists the fonts and images a resource dictionary names, following forms into their own resources.
  const inventory = (resources: PDFDict | undefined, depth = 0): void => {
    if (!resources || inventoried.has(resources) || depth > MAX_FORM_DEPTH) return
    inventoried.add(resources)
    const fonts = dictOf(context, resources.get(K.Font))
    for (const [, value] of fonts?.entries() ?? []) {
      const font = dictOf(context, value)
      if (font) scan.fonts.add(font)
    }
    const xobjects = dictOf(context, resources.get(K.XObject))
    for (const [, value] of xobjects?.entries() ?? []) {
      const target = dictOf(context, value)
      const subtype = target ? nameOf(context, target.get(K.Subtype)) : undefined
      if (subtype === "Image" && value instanceof PDFRef) scan.imageObjects.add(value.tag)
      if (subtype === "Form" && target) inventory(dictOf(context, target.get(K.Resources)), depth + 1)
    }
  }

  interface Scope {
    owner: string
    resources: PDFDict | undefined
    artifact: boolean
    mcid: number | null
    font: PDFDict | null
    renderMode: number
    depth: number
  }

  const scanContent = (bytes: Uint8Array, scope: Scope): void => {
    scannedBytes += bytes.length
    if (scannedBytes > MAX_SCANNED_BYTES) {
      scan.complete = false
      return
    }
    const marked: { artifact: boolean; mcid: number | null }[] = []
    const saved: { font: PDFDict | null; renderMode: number }[] = []
    let font = scope.font
    let renderMode = scope.renderMode
    const inArtifact = () => scope.artifact || marked.some((entry) => entry.artifact)
    const currentMcid = () => {
      for (let index = marked.length - 1; index >= 0; index--) {
        if (marked[index].mcid !== null) return marked[index].mcid
      }
      return scope.mcid
    }
    const firstName = (operands: Token[], from = 0): string | undefined => {
      for (let index = from; index < operands.length; index++) {
        const token = operands[index]
        if (token.kind === "name") return token.value
      }
      return undefined
    }
    const lastName = (operands: Token[]): string | undefined => {
      for (let index = operands.length - 1; index >= 0; index--) {
        const token = operands[index]
        if (token.kind === "name") return token.value
      }
      return undefined
    }

    scanContentStream(
      bytes,
      (operator, operands) => {
        switch (operator) {
          case "BMC":
            marked.push({ artifact: firstName(operands) === "Artifact", mcid: null })
            break
          case "BDC": {
            let mcid: number | null = null
            const inlineAt = operands.findIndex((token) => token.kind === "name" && token.value === "MCID")
            const after = inlineAt === -1 ? undefined : operands[inlineAt + 1]
            const second = operands[1]
            if (after && after.kind === "number") {
              mcid = after.value
            } else if (second && second.kind === "name") {
              // The properties are named and kept in the page's resources.
              const properties = dictOf(context, scope.resources?.get(K.Properties))
              const named = dictOf(context, properties?.get(name(second.value)))
              mcid = named ? numberOf(context, named.get(K.MCID)) ?? null : null
            }
            marked.push({ artifact: firstName(operands) === "Artifact", mcid })
            break
          }
          case "EMC":
            marked.pop()
            break
          case "q":
            saved.push({ font, renderMode })
            break
          case "Q": {
            const state = saved.pop()
            if (state) {
              font = state.font
              renderMode = state.renderMode
            }
            break
          }
          case "Tf": {
            const fontName = firstName(operands)
            const fonts = dictOf(context, scope.resources?.get(K.Font))
            font = (fontName && fonts ? dictOf(context, fonts.get(name(fontName))) : undefined) ?? null
            break
          }
          case "Tr": {
            const mode = operands[operands.length - 1]
            if (mode && mode.kind === "number") renderMode = mode.value
            break
          }
          case "Tj":
          case "TJ":
          case "'":
          case '"': {
            if (!font) break
            const use = scan.fontUse.get(font) ?? { visible: false, invisible: false }
            // Mode 3 paints nothing and mode 7 only clips: the hidden text layer of a scanned page.
            if (renderMode === 3 || renderMode === 7) use.invisible = true
            else use.visible = true
            scan.fontUse.set(font, use)
            break
          }
          case "Do": {
            const objectName = lastName(operands)
            const xobjects = dictOf(context, scope.resources?.get(K.XObject))
            const entry = objectName && xobjects ? xobjects.get(name(objectName)) : undefined
            const target = resolve(context, entry)
            if (!(target instanceof PDFStream)) break
            const subtype = nameOf(context, target.dict.get(K.Subtype))
            const ref = entry instanceof PDFRef ? entry : null
            if (subtype === "Image") {
              scan.placements.push({ key: ref ? ref.tag : `direct ${scope.owner} ${objectName}`, artifact: inArtifact(), owner: scope.owner, mcid: currentMcid() })
            } else if (subtype === "Form" && ref && scope.depth < MAX_FORM_DEPTH && !activeForms.has(ref.tag)) {
              const content = decodeStream(target)
              if (!content) {
                scan.complete = false
                break
              }
              // A form with its own StructParents numbers its marked content itself.
              const ownIds = numberOf(context, target.dict.get(K.StructParents)) !== undefined
              activeForms.add(ref.tag)
              scanContent(content, {
                owner: ownIds ? ref.tag : scope.owner,
                resources: dictOf(context, target.dict.get(K.Resources)) ?? scope.resources,
                artifact: inArtifact(),
                mcid: ownIds ? null : currentMcid(),
                font,
                renderMode,
                depth: scope.depth + 1,
              })
              activeForms.delete(ref.tag)
            }
            break
          }
          default:
            break
        }
      },
      () => {
        inlineImages += 1
        scan.placements.push({ key: `inline ${scope.owner} ${inlineImages}`, artifact: inArtifact(), owner: scope.owner, mcid: currentMcid() })
      },
    )
  }

  let pages: ReturnType<PDFDocument["getPages"]> = []
  try {
    pages = doc.getPages()
  } catch {
    scan.complete = false
  }
  for (const page of pages) {
    let resources: PDFDict | undefined
    try {
      resources = page.node.Resources()
    } catch {
      resources = undefined
    }
    inventory(resources)

    const annotations = arrayOf(context, page.node.get(K.Annots))
    for (let index = 0; index < (annotations?.size() ?? 0); index++) {
      const entry = annotations?.get(index)
      const annotation = dictOf(context, entry)
      if (!annotation || nameOf(context, annotation.get(K.Subtype)) !== "Link") continue
      if (entry instanceof PDFRef) scan.linkAnnotations.push(entry)
      else scan.inlineLinks += 1
    }

    if (!scan.complete) continue
    const contents = resolve(context, page.node.get(K.Contents))
    const streams = contents instanceof PDFArray ? contents.asArray().map((entry) => resolve(context, entry)) : contents ? [contents] : []
    const parts: Uint8Array[] = []
    let readable = true
    for (const stream of streams) {
      const decoded = decodeStream(stream)
      if (!decoded) {
        readable = false
        break
      }
      parts.push(decoded, new Uint8Array([10]))
    }
    if (!readable) {
      scan.complete = false
      continue
    }
    const content = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
    let offset = 0
    for (const part of parts) {
      content.set(part, offset)
      offset += part.length
    }
    try {
      scanContent(content, { owner: page.ref.tag, resources, artifact: false, mcid: null, font: null, renderMode: 0, depth: 0 })
    } catch {
      scan.complete = false
    }
  }
  return scan
}

// ---------------------------------------------------------------------------
// Findings
// ---------------------------------------------------------------------------

export interface ImageFindings {
  /** Images that need a text alternative: Figure elements, plus images painted outside any Figure. */
  total: number
  /** How many of them have one. */
  described: number
  figures: number
  figuresDescribed: number
  /** Images tagged as something other than a Figure, and how many of those inherit a text alternative. */
  taggedElsewhere: number
  taggedElsewhereDescribed: number
  /** Images painted with no tag and no artifact marking. */
  untagged: number
  /** Images marked as artifacts, which need no text alternative. */
  artifacts: number
  /** Images inside tagged content whose structure element could not be found. */
  unmatched: number
  /** Image objects listed in page resources, whether or not their use could be read. */
  imageObjects: number
  /** Up to three of the alternative texts found, shortened. */
  samples: string[]
  /** False when page content could not be read, so only the Figure counts are certain. */
  contentRead: boolean
}

export type UnicodeSupport = "table" | "standard" | "missing" | "unknown"

export interface FontFinding {
  name: string
  embedded: boolean
  unicode: UnicodeSupport
  /** visible, hidden (only used for an invisible text layer), unused, or unknown when page content could not be read. */
  use: "visible" | "hidden" | "unused" | "unknown"
}

export interface FormFinding {
  name: string
  labelled: boolean
}

export interface PdfStructure {
  encrypted: boolean
  hasStructTreeRoot: boolean
  markInfoMarked: boolean
  suspects: boolean
  /** Has a structure tree with at least one element in it. */
  tagged: boolean
  elementCount: number
  elementCounts: Record<string, number>
  structureTruncated: boolean
  /** The catalog's /Lang value, or "". */
  language: string
  outlineCount: number
  images: ImageFindings
  fonts: FontFinding[]
  formFields: FormFinding[]
  hasXfa: boolean
  tables: { total: number; withHeaders: number }
  links: { total: number; tagged: number }
  contentRead: boolean
}

const NUMBERED_GLYPH = /^(?:g|G|glyph|gid|cid|c|C|index|char)?\d+$/
const STANDARD_ENCODINGS = new Set(["WinAnsiEncoding", "MacRomanEncoding", "StandardEncoding", "MacExpertEncoding", "PDFDocEncoding"])

function describeFont(context: PDFContext, font: PDFDict, use: FontFinding["use"]): FontFinding {
  const subtype = nameOf(context, font.get(K.Subtype)) ?? ""
  const base = nameOf(context, font.get(K.BaseFont)) ?? nameOf(context, font.get(K.Name)) ?? "unnamed font"
  const fontName = base.replace(/^[A-Z]{6}\+/, "")
  const descendant = subtype === "Type0" ? dictOf(context, arrayOf(context, font.get(K.DescendantFonts))?.get(0)) : undefined
  const descriptor = dictOf(context, (descendant ?? font).get(K.FontDescriptor))
  const embedded = subtype === "Type3" || Boolean(descriptor && (descriptor.has(K.FontFile) || descriptor.has(K.FontFile2) || descriptor.has(K.FontFile3)))

  let unicode: UnicodeSupport
  const encoding = resolve(context, font.get(K.Encoding))
  const encodingName = encoding instanceof PDFName ? encoding.decodeText() : undefined
  // Custom glyph names such as "g37" say nothing about the character, so they cannot be mapped.
  const differences = encoding instanceof PDFDict ? arrayOf(context, encoding.get(K.Differences)) : undefined
  const opaqueGlyphNames = Boolean(
    differences?.asArray().some((entry) => {
      const glyph = entry instanceof PDFName ? entry.decodeText() : undefined
      return glyph !== undefined && NUMBERED_GLYPH.test(glyph)
    }),
  )
  if (font.has(K.ToUnicode)) {
    unicode = "table"
  } else if (subtype === "Type0") {
    // Identity-H and Identity-V carry glyph numbers only. The other named CMaps are standard character collections.
    unicode = encodingName === "Identity-H" || encodingName === "Identity-V" ? "missing" : encodingName ? "standard" : "unknown"
  } else if (subtype === "Type3") {
    unicode = differences ? (opaqueGlyphNames ? "missing" : "standard") : "unknown"
  } else if (encodingName && STANDARD_ENCODINGS.has(encodingName)) {
    unicode = "standard"
  } else if (differences) {
    unicode = opaqueGlyphNames ? "missing" : "standard"
  } else {
    // No encoding given: the font's own. Fine for a text font, unknowable for a symbolic one.
    const flags = descriptor ? numberOf(context, descriptor.get(K.Flags)) ?? 0 : 0
    const symbolic = (flags & 4) !== 0 && (flags & 32) === 0
    unicode = symbolic && descriptor ? "unknown" : "standard"
  }
  return { name: fontName, embedded, unicode, use }
}

function collectFormFields(context: PDFContext, catalog: PDFDict, objectRefs: Map<string, StructNode>): { fields: FormFinding[]; hasXfa: boolean } {
  const acroForm = dictOf(context, catalog.get(K.AcroForm))
  const fields: FormFinding[] = []
  if (!acroForm) return { fields, hasXfa: false }
  const seen = new Set<PDFDict>()
  const hidden = (widget: PDFDict) => ((numberOf(context, widget.get(K.F)) ?? 0) & (2 | 32)) !== 0

  const visit = (value: PDFObject | undefined, inherited: { type: string | undefined; tooltip: string; path: string }, depth: number): void => {
    const field = dictOf(context, value)
    if (!field || seen.has(field) || depth > 20 || fields.length >= 5_000) return
    seen.add(field)
    const partial = textOf(context, field.get(K.T))
    const path = partial ? (inherited.path ? `${inherited.path}.${partial}` : partial) : inherited.path
    const type = nameOf(context, field.get(K.FT)) ?? inherited.type
    const tooltip = textOf(context, field.get(K.TU)) || inherited.tooltip
    const kids = arrayOf(context, field.get(K.Kids))
    const kidEntries = kids ? kids.asArray() : []
    const childFields = kidEntries.filter((kid) => dictOf(context, kid)?.has(K.T))
    if (childFields.length > 0) {
      for (const kid of childFields) visit(kid, { type, tooltip, path }, depth + 1)
      return
    }
    if (!type) return
    // The field's widgets: its kids, or the field itself when the two are merged into one object.
    const widgets = kidEntries.length > 0 ? kidEntries : [value as PDFObject]
    const visible = widgets.filter((widget) => {
      const dict = dictOf(context, widget)
      return dict ? !hidden(dict) : false
    })
    if (visible.length === 0) return
    const describedInTags = visible.some((widget) => widget instanceof PDFRef && objectRefs.get(widget.tag)?.described)
    fields.push({ name: path || "unnamed field", labelled: tooltip.length > 0 || describedInTags })
  }

  const top = arrayOf(context, acroForm.get(K.Fields))
  for (const entry of top?.asArray() ?? []) visit(entry, { type: undefined, tooltip: "", path: "" }, 0)
  return { fields, hasXfa: acroForm.has(K.XFA) }
}

function countOutlineItems(context: PDFContext, catalog: PDFDict): number {
  const outlines = dictOf(context, catalog.get(K.Outlines))
  if (!outlines || !outlines.has(K.First)) return 0
  const declared = Math.abs(numberOf(context, outlines.get(K.Count)) ?? 0)
  if (declared > 0) return declared
  // Count is optional: walk the top level instead.
  let count = 0
  const seen = new Set<PDFDict>()
  let item = dictOf(context, outlines.get(K.First))
  while (item && !seen.has(item) && count < 10_000) {
    seen.add(item)
    count += 1
    item = dictOf(context, item.get(K.Next))
  }
  return count
}

/** Reads everything the structural checks need from a loaded document. Never throws on a damaged file. */
export function inspectPdfStructure(doc: PDFDocument): PdfStructure {
  const context = doc.context
  const catalog = doc.catalog as PDFDict
  const encrypted = doc.isEncrypted

  const markInfo = dictOf(context, catalog.get(K.MarkInfo))
  const flag = (dict: PDFDict | undefined, key: PDFName) => String(resolve(context, dict?.get(key)) ?? "") === "true"
  const root = dictOf(context, catalog.get(K.StructTreeRoot))
  let tree: StructureTree | null = null
  if (root) {
    try {
      tree = walkStructureTree(context, root)
    } catch {
      tree = null
    }
  }

  const scan = scanPages(context, doc, encrypted)

  // Images. Every Figure needs a text alternative. An image painted outside a Figure needs one too,
  // unless it is marked as an artifact.
  const figures = tree?.figures ?? []
  const elsewhere = new Map<number, boolean>()
  const untagged = new Set<string>()
  const artifactOnly = new Set<string>()
  const needed = new Set<string>()
  let unmatched = 0
  for (const placement of scan.placements) {
    if (placement.artifact) {
      artifactOnly.add(placement.key)
      continue
    }
    needed.add(placement.key)
    const node =
      (placement.mcid !== null ? tree?.byMarkedContent.get(`${placement.owner} ${placement.mcid}`) : undefined) ?? tree?.byObjectRef.get(placement.key)
    if (node) {
      if (node.figureId === null) elsewhere.set(node.id, node.described)
    } else if (placement.mcid !== null && tree) {
      unmatched += 1
    } else {
      untagged.add(placement.key)
    }
  }
  for (const key of needed) artifactOnly.delete(key)
  const figuresDescribed = figures.filter((figure) => figure.described).length
  const elsewhereDescribed = [...elsewhere.values()].filter(Boolean).length
  const images: ImageFindings = {
    total: figures.length + elsewhere.size + untagged.size,
    described: figuresDescribed + elsewhereDescribed,
    figures: figures.length,
    figuresDescribed,
    taggedElsewhere: elsewhere.size,
    taggedElsewhereDescribed: elsewhereDescribed,
    untagged: untagged.size,
    artifacts: artifactOnly.size,
    unmatched,
    imageObjects: scan.imageObjects.size,
    samples: tree?.altSamples ?? [],
    contentRead: scan.complete,
  }

  // Many producers write the same font once per page. Entries that agree on name, embedding and
  // mapping are one font to the reader, so they are counted once, with the strongest use seen.
  const useRank: Record<FontFinding["use"], number> = { visible: 3, unknown: 2, hidden: 1, unused: 0 }
  const distinctFonts = new Map<string, FontFinding>()
  for (const font of scan.fonts) {
    const use = scan.fontUse.get(font)
    const how: FontFinding["use"] = !scan.complete ? "unknown" : use?.visible ? "visible" : use?.invisible ? "hidden" : "unused"
    const finding = describeFont(context, font, how)
    const key = `${finding.name}|${finding.embedded}|${finding.unicode}`
    const seen = distinctFonts.get(key)
    if (!seen || useRank[finding.use] > useRank[seen.use]) distinctFonts.set(key, finding)
  }
  const fonts = [...distinctFonts.values()]

  const objectRefs = tree?.byObjectRef ?? new Map<string, StructNode>()
  let form: { fields: FormFinding[]; hasXfa: boolean } = { fields: [], hasXfa: false }
  try {
    form = collectFormFields(context, catalog, objectRefs)
  } catch {
    form = { fields: [], hasXfa: false }
  }

  const tableHeaders = tree ? [...tree.tableHeaders.values()] : []
  const taggedLinks = scan.linkAnnotations.filter((ref) => objectRefs.has(ref.tag)).length

  let outlineCount = 0
  try {
    outlineCount = countOutlineItems(context, catalog)
  } catch {
    outlineCount = 0
  }

  return {
    encrypted,
    hasStructTreeRoot: Boolean(root),
    markInfoMarked: flag(markInfo, K.Marked),
    suspects: flag(markInfo, K.Suspects),
    tagged: Boolean(tree && tree.elementCount > 0),
    elementCount: tree?.elementCount ?? 0,
    elementCounts: tree?.counts ?? {},
    structureTruncated: tree?.truncated ?? false,
    language: textOf(context, catalog.get(K.Lang)),
    outlineCount,
    images,
    fonts,
    formFields: form.fields,
    hasXfa: form.hasXfa,
    tables: { total: tableHeaders.length, withHeaders: tableHeaders.filter((count) => count > 0).length },
    links: { total: scan.linkAnnotations.length + scan.inlineLinks, tagged: taggedLinks },
    contentRead: scan.complete,
  }
}

// ---------------------------------------------------------------------------
// Checks
// ---------------------------------------------------------------------------

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

function imageCheck(structure: PdfStructure): PDFCheck {
  const { images } = structure
  const base = {
    id: "image-alt-text",
    category: "images" as const,
    name: "Image Alternative Text",
    description: "Every image that carries information needs alternative text. Decorative images must be marked as artifacts.",
    wcagCriteria: "WCAG 1.1.1 (Non-text Content)",
    severity: "critical" as const,
  }
  const samples = images.samples.length > 0 ? ` Alternative text found: ${images.samples.map((sample) => `"${sample}"`).join(", ")}.` : ""
  const artifacts = images.artifacts > 0 ? ` ${plural(images.artifacts, "image is", "images are")} marked as decoration and need none.` : ""

  if (!images.contentRead) {
    // Page content could not be read, so only the Figure elements can be counted.
    const figureCount = `${images.figuresDescribed} of ${images.figures} Figure elements have alternative text.`
    if (images.figuresDescribed < images.figures) return makeCheck({ ...base, status: "fail", details: `${figureCount}${samples}` })
    if (images.imageObjects === 0 && images.figures === 0) return makeCheck({ ...base, status: "pass", details: "No images or Figure elements found." })
    if (!structure.tagged && images.imageObjects > 0) {
      return makeCheck({
        ...base,
        status: "fail",
        details: `0 of ${plural(images.imageObjects, "image")} have alternative text: the document is not tagged, so no image can carry any.`,
      })
    }
    return makeCheck({
      ...base,
      status: "not_checked",
      details: `${figureCount} The page content could not be read${structure.encrypted ? " because the file is encrypted" : ""}, so the ${plural(images.imageObjects, "image object")} on the pages could not be matched to tags. Could not be checked.${samples}`,
    })
  }

  if (images.total === 0) {
    const none = images.artifacts > 0 ? "No images that need alternative text were found." : "No images or Figure elements found."
    if (images.unmatched > 0) {
      return makeCheck({
        ...base,
        status: "not_checked",
        details: `${plural(images.unmatched, "image is", "images are")} inside tagged content, but the matching structure element was not found. Could not be checked.`,
      })
    }
    return makeCheck({ ...base, status: "pass", details: `${none}${artifacts}` })
  }

  const count = `${images.described} of ${plural(images.total, "image")} ${images.described === 1 ? "has" : "have"} alternative text.`
  const reasons: string[] = []
  const figuresMissing = images.figures - images.figuresDescribed
  const elsewhereMissing = images.taggedElsewhere - images.taggedElsewhereDescribed
  if (figuresMissing > 0) reasons.push(`${plural(figuresMissing, "Figure element has", "Figure elements have")} no Alt entry`)
  if (elsewhereMissing > 0) reasons.push(`${plural(elsewhereMissing, "image is", "images are")} tagged as something other than a Figure, with no alternative text`)
  if (images.untagged > 0) {
    reasons.push(
      structure.tagged
        ? `${plural(images.untagged, "image is", "images are")} neither tagged nor marked as decoration`
        : `${plural(images.untagged, "image is", "images are")} untagged because the document has no tags`,
    )
  }
  if (images.described < images.total) {
    return makeCheck({ ...base, status: "fail", details: `${count} ${reasons.join("; ")}.${samples}${artifacts}` })
  }
  if (images.unmatched > 0) {
    return makeCheck({
      ...base,
      status: "not_checked",
      details: `${count} A further ${plural(images.unmatched, "image is", "images are")} inside tagged content whose structure element was not found, so the check is incomplete. Could not be checked.${samples}`,
    })
  }
  return makeCheck({
    ...base,
    status: "pass",
    details: `${count}${samples}${artifacts} Whether each description is accurate needs a person to read it.`,
  })
}

function fontChecks(structure: PdfStructure): PDFCheck[] {
  const embedBase = {
    id: "font-embedding",
    category: "text" as const,
    name: "Font Embedding",
    description: "Every font used for visible text should be embedded so the text renders the same everywhere.",
    wcagCriteria: "PDF/UA (ISO 14289-1) 7.21: fonts",
    severity: "moderate" as const,
  }
  const unicodeBase = {
    id: "unicode-mapping",
    category: "text" as const,
    name: "Unicode Character Mapping",
    description: "Every font must map its glyphs to Unicode so screen readers and copy and paste get the real characters.",
    wcagCriteria: "PDF/UA (ISO 14289-1) 7.21.7: Unicode character maps",
    severity: "moderate" as const,
  }
  const fonts = structure.fonts
  if (fonts.length === 0) {
    const none = "No fonts are used on the pages."
    return [makeCheck({ ...embedBase, status: "pass", details: none }), makeCheck({ ...unicodeBase, status: "pass", details: none })]
  }

  // Embedding matters for text that is painted. The invisible text layer of a scan is exempt.
  const painted = fonts.filter((font) => font.use === "visible" || font.use === "unknown")
  const hiddenOnly = fonts.filter((font) => font.use === "hidden").length
  const embedded = painted.filter((font) => font.embedded)
  const notEmbedded = painted.filter((font) => !font.embedded)
  const hiddenNote = hiddenOnly > 0 ? ` ${plural(hiddenOnly, "more font is", "more fonts are")} used only for invisible text and need not be embedded.` : ""
  const embedCount = `${embedded.length} of ${plural(painted.length, "font")} used for visible text ${embedded.length === 1 ? "is" : "are"} embedded.`
  let embed: PDFCheck
  if (painted.length === 0) {
    embed = makeCheck({ ...embedBase, status: "pass", details: `No font is used for visible text.${hiddenNote}` })
  } else if (notEmbedded.length === 0) {
    embed = makeCheck({ ...embedBase, status: "pass", details: `${embedCount}${hiddenNote}` })
  } else if (!structure.contentRead) {
    embed = makeCheck({
      ...embedBase,
      status: "not_checked",
      details: `${embedded.length} of ${plural(painted.length, "font")} on the pages are embedded. Not embedded: ${listNames(notEmbedded.map((font) => font.name))}. The page content could not be read, so it is not known whether those fonts paint visible text. Could not be checked.`,
    })
  } else {
    embed = makeCheck({ ...embedBase, status: "fail", details: `${embedCount} Not embedded: ${listNames(notEmbedded.map((font) => font.name))}.${hiddenNote}` })
  }

  // A Unicode mapping matters for every font that shows text, visible or not.
  const used = fonts.filter((font) => font.use !== "unused")
  const mapped = used.filter((font) => font.unicode === "table" || font.unicode === "standard")
  const missing = used.filter((font) => font.unicode === "missing")
  const unknown = used.filter((font) => font.unicode === "unknown")
  const byTable = used.filter((font) => font.unicode === "table").length
  const unicodeCount = `${mapped.length} of ${plural(used.length, "font")} in use ${mapped.length === 1 ? "maps" : "map"} to Unicode (${byTable} through a ToUnicode table, ${mapped.length - byTable} through a standard encoding).`
  let unicode: PDFCheck
  if (used.length === 0) {
    unicode = makeCheck({ ...unicodeBase, status: "pass", details: "No font is used to show text." })
  } else if (missing.length > 0) {
    unicode = makeCheck({
      ...unicodeBase,
      status: "fail",
      details: `${unicodeCount} No mapping: ${listNames(missing.map((font) => font.name))}. Text in ${missing.length === 1 ? "this font" : "these fonts"} may be read or copied as the wrong characters.`,
    })
  } else if (unknown.length > 0) {
    unicode = makeCheck({
      ...unicodeBase,
      status: "not_checked",
      details: `${unicodeCount} ${listNames(unknown.map((font) => font.name))} ${unknown.length === 1 ? "uses" : "use"} a built-in or custom encoding that cannot be judged from the file alone. Could not be checked.`,
    })
  } else {
    unicode = makeCheck({ ...unicodeBase, status: "pass", details: unicodeCount })
  }
  return [embed, unicode]
}

/**
 * The ten structural checks: tags, headings, content structure, bookmarks, image alternatives, font
 * embedding, Unicode mapping, form field names, table headers and links.
 */
export function buildStructureChecks(structure: PdfStructure, pageCount: number): PDFCheck[] {
  const checks: PDFCheck[] = []
  const counts = structure.elementCounts
  const tagged = structure.tagged

  // Tagged PDF
  const topTypes = Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([type, count]) => `${type} (${count})`)
    .join(", ")
  checks.push(
    makeCheck({
      id: "tagged-pdf",
      category: "structure",
      name: "Tagged PDF (Document Structure)",
      description: "A PDF must be tagged with structure elements so a screen reader can navigate it and read it in order.",
      wcagCriteria: "WCAG 1.3.1 (Info and Relationships), PDF/UA",
      severity: "critical",
      status: tagged ? "pass" : "fail",
      details: tagged
        ? `The document has a structure tree with ${plural(structure.elementCount, "element")}${structure.structureTruncated ? " or more" : ""}: ${topTypes}.${
            structure.markInfoMarked ? "" : " The catalog does not set MarkInfo/Marked to true, which some readers require before they use the tags."
          }${structure.suspects ? " The file flags its own tags as suspect (MarkInfo/Suspects), so they need a manual review." : ""} Whether the tags are correct and in reading order needs a manual check.`
        : structure.hasStructTreeRoot
          ? "The document has a structure tree root but no structure elements in it, so it is not tagged. Screen readers cannot navigate the content."
          : structure.markInfoMarked
            ? "The catalog claims the file is marked, but there is no structure tree, so it is not tagged."
            : "The document is not tagged. Screen readers cannot navigate the content or rely on its reading order.",
    }),
  )

  // Headings
  const headingTypes = ["H", "H1", "H2", "H3", "H4", "H5", "H6"]
  const headingCount = headingTypes.reduce((sum, type) => sum + (counts[type] || 0), 0)
  const headingList = headingTypes.filter((type) => counts[type]).map((type) => `${type}: ${counts[type]}`)
  checks.push(
    makeCheck({
      id: "heading-structure",
      category: "structure",
      name: "Heading Structure",
      description: "Headings should be tagged (H1 to H6) so people can move through the document by heading.",
      wcagCriteria: "WCAG 1.3.1 (Info and Relationships), WCAG 2.4.6 (Headings and Labels)",
      severity: "serious",
      status: headingCount > 0 ? "pass" : "fail",
      details:
        headingCount > 0
          ? `${plural(headingCount, "heading element")} found (${headingList.join(", ")}). Whether the levels follow the document's outline needs a manual check.`
          : tagged
            ? "The document is tagged but has no heading elements (H1 to H6). Screen reader users cannot navigate by heading."
            : "No headings: the document is not tagged.",
    }),
  )

  // Paragraphs and lists
  const paragraphs = counts.P || 0
  const spans = counts.Span || 0
  const lists = counts.L || 0
  const listItems = counts.LI || 0
  checks.push(
    makeCheck({
      id: "content-structure",
      category: "structure",
      name: "Content Structure (Paragraphs, Lists)",
      description: "Text should sit in structure elements such as P (paragraph) and L (list).",
      wcagCriteria: "WCAG 1.3.1 (Info and Relationships)",
      severity: "moderate",
      status: paragraphs > 0 || spans > 0 ? "pass" : "fail",
      details:
        paragraphs > 0 || spans > 0
          ? `${plural(paragraphs, "paragraph")} and ${plural(spans, "span")}${lists > 0 ? `, ${plural(lists, "list")} with ${plural(listItems, "item")}` : ""}.`
          : tagged
            ? "The document is tagged but has no paragraph (P) or span elements, so its text is not structured."
            : "No content structure: the document is not tagged.",
    }),
  )

  // Bookmarks
  const needsBookmarks = pageCount > 5
  checks.push(
    makeCheck({
      id: "bookmarks",
      category: "navigation",
      name: "Bookmarks",
      description: needsBookmarks ? "Documents longer than 5 pages should have bookmarks for navigation." : "Bookmarks help people move around longer documents.",
      wcagCriteria: "WCAG 2.4.5 (Multiple Ways)",
      severity: needsBookmarks ? "serious" : "minor",
      status: structure.outlineCount > 0 || !needsBookmarks ? "pass" : "fail",
      details:
        structure.outlineCount > 0
          ? `${plural(structure.outlineCount, "bookmark")} found.`
          : needsBookmarks
            ? `This ${pageCount}-page document has no bookmarks, so readers cannot jump between sections.`
            : "No bookmarks. The document is short enough that they are optional.",
    }),
  )

  checks.push(imageCheck(structure))
  checks.push(...fontChecks(structure))

  // Form fields
  const fields = structure.formFields
  const labelled = fields.filter((field) => field.labelled)
  const unlabelled = fields.filter((field) => !field.labelled)
  const formBase = {
    id: "form-labels",
    category: "structure" as const,
    name: "Form Field Names",
    description: "Every form field needs an accessible name, set as the field's tooltip (TU). The internal field name (T) is not announced as a label.",
    wcagCriteria: "WCAG 1.3.1 (Info and Relationships), WCAG 4.1.2 (Name, Role, Value)",
  }
  if (fields.length === 0) {
    checks.push(
      makeCheck({
        ...formBase,
        severity: "minor",
        status: structure.hasXfa ? "not_checked" : "pass",
        details: structure.hasXfa ? "The form is defined in XFA, which this tool does not read. Could not be checked." : "No form fields found.",
      }),
    )
  } else {
    checks.push(
      makeCheck({
        ...formBase,
        severity: "serious",
        status: unlabelled.length === 0 ? "pass" : "fail",
        details: `${labelled.length} of ${plural(fields.length, "form field")} ${labelled.length === 1 ? "has" : "have"} an accessible name.${
          unlabelled.length > 0 ? ` Without one: ${listNames(unlabelled.map((field) => field.name))}.` : ""
        }`,
      }),
    )
  }

  // Tables
  const tableBase = {
    id: "table-structure",
    category: "structure" as const,
    name: "Table Headers",
    description: "Every data table needs header cells tagged as TH so screen readers can announce row and column headers.",
    wcagCriteria: "WCAG 1.3.1 (Info and Relationships)",
  }
  if (!tagged) {
    checks.push(makeCheck({ ...tableBase, severity: "minor", status: "not_checked", details: "The document is not tagged, so tables cannot be told apart from other content. Could not be checked." }))
  } else if (structure.tables.total === 0) {
    checks.push(makeCheck({ ...tableBase, severity: "minor", status: "pass", details: "No tables in the tag tree." }))
  } else {
    const { total, withHeaders } = structure.tables
    checks.push(
      makeCheck({
        ...tableBase,
        severity: "serious",
        status: withHeaders === total ? "pass" : "fail",
        details: `${withHeaders} of ${plural(total, "table")} ${withHeaders === 1 ? "has" : "have"} header cells (TH).${
          withHeaders < total ? ` ${plural(total - withHeaders, "table has", "tables have")} none. A table used only for layout should not be tagged as a table.` : ""
        }`,
      }),
    )
  }

  // Links
  const linkBase = {
    id: "link-annotations",
    category: "navigation" as const,
    name: "Link Tagging",
    description: "Every link must be referenced from the tag tree so screen readers announce it as a link.",
    wcagCriteria: "WCAG 1.3.1 (Info and Relationships), WCAG 2.4.4 (Link Purpose)",
  }
  if (structure.links.total === 0) {
    checks.push(makeCheck({ ...linkBase, severity: "minor", status: "pass", details: "No links found." }))
  } else {
    const { total, tagged: taggedLinks } = structure.links
    checks.push(
      makeCheck({
        ...linkBase,
        severity: "moderate",
        status: taggedLinks === total ? "pass" : "fail",
        details: `${taggedLinks} of ${plural(total, "link")} ${taggedLinks === 1 ? "is" : "are"} referenced from the tag tree.${
          taggedLinks < total ? ` ${plural(total - taggedLinks, "link is", "links are")} not, so a screen reader may skip ${total - taggedLinks === 1 ? "it" : "them"}.` : ""
        }`,
      }),
    )
  }

  return checks
}

/** Loads a PDF and runs the structural checks. Throws when the bytes are not a readable PDF. */
export async function analyzePdfStructure(bytes: Uint8Array): Promise<{ doc: PDFDocument; pageCount: number; structure: PdfStructure; checks: PDFCheck[] }> {
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, parseSpeed: ParseSpeeds.Fastest })
  const pageCount = doc.getPageCount()
  const structure = inspectPdfStructure(doc)
  return { doc, pageCount, structure, checks: buildStructureChecks(structure, pageCount) }
}

/** The number of bytes a base64 string decodes to, without decoding it. */
export function base64ByteLength(base64: string): number {
  const length = base64.length
  if (length === 0) return 0
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0
  return Math.floor((length * 3) / 4) - padding
}
