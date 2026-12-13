/**
 * Browser-side helpers for the tool forms: reading a reply that may not be JSON, and making the
 * key that marks two requests as the same submission.
 */

export interface ApiReply<Data = Record<string, unknown>> {
  ok: boolean
  status: number
  /** The parsed JSON body, or null when the reply was not a JSON object. */
  data: Data | null
  /** A sentence to show the person when `ok` is false. */
  error: string | null
  /** The route's machine-readable reason, such as INSUFFICIENT_CREDITS. */
  code: string | null
}

/**
 * What to say when a reply carries no usable message. The platform answers an oversized upload or a
 * timed-out function with an HTML or plain-text page, and that must never reach the person as
 * "Unexpected token <".
 */
export function describeHttpFailure(status: number, fallback = "Something went wrong. Please try again."): string {
  if (status === 413) return "That file is too large to upload. Please use a smaller file and try again."
  if (status === 401) return "Please sign in to continue."
  if (status === 429) return "Too many requests in a short time. Please wait a few minutes and try again."
  if (status === 408 || status === 504) return "That took too long and was stopped. Please try again."
  if (status >= 500) return "The service had a problem with that request. Please try again in a moment."
  return fallback
}

/** Turns a status and a raw body into an ApiReply. Pure, so it can be tested without a network. */
export function parseApiReply<Data = Record<string, unknown>>(status: number, text: string, fallback?: string): ApiReply<Data> {
  const ok = status >= 200 && status < 300
  let data: Data | null = null
  try {
    const parsed: unknown = text ? JSON.parse(text) : null
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) data = parsed as Data
  } catch {
    data = null
  }
  const fields = (data ?? {}) as { error?: unknown; message?: unknown; code?: unknown }
  const code = typeof fields.code === "string" ? fields.code : null
  if (ok) {
    return data
      ? { ok: true, status, data, error: null, code }
      : { ok: false, status, data: null, error: "The reply could not be read. Please try again.", code: null }
  }
  // The rate limiter answers { error: "Rate limit exceeded", message: "You have made 30 requests..." }.
  const preferred = status === 429 ? fields.message ?? fields.error : fields.error ?? fields.message
  const error = typeof preferred === "string" && preferred.trim() ? preferred : describeHttpFailure(status, fallback)
  return { ok: false, status, data, error, code }
}

/** Reads a fetch Response whatever its content type. Never throws on a body that is not JSON. */
export async function readApiReply<Data = Record<string, unknown>>(response: Response, fallback?: string): Promise<ApiReply<Data>> {
  let text = ""
  try {
    text = await response.text()
  } catch {
    text = ""
  }
  return parseApiReply<Data>(response.status, text, fallback)
}

/**
 * One value per press of a submit button. Sent as the x-idempotency-key header on the request and
 * on any retry or fallback request for the same submission, so the server charges for it once.
 */
export function newIdempotencyKey(): string {
  const cryptoApi = typeof globalThis !== "undefined" ? globalThis.crypto : undefined
  if (cryptoApi && typeof cryptoApi.randomUUID === "function") return cryptoApi.randomUUID()
  const random = () => Math.random().toString(36).slice(2)
  return `${Date.now().toString(36)}-${random()}${random()}`
}

/** The sign-in address that brings the person back to `path` afterwards. */
export function signInUrlFor(path: string): string {
  return `/sign-in?redirect_url=${encodeURIComponent(path)}`
}
