// Checks that a Dodo payment really is the payment for one of our orders before anything is fulfilled.
//
// The webhook finds an order from references the payment carries, and a reference alone proves
// nothing: a Dodo payment link accepts metadata in its query string, and payments from other apps on
// the same Dodo account reach the same webhook. So the payment must also be for the checkout session,
// the product and the price that were saved when the order was created.
//
// Pure on purpose (no database, no network, no server-only imports) so every branch can be unit
// tested: scripts/billing/test-dodo-verify.mts.

export interface VerifiableOrder {
  /** Dodo checkout session id saved at checkout (billing_orders.provider_order_id). */
  providerOrderId: string | null
  /** Currency the catalogue price is held in. Dodo orders are created in USD. */
  currency: string
  /** Catalogue price before tax, in minor units, as saved at checkout (amount_subtotal of an unpaid order). */
  amountSubtotal: number
  /** Order metadata. `dodoProductId` is the Dodo product the checkout session was created for. */
  metadata: unknown
}

export type PaymentMismatchReason =
  | "session_mismatch"
  | "product_mismatch"
  | "amount_missing"
  | "amount_invalid"
  | "amount_too_low"
  | "settlement_too_low"
  | "amount_unverifiable"

/**
 * `warning` is set when the payment is accepted although its amount looks short. That only happens
 * when the checkout session or the product already proved the payment is for this order: the price
 * was then fixed by our own checkout session, so a shortfall points at Dodo-side configuration (a
 * discount, tax-inclusive pricing, a settlement figure reported after fees), not at a wrong payment.
 * Holding a real buyer's order for that would cost more than it protects. The caller should alert.
 */
export type PaymentVerification = { ok: true; warning?: PaymentMismatchReason } | { ok: false; reason: PaymentMismatchReason }

/**
 * Share of the price a converted settlement amount may fall short by. Only used when the buyer paid
 * in another currency (Dodo adaptive pricing), where the settlement figure comes out of a currency
 * conversion and can round a little under the catalogue price. Same-currency payments get no slack.
 */
export const SETTLEMENT_ROUNDING_TOLERANCE = 0.02

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined)
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined)
const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v)
const fail = (reason: PaymentMismatchReason): PaymentVerification => ({ ok: false, reason })

/**
 * The lowest pre-tax amount that is still the full price, after the discounts Dodo says it applied.
 * Discount codes are created by the owner in Dodo and reported in the signed payload. Percentages are
 * summed, which is never higher than what Dodo charges however it stacks them. Returns null when a
 * discount was applied whose size the payload does not state (a flat discount, or only the legacy
 * `discount_id`): the amount then cannot be checked against the price.
 */
function priceFloor(price: number, payment: Record<string, unknown>): number | null {
  const discounts = Array.isArray(payment.discounts) ? payment.discounts : []
  if (discounts.length === 0) return str(payment.discount_id) ? null : price
  let basisPoints = 0
  for (const discount of discounts) {
    const amount = isRecord(discount) ? num(discount.amount) : undefined
    if (!isRecord(discount) || discount.type !== "percentage" || amount === undefined || amount < 0) return null
    basisPoints += amount
  }
  const discounted = Math.floor((price * (10000 - Math.min(basisPoints, 10000))) / 10000)
  // One minor unit per discount for the rounding of each deduction.
  return Math.max(0, discounted - discounts.length)
}

/**
 * Does this payment pay for this order?
 *
 * - A checkout session id on the payment must be the session saved on the order.
 * - A product cart on the payment must be exactly the order's Dodo product, quantity 1.
 * - The amount before tax must cover the order's catalogue price (less any discount Dodo reports).
 *   Tax on top is fine. When the buyer paid in another currency the settlement figures are compared
 *   instead; with nothing comparable, the session or the product must have matched.
 * - A short amount blocks fulfilment only when neither the session nor the product matched. When
 *   one of them did, the payment is accepted with a `warning` (see PaymentVerification).
 *
 * Assumes prices are tax exclusive, which is how lib/billing/dodo-products.ts creates the products.
 */
export function verifyPaymentMatchesOrder(order: VerifiableOrder, payment: Record<string, unknown>): PaymentVerification {
  let identityConfirmed = false

  const sessionId = str(payment.checkout_session_id)
  if (sessionId) {
    if (sessionId !== order.providerOrderId) return fail("session_mismatch")
    identityConfirmed = true
  }

  const cart = Array.isArray(payment.product_cart) ? payment.product_cart : []
  if (cart.length > 0) {
    const expected = isRecord(order.metadata) ? str(order.metadata.dodoProductId) : undefined
    const line: unknown = cart[0]
    if (!expected || cart.length !== 1 || !isRecord(line) || line.product_id !== expected || line.quantity !== 1) {
      return fail("product_mismatch")
    }
    identityConfirmed = true
  }

  const total = num(payment.total_amount)
  const currency = str(payment.currency)?.toUpperCase()
  if (total === undefined || !currency) return fail("amount_missing")
  const tax = num(payment.tax) ?? 0
  const price = order.amountSubtotal
  if (!Number.isFinite(price) || price < 0 || total < 0 || tax < 0 || tax > total) return fail("amount_invalid")

  const floor = priceFloor(price, payment)
  const orderCurrency = order.currency.trim().toUpperCase()

  if (currency === orderCurrency) {
    if (floor === null) return identityConfirmed ? { ok: true } : fail("amount_unverifiable")
    if (total - tax >= floor) return { ok: true }
    return identityConfirmed ? { ok: true, warning: "amount_too_low" } : fail("amount_too_low")
  }

  // Paid in another currency: compare what Dodo settles, when it settles in the order's currency.
  const settled = num(payment.settlement_amount)
  if (settled !== undefined && str(payment.settlement_currency)?.toUpperCase() === orderCurrency && floor !== null) {
    const settledTax = num(payment.settlement_tax) ?? 0
    if (settled < 0 || settledTax < 0 || settledTax > settled) return fail("amount_invalid")
    const slack = Math.ceil(floor * SETTLEMENT_ROUNDING_TOLERANCE)
    if (settled - settledTax >= floor - slack) return { ok: true }
    return identityConfirmed ? { ok: true, warning: "settlement_too_low" } : fail("settlement_too_low")
  }

  // Nothing to compare the amount with, so the session or the product has to have matched.
  return identityConfirmed ? { ok: true } : fail("amount_unverifiable")
}
