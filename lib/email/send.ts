import { createHash } from 'node:crypto'
import { after } from 'next/server'
import { getEmailFromAddress, getResendClient } from './resend'
import type { EmailSendResult } from './types'

const LOG_PREFIX = '[email:send]'

/** Placeholder addresses the Clerk bootstrap writes when Clerk gave no email. Never mail them. */
export const SYNTHETIC_EMAIL_DOMAIN = '@users.accessibility.build'

export function isSyntheticEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(SYNTHETIC_EMAIL_DOMAIN)
}

/** A short, stable stand-in for an address, so idempotency keys stay under Resend's 256 characters and carry no address. */
export function emailKeyPart(email: string): string {
  return createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 24)
}

/** The same idea for any other text that feeds a key. */
export function textKeyPart(...parts: string[]): string {
  return createHash('sha256').update(parts.join('\u0000')).digest('hex').slice(0, 24)
}

/**
 * Keeps a send alive after the response has gone out.
 *
 * A serverless function can be frozen the moment it responds, which used to
 * cut off emails that were started but not awaited. Inside a request this
 * hands the promise to Next's after(), so the platform waits for it. Outside
 * a request (a script or a test) after() throws and the caller's own await is
 * what keeps the process running.
 */
export function keepAlive<T>(promise: Promise<T>): Promise<T> {
  try {
    after(promise)
  } catch {
    // Not in a request scope.
  }
  return promise
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Problems with the account or the service, not with one recipient. A batch should stop on these. */
const SERVICE_ERROR_CODES = new Set([
  'daily_quota_exceeded',
  'monthly_quota_exceeded',
  'rate_limit_exceeded',
  'missing_api_key',
  'invalid_api_key',
  'restricted_api_key',
  'invalid_from_address',
  'invalid_access',
  'application_error',
  'internal_server_error',
  'email_disabled',
  'marketing_disabled',
  'unsubscribe_unavailable',
  'suppression_check_failed',
  'unexpected_error',
  'network_error',
])

export function isServiceLevelEmailError(result: EmailSendResult): boolean {
  return !result.success && !result.skipped && SERVICE_ERROR_CODES.has(result.errorCode ?? '')
}

function isWorthRetrying(error: { name?: string; statusCode?: number | null; message?: string }): boolean {
  // A used-up quota also answers 429, and waiting a few seconds will not refill it.
  if (error.name === 'daily_quota_exceeded' || error.name === 'monthly_quota_exceeded') return false
  if (error.name === 'rate_limit_exceeded' || error.name === 'concurrent_idempotent_requests') return true
  if (error.name === 'application_error' || error.name === 'internal_server_error') return true
  if (error.statusCode === 429) return true
  return typeof error.statusCode === 'number' && error.statusCode >= 500
}

export type DeliverEmailParams = {
  to: string
  subject: string
  /** At least one of html and text is required. */
  html?: string
  text?: string
  replyTo?: string
  headers?: Record<string, string>
  /**
   * Sent as Resend's Idempotency-Key. Resend remembers a key for 24 hours and
   * returns the first result instead of sending again, so a retry (ours, a
   * webhook redelivery, a resumed campaign batch) cannot deliver twice. The
   * email must be byte-identical for the same key or Resend rejects it.
   */
  idempotencyKey: string
  emailType: string
  /** Total tries, including the first. Rate limits and server errors are retried; everything else is not. */
  maxAttempts?: number
}

/** Sends one email through Resend. Never throws. */
export async function deliverEmail(params: DeliverEmailParams): Promise<EmailSendResult> {
  const startMs = Date.now()
  const maxAttempts = Math.max(1, params.maxAttempts ?? 3)
  const idempotencyKey = params.idempotencyKey.slice(0, 256)

  if (!params.html && !params.text) {
    return { success: false, error: 'Email has no content', errorCode: 'validation_error' }
  }

  console.log(`${LOG_PREFIX} ▶ ${params.emailType}`, JSON.stringify({ to: params.to, idempotencyKey }))

  let last: EmailSendResult = { success: false, error: 'Email was not sent', errorCode: 'network_error' }

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let retry = false

    try {
      const content = params.html
        ? { html: params.html, ...(params.text ? { text: params.text } : {}) }
        : { text: params.text ?? '' }

      const { data, error } = await getResendClient().emails.send(
        {
          from: getEmailFromAddress(),
          to: [params.to],
          subject: params.subject,
          ...content,
          ...(params.replyTo ? { replyTo: params.replyTo } : {}),
          headers: {
            // Stops Gmail threading unrelated messages that share a subject.
            'X-Entity-Ref-ID': idempotencyKey,
            ...(params.headers ?? {}),
          },
        },
        { idempotencyKey }
      )

      if (!error) {
        console.log(`${LOG_PREFIX} ✓ ${params.emailType}`, JSON.stringify({
          durationMs: Date.now() - startMs,
          attempt,
          resendId: data?.id,
          idempotencyKey,
        }))
        return { success: true, resendId: data?.id }
      }

      last = { success: false, error: error.message, errorCode: error.name }
      retry = isWorthRetrying(error)
      console.error(`${LOG_PREFIX} ✗ API_ERROR ${params.emailType}`, JSON.stringify({
        durationMs: Date.now() - startMs,
        attempt,
        willRetry: retry && attempt < maxAttempts,
        error: error.message,
        errorCode: error.name,
        idempotencyKey,
      }))
    } catch (thrown) {
      const message = thrown instanceof Error ? thrown.message : String(thrown)
      // A missing key or from address throws here; trying again would not help.
      const configuration = /is not configured/.test(message)
      last = {
        success: false,
        error: message,
        errorCode: configuration ? 'missing_api_key' : 'network_error',
      }
      retry = !configuration
      console.error(`${LOG_PREFIX} ✗ SEND_FAILED ${params.emailType}`, JSON.stringify({
        durationMs: Date.now() - startMs,
        attempt,
        willRetry: retry && attempt < maxAttempts,
        error: message,
        idempotencyKey,
      }))
    }

    if (!retry || attempt === maxAttempts) break
    await sleep(1000 * attempt)
  }

  return last
}
