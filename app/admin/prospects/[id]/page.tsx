import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin-auth'
import { serializeProspect } from '@/lib/prospects'
import { AdminLayout } from '@/components/admin/admin-layout'
import {
  AdminProspectDetailClient,
  type OutreachFacts,
  type QueueNav,
} from '@/components/admin/admin-prospect-detail-client'
import { isEmailServiceEnabled, getEmailFromAddress } from '@/lib/email/resend'
import { isMarketingSuppressed } from '@/lib/email/unsubscribe'
import { findProspect, findProspectNames, listQueueIds, outreachSendsInWindow } from '@/lib/prospects/queries'
import {
  pageForIndex,
  parseProspectFilters,
  parseQueueHint,
  prospectDetailHref,
  prospectListHref,
  queuePosition,
  queuePositionLabel,
} from '@/lib/prospects/queue'
import { isSendableAddress, outreachDailyCap } from '@/lib/prospects/send-guards'

function readEmailConfig(replyTo: string | null) {
  const configured = isEmailServiceEnabled()
  let fromAddress: string | null = null
  try {
    fromAddress = getEmailFromAddress()
  } catch {
    fromAddress = null
  }
  return { configured, fromAddress, replyTo }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const metadata = {
  title: 'Prospect | Admin Dashboard',
  description: 'Read the finding and the enquiry, then send the outreach email or record the outcome',
  robots: { index: false, follow: false },
}

/**
 * One prospect, opened from a queue. The queue's filters ride along in the
 * query string (lib/prospects/queue.ts), so previous, next and "12 of 209"
 * follow the list it was opened from, and `i` keeps the place when the
 * prospect has just left that queue (it was sent, so it is no longer "Ready
 * to send").
 */
export default async function AdminProspectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const admin = await requireAdmin('/admin/prospects')
  // The same address the send route uses for test sends and as the reply-to (lib/admin-auth.ts).
  const replyTo =
    (
      admin?.emailAddresses?.find((address) => address.id === admin.primaryEmailAddressId) ??
      admin?.emailAddresses?.[0]
    )?.emailAddress?.trim() || null

  const { id } = await params
  if (!UUID_PATTERN.test(id)) {
    notFound()
  }

  const query = await searchParams
  const filters = parseProspectFilters(query)
  const hint = parseQueueHint(query)
  const now = new Date()

  const record = await findProspect(id)
  if (!record) {
    notFound()
  }

  const address = record.emailAddress?.trim() ?? ''
  // Each of these only decorates the page; the send route checks everything again.
  const [ids, sendWindow, suppressed] = await Promise.all([
    listQueueIds(filters, now).catch((error) => {
      console.error('Admin prospect page: queue could not be read:', error)
      return null
    }),
    outreachSendsInWindow(now).catch((error) => {
      console.error('Admin prospect page: send count could not be read:', error)
      return null
    }),
    isSendableAddress(address)
      ? isMarketingSuppressed(address).catch((error) => {
          console.error('Admin prospect page: unsubscribe list could not be read:', error)
          return null
        })
      : Promise.resolve(false),
  ])

  let queue: QueueNav | null = null
  if (ids) {
    const position = queuePosition(ids, record.id, hint)
    const names = await findProspectNames(
      [position.prevId, position.nextId].filter((value): value is string => Boolean(value)),
    ).catch(() => new Map<string, string>())
    queue = {
      filters,
      inQueue: position.inQueue,
      positionLabel: queuePositionLabel(position),
      listHref: prospectListHref(filters, { page: pageForIndex(position.index) }),
      prev: position.prevId
        ? {
            id: position.prevId,
            company: names.get(position.prevId) ?? 'Previous prospect',
            href: prospectDetailHref(position.prevId, filters, position.prevIndex),
          }
        : null,
      next: position.nextId
        ? {
            id: position.nextId,
            company: names.get(position.nextId) ?? 'Next prospect',
            href: prospectDetailHref(position.nextId, filters, position.nextIndex),
          }
        : null,
    }
  }

  const outreach: OutreachFacts = {
    cap: outreachDailyCap(process.env),
    sentInWindow: sendWindow ? sendWindow.count : null,
    oldestInWindow: sendWindow?.oldest ? sendWindow.oldest.toISOString() : null,
    suppressed,
    now: now.toISOString(),
  }

  return (
    <AdminLayout>
      <AdminProspectDetailClient
        key={record.id}
        prospect={serializeProspect(record, now)}
        emailConfig={readEmailConfig(replyTo)}
        queue={queue}
        outreach={outreach}
      />
    </AdminLayout>
  )
}
