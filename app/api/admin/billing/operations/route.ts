import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { AdminAccessError, requireAdminApi } from '@/lib/admin-auth'
import { logAdminAction } from '@/lib/admin-utils'
import {
  AdminBillingError,
  closeOrderWithoutGrant,
  countDecisions,
  describeGrant,
  describeProduct,
  getAdminOrderDetail,
  isOrderId,
  listAdminOrders,
  orderActions,
  parseOrderListParams,
  paymentLinkProducts,
  resolveRefundHold,
  statusLabel,
} from '@/lib/admin/billing'
import {
  isAdminBillingReasonValid,
  MIN_ADMIN_BILLING_REASON_LENGTH,
  normalizeAdminBillingReason,
} from '@/lib/billing/admin-operations'
import { getCatalogPack, isCheckoutCatalogKey } from '@/lib/billing/catalog'
import { sendPurchaseConfirmationEmail, formatAmountForEmail } from '@/lib/email/service'
import { getBillingProvider } from '@/lib/billing/provider'
import { ManualSettlementError, settleDodoOrderManually } from '@/lib/billing/dodo-service'
import { createProviderCheckoutSessionForCatalog, markBillingOrderPaidManually } from '@/lib/billing/service'
import { db } from '@/lib/db'
import { billingOrders, users } from '@/lib/db/schema'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Admin, Billing: the orders list and the actions on one order.
 *
 * GET  ?orderId=<uuid>   everything known about one order (the detail panel)
 * GET  (filters)         one page of orders of every provider, guest orders included, plus the
 *                        "needs a decision" counts. Filters: status, provider, kind, decision, from,
 *                        to, q, page, pageSize, sort (see parseOrderListParams).
 * POST { action }        create_payment_link | settle_order | close_order | resolve_refund_hold.
 *                        Every action needs a typed reason and is written to the admin audit log.
 */
type OperationsAction = 'create_payment_link' | 'settle_order' | 'close_order' | 'resolve_refund_hold'

const NO_STORE = { headers: { 'Cache-Control': 'no-store' } }

function parseString(value: unknown, maxLength = 256) {
  if (typeof value !== 'string') {
    return ''
  }

  return value.trim().slice(0, maxLength)
}

function parseMetadata(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  return value as Record<string, unknown>
}

function getReasonValidationError(reason: string) {
  if (!reason) {
    return 'reason is required'
  }

  if (!isAdminBillingReasonValid(reason)) {
    return `reason must be at least ${MIN_ADMIN_BILLING_REASON_LENGTH} characters`
  }

  return null
}

function fullNameForUser(user: {
  firstName: string | null
  lastName: string | null
}) {
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim()
  return fullName || undefined
}

async function appendAdminPaymentLinkMetadata(params: {
  orderId: string
  adminId: string
  adminEmail: string | null
  reason: string
  mode: 'new_order' | 'existing_order'
  paymentLinkUrl: string
}) {
  await db.transaction(async (tx) => {
    const [order] = await tx
      .select({
        id: billingOrders.id,
        metadata: billingOrders.metadata,
      })
      .from(billingOrders)
      .where(eq(billingOrders.id, params.orderId))
      .limit(1)

    if (!order) {
      return
    }

    const metadata = parseMetadata(order.metadata)
    const adminRequests = Array.isArray(metadata.adminPaymentLinkRequests)
      ? metadata.adminPaymentLinkRequests
      : []

    await tx
      .update(billingOrders)
      .set({
        metadata: {
          ...metadata,
          adminPaymentLinkRequests: [
            ...adminRequests,
            {
              requestedAt: new Date().toISOString(),
              requestedBy: params.adminId,
              requestedByEmail: params.adminEmail,
              reason: params.reason,
              mode: params.mode,
              paymentLinkUrl: params.paymentLinkUrl,
            },
          ],
        },
        updatedAt: new Date(),
      })
      .where(eq(billingOrders.id, params.orderId))
  })
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminApi()

    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('orderId')
    if (orderId !== null) {
      const detail = await getAdminOrderDetail(orderId.trim())
      if (!detail) return NextResponse.json({ error: 'Billing order not found' }, { status: 404 })
      return NextResponse.json(detail, NO_STORE)
    }

    const [list, decisions] = await Promise.all([listAdminOrders(parseOrderListParams(searchParams)), countDecisions()])
    return NextResponse.json({ ...list, decisions, paymentLinkProducts: paymentLinkProducts() }, NO_STORE)
  } catch (error) {
    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }

    console.error('Admin billing operations GET failed:', error)
    return NextResponse.json({ error: 'The orders could not be loaded' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdminApi()
    const body = await request.json().catch(() => ({}))

    const action = parseString((body as Record<string, unknown>).action, 64) as OperationsAction
    const adminEmail = admin.emailAddresses.find((address) => address.id === admin.primaryEmailAddressId)?.emailAddress || admin.emailAddresses[0]?.emailAddress || null
    const actor = { id: admin.id, email: adminEmail }

    if (action === 'create_payment_link') {
      const userId = parseString((body as Record<string, unknown>).userId, 128)
      const catalogKey = parseString((body as Record<string, unknown>).catalogKey, 64)
      const reason = normalizeAdminBillingReason(
        parseString((body as Record<string, unknown>).reason, 500)
      )

      // Checked before anything is created: a link made with a retired provider would leave an
      // order that no working webhook can settle.
      if (getBillingProvider() !== 'dodo') {
        return NextResponse.json(
          { error: 'Payment links are created with Dodo Payments, and BILLING_PROVIDER names another provider' },
          { status: 409 }
        )
      }

      if (!userId) {
        return NextResponse.json({ error: 'userId is required' }, { status: 400 })
      }

      if (!isCheckoutCatalogKey(catalogKey)) {
        return NextResponse.json({ error: 'Invalid checkout catalogKey' }, { status: 400 })
      }

      const reasonValidationError = getReasonValidationError(reason)
      if (reasonValidationError) {
        return NextResponse.json({ error: reasonValidationError }, { status: 400 })
      }

      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
        })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1)

      if (!user) {
        return NextResponse.json({ error: 'Target user not found' }, { status: 404 })
      }

      const checkout = await createProviderCheckoutSessionForCatalog({
        userId: user.id,
        email: user.email,
        fullName: fullNameForUser(user),
        catalogKey,
      })

      if (checkout.mode !== 'payment_link') {
        return NextResponse.json(
          { error: 'Unexpected provider response while creating admin payment link' },
          { status: 500 }
        )
      }

      // Dodo: the hosted checkout session URL is the payment link (single use, valid 24 hours).
      await appendAdminPaymentLinkMetadata({
        orderId: checkout.orderId,
        adminId: admin.id,
        adminEmail,
        reason,
        mode: 'new_order',
        paymentLinkUrl: checkout.url,
      })
      await logAdminAction(admin.id, 'billing_admin_payment_link_created', {
        targetUserId: user.id,
        orderId: checkout.orderId,
        catalogKey,
        paymentLinkUrl: checkout.url,
        reason,
      })
      return NextResponse.json({ success: true, action, orderId: checkout.orderId, paymentLinkUrl: checkout.url })
    }

    if (action === 'settle_order' || action === 'close_order' || action === 'resolve_refund_hold') {
      const orderId = parseString((body as Record<string, unknown>).orderId, 64)
      const reason = normalizeAdminBillingReason(
        parseString((body as Record<string, unknown>).reason, 500)
      )
      if (!isOrderId(orderId)) {
        return NextResponse.json({ error: 'Billing order not found' }, { status: 404 })
      }
      const reasonValidationError = getReasonValidationError(reason)
      if (reasonValidationError) {
        return NextResponse.json({ error: reasonValidationError }, { status: 400 })
      }

      if (action === 'close_order') {
        // The opposite of settling: reviewed, nothing granted, out of the "needs a decision" queue.
        const closed = await closeOrderWithoutGrant({ orderId, admin: actor, reason })
        if (closed.changed) {
          await logAdminAction(admin.id, 'billing_order_closed_without_grant', {
            targetUserId: closed.userId,
            orderId,
            catalogKey: closed.catalogKey,
            product: describeProduct(closed.catalogKey).name,
            closedAs: closed.closedAs,
            granted: 'nothing',
            reason,
          })
        }
        return NextResponse.json({
          success: true,
          action,
          orderId,
          changed: closed.changed,
          message: closed.changed ? 'Order closed. Nothing was granted.' : 'This order was already closed. Nothing changed.',
        })
      }

      if (action === 'resolve_refund_hold') {
        const outcome = parseString((body as Record<string, unknown>).outcome, 32)
        if (outcome !== 'refunded' && outcome !== 'partially_refunded') {
          return NextResponse.json({ error: 'Choose whether the order was refunded in full or in part' }, { status: 400 })
        }
        const resolved = await resolveRefundHold({
          orderId,
          admin: actor,
          reason,
          outcome,
          reactivateUser: (body as Record<string, unknown>).reactivateUser === true,
        })
        if (resolved.changed) {
          await logAdminAction(admin.id, 'billing_action_required_resolved', {
            targetUserId: resolved.userId,
            orderId,
            outcome: resolved.status,
            reactivatedUser: resolved.reactivatedUser,
            reason,
          })
        }
        return NextResponse.json({
          success: true,
          action,
          orderId,
          changed: resolved.changed,
          message: resolved.changed
            ? `Refund hold resolved. The order is now ${resolved.status === 'refunded' ? 'refunded' : 'partly refunded'}${resolved.reactivatedUser ? ' and the account is switched back on' : ''}.`
            : 'This hold was already resolved. Nothing changed.',
        })
      }

      const providerPaymentId = parseString((body as Record<string, unknown>).providerPaymentId, 128)
      const [order] = await db
        .select({
          id: billingOrders.id,
          userId: billingOrders.userId,
          paymentProvider: billingOrders.paymentProvider,
          status: billingOrders.status,
          failureReason: billingOrders.failureReason,
          catalogKey: billingOrders.catalogKey,
          credits: billingOrders.credits,
          createdAt: billingOrders.createdAt,
        })
        .from(billingOrders)
        .where(eq(billingOrders.id, orderId))
        .limit(1)

      if (!order) {
        return NextResponse.json({ error: 'Billing order not found' }, { status: 404 })
      }
      const product = describeProduct(order.catalogKey, order.credits).name
      const granted = describeGrant(order)

      // The same rules the list uses to offer "Settle". Settling twice grants once: an order that is
      // already paid or refunded is reported as it is, and nothing is written to the audit log.
      if (order.status === 'paid' || order.status === 'refunded' || order.status === 'partially_refunded') {
        return NextResponse.json({
          success: true,
          action,
          orderId,
          settled: false,
          message: `This order is already ${statusLabel(order.status).toLowerCase()}. Nothing new was granted.`,
        })
      }
      const allowed = orderActions(order)
      if (!allowed.canSettle) {
        return NextResponse.json({ error: allowed.settleBlockedReason ?? 'This order cannot be settled by hand' }, { status: 409 })
      }

      if (order.paymentProvider === 'dodo') {
        const settled = await settleDodoOrderManually({
          orderId,
          admin: actor,
          reason,
          providerPaymentId: providerPaymentId || undefined,
          granted: granted ?? undefined,
        })
        if (!settled.settled) {
          // Settling twice grants once: say so, and write nothing to the audit log.
          return NextResponse.json({
            success: true,
            action,
            orderId,
            settled: false,
            message: `This order is already ${statusLabel(settled.status).toLowerCase()}. Nothing new was granted.`,
          })
        }
        await logAdminAction(admin.id, 'billing_order_manual_paid', {
          targetUserId: settled.userId,
          orderId,
          provider: 'dodo',
          catalogKey: settled.catalogKey,
          product,
          granted: granted ?? settled.kind,
          grantedKind: settled.kind,
          providerPaymentId: settled.paymentId,
          paymentCheck: settled.paymentCheck,
          reason,
        })
        return NextResponse.json({
          success: true,
          action,
          orderId,
          settled: true,
          granted: granted ?? settled.kind,
          paymentCheck: settled.paymentCheck,
          message: `Order settled. Granted: ${granted ?? settled.kind}.`,
        })
      }
      if (order.paymentProvider !== 'razorpay') {
        return NextResponse.json({ error: 'Stripe is retired and its orders cannot be settled here' }, { status: 400 })
      }

      // A Razorpay order from before the move to Dodo: credits only, granted once.
      const result = await markBillingOrderPaidManually({
        orderId,
        adminId: admin.id,
        reason,
        providerPaymentId: providerPaymentId || undefined,
      })

      if (result.creditsGranted) {
        await logAdminAction(admin.id, 'billing_order_manual_paid', {
          targetUserId: order.userId,
          orderId,
          provider: 'razorpay',
          catalogKey: order.catalogKey,
          product,
          granted: granted ?? `${order.credits} credits`,
          providerPaymentId: providerPaymentId || null,
          creditTransactionId: result.creditTransactionId,
          reason,
        })
      }

      // Send purchase confirmation email for admin settlement (fire-and-forget)
      if (result.creditsGranted) {
        try {
          const [settledOrder] = await db.select().from(billingOrders).where(eq(billingOrders.id, orderId)).limit(1)
          if (settledOrder?.userId) {
            const [orderUser] = await db
              .select({ email: users.email, firstName: users.firstName, lastName: users.lastName, credits: users.credits })
              .from(users)
              .where(eq(users.id, settledOrder.userId))
              .limit(1)
            if (orderUser?.email) {
              const pack = isCheckoutCatalogKey(settledOrder.catalogKey) ? getCatalogPack(settledOrder.catalogKey) : null
              sendPurchaseConfirmationEmail({
                type: 'purchase_confirmation',
                recipient: { email: orderUser.email, firstName: orderUser.firstName, lastName: orderUser.lastName },
                orderId: settledOrder.id,
                packName: pack?.name || settledOrder.catalogKey,
                credits: settledOrder.credits,
                amountFormatted: formatAmountForEmail(settledOrder.amountTotal, settledOrder.currency),
                currency: settledOrder.currency,
                paymentProvider: settledOrder.paymentProvider as 'stripe' | 'razorpay',
                newBalance: orderUser.credits,
              })
            }
          }
        } catch (emailErr) {
          console.error('[admin:billing] Failed to dispatch purchase confirmation email', emailErr)
        }
      }

      return NextResponse.json({
        success: true,
        action,
        orderId,
        settled: result.creditsGranted,
        granted: result.creditsGranted ? granted ?? `${order.credits} credits` : null,
        message: result.creditsGranted
          ? `Order settled. Granted: ${granted ?? `${order.credits} credits`}.`
          : 'Credits had already been granted for this order. Nothing new was granted.',
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error) {
    if (error instanceof AdminAccessError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode })
    }
    if (error instanceof AdminBillingError || error instanceof ManualSettlementError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }

    if (error instanceof Error) {
      if (error.message === 'MANUAL_MARK_REASON_REQUIRED') {
        return NextResponse.json({ error: 'reason is required' }, { status: 400 })
      }
      if (error.message === 'MANUAL_MARK_REASON_TOO_SHORT') {
        return NextResponse.json(
          { error: `reason must be at least ${MIN_ADMIN_BILLING_REASON_LENGTH} characters` },
          { status: 400 }
        )
      }
      if (error.message === 'BILLING_ORDER_NOT_FOUND') {
        return NextResponse.json({ error: 'Billing order not found' }, { status: 404 })
      }
      if (error.message === 'BILLING_ORDER_NOT_SETTLEABLE') {
        return NextResponse.json(
          { error: 'This order has been refunded or has a refund on hold, so it cannot be settled' },
          { status: 409 }
        )
      }
    }

    console.error('Admin billing operations POST failed:', error)
    // Admin only, so the real message is more use than a generic one (a missing Dodo product, for example).
    return NextResponse.json({ error: error instanceof Error && error.message ? error.message : 'The billing operation failed' }, { status: 500 })
  }
}
