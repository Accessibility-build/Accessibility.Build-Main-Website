import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { getFunnelView, parseFunnelParams } from '@/lib/admin/billing'
import { getBillingProvider } from '@/lib/billing/provider'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * The checkout funnel. Query: range (24h | 7d | 30d | 90d | all), provider (dodo | razorpay |
 * stripe | all; the active provider when absent), legacy=1 to include the retired providers'
 * events (left out of every number and of the feed otherwise), eventType, page and pageSize for
 * the event feed.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const { searchParams } = new URL(request.url)
    const view = await getFunnelView(parseFunnelParams(searchParams, getBillingProvider()))

    return NextResponse.json(view, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    console.error('Admin billing funnel API error:', error)
    return NextResponse.json({ error: 'Failed to fetch billing funnel data' }, { status: 500 })
  }
}
