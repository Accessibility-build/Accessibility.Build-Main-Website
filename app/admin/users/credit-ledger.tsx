"use client"

import { useEffect, useId, useState } from "react"
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type LedgerEntry = {
  id: string
  type: string
  status: string
  amount: number
  balanceBefore: number
  balanceAfter: number
  description: string
  toolUsed: string | null
  createdAt: string
}

type LedgerResponse = {
  user: { id: string; email: string; credits: number; totalCreditsEarned: number; totalCreditsUsed: number }
  entries: LedgerEntry[]
  total: number
  limit: number
  offset: number
  error?: string
}

const PAGE_SIZE = 10

/** What a row is, in words. The description column carries the detail. */
function entryLabel(entry: LedgerEntry): string {
  if (entry.type === "purchase") return "Purchase"
  if (entry.type === "bonus") {
    if (entry.amount < 0) return "Removed by admin"
    return entry.description.startsWith("Admin") ? "Granted by admin" : "Bonus"
  }
  if (entry.type === "usage") {
    if (entry.status === "pending") return "Tool use, still running"
    if (entry.status === "cancelled") return "Tool use, returned"
    return "Tool use"
  }
  if (entry.type === "refund") return entry.amount < 0 ? "Taken back after a refund" : "Returned"
  return entry.type
}

/** Signed, with a real minus sign, so the direction does not depend on colour. */
function signed(amount: number): string {
  if (amount > 0) return `+${amount.toLocaleString()}`
  if (amount < 0) return `−${Math.abs(amount).toLocaleString()}`
  return "0"
}

/**
 * One account's credit ledger: every purchase, grant, removal, tool charge and
 * refund, newest first, with the balance after each. Paged on the server.
 */
export function CreditLedger({
  userId,
  userEmail,
  refreshKey = 0,
}: {
  userId: string
  userEmail: string
  /** Change it to reload, for example after credits were granted. */
  refreshKey?: number
}) {
  const headingId = useId()
  const [page, setPage] = useState(0)
  const [retry, setRetry] = useState(0)
  // The answer to one request, tagged with the request it answers. While the tag is behind the
  // current request the ledger is loading, and the previous page stays on screen until it arrives.
  const [result, setResult] = useState<{ key: string; data: LedgerResponse | null; error: string | null } | null>(null)

  const requestKey = `${userId}:${page}:${refreshKey}:${retry}`

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) })
        const response = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/credits?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        })
        const payload = (await response.json().catch(() => ({}))) as LedgerResponse
        if (!response.ok) throw new Error(payload.error || "The ledger could not be loaded.")
        setResult({ key: requestKey, data: payload, error: null })
      } catch (caught) {
        if (controller.signal.aborted) return
        setResult((previous) => ({
          key: requestKey,
          data: previous?.data ?? null,
          error: caught instanceof Error ? caught.message : "The ledger could not be loaded.",
        }))
      }
    }

    void load()
    return () => controller.abort()
  }, [userId, page, requestKey])

  const loading = result?.key !== requestKey
  const data = result?.data ?? null
  const error = loading ? null : (result?.error ?? null)

  const total = data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const first = total === 0 ? 0 : page * PAGE_SIZE + 1
  const last = Math.min((page + 1) * PAGE_SIZE, total)

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <div>
        <h3 id={headingId} className="text-base font-semibold text-slate-900 dark:text-white">
          Credit ledger
        </h3>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Every change to this balance, newest first. The last column is the balance straight after each change, which
          is how a question about the current balance is answered.
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          <p>{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setRetry((count) => count + 1)}>
            Try again
          </Button>
        </div>
      ) : null}

      {/* tabIndex makes the scrolling table reachable by keyboard; relative keeps visually hidden text inside it. */}
      <div
        role="region"
        aria-label={`Credit ledger for ${userEmail}`}
        tabIndex={0}
        className="relative overflow-x-auto rounded-md border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-slate-800"
      >
        <table className="w-full min-w-[640px] text-left text-sm" aria-busy={loading}>
          <caption className="sr-only">
            Credit ledger for {userEmail}, newest first
          </caption>
          <thead className="bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-white">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Date</th>
              <th scope="col" className="px-3 py-2 font-semibold">Type</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Amount</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Balance after</th>
              <th scope="col" className="px-3 py-2 font-semibold">Description</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
            {data && data.entries.length > 0 ? (
              data.entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="whitespace-nowrap px-3 py-2">
                    <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleString()}</time>
                  </td>
                  <td className="px-3 py-2">{entryLabel(entry)}</td>
                  <td
                    className={cn(
                      "whitespace-nowrap px-3 py-2 text-right font-medium tabular-nums",
                      entry.amount > 0 && "text-emerald-800 dark:text-emerald-300",
                      entry.amount < 0 && "text-red-800 dark:text-red-300"
                    )}
                  >
                    {signed(entry.amount)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                    {entry.balanceAfter.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 [overflow-wrap:anywhere]">{entry.description}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-slate-600 dark:text-slate-300">
                  {loading ? "Loading the ledger" : error ? "The ledger is not available." : "No credit changes are recorded for this account."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Announces the first load and every page change. */}
        <p role="status" className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {loading
            ? "Loading the ledger"
            : total === 0
              ? "No entries"
              : `Showing ${first.toLocaleString()} to ${last.toLocaleString()} of ${total.toLocaleString()} entries`}
        </p>
        {pageCount > 1 ? (
          // aria-disabled, not disabled: the button that was just pressed keeps focus at either end.
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              aria-disabled={page === 0 ? true : undefined}
              onClick={() => {
                if (!loading) setPage((current) => Math.max(0, current - 1))
              }}
            >
              <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
              Newer
            </Button>
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Page {page + 1} of {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
              aria-disabled={page >= pageCount - 1 ? true : undefined}
              onClick={() => {
                if (!loading) setPage((current) => Math.min(pageCount - 1, current + 1))
              }}
            >
              Older
              <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  )
}
