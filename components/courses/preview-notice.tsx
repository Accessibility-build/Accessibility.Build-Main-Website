import Link from "next/link"
import { cn } from "@/lib/utils"

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

/**
 * Shown to someone reading the course through a guest preview link: on the course home page,
 * and in place of the final exam and certificate pages, which are for licence holders.
 */
export function PreviewNotice({ until, locked, homeRoute, className }: { until: Date; locked?: "exam" | "certificate"; homeRoute?: string; className?: string }) {
  const date = dateFormat.format(until)
  return (
    <div role="note" aria-label="Guest preview" className={cn("rounded-xl border-2 border-blue-700 bg-blue-50 p-5 text-slate-900 dark:border-blue-400 dark:bg-slate-900 dark:text-white", className)}>
      {locked ? (
        <>
          <h1 className="text-2xl font-bold">{locked === "exam" ? "The final exam is not part of a guest preview" : "Certificates are not part of a guest preview"}</h1>
          <p className="mt-2 text-slate-700 dark:text-slate-300">
            You can read every lesson and try every activity until {date}. The {locked === "exam" ? "final exam" : "certificate"} is for people with a licence.
          </p>
          {homeRoute ? (
            <p className="mt-4">
              <Link href={homeRoute} className="inline-flex min-h-[44px] items-center font-semibold text-blue-800 underline underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-blue-300">
                Back to the course
              </Link>
            </p>
          ) : null}
        </>
      ) : (
        <>
          <p className="font-semibold">You are reading this course with a guest preview.</p>
          <p className="mt-1 text-slate-700 dark:text-slate-300">
            Every lesson, activity and download is open to you until {date}. The final exam and certificate are for people with a licence.
          </p>
        </>
      )}
    </div>
  )
}
