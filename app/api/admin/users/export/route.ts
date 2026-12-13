import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { USER_EXPORT_MAX_ROWS, getUsersForExport, type AdminUserSortBy } from '@/lib/admin-utils'
import { CSV_BOM, toCsv } from '@/app/api/admin/users/csv'

export const dynamic = 'force-dynamic'

const SORTABLE: readonly AdminUserSortBy[] = ['name', 'email', 'credits', 'created', 'lastLogin']

/**
 * The Users screen's filtered result as a CSV file: every matching account, not one page.
 * Takes the same search, isActive, sortBy and sortOrder parameters as GET /api/admin/users.
 *
 * Bounded at USER_EXPORT_MAX_ROWS accounts. The X-Export-Rows, X-Export-Total and
 * X-Export-Truncated headers tell the screen what it got, so it can say so.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const { searchParams } = new URL(request.url)
    const sortByParam = searchParams.get('sortBy') as AdminUserSortBy | null
    const isActiveParam = searchParams.get('isActive')

    const { rows, total, truncated } = await getUsersForExport({
      search: searchParams.get('search')?.trim() || undefined,
      isActive: isActiveParam === 'true' ? true : isActiveParam === 'false' ? false : undefined,
      sortBy: sortByParam && SORTABLE.includes(sortByParam) ? sortByParam : 'created',
      sortOrder: searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc',
    })

    // csvCell quotes every text value and neutralises anything a spreadsheet would run as a formula.
    const csv = toCsv(
      [
        'Email',
        'First name',
        'Last name',
        'Status',
        'Credits',
        'Total credits earned',
        'Total credits used',
        'Tool runs',
        'Audits',
        'Joined (UTC)',
        'User ID',
      ],
      rows.map((row) => [
        row.email,
        row.firstName ?? '',
        row.lastName ?? '',
        row.isActive ? 'Active' : 'Inactive',
        row.credits,
        row.totalCreditsEarned,
        row.totalCreditsUsed,
        row.toolRuns,
        row.audits,
        row.createdAt,
        row.id,
      ])
    )

    const day = new Date().toISOString().slice(0, 10)
    return new NextResponse(CSV_BOM + csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="users-export-${day}.csv"`,
        'Cache-Control': 'no-store',
        'X-Export-Rows': String(rows.length),
        'X-Export-Total': String(total),
        'X-Export-Truncated': truncated ? 'true' : 'false',
        'X-Export-Max-Rows': String(USER_EXPORT_MAX_ROWS),
      },
    })
  } catch (error) {
    console.error('Admin users export error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to export users' }, { status: 500 })
  }
}
