import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import {
  AUDIT_LOG_PAGE_MAX,
  canRecordAdminActions,
  getAdminAuditActionTypes,
  getAdminAuditLog,
  type AdminAuditLog,
} from '@/lib/admin-utils'
import { CSV_BOM, toCsv } from '@/app/api/admin/users/csv'
import { auditDateRange } from '@/app/api/admin/audit-log/query'

export const dynamic = 'force-dynamic'

/** The most entries one CSV export returns. */
const AUDIT_EXPORT_MAX_ROWS = 5000

/**
 * The audit log, paged and filtered on the server.
 *
 * Query: limit (1 to 200, default 50), offset, action (an exact action name), from and to
 * (YYYY-MM-DD, UTC days, both included). With format=csv the matching entries come back as a
 * file instead (up to 5,000), not just the page on screen.
 */
export async function GET(request: NextRequest) {
  try {
    const admin = await requireAdminApi()

    const { searchParams } = new URL(request.url)
    const limitParam = searchParams.get('limit')
    const limit = limitParam ? Number.parseInt(limitParam, 10) : 50
    const offsetParam = searchParams.get('offset')
    const offset = offsetParam ? Number.parseInt(offsetParam, 10) : 0

    if (!Number.isInteger(limit)) {
      return NextResponse.json(
        { error: 'Limit must be a valid integer' },
        { status: 400 }
      )
    }

    if (limit < 1 || limit > AUDIT_LOG_PAGE_MAX) {
      return NextResponse.json(
        { error: `Limit must be between 1 and ${AUDIT_LOG_PAGE_MAX}` },
        { status: 400 }
      )
    }

    if (!Number.isInteger(offset) || offset < 0) {
      return NextResponse.json({ error: 'Offset must be 0 or greater' }, { status: 400 })
    }

    const actionParam = searchParams.get('action')?.trim()
    if (actionParam && actionParam.length > 100) {
      return NextResponse.json({ error: 'That action name is too long' }, { status: 400 })
    }
    const action = actionParam && actionParam !== 'all' ? actionParam : undefined

    const range = auditDateRange(searchParams.get('from') || null, searchParams.get('to') || null)
    if (!range.ok) {
      return NextResponse.json({ error: range.error }, { status: 400 })
    }

    const filters = { action, from: range.from, before: range.before }

    if (searchParams.get('format') === 'csv') {
      const entries: AdminAuditLog[] = []
      let total = 0
      while (entries.length < AUDIT_EXPORT_MAX_ROWS) {
        const page = await getAdminAuditLog({ ...filters, limit: AUDIT_LOG_PAGE_MAX, offset: entries.length })
        total = page.total
        entries.push(...page.actions)
        if (page.actions.length < AUDIT_LOG_PAGE_MAX) break
      }
      const rows = entries.slice(0, AUDIT_EXPORT_MAX_ROWS)

      const csv = toCsv(
        ['Time (UTC)', 'Action', 'Admin', 'Account email', 'Account ID', 'Details'],
        rows.map((entry) => [
          entry.timestamp,
          entry.action,
          entry.adminEmail || entry.adminId,
          entry.targetEmail ?? '',
          entry.targetUserId ?? '',
          JSON.stringify(entry.details),
        ])
      )

      return new NextResponse(CSV_BOM + csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="audit-log-${new Date().toISOString().slice(0, 10)}.csv"`,
          'Cache-Control': 'no-store',
          'X-Export-Rows': String(rows.length),
          'X-Export-Total': String(total),
          'X-Export-Truncated': total > rows.length ? 'true' : 'false',
        },
      })
    }

    const [{ actions, total }, actionTypes, canRecord] = await Promise.all([
      getAdminAuditLog({ ...filters, limit, offset }),
      getAdminAuditActionTypes(),
      canRecordAdminActions(admin.id),
    ])

    return NextResponse.json({
      actions,
      total,
      limit,
      offset,
      // Every action name in the whole log, for the filter. Not limited to the current page or filters.
      actionTypes,
      // False when the signed-in admin has no row in users, which stops new entries being written.
      canRecord,
    })

  } catch (error) {
    console.error('Admin audit log error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json(
      { error: 'Failed to fetch audit log' },
      { status: 500 }
    )
  }
} 
