import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { bulkGrantCredits } from '@/lib/admin-utils'
import {
  MAX_BULK_ACCOUNTS_PER_REQUEST,
  MAX_BULK_CREDITS_PER_ACCOUNT,
  checkCreditAmount,
  checkCreditReason,
  normalizeAdminIdempotencyKey,
} from '@/app/api/admin/credits/rules'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

/**
 * Grants the same number of credits to up to 100 accounts.
 *
 * Body: { userIds, amount, reason, idempotencyKey }. The key names the whole bulk run: the
 * browser makes it once and sends it with every batch and every retry. Each account is granted
 * under the run key plus its own id, so a batch that is sent again grants only the accounts the
 * first attempt did not reach. The answer lists what happened to every account.
 *
 * Grants only: credits are removed one account at a time, on the Users screen.
 */
export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi()

    const body = await request.json().catch(() => null) as Record<string, unknown> | null
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'The request body must be JSON' }, { status: 400 })
    }

    const { userIds } = body

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'userIds must be a non-empty array' },
        { status: 400 }
      )
    }

    if (!userIds.every((id): id is string => typeof id === 'string' && id.trim().length > 0 && id.length <= 200)) {
      return NextResponse.json(
        { error: 'userIds must contain valid user IDs' },
        { status: 400 }
      )
    }

    const uniqueUserIds = [...new Set(userIds)]

    if (uniqueUserIds.length > MAX_BULK_ACCOUNTS_PER_REQUEST) {
      return NextResponse.json(
        { error: `At most ${MAX_BULK_ACCOUNTS_PER_REQUEST} accounts can be granted credits in one request` },
        { status: 400 }
      )
    }

    const amount = checkCreditAmount(body.amount, { ceiling: MAX_BULK_CREDITS_PER_ACCOUNT })
    if (!amount.ok) {
      return NextResponse.json({ error: amount.error }, { status: 400 })
    }

    const reason = checkCreditReason(body.reason)
    if (!reason.ok) {
      return NextResponse.json({ error: reason.error }, { status: 400 })
    }

    const runKey = normalizeAdminIdempotencyKey(body.idempotencyKey ?? request.headers.get('x-idempotency-key'))
    if (!runKey) {
      return NextResponse.json(
        { error: 'An idempotency key is required, so that a repeated request cannot grant the same accounts twice' },
        { status: 400 }
      )
    }

    const result = await bulkGrantCredits({
      userIds: uniqueUserIds,
      amount: amount.amount,
      adminId: admin.id,
      reason: reason.reason,
      runKey,
    })

    return NextResponse.json({
      success: result.failed === 0,
      message:
        result.failed === 0
          ? `Granted ${amount.amount} credits to ${result.granted} accounts${result.alreadyGranted ? `; ${result.alreadyGranted} already had this grant` : ''}`
          : `Granted ${result.granted} accounts; ${result.failed} could not be granted`,
      // One entry per account: granted now, already granted by an earlier attempt of this run, or failed.
      results: result.results,
      result: {
        totalUsers: uniqueUserIds.length,
        successful: result.granted,
        alreadyGranted: result.alreadyGranted,
        failed: result.failed,
        amount: amount.amount,
        creditsGranted: result.granted * amount.amount,
        reason: reason.reason
      }
    })

  } catch (error) {
    console.error('Admin bulk credit assignment error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json(
      { error: 'Failed to assign bulk credits' },
      { status: 500 }
    )
  }
} 
