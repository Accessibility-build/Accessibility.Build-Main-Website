"use client"

import { useRef, useState } from "react"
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
import { hostOf, plural, scoreBand } from "./meta"

interface AuditHistoryListProps {
  history: AuditHistory | null
  loading: boolean
  onOpen: (auditId: string) => void
  /** Deletes the audit for good. Called only after the confirmation dialog. Resolves to whether it is gone. */
  onDelete: (auditId: string, label: string) => Promise<boolean>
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
export function AuditHistoryList({ history, loading, onOpen, onDelete }: AuditHistoryListProps) {
  // The audit the dialog is about. It is kept after the dialog closes, so the wording does not
  // change while the dialog fades out; `confirming` is what opens and closes it.
  const [pending, setPending] = useState<PendingDelete | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The bin button that opened the dialog, and whether its audit was then deleted.
  const openerRef = useRef<HTMLButtonElement | null>(null)
  const deletedRef = useRef(false)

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
    <div className="mx-auto max-w-4xl">
      {/* Always present, so focus has somewhere to land after the last audit is deleted. */}
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="mb-4 rounded font-serif text-2xl font-semibold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:text-white dark:focus-visible:ring-offset-slate-950"
      >
        Your recent audits
      </h2>

      {audits.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-12 text-center text-sm text-slate-700 dark:border-slate-700 dark:text-slate-300">Audits you run while signed in appear here, so you can reopen them without paying again.</p>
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
      <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {audits.map((entry) => {
          const score = entry.overallScore ?? 0
          const band = scoreBand(score)
          const when = new Date(entry.processingCompletedAt ?? entry.createdAt)
          const label = entry.title || hostOf(entry.url)
          return (
            <li key={entry.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4">
              <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 text-base font-bold tabular-nums", band.text, "border-current")} aria-hidden="true">
                {entry.overallScore ?? "–"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900 dark:text-white">
                  {entry.title || hostOf(entry.url)}
                  <span className="sr-only">, score {entry.overallScore ?? "not available"} of 100</span>
                </p>
                <p className="truncate text-sm text-slate-600 dark:text-slate-400">{entry.url}</p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  <time dateTime={when.toISOString()}>{formatWhen(when)}</time> · {plural(entry.totalViolations, "failing rule")}
                  {entry.criticalCount ? `, ${entry.criticalCount} critical` : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => onOpen(entry.id)} className="inline-flex h-10 items-center rounded-lg border border-slate-300 px-3.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800" aria-label={`Open the audit of ${label}`}>
                  Open
                </button>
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-red-950 dark:hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      )}
    </div>
  )
}
