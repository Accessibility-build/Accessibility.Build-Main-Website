import type { Metadata } from "next"
import type { ReactNode } from "react"
import { unstable_rethrow } from "next/navigation"
import { getCurrentAdmin } from "@/lib/admin-auth"
import { getAdminNavCounts } from "@/lib/admin/dashboard"
import { AdminShell } from "@/components/admin/admin-layout"

// Nothing under /admin is for search engines, including the loading and error states.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/**
 * Draws the admin shell (sidebar, top bar, main landmark) once for every admin route, so the
 * sidebar stays put while a page loads: app/admin/loading.tsx now fills the content area only.
 *
 * Each page still calls requireAdmin() and still wraps itself in <AdminLayout>; inside this shell
 * that wrapper is a pass-through (components/admin/admin-layout.tsx), so no page had to change.
 *
 * The shell, and the two counts on its badges, are only produced for a verified admin. Anyone else
 * gets the page's own redirect: a layout does not know which admin path was asked for, so the page
 * is the one that can send a signed-out visitor to sign in and back to the right screen.
 *
 * A layout is not rendered again on client-side navigation, so the badges are as fresh as the last
 * full load or "Refresh data" (router.refresh() renders this again).
 */
export default async function AdminRouteLayout({ children }: { children: ReactNode }) {
  // If the admin check itself fails (Clerk unreachable), fall through to the page, whose own check
  // fails the same way inside app/admin/error.tsx, as it did before this layout existed. Next's own
  // control-flow errors (the switch to dynamic rendering) are passed on untouched.
  let admin: Awaited<ReturnType<typeof getCurrentAdmin>> = null
  try {
    admin = await getCurrentAdmin()
  } catch (error) {
    unstable_rethrow(error)
    console.error("[admin layout] admin check failed:", error)
  }
  if (!admin) return <>{children}</>

  const counts = await getAdminNavCounts()
  return <AdminShell counts={counts}>{children}</AdminShell>
}
