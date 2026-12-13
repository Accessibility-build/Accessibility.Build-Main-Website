import { requireAdmin } from '@/lib/admin-auth'
import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminAuditLogClient } from '@/components/admin/admin-audit-log-client'

export const metadata = {
  title: 'Audit Log | Admin Dashboard',
  description: 'Actions taken from the admin screens, filtered and paged on the server',
  robots: { index: false, follow: false },
}

export default async function AdminAuditLogPage() {
  await requireAdmin('/admin/audit-log')

  // The screen loads its pages from /api/admin/audit-log, filtered and paged on the server.
  return (
    <AdminLayout>
      <AdminAuditLogClient />
    </AdminLayout>
  )
}
