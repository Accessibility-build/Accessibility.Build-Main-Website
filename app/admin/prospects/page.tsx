import { redirect } from 'next/navigation'

// Outreach prospects are no longer worked from the admin. Inbound enquiries live in Contact,
// and older lead emails link here, so this address forwards there.
export default function AdminProspectsRedirect() {
  redirect('/admin/contact')
}
