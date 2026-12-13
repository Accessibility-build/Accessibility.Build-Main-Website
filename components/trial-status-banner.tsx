"use client"

import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { ArrowRight, Sparkles, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { useTrialStatus } from "@/hooks/use-trial-status"

/**
 * The guest allowance, as GET /api/trial-status reports it. Nothing about the allowance is written
 * here: the size of it, what is left and when more opens all come from the API, and the free uses
 * are counted over a rolling 24 hours, not a calendar day.
 */
export default function TrialStatusBanner() {
  const { isSignedIn } = useUser()
  const { trialStatus } = useTrialStatus()

  const statuses = Object.values(trialStatus)
  if (isSignedIn || statuses.length === 0) return null

  // The allowance is shared, so the tool with the least left is what the visitor really has.
  const remaining = Math.min(...statuses.map((status) => status.remaining))
  const limit = Math.max(...statuses.map((status) => status.limit ?? 0))
  const used = Math.max(0, limit - remaining)
  // When nothing is left, the API's own sentence says why and when the next free use opens.
  const closed = statuses.find((status) => !status.allowed)
  const summary =
    remaining > 0 && limit > 0
      ? `${remaining} of ${limit} shared AI tool uses left. Each one comes back 24 hours after it is used.`
      : closed?.message || "Your free AI tool uses are used up for now. Each one comes back 24 hours after it was used."

  return (
    <section
      aria-labelledby="guest-access-heading"
      className="rounded-lg border border-teal-200 bg-teal-50 p-5 dark:border-teal-900 dark:bg-teal-950/30"
    >
      <div className="grid max-w-3xl gap-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white text-teal-700 dark:bg-slate-900 dark:text-teal-300">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 id="guest-access-heading" className="font-semibold text-slate-950 dark:text-white">
              Guest trial access
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300">{summary}</p>
            {limit > 0 && (
              <Progress
                value={Math.min(100, (used / limit) * 100)}
                aria-label={`${used} of ${limit} guest uses used in the last 24 hours`}
                className="mt-3 h-1.5 max-w-sm"
              />
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button asChild size="sm" className="bg-teal-700 text-white hover:bg-teal-800">
            <Link href="/sign-up">
              <UserPlus aria-hidden="true" />
              Create account
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in">
              Sign in
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
