import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { listProspectPage } from '@/lib/prospects/queries'
import { PROSPECT_PAGE_SIZE, pageCount, parseProspectFilters } from '@/lib/prospects/queue'

// Read-only listing for the prospects admin screen. It takes the same query
// string as /admin/prospects (view, tier, status, country, sector, min, max, q,
// added, caution, sort, page) and answers with one page of the columns the list
// shows, filtered and sorted in the database. Sending happens per prospect from
// the detail screen (POST /api/admin/prospects/[id]/send).
export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const filters = parseProspectFilters(request.nextUrl.searchParams)
    const { rows, total } = await listProspectPage(filters, new Date())

    return NextResponse.json({
      prospects: rows,
      total,
      page: filters.page,
      pageSize: PROSPECT_PAGE_SIZE,
      pages: pageCount(total),
    })
  } catch (error) {
    console.error('Admin prospects list error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to fetch prospects' }, { status: 500 })
  }
}
