import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { getDashboardStats } from '@/lib/admin-utils'
import { getTodayData } from '@/lib/admin/dashboard'

// GET /api/admin/dashboard
//   The account and credit totals that components/admin/admin-credits-client.tsx reads. Those
//   fields are unchanged.
// GET /api/admin/dashboard?include=today
//   The same fields plus `today`: the queues the dashboard page shows (inbound leads, orders that
//   need a decision, webhook problems, tool failures and so on, from lib/admin/dashboard.ts).
//   Opt-in, so the credits screen does not pay for queries it never reads.
export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const includeToday = request.nextUrl.searchParams.get('include') === 'today'
    const [stats, today] = await Promise.all([
      getDashboardStats(),
      includeToday ? getTodayData() : Promise.resolve(null),
    ])

    return NextResponse.json(today ? { ...stats, today } : stats)

  } catch (error) {
    console.error('Admin dashboard error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json(
      { error: 'Failed to fetch dashboard stats' },
      { status: 500 }
    )
  }
} 
