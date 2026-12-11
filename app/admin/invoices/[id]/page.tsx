import { requireAdmin } from "@/lib/admin-auth"
import { AdminLayout } from "@/components/admin/admin-layout"
import { InvoiceDetail } from "@/components/admin/invoices/invoice-detail"

export const metadata = {
  title: "Invoice | Admin Dashboard",
  robots: { index: false, follow: false },
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/invoices/${id}`)
  return (
    <AdminLayout>
      <InvoiceDetail id={id} />
    </AdminLayout>
  )
}
