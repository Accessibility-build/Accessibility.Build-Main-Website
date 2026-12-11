import { requireAdmin } from "@/lib/admin-auth"
import { AdminLayout } from "@/components/admin/admin-layout"
import { InvoicesList } from "@/components/admin/invoices/invoices-list"

export const metadata = {
  title: "Invoices | Admin Dashboard",
  robots: { index: false, follow: false },
}

export default async function Page() {
  await requireAdmin("/admin/invoices")
  return (
    <AdminLayout>
      <InvoicesList />
    </AdminLayout>
  )
}
