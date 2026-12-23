"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BellRing } from "lucide-react"
import { Button } from "@/components/ui/button"
import { NEW_MONITOR_PATH, monitorPath } from "@/lib/monitoring/view"
import { MONITOR_HANDOFF_STORAGE_KEY } from "@/lib/tools/auditor-session"

const join = (page: "/sign-up" | "/sign-in") => `${page}?redirect_url=${encodeURIComponent(NEW_MONITOR_PATH)}`

/**
 * The invitation at the end of a report to have the page monitored. Monitoring itself is a separate,
 * signed-in area (/dashboard/monitoring); nothing else about it appears in the auditor. The address
 * is handed over in sessionStorage, which survives signing up, so it never enters a URL. It is
 * written when the invitation shows, not on click: SiteDocumentEnhancements opens account pages as a
 * new document and stops the click before any handler here would run.
 */
export function MonitorCta({ url, signedIn }: { url: string; signedIn: boolean }) {
  const [monitorId, setMonitorId] = useState<string | null>(null)

  useEffect(() => {
    if (!signedIn) return
    let current = true
    import("@/app/actions/page-monitor-actions")
      .then((actions) => actions.findMonitor(url))
      .then((id) => {
        if (current) setMonitorId(id)
      })
      .catch(() => {}) // The invitation is still right: the form says so if the page is already there.
    return () => {
      current = false
    }
  }, [url, signedIn])

  useEffect(() => {
    try {
      window.sessionStorage.setItem(MONITOR_HANDOFF_STORAGE_KEY, url)
    } catch {
      // Storage blocked: the form opens with an empty address.
    }
  }, [url])

  return (
    <section aria-labelledby="monitor-cta-title" className="mt-10 flex flex-col gap-x-10 gap-y-5 rounded-2xl border border-teal-200 bg-teal-50 p-6 dark:border-teal-900 dark:bg-teal-950/40 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 max-w-3xl items-start gap-4">
        <BellRing className="mt-1 h-5 w-5 shrink-0 text-teal-800 dark:text-teal-300" aria-hidden="true" />
        <div className="min-w-0">
          <h2 id="monitor-cta-title" className="font-serif text-xl font-semibold text-slate-900 dark:text-white">
            {monitorId ? "You are monitoring this page" : "Want to monitor this page?"}
          </h2>
          <p className="mt-1 leading-7 text-slate-700 dark:text-slate-300">
            We check it every day and email you when a new critical or serious problem appears.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
        {monitorId ? (
          <Button asChild className="h-11 px-5 text-base">
            <Link href={monitorPath(monitorId)}>Open its dashboard</Link>
          </Button>
        ) : signedIn ? (
          <Button asChild className="h-11 px-5 text-base">
            <Link href={NEW_MONITOR_PATH}>Monitor this page</Link>
          </Button>
        ) : (
          <>
            <Button asChild className="h-11 px-5 text-base">
              <Link href={join("/sign-up")}>Sign up to monitor it</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 bg-white px-5 text-base dark:bg-slate-950">
              <Link href={join("/sign-in")}>Sign in</Link>
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
