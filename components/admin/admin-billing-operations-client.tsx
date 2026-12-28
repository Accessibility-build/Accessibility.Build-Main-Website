'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { Copy, ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import type { AdminOrderDetail, AdminOrderList, AdminOrderRow, AdminWebhookEvent, DecisionCounts } from '@/lib/admin/billing'
import {
  MIN_ADMIN_BILLING_REASON_LENGTH,
  normalizeAdminBillingReason,
} from '@/lib/billing/admin-operations'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

// Admin, Billing: every order (all providers, guests included), the "needs a decision" queue on
// top, and the actions on one order: settle by hand, close without granting, resolve a refund hold.
// The server builds every label and amount (lib/admin/billing.ts); this file only lays them out.

type PaymentLinkProduct = { key: string; name: string; price: string }
type OrdersResponse = AdminOrderList & { decisions: DecisionCounts; paymentLinkProducts: PaymentLinkProduct[] }
type DialogMode = 'detail' | 'settle' | 'close' | 'hold'
type Section = 'decisions' | 'orders'
type DialogState = { order: AdminOrderRow; mode: DialogMode; openedAs: DialogMode }
type OpenDialog = (order: AdminOrderRow, mode: DialogMode, trigger: HTMLElement) => void
type ActionResult = { success?: boolean; message?: string; settled?: boolean; changed?: boolean; orderId?: string; paymentLinkUrl?: string }

type CreateLinkResult = {
  orderId: string
  paymentLinkUrl: string
}

const DECISION_PAGE_SIZE = 10
const ORDER_PAGE_SIZE = 25
const ENDPOINT = '/api/admin/billing/operations'
export const DECISIONS_HEADING_ID = 'billing-decisions-heading'

const NO_FILTERS = { q: '', status: '', provider: '', kind: '', from: '', to: '', sort: 'decision' }
type Filters = typeof NO_FILTERS

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'partially_refunded', label: 'Partly refunded' },
  { value: 'action_required', label: 'Refund on hold' },
] as const
const PROVIDER_OPTIONS = [
  { value: 'dodo', label: 'Dodo Payments' },
  { value: 'razorpay', label: 'Razorpay (retired)' },
  { value: 'stripe', label: 'Stripe (retired)' },
] as const
const KIND_OPTIONS = [
  { value: 'credits', label: 'Credit packs' },
  { value: 'course', label: 'Course licences' },
  { value: 'template', label: 'Templates' },
  { value: 'renewal', label: 'Certificate update exams' },
] as const

const DIALOG_TITLES: Record<DialogMode, string> = {
  detail: 'Order details',
  settle: 'Settle this order by hand',
  close: 'Close this order without granting anything',
  hold: 'Resolve the refund on hold',
}

export const selectClass =
  'h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
export const regionClass =
  'relative overflow-x-auto rounded-lg border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
export const th = 'px-3 py-2 text-left font-semibold'
export const td = 'px-3 py-3 align-top'
export const sectionHeading = 'text-xl font-semibold text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
const subHeading = 'text-base font-semibold text-foreground'
const panel = 'space-y-4 rounded-xl border p-5'
const checkboxClass = 'h-6 w-6 shrink-0 rounded border-input accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'

const STATUS_TONE: Record<string, string> = {
  paid: 'border-emerald-700 text-emerald-800 dark:border-emerald-400 dark:text-emerald-300',
  failed: 'border-red-700 text-red-800 dark:border-red-400 dark:text-red-300',
  action_required: 'border-amber-700 text-amber-900 dark:border-amber-400 dark:text-amber-200',
}
const chip = 'inline-block rounded-full border px-2 py-0.5 text-xs font-semibold'
const neutralChip = 'border-slate-500 text-slate-800 dark:border-slate-400 dark:text-slate-200'
const decisionChip = 'border-amber-700 bg-amber-100 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-100'
const alertClass = 'rounded-md border border-red-700 bg-red-50 p-3 text-sm text-red-800 dark:border-red-400 dark:bg-red-950 dark:text-red-200'

export function when(value: string | null) {
  if (!value) return 'Not recorded'
  return new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const plural = (count: number, one: string, many: string) => `${count.toLocaleString('en-GB')} ${count === 1 ? one : many}`

function buyerLine(order: AdminOrderRow) {
  const email = order.buyer.email ?? 'email not known yet'
  return order.buyer.isGuest ? `${email} (guest)` : email
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: 'no-store' })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'The request failed')
  return payload as T
}

async function postAction(body: Record<string, unknown>): Promise<ActionResult> {
  const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(payload.error || 'The action failed')
  return payload as ActionResult
}

/** Loads one page of orders. `loading` is true from the moment the address changes until its answer arrives. */
function useOrders(url: string) {
  const [state, setState] = useState<{ url: string; data: OrdersResponse | null; error: string }>({ url: '', data: null, error: '' })
  useEffect(() => {
    let stale = false
    getJson<OrdersResponse>(url)
      .then((data) => {
        if (!stale) setState({ url, data, error: '' })
      })
      .catch((error: unknown) => {
        if (!stale) setState((previous) => ({ url, data: previous.data, error: error instanceof Error ? error.message : 'The orders could not be loaded' }))
      })
    return () => {
      stale = true
    }
  }, [url])
  return { data: state.data, error: state.url === url ? state.error : '', loading: state.url !== url }
}

/** Loads one order for the dialog. */
function useOrderDetail(orderId: string, attempt: number) {
  const key = `${orderId}:${attempt}`
  const [state, setState] = useState<{ key: string; detail: AdminOrderDetail | null; error: string }>({ key: '', detail: null, error: '' })
  useEffect(() => {
    let stale = false
    getJson<AdminOrderDetail>(`${ENDPOINT}?orderId=${encodeURIComponent(orderId)}`)
      .then((detail) => {
        if (!stale) setState({ key, detail, error: '' })
      })
      .catch((error: unknown) => {
        if (!stale) setState({ key, detail: null, error: error instanceof Error ? error.message : 'The order could not be loaded' })
      })
    return () => {
      stale = true
    }
  }, [key, orderId])
  return { detail: state.key === key ? state.detail : null, error: state.key === key ? state.error : '', loading: state.key !== key }
}

function ordersUrl(params: Record<string, string | number>) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== '') query.set(key, String(value))
  }
  return `${ENDPOINT}?${query.toString()}`
}

function StatusCell({ order }: { order: AdminOrderRow }) {
  return (
    <div className="space-y-1">
      <span className={cn(chip, STATUS_TONE[order.status] ?? neutralChip)}>{order.statusLabel}</span>
      {order.decision ? (
        <p>
          <span className={cn(chip, decisionChip)}>Needs a decision: {order.decision.label}</span>
          <span className="mt-1 block text-foreground">{order.decision.detail}</span>
          {order.mismatch?.at ? <span className="mt-1 block text-muted-foreground">Refused {when(order.mismatch.at)}.</span> : null}
        </p>
      ) : order.failure ? (
        <p className="text-foreground">{order.failure}</p>
      ) : order.note ? (
        <p className="text-muted-foreground">{order.note}</p>
      ) : null}
    </div>
  )
}

function BuyerCell({ order }: { order: AdminOrderRow }) {
  const { buyer } = order
  return (
    <div className="space-y-1">
      <p className="break-all text-foreground">{buyer.email ?? 'Email not known yet'}</p>
      {buyer.name ? <p className="text-muted-foreground">{buyer.name}</p> : null}
      {buyer.isGuest ? (
        <p>
          <span className={cn(chip, neutralChip)}>Guest</span>
          <span className="ml-2 text-muted-foreground">
            {buyer.source === 'webhook' ? 'Email from the payment webhook' : buyer.source === 'order' ? 'Email saved on the order' : 'It arrives with the payment'}
          </span>
        </p>
      ) : buyer.source !== 'account' && buyer.email ? (
        <p className="text-muted-foreground">The account has no email. This one is from the payment.</p>
      ) : null}
    </div>
  )
}

function OrdersTable({ id, caption, orders, loading, empty, onOpen }: { id: string; caption: string; orders: AdminOrderRow[]; loading: boolean; empty: string; onOpen: OpenDialog }) {
  return (
    <div role="region" aria-labelledby={`${id}-caption`} aria-busy={loading} tabIndex={0} className={regionClass}>
      <table className="w-full min-w-[64rem] text-left text-sm">
        <caption id={`${id}-caption`} className="px-3 py-3 text-left font-semibold text-foreground">
          {caption}
        </caption>
        <thead className="bg-muted text-foreground">
          <tr>
            <th scope="col" className={th}>Ordered</th>
            <th scope="col" className={th}>Product</th>
            <th scope="col" className={th}>Buyer</th>
            <th scope="col" className={th}>Amount</th>
            <th scope="col" className={th}>Provider</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {orders.length === 0 ? (
            <tr>
              <td colSpan={7} className={cn(td, 'text-muted-foreground')}>{loading ? 'Loading orders…' : empty}</td>
            </tr>
          ) : null}
          {orders.map((order) => {
            const about = ` the order for ${order.product.name}, ${buyerLine(order)}, ${order.amount.formatted}`
            return (
              <tr key={order.id}>
                <td className={cn(td, 'whitespace-nowrap')}>
                  <time dateTime={order.createdAt}>{when(order.createdAt)}</time>
                </td>
                <th scope="row" className={cn(td, 'text-left font-medium text-foreground')}>
                  {order.product.name}
                  {order.product.onSale ? null : <span className="block font-normal text-muted-foreground">Key: {order.product.key}</span>}
                </th>
                <td className={td}><BuyerCell order={order} /></td>
                <td className={cn(td, 'whitespace-nowrap')}>{order.amount.formatted}</td>
                <td className={td}>{order.providerLabel}</td>
                <td className={cn(td, 'max-w-xs')}><StatusCell order={order} /></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={(event) => onOpen(order, 'detail', event.currentTarget)}>
                      Details<span className="sr-only"> of{about}</span>
                    </Button>
                    {order.actions.canSettle ? (
                      <Button type="button" size="sm" onClick={(event) => onOpen(order, 'settle', event.currentTarget)}>
                        Settle<span className="sr-only">{about}</span>
                      </Button>
                    ) : null}
                    {order.actions.canClose ? (
                      <Button type="button" variant="outline" size="sm" onClick={(event) => onOpen(order, 'close', event.currentTarget)}>
                        Close without granting<span className="sr-only">: {about}</span>
                      </Button>
                    ) : null}
                    {order.actions.canResolveHold ? (
                      <Button type="button" size="sm" onClick={(event) => onOpen(order, 'hold', event.currentTarget)}>
                        Resolve hold<span className="sr-only"> on{about}</span>
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Previous and next page. The count of what is shown is announced by the caller's status line. */
export function Pager({ label, page, pageSize, total, loading, onPage }: { label: string; page: number; pageSize: number; total: number; loading: boolean; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (pages === 1 && page === 1) return null
  const canGoBack = page > 1 && !loading
  const canGoOn = page < pages && !loading
  // aria-disabled, not disabled: a disabled button would drop keyboard focus on the last page.
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" size="sm" aria-disabled={!canGoBack} className={cn(!canGoBack && 'cursor-not-allowed opacity-50')} onClick={() => canGoBack && onPage(page - 1)}>
        Previous page
      </Button>
      <Button type="button" variant="outline" size="sm" aria-disabled={!canGoOn} className={cn(!canGoOn && 'cursor-not-allowed opacity-50')} onClick={() => canGoOn && onPage(page + 1)}>
        Next page
      </Button>
      <p className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </p>
    </nav>
  )
}

/** "Showing 1 to 25 of 140" for a status line. */
export function rangeText(page: number, pageSize: number, total: number, noun: [string, string]) {
  if (total === 0) return `No ${noun[1]}.`
  const first = (page - 1) * pageSize + 1
  const last = Math.min(total, page * pageSize)
  if (first > total) return `${plural(total, noun[0], noun[1])}. This page is past the end.`
  return `${plural(total, noun[0], noun[1])}. Showing ${first.toLocaleString('en-GB')} to ${last.toLocaleString('en-GB')}.`
}

function Facts({ rows }: { rows: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[minmax(10rem,max-content)_1fr]">
      {rows.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="font-medium text-foreground">{term}</dt>
          <dd className="mb-2 break-words text-foreground sm:mb-0">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function matchWord(value: boolean | null) {
  return value === null ? 'Not stated' : value ? 'Matches the order' : 'Different from the order'
}

function paymentAmounts(event: AdminWebhookEvent) {
  const { payment } = event
  if (payment.refundAmount) return `Refund of ${payment.refundAmount.formatted}`
  if (!payment.total) return 'No amount stated'
  const tax = payment.tax ? `, of which tax ${payment.tax.formatted}` : ''
  const settled = payment.settlement && payment.settlement.currency !== payment.total.currency ? `. Settled as ${payment.settlement.formatted}` : ''
  return `${payment.total.formatted}${tax}${settled}`
}

function OrderDetail({ detail }: { detail: AdminOrderDetail }) {
  const { order, expected, checkout, fulfilment } = detail
  const granted: Array<[string, ReactNode]> = []
  if (fulfilment.creditTransactionId) granted.push(['Credits', `Added to the account (credit transaction ${fulfilment.creditTransactionId})`])
  if (fulfilment.courseLicence) {
    const licence = fulfilment.courseLicence
    granted.push(['Course licence', `${licence.licenceType}, ${licence.seats} ${licence.seats === 1 ? 'seat' : 'seats'}, owned by ${licence.ownerEmail}${licence.revokedAt ? `. Revoked ${when(licence.revokedAt)}` : ''}`])
  }
  if (fulfilment.templateEntitlement) {
    const entitlement = fulfilment.templateEntitlement
    granted.push(['Template download', `${entitlement.productSlug} (${entitlement.licence}) for ${entitlement.email}${entitlement.revokedAt ? `. Revoked ${when(entitlement.revokedAt)}` : ''}`])
  }

  return (
    <div className="space-y-6">
      {order.decision ? (
        <div className="rounded-lg border-2 border-amber-700 bg-amber-50 p-4 text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50">
          <h3 className="font-semibold">Needs a decision: {order.decision.label}</h3>
          <p className="mt-1 text-sm">{order.decision.detail}</p>
          {order.mismatch ? (
            <p className="mt-1 text-sm">
              Refused on {when(order.mismatch.at)}. Check payment {order.mismatch.paymentId ?? '(no payment ID recorded)'} in the Dodo dashboard before you decide.
            </p>
          ) : null}
          {detail.hold?.accountOnHold ? <p className="mt-1 text-sm">The buyer&apos;s account was switched off when the refund arrived.</p> : null}
        </div>
      ) : order.failure ? (
        <p className="text-sm text-foreground">
          <span className="font-semibold">Why it failed:</span> {order.failure}
        </p>
      ) : order.note ? (
        <p className="text-sm text-foreground">{order.note}</p>
      ) : null}

      <section aria-labelledby="billing-detail-amounts" className="space-y-2">
        <h3 id="billing-detail-amounts" className={subHeading}>Amounts: expected and paid</h3>
        <Facts
          rows={[
            [order.status === 'pending' || order.status === 'failed' ? 'Price expected, before tax' : 'Order amount, before tax', expected.beforeTax.formatted],
            ['Tax on the order', expected.tax.formatted],
            ['Order total', expected.total.formatted],
            ...detail.webhookEvents
              .filter((event) => event.payment.total || event.payment.refundAmount)
              .map((event): [string, ReactNode] => [`${event.eventType}, ${when(event.createdAt)}`, `${paymentAmounts(event)}${event.payment.paymentId ? ` (${event.payment.paymentId})` : ''}`]),
          ]}
        />
        {detail.webhookEvents.some((event) => event.payment.total) ? null : <p className="text-sm text-muted-foreground">No webhook for this order has stated an amount paid.</p>}
      </section>

      <section aria-labelledby="billing-detail-checkout" className="space-y-2">
        <h3 id="billing-detail-checkout" className={subHeading}>Checkout session</h3>
        <Facts
          rows={[
            ['Order ID', order.id],
            ['Checkout session ID', expected.checkoutSessionId ?? 'None was created'],
            ['Product ID at the provider', expected.productId ?? 'Not recorded'],
            ['Catalogue key', detail.catalogKey],
            ['Started from', `${checkout.source ?? 'Not recorded'}${checkout.guestCheckout ? ', as a guest' : ''}`],
            ['Payment ID on the order', checkout.providerPaymentId ?? 'None yet'],
            ...(checkout.providerRefundId ? [['Refund ID', checkout.providerRefundId] as [string, ReactNode]] : []),
            ...(checkout.invoiceUrl
              ? [[
                  'Invoice',
                  <a key="invoice" href={checkout.invoiceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">
                    Open the invoice<span className="sr-only"> (opens in a new tab)</span>
                  </a>,
                ] as [string, ReactNode]]
              : []),
            ['Account', order.buyer.userId ?? 'None: guest order'],
            ['Last changed', when(order.updatedAt)],
          ]}
        />
      </section>

      <section aria-labelledby="billing-detail-webhooks-h" className="space-y-2">
        <h3 id="billing-detail-webhooks-h" className={subHeading}>Dodo webhook events for this order</h3>
        {detail.webhookEvents.length === 0 ? (
          <p className="text-sm text-muted-foreground">No Dodo webhook has named this order.</p>
        ) : (
          <div role="region" aria-labelledby="billing-detail-webhooks-cap" tabIndex={0} className={regionClass}>
            <table className="w-full min-w-[52rem] text-left text-sm">
              <caption id="billing-detail-webhooks-cap" className="sr-only">Dodo webhook events for this order, newest first</caption>
              <thead className="bg-muted text-foreground">
                <tr>
                  <th scope="col" className={th}>Received</th>
                  <th scope="col" className={th}>Type</th>
                  <th scope="col" className={th}>Processing</th>
                  <th scope="col" className={th}>Payment</th>
                  <th scope="col" className={th}>Checkout session</th>
                  <th scope="col" className={th}>Product</th>
                  <th scope="col" className={th}>Error or note</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {detail.webhookEvents.map((event) => (
                  <tr key={event.eventId}>
                    <td className={cn(td, 'whitespace-nowrap')}><time dateTime={event.createdAt}>{when(event.createdAt)}</time></td>
                    <th scope="row" className={cn(td, 'text-left font-medium')}>{event.eventType}</th>
                    <td className={td}>{event.stuck ? 'Stuck in processing' : event.processingStatus}</td>
                    <td className={td}>
                      {event.payment.paymentId ?? 'Not stated'}
                      <span className="block text-muted-foreground">{paymentAmounts(event)}</span>
                      {event.payment.customerEmail ? <span className="block break-all text-muted-foreground">{event.payment.customerEmail}</span> : null}
                    </td>
                    <td className={td}>{matchWord(event.sessionMatches)}{event.payment.checkoutSessionId ? <span className="block break-all text-muted-foreground">{event.payment.checkoutSessionId}</span> : null}</td>
                    <td className={td}>{matchWord(event.productMatches)}{event.payment.products.map((line) => <span key={line.productId} className="block break-all text-muted-foreground">{line.productId} × {line.quantity ?? '?'}</span>)}</td>
                    <td className={td}>{event.errorMessage ?? event.payment.errorMessage ?? 'None'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="billing-detail-granted" className="space-y-2">
        <h3 id="billing-detail-granted" className={subHeading}>What has been granted</h3>
        {granted.length ? <Facts rows={granted} /> : <p className="text-sm text-muted-foreground">Nothing has been granted for this order.</p>}
      </section>

      {detail.funnelEvents.length ? (
        <section aria-labelledby="billing-detail-funnel" className="space-y-2">
          <h3 id="billing-detail-funnel" className={subHeading}>Checkout events recorded for this order</h3>
          <ul className="space-y-1 text-sm">
            {detail.funnelEvents.map((event) => (
              <li key={event.id}>
                <time dateTime={event.createdAt}>{when(event.createdAt)}</time>: {event.label}
                {event.status ? ` (${event.status})` : ''}
                {event.errorMessage ? `. ${event.errorMessage}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {detail.history.length ? (
        <section aria-labelledby="billing-detail-history" className="space-y-2">
          <h3 id="billing-detail-history" className={subHeading}>Admin actions on this order</h3>
          <ul className="space-y-2 text-sm">
            {detail.history.map((entry, index) => (
              <li key={`${entry.at}-${index}`}>
                {when(entry.at)}: {entry.action}, by {entry.by ?? 'an admin'}.{entry.reason ? ` Reason: ${entry.reason}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

// ── The forms inside the dialog ───────────────────────────────────────────────────────────────

/** Names the order before anything is changed: buyer, product, amount, provider and order ID. */
function OrderSummary({ order, heading, children }: { order: AdminOrderRow; heading: string; children?: ReactNode }) {
  return (
    <section aria-labelledby="billing-action-summary" className="space-y-3 rounded-lg border-2 border-slate-500 p-4 dark:border-slate-400">
      <h3 id="billing-action-summary" className={subHeading}>{heading}</h3>
      <Facts
        rows={[
          ['Buyer', buyerLine(order)],
          ['Product', order.product.name],
          ['Amount', order.amount.formatted],
          ['Provider', order.providerLabel],
          ['Order ID', order.id],
        ]}
      />
      {children}
    </section>
  )
}

function ReasonField({ id, value, onChange, invalid, fieldRef, purpose }: { id: string; value: string; onChange: (value: string) => void; invalid: boolean; fieldRef: RefObject<HTMLTextAreaElement | null>; purpose: string }) {
  const length = normalizeAdminBillingReason(value).length
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>Reason (required)</Label>
      <Textarea
        id={id}
        ref={fieldRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        aria-invalid={invalid || undefined}
        aria-describedby={`${id}-hint`}
        maxLength={500}
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {purpose} At least {MIN_ADMIN_BILLING_REASON_LENGTH} characters; {length} so far. Kept on the order and in the admin audit log.
      </p>
    </div>
  )
}

function FormError({ message }: { message: string }) {
  return message ? (
    <p role="alert" className={alertClass}>
      {message}
    </p>
  ) : null
}

function FormButtons({ busy, submitLabel, backLabel, onBack }: { busy: boolean; submitLabel: string; backLabel: string; onBack: () => void }) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={onBack} disabled={busy}>
        {backLabel}
      </Button>
      <Button type="submit" aria-disabled={busy || undefined}>
        {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
        {busy ? 'Working…' : submitLabel}
      </Button>
    </div>
  )
}

type FormProps = {
  order: AdminOrderRow
  detail: AdminOrderDetail
  backLabel: string
  onBack: () => void
  onDone: (result: ActionResult, fallback: string) => void
}

/** Runs one POST: reason checked first, errors kept in the form, the result handed up. */
function useActionForm(onDone: FormProps['onDone']) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const reasonRef = useRef<HTMLTextAreaElement>(null)
  // A second press before the first answer arrives must not send the action twice.
  const inFlight = useRef(false)

  const submit = useCallback(
    async (body: Record<string, unknown>, fallback: string, check?: () => string | null) => {
      if (inFlight.current) return
      const problem = check?.() ?? null
      if (problem) {
        setError(problem)
        return
      }
      const normalised = normalizeAdminBillingReason(reason)
      if (normalised.length < MIN_ADMIN_BILLING_REASON_LENGTH) {
        setError(`Give a reason of at least ${MIN_ADMIN_BILLING_REASON_LENGTH} characters.`)
        reasonRef.current?.focus()
        return
      }
      inFlight.current = true
      setBusy(true)
      setError('')
      try {
        const result = await postAction({ ...body, reason: normalised })
        setReason('')
        onDone(result, fallback)
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : 'The action failed')
      } finally {
        inFlight.current = false
        setBusy(false)
      }
    },
    [onDone, reason]
  )

  return { reason, setReason, error, busy, reasonRef, submit, reasonInvalid: Boolean(error) && normalizeAdminBillingReason(reason).length < MIN_ADMIN_BILLING_REASON_LENGTH }
}

function SettleForm({ order, detail, backLabel, onBack, onDone }: FormProps) {
  const form = useActionForm(onDone)
  const [paymentId, setPaymentId] = useState(detail.suggestedPaymentId ?? '')
  const paymentRef = useRef<HTMLInputElement>(null)
  const needsPayment = order.actions.settleNeedsPayment
  const providerName = order.provider === 'dodo' ? 'Dodo' : order.provider === 'razorpay' ? 'Razorpay' : 'Provider'
  const emailNote =
    order.product.kind === 'renewal'
      ? 'No email is sent for an update exam; the attempts appear on the certificate page.'
      : 'The buyer gets the usual purchase email.'

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.submit({ action: 'settle_order', orderId: order.id, providerPaymentId: paymentId.trim() || undefined }, 'Order settled.', () => {
      if (needsPayment && !paymentId.trim()) {
        paymentRef.current?.focus()
        return 'A guest order needs the Dodo payment ID: the buyer\'s email is taken from that payment.'
      }
      return null
    })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <OrderSummary order={order} heading="You are about to settle this order">
        <p className="text-sm text-foreground">
          <span className="font-semibold">What will be granted:</span> {order.actions.grant ?? 'Nothing the site can grant'}
        </p>
        <p className="text-sm text-foreground">
          It is granted once: if the order is settled already, by the webhook or another admin, nothing more is granted. {emailNote}
        </p>
        {order.buyer.isGuest ? (
          <p className="text-sm text-foreground">
            This is a guest order. The buyer&apos;s email is read from the Dodo payment you name, and the purchase is held for that address until they sign in with it.
          </p>
        ) : null}
      </OrderSummary>
      {order.mismatch ? (
        <p className="rounded-md border border-amber-700 bg-amber-50 p-3 text-sm text-amber-950 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-50">
          The webhook refused this payment: {order.mismatch.explanation} Settling overrides that check, so look at the payment in the Dodo dashboard first.
        </p>
      ) : null}
      <div className="space-y-1">
        <Label htmlFor="billing-settle-payment">
          {providerName} payment ID {needsPayment ? '(required for a guest order)' : '(optional)'}
        </Label>
        <Input
          id="billing-settle-payment"
          ref={paymentRef}
          value={paymentId}
          onChange={(event) => setPaymentId(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          aria-describedby="billing-settle-payment-hint"
          aria-invalid={(needsPayment && Boolean(form.error) && !paymentId.trim()) || undefined}
        />
        <p id="billing-settle-payment-hint" className="text-sm text-muted-foreground">
          {order.provider === 'dodo'
            ? 'Checked with Dodo before anything is granted: it must have succeeded and must not have settled another order.'
            : 'Recorded on the order. Razorpay is retired, so it is not checked.'}
          {detail.suggestedPaymentId ? ` Filled in from the payment on record (${detail.suggestedPaymentId}).` : ''}
        </p>
      </div>
      <ReasonField id="billing-settle-reason" value={form.reason} onChange={form.setReason} invalid={form.reasonInvalid} fieldRef={form.reasonRef} purpose="Say how you confirmed the payment." />
      <FormError message={form.error} />
      <FormButtons busy={form.busy} submitLabel="Settle and grant" backLabel={backLabel} onBack={onBack} />
    </form>
  )
}

function CloseForm({ order, backLabel, onBack, onDone }: FormProps) {
  const form = useActionForm(onDone)
  const mismatch = order.decision?.kind === 'payment_mismatch'

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.submit({ action: 'close_order', orderId: order.id }, 'Order closed. Nothing was granted.')
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <OrderSummary order={order} heading="You are about to close this order">
        <p className="text-sm text-foreground">
          <span className="font-semibold">What will be granted:</span> nothing. The order is marked failed and leaves the decision queue.
        </p>
        {mismatch ? (
          <p className="text-sm text-foreground">
            Use this when the payment was not a real purchase of this order, such as a test or an attempt to get the product without paying for it. Closing refunds nothing: if money was taken, refund the payment in the Dodo dashboard.
          </p>
        ) : (
          <p className="text-sm text-foreground">The checkout was never completed and no payment has been confirmed.</p>
        )}
        <p className="text-sm text-foreground">If a payment that matches this order arrives later, the webhook still fulfils it.</p>
      </OrderSummary>
      <ReasonField id="billing-close-reason" value={form.reason} onChange={form.setReason} invalid={form.reasonInvalid} fieldRef={form.reasonRef} purpose="Say why nothing should be granted." />
      <FormError message={form.error} />
      <FormButtons busy={form.busy} submitLabel="Close without granting" backLabel={backLabel} onBack={onBack} />
    </form>
  )
}

function HoldForm({ order, detail, backLabel, onBack, onDone }: FormProps) {
  const form = useActionForm(onDone)
  const [outcome, setOutcome] = useState<'refunded' | 'partially_refunded' | ''>(detail.hold?.suggestedOutcome ?? '')
  const [reactivate, setReactivate] = useState(false)
  const outcomeRef = useRef<HTMLInputElement>(null)
  const accountOnHold = Boolean(detail.hold?.accountOnHold)

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void form.submit({ action: 'resolve_refund_hold', orderId: order.id, outcome, reactivateUser: accountOnHold && reactivate }, 'Refund hold resolved.', () => {
      if (!outcome) {
        outcomeRef.current?.focus()
        return 'Choose whether the order was refunded in full or in part.'
      }
      return null
    })
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <OrderSummary order={order} heading="You are about to resolve this refund hold">
        <p className="text-sm text-foreground">{order.decision?.detail ?? 'A refund arrived that could not be applied automatically.'}</p>
        <p className="text-sm text-foreground">
          <span className="font-semibold">What will change:</span> the order takes the status you choose and leaves the decision queue. Nothing is granted and no credits move; change the balance in Admin, Users if it needs it.
        </p>
      </OrderSummary>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">How much was refunded?</legend>
        {detail.hold?.suggestedOutcome ? <p className="text-sm text-muted-foreground">Chosen from the refund on record; change it if Dodo says otherwise.</p> : null}
        <label className="flex items-center gap-3 text-sm text-foreground">
          <input ref={outcomeRef} type="radio" name="billing-hold-outcome" value="refunded" checked={outcome === 'refunded'} onChange={() => setOutcome('refunded')} className={checkboxClass} />
          In full: mark the order refunded
        </label>
        <label className="flex items-center gap-3 text-sm text-foreground">
          <input type="radio" name="billing-hold-outcome" value="partially_refunded" checked={outcome === 'partially_refunded'} onChange={() => setOutcome('partially_refunded')} className={checkboxClass} />
          In part: mark the order partly refunded
        </label>
      </fieldset>
      {accountOnHold ? (
        <label className="flex items-center gap-3 text-sm text-foreground">
          <input type="checkbox" checked={reactivate} onChange={(event) => setReactivate(event.target.checked)} className={checkboxClass} />
          Switch the buyer&apos;s account back on (it was switched off when the refund arrived)
        </label>
      ) : null}
      <ReasonField id="billing-hold-reason" value={form.reason} onChange={form.setReason} invalid={form.reasonInvalid} fieldRef={form.reasonRef} purpose="Say what you checked in Dodo." />
      <FormError message={form.error} />
      <FormButtons busy={form.busy} submitLabel="Resolve the hold" backLabel={backLabel} onBack={onBack} />
    </form>
  )
}

function OrderDialogBody({ state, onMode, onCancel, onDone }: { state: DialogState; onMode: (mode: DialogMode) => void; onCancel: () => void; onDone: FormProps['onDone'] }) {
  const [attempt, setAttempt] = useState(0)
  const { detail, error, loading } = useOrderDetail(state.order.id, attempt)
  // The detail is fresher than the row it was opened from: use its actions and labels when it has arrived.
  const order = detail?.order ?? state.order
  const backToDetails = state.openedAs === 'detail' && state.mode !== 'detail'
  const backLabel = backToDetails ? 'Back to the details' : 'Cancel'
  const back = () => (backToDetails ? onMode('detail') : onCancel())

  if (loading) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Loading the order…
      </p>
    )
  }
  if (!detail) {
    return (
      <div className="space-y-3">
        <p role="alert" className={alertClass}>
          {error || 'The order could not be loaded.'}
        </p>
        <Button type="button" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
          Try again
        </Button>
      </div>
    )
  }

  if (state.mode === 'detail') {
    const blocked = !order.actions.canSettle && (order.status === 'pending' || order.status === 'failed') ? order.actions.settleBlockedReason : null
    return (
      <div className="space-y-6">
        <OrderDetail detail={detail} />
        {blocked ? (
          <p className="text-sm text-foreground">
            <span className="font-semibold">Why it cannot be settled here:</span> {blocked}
          </p>
        ) : null}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Back to the list
            </Button>
          </DialogClose>
          {order.actions.canClose ? (
            <Button type="button" variant="outline" onClick={() => onMode('close')}>
              Close without granting
            </Button>
          ) : null}
          {order.actions.canResolveHold ? (
            <Button type="button" onClick={() => onMode('hold')}>
              Resolve the hold
            </Button>
          ) : null}
          {order.actions.canSettle ? (
            <Button type="button" onClick={() => onMode('settle')}>
              Settle by hand
            </Button>
          ) : null}
        </div>
      </div>
    )
  }

  // The order may have changed since the list was loaded: then say why the action is gone.
  const blocked = (message: string) => (
    <div className="space-y-3">
      <p role="alert" className={alertClass}>{message}</p>
      <Button type="button" variant="outline" onClick={back}>{backLabel}</Button>
    </div>
  )
  const props: FormProps = { order, detail, backLabel, onBack: back, onDone }
  if (state.mode === 'settle') {
    return order.actions.canSettle ? <SettleForm {...props} /> : blocked(order.actions.settleBlockedReason ?? 'This order cannot be settled by hand.')
  }
  if (state.mode === 'close') {
    return order.actions.canClose ? <CloseForm {...props} /> : blocked('This order cannot be closed this way: only a payment that did not match, or a checkout pending for more than a day, can be.')
  }
  return order.actions.canResolveHold ? <HoldForm {...props} /> : blocked('This order has no refund on hold.')
}

function OrderDialog({ state, onMode, onOpenChange, onCloseAutoFocus, onDone }: { state: DialogState | null; onMode: (mode: DialogMode) => void; onOpenChange: (open: boolean) => void; onCloseAutoFocus: (event: Event) => void; onDone: FormProps['onDone'] }) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const mode = state?.mode
  // A change of mode inside the open dialog moves focus to its new title, so the change is announced.
  useEffect(() => {
    if (mode) titleRef.current?.focus()
  }, [mode])
  return (
    <Dialog open={Boolean(state)} onOpenChange={onOpenChange}>
      {state ? (
        <DialogContent
          className={cn('max-h-[90vh] overflow-y-auto', state.mode === 'detail' ? 'max-w-4xl' : 'max-w-2xl')}
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            titleRef.current?.focus()
          }}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          <DialogHeader>
            <DialogTitle ref={titleRef} tabIndex={-1} className="pr-8 leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {DIALOG_TITLES[state.mode]}
            </DialogTitle>
            <DialogDescription className="text-foreground">
              {state.order.product.name}. {buyerLine(state.order)}. {state.order.amount.formatted}. Order {state.order.id}.
            </DialogDescription>
          </DialogHeader>
          <OrderDialogBody key={state.order.id} state={state} onMode={onMode} onCancel={() => onOpenChange(false)} onDone={onDone} />
        </DialogContent>
      ) : null}
    </Dialog>
  )
}

// ── Creating a payment link ───────────────────────────────────────────────────────────────────

function PaymentLinkPanel({ products, activeProvider, onCreated }: { products: PaymentLinkProduct[]; activeProvider: string | null; onCreated: () => void }) {
  const [userId, setUserId] = useState('')
  const [catalogKey, setCatalogKey] = useState('')
  const [result, setResult] = useState<CreateLinkResult | null>(null)
  const [copyMessage, setCopyMessage] = useState('')
  const userRef = useRef<HTMLInputElement>(null)
  const form = useActionForm(
    useCallback(
      (payload: ActionResult) => {
        if (payload.paymentLinkUrl && payload.orderId) {
          setResult({ orderId: payload.orderId, paymentLinkUrl: payload.paymentLinkUrl })
          toast.success('Payment link created')
        }
        onCreated()
      },
      [onCreated]
    )
  )
  const selected = catalogKey || products[0]?.key || ''

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setResult(null)
    setCopyMessage('')
    void form.submit({ action: 'create_payment_link', userId: userId.trim(), catalogKey: selected }, 'Payment link created.', () => {
      if (!userId.trim()) {
        userRef.current?.focus()
        return 'Enter the account user ID.'
      }
      return null
    })
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopyMessage('Link copied to the clipboard.')
    } catch {
      setCopyMessage('Copy failed: select the link and copy it.')
    }
  }

  const busy = form.busy

  return (
    <section aria-labelledby="billing-link-heading" className={panel}>
      <h2 id="billing-link-heading" className={sectionHeading}>Send a payment link for credits</h2>
      {activeProvider && activeProvider !== 'dodo' ? (
        <p className="text-sm text-foreground">Payment links are created with Dodo Payments, and BILLING_PROVIDER names another provider, so this is switched off.</p>
      ) : (
        <>
          <p className="text-sm text-foreground">
            Creates a pending order and a Dodo checkout for one account. The link works once and expires after 24 hours. The credits are added when the webhook confirms the payment. Courses and templates are bought from their own pages.
          </p>
          <form onSubmit={onSubmit} noValidate className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="billing-link-user">Account user ID</Label>
                <Input id="billing-link-user" ref={userRef} value={userId} onChange={(event) => setUserId(event.target.value)} autoComplete="off" spellCheck={false} aria-describedby="billing-link-user-hint" />
                <p id="billing-link-user-hint" className="text-sm text-muted-foreground">Starts with user_. Find it in Admin, Users.</p>
              </div>
              <div className="space-y-1">
                <Label htmlFor="billing-link-pack">Credit pack</Label>
                <select id="billing-link-pack" className={selectClass} value={selected} onChange={(event) => setCatalogKey(event.target.value)}>
                  {products.map((product) => (
                    <option key={product.key} value={product.key}>
                      {product.name}, {product.price}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <ReasonField id="billing-link-reason" value={form.reason} onChange={form.setReason} invalid={form.reasonInvalid} fieldRef={form.reasonRef} purpose="Say why this buyer needs a link." />
            <FormError message={form.error} />
            <Button type="submit" aria-disabled={busy || undefined}>
              {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {busy ? 'Creating…' : 'Create payment link'}
            </Button>
          </form>
          <div role="status" className="text-sm">
            {result ? (
              <div className="space-y-2 rounded-md border border-emerald-700 bg-emerald-50 p-3 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950 dark:text-emerald-50">
                <p>Payment link created for order {result.orderId}. Send it to the buyer; it works once.</p>
                <p className="break-all font-mono text-xs">{result.paymentLinkUrl}</p>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" onClick={() => copy(result.paymentLinkUrl)}>
                    <Copy aria-hidden="true" />
                    Copy link
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={result.paymentLinkUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden="true" />
                      Open link<span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </Button>
                </div>
                {copyMessage ? <p>{copyMessage}</p> : null}
              </div>
            ) : null}
          </div>
        </>
      )}
    </section>
  )
}

// ── The page section ──────────────────────────────────────────────────────────────────────────

function DecisionSummary({ counts }: { counts: DecisionCounts }) {
  if (counts.total === 0) return <p className="text-sm text-foreground">Nothing needs a decision.</p>
  return (
    <p className="text-sm text-foreground">
      {plural(counts.total, 'order needs', 'orders need')} a decision: {plural(counts.payment_mismatch, 'payment that did not match', 'payments that did not match')}, {plural(counts.refund_hold, 'refund on hold', 'refunds on hold')} and {plural(counts.stale_pending, 'checkout', 'checkouts')} pending for more than a day (started in the last 30 days).
    </p>
  )
}

export function AdminBillingOperationsClient() {
  const [nonce, setNonce] = useState(0)
  const [decisionPage, setDecisionPage] = useState(1)
  const [orderPage, setOrderPage] = useState(1)
  const [draft, setDraft] = useState<Filters>(NO_FILTERS)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const [lastResult, setLastResult] = useState('')
  // Where focus goes when the dialog closes: back to the button that opened it, or, after an action
  // that may have taken the row out of its list, to that list's heading.
  const triggerRef = useRef<HTMLElement | null>(null)
  const openSectionRef = useRef<Section>('decisions')
  const focusSectionRef = useRef<Section | null>(null)
  const decisionsHeadingRef = useRef<HTMLHeadingElement>(null)
  const ordersHeadingRef = useRef<HTMLHeadingElement>(null)

  const decisions = useOrders(ordersUrl({ decision: 'any', sort: 'decision', page: decisionPage, pageSize: DECISION_PAGE_SIZE, _: nonce }))
  const orders = useOrders(ordersUrl({ ...filters, page: orderPage, pageSize: ORDER_PAGE_SIZE, _: nonce }))
  const refresh = useCallback(() => setNonce((value) => value + 1), [])

  const openDialog = useCallback((section: Section, order: AdminOrderRow, mode: DialogMode, trigger: HTMLElement) => {
    triggerRef.current = trigger
    openSectionRef.current = section
    focusSectionRef.current = null
    setDialog({ order, mode, openedAs: mode })
  }, [])
  const openFromDecisions = useCallback<OpenDialog>((order, mode, trigger) => openDialog('decisions', order, mode, trigger), [openDialog])
  const openFromOrders = useCallback<OpenDialog>((order, mode, trigger) => openDialog('orders', order, mode, trigger), [openDialog])

  const onDone = useCallback(
    (result: ActionResult, fallback: string) => {
      const message = result.message || fallback
      const changedNothing = result.settled === false || result.changed === false
      if (changedNothing) toast.info(message)
      else toast.success(message)
      setLastResult(message)
      focusSectionRef.current = openSectionRef.current
      setDialog(null)
      setDecisionPage(1)
      refresh()
    },
    [refresh]
  )

  const restoreFocus = (event: Event) => {
    event.preventDefault()
    const section = focusSectionRef.current
    focusSectionRef.current = null
    const trigger = triggerRef.current
    if (section === 'orders') ordersHeadingRef.current?.focus()
    else if (section === 'decisions') decisionsHeadingRef.current?.focus()
    else if (trigger?.isConnected) trigger.focus()
    else decisionsHeadingRef.current?.focus()
  }

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilters(draft)
    setOrderPage(1)
  }

  function clearFilters() {
    setDraft(NO_FILTERS)
    setFilters(NO_FILTERS)
    setOrderPage(1)
  }

  const decisionData = decisions.data
  const orderData = orders.data
  const counts = decisionData?.decisions ?? orderData?.decisions ?? null
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)

  return (
    <div className="space-y-8">
      <p role="status" className={cn('text-sm text-foreground', !lastResult && 'sr-only')}>
        {lastResult ? `Last action: ${lastResult}` : ''}
      </p>

      <section aria-labelledby={DECISIONS_HEADING_ID} className={panel}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 id={DECISIONS_HEADING_ID} ref={decisionsHeadingRef} tabIndex={-1} className={sectionHeading}>
            Needs a decision{counts ? ` (${counts.total.toLocaleString('en-GB')})` : ''}
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={refresh} aria-disabled={decisions.loading || orders.loading || undefined}>
            <RefreshCw className={cn(decisions.loading && 'animate-spin')} aria-hidden="true" />
            Refresh orders
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          Payments the webhook refused because they did not match their order, refunds that could not be applied, and checkouts still pending a day after they started. Open an order to see its checkout session, webhook events and amounts before you settle or close it.
        </p>
        {counts ? <DecisionSummary counts={counts} /> : null}
        {decisions.error ? (
          <div className="space-y-2">
            <p role="alert" className={alertClass}>{decisions.error}</p>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>Try again</Button>
          </div>
        ) : null}
        <p role="status" className="sr-only">
          {decisions.loading ? 'Loading the orders that need a decision.' : decisionData ? rangeText(decisionData.page, decisionData.pageSize, decisionData.total, ['order needs a decision', 'orders need a decision']) : ''}
        </p>
        {decisionData && decisionData.total === 0 && !decisions.loading ? null : (
          <OrdersTable
            id="billing-decisions"
            caption="Orders that need a decision, most urgent first"
            orders={decisionData?.orders ?? []}
            loading={decisions.loading}
            empty="Nothing needs a decision."
            onOpen={openFromDecisions}
          />
        )}
        {decisionData ? <Pager label="Pages of orders that need a decision" page={decisionData.page} pageSize={decisionData.pageSize} total={decisionData.total} loading={decisions.loading} onPage={setDecisionPage} /> : null}
      </section>

      <section aria-labelledby="billing-orders-heading" className={panel}>
        <h2 id="billing-orders-heading" ref={ordersHeadingRef} tabIndex={-1} className={sectionHeading}>
          All orders
        </h2>
        <p className="text-sm text-muted-foreground">
          Every provider and every buyer, guests included. Amounts stay in the currency they were charged in. Razorpay and Stripe are retired: their orders are kept as history.
        </p>
        <form onSubmit={applyFilters} aria-label="Filter the orders" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1 md:col-span-2">
              <Label htmlFor="billing-filter-q">Search</Label>
              <Input
                id="billing-filter-q"
                type="search"
                value={draft.q}
                onChange={(event) => setDraft({ ...draft, q: event.target.value })}
                aria-describedby="billing-filter-q-hint"
                autoComplete="off"
                spellCheck={false}
              />
              <p id="billing-filter-q-hint" className="text-sm text-muted-foreground">Part of an email address, the start of an order ID, or a full Dodo payment or checkout session ID.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-status">Status</Label>
              <select id="billing-filter-status" className={selectClass} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
                <option value="">Any status</option>
                {STATUS_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-provider">Provider</Label>
              <select id="billing-filter-provider" className={selectClass} value={draft.provider} onChange={(event) => setDraft({ ...draft, provider: event.target.value })}>
                <option value="">Any provider</option>
                {PROVIDER_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-kind">Product</Label>
              <select id="billing-filter-kind" className={selectClass} value={draft.kind} onChange={(event) => setDraft({ ...draft, kind: event.target.value })}>
                <option value="">Any product</option>
                {KIND_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-from">Ordered from</Label>
              <Input id="billing-filter-from" type="date" value={draft.from} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-to">Ordered up to and including</Label>
              <Input id="billing-filter-to" type="date" value={draft.to} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="billing-filter-sort">Order of the list</Label>
              <select id="billing-filter-sort" className={selectClass} value={draft.sort} onChange={(event) => setDraft({ ...draft, sort: event.target.value })}>
                <option value="decision">Needs a decision first, then newest</option>
                <option value="newest">Newest first</option>
              </select>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">Dates are whole days in UTC.</p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Apply filters</Button>
            <Button type="button" variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </form>
        {orders.error ? (
          <div className="space-y-2">
            <p role="alert" className={alertClass}>{orders.error}</p>
            <Button type="button" variant="outline" size="sm" onClick={refresh}>Try again</Button>
          </div>
        ) : null}
        <p role="status" className="text-sm text-foreground">
          {orders.loading ? 'Loading orders…' : orderData ? `${rangeText(orderData.page, orderData.pageSize, orderData.total, [filtered ? 'order matches the filters' : 'order', filtered ? 'orders match the filters' : 'orders'])}` : ''}
        </p>
        {orderData && orderData.paidTotals.length ? (
          <div className="text-sm text-foreground">
            <p>Paid orders in this list, by currency (never converted or added across currencies):</p>
            <ul className="mt-1 list-disc pl-6">
              {orderData.paidTotals.map((total) => (
                <li key={total.currency}>
                  {total.formatted} from {plural(total.orders, 'order', 'orders')}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <OrdersTable
          id="billing-orders"
          caption={filtered ? 'Orders matching the filters' : 'All orders'}
          orders={orderData?.orders ?? []}
          loading={orders.loading}
          empty={filtered ? 'No order matches these filters.' : 'There are no orders yet.'}
          onOpen={openFromOrders}
        />
        {orderData ? <Pager label="Pages of orders" page={orderData.page} pageSize={orderData.pageSize} total={orderData.total} loading={orders.loading} onPage={setOrderPage} /> : null}
      </section>

      <PaymentLinkPanel products={orderData?.paymentLinkProducts ?? decisionData?.paymentLinkProducts ?? []} activeProvider={orderData?.activeProvider ?? decisionData?.activeProvider ?? null} onCreated={refresh} />

      <OrderDialog
        state={dialog}
        onMode={(mode) => setDialog((current) => (current ? { ...current, mode } : current))}
        onOpenChange={(open) => {
          if (!open) setDialog(null)
        }}
        onCloseAutoFocus={restoreFocus}
        onDone={onDone}
      />
    </div>
  )
}
