"use client"

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { BulkGrantDialog, BulkGrantProgress, useBulkGrantRunner } from '@/app/admin/credits/bulk-grant-dialog'
import {
  CREDIT_REASON_MIN_LENGTH,
  MAX_BULK_CREDITS_PER_ACCOUNT,
  MAX_CREDITS_PER_GRANT,
} from '@/app/api/admin/credits/rules'
import { cn } from '@/lib/utils'
import {
  CreditCard,
  Users,
  TrendingUp,
  RefreshCw,
  Gift,
  Activity,
  BarChart3
} from 'lucide-react'

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  totalCreditsDistributed: number
  totalCreditsUsed: number
  totalToolUsage: number
  totalAudits: number
}

type Audience = 'all_users' | 'active_users' | 'inactive_users'

const AUDIENCES: ReadonlyArray<{ value: Audience; label: string; inWords: string }> = [
  { value: 'all_users', label: 'All accounts', inWords: 'all accounts' },
  { value: 'active_users', label: 'Active accounts', inWords: 'active accounts' },
  { value: 'inactive_users', label: 'Inactive accounts', inWords: 'inactive accounts' },
]

const PAGE_DESCRIPTION =
  'See how many credits have been granted and used, and grant the same number of credits to a group of accounts. Every grant has a reason and is written to each account’s ledger.'

export function AdminCreditsClient() {
  const fieldId = useId()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [audience, setAudience] = useState<Audience>('all_users')
  // The exact accounts the open dialog will grant to: loaded from the server when it opens.
  const [audienceIds, setAudienceIds] = useState<string[] | null>(null)
  const [audienceError, setAudienceError] = useState<string | null>(null)
  const audienceRequest = useRef(0)
  // After a confirmed grant, focus goes to the progress, which is where the outcome is reported.
  const progressHeadingRef = useRef<HTMLHeadingElement>(null)
  const focusProgressOnClose = useRef(false)

  // Changing it loads the figures again.
  const [statsRequest, setStatsRequest] = useState(0)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      try {
        const response = await fetch('/api/admin/dashboard', { cache: 'no-store' })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(data?.error || 'The credit figures could not be loaded.')
        if (cancelled) return
        setStats(data as DashboardStats)
        setLoadError(null)
      } catch (error) {
        if (cancelled) return
        const message = error instanceof Error ? error.message : 'The credit figures could not be loaded.'
        setLoadError(message)
        toast.error('Credit figures not loaded', { description: message })
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [statsRequest])

  const reloadStats = useCallback(() => {
    setLoading(true)
    setStatsRequest((count) => count + 1)
  }, [])

  const bulk = useBulkGrantRunner(reloadStats)

  const loadAudience = useCallback(async (target: Audience) => {
    const requestId = ++audienceRequest.current
    setAudienceIds(null)
    setAudienceError(null)
    try {
      const response = await fetch(`/api/admin/credits/audience?audience=${target}`, { cache: 'no-store' })
      const data = (await response.json().catch(() => ({}))) as { userIds?: unknown; error?: string }
      if (requestId !== audienceRequest.current) return
      if (!response.ok || !Array.isArray(data.userIds)) {
        throw new Error(data.error || 'The accounts for this grant could not be loaded.')
      }
      setAudienceIds(data.userIds.filter((id): id is string => typeof id === 'string'))
    } catch (error) {
      if (requestId !== audienceRequest.current) return
      setAudienceError(error instanceof Error ? error.message : 'The accounts for this grant could not be loaded.')
    }
  }, [])

  const openGrant = (target: Audience) => {
    // One bulk grant at a time: a stopped one is resumed or dismissed first, so its place is not lost.
    if (bulk.unfinished) return
    setAudience(target)
    setDialogOpen(true)
    void loadAudience(target)
  }

  const refreshStats = () => {
    if (!loading) reloadStats()
  }

  const inactiveCount = stats ? Math.max(0, stats.totalUsers - stats.activeUsers) : 0
  const audienceCounts: Record<Audience, number | null> = {
    all_users: stats?.totalUsers ?? null,
    active_users: stats?.activeUsers ?? null,
    inactive_users: stats ? inactiveCount : null,
  }
  const audienceInWords = AUDIENCES.find((option) => option.value === audience)?.inWords ?? 'all accounts'
  const blockedNoteId = `${fieldId}-blocked`
  // aria-disabled, not disabled: the button keeps focus and says why it does nothing.
  const grantButtonState = bulk.unfinished
    ? { 'aria-disabled': true as const, 'aria-describedby': blockedNoteId }
    : {}
  const number = (value: number) => value.toLocaleString()

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="People and revenue"
        title="Credits"
        description={PAGE_DESCRIPTION}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              aria-disabled={loading || undefined}
              onClick={refreshStats}
            >
              <RefreshCw className={cn('mr-2 h-4 w-4', loading && 'animate-spin')} aria-hidden="true" />
              Refresh
            </Button>
            <Button size="sm" onClick={() => openGrant('all_users')} {...grantButtonState}>
              <Gift className="mr-2 h-4 w-4" aria-hidden="true" />
              Grant credits to a group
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
      {bulk.unfinished ? (
        <p id={blockedNoteId} className="text-sm font-medium text-amber-900 dark:text-amber-200">
          Finish or dismiss the bulk grant above before starting another, so its place is not lost.
        </p>
      ) : null}

      {loading && !stats ? (
        <p role="status" className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
          Loading the credit figures
        </p>
      ) : null}

      {!loading && !stats ? (
        <div
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200"
        >
          <p className="font-semibold">The credit figures could not be loaded</p>
          <p className="mt-2 text-sm">{loadError || 'The dashboard figures came back empty.'}</p>
          <Button type="button" variant="outline" size="sm" className="mt-4" onClick={refreshStats}>
            Try again
          </Button>
        </div>
      ) : null}

      {stats ? (
        <section aria-label="Credit figures" className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-700 dark:text-slate-300">Accounts</CardTitle>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-700 dark:text-blue-300" aria-hidden="true" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{number(stats.totalUsers)}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {number(stats.activeUsers)} active, {number(inactiveCount)} inactive
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-700 dark:text-slate-300">Credits ever granted</CardTitle>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-green-700 dark:text-green-300" aria-hidden="true" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">
                  {number(stats.totalCreditsDistributed)}
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Sign-up credits, purchases and admin grants, less admin removals
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-700 dark:text-slate-300">Credits used</CardTitle>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-purple-700 dark:text-purple-300" aria-hidden="true" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{number(stats.totalCreditsUsed)}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-700 dark:text-slate-300">Spent on tools across all accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-slate-700 dark:text-slate-300">Audits completed</CardTitle>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-orange-700 dark:text-orange-300" aria-hidden="true" />
                <span className="text-2xl font-bold text-slate-900 dark:text-white">{number(stats.totalAudits)}</span>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-700 dark:text-slate-300">URL audits recorded</p>
            </CardContent>
          </Card>
        </section>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-green-700 dark:text-green-300" aria-hidden="true" />
              Grant credits to a group
            </CardTitle>
            <CardDescription>
              Every account in the group gets the same number of credits. To grant to chosen accounts, or to remove
              credits, use the Users screen.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {AUDIENCES.map((option) => {
                const count = audienceCounts[option.value]
                return (
                  <Button
                    key={option.value}
                    type="button"
                    variant="outline"
                    className="flex h-auto flex-col items-center gap-1 p-4"
                    onClick={() => openGrant(option.value)}
                    {...grantButtonState}
                  >
                    <span className="font-medium">{option.label}</span>
                    <span className="text-xs text-slate-700 dark:text-slate-300">
                      {count === null ? 'Count not loaded' : `${number(count)} ${count === 1 ? 'account' : 'accounts'}`}
                    </span>
                  </Button>
                )
              })}
            </div>

            <div className="rounded-md border border-slate-200 p-4 text-sm text-slate-800 dark:border-slate-700 dark:text-slate-200">
              <h3 className="font-semibold text-slate-900 dark:text-white">How a group grant works</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                <li>
                  Up to {number(MAX_BULK_CREDITS_PER_ACCOUNT)} credits for each account. A single grant on the Users
                  screen can be up to {number(MAX_CREDITS_PER_GRANT)}.
                </li>
                <li>
                  A reason of at least {CREDIT_REASON_MIN_LENGTH} characters is required. It is saved on every
                  account&apos;s ledger and the run is written to the audit log.
                </li>
                <li>
                  The accounts are counted when the dialog opens. The confirmation states that count and the total, and
                  the count has to be typed before anything is granted.
                </li>
                <li>
                  If a grant stops part-way, Resume sends only the accounts still to go. Nobody is granted twice.
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-blue-700 dark:text-blue-300" aria-hidden="true" />
              Averages
            </CardTitle>
            <CardDescription>Worked out from the figures above</CardDescription>
          </CardHeader>
          <CardContent>
            {stats ? (
              <dl className="space-y-4">
                <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <dt>
                    <span className="block font-medium text-slate-900 dark:text-white">Credits granted per account</span>
                    <span className="block text-sm text-slate-700 dark:text-slate-300">Credits ever granted, divided by accounts</span>
                  </dt>
                  <dd className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                    {stats.totalUsers > 0 ? number(Math.round(stats.totalCreditsDistributed / stats.totalUsers)) : 0}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <dt>
                    <span className="block font-medium text-slate-900 dark:text-white">Credits per tool run</span>
                    <span className="block text-sm text-slate-700 dark:text-slate-300">Credits used, divided by signed-in tool runs</span>
                  </dt>
                  <dd className="text-2xl font-bold text-green-700 dark:text-green-300">
                    {stats.totalToolUsage > 0 ? (stats.totalCreditsUsed / stats.totalToolUsage).toFixed(1) : 0}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                  <dt>
                    <span className="block font-medium text-slate-900 dark:text-white">Active accounts</span>
                    <span className="block text-sm text-slate-700 dark:text-slate-300">Share of accounts that are active</span>
                  </dt>
                  <dd className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                    {stats.totalUsers > 0 ? Math.round((stats.activeUsers / stats.totalUsers) * 100) : 0}%
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-slate-700 dark:text-slate-300">Shown once the figures have loaded.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <BulkGrantDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        audienceLabel={audienceInWords}
        userIds={audienceIds}
        audienceError={audienceError}
        onConfirm={(run) => {
          focusProgressOnClose.current = true
          setDialogOpen(false)
          void bulk.start(run)
        }}
        onCloseAutoFocus={(event) => {
          if (!focusProgressOnClose.current) return
          focusProgressOnClose.current = false
          event.preventDefault()
          progressHeadingRef.current?.focus()
        }}
      >
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Who gets the credits</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {AUDIENCES.map((option) => (
              <label key={option.value} className="flex min-h-[24px] items-center gap-2 text-sm">
                <input
                  type="radio"
                  name={`${fieldId}-audience`}
                  className="h-4 w-4 accent-teal-700"
                  checked={audience === option.value}
                  onChange={() => {
                    setAudience(option.value)
                    void loadAudience(option.value)
                  }}
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      </BulkGrantDialog>
    </div>
  )
}
