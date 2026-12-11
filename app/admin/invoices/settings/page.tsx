import { requireAdmin } from "@/lib/admin-auth"
import { AdminLayout } from "@/components/admin/admin-layout"
import { InvoiceSettings } from "@/components/admin/invoices/invoice-settings"

export const metadata = {
  title: "Invoice settings | Admin Dashboard",
  robots: { index: false, follow: false },
}

export default async function Page() {
  await requireAdmin("/admin/invoices/settings")
  return (
    <AdminLayout>
      <InvoiceSettings />
    </AdminLayout>
  )
}
