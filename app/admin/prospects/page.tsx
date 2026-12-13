import { requireAdmin } from '@/lib/admin-auth'
import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminProspectsClient, type ProspectsListData } from '@/components/admin/admin-prospects-client'
import {
  countProspects,
  listProspectCountries,
  listProspectPage,
  listRecentArrivals,
} from '@/lib/prospects/queries'
import { PROSPECT_PAGE_SIZE, parseProspectFilters } from '@/lib/prospects/queue'
import { outreachDailyCap } from '@/lib/prospects/send-guards'

export const metadata = {
  title: 'Prospects | Admin Dashboard',
  description: 'Inbound leads and researched outreach prospects, each with a drafted email',
  robots: { index: false, follow: false },
}

/**
 * The prospects queue. Every filter, the sort and the page live in the query
 * string (lib/prospects/queue.ts) and are applied in the database, so a link,
 * a refresh or the back button always shows the same list. The admin dashboard
 * links here with `?tier=inbound&status=new` and `?tier=send-now&status=new`.
 */
export default async function AdminProspectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAdmin('/admin/prospects')

  const filters = parseProspectFilters(await searchParams)
  const now = new Date()

  let data: ProspectsListData | null = null
  let loadError: string | null = null

  try {
    const [page, counts, countries, arrivals] = await Promise.all([
      listProspectPage(filters, now),
      countProspects(now),
      listProspectCountries(),
      listRecentArrivals(now),
    ])
    data = {
      rows: page.rows,
      total: page.total,
      pageSize: PROSPECT_PAGE_SIZE,
      counts,
      countries,
      arrivals,
      cap: outreachDailyCap(process.env),
      now: now.toISOString(),
    }
  } catch (error) {
    console.error('Admin prospects page error:', error)
    loadError = 'The database could not be reached. Check DATABASE_URL and reload the page.'
  }

  return (
    <AdminLayout>
      <AdminProspectsClient filters={filters} data={data} loadError={loadError} />
    </AdminLayout>
  )
}
