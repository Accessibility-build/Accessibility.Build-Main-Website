import { createCipheriv, createDecipheriv, createHmac, timingSafeEqual } from 'node:crypto'

/**
 * Signed unsubscribe links.
 *
 * The token carries the address, the purpose and the day it was issued, and
 * is signed with HMAC-SHA256, so /unsubscribe and /api/unsubscribe can check
 * it without a database lookup.
 *
 * The contents are also encrypted (AES-256-GCM, key derived from the same
 * secret). The token sits in a URL, and URLs end up in browser history,
 * server logs and analytics; encrypted, none of those hold an email address.
 *
 * The same address, purpose and day always produce the same token. A retried
 * send on the same day is then a byte-identical email, which Resend's
 * idempotency check requires. The issue date has day precision for that reason.
 *
 * This module is pure (crypto only) so scripts/email/test-email.mts can run it
 * without a database or a mail provider.
 */

/** What the link unsubscribes from. Marketing covers newsletter issues, campaigns and the services intro. */
export type UnsubscribePurpose = 'marketing'

const PURPOSES: readonly UnsubscribePurpose[] = ['marketing']

/** Links keep working for a year after the email was sent. */
export const UNSUBSCRIBE_LINK_MAX_AGE_DAYS = 365

const TOKEN_VERSION = 'u1'
const MS_PER_DAY = 86_400_000
const MAX_TOKEN_LENGTH = 1024
const MAX_EMAIL_LENGTH = 254

/**
 * EMAIL_UNSUBSCRIBE_SECRET is optional. Without it the newsletter form secret
 * or the Clerk secret signs the links, the same fallback lib/newsletter/guard.ts
 * uses. Rotating whichever secret is in use invalidates links already sent.
 */
function unsubscribeSecret(): string | null {
  return (
    process.env.EMAIL_UNSUBSCRIBE_SECRET ||
    process.env.NEWSLETTER_FORM_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    null
  )
}

export function canSignUnsubscribeLinks(): boolean {
  return unsubscribeSecret() !== null
}

function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'https://accessibility.build').replace(/\/+$/, '')
}

// The prefixes keep these values from being valid for any other token made with the same secret.
function hmac(label: string, value: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(`email-unsubscribe:${label}:${value}`).digest()
}

function sign(payload: string, secret: string): string {
  return hmac('sig', payload, secret).toString('base64url')
}

const IV_BYTES = 12
const TAG_BYTES = 16

/**
 * The nonce is derived from the contents, so identical contents encrypt to
 * identical bytes and different contents never share a nonce.
 */
function seal(contents: string, secret: string): string {
  const iv = hmac('iv', contents, secret).subarray(0, IV_BYTES)
  const cipher = createCipheriv('aes-256-gcm', hmac('key', 'v1', secret), iv)
  const sealed = Buffer.concat([cipher.update(contents, 'utf8'), cipher.final()])
  return Buffer.concat([iv, sealed, cipher.getAuthTag()]).toString('base64url')
}

function open(blob: string, secret: string): string | null {
  try {
    const bytes = Buffer.from(blob, 'base64url')
    if (bytes.length <= IV_BYTES + TAG_BYTES) return null
    const decipher = createDecipheriv('aes-256-gcm', hmac('key', 'v1', secret), bytes.subarray(0, IV_BYTES))
    decipher.setAuthTag(bytes.subarray(bytes.length - TAG_BYTES))
    const sealed = bytes.subarray(IV_BYTES, bytes.length - TAG_BYTES)
    return Buffer.concat([decipher.update(sealed), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

export function normalizeEmailAddress(email: string): string {
  return email.trim().toLowerCase()
}

function looksLikeEmail(value: string): boolean {
  return value.length <= MAX_EMAIL_LENGTH && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)
}

function dayNumber(date: Date): number {
  return Math.floor(date.getTime() / MS_PER_DAY)
}

/** Returns null when the address is unusable or no signing secret is configured. */
export function createUnsubscribeToken(
  email: string,
  purpose: UnsubscribePurpose = 'marketing',
  now: Date = new Date()
): string | null {
  const secret = unsubscribeSecret()
  const address = normalizeEmailAddress(email)
  if (!secret || !looksLikeEmail(address)) return null

  const payload = `${TOKEN_VERSION}.${seal(JSON.stringify([address, purpose, dayNumber(now)]), secret)}`

  return `${payload}.${sign(payload, secret)}`
}

export type UnsubscribeTokenCheck =
  | { status: 'ok'; email: string; purpose: UnsubscribePurpose; issuedAt: Date }
  | { status: 'missing' | 'invalid' | 'expired' }

/**
 * The signature is checked before the age, so a link that was altered is
 * always "invalid" and only a genuine old link is "expired".
 */
export function verifyUnsubscribeToken(token: unknown, now: Date = new Date()): UnsubscribeTokenCheck {
  if (typeof token !== 'string' || token.length === 0) return { status: 'missing' }
  if (token.length > MAX_TOKEN_LENGTH) return { status: 'invalid' }

  const secret = unsubscribeSecret()
  if (!secret) {
    console.error('[email:unsubscribe] No signing secret is configured; unsubscribe links cannot be checked')
    return { status: 'invalid' }
  }

  const parts = token.split('.')
  if (parts.length !== 3) return { status: 'invalid' }
  const [version, blob, signature] = parts
  if (version !== TOKEN_VERSION || !blob || !signature) return { status: 'invalid' }

  const expected = Buffer.from(sign(`${version}.${blob}`, secret))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { status: 'invalid' }

  const contents = open(blob, secret)
  if (contents === null) return { status: 'invalid' }

  let fields: unknown
  try {
    fields = JSON.parse(contents)
  } catch {
    return { status: 'invalid' }
  }
  if (!Array.isArray(fields) || fields.length !== 3) return { status: 'invalid' }
  const [email, purpose, issued] = fields as unknown[]

  if (typeof email !== 'string' || email !== normalizeEmailAddress(email) || !looksLikeEmail(email)) {
    return { status: 'invalid' }
  }
  if (typeof purpose !== 'string' || !PURPOSES.includes(purpose as UnsubscribePurpose)) return { status: 'invalid' }

  const today = dayNumber(now)
  // One day of slack for clocks that disagree; anything further ahead was not issued by this server.
  if (typeof issued !== 'number' || !Number.isInteger(issued) || issued < 0 || issued > today + 1) {
    return { status: 'invalid' }
  }
  if (today - issued > UNSUBSCRIBE_LINK_MAX_AGE_DAYS) return { status: 'expired' }

  return {
    status: 'ok',
    email,
    purpose: purpose as UnsubscribePurpose,
    issuedAt: new Date(issued * MS_PER_DAY),
  }
}

export type UnsubscribeLinks = {
  token: string
  /** The page a person opens from the email footer. It asks them to confirm. */
  pageUrl: string
  /** The address mail providers POST to for one-click unsubscribe (RFC 8058). */
  oneClickUrl: string
}

export function buildUnsubscribeLinks(
  email: string,
  purpose: UnsubscribePurpose = 'marketing',
  now: Date = new Date()
): UnsubscribeLinks | null {
  const token = createUnsubscribeToken(email, purpose, now)
  if (!token) return null

  const query = `token=${encodeURIComponent(token)}`
  return {
    token,
    pageUrl: `${siteUrl()}/unsubscribe?${query}`,
    oneClickUrl: `${siteUrl()}/api/unsubscribe?${query}`,
  }
}

/** The two headers RFC 8058 needs for a mail client's own unsubscribe button. */
export function listUnsubscribeHeaders(oneClickUrl: string): Record<string, string> {
  return {
    'List-Unsubscribe': `<${oneClickUrl}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}

/** "khushwant@example.com" becomes "kh***@example.com", enough to recognise the inbox without printing it. */
export function maskEmailAddress(email: string): string {
  const at = email.lastIndexOf('@')
  if (at <= 0) return '***'
  const local = email.slice(0, at)
  const visible = local.slice(0, local.length <= 2 ? 1 : 2)
  return `${visible}***${email.slice(at)}`
}
