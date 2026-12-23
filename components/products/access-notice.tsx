"use client"

import { useEffect, useState } from "react"

/**
 * Shown on a sales page when a signed-in visitor without a licence was sent here from the course,
 * or when a guest preview link has ended.
 */
export function AccessNotice() {
  const [reason, setReason] = useState<"none" | "preview-ended" | null>(null)
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("access")
    setReason(value === "none" || value === "preview-ended" ? value : null)
  }, [])
  if (!reason) return null
  if (reason === "preview-ended") {
    return (
      <div role="status" className="rounded-xl border-2 border-blue-700 bg-blue-50 p-5 text-slate-900 dark:border-blue-400 dark:bg-slate-900 dark:text-white">
        <p className="font-semibold">This preview link has ended.</p>
        <p className="mt-1 text-slate-700 dark:text-slate-300">
          If you need more time with the course, reply to the email the link came in, or{" "}
          <a href="/contact" className="underline underline-offset-2 hover:decoration-2">get in touch</a>.
        </p>
      </div>
    )
  }
  return (
    <div role="status" className="rounded-xl border-2 border-blue-700 bg-blue-50 p-5 text-slate-900 dark:border-blue-400 dark:bg-slate-900 dark:text-white">
      <p className="font-semibold">Your account does not have access to this course yet.</p>
      <p className="mt-1 text-slate-700 dark:text-slate-300">
        Buy a licence below. If someone added you to their Team licence, sign in with the email address they used. If you have just paid, wait a minute and refresh.
      </p>
    </div>
  )
}
