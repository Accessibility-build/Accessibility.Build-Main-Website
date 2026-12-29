import "server-only"
import { and, eq, isNull, lt, or, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { billingOrders, creditTransactions, dodoWebhookEvents, productEntitlements, users } from "@/lib/db/schema"
import { grantCourseLicence, revokeCourseLicenceForOrder } from "@/lib/courses/access"
import { normalizeEmail } from "@/lib/courses/config"
import { sendCoursePurchaseEmail, sendTemplatePurchaseEmail } from "@/lib/email/course-emails"
import { formatAmountForEmail, sendOwnerAlert, sendPurchaseConfirmationEmail, sendRefundNotificationEmail } from "@/lib/email/service"
import { getDodoClient, resolveDodoProductId } from "./dodo"
import { logBillingFunnelEvent } from "./events"
import { getSellable, type SellableKind } from "./sellables"
import { getPublicAppUrl } from "./stripe"
import type { CheckoutSessionResponse } from "./types"
import { verifyGuestCheckoutToken } from "./guest-checkout"
import { verifyPaymentMatchesOrder, type PaymentMismatchReason } from "./dodo-verify"
import { grantRenewalAttempts, revokeRenewalAttempts } from "@/lib/courses/exam"

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]
type Order = typeof billingOrders.$inferSelect

// ── Checkout ──────────────────────────────────────────────────────────────────────────────────

/**
 * Create a pending order and a Dodo hosted checkout session for any sellable key (credit pack,
 * course licence or template). Returns the session URL for a redirect.
 */
export async function createDodoCheckout(params: {
  userId: string | null
  email?: string | null
  fullName?: string | null
  key: string
  guestTokenHash?: string
  /** Kept with the order from the start, such as the colors for a Brand Color Kit. Never sent to Dodo. */
  details?: Record<string, unknown>
}): Promise<Extract<CheckoutSessionResponse, { mode: "payment_link" }>> {
  const item = getSellable(params.key)
  if (!item) throw new Error("Unknown product")
  if (!params.userId && (item.kind === "credits" || item.kind === "renewal" || !params.guestTokenHash || !/^[a-f0-9]{64}$/.test(params.guestTokenHash))) {
    throw new Error("Guest checkout is only available for courses and templates")
  }
  const productId = await resolveDodoProductId(item.key)
  const appUrl = getPublicAppUrl()

  const [order] = await db
    .insert(billingOrders)
    .values({
      userId: params.userId,
      paymentProvider: "dodo",
      catalogKey: item.key,
      credits: item.credits,
      currency: "USD",
      amountSubtotal: item.priceUsdCents,
      amountTax: 0,
      amountTotal: item.priceUsdCents,
      baseAmountUsdCents: item.priceUsdCents,
      amountTotalUsdCents: item.priceUsdCents,
      status: "pending",
      metadata: {
        ...params.details,
        source: "dodo_checkout", kind: item.kind, dodoProductId: productId,
        ...(!params.userId ? { guestCheckout: true, guestCheckoutTokenHash: params.guestTokenHash } : {}),
      },
    })
    .returning({ id: billingOrders.id })

  try {
    const session = await getDodoClient().checkoutSessions.create({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: params.email ? { email: params.email, name: params.fullName || params.email } : undefined,
      metadata: { order_id: order.id, sku: item.key, ...(params.userId ? { user_id: params.userId } : {}) },
      return_url: `${appUrl}/billing/return?order=${order.id}`,
      cancel_url: `${appUrl}${item.cancelPath}`,
      feature_flags: { allow_discount_code: true },
    } as Parameters<ReturnType<typeof getDodoClient>["checkoutSessions"]["create"]>[0])

    if (!session.checkout_url) throw new Error("Dodo did not return a checkout URL")
    await db
      .update(billingOrders)
      .set({ providerOrderId: session.session_id, updatedAt: new Date() })
      .where(eq(billingOrders.id, order.id))
    return { mode: "payment_link", orderId: order.id, url: session.checkout_url }
  } catch (err) {
    await db
      .update(billingOrders)
      .set({ status: "failed", failureReason: err instanceof Error ? err.message.slice(0, 500) : "checkout failed", updatedAt: new Date() })
      .where(eq(billingOrders.id, order.id))
    throw err
  }
}

// ── Webhooks ──────────────────────────────────────────────────────────────────────────────────

export interface DodoWebhookEvent {
  business_id?: string
  type: string
  timestamp?: string
  data: Record<string, unknown>
}

async function claimEvent(eventId: string, event: DodoWebhookEvent) {
  const [inserted] = await db
    .insert(dodoWebhookEvents)
    .values({ eventId, eventType: event.type, processingStatus: "processing", payload: event as unknown as Record<string, unknown> })
    .onConflictDoNothing()
    .returning({ eventId: dodoWebhookEvents.eventId })
  if (inserted) return true
  const [existing] = await db
    .select({ status: dodoWebhookEvents.processingStatus })
    .from(dodoWebhookEvents)
    .where(eq(dodoWebhookEvents.eventId, eventId))
    .limit(1)
  if (!existing || existing.status === "processed") return false
  // Take over a failed event, or a "processing" claim older than 2 minutes. A claim that old belongs
  // to an invocation that is already dead (API routes are cut off at 60 seconds); without the
  // takeover, a crash between claim and completion left the event "processing" for good and every
  // Dodo retry got a 500. While an event is being processed, processed_at holds the time of the
  // latest claim (created_at for the first one), so the age check stays right after a retry. Both
  // sides of the comparison use the database clock.
  const [re] = await db
    .update(dodoWebhookEvents)
    .set({ processingStatus: "processing", errorMessage: null, processedAt: sql`now()` })
    .where(and(
      eq(dodoWebhookEvents.eventId, eventId),
      or(
        eq(dodoWebhookEvents.processingStatus, "failed"),
        and(
          eq(dodoWebhookEvents.processingStatus, "processing"),
          lt(sql`coalesce(${dodoWebhookEvents.processedAt}, ${dodoWebhookEvents.createdAt})`, sql`now() - interval '2 minutes'`),
        ),
      ),
    ))
    .returning({ eventId: dodoWebhookEvents.eventId })
  if (re) return true
  if (existing.status === "failed") return false
  throw new Error(`Dodo webhook ${eventId} is already being processed`)
}

async function completeEvent(eventId: string, status: "processed" | "failed", orderId?: string, errorMessage?: string) {
  await db
    .update(dodoWebhookEvents)
    .set({ processingStatus: status, orderId, errorMessage, processedAt: new Date() })
    .where(eq(dodoWebhookEvents.eventId, eventId))
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : undefined)
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined)

/**
 * Find the order a webhook refers to. The checkout session id comes first: Dodo sets it, and it was
 * saved on the order when the session was created. `metadata.order_id` is only a fallback, because
 * metadata can be supplied by whoever starts a payment (a payment link takes it from the query
 * string). Finding an order is not proof of payment: see verifyPaymentMatchesOrder.
 */
async function findOrder(refs: { orderId?: string; sessionId?: string; paymentId?: string }): Promise<Order | undefined> {
  if (refs.sessionId) {
    const [o] = await db.select().from(billingOrders).where(eq(billingOrders.providerOrderId, refs.sessionId)).limit(1)
    if (o) return o
  }
  if (refs.orderId && /^[0-9a-f-]{36}$/i.test(refs.orderId)) {
    const [o] = await db.select().from(billingOrders).where(eq(billingOrders.id, refs.orderId)).limit(1)
    if (o) return o
  }
  if (refs.paymentId) {
    const [o] = await db.select().from(billingOrders).where(eq(billingOrders.providerPaymentId, refs.paymentId)).limit(1)
    if (o) return o
  }
  return undefined
}

function orderMeta(o: Order): Record<string, unknown> {
  return o.metadata && typeof o.metadata === "object" && !Array.isArray(o.metadata) ? (o.metadata as Record<string, unknown>) : {}
}

type FulfilResult =
  | { kind: SellableKind; order: Order; mismatch?: undefined; warning?: PaymentMismatchReason }
  | { kind: null; order: Order; mismatch: PaymentMismatchReason }

/**
 * Fulfil a paid order exactly once. Returns the kind fulfilled, or null if already handled.
 *
 * With `verify`, the payment must first be shown to be for this order (session, product and price:
 * see verifyPaymentMatchesOrder). A payment that is not gets nothing: the order is left unpaid with
 * failureReason "payment_mismatch" and the reason is returned. The order's real payment can still
 * fulfil it afterwards. Only admin settlement skips the check; that is the owner's override.
 */
async function fulfilOrder(orderId: string, payment: Record<string, unknown>, eventId: string, verify: boolean): Promise<FulfilResult | null> {
  return db.transaction(async (tx: Tx): Promise<FulfilResult | null> => {
    await tx.execute(sql`SELECT id FROM billing_orders WHERE id = ${orderId} FOR UPDATE`)
    const [order] = await tx.select().from(billingOrders).where(eq(billingOrders.id, orderId)).limit(1)
    if (!order) throw new Error(`Order ${orderId} not found`)
    if (order.paymentProvider !== "dodo") throw new Error("Not a Dodo order")
    if (order.status !== "pending" && order.status !== "failed") return null
    const item = getSellable(order.catalogKey)
    if (!item) throw new Error(`Order ${orderId} has unknown catalog key ${order.catalogKey}`)

    let amountWarning: PaymentMismatchReason | undefined
    if (verify) {
      const check = verifyPaymentMatchesOrder(order, payment)
      if (check.ok) amountWarning = check.warning
      if (!check.ok) {
        await tx
          .update(billingOrders)
          .set({
            status: "failed",
            failureReason: "payment_mismatch",
            metadata: { ...orderMeta(order), paymentMismatch: { reason: check.reason, paymentId: str(payment.payment_id) ?? null, eventId, at: new Date().toISOString() } },
            updatedAt: new Date(),
          })
          .where(eq(billingOrders.id, order.id))
        return { kind: null, order, mismatch: check.reason }
      }
    }

    const paymentId = str(payment.payment_id)
    const totalAmount = num(payment.total_amount)
    const currency = str(payment.currency)
    const tax = num(payment.tax)
    const paidFields = {
      status: "paid" as const,
      providerPaymentId: paymentId ?? order.providerPaymentId,
      currency: currency ?? order.currency,
      amountTotal: totalAmount ?? order.amountTotal,
      amountTax: tax ?? order.amountTax,
      amountSubtotal: totalAmount !== undefined && tax !== undefined ? totalAmount - tax : order.amountSubtotal,
      failureReason: null,
      updatedAt: new Date(),
    }
    const meta = { ...orderMeta(order), billingProvider: "dodo", providerPaymentId: paymentId, eventId, invoiceUrl: str(payment.invoice_url) }

    if (item.kind === "credits") {
      if (!order.userId) throw new Error("Credit purchases require an account")
      const [u] = await tx
        .update(users)
        .set({
          credits: sql`${users.credits} + ${order.credits}`,
          totalCreditsEarned: sql`${users.totalCreditsEarned} + ${order.credits}`,
          updatedAt: new Date(),
        })
        .where(eq(users.id, order.userId))
        .returning({ credits: users.credits })
      if (!u) throw new Error(`User ${order.userId} not found for order ${order.id}`)
      const [txRow] = await tx
        .insert(creditTransactions)
        .values({
          userId: order.userId,
          type: "purchase",
          amount: order.credits,
          balanceBefore: u.credits - order.credits,
          balanceAfter: u.credits,
          description: `Dodo Payments purchase: ${order.catalogKey}`,
          status: "completed",
          metadata: { billingOrderId: order.id, providerPaymentId: paymentId, eventId },
        })
        .returning({ id: creditTransactions.id })
      await tx
        .update(billingOrders)
        .set({ ...paidFields, creditTransactionId: txRow.id, metadata: { ...meta, purchaseTransactionId: txRow.id } })
        .where(eq(billingOrders.id, order.id))
      return { kind: item.kind, order, warning: amountWarning }
    }

    if (item.kind === "renewal" && item.renewal) {
      if (!order.userId) throw new Error("Renewal purchases require an account")
      await grantRenewalAttempts(tx, order.userId, item.renewal.slug, item.renewal.attempts, order.id)
      await tx.update(billingOrders).set({ ...paidFields, metadata: meta }).where(eq(billingOrders.id, order.id))
      return { kind: item.kind, order, warning: amountWarning }
    }

    const [buyer] = order.userId
      ? await tx.select({ email: users.email }).from(users).where(eq(users.id, order.userId)).limit(1)
      : []
    const accountEmail = buyer?.email && !buyer.email.endsWith("@users.accessibility.build") ? buyer.email : undefined
    const buyerEmail = normalizeEmail(accountEmail || str((payment.customer as Record<string, unknown> | undefined)?.email) || "")
    if (buyerEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail)) {
      throw new Error("The confirmed payment is missing a valid buyer email")
    }

    if (item.kind === "course" && item.course) {
      await grantCourseLicence(
        { slug: item.course.slug, licenceType: item.course.licence, ownerUserId: order.userId, ownerEmail: buyerEmail, billingOrderId: order.id, source: "purchase" },
        tx
      )
    } else if (item.kind === "template" && item.template) {
      await tx
        .insert(productEntitlements)
        .values({ userId: order.userId, email: buyerEmail, productSlug: item.template.slug, licence: item.template.licence, billingOrderId: order.id, source: "purchase" })
        .onConflictDoNothing()
    }
    await tx.update(billingOrders).set({ ...paidFields, metadata: { ...meta, buyerEmail } }).where(eq(billingOrders.id, order.id))
    return { kind: item.kind, order, warning: amountWarning }
  })
}

async function sendFulfilmentEmail(kind: string, orderId: string) {
  try {
    if (kind === "course") return void (await sendCoursePurchaseEmail(orderId))
    if (kind === "template") return void (await sendTemplatePurchaseEmail(orderId))
    // Renewals are confirmed on the certificate page; the credit-pack email would mislead.
    if (kind === "renewal") return
    const [o] = await db.select().from(billingOrders).where(eq(billingOrders.id, orderId)).limit(1)
    if (!o?.userId) return
    const [u] = await db.select({ email: users.email, firstName: users.firstName, lastName: users.lastName, credits: users.credits }).from(users).where(eq(users.id, o.userId)).limit(1)
    const item = getSellable(o.catalogKey)
    if (!u || !item) return
    sendPurchaseConfirmationEmail({
      type: "purchase_confirmation",
      recipient: { email: u.email, firstName: u.firstName, lastName: u.lastName },
      orderId: o.id,
      packName: item.name,
      credits: o.credits,
      amountFormatted: formatAmountForEmail(o.amountTotal, o.currency),
      currency: o.currency,
      paymentProvider: "dodo",
      newBalance: u.credits,
    })
  } catch {
    // Email must never fail the webhook.
  }
}

async function markFailed(order: Order, reason: string) {
  if (order.status !== "pending") return
  await db
    .update(billingOrders)
    .set({ status: "failed", failureReason: reason.slice(0, 500), updatedAt: new Date() })
    .where(and(eq(billingOrders.id, order.id), eq(billingOrders.status, "pending")))
}

/** Reverse an order after a refund or a lost dispute. */
async function reverseOrder(order: Order, amountMinor: number, isPartial: boolean, reason: string, refundId?: string) {
  const item = getSellable(order.catalogKey)
  const full = !isPartial && amountMinor >= order.amountTotal
  if (!item || item.kind !== "credits") {
    // Access to a course, a template or renewal attempts is all or nothing, so only a full refund
    // takes it away. A partial refund is recorded on the order and leaves access in place; partial
    // refunds that add up to the whole payment count as a full one.
    const outcome = await db.transaction(async (tx: Tx) => {
      await tx.execute(sql`SELECT id FROM billing_orders WHERE id = ${order.id} FOR UPDATE`)
      const [o] = await tx.select().from(billingOrders).where(eq(billingOrders.id, order.id)).limit(1)
      if (!o) return null
      const meta = orderMeta(o)
      const refundIds = Array.isArray(meta.refundIds) ? meta.refundIds.filter((id): id is string => typeof id === "string") : []
      // A redelivered refund must not be counted twice.
      const counted = Boolean(refundId && refundIds.includes(refundId))
      const refundedAmountMinor = Math.max(0, Number(meta.refundedAmountMinor) || 0) + (counted ? 0 : Math.max(0, amountMinor))
      const fullRefund = !isPartial || refundedAmountMinor >= o.amountTotal
      const alreadyRefunded = o.status === "refunded"
      await tx
        .update(billingOrders)
        .set({
          // A full refund is marked "refunded" below, once access has actually been taken away.
          ...(fullRefund || alreadyRefunded ? {} : { status: "partially_refunded" as const }),
          providerRefundId: refundId ?? o.providerRefundId,
          metadata: { ...meta, refundedAmountMinor, refundIds: refundId && !counted ? [...refundIds, refundId] : refundIds },
          updatedAt: new Date(),
        })
        .where(eq(billingOrders.id, o.id))
      return { fullRefund, alreadyRefunded }
    })
    // Access is revoked once per order: a lost dispute after a full refund has nothing left to take.
    if (!outcome?.fullRefund || outcome.alreadyRefunded) return
    if (item?.kind === "course") await revokeCourseLicenceForOrder(order.id, reason)
    if (item?.kind === "renewal" && item.renewal && order.userId) await revokeRenewalAttempts(order.userId, item.renewal.slug, item.renewal.attempts, order.id, reason)
    if (item?.kind === "template") {
      await db
        .update(productEntitlements)
        .set({ revokedAt: new Date(), note: reason })
        .where(and(eq(productEntitlements.billingOrderId, order.id), isNull(productEntitlements.revokedAt)))
    }
    await db
      .update(billingOrders)
      .set({ status: "refunded", updatedAt: new Date() })
      .where(eq(billingOrders.id, order.id))
    return
  }
  if (!order.userId) throw new Error("Credit refund requires an account")

  let reversedCredits = 0
  await db.transaction(async (tx: Tx) => {
    await tx.execute(sql`SELECT id FROM billing_orders WHERE id = ${order.id} FOR UPDATE`)
    const [o] = await tx.select().from(billingOrders).where(eq(billingOrders.id, order.id)).limit(1)
    if (!o?.userId) return
    const meta = orderMeta(o)
    const already = Number(meta.refundedCredits || 0)
    const ratio = Math.min(1, amountMinor / Math.max(o.amountTotal, 1))
    const target = full ? o.credits : Math.min(o.credits, Math.round(o.credits * ratio))
    const toReverse = Math.max(0, target - already)
    if (toReverse === 0) return
    const [u] = await tx.select({ credits: users.credits }).from(users).where(eq(users.id, o.userId)).limit(1)
    if (!u || u.credits < toReverse) {
      await tx
        .update(billingOrders)
        .set({ status: "action_required", metadata: { ...meta, actionRequiredReason: "insufficient_credits_for_refund_reversal" }, updatedAt: new Date() })
        .where(eq(billingOrders.id, o.id))
      return
    }
    const [after] = await tx
      .update(users)
      .set({ credits: sql`${users.credits} - ${toReverse}`, updatedAt: new Date() })
      .where(eq(users.id, o.userId))
      .returning({ credits: users.credits })
    const [t] = await tx
      .insert(creditTransactions)
      .values({
        userId: o.userId,
        type: "refund",
        amount: -toReverse,
        balanceBefore: after.credits + toReverse,
        balanceAfter: after.credits,
        description: `Credit reversal (${reason}): ${o.catalogKey}`,
        status: "completed",
        metadata: { billingOrderId: o.id, refundId },
      })
      .returning({ id: creditTransactions.id })
    reversedCredits = toReverse
    const total = already + toReverse
    await tx
      .update(billingOrders)
      .set({
        status: total >= o.credits ? "refunded" : "partially_refunded",
        providerRefundId: refundId ?? o.providerRefundId,
        metadata: { ...meta, refundedCredits: total, refundTransactionIds: [...((meta.refundTransactionIds as string[]) || []), t.id] },
        updatedAt: new Date(),
      })
      .where(eq(billingOrders.id, o.id))
  })

  if (!reversedCredits) return
  try {
    const [u] = await db.select({ email: users.email, firstName: users.firstName, lastName: users.lastName, credits: users.credits }).from(users).where(eq(users.id, order.userId)).limit(1)
    if (u) {
      sendRefundNotificationEmail({
        type: "refund_notification",
        recipient: { email: u.email, firstName: u.firstName, lastName: u.lastName },
        orderId: order.id,
        packName: item.name,
        creditsReversed: reversedCredits,
        refundAmountFormatted: formatAmountForEmail(amountMinor, order.currency),
        currency: order.currency,
        remainingBalance: u.credits,
      })
    }
  } catch {
    // Email must never fail the webhook.
  }
}

/**
 * The payment was for this order (its checkout session or product matched) and the order has been
 * fulfilled, but the amount looked lower than the catalogue price. Tell the owner so a wrong price,
 * discount or tax setting in Dodo is noticed. Never blocks the buyer.
 */
async function reportAmountWarning(order: Order, payment: Record<string, unknown>, reason: PaymentMismatchReason, eventId: string) {
  const paid = { total: num(payment.total_amount) ?? null, tax: num(payment.tax) ?? null, currency: str(payment.currency) ?? null }
  const settled = { total: num(payment.settlement_amount) ?? null, tax: num(payment.settlement_tax) ?? null, currency: str(payment.settlement_currency) ?? null }
  console.warn(`[billing:amount_warning] Dodo payment for order ${order.id} was fulfilled but looked short (${reason})`, JSON.stringify({ eventId, paid, settled, expectedBeforeTax: order.amountSubtotal, currency: order.currency }))
  try {
    await sendOwnerAlert({
      subject: `Order ${order.id} fulfilled, but the amount looks low`,
      lines: [
        "A Dodo payment matched this order by checkout session or product, so the order was fulfilled. The amount looked lower than the catalogue price, which usually means a discount, a tax-inclusive price or a settlement figure reported after fees.",
        `Order: ${order.id} (${order.catalogKey})`,
        `Dodo payment: ${str(payment.payment_id) ?? "not stated"}`,
        `What looked short: ${reason}`,
        `Paid (minor units): ${paid.total ?? "not stated"} ${paid.currency ?? ""}, of which tax ${paid.tax ?? "not stated"}`,
        `Settled (minor units): ${settled.total ?? "not stated"} ${settled.currency ?? ""}, of which tax ${settled.tax ?? "not stated"}`,
        `Catalogue price before tax (minor units): ${order.amountSubtotal} ${order.currency}`,
        "Nothing needs doing for the buyer. Check the product price and tax settings in Dodo if this was not expected.",
      ],
    })
  } catch (error) {
    console.error("[billing:amount_warning] could not alert the owner", error)
  }
}

/**
 * A succeeded payment named one of our orders but was not for it (wrong session, wrong product or
 * too little money). Nothing was fulfilled. Record it in the billing funnel and tell the owner: it
 * is either an attempt to get a product without paying for it, or a real buyer who needs help.
 */
async function reportPaymentMismatch(order: Order, payment: Record<string, unknown>, reason: PaymentMismatchReason, eventId: string) {
  const details = {
    eventId,
    reason,
    catalogKey: order.catalogKey,
    paymentId: str(payment.payment_id) ?? null,
    paymentSessionId: str(payment.checkout_session_id) ?? null,
    orderSessionId: order.providerOrderId,
    paymentCart: Array.isArray(payment.product_cart) ? payment.product_cart.slice(0, 5) : null,
    orderProductId: str(orderMeta(order).dodoProductId) ?? null,
    paid: { total: num(payment.total_amount) ?? null, tax: num(payment.tax) ?? null, currency: str(payment.currency) ?? null },
    settled: { total: num(payment.settlement_amount) ?? null, tax: num(payment.settlement_tax) ?? null, currency: str(payment.settlement_currency) ?? null },
    expected: { beforeTax: order.amountSubtotal, currency: order.currency },
  }
  console.error(`[billing:payment_mismatch] Dodo payment did not match order ${order.id}; nothing was fulfilled`, JSON.stringify(details))
  await logBillingFunnelEvent({
    eventType: "webhook_error",
    eventSource: "service:processDodoWebhook",
    paymentProvider: "dodo",
    userId: order.userId ?? undefined,
    orderId: order.id,
    catalogKey: order.catalogKey.slice(0, 64),
    providerOrderId: order.providerOrderId ?? undefined,
    providerPaymentId: details.paymentId ?? undefined,
    status: "payment_mismatch",
    errorCode: "payment_mismatch",
    errorMessage: reason,
    metadata: details,
  })
  const money = (amount: number | null, currency: string | null) => {
    if (amount === null || !currency) return "not stated"
    try {
      return formatAmountForEmail(amount, currency)
    } catch {
      return `${amount} ${currency} (minor units)`
    }
  }
  try {
    await sendOwnerAlert({
      subject: `Payment did not match order ${order.id}`,
      lines: [
        "A Dodo payment named this order but was not for it, so nothing was fulfilled. The order is marked failed with the reason payment_mismatch.",
        `Order: ${order.id} (${order.catalogKey})`,
        `Dodo payment: ${details.paymentId ?? "not stated"}`,
        `What did not match: ${reason}`,
        `Paid: ${money(details.paid.total, details.paid.currency)} including ${money(details.paid.tax, details.paid.currency)} tax`,
        `Price before tax: ${money(order.amountSubtotal, order.currency)}`,
        `Checkout session on the payment: ${details.paymentSessionId ?? "none"}. On the order: ${details.orderSessionId ?? "none"}`,
        `Products on the payment: ${details.paymentCart ? JSON.stringify(details.paymentCart) : "none"}. On the order: ${details.orderProductId ?? "none"}`,
        "If this was a real buyer, check the payment in Dodo, then settle the order by hand in Admin, Billing. If not, refund the payment in Dodo.",
      ],
    })
  } catch {
    // The alert must never fail the webhook; the console line and funnel event above remain.
  }
}

export async function processDodoWebhook(eventId: string, event: DodoWebhookEvent) {
  const claimed = await claimEvent(eventId, event)
  if (!claimed) {
    await logBillingFunnelEvent({ eventType: "webhook_duplicate", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", status: "duplicate", metadata: { eventId, type: event.type } })
    return { duplicate: true as const }
  }
  const d = event.data || {}
  let orderId: string | undefined
  let note: string | undefined
  try {
    switch (event.type) {
      case "payment.succeeded": {
        const metadata = (d.metadata as Record<string, unknown>) || {}
        const order = await findOrder({ orderId: str(metadata.order_id), sessionId: str(d.checkout_session_id), paymentId: str(d.payment_id) })
        if (order) {
          orderId = order.id
          const result = await fulfilOrder(order.id, d, eventId, true)
          if (result?.mismatch) {
            // Acknowledged all the same: a retry would only reach the same verdict.
            note = `payment_mismatch: ${result.mismatch}`
            await reportPaymentMismatch(order, d, result.mismatch, eventId)
            break
          }
          if (result?.kind) await sendFulfilmentEmail(result.kind, order.id)
          if (result?.kind && result.warning) await reportAmountWarning(order, d, result.warning, eventId)
        }
        await logBillingFunnelEvent({ eventType: "webhook_paid", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", orderId, providerPaymentId: str(d.payment_id), status: order ? "paid" : "order_not_found", metadata: { eventId } })
        break
      }
      case "payment.failed":
      case "payment.cancelled": {
        const metadata = (d.metadata as Record<string, unknown>) || {}
        const order = await findOrder({ orderId: str(metadata.order_id), sessionId: str(d.checkout_session_id), paymentId: str(d.payment_id) })
        if (order) {
          orderId = order.id
          await markFailed(order, str(d.error_message) || event.type)
        }
        await logBillingFunnelEvent({ eventType: "webhook_failed", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", orderId, providerPaymentId: str(d.payment_id), status: event.type, errorMessage: str(d.error_message) })
        break
      }
      case "payment.processing": {
        await logBillingFunnelEvent({ eventType: "webhook_pending", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", providerPaymentId: str(d.payment_id), status: "processing" })
        break
      }
      case "refund.succeeded": {
        const order = await findOrder({ paymentId: str(d.payment_id) })
        if (order) {
          orderId = order.id
          await reverseOrder(order, num(d.amount) ?? order.amountTotal, Boolean(d.is_partial), "refund", str(d.refund_id))
        }
        await logBillingFunnelEvent({ eventType: "webhook_refund", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", orderId, providerPaymentId: str(d.payment_id), status: d.is_partial ? "partially_refunded" : "refunded" })
        break
      }
      case "dispute.lost": {
        const order = await findOrder({ paymentId: str(d.payment_id) })
        if (order) {
          orderId = order.id
          await reverseOrder(order, order.amountTotal, false, "dispute lost")
        }
        await logBillingFunnelEvent({ eventType: "webhook_refund", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", orderId, providerPaymentId: str(d.payment_id), status: "dispute_lost" })
        break
      }
      default:
        break
    }
    await completeEvent(eventId, "processed", orderId, note)
    return { duplicate: false as const, orderId }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    await completeEvent(eventId, "failed", orderId, message.slice(0, 1000))
    await logBillingFunnelEvent({ eventType: "webhook_error", eventSource: "service:processDodoWebhook", paymentProvider: "dodo", orderId, status: "error", errorMessage: message })
    throw err
  }
}

/** For the return page: the order's current status, owned by this user. */
export async function getOrderStatusForViewer(orderId: string, userId?: string, guestToken?: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)) return null
  const [o] = await db
    .select()
    .from(billingOrders)
    .where(eq(billingOrders.id, orderId))
    .limit(1)
  if (!o) return null
  const ownsOrder = Boolean(userId && o.userId === userId)
  const item = getSellable(o.catalogKey)
  const meta = orderMeta(o)
  const guestCanView = o.paymentProvider === "dodo" && item && item.kind !== "credits" && meta.guestCheckout === true
    && verifyGuestCheckoutToken(guestToken, meta.guestCheckoutTokenHash)
  if (!ownsOrder && !guestCanView) return null
  return { id: o.id, status: o.status, item, requiresSignIn: !ownsOrder }
}

// ── Admin: settling an order by hand ──────────────────────────────────────────────────────────

/** A manual settlement that cannot go ahead. `status` is the HTTP status the admin route answers with. */
export class ManualSettlementError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = "ManualSettlementError"
    this.status = status
  }
}

export interface ManualSettlementInput {
  orderId: string
  /** The admin settling the order. Kept on the order with the reason. */
  admin: { id: string; email: string | null }
  /** Why the order is settled by hand. The admin route checks its length; it is never optional. */
  reason: string
  /** The Dodo payment to settle against. Optional for an account's order, required for a guest order. */
  providerPaymentId?: string
  /** What the admin was told would be granted, in words. Kept with the settlement record. */
  granted?: string
}

export type ManualSettlementResult =
  | {
      settled: true
      orderId: string
      userId: string | null
      catalogKey: string
      kind: SellableKind
      /** The Dodo payment the order was settled against, or null when none was named. */
      paymentId: string | null
      /** How that payment compared with the order. Recorded for the audit trail, never enforced here. */
      paymentCheck: "matched" | "no_payment" | PaymentMismatchReason
    }
  /** The order was already paid or refunded: nothing was granted this time. */
  | { settled: false; orderId: string; userId: string | null; catalogKey: string; status: Order["status"] }

/**
 * Admin settlement of a Dodo order paid outside the webhook (after a webhook outage, or for an order
 * held as "payment_mismatch" that the owner has checked). It is a deliberate override: the automatic
 * match between payment and order is recorded but not enforced.
 *
 * What is still checked:
 *  - Settling twice grants once. An order that is no longer unpaid is returned as it is, and
 *    fulfilOrder locks the row, so two admins or a double click cannot both grant.
 *  - A payment that is named must exist in Dodo with the status "succeeded", and must not already
 *    have settled another order.
 *  - A guest order needs such a payment, and the payment must name the order: the buyer's email,
 *    which decides who gets access, is taken from it.
 * The caller records the settlement with logAdminAction (app/api/admin/billing/operations).
 */
export async function settleDodoOrderManually(input: ManualSettlementInput): Promise<ManualSettlementResult> {
  const reason = input.reason.trim()
  if (!reason) throw new ManualSettlementError("A reason is required to settle an order by hand", 400)
  const order = await findOrder({ orderId: input.orderId })
  if (!order) throw new ManualSettlementError("Billing order not found", 404)
  if (order.paymentProvider !== "dodo") throw new ManualSettlementError("Not a Dodo order", 400)
  const summary = { orderId: order.id, userId: order.userId, catalogKey: order.catalogKey }
  if (order.status !== "pending" && order.status !== "failed") return { settled: false, ...summary, status: order.status }

  const item = getSellable(order.catalogKey)
  if (!item) throw new ManualSettlementError(`"${order.catalogKey}" is no longer on sale, so there is nothing to grant for this order`, 409)
  if (!order.userId && (item.kind === "credits" || item.kind === "renewal")) {
    throw new ManualSettlementError("This product needs an account, and the order has none", 409)
  }

  const paymentId = str(input.providerPaymentId)?.trim()
  let payment: Record<string, unknown> = {}
  let paymentCheck: "matched" | "no_payment" | PaymentMismatchReason = "no_payment"
  if (paymentId) {
    const [used] = await db
      .select({ id: billingOrders.id })
      .from(billingOrders)
      .where(and(
        eq(billingOrders.providerPaymentId, paymentId),
        sql`${billingOrders.id} <> ${order.id}`,
        or(
          eq(billingOrders.status, "paid"),
          eq(billingOrders.status, "refunded"),
          eq(billingOrders.status, "partially_refunded"),
          eq(billingOrders.status, "action_required"),
        ),
      ))
      .limit(1)
    if (used) throw new ManualSettlementError(`Dodo payment ${paymentId} has already settled order ${used.id}`, 409)

    let confirmed: Record<string, unknown>
    try {
      confirmed = (await getDodoClient().payments.retrieve(paymentId)) as unknown as Record<string, unknown>
    } catch (err) {
      throw new ManualSettlementError(`Dodo could not return payment ${paymentId}: ${err instanceof Error ? err.message : "the request failed"}`, 502)
    }
    if (confirmed.status !== "succeeded") {
      throw new ManualSettlementError(`Dodo payment ${paymentId} has the status "${String(confirmed.status)}", not "succeeded", so it cannot settle an order`, 409)
    }
    if (!order.userId) {
      const metadata = (confirmed.metadata as Record<string, unknown> | null | undefined) ?? {}
      const namesOrder = metadata.order_id === order.id || (Boolean(order.providerOrderId) && confirmed.checkout_session_id === order.providerOrderId)
      if (!namesOrder) {
        throw new ManualSettlementError(`Dodo payment ${paymentId} does not name this guest order. The buyer's email is taken from the payment, so it has to be this order's own payment`, 409)
      }
    }
    payment = confirmed
    const check = verifyPaymentMatchesOrder(order, confirmed)
    paymentCheck = check.ok ? check.warning ?? "matched" : check.reason
  } else if (!order.userId) {
    throw new ManualSettlementError("A succeeded Dodo payment is required to settle a guest order: the buyer's email is taken from it", 400)
  }

  let kind: SellableKind | null
  try {
    kind = (await fulfilOrder(order.id, payment, `manual:${Date.now()}`, false))?.kind ?? null
  } catch (err) {
    throw new ManualSettlementError(err instanceof Error ? err.message : "The order could not be fulfilled", 409)
  }
  if (!kind) {
    // Settled by the webhook or another admin between the check above and the lock.
    const [current] = await db.select({ status: billingOrders.status }).from(billingOrders).where(eq(billingOrders.id, order.id)).limit(1)
    return { settled: false, ...summary, status: current?.status ?? order.status }
  }
  const grantedKind: SellableKind = kind

  try {
    await db.transaction(async (tx: Tx) => {
      await tx.execute(sql`SELECT id FROM billing_orders WHERE id = ${order.id} FOR UPDATE`)
      const [settled] = await tx.select().from(billingOrders).where(eq(billingOrders.id, order.id)).limit(1)
      if (!settled) return
      const meta = orderMeta(settled)
      const earlier = Array.isArray(meta.manualSettlements) ? meta.manualSettlements : []
      await tx
        .update(billingOrders)
        .set({
          metadata: {
            ...meta,
            manualSettlements: [
              ...earlier,
              {
                action: "mark_paid",
                settledAt: new Date().toISOString(),
                settledBy: input.admin.id,
                settledByEmail: input.admin.email,
                reason,
                providerPaymentId: paymentId ?? null,
                paymentCheck,
                granted: input.granted ?? grantedKind,
              },
            ],
          },
          updatedAt: new Date(),
        })
        .where(eq(billingOrders.id, order.id))
    })
  } catch (err) {
    // The grant has happened; a missing note on the order must not report it as failed.
    console.error(`[billing:manual_settlement] order ${order.id} was settled but the note on the order could not be saved`, err)
  }

  await sendFulfilmentEmail(grantedKind, order.id)
  return { settled: true, ...summary, kind: grantedKind, paymentId: paymentId ?? null, paymentCheck }
}
