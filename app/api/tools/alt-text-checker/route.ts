import { NextRequest, NextResponse } from "next/server"
import { currentUser } from "@clerk/nextjs/server"
import { parsePublicUrl } from "@/lib/public-url"
import { scrollThrough, withRenderedPage } from "@/lib/render/browser"
import { recordUrlToolRun, toolErrorResponse, urlToolRateLimit } from "@/lib/render/route"
import { TOOL_CREDITS, getUserCredits, logFailedToolRun, useCredits as chargeCredits } from "@/lib/credits"
import { checkTrialLimit, recordTrialUsage } from "@/lib/trial-usage"
import { hasServerUnlimitedAccess } from "@/lib/unlimited-access-server"
import { collectImages } from "@/lib/alt-text-audit/collector"
import { auditImages, countOutcomes, rankForReview } from "@/lib/alt-text-audit/rules"
import { ALT_TEXT_MODEL, BATCH_SIZE, CAPTURE_ATTRIBUTE, MAX_REVIEWED, captureImages, reviewImages, type Capture } from "@/lib/alt-text-audit/review"
import type { AiStatus, AltTextCheckResponse, AuditedImage, CheckedImage } from "@/lib/alt-text-audit/types"

export const runtime = "nodejs"
export const maxDuration = 300

const TOOL = "alt_text_checker"
const MAX_IMAGES = 300
/** Leave room under the 300 s function limit for the response after the model calls. */
const BUDGET_MS = 280_000
/** Screenshots stop by this point so the model calls keep their full time. */
const CAPTURE_BY_MS = 150_000
const MODEL_TIMEOUT_MS = 120_000
const MIN_MODEL_MS = 20_000
/** Anonymous visitors get one batch per free review. */
const TRIAL_IMAGES = BATCH_SIZE
const PER_BATCH = TOOL_CREDITS[TOOL]

const rateLimit = urlToolRateLimit(15)

type Access =
  | { allowed: true; mode: "unlimited" | "trial"; maxImages: number }
  | { allowed: true; mode: "credits"; userId: string; maxImages: number }
  | { allowed: false; reason: "trial" | "credits" | "unavailable"; message: string }

/**
 * Who pays for the AI review: unlimited-access visitors nothing, signed-in visitors credits,
 * anonymous visitors their daily free reviews. Nothing is charged here; that happens only after
 * the model has answered. The messages are this tool's own, not the trial module's, which talks
 * about URL audits.
 */
async function checkAiAccess(): Promise<Access> {
  try {
    if (await hasServerUnlimitedAccess()) return { allowed: true, mode: "unlimited", maxImages: MAX_REVIEWED }
    const user = await currentUser()
    if (user) {
      // Review only as many batches as the balance covers, so a run is never refused part-way.
      const balance = await getUserCredits(user.id)
      const batches = Math.min(MAX_REVIEWED / BATCH_SIZE, Math.floor(balance / PER_BATCH))
      if (batches >= 1) return { allowed: true, mode: "credits", userId: user.id, maxImages: batches * BATCH_SIZE }
      return {
        allowed: false,
        reason: "credits",
        message: `The AI review costs ${PER_BATCH} credits per ${BATCH_SIZE} images and your account doesn't have enough. The rule checks below are complete and free.`,
      }
    }
    const trial = await checkTrialLimit(TOOL)
    if (trial.allowed) return { allowed: true, mode: "trial", maxImages: TRIAL_IMAGES }
    return {
      allowed: false,
      reason: "trial",
      message:
        "Free AI reviews are limited to two a day without an account, and this one wasn't available. The rule checks below are complete. Create a free account to run the AI review with credits.",
    }
  } catch (error) {
    console.error("Alt text checker access check failed:", error)
    return { allowed: false, reason: "unavailable", message: "We couldn't check your AI review allowance just now, so only the rule checks ran." }
  }
}

/** Records the use after a successful review. migration 0017 adds the enum value; until it is applied this logs and moves on. */
async function charge(access: Access & { allowed: true }, url: string, reviewed: number, batches: number): Promise<number> {
  try {
    if (access.mode === "credits") {
      const result = await chargeCredits(TOOL, { url, reviewed, batches }, { reviewed, batches }, access.userId, batches)
      return result.creditsUsed
    }
    if (access.mode === "trial") {
      const id = await recordTrialUsage(TOOL, undefined, { inputData: { url, reviewed } })
      if (!id) console.error("Alt text checker trial use was not recorded")
    }
  } catch (error) {
    console.error("Alt text checker could not record usage:", error)
  }
  return 0
}

/** Same file (ignoring query strings) in the same role: same link destination, same only-content state. */
function cacheKeyOf(image: AuditedImage): string | undefined {
  if (!image.src) return undefined
  return [image.src.split("?")[0], image.control?.href ?? "", image.onlyContent ? "only" : "", image.control && !image.onlyContent ? "in-named-control" : ""].join("|")
}

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request)
  if (limited) return limited

  const started = Date.now()
  let url: URL | null = null
  // Set once a signed-in visitor's paid AI review is under way; failed reviews are recorded for them.
  let creditUserId: string | null = null
  try {
    const body = await request.json().catch(() => ({}))
    url = await parsePublicUrl(body?.url)
    const wantsAi = body?.ai === true
    // Cache keys of images the browser already has verdicts for from earlier pages in this session.
    const known = new Set<string>(Array.isArray(body?.known) ? body.known.filter((key: unknown) => typeof key === "string").slice(0, 500) : [])
    const access = wantsAi ? await checkAiAccess() : null
    if (access?.allowed && access.mode === "credits") creditUserId = access.userId
    // Screenshots stop here so the model calls still have their full timeout inside the budget.
    const captureDeadline = started + CAPTURE_BY_MS

    const rendered = await withRenderedPage(url, { viewport: { width: 1280, height: 800 }, reducedMotion: true }, async ({ page, finalUrl, title }) => {
      await scrollThrough(page, 6000, { unlock: true })
      const collection = await page.evaluate(collectImages, { max: MAX_IMAGES, attribute: CAPTURE_ATTRIBUTE })
      const images: CheckedImage[] = auditImages(collection.images).map((image) => ({ ...image, cacheKey: cacheKeyOf(image) }))
      let captures: Capture[] = []
      let wanted = 0
      if (access?.allowed) {
        const ranked = rankForReview(images).filter((image) => { const key = cacheKeyOf(image); return !(key && known.has(key)) })
        wanted = ranked.length
        captures = await captureImages(page, ranked, { max: access.maxImages, deadline: captureDeadline })
      }
      return { finalUrl, title, collection, images, captures, wanted }
    })

    const { collection, captures } = rendered
    const images: CheckedImage[] = rendered.images
    const reusable = images.filter((image) => image.cacheKey && known.has(image.cacheKey)).length
    let ai: AiStatus = { status: "off" }

    if (access && !access.allowed) {
      ai = { status: "refused", reason: access.reason, message: access.message }
    } else if (access?.allowed) {
      const remaining = started + BUDGET_MS - Date.now()
      if (remaining < MIN_MODEL_MS || (!captures.length && Date.now() > captureDeadline)) {
        ai = { status: "failed", message: "The page took too long to load to leave time for the AI review. Nothing was charged." }
      } else if (!captures.length) {
        ai = {
          status: "failed",
          message: "None of the images could be captured for the AI review (they had not loaded, were too small, or sat in hidden carousel slides), so it didn't run and nothing was charged.",
        }
      } else {
        const signal = AbortSignal.any([AbortSignal.timeout(Math.min(MODEL_TIMEOUT_MS, remaining)), request.signal])
        const result = await reviewImages({
          captures,
          page: { url: rendered.finalUrl, title: rendered.title, lang: collection.lang },
          signal,
        })
        if (!result) {
          ai = { status: "failed", message: "The AI review didn't complete. The rule checks below are unaffected and nothing was charged." }
        } else {
          const { verdicts, batches } = result
          const byId = new Map(captures.map((capture) => [capture.image.id, capture]))
          const byKey = new Map<string, CheckedImage>()
          for (const image of images) {
            const verdict = verdicts.get(image.id)
            const capture = byId.get(image.id)
            if (!verdict || !capture) continue
            image.ai = verdict
            image.capture = `data:image/jpeg;base64,${Buffer.from(capture.jpeg).toString("base64")}`
            if (image.cacheKey) byKey.set(image.cacheKey, image)
          }
          // Other uses of a reviewed file in the same role (a logo in the header and the footer) get
          // the same verdict without another model call.
          for (const image of images) {
            if (image.ai || !image.cacheKey) continue
            const twin = byKey.get(image.cacheKey)
            if (twin?.ai) image.ai = { ...twin.ai, reused: true }
          }
          const creditsUsed = await charge(access, rendered.finalUrl, verdicts.size, batches)
          const left = Math.max(0, rendered.wanted - captures.length)
          ai = {
            status: "done",
            reviewed: verdicts.size,
            creditsUsed,
            batches,
            reused: reusable,
            notReviewed: left,
            ...(left ? { limitedBy: captures.length >= access.maxImages ? (access.mode === "trial" ? "trial" : access.maxImages >= MAX_REVIEWED ? "cap" : "credits") : "time" } : {}),
            model: ALT_TEXT_MODEL,
          }
        }
      }
    }

    if (creditUserId && ai.status === "failed") {
      await logFailedToolRun({
        userId: creditUserId,
        tool: TOOL,
        error: ai.message,
        inputData: { url: rendered.finalUrl },
        processingTime: Date.now() - started,
      })
    }

    const counts = countOutcomes(images)
    const response: AltTextCheckResponse = {
      url: rendered.finalUrl,
      title: rendered.title,
      lang: collection.lang,
      checkedAt: new Date().toISOString(),
      images,
      summary: {
        ...counts,
        total: images.length,
        totalFound: collection.totalFound,
        truncated: collection.truncated,
        hidden: collection.skipped.hidden,
        tracking: collection.skipped.tracking,
        backgroundImages: collection.backgroundImages,
      },
      ai,
    }

    recordUrlToolRun(request, {
      tool: TOOL,
      url,
      ok: true,
      durationMs: Date.now() - started,
      properties: {
        images: images.length,
        failures: counts.fail,
        needs_review: counts.review,
        ai_requested: wantsAi,
        ai_status: ai.status,
        ai_reviewed: ai.status === "done" ? ai.reviewed : 0,
      },
    })
    return NextResponse.json(response)
  } catch (error) {
    await logFailedToolRun({
      userId: creditUserId,
      tool: TOOL,
      error,
      inputData: url ? { url: url.href } : undefined,
      processingTime: Date.now() - started,
    })
    recordUrlToolRun(request, {
      tool: TOOL,
      url,
      ok: false,
      durationMs: Date.now() - started,
      error: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    })
    return toolErrorResponse(error, "The alt text check failed. Please try again.")
  }
}
