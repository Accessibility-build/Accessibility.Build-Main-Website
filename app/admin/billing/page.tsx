import { requireAdmin } from '@/lib/admin-auth'
import { AdminLayout } from '@/components/admin/admin-layout'
import { AdminBillingFunnelClient } from '@/components/admin/admin-billing-funnel-client'
import { AdminBillingOperationsClient } from '@/components/admin/admin-billing-operations-client'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdminDodoSetup } from '@/components/admin/admin-dodo-setup'

export const metadata = {
  title: 'Billing | Admin Dashboard',
  description: 'Orders that need a decision, every order from every provider, the Dodo checkout funnel and webhook health',
  robots: { index: false, follow: false },
}

export default async function AdminBillingPage() {
  await requireAdmin('/admin/billing')

  return (
    <AdminLayout>
      <div className="space-y-8">
        <AdminPageHeader
          eyebrow="People and revenue"
          title="Billing"
          description="Orders that need a decision come first. Below them: every order from every provider, guest orders included, the Dodo Payments checkout funnel, webhook health and the Dodo setup. Razorpay and Stripe are retired; their orders are kept as history."
        />
        <AdminBillingOperationsClient />
        <AdminBillingFunnelClient />
        <AdminDodoSetup />
      </div>
    </AdminLayout>
  )
}
