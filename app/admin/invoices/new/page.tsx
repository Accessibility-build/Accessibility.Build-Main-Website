import { requireAdmin } from "@/lib/admin-auth"
import { AdminLayout } from "@/components/admin/admin-layout"
import { InvoiceEditor } from "@/components/admin/invoices/invoice-editor"

export const metadata = {
  title: "New invoice | Admin Dashboard",
  robots: { index: false, follow: false },
}

export default async function Page() {
  await requireAdmin("/admin/invoices/new")
  return (
    <AdminLayout>
      <InvoiceEditor />
    </AdminLayout>
  )
}
