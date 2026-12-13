/**
 * Limits here are counted in memory, so every serverless instance keeps its own count and a visitor
 * whose requests land on several instances can go past them. The durable layer is a Vercel Firewall
 * rate limit rule on the same routes; treat these limiters as a brake on bursts, not as a quota.
 */
import { NextRequest, NextResponse } from 'next/server'
import { getClientIp, type HeaderReader } from './client-ip'

// In-memory rate limiting store (no Redis needed)
interface RateLimitEntry {
  count: number
  resetTime: number
}

class MemoryRateLimitStore {
  private store = new Map<string, RateLimitEntry>()
  private readonly windowMs: number

  constructor(windowMs: number = 60 * 60 * 1000) { // Default 1 hour
    this.windowMs = windowMs

    // Clean up expired entries every 5 minutes
    const sweep = setInterval(() => {
      this.cleanup()
    }, 5 * 60 * 1000) as unknown as { unref?: () => void }
    // The sweep must never be the reason a script or a finishing function stays alive.
    sweep.unref?.()
  }

  async increment(key: string): Promise<{ totalHits: number; timeToExpire?: number }> {
    const now = Date.now()
    const resetTime = now + this.windowMs
    
    const entry = this.store.get(key)
    
    if (!entry || entry.resetTime <= now) {
      // Create new entry or reset expired one
      this.store.set(key, { count: 1, resetTime })
      return { totalHits: 1, timeToExpire: Math.floor(this.windowMs / 1000) }
    }
    
    // Increment existing entry
    entry.count++
    this.store.set(key, entry)
    
    const timeToExpire = Math.floor((entry.resetTime - now) / 1000)
    return { totalHits: entry.count, timeToExpire }
  }

  private cleanup(): void {
    const now = Date.now()
    for (const [key, entry] of this.store.entries()) {
      if (entry.resetTime <= now) {
        this.store.delete(key)
      }
    }
  }

  getStats(): { totalKeys: number; memoryUsage: string } {
    return {
      totalKeys: this.store.size,
      memoryUsage: `~${Math.round(this.store.size * 50 / 1024)}KB` // Rough estimate
    }
  }
}

// Global rate limit stores
const generalStore = new MemoryRateLimitStore(60 * 60 * 1000) // 1 hour
const auditStore = new MemoryRateLimitStore(60 * 60 * 1000) // 1 hour
const creditStore = new MemoryRateLimitStore(60 * 60 * 1000) // 1 hour

/** What a route knows about the caller beyond the request itself. */
export interface RateLimitContext {
  /** The signed-in user's id. With it the limit follows the user, not the address they share with others. */
  userId?: string | null
}

/** A NextRequest, a Request, or `{ headers: await headers() }` inside a server action. */
export interface RateLimitRequest {
  headers: HeaderReader
}

/** Resolves to a 429 response when the caller is over the limit, or null to let the request through. */
export type RateLimiter = (req: RateLimitRequest, context?: RateLimitContext) => Promise<NextResponse | null>

function describeWindow(windowMs: number): string {
  const minutes = Math.round(windowMs / 60_000)
  if (minutes === 60) return 'hour'
  if (minutes % 60 === 0) return `${minutes / 60} hours`
  return minutes === 1 ? 'minute' : `${minutes} minutes`
}

// Create rate limiter function
export const createRateLimit = (options: {
  max: number
  windowMs: number
  message?: string
  /** Receives whatever the route passed to the limiter, plus its context. */
  keyGenerator?: (req: NextRequest, context?: RateLimitContext) => string
  store?: MemoryRateLimitStore
  /** If counting itself fails: 'allow' (the default) lets the request through, 'block' answers 503. */
  onError?: 'allow' | 'block'
}): RateLimiter => {
  const store = options.store || new MemoryRateLimitStore(options.windowMs)

  return async (req: RateLimitRequest, context?: RateLimitContext): Promise<NextResponse | null> => {
    const key = options.keyGenerator
      ? options.keyGenerator(req as NextRequest, context)
      : context?.userId
        ? `user:${context.userId}`
        : getClientIdentifier(req)

    try {
      const { totalHits, timeToExpire } = await store.increment(key)
      
      // Add rate limit headers
      const headers = new Headers()
      headers.set('X-RateLimit-Limit', options.max.toString())
      headers.set('X-RateLimit-Remaining', Math.max(0, options.max - totalHits).toString())
      headers.set('X-RateLimit-Reset', timeToExpire ? (Date.now() + timeToExpire * 1000).toString() : '')
      
      if (totalHits > options.max) {
        return new NextResponse(
          JSON.stringify({
            error: 'Rate limit exceeded',
            message: options.message || `Too many requests. Limit: ${options.max} per ${describeWindow(options.windowMs)}.`,
            retryAfter: timeToExpire
          }),
          {
            status: 429,
            headers: {
              'Content-Type': 'application/json',
              'Retry-After': timeToExpire?.toString() || '3600',
              ...Object.fromEntries(headers.entries())
            }
          }
        )
      }
      
      return null // Allow request to proceed
    } catch (error) {
      console.error('Rate limiting error:', error)
      if (options.onError === 'block') {
        return new NextResponse(
          JSON.stringify({
            error: 'Rate limit unavailable',
            message: 'We could not check the request limit just now. Please try again in a moment.'
          }),
          { status: 503, headers: { 'Content-Type': 'application/json', 'Retry-After': '30' } }
        )
      }
      return null // Allow request on error (fail open)
    }
  }
}

// Specific rate limiters for different endpoints
export const generalApiRateLimit = createRateLimit({
  max: 100, // 100 requests per hour
  windowMs: 60 * 60 * 1000,
  message: 'Too many API requests. Please try again later.',
  store: generalStore
})

export const auditRateLimit = createRateLimit({
  max: 10, // 10 audits per hour per user
  windowMs: 60 * 60 * 1000,
  message: 'Too many audit requests. Limit: 10 audits per hour.',
  store: auditStore,
  keyGenerator: (req, context) => {
    const userId = context?.userId || getUserId(req)
    return userId ? `audit:${userId}` : getClientIdentifier(req)
  }
})

export const creditSystemRateLimit = createRateLimit({
  max: 50, // 50 credit operations per hour
  windowMs: 60 * 60 * 1000,
  message: 'Too many credit system requests.',
  store: creditStore,
  keyGenerator: (req, context) => {
    const userId = context?.userId || getUserId(req)
    return userId ? `credits:${userId}` : getClientIdentifier(req)
  }
})

export const aiAnalysisRateLimit = createRateLimit({
  max: 25, // 25 AI analysis requests per hour
  windowMs: 60 * 60 * 1000,
  message: 'Too many AI analysis requests.',
  store: generalStore
})

// ---------------------------------------------------------------------------
// Presets for routes to adopt
//
// Each call makes a limiter with its own counter, so create it once at module scope:
//   const rateLimit = aiToolRateLimit()
//   const limited = await rateLimit(request, { userId })   // userId: the Clerk id, or omit it
//   if (limited) return limited
// A signed-in caller is limited as that user; anyone else by the address Vercel reports. Unlike
// createRateLimit's default, these refuse the request (503) if the count itself fails.
// ---------------------------------------------------------------------------

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE

function preset(max: number, windowMs: number, message: string): RateLimiter {
  return createRateLimit({ max, windowMs, message, onError: 'block' })
}

/**
 * Routes that call a paid model: alt text, audit helper, code generator. Credits and the free
 * trial allowance are the real cap; this stops a burst from one caller.
 */
export function aiToolRateLimit(max = 30, windowMs = 10 * MINUTE): RateLimiter {
  return preset(max, windowMs, `You have made ${max} requests in the last ${describeWindow(windowMs)}. Please wait a few minutes and try again.`)
}

/** Routes that fetch someone else's page without a browser: heading analyzer, statement checker, scope checker. */
export function fetchToolRateLimit(max = 30, windowMs = HOUR): RateLimiter {
  return preset(max, windowMs, `You have run this check ${max} times in the last ${describeWindow(windowMs)}. Please wait a while and try again.`)
}

/**
 * Routes that launch headless Chrome: URL auditor, mobile checker, alt text checker and the other
 * rendered-page tools. The same default as urlToolRateLimit in lib/render/route.ts.
 */
export function crawlToolRateLimit(max = 15, windowMs = HOUR): RateLimiter {
  return preset(max, windowMs, `You have run this check ${max} times in the last ${describeWindow(windowMs)}. Please wait a while and try again.`)
}

/**
 * Billing funnel event, billing portal and checkout routes. The default suits event tracking; pass
 * a lower max where each request creates a checkout session (app/api/checkout uses 12).
 */
export function billingEventRateLimit(max = 60, windowMs = 15 * MINUTE): RateLimiter {
  return preset(max, windowMs, 'Too many billing requests. Please try again in a few minutes.')
}

// Helper functions
function getClientIdentifier(req: RateLimitRequest): string {
  // Try to get user ID first, then fall back to IP
  const userId = getUserId(req)
  if (userId) return `user:${userId}`

  // Only the address Vercel reports is used (see lib/client-ip.ts). Requests without one share a bucket.
  return `ip:${getClientIp(req.headers) ?? 'unknown'}`
}

function getUserId(req: RateLimitRequest): string | null {
  // Extract user ID from Clerk session or authorization header
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    // In a real implementation, you'd decode the JWT token
    // For now, return null to fall back to IP-based limiting
    return null
  }
  
  // You could also check for Clerk session cookies here
  return null
}

// Slow down middleware for additional protection
export const createSlowDown = (options: {
  delayAfter: number
  delayMs: number
  maxDelayMs: number
}) => {
  const store = new MemoryRateLimitStore(60 * 60 * 1000) // 1 hour window
  
  return async (req: NextRequest): Promise<number> => {
    const key = getClientIdentifier(req)
    
    try {
      const { totalHits } = await store.increment(key)
      
      if (totalHits <= options.delayAfter) {
        return 0 // No delay
      }
      
      const delayIncrement = (totalHits - options.delayAfter) * options.delayMs
      return Math.min(delayIncrement, options.maxDelayMs)
      
    } catch (error) {
      console.error('Slow down middleware error:', error)
      return 0 // No delay on error
    }
  }
}

// Audit-specific slow down
export const auditSlowDown = createSlowDown({
  delayAfter: 5, // Start slowing down after 5 requests
  delayMs: 1000, // Add 1 second delay per request
  maxDelayMs: 10000, // Maximum 10 second delay
})

// Get rate limiting statistics
export function getRateLimitStats() {
  return {
    general: generalStore.getStats(),
    audit: auditStore.getStats(),
    credit: creditStore.getStats(),
    totalMemoryUsage: `~${Math.round((generalStore.getStats().totalKeys + auditStore.getStats().totalKeys + creditStore.getStats().totalKeys) * 50 / 1024)}KB`
  }
} 