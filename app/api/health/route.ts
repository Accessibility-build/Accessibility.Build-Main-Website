import { NextResponse } from 'next/server'
import { sql } from 'drizzle-orm'
import { db } from '@/lib/db'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

// Reports what was measured on this request and nothing else: the server answered (or this would
// not run) and the database answered a `SELECT 1` within 2 seconds, or did not.
const DATABASE_TIMEOUT_MS = 2000
const HEADERS = { 'Cache-Control': 'no-store' }

type DatabaseCheck = { status: 'up'; responseTimeMs: number } | { status: 'down'; responseTimeMs: number; reason: 'timeout' | 'error' }

async function checkDatabase(): Promise<DatabaseCheck> {
  const started = performance.now()
  const elapsed = () => Math.round(performance.now() - started)
  // One real promise, so the query runs once and a late failure after a timeout is already handled.
  const query = (async () => {
    await db.execute(sql`SELECT 1`)
    return 'up' as const
  })().catch(() => 'error' as const)
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), DATABASE_TIMEOUT_MS)
  })
  const outcome = await Promise.race([query, timeout])
  clearTimeout(timer)
  // The reason is a fixed word on purpose: driver error messages can name hosts and users.
  return outcome === 'up' ? { status: 'up', responseTimeMs: elapsed() } : { status: 'down', responseTimeMs: elapsed(), reason: outcome }
}

export async function GET() {
  const database = await checkDatabase()
  const healthy = database.status === 'up'
  return NextResponse.json(
    { status: healthy ? 'ok' : 'unavailable', timestamp: new Date().toISOString(), checks: { database } },
    { status: healthy ? 200 : 503, headers: HEADERS }
  )
}

// Same check without a body, for uptime monitors.
export async function HEAD() {
  const database = await checkDatabase()
  return new Response(null, { status: database.status === 'up' ? 200 : 503, headers: HEADERS })
}