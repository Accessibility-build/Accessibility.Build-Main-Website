import { Loader2 } from "lucide-react"

// Shown in the content area while an admin page loads. The sidebar and top bar come from
// app/admin/layout.tsx and stay on screen, so this must not cover the whole window.
export default function AdminLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center p-6" role="status">
      <div className="flex items-center gap-3 rounded-md border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
        <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" />
        Loading administration data
      </div>
    </div>
  )
}
