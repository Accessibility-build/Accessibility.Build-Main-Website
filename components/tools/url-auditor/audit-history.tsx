"use client"

import { useMemo, useRef, useState } from "react"
import { Loader2, Trash2 } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { cn } from "@/lib/utils"
import type { AuditHistory } from "@/lib/url-accessibility-auditor-types"
import { pageKey } from "@/lib/url-audit/compare"
import { hostOf, plural, scoreBand } from "./meta"

interface AuditHistoryListProps {
  history: AuditHistory | null
  loading: boolean
  onOpen: (auditId: string) => void
  /** Deletes the audit for good. Called only after the confirmation dialog. Resolves to whether it is gone. */
  onDelete: (auditId: string, label: string) => Promise<boolean>
  /** Switches to the Audit tab, offered when there is nothing saved yet. */
  onStartAudit?: () => void
  /** Runs a new audit of a saved page. Offered on each page's latest audit. */
  onCheckAgain?: (url: string) => void
  /** What that costs, for example "5 credits", or null when it is free. */
  checkCost?: string | null
  /** An audit is running, so another cannot start. */
  busy?: boolean
}

interface PendingDelete {
  id: string
  label: string
  url: string
  when: string
}

const formatWhen = (date: Date) => date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })

/**
 * The signed-in user's saved audits. This is the only place an audit can be deleted, and a paid
 * audit is never deleted on one click: the bin button opens a dialog that names the audit and says
 * what is lost. Focus is put somewhere deliberate afterwards (see onCloseAutoFocus).
 */
export function AuditHistoryList({ history, loading, onOpen, onDelete, onStartAudit, onCheckAgain, checkCost, busy }: AuditHistoryListProps) {
  // The audit the dialog is about. It is kept after the dialog closes, so the wording does not
  // change while the dialog fades out; `confirming` is what opens and closes it.
  const [pending, setPending] = useState<PendingDelete | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The bin button that opened the dialog, and whether its audit was then deleted.
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const deletedRef = useRef(false)

  // The list is newest first. For each audit: the finished one before it on the same page, and
  // whether it is that page's latest, which is where "Check again" belongs.
  const runs = useMemo(() => {
    const entries = history?.audits ?? []
    const seen = new Set<string>()
    return new Map(
      entries.map((entry, index) => {
        const key = pageKey(entry.url)
        const latest = !seen.has(key)
        seen.add(key)
        const previous = entries.slice(index + 1).find((other) => other.status === "completed" && pageKey(other.url) === key)
        return [entry.id, { latest, previous }] as const
      }),
    )
  }, [history])

  const confirmDelete = async () => {
    if (!pending || !confirming || deleting) return
    setDeleting(true)
    deletedRef.current = await onDelete(pending.id, pending.label)
    setDeleting(false)
    setConfirming(false)
  }

  if (loading && !history) {
    return (
      <p className="flex items-center justify-center gap-2 py-12 text-sm text-slate-700 dark:text-slate-300">
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        Loading your audits
      </p>
    )
  }

  const audits = history?.audits ?? []

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-slate-200 pb-3 dark:border-slate-800">
        {/* Always present, so focus has somewhere to land after the last audit is deleted. */}
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="rounded font-serif text-xl font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:text-white dark:focus-visible:ring-offset-slate-950"
        >
          Saved audits
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Reopening a saved audit is free.{onCheckAgain && checkCost ? ` Checking a page again uses ${checkCost}.` : ""}
        </p>
      </div>

      {audits.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-slate-200 py-8 dark:border-slate-800">
          <p className="text-sm text-slate-700 dark:text-slate-300">Audits you run while signed in appear here, so you can reopen them without paying again.</p>
          {onStartAudit && (
            <button type="button" onClick={onStartAudit} className="inline-flex h-10 items-center rounded-lg px-1 text-sm font-semibold text-teal-800 underline underline-offset-4 hover:text-teal-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-teal-300 dark:hover:text-teal-200">
              Run an audit
            </button>
          )}
        </div>
      )}

      <AlertDialog
        open={confirming && pending !== null}
        onOpenChange={(open) => {
          // Escape and Cancel close the dialog, except while the delete is on its way.
          if (!open && !deleting) setConfirming(false)
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            // The dialog has no trigger of its own, so focus is placed here: on the list's heading
            // when the audit is gone (its row and button no longer exist), otherwise back on the
            // bin button that opened the dialog.
            event.preventDefault()
            if (deletedRef.current) headingRef.current?.focus()
            else openerRef.current?.focus()
            deletedRef.current = false
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the audit of {pending?.label}?</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-700 dark:text-slate-300">
              This permanently deletes the saved report for <span className="break-all font-medium text-slate-900 dark:text-white">{pending?.url}</span>
              {pending ? `, run on ${pending.when}` : ""}, with all its findings. It cannot be undone, and running the audit again uses credits.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep the audit</AlertDialogCancel>
            <AlertDialogAction
              // The dialog stays open until the server answers, so a failure is not mistaken for success.
              onClick={(event) => {
                event.preventDefault()
                void confirmDelete()
              }}
              aria-disabled={deleting || undefined}
              className="bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-700 dark:bg-red-700 dark:text-white dark:hover:bg-red-800"
            >
              {deleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                  Deleting
                </>
              ) : (
                "Delete audit"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {audits.length > 0 && (
        <ul className="divide-y divide-slate-200 border-b border-slate-200 dark:divide-slate-800 dark:border-slate-800">
          {audits.map((entry) => {
            const finished = entry.status === "completed"
            const band = scoreBand(entry.overallScore ?? 0)
            const when = new Date(entry.processingCompletedAt ?? entry.createdAt)
            const label = entry.title && entry.title !== entry.url ? entry.title : hostOf(entry.url)
            const { latest, previous } = runs.get(entry.id) ?? { latest: false, previous: undefined }
            const severe = [
              entry.criticalCount ? `${entry.criticalCount.toLocaleString("en")} critical` : "",
              entry.seriousCount ? `${entry.seriousCount.toLocaleString("en")} serious` : "",
            ].filter(Boolean).join(", ")
            return (
              // Phones: score, then the page with its result and date beneath, and the bin at the end of the first line.
              // Wider screens: one line per audit in six aligned columns.
              <li key={entry.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)_2.5rem] items-start gap-x-4 gap-y-1 py-4 md:grid-cols-[4rem_minmax(0,1fr)_minmax(8rem,11rem)_minmax(9rem,10rem)_7.5rem_2.5rem] md:items-center md:gap-x-6">
                <p className="row-span-3 md:row-span-1">
                  {finished && entry.overallScore !== undefined ? (
                    <>
                      <span className={cn("text-2xl font-semibold tabular-nums leading-none", band.text)}>{entry.overallScore}</span>
                      <span className="sr-only"> out of 100</span>
                      {previous?.overallScore !== undefined && previous.comparable && entry.comparable && (
                        <span className="mt-1 block text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {previous.overallScore === entry.overallScore ? "same" : `was ${previous.overallScore}`}
                          <span className="sr-only"> in the audit before</span>
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <span className="text-2xl leading-none text-slate-500 dark:text-slate-400" aria-hidden="true">–</span>
                      <span className="sr-only">No score</span>
                    </>
                  )}
                </p>
                <div className="min-w-0 md:col-start-2 md:row-start-1">
                  <button
                    type="button"
                    onClick={() => onOpen(entry.id)}
                    className="line-clamp-2 max-w-full break-words rounded text-left font-medium md:line-clamp-1 text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:text-white dark:focus-visible:ring-offset-slate-950"
                  >
                    {label}
                  </button>
                  <p className="truncate text-sm text-slate-600 dark:text-slate-400">{entry.url}</p>
                </div>
                <p className="col-start-2 text-sm text-slate-700 dark:text-slate-300 md:col-start-3 md:row-start-1">
                  {finished ? plural(entry.totalViolations, "failing rule") : "Did not finish"}
                  {finished && severe ? <span className="block text-xs text-slate-600 dark:text-slate-400">{severe}</span> : null}
                </p>
                <p className="col-start-2 text-sm text-slate-600 dark:text-slate-400 md:col-start-4 md:row-start-1">
                  <time dateTime={when.toISOString()}>{formatWhen(when)}</time>
                </p>
                {onCheckAgain && latest && (
                  <button
                    type="button"
                    onClick={() => onCheckAgain(entry.url)}
                    disabled={busy}
                    aria-label={`Check again: ${label}${checkCost ? `, uses ${checkCost}` : ""}`}
                    className="col-start-2 inline-flex min-h-10 items-center justify-self-start rounded text-sm font-semibold text-teal-800 underline underline-offset-4 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:cursor-not-allowed disabled:opacity-60 dark:text-teal-300 md:col-start-5 md:row-start-1"
                  >
                    Check again
                  </button>
                )}
                {/* Opens the confirmation dialog; nothing is deleted here. */}
                <button
                  type="button"
                  onClick={(event) => {
                    openerRef.current = event.currentTarget
                    deletedRef.current = false
                    setPending({ id: entry.id, label, url: entry.url, when: formatWhen(when) })
                    setConfirming(true)
                  }}
                  aria-label={`Delete the audit of ${label}`}
                  aria-haspopup="dialog"
                  className="col-start-3 row-start-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:text-slate-400 dark:hover:bg-red-950 dark:hover:text-red-300 md:col-start-6"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
