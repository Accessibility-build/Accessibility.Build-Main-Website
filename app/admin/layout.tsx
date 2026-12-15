import type { Metadata } from "next"
import type { ReactNode } from "react"
import { unstable_rethrow } from "next/navigation"
import { getCurrentAdmin } from "@/lib/admin-auth"
import { AdminShell } from "@/components/admin/admin-layout"

// Nothing under /admin is for search engines, including the loading and error states.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

/**
 * Draws the admin sidebar and top bar once around every admin page, so moving between pages keeps
 * them on screen and only the content area changes (app/admin/loading.tsx fills that area while
 * the next page loads). Each page still calls requireAdmin() and wraps itself in <AdminLayout>,
 * which is a pass-through inside this shell.
 *
 * The shell is only drawn for a verified admin. Anyone else gets the page's own redirect to sign
 * in, because the page knows which admin address was asked for.
 */
export default async function AdminRouteLayout({ children }: { children: ReactNode }) {
  let admin: Awaited<ReturnType<typeof getCurrentAdmin>> = null
  try {
    admin = await getCurrentAdmin()
  } catch (error) {
    // Next's own control-flow errors pass through; a failed check falls back to the page's own.
    unstable_rethrow(error)
    console.error("[admin layout] admin check failed:", error)
  }
  if (!admin) return <>{children}</>
  return <AdminShell>{children}</AdminShell>
}
