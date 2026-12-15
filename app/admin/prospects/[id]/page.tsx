import { redirect } from 'next/navigation'

// Older lead notification emails link to /admin/prospects/<id>. The enquiry now lives in Contact;
// a researched prospect nobody heard from is not shown there and gets the not-found page.
export default async function AdminProspectRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  redirect(`/admin/contact/${encodeURIComponent(id)}`)
}
