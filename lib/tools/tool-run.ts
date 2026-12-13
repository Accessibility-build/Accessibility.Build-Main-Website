import { NextResponse } from "next/server"
import { getUserCredits, refundCredits, reserveCredits, settleCredits } from "@/lib/credits"
import { completeTrialUse, releaseTrialUse, reserveTrialUse } from "@/lib/trial-usage"
import { MODEL_TIMEOUT_MS } from "./ai-tool-limits"
import { createToolRunner, type ToolRefusal } from "./tool-run-core"

export { PRICING_URL, ToolRefusalError, readIdempotencyKey } from "./tool-run-core"
export type { ToolRefusal, ToolRun, ToolRunReceipt, ToolRunStart, TrialReceipt } from "./tool-run-core"

/**
 * Reserves credits (signed-in) or a free use (guest) for one run of an AI tool. See tool-run-core.ts
 * for the contract: call it before any model call, then run.finish or run.cancel exactly once.
 */
export const startToolRun = createToolRunner({
  reserveCredits: (input) => reserveCredits(input),
  settleCredits: (reservation, outcome) => settleCredits(reservation, outcome),
  refundCredits: (reservation, reason, details) => refundCredits(reservation, reason, details),
  getUserCredits: (userId) => getUserCredits(userId),
  reserveTrialUse: (tool, options) => reserveTrialUse(tool, options),
  completeTrialUse: (reservationId, data) => completeTrialUse(reservationId, data),
  releaseTrialUse: (reservationId) => releaseTrialUse(reservationId),
})

const NO_STORE = { "Cache-Control": "no-store" }

/** A JSON error reply. Tool routes never answer an error with anything but JSON. */
export function jsonError(status: number, error: string, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error, ...extra }, { status, headers: NO_STORE })
}

export function refusalResponse(refusal: ToolRefusal) {
  return NextResponse.json(refusal.body, { status: refusal.status, headers: NO_STORE })
}

export type JsonBody = { ok: true; body: unknown } | { ok: false; response: NextResponse }

/**
 * Reads a JSON request body no larger than `maxBytes`. The declared length is checked first so an
 * oversized body is refused without being read, and the text is measured again once it has arrived.
 */
export async function readJsonBody(
  request: Request,
  maxBytes = 256 * 1024,
  tooLargeMessage = "That request is too large. Please send less and try again.",
): Promise<JsonBody> {
  const tooLarge = () => jsonError(413, tooLargeMessage, { code: "REQUEST_TOO_LARGE" })
  const declared = Number(request.headers.get("content-length") || 0)
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, response: tooLarge() }
  let text: string
  try {
    text = await request.text()
  } catch {
    return { ok: false, response: jsonError(400, "That request could not be read. Please try again.") }
  }
  if (text.length > maxBytes) return { ok: false, response: tooLarge() }
  try {
    return { ok: true, body: JSON.parse(text) as unknown }
  } catch {
    return { ok: false, response: jsonError(400, "That request could not be read. Please try again.") }
  }
}

/**
 * The signal for one model call: it aborts when the time allowed since the request started runs
 * out, or when the visitor disconnects. Retries cannot outlive it.
 */
export function modelSignal(request: { signal: AbortSignal }, startedAt: number, extra?: AbortSignal): AbortSignal {
  const left = Math.max(1_000, MODEL_TIMEOUT_MS - (Date.now() - startedAt))
  const signals = [AbortSignal.timeout(left), request.signal]
  if (extra) signals.push(extra)
  return AbortSignal.any(signals)
}

/** True when a failure was the deadline or the visitor leaving, rather than the model. */
export function isAbort(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  return error.name === "AbortError" || error.name === "TimeoutError" || error.name === "APIUserAbortError" || /aborted|timed out/i.test(error.message)
}
