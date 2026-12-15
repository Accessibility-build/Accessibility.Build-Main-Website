import { notFound } from 'next/navigation'
import { requireAdmin } from '@/lib/admin-auth'
import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminContactDetailClient } from '@/components/admin/admin-contact-detail-client'
import { findContact } from '@/lib/contact/queries'

export const metadata = {
  title: 'Enquiry | Admin Dashboard',
  description: 'One enquiry: what they asked, how to reply, and its status',
  robots: { index: false, follow: false },
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AdminContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/contact/${UUID_PATTERN.test(id) ? id : ''}`)
  if (!UUID_PATTERN.test(id)) notFound()

  const contact = await findContact(id)
  if (!contact) notFound()

  return (
    <AdminLayout>
      {/* A saved change refreshes the page; the new props update the buttons without losing the message. */}
      <AdminContactDetailClient key={contact.id} contact={contact} />
    </AdminLayout>
  )
}
