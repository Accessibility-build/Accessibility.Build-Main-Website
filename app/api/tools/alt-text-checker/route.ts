import { NextRequest, NextResponse } from "next/server"
import { currentUser } from "@clerk/nextjs/server"
import { parsePublicUrl } from "@/lib/public-url"
import { scrollThrough, withRenderedPage } from "@/lib/render/browser"
import { recordUrlToolRun, toolErrorResponse, urlToolRateLimit } from "@/lib/render/route"
import { getToolCreditCost, getUserCredits, refundCredits, reserveCredits, settleCredits, type CreditReservation } from "@/lib/credits"
import { completeTrialUse, releaseTrialUse, reserveTrialUse } from "@/lib/trial-usage"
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
const PER_BATCH = getToolCreditCost(TOOL)
/** The most batches one page can use. */
const MAX_BATCHES = MAX_REVIEWED / BATCH_SIZE

const rateLimit = urlToolRateLimit(15)

type Access =
  | { allowed: true; mode: "unlimited"; maxImages: number }
  | { allowed: true; mode: "trial"; reservationId: string | null; maxImages: number }
  | { allowed: true; mode: "credits"; userId: string; reservation: CreditReservation; maxImages: number }
  | { allowed: false; reason: "trial" | "credits" | "unavailable"; message: string }

type GrantedAccess = Access & { allowed: true }

/**
 * Who pays for the AI review, taken BEFORE the page is rendered or a model is called:
 * unlimited-access visitors nothing, signed-in visitors a hold on their credits, anonymous
 * visitors one of their daily free reviews. A granted access is always followed by settleAccess
 * (the review was delivered) or cancelAccess (it was not), so a review is never handed over
 * without being paid for and a failed one never costs anything.
 */
async function reserveAiAccess(request: NextRequest, url: URL): Promise<Access> {
  try {
    if (await hasServerUnlimitedAccess()) return { allowed: true, mode: "unlimited", maxImages: MAX_REVIEWED }
    const user = await currentUser()
    if (user) {
      // Hold credits for as many batches as the balance covers, up to the most one page can use,
      // so a run is never refused part-way. What the review does not use goes back when it settles.
      let balance = await getUserCredits(user.id)
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const batches = Math.min(MAX_BATCHES, PER_BATCH > 0 ? Math.floor(balance / PER_BATCH) : MAX_BATCHES)
        if (batches < 1) break
        const held = await reserveCredits({
          userId: user.id,
          tool: TOOL,
          amount: getToolCreditCost(TOOL, batches),
          metadata: { url: url.href, batchesHeld: batches },
        })
        if (held.ok) {
          return { allowed: true, mode: "credits", userId: user.id, reservation: held.reservation, maxImages: batches * BATCH_SIZE }
        }
        if (held.reason === "account_inactive") {
          return {
            allowed: false,
            reason: "credits",
            message: "Your account is inactive, so credits can't be used for the AI review. The rule checks below are complete and free.",
          }
        }
        if (held.reason !== "insufficient_credits") break
        // Credits were spent elsewhere between the read and the hold: try once more with what is left.
        balance = held.balance
      }
      return {
        allowed: false,
        reason: "credits",
        message: `The AI review costs ${PER_BATCH} credits per ${BATCH_SIZE} images and your account doesn't have enough. The rule checks below are complete and free.`,
      }
    }
    const trial = await reserveTrialUse(TOOL, { headers: request.headers })
    if (trial.allowed) return { allowed: true, mode: "trial", reservationId: trial.reservationId, maxImages: TRIAL_IMAGES }
    return {
      allowed: false,
      reason: trial.reason === "unavailable" || trial.reason === "unverified" ? "unavailable" : "trial",
      message: `${trial.message} The rule checks below are complete and free.`,
    }
  } catch (error) {
    console.error("Alt text checker access check failed:", error)
    return { allowed: false, reason: "unavailable", message: "We couldn't check your AI review allowance just now, so only the rule checks ran." }
  }
}

/**
 * Records a delivered review. Returns the credits it cost, or null when the hold was no longer
 * there to settle, in which case the review was not paid for and must not be returned.
 */
async function settleAccess(access: GrantedAccess, run: { url: string; reviewed: number; batches: number; started: number }): Promise<number | null> {
  if (access.mode === "credits") {
    try {
      const settled = await settleCredits(access.reservation, {
        success: true,
        creditsUsed: getToolCreditCost(TOOL, run.batches),
        processingTime: Date.now() - run.started,
        inputData: { url: run.url, reviewed: run.reviewed, batches: run.batches },
        outputData: { reviewed: run.reviewed, batches: run.batches },
      })
      return settled.settled ? settled.creditsUsed : null
    } catch (error) {
      // The credits left the balance when they were held, so the review is paid for; only the
      // record of it could not be written.
      console.error("Alt text checker could not settle its credit hold:", error)
      return access.reservation.amount
    }
  }
  if (access.mode === "trial") {
    const recorded = await completeTrialUse(access.reservationId, { inputData: { url: run.url, reviewed: run.reviewed } })
    if (!recorded) console.error("Alt text checker trial use was not recorded")
  }
  return 0
}

/** Gives back what was taken for a review that did not happen. Also records the failed run for signed-in users. */
async function cancelAccess(access: GrantedAccess, reason: string, run: { url: string | null; started: number; error?: unknown }): Promise<void> {
  if (access.mode === "credits") {
    await refundCredits(access.reservation, reason, {
      error: run.error ?? reason,
      inputData: run.url ? { url: run.url } : undefined,
      processingTime: Date.now() - run.started,
    })
  } else if (access.mode === "trial") {
    await releaseTrialUse(access.reservationId)
  }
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
  // What was taken for the AI review, for as long as it is neither settled nor given back.
  let held: GrantedAccess | null = null
  try {
    const body = await request.json().catch(() => ({}))
    url = await parsePublicUrl(body?.url)
    const wantsAi = body?.ai === true
    // Cache keys of images the browser already has verdicts for from earlier pages in this session.
    const known = new Set<string>(Array.isArray(body?.known) ? body.known.filter((key: unknown) => typeof key === "string").slice(0, 500) : [])
    const access = wantsAi ? await reserveAiAccess(request, url) : null
    if (access?.allowed) held = access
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
      // Shown in the visitor's credit history when the hold is given back.
      let notRun = "the AI review did not run"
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
          notRun = "the AI review did not complete"
          ai = { status: "failed", message: "The AI review didn't complete. The rule checks below are unaffected and nothing was charged." }
        } else {
          const { verdicts, batches } = result
          // Settle before the verdicts are attached: a review whose payment cannot be confirmed is not returned.
          const creditsUsed = await settleAccess(access, { url: rendered.finalUrl, reviewed: verdicts.size, batches, started })
          held = null
          if (creditsUsed === null) {
            ai = {
              status: "failed",
              message: "The AI review finished, but its payment could not be confirmed, so its results are not shown. The rule checks below are unaffected and nothing was charged.",
            }
          } else {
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

      // The review did not happen: give the credits or the free use back, and record the failed run.
      if (held) {
        const unused = held
        held = null
        await cancelAccess(unused, notRun, { url: rendered.finalUrl, started, error: ai.status === "failed" ? ai.message : undefined })
      }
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
    // The check failed after credits or a free use were taken: give them back. For a signed-in
    // visitor this also records the failed run for Admin → Tools.
    if (held) {
      const unused: GrantedAccess = held
      held = null
      await cancelAccess(unused, "the alt text check failed", { url: url ? url.href : null, started, error })
    }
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
