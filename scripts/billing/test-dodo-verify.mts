/**
 * Pure unit test for lib/billing/dodo-verify.ts: no database, no network, no payments, no emails.
 * Run: npx tsx --tsconfig tsconfig.json scripts/billing/test-dodo-verify.mts
 */
import assert from "node:assert/strict"
import { SETTLEMENT_ROUNDING_TOLERANCE, verifyPaymentMatchesOrder, type VerifiableOrder } from "../../lib/billing/dodo-verify"

const SESSION = "cks_order_session"
const PRODUCT = "pdt_course_individual"
const PRICE = 9900

const order = (over: Partial<VerifiableOrder> = {}): VerifiableOrder => ({
  providerOrderId: SESSION,
  currency: "USD",
  amountSubtotal: PRICE,
  metadata: { source: "dodo_checkout", kind: "course", dodoProductId: PRODUCT },
  ...over,
})

/** A payment exactly as our own checkout session produces it: right session, right product, price plus tax. */
const payment = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  payment_id: "pay_test",
  checkout_session_id: SESSION,
  product_cart: [{ product_id: PRODUCT, quantity: 1 }],
  currency: "USD",
  total_amount: PRICE + 1980,
  tax: 1980,
  settlement_currency: "USD",
  settlement_amount: PRICE + 1980,
  settlement_tax: 1980,
  ...over,
})

let cases = 0
function expect(name: string, o: VerifiableOrder, p: Record<string, unknown>, want: "ok" | string) {
  const result = verifyPaymentMatchesOrder(o, p)
  const got = result.ok ? (result.warning ? `warn:${result.warning}` : "ok") : result.reason
  assert.equal(got, want, name)
  cases++
}

// ── The genuine payment ──
expect("genuine payment with tax on top", order(), payment(), "ok")
expect("genuine payment with no tax", order(), payment({ total_amount: PRICE, tax: 0 }), "ok")
expect("tax reported as null counts as no tax", order(), payment({ total_amount: PRICE, tax: null }), "ok")
expect("currency code case does not matter", order(), payment({ currency: "usd" }), "ok")
expect("paying more than the price is accepted", order(), payment({ total_amount: PRICE + 5000, tax: 1980 }), "ok")

// ── Checkout session ──
expect("another order's session id", order(), payment({ checkout_session_id: "cks_someone_else" }), "session_mismatch")
expect("session id on the payment but none saved on the order", order({ providerOrderId: null }), payment(), "session_mismatch")
expect("no session id: product and amount still decide (ok)", order(), payment({ checkout_session_id: null }), "ok")
expect("blank session id is treated as absent", order(), payment({ checkout_session_id: "  " }), "ok")

// ── Product cart: the attack this exists for (a cheap product carrying an expensive order's id) ──
expect("cheap product carrying this order's id", order(), payment({ checkout_session_id: null, product_cart: [{ product_id: "pdt_cheap_template", quantity: 1 }], total_amount: 1900, tax: 0 }), "product_mismatch")
expect("right product, quantity 2", order(), payment({ product_cart: [{ product_id: PRODUCT, quantity: 2 }] }), "product_mismatch")
expect("right product plus a second line", order(), payment({ product_cart: [{ product_id: PRODUCT, quantity: 1 }, { product_id: "pdt_extra", quantity: 1 }] }), "product_mismatch")
expect("malformed cart line", order(), payment({ product_cart: ["pdt_course_individual"] }), "product_mismatch")
expect("cart present but the order saved no product id", order({ metadata: { source: "dodo_checkout" } }), payment(), "product_mismatch")
expect("cart present but the order has no metadata", order({ metadata: null }), payment(), "product_mismatch")
expect("no cart: session and amount still decide (ok)", order(), payment({ product_cart: null }), "ok")
expect("empty cart is treated as absent", order(), payment({ product_cart: [] }), "ok")

// ── Amount, same currency ──
expect("one cent under the price before tax", order(), payment({ total_amount: PRICE - 1, tax: 0 }), "warn:amount_too_low")
expect("total covers the price only because of tax", order(), payment({ total_amount: PRICE, tax: 1650 }), "warn:amount_too_low")
expect("other currency, short settlement with neither session nor cart", order(), payment({ checkout_session_id: null, product_cart: null, currency: "INR", total_amount: 100000, tax: 0, settlement_currency: "USD", settlement_amount: 1900, settlement_tax: 0 }), "settlement_too_low")
expect("wrong product is refused even when the amount is right", order(), payment({ product_cart: [{ product_id: "pdt_other", quantity: 1 }] }), "product_mismatch")
expect("underpaid with neither session nor cart", order(), payment({ checkout_session_id: null, product_cart: null, total_amount: 1900, tax: 0 }), "amount_too_low")
expect("full price with neither session nor cart", order(), payment({ checkout_session_id: null, product_cart: null }), "ok")
expect("amount missing", order(), payment({ total_amount: undefined }), "amount_missing")
expect("currency missing", order(), payment({ currency: "" }), "amount_missing")
expect("amount is not a number", order(), payment({ total_amount: "11880" }), "amount_missing")
expect("negative amount", order(), payment({ total_amount: -1, tax: 0 }), "amount_invalid")
expect("negative tax", order(), payment({ tax: -5 }), "amount_invalid")
expect("tax larger than the total", order(), payment({ total_amount: 100, tax: 200 }), "amount_invalid")
expect("order price is not a usable number", order({ amountSubtotal: Number.NaN }), payment(), "amount_invalid")
expect("order price is negative", order({ amountSubtotal: -1 }), payment(), "amount_invalid")
expect("references only, nothing else in the payload", order(), { payment_id: "pay_test", metadata: { order_id: "x" } }, "amount_missing")

// ── Discount codes (created by the owner in Dodo, reported in the signed payload) ──
const pct = (amount: number) => ({ type: "percentage", amount, code: "TEST" })
expect("20% code, discounted price paid", order(), payment({ discounts: [pct(2000)], total_amount: 7920, tax: 0 }), "ok")
expect("20% code, one cent of rounding", order(), payment({ discounts: [pct(2000)], total_amount: 7919, tax: 0 }), "ok")
expect("20% code, paid less than the discounted price", order(), payment({ discounts: [pct(2000)], total_amount: 7900, tax: 0 }), "warn:amount_too_low")
expect("two stacked codes are summed for the floor", order(), payment({ discounts: [pct(2000), pct(1000)], total_amount: 6930, tax: 0 }), "ok")
expect("two stacked codes, paid less than both allow", order(), payment({ discounts: [pct(2000), pct(1000)], total_amount: 6900, tax: 0 }), "warn:amount_too_low")
expect("100% code makes a zero payment valid", order(), payment({ discounts: [pct(10000)], total_amount: 0, tax: 0 }), "ok")
expect("codes over 100% in total are capped", order(), payment({ discounts: [pct(8000), pct(8000)], total_amount: 0, tax: 0 }), "ok")
expect("flat code with a matched session: size unknown, identity decides", order(), payment({ discounts: [{ type: "flat", amount: 1000 }], total_amount: 5000, tax: 0 }), "ok")
expect("flat code with nothing matched", order(), payment({ checkout_session_id: null, product_cart: null, discounts: [{ type: "flat", amount: 1000 }], total_amount: 5000, tax: 0 }), "amount_unverifiable")
expect("legacy discount_id only, matched product", order(), payment({ checkout_session_id: null, discount_id: "dsc_1", total_amount: 5000, tax: 0 }), "ok")
expect("legacy discount_id only, nothing matched", order(), payment({ checkout_session_id: null, product_cart: null, discount_id: "dsc_1", total_amount: 5000, tax: 0 }), "amount_unverifiable")
expect("malformed discount entry, nothing matched", order(), payment({ checkout_session_id: null, product_cart: null, discounts: ["SAVE"], total_amount: 5000, tax: 0 }), "amount_unverifiable")
expect("negative percentage, nothing matched", order(), payment({ checkout_session_id: null, product_cart: null, discounts: [pct(-500)], total_amount: 5000, tax: 0 }), "amount_unverifiable")
expect("percentage code with no amount, nothing matched", order(), payment({ checkout_session_id: null, product_cart: null, discounts: [{ type: "percentage" }], total_amount: 5000, tax: 0 }), "amount_unverifiable")
expect("a discount never excuses the wrong product", order(), payment({ discounts: [pct(10000)], product_cart: [{ product_id: "pdt_cheap_template", quantity: 1 }], total_amount: 0, tax: 0 }), "product_mismatch")

// ── Paid in another currency (Dodo adaptive pricing) ──
const inr = (over: Record<string, unknown> = {}) => payment({ currency: "INR", total_amount: 1_050_000, tax: 160_000, ...over })
expect("other currency, settles the full price in USD", order(), inr(), "ok")
expect("other currency, settlement short by conversion rounding", order(), inr({ settlement_amount: PRICE + 1980 - 150 }), "ok")
const slack = Math.ceil(PRICE * SETTLEMENT_ROUNDING_TOLERANCE)
expect("other currency, settlement at the edge of the tolerance", order(), inr({ settlement_amount: PRICE - slack, settlement_tax: 0 }), "ok")
expect("other currency, settlement one cent past the tolerance", order(), inr({ settlement_amount: PRICE - slack - 1, settlement_tax: 0 }), "warn:settlement_too_low")
expect("other currency, settlement far under the price", order(), inr({ settlement_amount: 1900, settlement_tax: 0 }), "warn:settlement_too_low")
expect("other currency, settlement covers the price only because of tax", order(), inr({ settlement_amount: PRICE, settlement_tax: 1650 }), "warn:settlement_too_low")
expect("other currency, settlement tax missing counts as none", order(), inr({ settlement_amount: PRICE, settlement_tax: null }), "ok")
expect("other currency, impossible settlement figures", order(), inr({ settlement_amount: 100, settlement_tax: 200 }), "amount_invalid")
expect("other currency, negative settlement", order(), inr({ settlement_amount: -1, settlement_tax: 0 }), "amount_invalid")
expect("other currency, negative settlement tax", order(), inr({ settlement_tax: -1 }), "amount_invalid")
expect("other currency, discounted settlement", order(), inr({ discounts: [pct(5000)], settlement_amount: 4950, settlement_tax: 0 }), "ok")
expect("other currency, no settlement figures, session matched", order(), inr({ settlement_amount: undefined, settlement_currency: undefined }), "ok")
expect("other currency, settles in a third currency, product matched", order(), inr({ checkout_session_id: null, settlement_currency: "EUR" }), "ok")
expect("other currency, no settlement figures, nothing matched", order(), inr({ checkout_session_id: null, product_cart: null, settlement_amount: undefined }), "amount_unverifiable")
expect("other currency, flat code, session matched", order(), inr({ discounts: [{ type: "flat", amount: 1000 }], settlement_amount: 5000, settlement_tax: 0 }), "ok")
expect("other currency never excuses the wrong session", order(), inr({ checkout_session_id: "cks_someone_else" }), "session_mismatch")

console.log(`PASS dodo-verify: ${cases} cases`)
