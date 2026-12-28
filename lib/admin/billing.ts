/**
 * Admin, Billing: one orders list for every provider and for guest orders, the "needs a decision"
 * queue, the order detail panel, the checkout funnel and Dodo webhook health.
 *
 * The first half of this file is pure (no database, no network) and is unit tested by
 * scripts/billing/test-admin-billing.mts. The queries in the second half load the database on first
 * use, so importing this module for its helpers or its types never opens a connection. Client
 * components import types only.
 */
import { and, count, desc, eq, gte, ilike, inArray, isNull, lt, max, or, sql, type SQL } from 'drizzle-orm'
import {
  billingFunnelEvents,
  billingOrders,
  courseLicences,
  dodoWebhookEvents,
  productEntitlements,
  users,
} from '@/lib/db/schema'
import { getCheckoutCatalogPacks } from '@/lib/billing/catalog'
import type { PaymentMismatchReason } from '@/lib/billing/dodo-verify'
import { getBillingProvider } from '@/lib/billing/provider'
import { getSellable, type SellableKind } from '@/lib/billing/sellables'
import {
  BILLING_FUNNEL_EVENT_TYPES,
  type BillingFunnelEventType,
  type BillingOrderStatus,
  type BillingProvider,
} from '@/lib/billing/types'

// ── Vocabulary ────────────────────────────────────────────────────────────────────────────────

export const ADMIN_ORDER_STATUSES = ['pending', 'paid', 'failed', 'refunded', 'partially_refunded', 'action_required'] as const satisfies readonly BillingOrderStatus[]
export const ADMIN_BILLING_PROVIDERS = ['dodo', 'razorpay', 'stripe'] as const satisfies readonly BillingProvider[]
export const PRODUCT_KINDS = ['credits', 'course', 'template', 'renewal'] as const satisfies readonly SellableKind[]
export type ProductKind = (typeof PRODUCT_KINDS)[number]

/** Set by the Dodo webhook when a payment named an order but was not for it (lib/billing/dodo-service.ts). */
export const PAYMENT_MISMATCH = 'payment_mismatch'
/** A mismatch an admin has reviewed and closed without granting anything. */
export const PAYMENT_MISMATCH_CLOSED = 'payment_mismatch_closed'
/** A checkout that never completed, closed by an admin. */
export const CHECKOUT_ABANDONED_CLOSED = 'checkout_abandoned_closed'
/** A pending order older than this needs a decision: its checkout session has expired. */
export const STALE_PENDING_MS = 24 * 60 * 60 * 1000
/**
 * A checkout older than this is history, not a decision: it leaves the queue (it can still be
 * closed from the list). Without it, every abandoned checkout of the retired providers would sit in
 * the queue for good. The same window as the admin dashboard's order badge (lib/admin/dashboard.ts).
 */
export const STALE_PENDING_WINDOW_MS = 30 * 24 * 60 * 60 * 1000
/** The webhook takes over a "processing" claim after this long, so an older one is stuck. */
export const WEBHOOK_STUCK_AFTER_MS = 2 * 60 * 1000

const STATUS_LABELS: Record<BillingOrderStatus, string> = {
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  partially_refunded: 'Partly refunded',
  action_required: 'Refund on hold',
}
const PROVIDER_NAMES: Record<BillingProvider, string> = { dodo: 'Dodo Payments', razorpay: 'Razorpay', stripe: 'Stripe' }

export function statusLabel(status: string): string {
  return STATUS_LABELS[status as BillingOrderStatus] ?? status
}

/** A provider other than the active one is retired: its orders are history, and say so. */
export function providerLabel(provider: string, activeProvider: BillingProvider): string {
  const name = PROVIDER_NAMES[provider as BillingProvider] ?? provider
  return provider === activeProvider ? name : `${name} (retired)`
}

// ── Small readers ─────────────────────────────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function isOrderId(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value)
}

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() ? value.trim() : null)
const finite = (value: unknown): number | null => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const iso = (value: Date | string | number | null | undefined): string | null => {
  if (value === null || value === undefined) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

/** A jsonb value as a plain object. Accepts an object or a JSON string holding one; anything else is {}. */
export function asRecord(value: unknown): Record<string, unknown> {
  let candidate = value
  if (typeof candidate === 'string') {
    try {
      candidate = JSON.parse(candidate)
    } catch {
      return {}
    }
  }
  return candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? (candidate as Record<string, unknown>) : {}
}

// ── Money: every amount keeps its own currency ────────────────────────────────────────────────

export interface Money {
  minor: number
  currency: string
  formatted: string
}

function normaliseCurrency(currency: string | null | undefined): string {
  const code = (currency ?? '').trim().toUpperCase()
  return code || 'UNKNOWN'
}

/** Decimal places of a currency's minor unit (2 for USD, 0 for JPY). Unknown codes are treated as 2. */
export function currencyExponent(currency: string): number {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: normaliseCurrency(currency) }).resolvedOptions().maximumFractionDigits ?? 2
  } catch {
    return 2
  }
}

/** "USD 99.00": the code, never a bare symbol, because "$" does not say which dollar. */
export function formatMinorAmount(amountMinor: number, currency: string): string {
  const code = normaliseCurrency(currency)
  const exponent = currencyExponent(code)
  const value = (Number.isFinite(amountMinor) ? amountMinor : 0) / 10 ** exponent
  const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: exponent, maximumFractionDigits: exponent }).format(value)
  return `${code} ${number}`
}

export function money(amountMinor: number, currency: string): Money {
  return { minor: amountMinor, currency: normaliseCurrency(currency), formatted: formatMinorAmount(amountMinor, currency) }
}

export interface CurrencyTotal {
  currency: string
  orders: number
  totalMinor: number
  formatted: string
}

/**
 * Totals per currency. Amounts in different currencies are never added together and never
 * converted: each currency gets its own line. Rows that differ only in the case of the code are one
 * currency.
 */
export function totalsByCurrency(rows: Array<{ currency: string | null | undefined; amountMinor: number | string | null | undefined; orders?: number | string | null }>): CurrencyTotal[] {
  const byCode = new Map<string, { orders: number; totalMinor: number }>()
  for (const row of rows) {
    const code = normaliseCurrency(row.currency)
    const amount = Number(row.amountMinor ?? 0)
    const orders = row.orders === undefined || row.orders === null ? 1 : Number(row.orders)
    const entry = byCode.get(code) ?? { orders: 0, totalMinor: 0 }
    entry.orders += Number.isFinite(orders) ? orders : 0
    entry.totalMinor += Number.isFinite(amount) ? amount : 0
    byCode.set(code, entry)
  }
  return [...byCode.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([currency, entry]) => ({ currency, orders: entry.orders, totalMinor: entry.totalMinor, formatted: formatMinorAmount(entry.totalMinor, currency) }))
}

// ── Products ──────────────────────────────────────────────────────────────────────────────────

export interface ProductInfo {
  key: string
  kind: ProductKind
  name: string
  /** False when the key is no longer in lib/billing/sellables.ts (a retired pack or product). */
  onSale: boolean
}

/** The kind a catalog key belongs to, by its prefix. Mirrors the SQL filter in kindCondition. */
export function productKindFromKey(key: string): ProductKind {
  if (key.startsWith('course:')) return 'course'
  if (key.startsWith('template:')) return 'template'
  if (key.startsWith('renewal:')) return 'renewal'
  return 'credits'
}

export function describeProduct(catalogKey: string, credits = 0): ProductInfo {
  const item = getSellable(catalogKey)
  if (item) return { key: catalogKey, kind: item.kind, name: item.name.replace(/^Accessibility\.build /, ''), onSale: true }
  const kind = productKindFromKey(catalogKey)
  const name =
    kind === 'credits'
      ? credits > 0
        ? `Credit pack no longer on sale (${credits.toLocaleString('en-US')} credits)`
        : 'Product no longer on sale'
      : `${kind === 'course' ? 'Course licence' : kind === 'template' ? 'Template' : 'Certificate update exam'} no longer on sale`
  return { key: catalogKey, kind, name, onSale: false }
}

interface GrantInput {
  paymentProvider: string
  catalogKey: string
  credits: number
  userId: string | null
}

/**
 * Exactly what settling the order grants, in words for the confirmation dialog and the audit log.
 * Null when there is nothing the site can grant (then the order cannot be settled by hand).
 */
export function describeGrant(order: GrantInput): string | null {
  const credits = `${order.credits.toLocaleString('en-US')} credits added to the buyer's account`
  if (order.paymentProvider !== 'dodo') {
    // Retired providers only ever sold credit packs to signed-in buyers.
    return order.paymentProvider === 'razorpay' && order.userId && order.credits > 0 ? credits : null
  }
  const item = getSellable(order.catalogKey)
  if (!item) return null
  if (item.kind === 'credits') return order.userId ? credits : null
  if (item.kind === 'renewal') return order.userId && item.renewal ? `${item.renewal.attempts} update exam attempts (${item.name})` : null
  if (item.kind === 'course') return `A course licence: ${item.name} (${item.description.charAt(0).toLowerCase()}${item.description.slice(1)})`
  return `A template download entitlement: ${item.name}`
}

// ── Buyers and guest emails ───────────────────────────────────────────────────────────────────

/** Accounts created without an email address carry this placeholder; it is not an address. */
const PLACEHOLDER_EMAIL_SUFFIX = '@users.accessibility.build'

/** A usable email address in lower case, or null. */
export function cleanEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email.endsWith(PLACEHOLDER_EMAIL_SUFFIX) ? null : email
}

/**
 * The buyer's email as saved on the order. The webhook writes `buyerEmail` when it fulfils a course
 * or template order; an unpaid guest order has none yet.
 */
export function guestEmailFromOrderMetadata(metadata: unknown): string | null {
  return cleanEmail(asRecord(metadata).buyerEmail)
}

/** The buyer's email as Dodo reported it in a signed webhook (`data.customer.email`). */
export function guestEmailFromWebhookPayload(payload: unknown): string | null {
  return cleanEmail(asRecord(asRecord(asRecord(payload).data).customer).email)
}

export type BuyerSource = 'account' | 'order' | 'webhook' | 'none'

export interface Buyer {
  /** Null when no address is known yet (an unpaid guest order). */
  email: string | null
  name: string | null
  /** True when the order has no account: the buyer checked out as a guest. */
  isGuest: boolean
  /** Where the address came from: the account, the order's metadata or a webhook payload. */
  source: BuyerSource
  userId: string | null
}

/**
 * Who bought. An account's own address comes first; otherwise the address saved on the order, then
 * the one in the payment webhook. The same order as fulfilment uses (fulfilOrder in dodo-service).
 */
export function resolveBuyer(input: {
  userId: string | null
  accountEmail?: string | null
  accountName?: string | null
  metadata: unknown
  webhookEmails?: Array<string | null | undefined>
  webhookName?: string | null
}): Buyer {
  const isGuest = !input.userId
  const base = { isGuest, userId: input.userId, name: text(input.accountName) ?? text(input.webhookName) }
  const account = isGuest ? null : cleanEmail(input.accountEmail)
  if (account) return { ...base, email: account, source: 'account' }
  const saved = guestEmailFromOrderMetadata(input.metadata)
  if (saved) return { ...base, email: saved, source: 'order' }
  for (const candidate of input.webhookEmails ?? []) {
    const email = cleanEmail(candidate)
    if (email) return { ...base, email, source: 'webhook' }
  }
  return { ...base, email: null, source: 'none' }
}

// ── Needs a decision ──────────────────────────────────────────────────────────────────────────

export const DECISION_KINDS = ['payment_mismatch', 'refund_hold', 'stale_pending'] as const
export type DecisionKind = (typeof DECISION_KINDS)[number]

interface DecisionInput {
  status: string
  failureReason: string | null
  createdAt: Date | string | number
}

/** How long ago the checkout started, in milliseconds; null when the date cannot be read. */
function checkoutAgeMs(createdAt: Date | string | number, now: number): number | null {
  const created = createdAt instanceof Date ? createdAt.getTime() : new Date(createdAt).getTime()
  return Number.isFinite(created) ? now - created : null
}

/** Still pending more than a day after checkout started, at any age: the checkout session has expired. */
export function isAbandonedCheckout(order: DecisionInput, now: number = Date.now()): boolean {
  if (order.status !== 'pending') return false
  const age = checkoutAgeMs(order.createdAt, now)
  return age !== null && age > STALE_PENDING_MS
}

/**
 * Does this order need the owner to decide something?
 *  - payment_mismatch: a payment named the order but was not for it, so nothing was granted.
 *  - refund_hold: a refund arrived but the credits could not be taken back (status action_required).
 *  - stale_pending: still pending a day after checkout started (the checkout session has expired),
 *    and started within the last 30 days. Older ones are history; they can still be closed.
 * A mismatch that was reviewed and closed has a different failureReason and is not listed again,
 * unless a new mismatching payment arrives and the webhook sets the reason back.
 */
export function classifyDecision(order: DecisionInput, now: number = Date.now()): DecisionKind | null {
  if (order.status === 'failed' && order.failureReason === PAYMENT_MISMATCH) return 'payment_mismatch'
  if (order.status === 'action_required') return 'refund_hold'
  if (isAbandonedCheckout(order, now)) {
    const age = checkoutAgeMs(order.createdAt, now)
    if (age !== null && age <= STALE_PENDING_WINDOW_MS) return 'stale_pending'
  }
  return null
}

/**
 * A note for a pending order that needs no decision but is not live either: a checkout abandoned
 * long enough ago to have left the queue. Null for every other order.
 */
export function describeAbandonedCheckout(order: DecisionInput, now: number = Date.now()): string | null {
  if (!isAbandonedCheckout(order, now) || classifyDecision(order, now)) return null
  const days = Math.floor((checkoutAgeMs(order.createdAt, now) ?? 0) / STALE_PENDING_MS)
  return `Abandoned: checkout started ${days} days ago and was never paid. Too old for the decision queue; close it to tidy the list.`
}

/** Sort key for "needs a decision first": mismatches, then refund holds, then stale checkouts, then the rest. */
export function decisionRank(kind: DecisionKind | null): number {
  return kind === null ? DECISION_KINDS.length : DECISION_KINDS.indexOf(kind)
}

const MISMATCH_REASONS: Record<PaymentMismatchReason, string> = {
  session_mismatch: 'The payment came from a different checkout session than the one created for this order.',
  product_mismatch: 'The payment was for a different product, or for more than one item.',
  amount_missing: 'The payment did not state an amount or a currency.',
  amount_invalid: 'The amount or tax figures on the payment were not valid.',
  amount_too_low: 'The amount paid before tax was lower than the price, and neither the checkout session nor the product confirmed the payment.',
  settlement_too_low: 'The buyer paid in another currency and the settled amount was lower than the price.',
  amount_unverifiable: 'The amount could not be compared with the price, and neither the checkout session nor the product confirmed the payment.',
}

export function describeMismatchReason(reason: string): string {
  return MISMATCH_REASONS[reason as PaymentMismatchReason] ?? `The payment did not match the order (${reason}).`
}

export interface PaymentMismatchDetails {
  reason: string
  /** What did not match, in words. */
  explanation: string
  paymentId: string | null
  eventId: string | null
  at: string | null
}

/** `metadata.paymentMismatch` as the webhook wrote it, or null. */
export function readPaymentMismatch(metadata: unknown): PaymentMismatchDetails | null {
  const raw = asRecord(metadata).paymentMismatch
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const mismatch = raw as Record<string, unknown>
  const reason = text(mismatch.reason)
  if (!reason) return null
  return { reason, explanation: describeMismatchReason(reason), paymentId: text(mismatch.paymentId), eventId: text(mismatch.eventId), at: iso(text(mismatch.at)) }
}

export interface DecisionInfo {
  kind: DecisionKind
  label: string
  /** One sentence saying what happened and why it needs the owner. */
  detail: string
}

const DECISION_LABELS: Record<DecisionKind, string> = {
  payment_mismatch: 'Payment did not match',
  refund_hold: 'Refund on hold',
  stale_pending: 'Pending over a day',
}

export function describeDecision(order: DecisionInput & { metadata: unknown }, now: number = Date.now()): DecisionInfo | null {
  const kind = classifyDecision(order, now)
  if (!kind) return null
  const label = DECISION_LABELS[kind]
  if (kind === 'payment_mismatch') {
    const mismatch = readPaymentMismatch(order.metadata)
    const detail = mismatch
      ? `${mismatch.explanation} Nothing was granted.${mismatch.paymentId ? ` Dodo payment ${mismatch.paymentId}.` : ''}`
      : 'A payment named this order but did not match it. Nothing was granted.'
    return { kind, label, detail }
  }
  if (kind === 'refund_hold') {
    return { kind, label, detail: 'A refund arrived, but the buyer had already spent the credits, so they could not be taken back.' }
  }
  const created = order.createdAt instanceof Date ? order.createdAt.getTime() : new Date(order.createdAt).getTime()
  const days = Math.max(1, Math.floor((now - created) / STALE_PENDING_MS))
  return { kind, label, detail: `Checkout started ${days} ${days === 1 ? 'day' : 'days'} ago and no payment has been confirmed.` }
}

/** Why a failed order failed, in words. Null for orders that did not fail. */
export function describeFailure(order: { status: string; failureReason: string | null; metadata: unknown }): string | null {
  const reason = text(order.failureReason)
  if (order.status !== 'failed' && order.status !== 'action_required') return null
  if (!reason) return order.status === 'failed' ? 'No reason was recorded.' : null
  if (reason === PAYMENT_MISMATCH) {
    const mismatch = readPaymentMismatch(order.metadata)
    return mismatch ? `Payment did not match. ${mismatch.explanation}` : 'Payment did not match the order.'
  }
  if (reason === PAYMENT_MISMATCH_CLOSED) return 'Payment did not match. Reviewed and closed without granting anything.'
  if (reason === CHECKOUT_ABANDONED_CLOSED) return 'Checkout was never completed. Closed by an admin.'
  if (reason === 'payment.failed') return 'The payment failed.'
  if (reason === 'payment.cancelled') return 'The buyer cancelled the payment.'
  return reason
}

// ── What an admin may do with an order ────────────────────────────────────────────────────────

export interface OrderActions {
  canSettle: boolean
  /** Why the order cannot be settled by hand; null when it can. */
  settleBlockedReason: string | null
  /** A guest order needs a succeeded Dodo payment: the buyer's email is taken from it. */
  settleNeedsPayment: boolean
  /** What settling grants, in words; null when nothing can be granted. */
  grant: string | null
  canClose: boolean
  canResolveHold: boolean
}

export function orderActions(
  order: GrantInput & DecisionInput,
  now: number = Date.now()
): OrderActions {
  const grant = describeGrant(order)
  const unpaid = order.status === 'pending' || order.status === 'failed'
  let settleBlockedReason: string | null = null
  if (order.status === 'action_required') settleBlockedReason = 'A refund is on hold for this order. Resolve the hold instead.'
  else if (!unpaid) settleBlockedReason = 'This order is already settled.'
  else if (order.paymentProvider === 'stripe') settleBlockedReason = 'Stripe is retired and its orders cannot be settled here.'
  else if (!grant) {
    settleBlockedReason =
      order.paymentProvider === 'dodo'
        ? 'This product is no longer on sale or needs an account, so the site has nothing it can grant for it.'
        : 'Only credit orders that belong to an account can be settled by hand.'
  }
  return {
    canSettle: settleBlockedReason === null,
    settleBlockedReason,
    settleNeedsPayment: order.paymentProvider === 'dodo' && !order.userId,
    grant,
    canClose: classifyDecision(order, now) === 'payment_mismatch' || isAbandonedCheckout(order, now),
    canResolveHold: order.status === 'action_required',
  }
}

/** Credit packs an admin can send a Dodo payment link for. Courses and templates are bought on their own pages. */
export function paymentLinkProducts(): Array<{ key: string; name: string; price: string }> {
  return getCheckoutCatalogPacks().map((pack) => ({ key: pack.key, name: describeProduct(pack.key, pack.credits).name, price: formatMinorAmount(pack.amountCents, pack.baseCurrency) }))
}

// ── One row of the orders list ────────────────────────────────────────────────────────────────

export interface RawOrderRow {
  id: string
  userId: string | null
  accountEmail: string | null
  accountFirstName: string | null
  accountLastName: string | null
  accountIsActive: boolean | null
  catalogKey: string
  credits: number
  currency: string
  amountSubtotal: number
  amountTax: number
  amountTotal: number
  paymentProvider: BillingProvider
  status: BillingOrderStatus
  failureReason: string | null
  providerOrderId: string | null
  providerPaymentId: string | null
  metadata: unknown
  createdAt: Date
  updatedAt: Date
}

export interface AdminOrderRow {
  id: string
  createdAt: string
  updatedAt: string
  provider: BillingProvider
  providerLabel: string
  providerIsRetired: boolean
  status: BillingOrderStatus
  statusLabel: string
  /** Why it failed, in words; null unless the order failed or is on hold. */
  failure: string | null
  /** A pending order that is no longer live: an abandoned checkout too old for the queue. */
  note: string | null
  product: ProductInfo
  buyer: Buyer
  /** The order total in the order's own currency. */
  amount: Money
  decision: DecisionInfo | null
  mismatch: PaymentMismatchDetails | null
  actions: OrderActions
}

export function buildOrderRow(
  raw: RawOrderRow,
  context: { activeProvider: BillingProvider; webhookEmails?: Array<string | null | undefined>; webhookName?: string | null; now?: number }
): AdminOrderRow {
  const now = context.now ?? Date.now()
  const accountName = [raw.accountFirstName, raw.accountLastName].filter(Boolean).join(' ').trim() || null
  return {
    id: raw.id,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
    provider: raw.paymentProvider,
    providerLabel: providerLabel(raw.paymentProvider, context.activeProvider),
    providerIsRetired: raw.paymentProvider !== context.activeProvider,
    status: raw.status,
    statusLabel: statusLabel(raw.status),
    failure: describeFailure(raw),
    note: describeAbandonedCheckout(raw, now),
    product: describeProduct(raw.catalogKey, raw.credits),
    buyer: resolveBuyer({
      userId: raw.userId,
      accountEmail: raw.accountEmail,
      accountName,
      metadata: raw.metadata,
      webhookEmails: context.webhookEmails,
      webhookName: context.webhookName,
    }),
    amount: money(raw.amountTotal, raw.currency),
    decision: describeDecision(raw, now),
    mismatch: readPaymentMismatch(raw.metadata),
    actions: orderActions(raw, now),
  }
}

// ── Orders list: request parameters ───────────────────────────────────────────────────────────

export type OrderSort = 'decision' | 'newest'

export interface OrderListFilters {
  /** Empty means every status. */
  statuses: BillingOrderStatus[]
  /** Empty means every provider. */
  providers: BillingProvider[]
  /** Empty means every kind of product. */
  kinds: ProductKind[]
  /** 'any' lists everything that needs a decision. */
  decision: DecisionKind | 'any' | null
  /** Start of the first day (UTC), inclusive. */
  from: Date | null
  /** Start of the day after the last day (UTC), exclusive. */
  toExclusive: Date | null
  /** Email, order id, Dodo payment id or checkout session id. */
  q: string
  page: number
  pageSize: number
  sort: OrderSort
}

export const DEFAULT_ORDER_PAGE_SIZE = 25
export const MAX_ORDER_PAGE_SIZE = 100

function listOf<T extends string>(value: string | null, allowed: readonly T[]): T[] {
  if (!value) return []
  const wanted = value.split(',').map((part) => part.trim())
  return allowed.filter((item) => wanted.includes(item))
}

function dayStartUtc(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const date = new Date(`${value}T00:00:00.000Z`)
  // Rejects dates that do not exist: 2026-02-31 would otherwise roll over into March.
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date
}

function wholeNumber(value: string | null, fallback: number, min: number, maxValue: number): number {
  const parsed = Number(value)
  if (!value || !Number.isFinite(parsed)) return fallback
  return Math.min(Math.max(Math.floor(parsed), min), maxValue)
}

/** Reads the list filters from a query string. Anything unrecognised falls back to "no filter". */
export function parseOrderListParams(params: URLSearchParams): OrderListFilters {
  const decision = params.get('decision')
  const to = dayStartUtc(params.get('to'))
  return {
    statuses: listOf(params.get('status'), ADMIN_ORDER_STATUSES),
    providers: listOf(params.get('provider'), ADMIN_BILLING_PROVIDERS),
    kinds: listOf(params.get('kind'), PRODUCT_KINDS),
    decision: decision === 'any' ? 'any' : DECISION_KINDS.find((kind) => kind === decision) ?? null,
    from: dayStartUtc(params.get('from')),
    toExclusive: to ? new Date(to.getTime() + 24 * 60 * 60 * 1000) : null,
    q: (params.get('q') ?? '').trim().slice(0, 200),
    page: wholeNumber(params.get('page'), 1, 1, 100000),
    pageSize: wholeNumber(params.get('pageSize'), DEFAULT_ORDER_PAGE_SIZE, 1, MAX_ORDER_PAGE_SIZE),
    sort: params.get('sort') === 'newest' ? 'newest' : 'decision',
  }
}

// ── Webhook payloads ──────────────────────────────────────────────────────────────────────────

export interface PaymentFacts {
  paymentId: string | null
  checkoutSessionId: string | null
  /** The order id the payment's own metadata names. Whoever starts a payment can set it. */
  metadataOrderId: string | null
  status: string | null
  total: Money | null
  tax: Money | null
  beforeTax: Money | null
  settlement: Money | null
  settlementTax: Money | null
  products: Array<{ productId: string; quantity: number | null }>
  customerEmail: string | null
  customerName: string | null
  errorMessage: string | null
  refundId: string | null
  refundAmount: Money | null
}

/** The facts a Dodo webhook payload states about a payment or a refund. Reads `data` only. */
export function paymentFactsFromPayload(payload: unknown): PaymentFacts {
  const data = asRecord(asRecord(payload).data)
  const customer = asRecord(data.customer)
  const currency = text(data.currency)
  const total = finite(data.total_amount)
  const tax = finite(data.tax)
  const settlementCurrency = text(data.settlement_currency)
  const settlement = finite(data.settlement_amount)
  const settlementTax = finite(data.settlement_tax)
  const refundAmount = text(data.refund_id) ? finite(data.amount) : null
  const cart = Array.isArray(data.product_cart) ? data.product_cart : []
  return {
    paymentId: text(data.payment_id),
    checkoutSessionId: text(data.checkout_session_id),
    metadataOrderId: text(asRecord(data.metadata).order_id),
    status: text(data.status),
    total: total !== null && currency ? money(total, currency) : null,
    tax: tax !== null && currency ? money(tax, currency) : null,
    beforeTax: total !== null && currency ? money(total - (tax ?? 0), currency) : null,
    settlement: settlement !== null && settlementCurrency ? money(settlement, settlementCurrency) : null,
    settlementTax: settlementTax !== null && settlementCurrency ? money(settlementTax, settlementCurrency) : null,
    products: cart.slice(0, 10).flatMap((line) => {
      const item = asRecord(line)
      const productId = text(item.product_id)
      return productId ? [{ productId, quantity: finite(item.quantity) }] : []
    }),
    customerEmail: cleanEmail(customer.email),
    customerName: text(customer.name),
    errorMessage: text(data.error_message),
    refundId: text(data.refund_id),
    refundAmount: refundAmount !== null && currency ? money(refundAmount, currency) : null,
  }
}

/** A webhook event that has sat in "processing" for longer than the takeover window. */
export function isWebhookStuck(
  event: { processingStatus: string; createdAt: Date | string; processedAt: Date | string | null },
  now: number = Date.now()
): boolean {
  if (event.processingStatus !== 'processing') return false
  const claimed = new Date(event.processedAt ?? event.createdAt).getTime()
  return Number.isFinite(claimed) && now - claimed > WEBHOOK_STUCK_AFTER_MS
}

// ── Admin history kept on the order ───────────────────────────────────────────────────────────

export interface AdminHistoryEntry {
  at: string | null
  by: string | null
  action: string
  reason: string | null
}

/** Every admin intervention recorded in the order's metadata, oldest first. */
export function readAdminHistory(metadata: unknown): AdminHistoryEntry[] {
  const meta = asRecord(metadata)
  const entries: AdminHistoryEntry[] = []
  const list = (value: unknown) => (Array.isArray(value) ? value.map(asRecord) : [])
  for (const item of list(meta.adminPaymentLinkRequests)) {
    entries.push({ at: iso(text(item.requestedAt)), by: text(item.requestedByEmail) ?? text(item.requestedBy), action: 'Payment link created', reason: text(item.reason) })
  }
  for (const item of list(meta.manualSettlements)) {
    const granted = text(item.granted)
    entries.push({ at: iso(text(item.settledAt)), by: text(item.settledByEmail) ?? text(item.settledBy), action: granted ? `Settled by hand. Granted: ${granted}` : 'Settled by hand', reason: text(item.reason) })
  }
  for (const item of list(meta.adminReviews)) {
    entries.push({ at: iso(text(item.at)), by: text(item.byEmail) ?? text(item.by), action: text(item.summary) ?? 'Reviewed and closed', reason: text(item.reason) })
  }
  const resolution = asRecord(meta.actionRequiredResolution)
  if (text(resolution.resolvedAt)) {
    entries.push({ at: iso(text(resolution.resolvedAt)), by: text(resolution.resolvedByEmail) ?? text(resolution.resolvedBy), action: 'Refund hold resolved', reason: text(resolution.note) })
  }
  return entries.sort((a, b) => (a.at ?? '').localeCompare(b.at ?? ''))
}

/**
 * The status a refund hold most likely resolves to, when the order says how much was refunded.
 * Null when it does not: the admin then chooses.
 */
export function suggestHoldOutcome(order: { amountTotal: number; metadata: unknown }): 'refunded' | 'partially_refunded' | null {
  const events = asRecord(order.metadata).refundEvents
  if (!Array.isArray(events) || events.length === 0) return null
  const refunded = Math.max(...events.map((event) => finite(asRecord(event).amountRefunded) ?? 0))
  if (refunded <= 0) return null
  return refunded >= order.amountTotal ? 'refunded' : 'partially_refunded'
}

// ── Funnel: scope and the legacy-provider filter ──────────────────────────────────────────────

export const FUNNEL_RANGES = ['24h', '7d', '30d', '90d', 'all'] as const
export type FunnelRange = (typeof FUNNEL_RANGES)[number]
export type FunnelProviderFilter = BillingProvider | 'all'

const RANGE_MS: Record<Exclude<FunnelRange, 'all'>, number> = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000,
}

export function funnelRangeStart(range: FunnelRange, now: number = Date.now()): Date | null {
  return range === 'all' ? null : new Date(now - RANGE_MS[range])
}

/** Event types a retired provider's webhook keeps producing although no sale is behind them. */
export const LEGACY_WEBHOOK_NOISE_TYPES = ['webhook_error', 'webhook_pending'] as const satisfies readonly BillingFunnelEventType[]

/** An event recorded for a provider that is no longer the active one. Events with no provider are not legacy. */
export function isLegacyProviderEvent(paymentProvider: string | null | undefined, activeProvider: BillingProvider): boolean {
  return Boolean(paymentProvider) && paymentProvider !== activeProvider
}

/**
 * Dead-webhook noise: a retired provider's webhook still calling the site and failing or reporting
 * "pending". These rows say nothing about a sale and are left out of every number by default.
 */
export function isLegacyWebhookNoise(event: { paymentProvider: string | null | undefined; eventType: string }, activeProvider: BillingProvider): boolean {
  return isLegacyProviderEvent(event.paymentProvider, activeProvider) && (LEGACY_WEBHOOK_NOISE_TYPES as readonly string[]).includes(event.eventType)
}

export interface FunnelScope {
  providers: BillingProvider[]
  /** Browser events are often recorded without a provider; they belong to the active checkout. */
  includeUnattributed: boolean
}

/**
 * Which events a funnel view covers. Retired providers are in scope only when the "show legacy
 * provider events" switch is on, whatever provider was asked for.
 */
export function funnelScope(input: { provider: FunnelProviderFilter; includeLegacy: boolean; activeProvider: BillingProvider }): FunnelScope {
  const asked: BillingProvider[] = input.provider === 'all' ? [...ADMIN_BILLING_PROVIDERS] : [input.provider]
  return {
    providers: asked.filter((provider) => input.includeLegacy || provider === input.activeProvider),
    includeUnattributed: input.provider === 'all' || input.provider === input.activeProvider,
  }
}

export function isFunnelEventInScope(event: { paymentProvider: string | null | undefined }, scope: FunnelScope): boolean {
  if (!event.paymentProvider) return scope.includeUnattributed
  return (scope.providers as string[]).includes(event.paymentProvider)
}

export interface FunnelGroup {
  paymentProvider: string | null
  eventType: string
  total: number
}

export interface FunnelNumbers {
  checkoutClicks: number
  signInRequired: number
  sessionsCreated: number
  sessionsFailed: number
  fallbackPaymentLinks: number
  paymentsConfirmed: number
  paymentsProcessing: number
  paymentsFailed: number
  refunds: number
  duplicateWebhooks: number
  webhookErrors: number
  billingCentreOpened: number
  billingCentreSessions: number
  /** Payments confirmed per 100 checkout sessions; null when no session was created. */
  conversionPercent: number | null
  totalEvents: number
}

export interface FunnelHidden {
  /** Events of retired providers left out because the legacy switch is off. */
  legacyEvents: number
  /** Of those, failed or pending deliveries from a dead webhook. */
  legacyWebhookNoise: number
}

/**
 * Turns per-provider, per-type event counts into the funnel's numbers. Only events in scope are
 * counted; what the legacy switch hides is reported separately so nothing disappears silently.
 */
export function summariseFunnel(
  groups: FunnelGroup[],
  view: { provider: FunnelProviderFilter; includeLegacy: boolean; activeProvider: BillingProvider }
): { numbers: FunnelNumbers; byProvider: Array<{ provider: string; total: number }>; hidden: FunnelHidden } {
  const scope = funnelScope(view)
  const counts: Record<string, number> = {}
  const providerTotals = new Map<string, number>()
  const hidden: FunnelHidden = { legacyEvents: 0, legacyWebhookNoise: 0 }
  let totalEvents = 0
  for (const group of groups) {
    const total = Number(group.total) || 0
    if (isFunnelEventInScope(group, scope)) {
      counts[group.eventType] = (counts[group.eventType] ?? 0) + total
      const provider = group.paymentProvider || 'none'
      providerTotals.set(provider, (providerTotals.get(provider) ?? 0) + total)
      totalEvents += total
    } else if (!view.includeLegacy && isLegacyProviderEvent(group.paymentProvider, view.activeProvider)) {
      // Left out because the legacy switch is off, not because another provider was chosen.
      hidden.legacyEvents += total
      if (isLegacyWebhookNoise(group, view.activeProvider)) hidden.legacyWebhookNoise += total
    }
  }
  const of = (...types: BillingFunnelEventType[]) => types.reduce((sum, type) => sum + (counts[type] ?? 0), 0)
  const sessionsCreated = of('checkout_session_created')
  const paymentsConfirmed = of('webhook_paid')
  return {
    numbers: {
      checkoutClicks: of('checkout_click'),
      signInRequired: of('checkout_auth_required'),
      sessionsCreated,
      sessionsFailed: of('checkout_session_failed', 'checkout_invalid_catalog'),
      fallbackPaymentLinks: of('checkout_fallback_payment_link'),
      paymentsConfirmed,
      paymentsProcessing: of('webhook_pending'),
      paymentsFailed: of('webhook_failed'),
      refunds: of('webhook_refund'),
      duplicateWebhooks: of('webhook_duplicate'),
      webhookErrors: of('webhook_error'),
      // The billing centre was called the portal before; both names are still in the table.
      billingCentreOpened: of('manage_click', 'portal_click'),
      billingCentreSessions: of('manage_session_created', 'portal_session_created'),
      conversionPercent: sessionsCreated > 0 ? Math.round((paymentsConfirmed / sessionsCreated) * 1000) / 10 : null,
      totalEvents,
    },
    byProvider: [...providerTotals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([provider, total]) => ({ provider, total })),
    hidden,
  }
}

const EVENT_LABELS: Record<BillingFunnelEventType, string> = {
  checkout_click: 'Checkout button pressed',
  checkout_auth_required: 'Sign-in needed before checkout',
  checkout_session_created: 'Checkout session created',
  checkout_session_failed: 'Checkout session could not be created',
  checkout_invalid_catalog: 'Checkout asked for an unknown product',
  checkout_fallback_payment_link: 'Fallback payment link used',
  manage_click: 'Billing centre opened',
  manage_auth_required: 'Sign-in needed for the billing centre',
  manage_session_created: 'Billing centre session created',
  manage_session_failed: 'Billing centre session failed',
  portal_click: 'Billing portal opened',
  portal_auth_required: 'Sign-in needed for the billing portal',
  portal_session_created: 'Billing portal session created',
  portal_session_failed: 'Billing portal session failed',
  webhook_paid: 'Payment confirmed',
  webhook_pending: 'Payment processing',
  webhook_failed: 'Payment failed or cancelled',
  webhook_refund: 'Refund or lost dispute',
  webhook_duplicate: 'Duplicate webhook ignored',
  webhook_error: 'Webhook error',
}

export function funnelEventLabel(eventType: string): string {
  return EVENT_LABELS[eventType as BillingFunnelEventType] ?? eventType
}

export const FUNNEL_EVENT_OPTIONS: Array<{ value: BillingFunnelEventType; label: string }> = BILLING_FUNNEL_EVENT_TYPES.map((value) => ({ value, label: EVENT_LABELS[value] }))

export interface FunnelQuery {
  range: FunnelRange
  provider: FunnelProviderFilter
  includeLegacy: boolean
  eventType: BillingFunnelEventType | null
  page: number
  pageSize: number
}

export const DEFAULT_FUNNEL_PAGE_SIZE = 25

/** Reads the funnel filters from a query string. No provider means the active one. */
export function parseFunnelParams(params: URLSearchParams, activeProvider: BillingProvider): FunnelQuery {
  const range = params.get('range')
  const provider = params.get('provider')
  const eventType = params.get('eventType')
  return {
    range: FUNNEL_RANGES.find((option) => option === range) ?? '30d',
    provider: provider === 'all' ? 'all' : ADMIN_BILLING_PROVIDERS.find((option) => option === provider) ?? activeProvider,
    includeLegacy: params.get('legacy') === '1',
    eventType: BILLING_FUNNEL_EVENT_TYPES.find((option) => option === eventType) ?? null,
    page: wholeNumber(params.get('page'), 1, 1, 100000),
    pageSize: wholeNumber(params.get('pageSize'), DEFAULT_FUNNEL_PAGE_SIZE, 1, 100),
  }
}

// ══ Queries ═══════════════════════════════════════════════════════════════════════════════════

type Database = (typeof import('@/lib/db'))['db']
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

let connection: Promise<Database> | undefined
/** Loaded on first use so the helpers above can be imported and tested without a connection. */
function database(): Promise<Database> {
  return (connection ??= import('@/lib/db').then((module) => module.db))
}

/** An admin action that cannot go ahead. `status` is the HTTP status the route should answer with. */
export class AdminBillingError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'AdminBillingError'
    this.status = status
  }
}

const o = billingOrders
const w = dodoWebhookEvents
const e = billingFunnelEvents

const orderSelection = {
  id: o.id,
  userId: o.userId,
  accountEmail: users.email,
  accountFirstName: users.firstName,
  accountLastName: users.lastName,
  accountIsActive: users.isActive,
  catalogKey: o.catalogKey,
  credits: o.credits,
  currency: o.currency,
  amountSubtotal: o.amountSubtotal,
  amountTax: o.amountTax,
  amountTotal: o.amountTotal,
  paymentProvider: o.paymentProvider,
  status: o.status,
  failureReason: o.failureReason,
  providerOrderId: o.providerOrderId,
  providerPaymentId: o.providerPaymentId,
  metadata: o.metadata,
  createdAt: o.createdAt,
  updatedAt: o.updatedAt,
}

/** The SQL twins of classifyDecision. Keep the two in step. */
function decisionConditions(now: number): Record<DecisionKind, SQL> {
  return {
    payment_mismatch: and(eq(o.status, 'failed'), eq(o.failureReason, PAYMENT_MISMATCH))!,
    refund_hold: eq(o.status, 'action_required'),
    stale_pending: and(
      eq(o.status, 'pending'),
      lt(o.createdAt, new Date(now - STALE_PENDING_MS)),
      gte(o.createdAt, new Date(now - STALE_PENDING_WINDOW_MS))
    )!,
  }
}

/** The SQL twin of productKindFromKey. */
function kindCondition(kind: ProductKind): SQL {
  if (kind === 'course') return sql`${o.catalogKey} LIKE 'course:%'`
  if (kind === 'template') return sql`${o.catalogKey} LIKE 'template:%'`
  if (kind === 'renewal') return sql`${o.catalogKey} LIKE 'renewal:%'`
  return sql`(${o.catalogKey} NOT LIKE 'course:%' AND ${o.catalogKey} NOT LIKE 'template:%' AND ${o.catalogKey} NOT LIKE 'renewal:%')`
}

const escapeLike = (value: string) => value.replace(/[\\%_]/g, '\\$&')

/** Email (account, order or webhook), order id, Dodo payment id or checkout session id. */
function searchCondition(q: string): SQL {
  const contains = `%${escapeLike(q)}%`
  return or(
    ilike(users.email, contains),
    sql`${o.metadata}->>'buyerEmail' ILIKE ${contains}`,
    sql`EXISTS (SELECT 1 FROM ${w} AS hook WHERE hook.order_id = ${o.id} AND hook.payload->'data'->'customer'->>'email' ILIKE ${contains})`,
    sql`${o.id}::text ILIKE ${`${escapeLike(q)}%`}`,
    eq(o.providerPaymentId, q),
    eq(o.providerOrderId, q),
    sql`${o.metadata}->'paymentMismatch'->>'paymentId' = ${q}`
  )!
}

function orderConditions(filters: OrderListFilters, decision: Record<DecisionKind, SQL>): SQL | undefined {
  const conditions: Array<SQL | undefined> = []
  if (filters.statuses.length) conditions.push(inArray(o.status, filters.statuses))
  if (filters.providers.length) conditions.push(inArray(o.paymentProvider, filters.providers))
  if (filters.kinds.length) conditions.push(or(...filters.kinds.map(kindCondition)))
  if (filters.decision === 'any') conditions.push(or(...DECISION_KINDS.map((kind) => decision[kind])))
  else if (filters.decision) conditions.push(decision[filters.decision])
  if (filters.from) conditions.push(gte(o.createdAt, filters.from))
  if (filters.toExclusive) conditions.push(lt(o.createdAt, filters.toExclusive))
  if (filters.q) conditions.push(searchCondition(filters.q))
  return and(...conditions)
}

export interface DecisionCounts {
  payment_mismatch: number
  refund_hold: number
  stale_pending: number
  total: number
}

export async function countDecisions(now: number = Date.now()): Promise<DecisionCounts> {
  const db = await database()
  const decision = decisionConditions(now)
  const [row] = await db
    .select({
      payment_mismatch: sql<string>`count(*) filter (where ${decision.payment_mismatch})`,
      refund_hold: sql<string>`count(*) filter (where ${decision.refund_hold})`,
      stale_pending: sql<string>`count(*) filter (where ${decision.stale_pending})`,
    })
    .from(o)
  const counts = {
    payment_mismatch: Number(row?.payment_mismatch ?? 0),
    refund_hold: Number(row?.refund_hold ?? 0),
    stale_pending: Number(row?.stale_pending ?? 0),
  }
  return { ...counts, total: counts.payment_mismatch + counts.refund_hold + counts.stale_pending }
}

export interface AdminOrderList {
  orders: AdminOrderRow[]
  total: number
  page: number
  pageSize: number
  /** Paid, unrefunded orders that match the filters, one line per currency. Never summed across. */
  paidTotals: CurrencyTotal[]
  activeProvider: BillingProvider
}

/** Orders of every provider, guest orders included (users are left-joined). */
export async function listAdminOrders(filters: OrderListFilters, now: number = Date.now()): Promise<AdminOrderList> {
  const db = await database()
  const activeProvider = getBillingProvider()
  const decision = decisionConditions(now)
  const where = orderConditions(filters, decision)
  const rank = sql<number>`CASE WHEN ${decision.payment_mismatch} THEN 0 WHEN ${decision.refund_hold} THEN 1 WHEN ${decision.stale_pending} THEN 2 ELSE 3 END`
  const ordering = filters.sort === 'decision' ? [rank, desc(o.createdAt), desc(o.id)] : [desc(o.createdAt), desc(o.id)]

  const [rows, totals, paid] = await Promise.all([
    db
      .select(orderSelection)
      .from(o)
      .leftJoin(users, eq(users.id, o.userId))
      .where(where)
      .orderBy(...ordering)
      .limit(filters.pageSize)
      .offset((filters.page - 1) * filters.pageSize),
    db.select({ total: count() }).from(o).leftJoin(users, eq(users.id, o.userId)).where(where),
    db
      .select({ currency: o.currency, orders: count(), amountMinor: sql<string>`coalesce(sum(${o.amountTotal}), 0)` })
      .from(o)
      .leftJoin(users, eq(users.id, o.userId))
      .where(and(where, eq(o.status, 'paid')))
      .groupBy(o.currency),
  ])

  // A guest order has no account, and until it is fulfilled no saved email either: the address is
  // then only in the payment webhook that named the order.
  const needWebhookEmail = rows.filter((row) => !cleanEmail(row.userId ? row.accountEmail : null) && !guestEmailFromOrderMetadata(row.metadata)).map((row) => row.id)
  const webhookBuyers = new Map<string, { emails: Array<string | null>; name: string | null }>()
  if (needWebhookEmail.length) {
    const hits = await db
      .select({
        orderId: w.orderId,
        email: sql<string | null>`${w.payload}->'data'->'customer'->>'email'`,
        name: sql<string | null>`${w.payload}->'data'->'customer'->>'name'`,
      })
      .from(w)
      .where(inArray(w.orderId, needWebhookEmail))
      .orderBy(desc(w.createdAt))
    for (const hit of hits) {
      if (!hit.orderId) continue
      const entry = webhookBuyers.get(hit.orderId) ?? { emails: [], name: null }
      entry.emails.push(hit.email)
      entry.name ??= text(hit.name)
      webhookBuyers.set(hit.orderId, entry)
    }
  }

  return {
    orders: rows.map((row) => buildOrderRow(row, { activeProvider, webhookEmails: webhookBuyers.get(row.id)?.emails, webhookName: webhookBuyers.get(row.id)?.name, now })),
    total: Number(totals[0]?.total ?? 0),
    page: filters.page,
    pageSize: filters.pageSize,
    paidTotals: totalsByCurrency(paid),
    activeProvider,
  }
}

// ── Order detail ──────────────────────────────────────────────────────────────────────────────

export interface AdminWebhookEvent {
  eventId: string
  eventType: string
  processingStatus: string
  errorMessage: string | null
  createdAt: string
  processedAt: string | null
  stuck: boolean
  orderId: string | null
  payment: PaymentFacts
  /** Compared with the order; null when the payload does not say. */
  sessionMatches: boolean | null
  productMatches: boolean | null
}

export interface AdminOrderDetail {
  order: AdminOrderRow
  catalogKey: string
  /** What the order expects: the catalogue price before tax for an unpaid order. */
  expected: { beforeTax: Money; tax: Money; total: Money; checkoutSessionId: string | null; productId: string | null }
  checkout: {
    source: string | null
    guestCheckout: boolean
    providerPaymentId: string | null
    providerRefundId: string | null
    invoiceUrl: string | null
  }
  webhookEvents: AdminWebhookEvent[]
  funnelEvents: Array<{ id: string; eventType: string; label: string; status: string | null; errorCode: string | null; errorMessage: string | null; createdAt: string }>
  fulfilment: {
    creditTransactionId: string | null
    courseLicence: { id: string; ownerEmail: string; licenceType: string; seats: number; revokedAt: string | null } | null
    templateEntitlement: { id: string; email: string; productSlug: string; licence: string; revokedAt: string | null } | null
  }
  history: AdminHistoryEntry[]
  /** The Dodo payment to settle against, when one is on record. */
  suggestedPaymentId: string | null
  /** For a refund hold: is the buyer's account switched off, and which status the refund points to. */
  hold: { accountOnHold: boolean; suggestedOutcome: 'refunded' | 'partially_refunded' | null; reason: string | null } | null
}

/** Everything known about one order: the order, its checkout session, webhooks, amounts and grants. */
export async function getAdminOrderDetail(orderId: string, now: number = Date.now()): Promise<AdminOrderDetail | null> {
  if (!isOrderId(orderId)) return null
  const db = await database()
  const [raw] = await db
    .select({ ...orderSelection, providerRefundId: o.providerRefundId, creditTransactionId: o.creditTransactionId })
    .from(o)
    .leftJoin(users, eq(users.id, o.userId))
    .where(eq(o.id, orderId))
    .limit(1)
  if (!raw) return null

  const meta = asRecord(raw.metadata)
  const mismatch = readPaymentMismatch(meta)
  const paymentIds = [...new Set([raw.providerPaymentId, mismatch?.paymentId, text(meta.providerPaymentId)].filter((id): id is string => Boolean(id)))]
  const links: SQL[] = [eq(w.orderId, raw.id), sql`${w.payload}->'data'->'metadata'->>'order_id' = ${raw.id}`]
  if (raw.providerOrderId) links.push(sql`${w.payload}->'data'->>'checkout_session_id' = ${raw.providerOrderId}`)
  if (paymentIds.length) links.push(inArray(sql`${w.payload}->'data'->>'payment_id'`, paymentIds))
  if (mismatch?.eventId) links.push(eq(w.eventId, mismatch.eventId))

  const [events, funnel, licences, entitlements] = await Promise.all([
    db.select().from(w).where(or(...links)).orderBy(desc(w.createdAt)).limit(50),
    db
      .select({ id: e.id, eventType: e.eventType, status: e.status, errorCode: e.errorCode, errorMessage: e.errorMessage, createdAt: e.createdAt })
      .from(e)
      .where(eq(e.orderId, raw.id))
      .orderBy(desc(e.createdAt))
      .limit(50),
    db
      .select({ id: courseLicences.id, ownerEmail: courseLicences.ownerEmail, licenceType: courseLicences.licenceType, seats: courseLicences.seats, revokedAt: courseLicences.revokedAt })
      .from(courseLicences)
      .where(eq(courseLicences.billingOrderId, raw.id))
      .limit(1),
    db
      .select({ id: productEntitlements.id, email: productEntitlements.email, productSlug: productEntitlements.productSlug, licence: productEntitlements.licence, revokedAt: productEntitlements.revokedAt })
      .from(productEntitlements)
      .where(eq(productEntitlements.billingOrderId, raw.id))
      .limit(1),
  ])

  const expectedProductId = text(meta.dodoProductId)
  const webhookEvents: AdminWebhookEvent[] = events.map((event) => {
    const payment = paymentFactsFromPayload(event.payload)
    const [line] = payment.products
    return {
      eventId: event.eventId,
      eventType: event.eventType,
      processingStatus: event.processingStatus,
      errorMessage: event.errorMessage,
      createdAt: event.createdAt.toISOString(),
      processedAt: iso(event.processedAt),
      stuck: isWebhookStuck(event, now),
      orderId: event.orderId,
      payment,
      sessionMatches: payment.checkoutSessionId ? payment.checkoutSessionId === raw.providerOrderId : null,
      productMatches: payment.products.length ? Boolean(expectedProductId) && payment.products.length === 1 && line.productId === expectedProductId && line.quantity === 1 : null,
    }
  })

  const activeProvider = getBillingProvider()
  const order = buildOrderRow(raw, {
    activeProvider,
    webhookEmails: webhookEvents.map((event) => event.payment.customerEmail),
    webhookName: webhookEvents.find((event) => event.payment.customerName)?.payment.customerName ?? null,
    now,
  })
  const licence = licences[0]
  const entitlement = entitlements[0]

  return {
    order,
    catalogKey: raw.catalogKey,
    expected: {
      beforeTax: money(raw.amountSubtotal, raw.currency),
      tax: money(raw.amountTax, raw.currency),
      total: money(raw.amountTotal, raw.currency),
      checkoutSessionId: raw.providerOrderId,
      productId: expectedProductId,
    },
    checkout: {
      source: text(meta.source),
      guestCheckout: meta.guestCheckout === true,
      providerPaymentId: raw.providerPaymentId,
      providerRefundId: raw.providerRefundId,
      invoiceUrl: text(meta.invoiceUrl),
    },
    webhookEvents,
    funnelEvents: funnel.map((event) => ({ ...event, label: funnelEventLabel(event.eventType), createdAt: event.createdAt.toISOString() })),
    fulfilment: {
      creditTransactionId: raw.creditTransactionId,
      courseLicence: licence ? { ...licence, revokedAt: iso(licence.revokedAt) } : null,
      templateEntitlement: entitlement ? { ...entitlement, revokedAt: iso(entitlement.revokedAt) } : null,
    },
    history: readAdminHistory(meta),
    suggestedPaymentId: mismatch?.paymentId ?? raw.providerPaymentId ?? webhookEvents.find((event) => event.eventType === 'payment.succeeded' && event.payment.paymentId)?.payment.paymentId ?? null,
    hold:
      raw.status === 'action_required'
        ? { accountOnHold: raw.accountIsActive === false, suggestedOutcome: suggestHoldOutcome(raw), reason: text(meta.actionRequiredReason) }
        : null,
  }
}

// ── Admin actions that grant nothing ──────────────────────────────────────────────────────────

interface AdminActor {
  id: string
  email: string | null
}

async function lockOrder(tx: Transaction, orderId: string) {
  await tx.execute(sql`SELECT id FROM billing_orders WHERE id = ${orderId} FOR UPDATE`)
  const [order] = await tx.select().from(o).where(eq(o.id, orderId)).limit(1)
  if (!order) throw new AdminBillingError('Billing order not found', 404)
  return order
}

export interface CloseOrderResult {
  orderId: string
  userId: string | null
  catalogKey: string
  /** False when the order was already closed: nothing was written the second time. */
  changed: boolean
  closedAs: DecisionKind | null
  failureReason: string | null
}

/**
 * Review and close an order without granting anything: a payment mismatch that was not a real
 * buyer, or a checkout that never completed. The order stays (or becomes) failed and leaves the
 * "needs a decision" queue. Closing refunds nothing and blocks nothing: a later payment that does
 * match the order is still fulfilled by the webhook.
 */
export async function closeOrderWithoutGrant(input: { orderId: string; admin: AdminActor; reason: string }, now: number = Date.now()): Promise<CloseOrderResult> {
  if (!isOrderId(input.orderId)) throw new AdminBillingError('Billing order not found', 404)
  const db = await database()
  return db.transaction(async (tx) => {
    const order = await lockOrder(tx, input.orderId)
    const base = { orderId: order.id, userId: order.userId, catalogKey: order.catalogKey }
    if (order.status === 'failed' && (order.failureReason === PAYMENT_MISMATCH_CLOSED || order.failureReason === CHECKOUT_ABANDONED_CLOSED)) {
      return { ...base, changed: false, closedAs: null, failureReason: order.failureReason }
    }
    const kind: DecisionKind | null =
      classifyDecision(order, now) === 'payment_mismatch' ? 'payment_mismatch' : isAbandonedCheckout(order, now) ? 'stale_pending' : null
    if (!kind) {
      throw new AdminBillingError('Only a payment mismatch or a checkout pending for more than a day can be closed this way', 409)
    }
    const failureReason = kind === 'payment_mismatch' ? PAYMENT_MISMATCH_CLOSED : CHECKOUT_ABANDONED_CLOSED
    const meta = asRecord(order.metadata)
    const reviews = Array.isArray(meta.adminReviews) ? meta.adminReviews : []
    await tx
      .update(o)
      .set({
        status: 'failed',
        failureReason,
        metadata: {
          ...meta,
          adminReviews: [
            ...reviews,
            {
              at: new Date(now).toISOString(),
              by: input.admin.id,
              byEmail: input.admin.email,
              outcome: 'closed_without_grant',
              summary: kind === 'payment_mismatch' ? 'Payment mismatch closed, nothing granted' : 'Abandoned checkout closed, nothing granted',
              reason: input.reason,
              previousStatus: order.status,
              previousFailureReason: order.failureReason,
            },
          ],
        },
        updatedAt: new Date(now),
      })
      .where(eq(o.id, order.id))
    return { ...base, changed: true, closedAs: kind, failureReason }
  })
}

export type HoldOutcome = 'refunded' | 'partially_refunded'

export interface ResolveHoldResult {
  orderId: string
  userId: string | null
  status: string
  /** False when the hold had already been resolved. */
  changed: boolean
  reactivatedUser: boolean
}

/**
 * Resolve a refund hold (status action_required) after review. The order takes the status the
 * admin chose, refunded in full or in part, and the buyer's account can be switched back on.
 */
export async function resolveRefundHold(
  input: { orderId: string; admin: AdminActor; reason: string; outcome: HoldOutcome; reactivateUser: boolean },
  now: number = Date.now()
): Promise<ResolveHoldResult> {
  if (!isOrderId(input.orderId)) throw new AdminBillingError('Billing order not found', 404)
  if (input.outcome !== 'refunded' && input.outcome !== 'partially_refunded') throw new AdminBillingError('Choose whether the order was refunded in full or in part', 400)
  const db = await database()
  return db.transaction(async (tx) => {
    const order = await lockOrder(tx, input.orderId)
    const meta = asRecord(order.metadata)
    if (order.status !== 'action_required') {
      if (text(asRecord(meta.actionRequiredResolution).resolvedAt)) return { orderId: order.id, userId: order.userId, status: order.status, changed: false, reactivatedUser: false }
      throw new AdminBillingError('This order has no refund on hold', 409)
    }
    const reactivatedUser = Boolean(input.reactivateUser && order.userId)
    if (reactivatedUser && order.userId) {
      await tx.update(users).set({ isActive: true, updatedAt: new Date(now) }).where(eq(users.id, order.userId))
    }
    await tx
      .update(o)
      .set({
        status: input.outcome,
        failureReason: null,
        metadata: {
          ...meta,
          actionRequiredResolution: {
            resolvedAt: new Date(now).toISOString(),
            resolvedBy: input.admin.id,
            resolvedByEmail: input.admin.email,
            note: input.reason,
            outcome: input.outcome,
            reactivatedUser,
            heldFor: text(order.failureReason),
          },
        },
        updatedAt: new Date(now),
      })
      .where(eq(o.id, order.id))
    return { orderId: order.id, userId: order.userId, status: input.outcome, changed: true, reactivatedUser }
  })
}

// ── Funnel ────────────────────────────────────────────────────────────────────────────────────

export interface FunnelFeedItem {
  id: string
  eventType: string
  label: string
  eventSource: string
  provider: BillingProvider | null
  providerLabel: string
  orderId: string | null
  userId: string | null
  catalogKey: string | null
  productName: string | null
  providerPaymentId: string | null
  status: string | null
  errorCode: string | null
  errorMessage: string | null
  createdAt: string
}

export interface FunnelView {
  query: FunnelQuery
  activeProvider: BillingProvider
  numbers: FunnelNumbers
  /** Webhook errors that were payment mismatches (each one is an order that needs a decision). */
  paymentMismatches: number
  byProvider: Array<{ provider: string; label: string; total: number }>
  hidden: FunnelHidden
  /** Orders created in the range, from the orders table, for the providers in scope. */
  orders: { byStatus: Array<{ status: string; label: string; orders: number }>; paidTotals: CurrencyTotal[] }
  lastSale: { at: string; providerLabel: string; amount: Money; product: string } | null
  decisions: DecisionCounts
  feed: { events: FunnelFeedItem[]; total: number; page: number; pageSize: number }
  eventOptions: Array<{ value: string; label: string }>
}

function scopeCondition(scope: FunnelScope): SQL {
  const parts: SQL[] = []
  if (scope.providers.length) parts.push(inArray(e.paymentProvider, scope.providers))
  if (scope.includeUnattributed) parts.push(isNull(e.paymentProvider))
  return parts.length ? or(...parts)! : sql`false`
}

/** The checkout funnel for the active provider, without the retired providers' events unless asked. */
export async function getFunnelView(query: FunnelQuery, now: number = Date.now()): Promise<FunnelView> {
  const db = await database()
  const activeProvider = getBillingProvider()
  const scope = funnelScope({ provider: query.provider, includeLegacy: query.includeLegacy, activeProvider })
  const start = funnelRangeStart(query.range, now)
  const inRange = start ? gte(e.createdAt, start) : undefined
  const inScope = scopeCondition(scope)
  const feedWhere = and(inRange, inScope, query.eventType ? eq(e.eventType, query.eventType) : undefined)
  const ordersWhere = and(start ? gte(o.createdAt, start) : undefined, scope.providers.length ? inArray(o.paymentProvider, scope.providers) : sql`false`)

  const [groups, mismatches, feedRows, feedTotal] = await Promise.all([
    db.select({ paymentProvider: e.paymentProvider, eventType: e.eventType, total: count() }).from(e).where(inRange).groupBy(e.paymentProvider, e.eventType),
    db.select({ total: count() }).from(e).where(and(inRange, inScope, eq(e.eventType, 'webhook_error'), eq(e.errorCode, PAYMENT_MISMATCH))),
    db
      .select({
        id: e.id,
        eventType: e.eventType,
        eventSource: e.eventSource,
        paymentProvider: e.paymentProvider,
        orderId: e.orderId,
        userId: e.userId,
        catalogKey: e.catalogKey,
        providerPaymentId: e.providerPaymentId,
        status: e.status,
        errorCode: e.errorCode,
        errorMessage: e.errorMessage,
        createdAt: e.createdAt,
      })
      .from(e)
      .where(feedWhere)
      .orderBy(desc(e.createdAt), desc(e.id))
      .limit(query.pageSize)
      .offset((query.page - 1) * query.pageSize),
    db.select({ total: count() }).from(e).where(feedWhere),
  ])
  const [orderGroups, lastSales, decisions] = await Promise.all([
    db
      .select({ status: o.status, currency: o.currency, orders: count(), amountMinor: sql<string>`coalesce(sum(${o.amountTotal}), 0)` })
      .from(o)
      .where(ordersWhere)
      .groupBy(o.status, o.currency),
    db
      .select({ createdAt: o.createdAt, paymentProvider: o.paymentProvider, currency: o.currency, amountTotal: o.amountTotal, catalogKey: o.catalogKey, credits: o.credits })
      .from(o)
      .where(inArray(o.status, ['paid', 'refunded', 'partially_refunded']))
      .orderBy(desc(o.createdAt))
      .limit(1),
    countDecisions(now),
  ])

  const summary = summariseFunnel(groups, { provider: query.provider, includeLegacy: query.includeLegacy, activeProvider })
  const statusCounts = new Map<string, number>()
  for (const group of orderGroups) statusCounts.set(group.status, (statusCounts.get(group.status) ?? 0) + Number(group.orders))
  const lastSale = lastSales[0]

  return {
    query,
    activeProvider,
    numbers: summary.numbers,
    paymentMismatches: Number(mismatches[0]?.total ?? 0),
    byProvider: summary.byProvider.map((row) => ({ ...row, label: row.provider === 'none' ? 'No provider recorded' : providerLabel(row.provider, activeProvider) })),
    hidden: summary.hidden,
    orders: {
      byStatus: ADMIN_ORDER_STATUSES.filter((status) => statusCounts.has(status)).map((status) => ({ status, label: statusLabel(status), orders: statusCounts.get(status) ?? 0 })),
      paidTotals: totalsByCurrency(orderGroups.filter((group) => group.status === 'paid')),
    },
    lastSale: lastSale
      ? {
          at: lastSale.createdAt.toISOString(),
          providerLabel: providerLabel(lastSale.paymentProvider, activeProvider),
          amount: money(lastSale.amountTotal, lastSale.currency),
          product: describeProduct(lastSale.catalogKey, lastSale.credits).name,
        }
      : null,
    decisions,
    feed: {
      events: feedRows.map((row) => ({
        id: row.id,
        eventType: row.eventType,
        label: funnelEventLabel(row.eventType),
        eventSource: row.eventSource,
        provider: row.paymentProvider,
        providerLabel: row.paymentProvider ? providerLabel(row.paymentProvider, activeProvider) : 'Not recorded',
        orderId: row.orderId,
        userId: row.userId,
        catalogKey: row.catalogKey,
        productName: row.catalogKey ? describeProduct(row.catalogKey).name : null,
        providerPaymentId: row.providerPaymentId,
        status: row.status,
        errorCode: row.errorCode,
        errorMessage: row.errorMessage,
        createdAt: row.createdAt.toISOString(),
      })),
      total: Number(feedTotal[0]?.total ?? 0),
      page: query.page,
      pageSize: query.pageSize,
    },
    eventOptions: FUNNEL_EVENT_OPTIONS,
  }
}

// ── Dodo webhook health ───────────────────────────────────────────────────────────────────────

export interface WebhookHealth {
  /** Events in "processing" for longer than the takeover window: a delivery that died part way. */
  stuckProcessing: number
  /** Events being processed right now, stuck or not. */
  processing: number
  failed: number
  total: number
  lastReceivedAt: string | null
  events: Array<{
    eventId: string
    eventType: string
    processingStatus: string
    stuck: boolean
    errorMessage: string | null
    orderId: string | null
    createdAt: string
    processedAt: string | null
  }>
}

/** The last 20 Dodo webhook events and how many are stuck in "processing". */
export async function getDodoWebhookHealth(now: number = Date.now()): Promise<WebhookHealth> {
  const db = await database()
  // The same test, on the database clock, as the takeover in claimEvent (lib/billing/dodo-service.ts).
  const stuck = sql`${w.processingStatus} = 'processing' AND coalesce(${w.processedAt}, ${w.createdAt}) < now() - interval '2 minutes'`
  const [[totals], events] = await Promise.all([
    db
      .select({
        total: count(),
        processing: sql<string>`count(*) filter (where ${w.processingStatus} = 'processing')`,
        stuck: sql<string>`count(*) filter (where ${stuck})`,
        failed: sql<string>`count(*) filter (where ${w.processingStatus} = 'failed')`,
        lastReceivedAt: max(w.createdAt),
      })
      .from(w),
    db
      .select({ eventId: w.eventId, eventType: w.eventType, processingStatus: w.processingStatus, errorMessage: w.errorMessage, orderId: w.orderId, createdAt: w.createdAt, processedAt: w.processedAt })
      .from(w)
      .orderBy(desc(w.createdAt))
      .limit(20),
  ])
  return {
    stuckProcessing: Number(totals?.stuck ?? 0),
    processing: Number(totals?.processing ?? 0),
    failed: Number(totals?.failed ?? 0),
    total: Number(totals?.total ?? 0),
    lastReceivedAt: iso(totals?.lastReceivedAt),
    events: events.map((event) => ({
      ...event,
      stuck: isWebhookStuck(event, now),
      createdAt: event.createdAt.toISOString(),
      processedAt: iso(event.processedAt),
    })),
  }
}
