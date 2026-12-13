'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { RefreshCw } from 'lucide-react'
import type { FunnelRange, FunnelView } from '@/lib/admin/billing'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { DECISIONS_HEADING_ID, Pager, rangeText, regionClass, sectionHeading, selectClass, td, th, when } from './admin-billing-operations-client'

// The checkout funnel for the active provider (Dodo). The retired providers' events, about 30,000
// failed deliveries from a dead Razorpay webhook among them, are left out of every number and of
// the feed unless "Show legacy provider events" is switched on. Numbers come from
// getFunnelView in lib/admin/billing.ts; this file lays them out.

const PAGE_SIZE = 25
const ENDPOINT = '/api/admin/billing/funnel'

const RANGE_OPTIONS: Array<{ value: FunnelRange; label: string }> = [
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'all', label: 'All time' },
]
const LEGACY_PROVIDER_OPTIONS = [
  { value: 'all', label: 'All providers' },
  { value: 'dodo', label: 'Dodo Payments' },
  { value: 'razorpay', label: 'Razorpay (retired)' },
  { value: 'stripe', label: 'Stripe (retired)' },
]

const alertClass = 'rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200'
const count = (value: number) => value.toLocaleString('en-GB')

type Query = { range: FunnelRange; provider: string; legacy: boolean; eventType: string; page: number }

function funnelUrl(query: Query, nonce: number) {
  const params = new URLSearchParams({ range: query.range, page: String(query.page), pageSize: String(PAGE_SIZE), _: String(nonce) })
  // No provider means the active one, which is the default view.
  if (query.legacy && query.provider) params.set('provider', query.provider)
  if (query.legacy) params.set('legacy', '1')
  if (query.eventType) params.set('eventType', query.eventType)
  return `${ENDPOINT}?${params.toString()}`
}

function useFunnel(url: string) {
  const [state, setState] = useState<{ url: string; data: FunnelView | null; error: string }>({ url: '', data: null, error: '' })
  useEffect(() => {
    let stale = false
    fetch(url, { cache: 'no-store' })
      .then(async (response) => {
        const payload = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(payload.error || 'The funnel could not be loaded')
        if (!stale) setState({ url, data: payload as FunnelView, error: '' })
      })
      .catch((error: unknown) => {
        if (!stale) setState((previous) => ({ url, data: previous.data, error: error instanceof Error ? error.message : 'The funnel could not be loaded' }))
      })
    return () => {
      stale = true
    }
  }, [url])
  return { data: state.data, error: state.url === url ? state.error : '', loading: state.url !== url }
}

function Stat({ term, value, children }: { term: string; value: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <dt className="text-sm font-medium text-foreground">{term}</dt>
      <dd className="mt-1 text-2xl font-semibold text-foreground">{value}</dd>
      {children ? <dd className="mt-1 text-sm text-muted-foreground">{children}</dd> : null}
    </div>
  )
}

function Numbers({ view }: { view: FunnelView }) {
  const n = view.numbers
  return (
    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat term="Checkout button presses" value={count(n.checkoutClicks)}>
        Sign-in needed first: {count(n.signInRequired)}
      </Stat>
      <Stat term="Checkout sessions created" value={count(n.sessionsCreated)}>
        Could not be created: {count(n.sessionsFailed)}
      </Stat>
      <Stat term="Payments confirmed" value={count(n.paymentsConfirmed)}>
        {n.conversionPercent === null ? 'No checkout session in this period.' : `${n.conversionPercent} for every 100 checkout sessions.`}
      </Stat>
      <Stat term="Payments failed or cancelled" value={count(n.paymentsFailed)}>
        Still processing: {count(n.paymentsProcessing)}
      </Stat>
      <Stat term="Refunds and lost disputes" value={count(n.refunds)} />
      <Stat term="Webhook errors" value={count(n.webhookErrors)}>
        Payments that did not match their order: {count(view.paymentMismatches)}. Duplicate deliveries ignored: {count(n.duplicateWebhooks)}.
      </Stat>
      <Stat term="Billing centre opened" value={count(n.billingCentreOpened)}>
        Sessions created: {count(n.billingCentreSessions)}
      </Stat>
      {view.query.includeLegacy ? (
        <Stat term="Fallback payment links (Razorpay)" value={count(n.fallbackPaymentLinks)}>
          Used when the Razorpay checkout window could not open.
        </Stat>
      ) : null}
    </dl>
  )
}

function Orders({ view }: { view: FunnelView }) {
  const { orders, lastSale, decisions } = view
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section aria-labelledby="billing-funnel-orders" className="space-y-2 rounded-lg border p-4">
        <h3 id="billing-funnel-orders" className="text-base font-semibold text-foreground">Orders started in this period</h3>
        {orders.byStatus.length ? (
          <ul className="list-disc space-y-1 pl-6 text-sm text-foreground">
            {orders.byStatus.map((row) => (
              <li key={row.status}>
                {row.label}: {count(row.orders)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No order was started in this period.</p>
        )}
        {orders.paidTotals.length ? (
          <>
            <p className="text-sm text-foreground">Paid, by currency (never converted or added together):</p>
            <ul className="list-disc space-y-1 pl-6 text-sm text-foreground">
              {orders.paidTotals.map((total) => (
                <li key={total.currency}>
                  {total.formatted} from {count(total.orders)} {total.orders === 1 ? 'order' : 'orders'}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <section aria-labelledby="billing-funnel-sales" className="space-y-2 rounded-lg border p-4">
        <h3 id="billing-funnel-sales" className="text-base font-semibold text-foreground">Sales and decisions</h3>
        <p className="text-sm text-foreground">
          {lastSale
            ? `Last completed sale, any provider: ${when(lastSale.at)}, ${lastSale.product}, ${lastSale.amount.formatted}, ${lastSale.providerLabel}.`
            : 'No completed sale is on record.'}
        </p>
        <p className="text-sm text-foreground">
          {decisions.total === 0 ? (
            'No order needs a decision.'
          ) : (
            <>
              {count(decisions.total)} {decisions.total === 1 ? 'order needs' : 'orders need'} a decision.{' '}
              <a href={`#${DECISIONS_HEADING_ID}`} className="text-primary underline underline-offset-2">
                Go to the orders that need a decision
              </a>
            </>
          )}
        </p>
      </section>
    </div>
  )
}

function Feed({ view, loading, onPage }: { view: FunnelView; loading: boolean; onPage: (page: number) => void }) {
  const { feed } = view
  return (
    <section aria-labelledby="billing-funnel-feed" className="space-y-3">
      <h3 id="billing-funnel-feed" className="text-base font-semibold text-foreground">Events</h3>
      <p role="status" className="text-sm text-foreground">
        {loading ? 'Loading events…' : rangeText(feed.page, feed.pageSize, feed.total, ['event', 'events'])}
      </p>
      {feed.events.length ? (
        <div role="region" aria-labelledby="billing-funnel-feed-cap" aria-busy={loading} tabIndex={0} className={regionClass}>
          <table className="w-full min-w-[60rem] text-left text-sm">
            <caption id="billing-funnel-feed-cap" className="px-3 py-3 text-left font-semibold text-foreground">
              Checkout and payment events, newest first
            </caption>
            <thead className="bg-muted text-foreground">
              <tr>
                <th scope="col" className={th}>When</th>
                <th scope="col" className={th}>Event</th>
                <th scope="col" className={th}>Provider</th>
                <th scope="col" className={th}>Product</th>
                <th scope="col" className={th}>Order or payment</th>
                <th scope="col" className={th}>Status or error</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {feed.events.map((event) => (
                <tr key={event.id}>
                  <td className={cn(td, 'whitespace-nowrap')}>
                    <time dateTime={event.createdAt}>{when(event.createdAt)}</time>
                  </td>
                  <th scope="row" className={cn(td, 'text-left font-medium text-foreground')}>
                    {event.label}
                    <span className="block font-normal text-muted-foreground">{event.eventSource}</span>
                  </th>
                  <td className={td}>{event.providerLabel}</td>
                  <td className={td}>{event.productName ?? 'Not recorded'}</td>
                  <td className={cn(td, 'break-all')}>
                    {event.orderId ? <span className="block">Order {event.orderId}</span> : null}
                    {event.providerPaymentId ? <span className="block text-muted-foreground">Payment {event.providerPaymentId}</span> : null}
                    {!event.orderId && !event.providerPaymentId ? 'None' : null}
                  </td>
                  <td className={td}>
                    {event.status ?? 'None'}
                    {event.errorCode || event.errorMessage ? (
                      <span className="block text-red-800 dark:text-red-300">
                        {[event.errorCode, event.errorMessage].filter(Boolean).join(': ')}
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <Pager label="Pages of events" page={feed.page} pageSize={feed.pageSize} total={feed.total} loading={loading} onPage={onPage} />
    </section>
  )
}

export function AdminBillingFunnelClient() {
  const [query, setQuery] = useState<Query>({ range: '30d', provider: '', legacy: false, eventType: '', page: 1 })
  const [nonce, setNonce] = useState(0)
  const { data, error, loading } = useFunnel(funnelUrl(query, nonce))
  const change = (next: Partial<Query>) => setQuery((current) => ({ ...current, ...next, page: next.page ?? 1 }))
  const activeName = data ? (data.activeProvider === 'dodo' ? 'Dodo Payments' : data.activeProvider) : 'the active provider'

  return (
    <section aria-labelledby="billing-funnel-heading" className="space-y-5 rounded-xl border p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="billing-funnel-heading" className={sectionHeading}>
          Checkout funnel
        </h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setNonce((value) => value + 1)} aria-disabled={loading || undefined}>
          <RefreshCw className={cn(loading && 'animate-spin')} aria-hidden="true" />
          Refresh the funnel
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        From a press of a checkout button to a confirmed payment, for {activeName}. Events from retired providers are left out of every number and of the event list unless you show them.
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="billing-funnel-range">Period</Label>
          <select id="billing-funnel-range" className={selectClass} value={query.range} onChange={(event) => change({ range: event.target.value as FunnelRange })}>
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="billing-funnel-event">Event type in the list</Label>
          <select id="billing-funnel-event" className={selectClass} value={query.eventType} onChange={(event) => change({ eventType: event.target.value })}>
            <option value="">Every event type</option>
            {(data?.eventOptions ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        {query.legacy ? (
          <div className="space-y-1">
            <Label htmlFor="billing-funnel-provider">Provider</Label>
            <select id="billing-funnel-provider" className={selectClass} value={query.provider || 'all'} onChange={(event) => change({ provider: event.target.value })}>
              {LEGACY_PROVIDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      <label className="flex items-center gap-3 text-sm text-foreground">
        <input
          type="checkbox"
          checked={query.legacy}
          onChange={(event) => change({ legacy: event.target.checked, provider: event.target.checked ? 'all' : '' })}
          className="h-6 w-6 shrink-0 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        />
        Show legacy provider events (Razorpay and Stripe, retired)
      </label>

      {error ? (
        <div className="space-y-2">
          <p role="alert" className={alertClass}>{error}</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setNonce((value) => value + 1)}>
            Try again
          </Button>
        </div>
      ) : null}
      {!data ? (
        <p role="status" className="text-sm text-muted-foreground">
          {loading ? 'Loading the funnel…' : ''}
        </p>
      ) : (
        <div aria-busy={loading} className="space-y-5">
          {data.hidden.legacyEvents > 0 ? (
            <p className="rounded-md border border-slate-500 p-3 text-sm text-foreground dark:border-slate-400">
              Left out: {count(data.hidden.legacyEvents)} {data.hidden.legacyEvents === 1 ? 'event' : 'events'} from retired providers in this period
              {data.hidden.legacyWebhookNoise > 0
                ? `, ${count(data.hidden.legacyWebhookNoise)} of them failed or pending deliveries from a webhook that no longer sells anything`
                : ''}
              . Switch on &quot;Show legacy provider events&quot; to include them.
            </p>
          ) : null}
          <Numbers view={data} />
          {data.query.includeLegacy && data.byProvider.length ? (
            <p className="text-sm text-foreground">
              Events by provider: {data.byProvider.map((row) => `${row.label} ${count(row.total)}`).join('; ')}.
            </p>
          ) : null}
          <Orders view={data} />
          <Feed view={data} loading={loading} onPage={(page) => change({ page })} />
        </div>
      )}
    </section>
  )
}
