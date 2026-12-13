"use client"

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { toast } from 'sonner'
import { formatDistanceToNow } from 'date-fns'
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Eye,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { AdjustCreditsDialog, type CreditTarget } from '@/app/admin/users/adjust-credits-dialog'
import { CreditLedger } from '@/app/admin/users/credit-ledger'
import { downloadCsv } from '@/app/admin/users/download'
import { BulkGrantDialog, BulkGrantProgress, useBulkGrantRunner } from '@/app/admin/credits/bulk-grant-dialog'
import { cn } from '@/lib/utils'

interface AdminUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  profileImageUrl: string | null
  credits: number
  totalCreditsEarned: number
  totalCreditsUsed: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  totalToolUsage: number
  totalAudits: number
  mostUsedTool?: string | null
}

type StatusFilter = 'all' | 'true' | 'false'
type SortBy = 'created' | 'email' | 'credits' | 'name'
type SortOrder = 'asc' | 'desc'

type UsersQuery = {
  /** The search that was submitted, not what is in the box. */
  search: string
  status: StatusFilter
  sortBy: SortBy
  sortOrder: SortOrder
  page: number
}

const PAGE_SIZE = 50
const STATUS_REASON_MAX_LENGTH = 500

const SORT_LABELS: Record<SortBy, string> = {
  created: 'date joined',
  email: 'email',
  credits: 'credits',
  name: 'first name',
}

const plural = (count: number, one: string, many: string) => `${count.toLocaleString()} ${count === 1 ? one : many}`

function displayName(user: AdminUser): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ').trim() || user.email
}

/** Counts come back from SQL as text; the screen does arithmetic and plurals with them. */
function normalizeUser(user: AdminUser): AdminUser {
  return {
    ...user,
    credits: Number(user.credits) || 0,
    totalCreditsEarned: Number(user.totalCreditsEarned) || 0,
    totalCreditsUsed: Number(user.totalCreditsUsed) || 0,
    totalToolUsage: Number(user.totalToolUsage) || 0,
    totalAudits: Number(user.totalAudits) || 0,
  }
}

const toCreditTarget = (user: AdminUser): CreditTarget => ({ id: user.id, email: user.email, credits: user.credits })

const humanTool = (tool: string) => tool.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase())

export function AdminUsersClient() {
  const id = useId()
  const [searchInput, setSearchInput] = useState('')
  const [query, setQuery] = useState<UsersQuery>({ search: '', status: 'all', sortBy: 'created', sortOrder: 'desc', page: 1 })
  const [reloadCount, setReloadCount] = useState(0)
  // The answer to one request, tagged with the request it answers. While the tag is behind the
  // current request the list is loading, and the previous page stays on screen until it arrives.
  const [result, setResult] = useState<{ key: string; users: AdminUser[]; total: number; error: string | null } | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [detailsSnapshot, setDetailsSnapshot] = useState<AdminUser | null>(null)
  const [ledgerRefresh, setLedgerRefresh] = useState(0)
  const [creditTarget, setCreditTarget] = useState<CreditTarget | null>(null)
  const [statusOpen, setStatusOpen] = useState(false)
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null)
  const [statusReason, setStatusReason] = useState('')
  const [statusError, setStatusError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkAccounts, setBulkAccounts] = useState<AdminUser[]>([])
  const [exporting, setExporting] = useState(false)
  // A confirmed bulk grant clears the selection, which removes the button that opened the dialog,
  // so focus goes to the progress heading instead.
  const progressHeadingRef = useRef<HTMLHeadingElement>(null)
  const focusProgressOnClose = useRef(false)

  const requestKey = JSON.stringify([query, reloadCount])

  useEffect(() => {
    const controller = new AbortController()

    const load = async () => {
      try {
        const params = new URLSearchParams({
          limit: String(PAGE_SIZE),
          offset: String((query.page - 1) * PAGE_SIZE),
          sortBy: query.sortBy,
          sortOrder: query.sortOrder,
        })
        if (query.search) params.set('search', query.search)
        if (query.status !== 'all') params.set('isActive', query.status)

        const response = await fetch(`/api/admin/users?${params}`, { cache: 'no-store', signal: controller.signal })
        const data = (await response.json().catch(() => ({}))) as { users?: AdminUser[]; total?: number; error?: string }
        if (!response.ok || !Array.isArray(data.users)) throw new Error(data.error || 'The accounts could not be loaded.')

        setResult({ key: requestKey, users: data.users.map(normalizeUser), total: Number(data.total) || 0, error: null })
      } catch (error) {
        if (controller.signal.aborted) return
        const message = error instanceof Error ? error.message : 'The accounts could not be loaded.'
        setResult((previous) => ({ key: requestKey, users: previous?.users ?? [], total: previous?.total ?? 0, error: message }))
        toast.error('Accounts not loaded', { description: message })
      }
    }

    void load()
    return () => controller.abort()
  }, [query, requestKey])

  const loading = result?.key !== requestKey
  const users = result?.users ?? []
  const total = result?.total ?? 0
  const fetchError = loading ? null : (result?.error ?? null)

  const reload = useCallback(() => setReloadCount((count) => count + 1), [])
  const bulk = useBulkGrantRunner(reload)

  /** A new search, filter or sort starts again at page 1 with nothing selected. */
  const changeQuery = (change: Partial<UsersQuery>) => {
    setSelectedIds([])
    setQuery((current) => ({ ...current, page: 1, ...change }))
  }

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const search = searchInput.trim()
    if (search === query.search && query.page === 1) reload()
    else changeQuery({ search })
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const first = total === 0 ? 0 : (query.page - 1) * PAGE_SIZE + 1
  const last = Math.min(query.page * PAGE_SIZE, total)

  const goToPage = (page: number) => {
    if (loading || page < 1 || page > totalPages || page === query.page) return
    setSelectedIds([])
    setQuery((current) => ({ ...current, page }))
  }

  const pageIds = users.map((user) => user.id)
  const selectedAccounts = users.filter((user) => selectedIds.includes(user.id))
  const allSelected = pageIds.length > 0 && selectedAccounts.length === pageIds.length
  const someSelected = selectedAccounts.length > 0 && !allSelected

  const toggleSelected = (userId: string, checked: boolean) => {
    setSelectedIds((current) => (checked ? [...new Set([...current, userId])] : current.filter((entry) => entry !== userId)))
  }

  // The details dialog follows the list, so a credit change shows straight away. The snapshot
  // keeps it on screen when a reload drops the account from the page (for example a status filter).
  const detailsUser = detailsId ? (users.find((user) => user.id === detailsId) ?? detailsSnapshot) : detailsSnapshot

  const openDetails = (user: AdminUser) => {
    setDetailsSnapshot(user)
    setDetailsId(user.id)
  }

  const openStatusChange = (user: AdminUser) => {
    setStatusTarget(user)
    setStatusReason('')
    setStatusError(null)
    setStatusOpen(true)
  }

  const confirmStatusChange = async () => {
    if (!statusTarget || statusBusy) return
    const target = statusTarget
    const isActive = !target.isActive
    setStatusBusy(true)
    setStatusError(null)

    try {
      const response = await fetch(`/api/admin/users/${encodeURIComponent(target.id)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive, reason: statusReason.trim() || undefined }),
      })
      const data = (await response.json().catch(() => ({}))) as { error?: string; message?: string; changed?: boolean }
      if (!response.ok) throw new Error(data.error || 'The account status could not be changed.')

      if (data.changed === false) {
        toast.info('Nothing changed', { description: data.message })
      } else {
        toast.success(isActive ? 'Account activated' : 'Account deactivated', { description: data.message })
      }
      // The details dialog falls back to this copy if the reload drops the account from the page.
      setDetailsSnapshot((current) => (current && current.id === target.id ? { ...current, isActive } : current))
      setStatusOpen(false)
      reload()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The account status could not be changed.'
      setStatusError(message)
      toast.error('Account status not changed', { description: message })
    } finally {
      setStatusBusy(false)
    }
  }

  const exportCsv = async () => {
    if (exporting || total === 0) return
    setExporting(true)
    try {
      const params = new URLSearchParams({ sortBy: query.sortBy, sortOrder: query.sortOrder })
      if (query.search) params.set('search', query.search)
      if (query.status !== 'all') params.set('isActive', query.status)

      const file = await downloadCsv(
        `/api/admin/users/export?${params}`,
        `users-export-${new Date().toISOString().slice(0, 10)}.csv`
      )
      if (file.truncated) {
        toast.warning('Export cut short', {
          description: `${file.fileName} has the first ${plural(file.rows, 'account', 'accounts')} of ${file.total.toLocaleString()} that match. Narrow the search to export the rest.`,
          duration: 15000,
        })
      } else {
        toast.success(`Exported ${plural(file.rows, 'account', 'accounts')}`, {
          description: `${file.fileName} has every account that matches the current search and filters, not only this page.`,
        })
      }
    } catch (error) {
      toast.error('Export failed', {
        description: error instanceof Error ? error.message : 'The CSV file could not be made.',
      })
    } finally {
      setExporting(false)
    }
  }

  const openBulkGrant = () => {
    if (bulk.unfinished || selectedAccounts.length === 0) return
    setBulkAccounts(selectedAccounts)
    setBulkOpen(true)
  }

  const blockedNoteId = `${id}-blocked`
  const captionId = `${id}-caption`
  const filterSummary = [
    query.search ? `matching “${query.search}”` : null,
    query.status === 'true' ? 'active only' : query.status === 'false' ? 'inactive only' : null,
  ]
    .filter(Boolean)
    .join(', ')


  // aria-disabled, not disabled: the button keeps focus and says why it does nothing.
  const grantButtonState = bulk.unfinished ? { 'aria-disabled': true as const, 'aria-describedby': blockedNoteId } : {}
  const secondaryText = 'text-slate-600 dark:text-slate-300'

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="People and access"
        title="Users"
        description="Find an account, read its credit ledger, grant or remove credits, turn the account on or off, and export every account that matches your search. Each change asks for confirmation and is written to the audit log."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              aria-disabled={loading || undefined}
              onClick={() => {
                if (!loading) reload()
              }}
            >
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
              {exporting ? 'Exporting' : `Export ${plural(total, 'account', 'accounts')} as CSV`}
            </Button>
          </>
        }
      />

      {bulk.run ? (
        <BulkGrantProgress
          run={bulk.run}
          busy={bulk.busy}
          onResume={bulk.resume}
          onDismiss={bulk.dismiss}
          headingRef={progressHeadingRef}
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" aria-hidden="true" />
            Search and filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form role="search" onSubmit={submitSearch} className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-end">
            <div className="min-w-[16rem] flex-1 space-y-1.5">
              <Label htmlFor={`${id}-search`}>Email or name</Label>
              <div className="relative">
                <Search
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600 dark:text-slate-300"
                  aria-hidden="true"
                />
                <Input
                  id={`${id}-search`}
                  type="search"
                  autoComplete="off"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-status`}>Status</Label>
              <Select value={query.status} onValueChange={(value) => changeQuery({ status: value as StatusFilter })}>
                <SelectTrigger id={`${id}-status`} className="w-full md:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All accounts</SelectItem>
                  <SelectItem value="true">Active</SelectItem>
                  <SelectItem value="false">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-sort`}>Sort by</Label>
              <Select value={query.sortBy} onValueChange={(value) => changeQuery({ sortBy: value as SortBy })}>
                <SelectTrigger id={`${id}-sort`} className="w-full md:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="created">Date joined</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="credits">Credits</SelectItem>
                  <SelectItem value="name">First name</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${id}-order`}>Order</Label>
              <Select value={query.sortOrder} onValueChange={(value) => changeQuery({ sortOrder: value as SortOrder })}>
                <SelectTrigger id={`${id}-order`} className="w-full md:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">Highest or newest first</SelectItem>
                  <SelectItem value="asc">Lowest or oldest first</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="submit">
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                Search
              </Button>
              {query.search ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSearchInput('')
                    changeQuery({ search: '' })
                  }}
                >
                  Clear search
                </Button>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>

      {selectedAccounts.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-md border border-slate-300 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
          <p className="text-sm text-slate-800 dark:text-slate-200">
            {plural(selectedAccounts.length, 'account', 'accounts')} selected on this page
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={openBulkGrant} {...grantButtonState}>
              <CreditCard className="mr-2 h-4 w-4" aria-hidden="true" />
              Grant credits to the {plural(selectedAccounts.length, 'selected account', 'selected accounts')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelectedIds([])}>
              Clear selection
            </Button>
          </div>
        </div>
      ) : null}
      {bulk.unfinished ? (
        <p id={blockedNoteId} className="text-sm font-medium text-amber-900 dark:text-amber-200">
          Finish or dismiss the bulk grant above before starting another, so its place is not lost.
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" aria-hidden="true" />
            Accounts ({total.toLocaleString()})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {fetchError ? (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
            >
              <p>
                <strong>The accounts could not be loaded.</strong> {fetchError}
              </p>
              <Button type="button" variant="outline" size="sm" onClick={reload}>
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
            <table className="w-full min-w-[920px] text-left text-sm" aria-busy={loading}>
              <caption id={captionId} className="sr-only">
                Accounts{filterSummary ? `, ${filterSummary}` : ''}, sorted by {SORT_LABELS[query.sortBy]},{' '}
                {query.sortOrder === 'asc' ? 'lowest or oldest first' : 'highest or newest first'}. Page {query.page} of{' '}
                {totalPages}.
              </caption>
              <thead className="bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-white">
                <tr>
                  <th scope="col" className="w-12 px-3 py-2">
                    <Checkbox
                      aria-label="Select every account on this page"
                      checked={allSelected ? true : someSelected ? 'indeterminate' : false}
                      onCheckedChange={(checked) => setSelectedIds(checked === true ? pageIds : [])}
                      disabled={users.length === 0}
                    />
                  </th>
                  <th scope="col" className="px-3 py-2 font-semibold">Account</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Status</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Credits</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Usage</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Joined</th>
                  <th scope="col" className="px-3 py-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className={cn('px-3 py-8 text-center', secondaryText)}>
                      {loading
                        ? 'Loading accounts'
                        : fetchError
                          ? 'The accounts are not available.'
                          : 'No accounts match the search and filters.'}
                    </td>
                  </tr>
                ) : (
                  users.map((user) => {
                    const selected = selectedIds.includes(user.id)
                    const name = displayName(user)
                    return (
                      <tr key={user.id} className={cn(selected && 'bg-slate-50 dark:bg-slate-900/60')}>
                        <td className="px-3 py-2">
                          <Checkbox
                            aria-label={`Select ${user.email}`}
                            checked={selected}
                            onCheckedChange={(checked) => toggleSelected(user.id, checked === true)}
                          />
                        </td>
                        <th scope="row" className="px-3 py-2 text-left font-normal">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
                              {user.profileImageUrl ? (
                                <Image src={user.profileImageUrl} alt="" width={40} height={40} className="h-10 w-10 rounded-full" />
                              ) : (
                                <span aria-hidden="true" className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                  {(user.firstName?.[0] || user.email[0] || '?').toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 [overflow-wrap:anywhere] dark:text-white">{name}</div>
                              {name !== user.email ? (
                                <div className={cn('[overflow-wrap:anywhere]', secondaryText)}>{user.email}</div>
                              ) : null}
                            </div>
                          </div>
                        </th>
                        <td className="px-3 py-2">
                          <Badge variant={user.isActive ? 'default' : 'secondary'}>{user.isActive ? 'Active' : 'Inactive'}</Badge>
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-medium tabular-nums text-slate-900 dark:text-white">{user.credits.toLocaleString()}</div>
                          <div className={secondaryText}>{user.totalCreditsEarned.toLocaleString()} granted in all</div>
                        </td>
                        <td className="px-3 py-2">
                          <div>{plural(user.totalToolUsage, 'tool run', 'tool runs')}</div>
                          <div className={secondaryText}>{plural(user.totalAudits, 'audit', 'audits')}</div>
                        </td>
                        <td className={cn('whitespace-nowrap px-3 py-2', secondaryText)}>
                          <time dateTime={user.createdAt} title={new Date(user.createdAt).toLocaleString()}>
                            {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
                          </time>
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDetails(user)}
                              aria-label={`Details and credit ledger for ${user.email}`}
                              title="Details and credit ledger"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCreditTarget(toCreditTarget(user))}
                              aria-label={`Grant or remove credits for ${user.email}`}
                              title="Grant or remove credits"
                            >
                              <CreditCard className="h-4 w-4" aria-hidden="true" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openStatusChange(user)}
                              aria-label={`${user.isActive ? 'Deactivate' : 'Activate'} ${user.email}`}
                              title={user.isActive ? 'Deactivate account' : 'Activate account'}
                            >
                              {user.isActive ? (
                                <UserX className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <UserCheck className="h-4 w-4" aria-hidden="true" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Announces each load: the first, every page change and every new search. */}
            <p role="status" className={cn('flex items-center gap-2 text-sm', secondaryText)}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {loading
                ? 'Loading accounts'
                : total === 0
                  ? 'No accounts match'
                  : `Showing ${first.toLocaleString()} to ${last.toLocaleString()} of ${plural(total, 'account', 'accounts')}${filterSummary ? `, ${filterSummary}` : ''}`}
            </p>
            {totalPages > 1 ? (
              // aria-disabled, not disabled: the button that was just pressed keeps focus at either end.
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  aria-disabled={query.page <= 1 || undefined}
                  onClick={() => goToPage(query.page - 1)}
                >
                  <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                  Previous page
                </Button>
                <span className="text-sm text-slate-700 dark:text-slate-300">
                  Page {query.page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50"
                  aria-disabled={query.page >= totalPages || undefined}
                  onClick={() => goToPage(query.page + 1)}
                >
                  Next page
                  <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {/* Grant or remove credits for one account: two steps, one idempotency key per opening. */}
      <AdjustCreditsDialog
        target={creditTarget}
        onClose={() => setCreditTarget(null)}
        onDone={() => {
          reload()
          setLedgerRefresh((count) => count + 1)
        }}
      />

      <BulkGrantDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        audienceLabel={`the ${plural(bulkAccounts.length, 'selected account', 'selected accounts')}`}
        userIds={bulkAccounts.map((account) => account.id)}
        accountNames={bulkAccounts.map((account) => account.email)}
        onConfirm={(run) => {
          focusProgressOnClose.current = true
          setBulkOpen(false)
          setSelectedIds([])
          void bulk.start(run)
        }}
        onCloseAutoFocus={(event) => {
          if (!focusProgressOnClose.current) return
          focusProgressOnClose.current = false
          event.preventDefault()
          progressHeadingRef.current?.focus()
        }}
      />

      <AlertDialog
        open={statusOpen}
        onOpenChange={(open) => {
          if (!open && !statusBusy) setStatusOpen(false)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words">
              {statusTarget?.isActive ? `Deactivate ${statusTarget.email}?` : `Activate ${statusTarget?.email ?? 'this account'}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.isActive
                ? `The account will not be able to spend credits on paid tools, and campaigns sent to Active users will leave it out. Its ${statusTarget.credits.toLocaleString()} credits, credit ledger and course licences are kept, and you can activate it again at any time.`
                : `The account will be able to spend its ${(statusTarget?.credits ?? 0).toLocaleString()} credits on paid tools again, and campaigns sent to Active users will include it unless it has unsubscribed.`}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor={`${id}-status-reason`}>Reason (optional, saved in the audit log)</Label>
            <Textarea
              id={`${id}-status-reason`}
              value={statusReason}
              maxLength={STATUS_REASON_MAX_LENGTH}
              onChange={(event) => setStatusReason(event.target.value)}
            />
          </div>

          {/* Always in the page, so an error added later is announced. */}
          <div role="alert">
            {statusError ? <p className="text-sm text-red-700 dark:text-red-300">{statusError}</p> : null}
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={statusBusy}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              aria-disabled={statusBusy || undefined}
              className={cn(statusTarget?.isActive && 'bg-red-700 text-white hover:bg-red-800')}
              onClick={(event) => {
                event.preventDefault()
                void confirmStatusChange()
              }}
            >
              {statusBusy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {statusBusy ? 'Saving' : statusTarget?.isActive ? 'Deactivate account' : 'Activate account'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Details and credit ledger. Credit and status changes open on top of it, so the ledger
          is still here, updated, when they close. */}
      <Dialog
        open={detailsId !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsId(null)
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          {detailsUser ? (
            <>
              <DialogHeader>
                <DialogTitle className="break-words pr-6">{displayName(detailsUser)}</DialogTitle>
                <DialogDescription className="[overflow-wrap:anywhere]">
                  {detailsUser.email}. {detailsUser.isActive ? 'Active' : 'Inactive'}, joined{' '}
                  {new Date(detailsUser.createdAt).toLocaleDateString()}.
                </DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {[
                  ['Credits now', detailsUser.credits],
                  ['Granted in all', detailsUser.totalCreditsEarned],
                  ['Used in all', detailsUser.totalCreditsUsed],
                  ['Tool runs', detailsUser.totalToolUsage],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-slate-200 p-3 dark:border-slate-700">
                    <dt className={cn('text-sm', secondaryText)}>{label}</dt>
                    <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                      {Number(value).toLocaleString()}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={() => setCreditTarget(toCreditTarget(detailsUser))}>
                  <CreditCard className="mr-2 h-4 w-4" aria-hidden="true" />
                  Grant or remove credits
                </Button>
                <Button variant="outline" onClick={() => openStatusChange(detailsUser)}>
                  {detailsUser.isActive ? (
                    <UserX className="mr-2 h-4 w-4" aria-hidden="true" />
                  ) : (
                    <UserCheck className="mr-2 h-4 w-4" aria-hidden="true" />
                  )}
                  {detailsUser.isActive ? 'Deactivate account' : 'Activate account'}
                </Button>
              </div>

              <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="font-medium text-slate-900 dark:text-white">User ID</dt>
                  <dd className={cn('font-mono [overflow-wrap:anywhere]', secondaryText)}>{detailsUser.id}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-900 dark:text-white">Most used tool</dt>
                  <dd className={secondaryText}>{detailsUser.mostUsedTool ? humanTool(detailsUser.mostUsedTool) : 'None yet'}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-900 dark:text-white">Audits</dt>
                  <dd className={secondaryText}>{detailsUser.totalAudits.toLocaleString()}</dd>
                </div>
                <div>
                  <dt className="font-medium text-slate-900 dark:text-white">Last updated</dt>
                  <dd className={secondaryText}>{new Date(detailsUser.updatedAt).toLocaleString()}</dd>
                </div>
              </dl>

              <CreditLedger userId={detailsUser.id} userEmail={detailsUser.email} refreshKey={ledgerRefresh} />
            </>
          ) : (
            <DialogHeader>
              <DialogTitle>Account details</DialogTitle>
              <DialogDescription>No account is selected.</DialogDescription>
            </DialogHeader>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
