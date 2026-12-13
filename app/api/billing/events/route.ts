import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import {
  logBillingFunnelEvent,
  normalizeBillingFunnelEventInput,
} from '@/lib/billing/events'
import { createRateLimit } from '@/lib/rate-limit'

// This endpoint is public (the pricing and checkout buttons report clicks before sign-in) and every
// accepted call writes a row, so it is rate limited and takes only small, flat payloads. A normal
// checkout sends a handful of events.
const eventsRateLimit = createRateLimit({
  max: 60,
  windowMs: 10 * 60 * 1000,
  message: 'Too many billing events. Please try again in a few minutes.',
})

const MAX_BODY_BYTES = 4096
const MAX_ERROR_MESSAGE_LENGTH = 300
const MAX_METADATA_KEYS = 12
const MAX_METADATA_KEY_LENGTH = 48
const MAX_METADATA_VALUE_LENGTH = 200
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PROVIDERS = new Set(['dodo', 'stripe', 'razorpay'])

const tooLarge = () => NextResponse.json({ error: 'Request body too large' }, { status: 413 })

function text(value: unknown, maxLength: number) {
  return typeof value === 'string' ? value.slice(0, maxLength) : undefined
}

/** Browser metadata is kept flat and short: a few named strings, numbers or booleans. */
function sanitizeMetadata(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined
  }

  const out: Record<string, string | number | boolean | null> = {}
  for (const [key, entry] of Object.entries(value).slice(0, MAX_METADATA_KEYS)) {
    const name = key.slice(0, MAX_METADATA_KEY_LENGTH)
    if (typeof entry === 'string') {
      out[name] = entry.slice(0, MAX_METADATA_VALUE_LENGTH)
    } else if (typeof entry === 'boolean' || entry === null || (typeof entry === 'number' && Number.isFinite(entry))) {
      out[name] = entry
    }
  }

  return Object.keys(out).length > 0 ? out : undefined
}

function sanitizeSourcePath(value: unknown) {
  if (typeof value !== 'string') {
    return 'unknown'
  }

  const trimmed = value.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return 'unknown'
  }

  return trimmed.slice(0, 128)
}

export async function POST(request: NextRequest) {
  const limited = await eventsRateLimit(request)
  if (limited) return limited

  const declaredLength = Number(request.headers.get('content-length'))
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) return tooLarge()
  const raw = await request.text().catch(() => '')
  if (Buffer.byteLength(raw, 'utf8') > MAX_BODY_BYTES) return tooLarge()

  let body: Record<string, unknown> | null = null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>
  } catch {
    // Handled below with every other unusable body.
  }

  if (!body) {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 })
  }

  const { userId } = await auth()
  const sourcePath = sanitizeSourcePath(body.sourcePath)
  const orderId = text(body.orderId, 64)
  const paymentProvider = text(body.paymentProvider, 32)

  const normalized = normalizeBillingFunnelEventInput({
    // Webhook events are written by the server only, never accepted from a browser.
    eventType: typeof body.eventType === 'string' && body.eventType.startsWith('webhook_') ? undefined : body.eventType,
    eventSource: `client:${sourcePath}`,
    userId: userId || undefined,
    orderId: orderId && UUID.test(orderId) ? orderId : undefined,
    paymentProvider: paymentProvider && PROVIDERS.has(paymentProvider) ? paymentProvider : undefined,
    catalogKey: body.catalogKey,
    currency: body.currency,
    providerOrderId: body.providerOrderId,
    providerPaymentId: body.providerPaymentId,
    status: body.status,
    errorCode: body.errorCode,
    errorMessage: text(body.errorMessage, MAX_ERROR_MESSAGE_LENGTH),
    stripeCheckoutSessionId: body.stripeCheckoutSessionId,
    metadata: sanitizeMetadata(body.metadata),
  })

  if (!normalized) {
    return NextResponse.json({ error: 'Invalid billing event payload' }, { status: 400 })
  }

  try {
    await logBillingFunnelEvent(normalized)
  } catch (error) {
    console.error("[billing/events] Failed to log billing funnel event:", error)
    return NextResponse.json({ error: "Failed to log event" }, { status: 500 })
  }
  return NextResponse.json({ accepted: true })
}
