import { NextRequest, NextResponse } from 'next/server'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { BULK_AUDIENCE_MAX_ACCOUNTS, getUserIdsForAudience, type BulkCreditAudience } from '@/lib/admin-utils'

export const dynamic = 'force-dynamic'

const AUDIENCES: readonly BulkCreditAudience[] = ['all_users', 'active_users', 'inactive_users']

/**
 * The accounts a bulk credit grant would reach: ?audience=all_users | active_users | inactive_users.
 *
 * The Credits screen loads this list when the grant dialog opens, states its length in the
 * confirmation, and then grants to exactly these accounts.
 */
export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const audience = new URL(request.url).searchParams.get('audience') as BulkCreditAudience | null
    if (!audience || !AUDIENCES.includes(audience)) {
      return NextResponse.json({ error: 'audience must be all_users, active_users or inactive_users' }, { status: 400 })
    }

    const { userIds, truncated } = await getUserIdsForAudience(audience)
    if (truncated) {
      return NextResponse.json(
        { error: `This audience has more than ${BULK_AUDIENCE_MAX_ACCOUNTS.toLocaleString('en-US')} accounts, which is more than one bulk grant covers.` },
        { status: 400 }
      )
    }

    return NextResponse.json({ audience, userIds, total: userIds.length })
  } catch (error) {
    console.error('Admin credit audience error:', error)

    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    return NextResponse.json({ error: 'Failed to load the accounts for this grant' }, { status: 500 })
  }
}
