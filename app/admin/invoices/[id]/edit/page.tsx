import { requireAdmin } from "@/lib/admin-auth"
import { AdminLayout } from "@/components/admin/admin-layout"
import { InvoiceEditor } from "@/components/admin/invoices/invoice-editor"

export const metadata = {
  title: "Edit invoice | Admin Dashboard",
  robots: { index: false, follow: false },
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/invoices/${id}/edit`)
  return (
    <AdminLayout>
      <InvoiceEditor invoiceId={id} />
    </AdminLayout>
  )
}
