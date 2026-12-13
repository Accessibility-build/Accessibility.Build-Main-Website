"use client"

import { useEffect, useId, useState } from 'react'
import { toast } from 'sonner'
import { ChevronLeft, ChevronRight, Download, Filter, Loader2, RefreshCw, Shield } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { downloadCsv } from '@/app/admin/users/download'
import { cn } from '@/lib/utils'

interface AuditEntry {
  id: string
  adminId: string
  adminEmail: string
  action: string
  targetUserId?: string
  /** The account's email now, when the entry names an account that still exists. */
  targetEmail?: string
  details: Record<string, unknown>
  timestamp: string
}

interface AuditResponse {
  actions?: AuditEntry[]
  total?: number
  actionTypes?: Array<{ action: string; count: number }>
  canRecord?: boolean
  error?: string
}

type AuditFilters = { action: string; from: string; to: string }

const PAGE_SIZE = 50
const NO_FILTERS: AuditFilters = { action: 'all', from: '', to: '' }

const ACTION_LABELS: Record<string, string> = {
  credit_assignment: 'Credits granted',
  credit_removal: 'Credits removed',
  bulk_credit_assignment: 'Bulk credit grant',
  user_status_update: 'Account status changed',
  marketing_campaign_batch: 'Campaign batch sent',
  marketing_campaign_halted: 'Campaign paused by the email service',
  marketing_campaign_sent: 'Campaign finished',
  marketing_test_email_sent: 'Campaign test email sent',
  course_licence_granted: 'Course licence granted',
  course_licence_revoked: 'Course licence revoked',
}

function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())
}

/** The query string a set of filters sends. The list and the CSV export use the same one. */
function filterParams(filters: AuditFilters): URLSearchParams {
  const params = new URLSearchParams()
  if (filters.action !== 'all') params.set('action', filters.action)
  if (filters.from) params.set('from', filters.from)
  if (filters.to) params.set('to', filters.to)
  return params
}

/** Shown in UTC, as the date filters and the CSV are. */
const utcTime = (value: string) =>
  new Date(value).toLocaleString('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : typeof value === 'number' ? value.toLocaleString() : null
const amount = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)

/** Identifiers for machines. They stay in "All recorded details". */
const MACHINE_KEYS = new Set([
  'cursor',
  'contentHash',
  'runKey',
  'idempotencyKey',
  'resendId',
  'failedUserIds',
  'targetUserId',
  'targetEmail',
  'licenceId',
  'campaignId',
  'batch',
])

const humanKey = (key: string) =>
  key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/^\w/, (letter) => letter.toUpperCase())

/** One sentence on what an entry did. Unknown actions list their readable details. */
function describe(entry: AuditEntry): string {
  const details = entry.details
  const reason = text(details.reason)
  const withReason = (sentence: string) => (reason ? `${sentence} Reason: ${reason}` : sentence)

  switch (entry.action) {
    case 'credit_assignment':
    case 'credit_removal': {
      const change = amount(details.amount)
      const before = amount(details.balanceBefore)
      const after = amount(details.balanceAfter)
      const head =
        change === null
          ? 'Credits changed.'
          : `${change > 0 ? 'Granted' : 'Removed'} ${Math.abs(change).toLocaleString()} credits.`
      const balance = before !== null && after !== null ? ` Balance ${before.toLocaleString()} to ${after.toLocaleString()}.` : ''
      return withReason(head + balance)
    }
    case 'bulk_credit_assignment': {
      const each = amount(details.amount) ?? 0
      const granted = amount(details.success) ?? 0
      const accounts = amount(details.totalUsers) ?? 0
      const already = amount(details.alreadyGranted) ?? 0
      const failed = amount(details.failed) ?? 0
      let sentence = `${each.toLocaleString()} credits each to ${granted.toLocaleString()} of ${accounts.toLocaleString()} accounts in one request (${(granted * each).toLocaleString()} in total).`
      if (already > 0) sentence += ` ${already.toLocaleString()} already had this grant and were not granted again.`
      if (failed > 0) sentence += ` ${failed.toLocaleString()} could not be granted.`
      return withReason(sentence)
    }
    case 'user_status_update': {
      const to = text(details.newStatus) ?? 'unknown'
      const from = text(details.previousStatus)
      return withReason(from ? `Changed from ${from} to ${to}.` : `Set to ${to}.`)
    }
    case 'marketing_campaign_batch':
    case 'marketing_campaign_halted':
    case 'marketing_campaign_sent': {
      const subject = text(details.subject)
      const sent = amount(details.sentRecipientCount) ?? 0
      const failed = amount(details.failedRecipientCount) ?? 0
      const remaining = amount(details.remainingRecipientCount) ?? 0
      let sentence = `${subject ? `“${subject}”: ` : ''}${sent.toLocaleString()} sent so far, ${failed.toLocaleString()} failed, ${remaining.toLocaleString()} still to go.`
      const halt = text(details.haltReason)
      if (halt) sentence += ` Paused: ${halt}`
      return withReason(sentence)
    }
    case 'marketing_test_email_sent': {
      const subject = text(details.subject)
      const recipient = text(details.recipient)
      return `Test${subject ? ` of “${subject}”` : ''} sent${recipient ? ` to ${recipient}` : ''}.`
    }
    case 'course_licence_granted':
    case 'course_licence_revoked': {
      const type = text(details.licenceType)
      const course = text(details.courseSlug) ?? 'a course'
      const seats = amount(details.seats)
      const owner = text(details.ownerEmail)
      const sentence = `${type ? `${type.charAt(0).toUpperCase()}${type.slice(1)} licence` : 'Licence'} for ${course}${seats !== null && seats > 1 ? ` (${seats} seats)` : ''}${owner ? `, owned by ${owner}` : ''}.`
      if (entry.action === 'course_licence_revoked') return withReason(sentence)
      const note = text(details.note)
      return note ? `${sentence} Note: ${note}` : sentence
    }
    default: {
      const parts = Object.entries(details)
        .filter(
          ([key, value]) =>
            !MACHINE_KEYS.has(key) &&
            (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') &&
            String(value).length <= 200
        )
        .slice(0, 6)
        .map(([key, value]) => `${humanKey(key)}: ${String(value)}`)
      return parts.length > 0 ? `${parts.join('; ')}.` : 'No readable details were recorded.'
    }
  }
}

/** The account an entry is about: its email now, else the one recorded at the time. */
function entryAccount(entry: AuditEntry): string | null {
  return entry.targetEmail ?? text(entry.details.targetEmail) ?? text(entry.details.ownerEmail) ?? text(entry.details.recipient)
}

export function AdminAuditLogClient() {
  const id = useId()
  // What is in the form, and what was applied. The list follows the applied filters.
  const [draft, setDraft] = useState<AuditFilters>(NO_FILTERS)
  const [filters, setFilters] = useState<AuditFilters>(NO_FILTERS)
  const [draftError, setDraftError] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const [reloadCount, setReloadCount] = useState(0)
  const [exporting, setExporting] = useState(false)
  const [result, setResult] = useState<{
    key: string
    entries: AuditEntry[]
    total: number
    actionTypes: Array<{ action: string; count: number }>
    canRecord: boolean | null
    error: string | null
  } | null>(null)

  const requestKey = JSON.stringify([filters, page, reloadCount])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const params = filterParams(filters)
        params.set('limit', String(PAGE_SIZE))
        params.set('offset', String(page * PAGE_SIZE))
        const response = await fetch(`/api/admin/audit-log?${params}`, { cache: 'no-store', signal: controller.signal })
        const data = (await response.json().catch(() => ({}))) as AuditResponse
        if (!response.ok || !Array.isArray(data.actions)) throw new Error(data.error || 'The audit log could not be loaded.')

        setResult({
          key: requestKey,
          entries: data.actions,
          total: Number(data.total) || 0,
          actionTypes: Array.isArray(data.actionTypes) ? data.actionTypes : [],
          canRecord: typeof data.canRecord === 'boolean' ? data.canRecord : null,
          error: null,
        })
      } catch (error) {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'The audit log could not be loaded.'
        setResult((previous) => ({
          key: requestKey,
          entries: previous?.entries ?? [],
          total: previous?.total ?? 0,
          actionTypes: previous?.actionTypes ?? [],
          canRecord: previous?.canRecord ?? null,
          error: message,
        }))
        toast.error('Audit log not loaded', { description: message })
      }
    }

    void load()
    return () => controller.abort()
  }, [filters, page, requestKey])

  const loading = result?.key !== requestKey
  const entries = result?.entries ?? []
  const total = result?.total ?? 0
  const actionTypes = result?.actionTypes ?? []
  const canRecord = result?.canRecord ?? null
  const fetchError = loading ? null : (result?.error ?? null)

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const first = total === 0 ? 0 : page * PAGE_SIZE + 1
  const last = Math.min((page + 1) * PAGE_SIZE, total)
  const filtered = filters.action !== 'all' || Boolean(filters.from) || Boolean(filters.to)
  const draftChanged = JSON.stringify(draft) !== JSON.stringify(filters)
  const filterSummary = [
    filters.action !== 'all' ? `action ${actionLabel(filters.action)}` : null,
    filters.from ? `from ${filters.from}` : null,
    filters.to ? `to ${filters.to}` : null,
  ]
    .filter(Boolean)
    .join(', ')

  // The filter lists every action in the log, plus the chosen one if the log no longer has it.
  const actionOptions =
    draft.action !== 'all' && !actionTypes.some((type) => type.action === draft.action)
      ? [...actionTypes, { action: draft.action, count: 0 }]
      : actionTypes

  const reload = () => {
    if (!loading) setReloadCount((count) => count + 1)
  }

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault()
    if (draft.from && draft.to && draft.from > draft.to) {
      setDraftError('The start date is after the end date.')
      return
    }
    setDraftError(null)
    if (!draftChanged && page === 0) reload()
    else {
      setFilters(draft)
      setPage(0)
    }
  }

  const clearFilters = () => {
    setDraft(NO_FILTERS)
    setDraftError(null)
    setFilters(NO_FILTERS)
    setPage(0)
  }

  const goToPage = (next: number) => {
    if (loading || next < 0 || next >= pageCount || next === page) return
    setPage(next)
  }

  const exportCsv = async () => {
    if (exporting || total === 0) return
    setExporting(true)
    try {
      const params = filterParams(filters)
      params.set('format', 'csv')
      const file = await downloadCsv(`/api/admin/audit-log?${params}`, `audit-log-${new Date().toISOString().slice(0, 10)}.csv`)
      if (file.truncated) {
        toast.warning('Export cut short', {
          description: `${file.fileName} has the newest ${file.rows.toLocaleString()} of ${file.total.toLocaleString()} matching entries. Narrow the dates to export the rest.`,
          duration: 15000,
        })
      } else {
        toast.success(`Exported ${file.rows.toLocaleString()} ${file.rows === 1 ? 'entry' : 'entries'}`, {
          description: filtered
            ? `${file.fileName} has every entry that matches the filters (${filterSummary}), not only this page.`
            : `${file.fileName} has the whole log.`,
        })
      }
    } catch (error) {
      toast.error('Export failed', { description: error instanceof Error ? error.message : 'The CSV file could not be made.' })
    } finally {
      setExporting(false)
    }
  }

  const captionId = `${id}-caption`
  const dateErrorId = `${id}-date-error`
  const secondaryText = 'text-slate-600 dark:text-slate-300'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Monitoring"
        title="Audit log"
        description="Changes made from the admin screens, newest first. The filters and the CSV export run on the server, so they cover the whole log, not one page."
        actions={
          <>
            <Button variant="outline" size="sm" aria-disabled={loading || undefined} onClick={reload}>
              <RefreshCw className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-disabled={exporting || total === 0 || undefined}
              onClick={() => void exportCsv()}
            >
              {exporting ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              {exporting
                ? 'Exporting'
                : `Export ${total.toLocaleString()} ${filtered ? 'matching ' : ''}${total === 1 ? 'entry' : 'entries'} as CSV`}
            </Button>
          </>
        }
      />

      {canRecord === false ? (
        <div
          role="alert"
          className="rounded-md border-2 border-amber-500 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="font-semibold">New actions are not being recorded</p>
          <p className="mt-1">
            Entries are written against your admin account&apos;s row in the users table, and that row does not exist.
            Until it does, nothing you change is added here (the server log keeps a line starting &ldquo;[admin-audit]
            NOT RECORDED&rdquo; for each change instead) and marketing campaigns cannot be sent. Open the site dashboard
            once while signed in to create the row.
          </p>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>What this log covers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm leading-6 text-slate-800 dark:text-slate-200">
          <p>
            An entry is written when an admin screen changes something: credit grants and removals (single and bulk),
            account status changes, marketing campaign batches and test emails, course licence grants and revocations,
            billing order fixes, prospect emails and status changes, and unlimited access grants. The action filter lists
            every kind of entry the log holds.
          </p>
          <p>
            It does not cover sign-ins or page views, purchases and refunds handled by the payment webhook, changes made
            in Clerk, Dodo or directly in the database, invoices (each invoice keeps its own activity list) or
            certificates (each keeps its own history).
          </p>
          <p>
            Times are in UTC, and the date filters use UTC days. If an entry could not be written, the server log has a
            line starting &ldquo;[admin-audit] NOT RECORDED&rdquo; with the action and its details.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" aria-hidden="true" />
            Filters
          </CardTitle>
          <CardDescription>Choose an action, dates or both, then apply. Both dates are included.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={applyFilters} noValidate className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
            <div className="space-y-1.5">
              <Label htmlFor={`${id}-action`}>Action</Label>
              <select
                id={`${id}-action`}
                value={draft.action}
                onChange={(event) => setDraft((current) => ({ ...current, action: event.target.value }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 md:w-80"
              >
                <option value="all">All actions</option>
                {actionOptions.map((type) => (
                  <option key={type.action} value={type.action}>
                    {actionLabel(type.action)} ({type.count.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-from`}>From (UTC day)</Label>
              <Input
                id={`${id}-from`}
                type="date"
                className="md:w-44"
                value={draft.from}
                max={draft.to || undefined}
                onChange={(event) => setDraft((current) => ({ ...current, from: event.target.value }))}
                aria-invalid={draftError ? true : undefined}
                aria-describedby={draftError ? dateErrorId : undefined}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-to`}>To (UTC day)</Label>
              <Input
                id={`${id}-to`}
                type="date"
                className="md:w-44"
                value={draft.to}
                min={draft.from || undefined}
                onChange={(event) => setDraft((current) => ({ ...current, to: event.target.value }))}
                aria-invalid={draftError ? true : undefined}
                aria-describedby={draftError ? dateErrorId : undefined}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit">Apply filters</Button>
              {filtered || draftChanged ? (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          </form>
          {/* Always in the page, so the error is announced when it appears. */}
          <div role="alert">
            {draftError ? (
              <p id={dateErrorId} className="text-sm text-red-700 dark:text-red-300">
                {draftError}
              </p>
            ) : null}
          </div>
          {draftChanged && !draftError ? (
            <p className={cn('text-sm', secondaryText)}>The list below still shows the last applied filters.</p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" aria-hidden="true" />
            Entries
          </CardTitle>
          <CardDescription>Newest first, {PAGE_SIZE} to a page.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {fetchError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
            >
              <p>
                <strong>The audit log could not be loaded.</strong> {fetchError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={() => setReloadCount((count) => count + 1)}>
                Try again
              </Button>
            </div>
          ) : null}

          {/* tabIndex makes the scrolling table reachable by keyboard; relative keeps visually hidden text inside it. */}
          <div
            role="region"
            aria-labelledby={captionId}
            tabIndex={0}
            className="relative overflow-x-auto rounded-md border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-slate-800"
          >
            <table className="w-full min-w-[860px] text-left text-sm" aria-busy={loading}>
              <caption id={captionId} className="sr-only">
                Audit log entries{filterSummary ? `, ${filterSummary}` : ''}, newest first. Page {page + 1} of {pageCount}.
              </caption>
              <thead className="bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-white">
                <tr>
                  <th scope="col" className="px-3 py-2 font-semibold">Time (UTC)</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Action</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Admin</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Account</th>
                  <th scope="col" className="px-3 py-2 font-semibold">What happened</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                {entries.length === 0 ? (
                  <tr>
                    <td colSpan={5} className={cn('px-3 py-8 text-center', secondaryText)}>
                      {loading
                        ? 'Loading entries'
                        : fetchError
                          ? 'The audit log is not available.'
                          : filtered
                            ? 'No entries match the filters.'
                            : 'The audit log has no entries yet.'}
                    </td>
                  </tr>
                ) : (
                  entries.map((entry) => {
                    const account = entryAccount(entry)
                    return (
                      <tr key={entry.id}>
                        <td className="whitespace-nowrap px-3 py-2 align-top">
                          <time dateTime={entry.timestamp}>{utcTime(entry.timestamp)}</time>
                        </td>
                        <th scope="row" className="px-3 py-2 text-left align-top font-medium text-slate-900 dark:text-white">
                          {actionLabel(entry.action)}
                          <span className={cn('block font-mono text-xs font-normal', secondaryText)}>{entry.action}</span>
                        </th>
                        <td className="px-3 py-2 align-top [overflow-wrap:anywhere]">{entry.adminEmail || entry.adminId}</td>
                        <td className="px-3 py-2 align-top [overflow-wrap:anywhere]">
                          {account ?? <span className={secondaryText}>None</span>}
                        </td>
                        <td className="px-3 py-2 align-top">
                          <p className="[overflow-wrap:anywhere]">{describe(entry)}</p>
                          <details className="mt-1">
                            <summary className="inline-flex min-h-[24px] cursor-pointer items-center text-sm font-medium text-slate-700 underline underline-offset-2 dark:text-slate-300">
                              All recorded details
                            </summary>
                            <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-100 p-2 font-mono text-xs text-slate-900 [overflow-wrap:anywhere] dark:bg-slate-900 dark:text-slate-100">
                              {JSON.stringify(entry.details, null, 2)}
                            </pre>
                          </details>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Announces each load: the first, every page change and every new filter. */}
            <p role="status" className={cn('flex items-center gap-2 text-sm', secondaryText)}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {loading
                ? 'Loading entries'
                : total === 0
                  ? filtered
                    ? 'No entries match the filters'
                    : 'No entries'
                  : `Showing ${first.toLocaleString()} to ${last.toLocaleString()} of ${total.toLocaleString()} ${total === 1 ? 'entry' : 'entries'}${filterSummary ? `, ${filterSummary}` : ''}`}
            </p>
            {pageCount > 1 ? (
              // aria-disabled, not disabled: the button that was just pressed keeps focus at either end.
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  aria-disabled={page === 0 || undefined}
                  onClick={() => goToPage(page - 1)}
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
                  aria-disabled={page >= pageCount - 1 || undefined}
                  onClick={() => goToPage(page + 1)}
                >
                  Older
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
