/**
 * Pure unit test for the helpers in lib/admin/billing.ts: no database, no network, no payments, no
 * emails. The queries in that file load the database only when they are called, and nothing here
 * calls them. Assertions compare primitives (or JSON strings), never live objects.
 * Run: npx tsx --tsconfig tsconfig.json scripts/billing/test-admin-billing.mts
 */
import assert from "node:assert/strict"
import {
  CHECKOUT_ABANDONED_CLOSED,
  PAYMENT_MISMATCH,
  PAYMENT_MISMATCH_CLOSED,
  STALE_PENDING_MS,
  STALE_PENDING_WINDOW_MS,
  buildOrderRow,
  classifyDecision,
  cleanEmail,
  currencyExponent,
  decisionRank,
  describeAbandonedCheckout,
  describeDecision,
  describeFailure,
  describeGrant,
  describeProduct,
  formatMinorAmount,
  funnelScope,
  guestEmailFromOrderMetadata,
  guestEmailFromWebhookPayload,
  isAbandonedCheckout,
  isFunnelEventInScope,
  isLegacyProviderEvent,
  isLegacyWebhookNoise,
  isWebhookStuck,
  orderActions,
  parseFunnelParams,
  parseOrderListParams,
  paymentFactsFromPayload,
  paymentLinkProducts,
  productKindFromKey,
  readAdminHistory,
  readPaymentMismatch,
  resolveBuyer,
  suggestHoldOutcome,
  summariseFunnel,
  totalsByCurrency,
  type RawOrderRow,
} from "../../lib/admin/billing"

let cases = 0
function eq<T extends string | number | boolean | null | undefined>(got: T, want: T, name: string) {
  assert.equal(got, want, name)
  cases++
}
const json = (value: unknown) => JSON.stringify(value)

const NOW = Date.UTC(2026, 11, 13, 12, 0, 0)
const hoursAgo = (hours: number) => new Date(NOW - hours * 60 * 60 * 1000)

// ── "Needs a decision" ───────────────────────────────────────────────────────────────────────

const order = (over: Partial<{ status: string; failureReason: string | null; createdAt: Date | string }> = {}) => ({
  status: "pending",
  failureReason: null as string | null,
  createdAt: hoursAgo(1) as Date | string,
  ...over,
})

eq(classifyDecision(order({ status: "failed", failureReason: PAYMENT_MISMATCH }), NOW), "payment_mismatch", "a failed order with payment_mismatch needs a decision")
eq(classifyDecision(order({ status: "failed", failureReason: PAYMENT_MISMATCH, createdAt: hoursAgo(2000) }), NOW), "payment_mismatch", "a mismatch needs a decision however old it is")
eq(classifyDecision(order({ status: "failed", failureReason: PAYMENT_MISMATCH_CLOSED }), NOW), null, "a mismatch that was reviewed and closed is not listed again")
eq(classifyDecision(order({ status: "failed", failureReason: "payment.failed" }), NOW), null, "an ordinary failed payment needs no decision")
eq(classifyDecision(order({ status: "failed", failureReason: null }), NOW), null, "a failed order with no reason needs no decision")
eq(classifyDecision(order({ status: "paid", failureReason: PAYMENT_MISMATCH }), NOW), null, "a paid order never needs a decision, whatever reason is left on it")
eq(classifyDecision(order({ status: "action_required" }), NOW), "refund_hold", "action_required is a refund on hold")
eq(classifyDecision(order({ status: "pending", createdAt: hoursAgo(23) }), NOW), null, "pending for 23 hours is still inside the checkout window")
eq(classifyDecision(order({ status: "pending", createdAt: new Date(NOW - STALE_PENDING_MS) }), NOW), null, "pending for exactly one day is not yet over a day")
eq(classifyDecision(order({ status: "pending", createdAt: new Date(NOW - STALE_PENDING_MS - 1) }), NOW), "stale_pending", "pending for more than a day needs a decision")
eq(classifyDecision(order({ status: "pending", createdAt: hoursAgo(49).toISOString() }), NOW), "stale_pending", "createdAt may arrive as an ISO string")
eq(classifyDecision(order({ status: "pending", createdAt: "not a date" }), NOW), null, "an unreadable date is never called stale")
eq(classifyDecision(order({ status: "failed", failureReason: CHECKOUT_ABANDONED_CLOSED, createdAt: hoursAgo(500) }), NOW), null, "a closed abandoned checkout stays closed")
eq(classifyDecision(order({ status: "refunded" }), NOW), null, "a refunded order needs no decision")
eq(classifyDecision(order({ status: "pending", createdAt: new Date(NOW - STALE_PENDING_WINDOW_MS) }), NOW), "stale_pending", "a checkout started exactly 30 days ago is still in the queue")
eq(classifyDecision(order({ status: "pending", createdAt: new Date(NOW - STALE_PENDING_WINDOW_MS - 1) }), NOW), null, "a checkout older than 30 days is history, not a decision")
eq(classifyDecision(order({ status: "failed", failureReason: PAYMENT_MISMATCH, createdAt: new Date(NOW - 2 * STALE_PENDING_WINDOW_MS) }), NOW), "payment_mismatch", "the 30-day window never hides a payment mismatch")
eq(isAbandonedCheckout(order({ status: "pending", createdAt: hoursAgo(24 * 400) }), NOW), true, "a checkout of any age past a day is abandoned")
eq(isAbandonedCheckout(order({ status: "pending", createdAt: hoursAgo(23) }), NOW), false, "a checkout under a day old is not abandoned")
eq(isAbandonedCheckout(order({ status: "failed", createdAt: hoursAgo(400) }), NOW), false, "only pending orders are abandoned checkouts")
eq(isAbandonedCheckout(order({ status: "pending", createdAt: "not a date" }), NOW), false, "an unreadable date is never called abandoned")
eq(describeAbandonedCheckout(order({ status: "pending", createdAt: hoursAgo(30) }), NOW), null, "a checkout in the queue gets no abandoned note")
eq(/^Abandoned: checkout started 45 days ago/.test(describeAbandonedCheckout(order({ status: "pending", createdAt: hoursAgo(24 * 45 + 2) }), NOW) ?? ""), true, "an old checkout says how old it is")

eq(decisionRank("payment_mismatch") < decisionRank("refund_hold"), true, "mismatches sort before refund holds")
eq(decisionRank("refund_hold") < decisionRank("stale_pending"), true, "refund holds sort before stale checkouts")
eq(decisionRank("stale_pending") < decisionRank(null), true, "everything that needs a decision sorts before the rest")

const mismatchMeta = { dodoProductId: "pdt_a", paymentMismatch: { reason: "session_mismatch", paymentId: "pay_123", eventId: "evt_9", at: "2026-12-12T08:30:00.000Z" } }
const mismatch = readPaymentMismatch(mismatchMeta)
eq(mismatch?.reason ?? null, "session_mismatch", "the mismatch reason is read from the order metadata")
eq(mismatch?.paymentId ?? null, "pay_123", "the mismatch payment id is read")
eq(mismatch?.at ?? null, "2026-12-12T08:30:00.000Z", "the mismatch time is read")
eq(/different checkout session/.test(mismatch?.explanation ?? ""), true, "the reason is explained in words")
eq(readPaymentMismatch({ paymentMismatch: "session_mismatch" }), null, "a mismatch that is not an object is ignored")
eq(readPaymentMismatch(null), null, "no metadata means no mismatch")
eq(/did not match the order \(new_reason\)/.test(readPaymentMismatch({ paymentMismatch: { reason: "new_reason" } })?.explanation ?? ""), true, "an unknown reason still reads sensibly")

const decision = describeDecision({ ...order({ status: "failed", failureReason: PAYMENT_MISMATCH }), metadata: mismatchMeta }, NOW)
eq(decision?.kind ?? null, "payment_mismatch", "describeDecision names the kind")
eq(/Nothing was granted\. Dodo payment pay_123\./.test(decision?.detail ?? ""), true, "the mismatch detail names the payment and says nothing was granted")
eq(describeDecision({ ...order({ createdAt: hoursAgo(73) }), metadata: null }, NOW)?.detail ?? null, "Checkout started 3 days ago and no payment has been confirmed.", "a stale checkout says how long it has waited")
eq(describeDecision({ ...order(), metadata: null }, NOW), null, "a fresh pending order has no decision to describe")

eq(describeFailure({ status: "failed", failureReason: PAYMENT_MISMATCH_CLOSED, metadata: mismatchMeta }), "Payment did not match. Reviewed and closed without granting anything.", "a closed mismatch says it was closed")
eq(describeFailure({ status: "failed", failureReason: "payment.cancelled", metadata: null }), "The buyer cancelled the payment.", "a cancelled payment is explained")
eq(describeFailure({ status: "paid", failureReason: null, metadata: null }), null, "a paid order has no failure")

// ── Guest email extraction ───────────────────────────────────────────────────────────────────

eq(guestEmailFromOrderMetadata({ guestCheckout: true, buyerEmail: "Buyer@Example.test " }), "buyer@example.test", "buyerEmail is read, trimmed and lower-cased")
eq(guestEmailFromOrderMetadata(JSON.stringify({ buyerEmail: "buyer@example.test" })), "buyer@example.test", "metadata stored as a JSON string is read")
eq(guestEmailFromOrderMetadata({ guestCheckout: true, guestCheckoutTokenHash: "a".repeat(64) }), null, "an unpaid guest order has no saved email")
eq(guestEmailFromOrderMetadata(null), null, "null metadata has no email")
eq(guestEmailFromOrderMetadata(["buyer@example.test"]), null, "array metadata has no email")
eq(guestEmailFromOrderMetadata("not json"), null, "unparseable metadata has no email")
eq(guestEmailFromOrderMetadata({ buyerEmail: "not-an-email" }), null, "a value that is not an address is rejected")
eq(guestEmailFromOrderMetadata({ buyerEmail: 42 }), null, "a non-string email is rejected")
eq(guestEmailFromOrderMetadata({ buyerEmail: "user_2abc@users.accessibility.build" }), null, "the placeholder domain is not an address")
eq(guestEmailFromWebhookPayload({ type: "payment.succeeded", data: { customer: { email: "Guest@Example.test", name: "G" } } }), "guest@example.test", "the webhook's customer email is read")
eq(guestEmailFromWebhookPayload(JSON.stringify({ data: { customer: { email: "guest@example.test" } } })), "guest@example.test", "a payload stored as a JSON string is read")
eq(guestEmailFromWebhookPayload({ type: "payment.succeeded", data: {} }), null, "a payload without a customer has no email")
eq(guestEmailFromWebhookPayload({ data: { customer: "guest@example.test" } }), null, "a customer that is not an object has no email")
eq(guestEmailFromWebhookPayload(undefined), null, "a missing payload has no email")
eq(cleanEmail(`${"a".repeat(250)}@example.test`), null, "an address over 254 characters is rejected")

const guestUnpaid = resolveBuyer({ userId: null, metadata: { guestCheckout: true }, webhookEmails: [] })
eq(guestUnpaid.isGuest, true, "an order without an account is a guest order")
eq(guestUnpaid.email, null, "an unpaid guest order has no known email")
eq(guestUnpaid.source, "none", "and says so")
const guestMismatch = resolveBuyer({ userId: null, metadata: { guestCheckout: true }, webhookEmails: [null, "bad", "Guest@Example.test"], webhookName: "Guest Buyer" })
eq(guestMismatch.email, "guest@example.test", "a guest's email comes from the first usable webhook address")
eq(guestMismatch.source, "webhook", "and is marked as coming from the webhook")
eq(guestMismatch.name, "Guest Buyer", "the webhook's customer name is kept")
const guestPaid = resolveBuyer({ userId: null, metadata: { guestCheckout: true, buyerEmail: "saved@example.test" }, webhookEmails: ["other@example.test"] })
eq(guestPaid.email, "saved@example.test", "the email saved on the order wins over the webhook")
eq(guestPaid.source, "order", "and is marked as coming from the order")
const signedIn = resolveBuyer({ userId: "user_1", accountEmail: "Owner@Example.test", accountName: "Ada Lovelace", metadata: { buyerEmail: "saved@example.test" }, webhookEmails: ["other@example.test"] })
eq(signedIn.isGuest, false, "an order with an account is not a guest order")
eq(signedIn.email, "owner@example.test", "the account's own email comes first")
eq(signedIn.source, "account", "and is marked as the account's")
const placeholder = resolveBuyer({ userId: "user_2", accountEmail: "user_2@users.accessibility.build", metadata: {}, webhookEmails: ["paid@example.test"] })
eq(placeholder.email, "paid@example.test", "an account with only a placeholder address falls back to the payment's email")
eq(placeholder.isGuest, false, "and is still not a guest")
eq(resolveBuyer({ userId: null, accountEmail: "leak@example.test", metadata: {} }).email, null, "a guest order never takes an account email")

// ── Per-currency totals never mix currencies ─────────────────────────────────────────────────

const totals = totalsByCurrency([
  { currency: "USD", amountMinor: 9900 },
  { currency: "INR", amountMinor: 415000 },
  { currency: "usd", amountMinor: 4900 },
  { currency: " USD ", amountMinor: "1000", orders: 2 },
  { currency: "EUR", amountMinor: 2500, orders: "3" },
])
eq(totals.length, 3, "three currencies give three totals, never one")
eq(totals.map((t) => t.currency).join(","), "EUR,INR,USD", "totals are listed by currency code")
const usd = totals.find((t) => t.currency === "USD")
eq(usd?.totalMinor ?? null, 15800, "USD rows add up among themselves, whatever the case of the code")
eq(usd?.orders ?? null, 4, "order counts add up per currency")
eq(totals.find((t) => t.currency === "INR")?.totalMinor ?? null, 415000, "INR is not touched by the USD rows")
eq(totals.find((t) => t.currency === "EUR")?.orders ?? null, 3, "a grouped row's own order count is used")
eq(totals.reduce((sum, t) => sum + t.totalMinor, 0) === usd?.totalMinor, false, "no total is the sum of all currencies")
eq(usd?.formatted ?? null, "USD 158.00", "a total is formatted with its own currency code")
eq(totalsByCurrency([]).length, 0, "no rows give no totals")
eq(json(totalsByCurrency([{ currency: null, amountMinor: 100 }, { currency: "", amountMinor: null }]).map((t) => [t.currency, t.totalMinor, t.orders])), json([["UNKNOWN", 100, 2]]), "rows without a currency are kept apart under UNKNOWN")
eq(formatMinorAmount(9900, "usd"), "USD 99.00", "minor units become major units with the code")
eq(formatMinorAmount(1234567, "INR"), "INR 12,345.67", "thousands are grouped")
eq(formatMinorAmount(500, "JPY"), "JPY 500", "a currency without minor units is not divided")
eq(currencyExponent("KWD"), 3, "three-decimal currencies are known")
eq(formatMinorAmount(100, "??"), "?? 1.00", "an unknown code does not throw")

// ── The legacy-provider filter ───────────────────────────────────────────────────────────────

eq(isLegacyProviderEvent("razorpay", "dodo"), true, "razorpay is legacy while dodo is active")
eq(isLegacyProviderEvent("stripe", "dodo"), true, "stripe is legacy while dodo is active")
eq(isLegacyProviderEvent("dodo", "dodo"), false, "the active provider is not legacy")
eq(isLegacyProviderEvent(null, "dodo"), false, "an event with no provider is not legacy")
eq(isLegacyWebhookNoise({ paymentProvider: "razorpay", eventType: "webhook_error" }, "dodo"), true, "a dead webhook's errors are noise")
eq(isLegacyWebhookNoise({ paymentProvider: "razorpay", eventType: "webhook_pending" }, "dodo"), true, "a dead webhook's pending notices are noise")
eq(isLegacyWebhookNoise({ paymentProvider: "razorpay", eventType: "webhook_refund" }, "dodo"), false, "a refund on a past order is not noise")
eq(isLegacyWebhookNoise({ paymentProvider: "dodo", eventType: "webhook_error" }, "dodo"), false, "the active provider's webhook errors are never noise")
eq(isLegacyWebhookNoise({ paymentProvider: null, eventType: "webhook_error" }, "dodo"), false, "an error with no provider is not noise")

const defaultScope = funnelScope({ provider: "dodo", includeLegacy: false, activeProvider: "dodo" })
eq(defaultScope.providers.join(","), "dodo", "the default view covers the active provider only")
eq(defaultScope.includeUnattributed, true, "and the browser events recorded without a provider")
eq(isFunnelEventInScope({ paymentProvider: "dodo" }, defaultScope), true, "dodo events are in the default view")
eq(isFunnelEventInScope({ paymentProvider: null }, defaultScope), true, "unattributed events are in the default view")
eq(isFunnelEventInScope({ paymentProvider: "razorpay" }, defaultScope), false, "razorpay events are out of the default view")
eq(funnelScope({ provider: "all", includeLegacy: false, activeProvider: "dodo" }).providers.join(","), "dodo", "asking for all providers without the switch still hides legacy ones")
eq(funnelScope({ provider: "razorpay", includeLegacy: false, activeProvider: "dodo" }).providers.length, 0, "asking for a legacy provider without the switch shows nothing")
eq(funnelScope({ provider: "all", includeLegacy: true, activeProvider: "dodo" }).providers.join(","), "dodo,razorpay,stripe", "the switch brings the legacy providers back")
const razorpayOnly = funnelScope({ provider: "razorpay", includeLegacy: true, activeProvider: "dodo" })
eq(razorpayOnly.providers.join(","), "razorpay", "with the switch on a single legacy provider can be chosen")
eq(razorpayOnly.includeUnattributed, false, "and unattributed events are not counted as that provider's")

const groups = [
  { paymentProvider: "razorpay", eventType: "webhook_error", total: 30000 },
  { paymentProvider: "razorpay", eventType: "webhook_pending", total: 700 },
  { paymentProvider: "razorpay", eventType: "webhook_refund", total: 2 },
  { paymentProvider: "stripe", eventType: "webhook_paid", total: 1 },
  { paymentProvider: "dodo", eventType: "checkout_session_created", total: 8 },
  { paymentProvider: "dodo", eventType: "webhook_paid", total: 2 },
  { paymentProvider: "dodo", eventType: "webhook_error", total: 1 },
  { paymentProvider: null, eventType: "checkout_click", total: 20 },
]
const quiet = summariseFunnel(groups, { provider: "dodo", includeLegacy: false, activeProvider: "dodo" })
eq(quiet.numbers.webhookErrors, 1, "the 30,000 dead-webhook errors are out of the default error count")
eq(quiet.numbers.paymentsProcessing, 0, "the dead webhook's pending notices are out of the default numbers")
eq(quiet.numbers.paymentsConfirmed, 2, "only the active provider's payments are counted")
eq(quiet.numbers.checkoutClicks, 20, "unattributed checkout clicks are counted")
eq(quiet.numbers.sessionsCreated, 8, "checkout sessions are counted")
eq(quiet.numbers.conversionPercent, 25, "conversion is payments per 100 sessions")
eq(quiet.numbers.totalEvents, 31, "the total counts in-scope events only")
eq(quiet.hidden.legacyEvents, 30703, "everything the switch hides is counted, so nothing disappears silently")
eq(quiet.hidden.legacyWebhookNoise, 30700, "and the dead-webhook share of it is counted apart")
const loud = summariseFunnel(groups, { provider: "all", includeLegacy: true, activeProvider: "dodo" })
eq(loud.numbers.webhookErrors, 30001, "with the switch on the legacy events are counted")
eq(loud.numbers.paymentsConfirmed, 3, "including a legacy provider's payments")
eq(loud.hidden.legacyEvents, 0, "and nothing is hidden")
eq(json(loud.byProvider.map((p) => [p.provider, p.total])), json([["dodo", 11], ["none", 20], ["razorpay", 30702], ["stripe", 1]]), "events are split by provider")
const oneLegacy = summariseFunnel(groups, { provider: "razorpay", includeLegacy: true, activeProvider: "dodo" })
eq(oneLegacy.numbers.totalEvents, 30702, "one legacy provider can be looked at alone")
eq(oneLegacy.hidden.legacyEvents, 0, "another provider being out of view is not 'hidden by the switch'")
eq(summariseFunnel([], { provider: "dodo", includeLegacy: false, activeProvider: "dodo" }).numbers.conversionPercent, null, "no sessions means no conversion figure, not zero")

const funnelDefaults = parseFunnelParams(new URLSearchParams(""), "dodo")
eq(funnelDefaults.provider, "dodo", "the funnel defaults to the active provider")
eq(funnelDefaults.includeLegacy, false, "legacy events are off by default")
eq(funnelDefaults.range, "30d", "the default range is 30 days")
const funnelAsked = parseFunnelParams(new URLSearchParams("provider=dodo&legacy=1&range=90d&eventType=webhook_paid&page=3"), "dodo")
eq(funnelAsked.provider, "dodo", "dodo is an accepted provider")
eq(funnelAsked.includeLegacy, true, "legacy=1 switches legacy events on")
eq(funnelAsked.eventType, "webhook_paid", "an event type filter is read")
eq(funnelAsked.page, 3, "the feed page is read")
eq(parseFunnelParams(new URLSearchParams("provider=paypal&eventType=nonsense&range=1y&page=-4"), "dodo").provider, "dodo", "an unknown provider falls back to the active one")
eq(parseFunnelParams(new URLSearchParams("page=-4"), "dodo").page, 1, "a page below 1 becomes 1")

// ── Products, grants and what an admin may do ────────────────────────────────────────────────

eq(productKindFromKey("course:cpacc-crash-course:individual"), "course", "course keys are courses")
eq(productKindFromKey("template:wcag-audit-workbook:individual"), "template", "template keys are templates")
eq(productKindFromKey("renewal:accessible-design"), "renewal", "renewal keys are renewals")
eq(productKindFromKey("starter_50"), "credits", "anything else is a credit pack")
const starter = describeProduct("starter_50", 50)
eq(starter.kind, "credits", "a credit pack is described as credits")
eq(starter.onSale, true, "a current pack is on sale")
eq(starter.name.includes("starter_50"), false, "the list shows the product's name, not its raw key")
eq(/50 credits/.test(starter.name), true, "the pack name says how many credits")
const course = describeProduct("course:cpacc-crash-course:individual")
eq(course.name, "CPACC Crash Course: Individual licence", "a course licence is named from the catalogue")
const retired = describeProduct("legacy_pack_999", 999)
eq(retired.onSale, false, "an unknown key is marked as no longer on sale")
eq(retired.name, "Credit pack no longer on sale (999 credits)", "and still says what it was")

eq(describeGrant({ paymentProvider: "dodo", catalogKey: "pro_200", credits: 200, userId: "user_1" }), "200 credits added to the buyer's account", "a credit order grants its credits")
eq(/^A course licence: CPACC Crash Course: Individual licence \(online course access for one person\)$/.test(describeGrant({ paymentProvider: "dodo", catalogKey: "course:cpacc-crash-course:individual", credits: 0, userId: null }) ?? ""), true, "a course order grants a course licence, guests included")
eq(/^A template download entitlement: WCAG Audit Workbook/.test(describeGrant({ paymentProvider: "dodo", catalogKey: "template:wcag-audit-workbook:individual", credits: 0, userId: null }) ?? ""), true, "a template order grants a download entitlement")
eq(describeGrant({ paymentProvider: "dodo", catalogKey: "pro_200", credits: 200, userId: null }), null, "credits cannot be granted without an account")
eq(describeGrant({ paymentProvider: "dodo", catalogKey: "legacy_pack_999", credits: 999, userId: "user_1" }), null, "a product that is no longer on sale grants nothing")
eq(describeGrant({ paymentProvider: "razorpay", catalogKey: "pro_200", credits: 200, userId: "user_1" }), "200 credits added to the buyer's account", "a past Razorpay order grants its credits")
eq(describeGrant({ paymentProvider: "stripe", catalogKey: "pro_200", credits: 200, userId: "user_1" }), null, "a Stripe order cannot be settled here")

const actionable = (over: Partial<Parameters<typeof orderActions>[0]> = {}) =>
  orderActions({ paymentProvider: "dodo", catalogKey: "course:cpacc-crash-course:individual", credits: 0, userId: null, status: "failed", failureReason: PAYMENT_MISMATCH, createdAt: hoursAgo(5), ...over }, NOW)
const guestActions = actionable()
eq(guestActions.canSettle, true, "a mismatched guest course order can be settled")
eq(guestActions.settleNeedsPayment, true, "a guest order needs a Dodo payment to settle")
eq(guestActions.canClose, true, "a mismatch can be closed without granting")
eq(guestActions.canResolveHold, false, "a mismatch is not a refund hold")
eq(actionable({ userId: "user_1" }).settleNeedsPayment, false, "an account's order can be settled without naming a payment")
const paidActions = actionable({ status: "paid", failureReason: null })
eq(paidActions.canSettle, false, "a paid order cannot be settled again")
eq(paidActions.settleBlockedReason, "This order is already settled.", "and the reason is stated")
eq(paidActions.canClose, false, "a paid order cannot be closed")
eq(actionable({ status: "pending", failureReason: null, createdAt: hoursAgo(2) }).canClose, false, "a fresh pending order cannot be closed: its checkout may still be open")
eq(actionable({ status: "pending", failureReason: null, createdAt: hoursAgo(30) }).canClose, true, "a checkout pending over a day can be closed")
eq(actionable({ status: "failed", failureReason: PAYMENT_MISMATCH_CLOSED }).canClose, false, "a closed mismatch cannot be closed twice")
eq(actionable({ status: "failed", failureReason: PAYMENT_MISMATCH_CLOSED }).canSettle, true, "but it can still be settled if it turns out to be a real buyer")
const holdActions = actionable({ status: "action_required", failureReason: null, userId: "user_1", catalogKey: "pro_200", credits: 200 })
eq(holdActions.canResolveHold, true, "a refund hold can be resolved")
eq(holdActions.canSettle, false, "and cannot be settled")
eq(actionable({ paymentProvider: "stripe", userId: "user_1", catalogKey: "pro_200", credits: 200 }).canSettle, false, "Stripe orders cannot be settled here")
eq(actionable({ catalogKey: "legacy_pack_999", credits: 999, userId: "user_1" }).canSettle, false, "nothing can be granted for a product that is no longer on sale")
eq(actionable({ status: "pending", failureReason: null, createdAt: hoursAgo(24 * 90) }).canClose, true, "a checkout abandoned 90 days ago can be closed although it has left the queue")
eq(actionable({ status: "pending", failureReason: null, createdAt: hoursAgo(24 * 90) }).canSettle, true, "and can still be settled if the buyer did pay")
eq(actionable({ status: "failed", failureReason: "payment.failed" }).canClose, false, "an ordinary failed payment is not closed this way")

const linkProducts = paymentLinkProducts()
eq(linkProducts.length > 0, true, "there are credit packs to send a payment link for")
eq(linkProducts.every((product) => productKindFromKey(product.key) === "credits"), true, "payment links are for credit packs only")
eq(linkProducts.every((product) => product.name.length > 0 && !product.name.startsWith("Accessibility.build")), true, "each pack is named as the orders list names it")
eq(linkProducts.every((product) => /^USD \d/.test(product.price)), true, "each price carries its currency code")

// ── One row of the list ──────────────────────────────────────────────────────────────────────

const raw: RawOrderRow = {
  id: "0b1e7c2a-0000-4000-8000-000000000001",
  userId: null,
  accountEmail: null,
  accountFirstName: null,
  accountLastName: null,
  accountIsActive: null,
  catalogKey: "course:cpacc-crash-course:individual",
  credits: 0,
  currency: "USD",
  amountSubtotal: 9900,
  amountTax: 0,
  amountTotal: 9900,
  paymentProvider: "dodo",
  status: "failed",
  failureReason: PAYMENT_MISMATCH,
  providerOrderId: "cks_order",
  providerPaymentId: null,
  metadata: { guestCheckout: true, ...mismatchMeta },
  createdAt: hoursAgo(5),
  updatedAt: hoursAgo(4),
}
const row = buildOrderRow(raw, { activeProvider: "dodo", webhookEmails: ["guest@example.test"], now: NOW })
eq(row.buyer.isGuest, true, "the row marks a guest buyer")
eq(row.buyer.email, "guest@example.test", "the row shows the guest's email from the webhook")
eq(row.amount.formatted, "USD 99.00", "the row's amount carries its currency")
eq(row.product.name, "CPACC Crash Course: Individual licence", "the row names the product")
eq(row.decision?.kind ?? null, "payment_mismatch", "the row is flagged as needing a decision")
eq(row.providerLabel, "Dodo Payments", "the active provider is named plainly")
eq(row.providerIsRetired, false, "and is not marked retired")
eq(row.createdAt, hoursAgo(5).toISOString(), "dates leave as ISO strings")
const oldRow = buildOrderRow({ ...raw, paymentProvider: "razorpay", userId: "user_1", accountEmail: "owner@example.test", catalogKey: "pro_200", credits: 200, currency: "INR", amountTotal: 415000, status: "pending", failureReason: null, metadata: null, createdAt: hoursAgo(24 * 200) }, { activeProvider: "dodo", now: NOW })
eq(oldRow.providerLabel, "Razorpay (retired)", "a past provider is marked retired, not presented as live")
eq(oldRow.amount.formatted, "INR 4,150.00", "an INR order stays in INR")
eq(oldRow.decision, null, "a checkout abandoned 200 days ago is history, not a decision")
eq(oldRow.note, "Abandoned: checkout started 200 days ago and was never paid. Too old for the decision queue; close it to tidy the list.", "and the row says why it is still pending")
eq(oldRow.actions.canClose, true, "it can still be closed to tidy the list")
const recentRetired = buildOrderRow({ ...raw, paymentProvider: "razorpay", userId: "user_1", accountEmail: "owner@example.test", catalogKey: "pro_200", credits: 200, status: "pending", failureReason: null, metadata: null, createdAt: hoursAgo(30) }, { activeProvider: "dodo", now: NOW })
eq(recentRetired.decision?.kind ?? null, "stale_pending", "a recent stale checkout of a retired provider is listed too")
eq(recentRetired.note, null, "and carries no abandoned note")
eq(row.note, null, "a mismatch row carries no abandoned note")

// ── Request parameters ───────────────────────────────────────────────────────────────────────

const defaults = parseOrderListParams(new URLSearchParams(""))
eq(defaults.sort, "decision", "the default order is needs-a-decision first")
eq(defaults.statuses.length + defaults.providers.length + defaults.kinds.length, 0, "no filter means every status, provider and kind")
eq(defaults.page, 1, "the first page is the default")
eq(defaults.pageSize, 25, "25 orders per page by default")
const asked = parseOrderListParams(new URLSearchParams("status=failed,pending,nonsense&provider=dodo&kind=course,template&decision=payment_mismatch&from=2026-12-01&to=2026-12-13&q=%20Guest%40Example.test%20&page=2&pageSize=500&sort=newest"))
eq(asked.statuses.join(","), "pending,failed", "known statuses are kept, unknown ones dropped")
eq(asked.providers.join(","), "dodo", "the provider filter is read")
eq(asked.kinds.join(","), "course,template", "the product kind filter is read")
eq(asked.decision, "payment_mismatch", "the decision filter is read")
eq(asked.from?.toISOString() ?? null, "2026-12-01T00:00:00.000Z", "the range starts at the start of the first day")
eq(asked.toExclusive?.toISOString() ?? null, "2026-12-14T00:00:00.000Z", "and ends after the whole of the last day")
eq(asked.q, "Guest@Example.test", "the search text is trimmed")
eq(asked.pageSize, 100, "the page size is capped")
eq(asked.sort, "newest", "newest first can be asked for")
eq(parseOrderListParams(new URLSearchParams("from=2026-02-31&to=13/12/2026&decision=everything")).from, null, "a date that does not exist is ignored")
eq(parseOrderListParams(new URLSearchParams("decision=any")).decision, "any", "decision=any lists the whole queue")

// ── Webhook payloads and health ──────────────────────────────────────────────────────────────

const facts = paymentFactsFromPayload({
  type: "payment.succeeded",
  data: {
    payment_id: "pay_123",
    checkout_session_id: "cks_other",
    status: "succeeded",
    total_amount: 11880,
    tax: 1980,
    currency: "USD",
    settlement_amount: 11880,
    settlement_tax: 1980,
    settlement_currency: "USD",
    product_cart: [{ product_id: "pdt_b", quantity: 1 }],
    customer: { email: "Guest@Example.test", name: "Guest Buyer" },
    metadata: { order_id: raw.id },
  },
})
eq(facts.paymentId, "pay_123", "the payment id is read from a payload")
eq(facts.total?.formatted ?? null, "USD 118.80", "the amount paid is read with its currency")
eq(facts.beforeTax?.formatted ?? null, "USD 99.00", "the amount before tax is total minus tax")
eq(facts.products[0]?.productId ?? null, "pdt_b", "the products on the payment are read")
eq(facts.customerEmail, "guest@example.test", "the customer email is read")
eq(facts.metadataOrderId, raw.id, "the order the payment names is read")
eq(paymentFactsFromPayload({ type: "payment.failed", data: { payment_id: "pay_9", error_message: "card declined" } }).errorMessage, "card declined", "a failed payment's error is read")
eq(paymentFactsFromPayload(null).total, null, "an empty payload states no amount")
eq(paymentFactsFromPayload({ data: { refund_id: "ref_1", payment_id: "pay_1", amount: 9900, currency: "USD" } }).refundAmount?.formatted ?? null, "USD 99.00", "a refund's amount is read")

eq(isWebhookStuck({ processingStatus: "processing", createdAt: new Date(NOW - 10 * 60 * 1000), processedAt: null }, NOW), true, "ten minutes in processing is stuck")
eq(isWebhookStuck({ processingStatus: "processing", createdAt: new Date(NOW - 30 * 1000), processedAt: null }, NOW), false, "thirty seconds in processing is still working")
eq(isWebhookStuck({ processingStatus: "processing", createdAt: new Date(NOW - 60 * 60 * 1000), processedAt: new Date(NOW - 20 * 1000) }, NOW), false, "a retry that re-claimed the event moments ago is not stuck")
eq(isWebhookStuck({ processingStatus: "processed", createdAt: new Date(NOW - 60 * 60 * 1000), processedAt: null }, NOW), false, "a processed event is never stuck")
eq(isWebhookStuck({ processingStatus: "failed", createdAt: new Date(NOW - 60 * 60 * 1000), processedAt: null }, NOW), false, "a failed event is failed, not stuck")

// ── History and refund holds ─────────────────────────────────────────────────────────────────

const history = readAdminHistory({
  manualSettlements: [{ action: "mark_paid", settledAt: "2026-12-13T10:00:00.000Z", settledBy: "user_admin", settledByEmail: "owner@example.test", reason: "Checked in Dodo", granted: "A course licence" }],
  adminReviews: [{ at: "2026-12-12T09:00:00.000Z", by: "user_admin", outcome: "closed_without_grant", summary: "Payment mismatch closed, nothing granted", reason: "Test payment by me" }],
})
eq(history.length, 2, "every admin intervention on the order is listed")
eq(history[0].action, "Payment mismatch closed, nothing granted", "oldest first")
eq(history[1].action, "Settled by hand. Granted: A course licence", "a settlement says what was granted")
eq(history[1].by, "owner@example.test", "and who did it")
eq(readAdminHistory(null).length, 0, "no metadata means no history")

eq(suggestHoldOutcome({ amountTotal: 9900, metadata: { refundEvents: [{ amountRefunded: 9900 }] } }), "refunded", "a refund of the whole amount suggests refunded")
eq(suggestHoldOutcome({ amountTotal: 9900, metadata: { refundEvents: [{ amountRefunded: 2000 }, { amountRefunded: 4000 }] } }), "partially_refunded", "a smaller refund suggests partly refunded")
eq(suggestHoldOutcome({ amountTotal: 9900, metadata: { actionRequiredReason: "insufficient_credits_for_refund_reversal" } }), null, "with no refund amount on record the admin chooses")

console.log(`admin billing: ${cases} checks passed`)
