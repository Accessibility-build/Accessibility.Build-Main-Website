import "server-only"
import { generateText, tool } from "ai"
import type { Page } from "puppeteer-core"
import { z } from "zod"
import { NO_REASONING, openrouterFor } from "@/lib/assistant/model"
import { locateForCapture } from "./collector"
import { normalizeText } from "./rules"
import type { AiVerdict, AiVerdictKind, AuditedImage, ImageRole } from "./types"

// The AI review engine, shared by the Alt Text Checker (every image on a page) and the Alt Text
// Generator (one uploaded image). Images go to a vision model in batches of eight, each with its
// current alt and its context; batches run in parallel. The model decides what the image does on
// the page (informative, functional, decorative, image of text, complex), whether it needs alt text
// at all, and what the alt should be, plus a long description for charts and diagrams. A forced
// tool call returns the verdicts as validated structured data, as in lib/assistant/intent.ts
// (Claude via OpenRouter does not return reliable JSON through response_format).

// Its own client so the review's spend shows separately from Curb's on OpenRouter.
const reviewProvider = openrouterFor("Accessibility.build Alt Text Checker")

/**
 * Sonnet rather than the assistant's Haiku: it reads text inside images, charts and logos far more
 * reliably, and alt text quality is the point of the tool. About 4 US cents per batch of eight.
 * Sonnet 5.5 on OpenRouter refuses requests with reasoning switched off and refuses a forced tool
 * call while reasoning, so it runs at low effort with tool choice left to the model (it calls the
 * tool, as the prompt says). If a reply comes back without a usable tool call, the batch is retried
 * once on Sonnet 5, which accepts a forced tool call with reasoning off.
 */
export const ALT_TEXT_MODEL = process.env.ALT_TEXT_MODEL || "anthropic/claude-sonnet-5.5"
const FALLBACK_MODEL = process.env.ALT_TEXT_FALLBACK_MODEL || "anthropic/claude-sonnet-5"

export const CAPTURE_ATTRIBUTE = "data-alt-check"
/** Images per model call, and per charge. */
export const BATCH_SIZE = 8
/** Most images reviewed on one page: eight batches. */
export const MAX_REVIEWED = 64
const CONCURRENCY = 4
const LONGEST_SIDE = 768
const SHORTEST_UPSCALED = 96

export interface Capture {
  image: AuditedImage
  /** JPEG bytes, longest side at most 768 px. */
  jpeg: Uint8Array
}

/**
 * Screenshots the ranked images in order until `max` have been captured, skipping any that a
 * screenshot would misrepresent (clipped or faded carousel slides). Each image is shot on its own,
 * with the rest of the page hidden, so banners and text laid over it are not in the picture.
 */
export async function captureImages(page: Page, ranked: AuditedImage[], { max = MAX_REVIEWED, deadline }: { max?: number; deadline: number }): Promise<Capture[]> {
  const captures: Capture[] = []
  if (!ranked.length) return captures

  // Straight to CDP rather than elementHandle.screenshot or page.screenshot: both drop the clip's
  // scale when the clip is inside the viewport, and scale is what keeps the longest side at 768 px.
  const session = await page.createCDPSession()
  try {
    for (const image of ranked.slice(0, max * 2)) {
      if (captures.length >= max || Date.now() > deadline) break
      try {
        const box = await page.evaluate(locateForCapture, { attribute: CAPTURE_ATTRIBUTE, id: image.id })
        if ("skip" in box) continue
        const longest = Math.max(box.width, box.height)
        const scale = longest > LONGEST_SIDE ? LONGEST_SIDE / longest : longest < SHORTEST_UPSCALED ? Math.min(4, SHORTEST_UPSCALED / longest) : 1
        const shot = await withTimeout(
          session.send("Page.captureScreenshot", { format: "jpeg", quality: 70, clip: { ...box, scale }, captureBeyondViewport: false }),
          5_000,
        )
        if (shot?.data) captures.push({ image, jpeg: new Uint8Array(Buffer.from(shot.data, "base64")) })
      } catch {
        // A failed capture just means this image is not reviewed.
      }
    }
  } finally {
    await session.detach().catch(() => {})
  }
  return captures
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))])
}

const VERDICTS = ["accurate", "incomplete", "inaccurate", "should_be_decorative", "decorative_and_fine", "needs_alt"] as const
const ROLES = ["informative", "functional", "decorative", "text", "complex"] as const

const ReviewSchema = z.object({
  verdicts: z
    .array(
      z.object({
        image: z.number().int().describe("The image number from the prompt."),
        verdict: z
          .enum(VERDICTS)
          .describe(
            "accurate: the current alt conveys what the image contributes here. incomplete: on the right lines but misses something that matters, such as text in the image or a linked image's destination. inaccurate: describes something else, or is a file name, placeholder or misleading. should_be_decorative: has alt text, but the image is pure decoration (a pattern, divider, background flourish, mood texture) or the alt repeats text right next to it almost word for word, so alt=\"\" is better. Not for a photo whose alt describes who or what it shows, and never for the only content of a link or button. decorative_and_fine: alt is empty and the image is decoration or duplicates adjacent text. needs_alt: alt is missing or empty but the image carries information or is the only content of a link or button.",
          ),
        role: z
          .enum(ROLES)
          .describe(
            "What the image does here. informative: shows something the page needs. functional: the only content of a link or button. decorative: adds nothing a listener would miss, or repeats adjacent text. text: an image of text such as a logo or banner. complex: a chart, graph, diagram, map or infographic with more detail than a short alt can carry.",
          ),
        reason: z.string().describe("One plain sentence, under 160 characters, saying why."),
        suggestedAlt: z
          .string()
          .describe("The alt text you recommend. Empty string when the image should be decorative. Repeat the current alt when it is already accurate."),
        longDescription: z
          .string()
          .describe(
            "Only for role complex: the data, trend or relationships the image shows, in plain sentences, under 600 characters, written to sit in the page text or a linked description. Empty string for every other role.",
          ),
      }),
    )
    .describe("One entry per image, in order."),
})

const SYSTEM = `You review the alt text of images on a web page for an accessibility checker. For each numbered image you get a screenshot of the image as it appears on the page, its current text alternative, the link or button it sits in (if any) and nearby text. Judge the current alt text in that context, then suggest the alt text the page should use.

Each screenshot shows only the image: the rest of the page, including any text laid over the image, is hidden, and grey areas are transparent parts of the image. Text you can see in a screenshot is part of the image itself.

Good alt text depends on what the image is doing:
- Informative image: say what it shows that matters here, in a short phrase or sentence, usually under 125 characters. Leave out details that do not matter in this context.
- Functional image (the only content of a link or button): say where the link goes or what the button does, for example "Acme home page" or "Search", not what the picture looks like.
- Decorative image, or one whose alt would repeat text right next to it (a caption, the link's own text): alt="" so screen readers skip it. A photo that shows something the surrounding text does not say (who or what is pictured, a place, a product) is informative even beside a headline, so judge whether its alt describes it; choose should_be_decorative only for pure decoration or alt that repeats nearby text almost word for word.
- Image inside a link or button that already has its own text: that text names the control, even when it is visually hidden. Use alt="" unless the image shows something the text does not, and never repeat the text in the alt.
- Image of text (a logo, a banner, a button graphic): include the words shown when they matter.
- Complex image (a chart, a diagram, a map, an infographic): alt is a short summary of the point it makes, and longDescription carries the detail (the values, trend or relationships) unless the nearby text or existing description already gives it, in which case say so in the reason and leave longDescription empty.

Rules for suggestions:
- Never start with "image of", "picture of", "graphic of" or "photo of", and never say that it is a link or a button.
- Write in the page's language.
- Do not invent details you cannot see in the screenshot or read in the context, such as names of people or places.
- If a screenshot is blank, cut off or clearly not the image described, say so in the reason and judge from the context, choosing "incomplete" when you cannot tell.

Call the record_verdicts tool once, with a verdict for every image.`

/** System prompt for one image a person uploads, where the "current alt" is usually empty. */
const SINGLE_SYSTEM = `${SYSTEM.replace("You review the alt text of images on a web page for an accessibility checker. For each numbered image you get a screenshot of the image as it appears on the page, its current text alternative, the link or button it sits in (if any) and nearby text. Judge the current alt text in that context, then suggest the alt text the page should use.", "You write alt text for an image a person uploads, using whatever context they give about where it will appear. Decide what the image does there, whether it needs alt text at all, and what the alt should be. Judge any existing alt they supply.").replace("Each screenshot shows only the image: the rest of the page, including any text laid over the image, is hidden, and grey areas are transparent parts of the image. Text you can see in a screenshot is part of the image itself.\n\n", "")}`

function quote(text: string | null | undefined, limit = 240): string {
  const value = (text || "").replace(/\s+/g, " ").trim()
  return value.length > limit ? `"${value.slice(0, limit - 1)}…"` : `"${value}"`
}

function describe(image: AuditedImage, index: number): string {
  const lines = [`Image ${index}`]
  if (image.kind === "svg" || image.kind === "role-img") {
    lines.push(`Element: ${image.kind === "svg" ? "inline svg" : `<${image.tag} role="img">`}`)
    lines.push(`Current name: ${image.ariaHidden ? "hidden with aria-hidden" : image.name ? quote(image.name) : "none"}`)
  } else {
    lines.push(`Element: ${image.kind === "input-image" ? '<input type="image"> (an image button)' : "<img>"}`)
    lines.push(
      `Current alt: ${
        image.ariaHidden
          ? "hidden with aria-hidden"
          : image.altState === "missing"
            ? `missing (no alt attribute)${image.name ? `; the ${image.nameSource} is ${quote(image.name)}` : ""}`
            : image.altState === "empty"
              ? 'empty (alt=""), marked as decorative'
              : quote(image.alt)
      }`,
    )
  }
  const control = image.control
  if (control && !control.self) {
    const destination = control.href ? ` to ${control.href}` : ""
    lines.push(
      image.onlyContent
        ? `Inside a ${control.kind}${destination}. The image is the only content of the ${control.kind}, so its alt is the ${control.kind}'s name and it can never be decorative.`
        : `Inside a ${control.kind}${destination} that already has its own text, ${quote(control.label || control.text || control.title)}, which names it. Any alt on this image is read as well.`,
    )
  } else if (control?.self && control.href) {
    lines.push(`It is an image map link to ${control.href}.`)
  }
  if (image.caption) lines.push(`Figure caption: ${quote(image.caption)}`)
  if (image.describedBy) lines.push(`Existing description (aria-describedby): ${quote(image.describedBy, 400)}`)
  if (image.heading) lines.push(`Nearest heading before it: ${quote(image.heading, 120)}`)
  if (image.nearbyText) lines.push(`Nearby text: ${quote(image.nearbyText, 400)}`)
  lines.push(`Shown at ${image.width} by ${image.height} pixels.`)
  return lines.join("\n")
}

function tidy(text: string, limit: number): string {
  const value = text.replace(/\s+/g, " ").trim()
  return value.length > limit ? `${value.slice(0, limit - 1)}…` : value
}

/** Strips quotes and a leading "image of", which the prompt asks for but models still write. */
function tidyAlt(text: string): string {
  const value = tidy(text, 250)
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .replace(/^(?:an? |the )?(?:image|picture|graphic|photo|photograph) of\s+/i, "")
    .trim()
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/**
 * Keeps a verdict consistent with facts the rules already know, since the model sometimes slips:
 * the only content of a link or button can never be decorative, and the two decorative verdicts
 * depend on whether there is alt text now.
 */
type Entry = { verdict: AiVerdictKind; role: ImageRole; reason: string; suggestedAlt: string; longDescription: string }

/** Adds the role and, for complex images only, the long description. */
function withExtras(entry: Entry, verdict: AiVerdict): AiVerdict {
  const decorative = verdict.verdict === "should_be_decorative" || verdict.verdict === "decorative_and_fine"
  const role: ImageRole = decorative ? "decorative" : entry.role === "decorative" ? "informative" : entry.role
  const longDescription = role === "complex" ? tidy(entry.longDescription || "", 700) : ""
  return { ...verdict, role, ...(longDescription ? { longDescription } : {}) }
}

function settle(image: AuditedImage, entry: Entry): AiVerdict {
  return withExtras(entry, settleVerdict(image, entry))
}

function settleVerdict(image: AuditedImage, entry: Entry): AiVerdict {
  let verdict = entry.verdict
  let reason = tidy(entry.reason, 240)
  const decorative = verdict === "should_be_decorative" || verdict === "decorative_and_fine"
  if (decorative && (image.onlyContent || image.control?.self)) {
    verdict = image.name ? "incomplete" : "needs_alt"
    reason = `It is the only content of its ${image.control?.kind ?? "control"}, so it cannot be decorative: its alt is the ${image.control?.kind ?? "control"}'s name.`
    return { verdict, reason, suggestedAlt: tidyAlt(entry.suggestedAlt) }
  }
  if (verdict === "decorative_and_fine" && image.name) verdict = "should_be_decorative"
  if (verdict === "accurate" && !image.name && image.altState === "empty") verdict = "decorative_and_fine"
  // "Incomplete" with the current alt as the suggestion gives nobody anything to change.
  const suggestion = tidyAlt(entry.suggestedAlt)
  if ((verdict === "incomplete" || verdict === "inaccurate") && image.name && normalizeText(suggestion) === normalizeText(image.name)) verdict = "accurate"
  // "Inaccurate" with an empty suggestion means the model wants alt="".
  if ((verdict === "incomplete" || verdict === "inaccurate") && image.name && !suggestion) verdict = "should_be_decorative"
  if (verdict === "should_be_decorative" && image.altState === "empty" && !image.name) verdict = "decorative_and_fine"
  if (verdict === "should_be_decorative" || verdict === "decorative_and_fine") return { verdict, reason, suggestedAlt: "" }
  return { verdict, reason, suggestedAlt: suggestion || (verdict === "accurate" ? image.name : "") }
}

type Content = ({ type: "text"; text: string } | { type: "image"; image: Uint8Array; mediaType: string })[]

/** One vision call. Returns the parsed entries, or null if the model failed or returned nothing usable. */
async function callModel(system: string, content: Content, count: number, signal?: AbortSignal): Promise<Entry[] | null> {
  const tools = { record_verdicts: tool({ description: "Record a verdict and suggested alt text for every image.", inputSchema: ReviewSchema }) }
  const attempts = [
    // Primary: reasoning at low effort, tool choice left to the model.
    () =>
      generateText({
        model: reviewProvider.chatModel(ALT_TEXT_MODEL),
        system,
        messages: [{ role: "user", content }],
        tools,
        toolChoice: "auto",
        maxOutputTokens: 1200 + count * 450,
        providerOptions: { openrouter: { reasoning: { effort: "low" } } },
        abortSignal: signal,
      }),
    // Fallback: forced tool call with reasoning off.
    () =>
      generateText({
        model: reviewProvider.chatModel(FALLBACK_MODEL),
        system,
        messages: [{ role: "user", content }],
        tools,
        toolChoice: { type: "tool", toolName: "record_verdicts" },
        temperature: 0,
        maxOutputTokens: 400 + count * 450,
        providerOptions: NO_REASONING,
        abortSignal: signal,
      }),
  ]
  for (const [index, attempt] of attempts.entries()) {
    if (signal?.aborted) break
    try {
      const result = await attempt()
      const parsed = ReviewSchema.safeParse(result.toolCalls[0]?.input)
      if (parsed.success && parsed.data.verdicts.length) return parsed.data.verdicts.map((entry) => ({ ...entry }) as Entry & { image: number })
      console.error(`Alt text review attempt ${index + 1} returned an unusable result:`, parsed.success ? "no verdicts" : parsed.error.issues.slice(0, 3))
    } catch (error) {
      if (signal?.aborted) {
        console.error("Alt text review timed out")
        break
      }
      console.error(`Alt text review attempt ${index + 1} failed:`, error instanceof Error ? error.message : error)
    }
  }
  return null
}

async function reviewBatch(captures: Capture[], page: { url: string; title: string; lang: string }, signal?: AbortSignal): Promise<Map<number, AiVerdict> | null> {
  const content: Content = [
    {
      type: "text",
      text: `Page: ${quote(page.title, 160)} at ${page.url}${page.lang ? `, language ${page.lang}` : ""}.\n${captures.length} image${captures.length === 1 ? "" : "s"} follow.`,
    },
  ]
  captures.forEach((capture, index) => {
    content.push({ type: "text", text: describe(capture.image, index + 1) })
    content.push({ type: "image", image: capture.jpeg, mediaType: "image/jpeg" })
  })
  const entries = (await callModel(SYSTEM, content, captures.length, signal)) as (Entry & { image: number })[] | null
  if (!entries) return null
  const verdicts = new Map<number, AiVerdict>()
  for (const entry of entries) {
    const capture = captures[entry.image - 1]
    if (!capture || verdicts.has(capture.image.id)) continue
    verdicts.set(capture.image.id, settle(capture.image, entry))
  }
  return verdicts.size ? verdicts : null
}

/**
 * Reviews the captures in batches of eight, four batches at a time. Returns the verdicts keyed by
 * image id and the number of batches that succeeded (what the visitor is charged for), or null
 * when no batch succeeded.
 */
export async function reviewImages({
  captures,
  page,
  signal,
}: {
  captures: Capture[]
  page: { url: string; title: string; lang: string }
  signal?: AbortSignal
}): Promise<{ verdicts: Map<number, AiVerdict>; batches: number } | null> {
  if (!captures.length) return null
  const batches: Capture[][] = []
  for (let i = 0; i < captures.length; i += BATCH_SIZE) batches.push(captures.slice(i, i + BATCH_SIZE))
  const verdicts = new Map<number, AiVerdict>()
  let succeeded = 0
  let next = 0
  const worker = async () => {
    while (next < batches.length && !signal?.aborted) {
      const batch = batches[next++]
      const result = await reviewBatch(batch, page, signal)
      if (!result) continue
      succeeded++
      for (const [id, verdict] of result) verdicts.set(id, verdict)
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker))
  return succeeded ? { verdicts, batches: succeeded } : null
}

/** Context a person gives the generator about where one image will appear. */
export interface SingleImageContext {
  /** Alt text the image has now, if any. */
  currentAlt?: string
  /** Text around the image on the page: the paragraph, caption or heading. */
  surroundingText?: string
  /** Where a link or button around the image goes or what it does, when the image is its only content. */
  linkPurpose?: string
  /** True when the image is the only content of a link or button. */
  onlyContentOfControl?: boolean
  /** Extra instructions: language, style and length preferences. */
  instructions?: string
  pageLanguage?: string
}

/**
 * The generator's entry point: one image with the context a person supplies, through the same
 * model, prompt rules and verdicts as the page review. Returns null if the model failed.
 */
export async function reviewSingleImage({
  image,
  mediaType,
  context,
  signal,
}: {
  image: Uint8Array
  mediaType: string
  context: SingleImageContext
  signal?: AbortSignal
}): Promise<AiVerdict | null> {
  const lines = ["Image 1"]
  lines.push(`Current alt: ${context.currentAlt ? quote(context.currentAlt) : "none yet"}`)
  if (context.onlyContentOfControl) {
    lines.push(
      `It is the only content of a link or button${context.linkPurpose ? `, which ${quote(context.linkPurpose, 200)}` : ""}, so its alt is the control's name and it can never be decorative.`,
    )
  } else if (context.linkPurpose) {
    lines.push(`It sits in a link or button: ${quote(context.linkPurpose, 200)}.`)
  }
  if (context.surroundingText) lines.push(`Text around it on the page: ${quote(context.surroundingText, 800)}`)
  if (!context.surroundingText && !context.linkPurpose) lines.push("No context was given about where it appears; assume it is informative unless it is plainly decorative.")
  const content: Content = [
    { type: "text", text: `${context.pageLanguage ? `Page language: ${context.pageLanguage}.\n` : ""}${lines.join("\n")}` },
    { type: "image", image, mediaType },
  ]
  const system = context.instructions ? `${SINGLE_SYSTEM}\n\nThe person also asked for the following, which applies to suggestedAlt and longDescription:\n${context.instructions}` : SINGLE_SYSTEM
  const entries = (await callModel(system, content, 1, signal)) as (Entry & { image: number })[] | null
  const entry = entries?.[0]
  if (!entry) return null
  const pseudo = {
    name: context.currentAlt || "",
    altState: context.currentAlt ? "present" : "missing",
    onlyContent: Boolean(context.onlyContentOfControl),
    control: context.onlyContentOfControl ? { kind: "link", self: false, href: null, label: "", text: "", title: "" } : null,
  } as unknown as AuditedImage
  return settle(pseudo, entry)
}
