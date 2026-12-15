import type { Metadata } from "next"
import type { ReactNode } from "react"

// Nothing under /admin is for search engines, including the loading and error states.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/**
 * Each admin page draws its own shell by wrapping itself in <AdminLayout>
 * (components/admin/admin-layout.tsx), so this layout adds nothing visible.
 */
export default function AdminRouteLayout({ children }: { children: ReactNode }) {
  return children
}
