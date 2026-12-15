import Link from 'next/link'
import { requireAdmin } from '@/lib/admin-auth'
import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { ContactStateBadge } from '@/components/admin/contact-ui'
import { CONTACT_STATE_LABELS, listContacts, type ContactRow } from '@/lib/contact/queries'
import { cn } from '@/lib/utils'

export const metadata = {
  title: 'Contact | Admin Dashboard',
  description: 'Enquiries from the contact form, free scan unlocks and the Curb assistant',
  robots: { index: false, follow: false },
}

const VIEWS = [
  { id: 'open', label: 'Needs a reply' },
  { id: 'all', label: 'All' },
] as const
type View = (typeof VIEWS)[number]['id']

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

const LINK_CLASSES =
  'rounded-sm font-medium text-slate-950 underline underline-offset-4 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 dark:text-white dark:hover:text-teal-300'

function who(row: ContactRow) {
  return row.name || row.email || row.label
}

export default async function AdminContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await requireAdmin('/admin/contact')

  let rows: ContactRow[] | null = null
  try {
    rows = await listContacts()
  } catch (error) {
    console.error('Admin contact page error:', error)
  }

  const openCount = rows ? rows.filter((row) => row.state === 'needs-reply').length : 0
  const requested = (await searchParams).view
  const view: View = requested === 'all' || requested === 'open' ? requested : openCount > 0 ? 'open' : 'all'
  const shown = rows ? (view === 'open' ? rows.filter((row) => row.state === 'needs-reply') : rows) : []
  const counts: Record<View, number> = { open: openCount, all: rows?.length ?? 0 }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <AdminPageHeader
          eyebrow="Enquiries"
          title="Contact"
          description="People who wrote in through the contact form, unlocked a free scan with their email, or left their details with the Curb assistant."
        />

        <nav aria-label="Contact views">
          <ul className="flex flex-wrap gap-2">
            {VIEWS.map((item) => {
              const active = item.id === view
              return (
                <li key={item.id}>
                  <Link
                    href={`/admin/contact?view=${item.id}`}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2',
                      active
                        ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-950'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
                    )}
                  >
                    {item.label}
                    <span className="tabular-nums">({counts[item.id]})</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {rows === null ? (
          <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
            The database could not be reached. Check DATABASE_URL and reload the page.
          </p>
        ) : shown.length === 0 ? (
          <p className="rounded-md border border-slate-200 bg-white p-6 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            {view === 'open' ? 'Nothing is waiting for a reply.' : 'No enquiries yet.'}
          </p>
        ) : (
          <div
            role="region"
            aria-label="Enquiries"
            tabIndex={0}
            className="overflow-x-auto rounded-md border border-slate-200 bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 dark:border-slate-800 dark:bg-slate-900"
          >
            <table className="w-full min-w-[56rem] text-left text-sm">
              <caption className="sr-only">
                {view === 'open' ? 'Enquiries that need a reply' : 'All enquiries'}, latest first
              </caption>
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">From</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Received</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Source</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Message</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {shown.map((row) => (
                  <tr key={row.id} className="align-top">
                    <th scope="row" className="px-4 py-3 font-normal">
                      <Link href={`/admin/contact/${row.id}`} className={LINK_CLASSES}>
                        {who(row)}
                      </Link>
                      {row.email && row.email !== who(row) ? (
                        <span className="mt-1 block break-all text-slate-600 dark:text-slate-400">{row.email}</span>
                      ) : null}
                      {row.organisation || row.website ? (
                        <span className="mt-1 block break-all text-slate-600 dark:text-slate-400">
                          {row.organisation ?? row.website}
                        </span>
                      ) : null}
                    </th>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-700 dark:text-slate-300">
                      {DATE_FORMAT.format(new Date(row.receivedAt))}
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                      {row.source}
                      {row.enquiryCount > 1 ? (
                        <span className="mt-1 block text-slate-600 dark:text-slate-400">{row.enquiryCount} enquiries</span>
                      ) : null}
                    </td>
                    <td className="max-w-md px-4 py-3 text-slate-700 dark:text-slate-300">
                      {row.legalDeadline ? (
                        <strong className="mb-1 block font-semibold text-red-800 dark:text-red-300">Legal deadline or demand letter</strong>
                      ) : null}
                      {row.snippet ?? 'No message'}
                    </td>
                    <td className="px-4 py-3">
                      <ContactStateBadge state={row.state} label={CONTACT_STATE_LABELS[row.state]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  )
}
