import { isAccountWorkspacePath } from "@/lib/account-routes"
import { isCertificatePrintPath, isCourseLearningPath } from "@/lib/courses/routes"

/** Dedicated workspaces leave marketing navigation and global overlays behind. */
export function isFocusedWorkspacePath(pathname: string | null | undefined): boolean {
  return (
    isAccountWorkspacePath(pathname) ||
    isCourseLearningPath(pathname) ||
    isCertificatePrintPath(pathname) ||
    // The admin portal has its own shell (components/admin/admin-layout.tsx) and its own Toaster.
    /^\/admin(\/|$)/.test(pathname ?? "")
  )
}
