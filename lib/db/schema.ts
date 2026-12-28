import { pgTable, text, integer, timestamp, uuid, boolean, jsonb, pgEnum, index, real, uniqueIndex, primaryKey, customType, check, numeric, date } from 'drizzle-orm/pg-core'
import { relations, sql } from 'drizzle-orm'

// Enums
export const transactionTypeEnum = pgEnum('transaction_type', ['purchase', 'bonus', 'usage', 'refund'])
export const transactionStatusEnum = pgEnum('transaction_status', ['pending', 'completed', 'failed', 'cancelled'])
export const toolTypeEnum = pgEnum('tool_type', [
  'alt_text_generator',
  'contrast_checker',
  'accessibility_checker',
  'accessibility_audit_helper',
  'url_accessibility_auditor',
  'accessibility_code_generator',
  'heading_analyzer',
  'color_palette_generator',
  'mobile_accessibility_checker',
  'password_generator',
  'json_formatter',
  'base64_converter',
  'image_color_picker',
  'url_encoder_decoder',
  'pdf_accessibility_checker',
  'overlay_detector',
  'alt_text_checker',
  'page_monitor_check'
])
export const auditStatusEnum = pgEnum('audit_status', ['pending', 'processing', 'completed', 'failed'])
export const severityEnum = pgEnum('severity', ['critical', 'serious', 'moderate', 'minor'])
export const billingOrderStatusEnum = pgEnum('billing_order_status', [
  'pending',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
  'action_required',
])
export const paymentProviderEnum = pgEnum('payment_provider', ['stripe', 'razorpay', 'dodo'])
export const billingFunnelEventTypeEnum = pgEnum('billing_funnel_event_type', [
  'checkout_click',
  'checkout_auth_required',
  'checkout_session_created',
  'checkout_session_failed',
  'checkout_invalid_catalog',
  'checkout_fallback_payment_link',
  'manage_click',
  'manage_auth_required',
  'manage_session_created',
  'manage_session_failed',
  'portal_click',
  'portal_auth_required',
  'portal_session_created',
  'portal_session_failed',
  'webhook_paid',
  'webhook_pending',
  'webhook_failed',
  'webhook_refund',
  'webhook_duplicate',
  'webhook_error',
])

// Users table (synced with Clerk)
export const users = pgTable('users', {
  id: text('id').primaryKey(), // Clerk user ID
  email: text('email').notNull().unique(),
  firstName: text('first_name'),
  lastName: text('last_name'),
  profileImageUrl: text('profile_image_url'),
  stripeCustomerId: text('stripe_customer_id').unique(),
  razorpayCustomerId: text('razorpay_customer_id').unique(),
  credits: integer('credits').notNull().default(100), // Current credit balance
  totalCreditsEarned: integer('total_credits_earned').notNull().default(100), // Total credits ever earned
  totalCreditsUsed: integer('total_credits_used').notNull().default(0), // Total credits ever used
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  isActive: boolean('is_active').notNull().default(true),
  metadata: jsonb('metadata'), // Additional user data
})

// Credit transactions table
export const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: transactionTypeEnum('type').notNull(),
  amount: integer('amount').notNull(), // Positive for additions, negative for usage
  balanceBefore: integer('balance_before').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  description: text('description').notNull(),
  status: transactionStatusEnum('status').notNull().default('completed'),
  toolUsed: toolTypeEnum('tool_used'), // If type is 'usage', which tool was used
  metadata: jsonb('metadata'), // Additional transaction data (e.g., payment details)
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Credit packages for purchase
export const creditPackages = pgTable('credit_packages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  credits: integer('credits').notNull(),
  price: integer('price').notNull(), // Price in cents (e.g., 999 = $9.99)
  currency: text('currency').notNull().default('USD'),
  isActive: boolean('is_active').notNull().default(true),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Tool usage logs
export const toolUsage = pgTable('tool_usage', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tool: toolTypeEnum('tool').notNull(),
  creditsUsed: integer('credits_used').notNull(),
  inputData: jsonb('input_data'), // Store input parameters
  outputData: jsonb('output_data'), // Store results
  success: boolean('success').notNull().default(true),
  errorMessage: text('error_message'),
  processingTime: integer('processing_time'), // Processing time in milliseconds
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Payment records (for Cashfree integration)
export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  packageId: uuid('package_id').notNull().references(() => creditPackages.id),
  transactionId: uuid('transaction_id').references(() => creditTransactions.id),
  paymentId: text('payment_id'), // Cashfree payment ID
  orderId: text('order_id').notNull(), // Our internal order ID
  amount: integer('amount').notNull(), // Amount in cents
  currency: text('currency').notNull().default('USD'),
  status: transactionStatusEnum('status').notNull().default('pending'),
  paymentMethod: text('payment_method'),
  paymentData: jsonb('payment_data'), // Store Cashfree response data
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Orders across providers. Guest Dodo product orders are claimed after verified-email sign-in.
export const billingOrders = pgTable('billing_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'cascade' }),
  paymentProvider: paymentProviderEnum('payment_provider').notNull().default('stripe'),
  catalogKey: text('catalog_key').notNull(),
  credits: integer('credits').notNull(),
  currency: text('currency').notNull().default('USD'),
  amountSubtotal: integer('amount_subtotal').notNull(),
  amountTax: integer('amount_tax').notNull().default(0),
  amountTotal: integer('amount_total').notNull(),
  baseAmountUsdCents: integer('base_amount_usd_cents'),
  amountTotalUsdCents: integer('amount_total_usd_cents'),
  fxRateUsdToInr: text('fx_rate_usd_to_inr'),
  fxRateTimestamp: timestamp('fx_rate_timestamp'),
  status: billingOrderStatusEnum('status').notNull().default('pending'),
  providerOrderId: text('provider_order_id').unique(),
  providerPaymentId: text('provider_payment_id'),
  providerPaymentLinkId: text('provider_payment_link_id'),
  providerRefundId: text('provider_refund_id'),
  stripeCheckoutSessionId: text('stripe_checkout_session_id').unique(),
  stripeCustomerId: text('stripe_customer_id'),
  stripePaymentIntentId: text('stripe_payment_intent_id'),
  stripeInvoiceId: text('stripe_invoice_id'),
  stripeChargeId: text('stripe_charge_id'),
  stripeRefundId: text('stripe_refund_id'),
  creditTransactionId: uuid('credit_transaction_id').references(() => creditTransactions.id),
  failureReason: text('failure_reason'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  checkoutSessionIdx: index('billing_orders_checkout_session_idx').on(table.stripeCheckoutSessionId),
  providerOrderIdx: index('billing_orders_provider_order_idx').on(table.providerOrderId),
  paymentProviderIdx: index('billing_orders_payment_provider_idx').on(table.paymentProvider),
  userCreatedAtIdx: index('billing_orders_user_created_at_idx').on(table.userId, table.createdAt),
  statusIdx: index('billing_orders_status_idx').on(table.status),
  guestProductsOnly: check('billing_orders_guest_products_only', sql`${table.userId} IS NOT NULL OR (${table.paymentProvider} = 'dodo' AND ${table.credits} = 0 AND (${table.catalogKey} LIKE 'course:%' OR ${table.catalogKey} LIKE 'template:%'))`),
}))

// Stores webhook events for Stripe idempotency and replay safety
export const stripeWebhookEvents = pgTable('stripe_webhook_events', {
  eventId: text('event_id').primaryKey(),
  eventType: text('event_type').notNull(),
  livemode: boolean('livemode').notNull().default(false),
  processedAt: timestamp('processed_at'),
  processingStatus: text('processing_status').notNull().default('processing'),
  orderId: uuid('order_id').references(() => billingOrders.id),
  errorMessage: text('error_message'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Stores webhook events for Razorpay idempotency and replay safety
export const razorpayWebhookEvents = pgTable('razorpay_webhook_events', {
  eventId: text('event_id').primaryKey(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at'),
  processingStatus: text('processing_status').notNull().default('processing'),
  orderId: uuid('order_id').references(() => billingOrders.id),
  errorMessage: text('error_message'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Billing funnel telemetry events (non-blocking analytics)
export const billingFunnelEvents = pgTable('billing_funnel_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  eventType: billingFunnelEventTypeEnum('event_type').notNull(),
  eventSource: text('event_source').notNull(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  orderId: uuid('order_id').references(() => billingOrders.id, { onDelete: 'set null' }),
  paymentProvider: paymentProviderEnum('payment_provider'),
  catalogKey: text('catalog_key'),
  currency: text('currency'),
  providerOrderId: text('provider_order_id'),
  providerPaymentId: text('provider_payment_id'),
  stripeCheckoutSessionId: text('stripe_checkout_session_id'),
  status: text('status'),
  errorCode: text('error_code'),
  errorMessage: text('error_message'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  createdAtIdx: index('billing_funnel_events_created_at_idx').on(table.createdAt),
  eventTypeCreatedAtIdx: index('billing_funnel_events_event_type_created_at_idx').on(table.eventType, table.createdAt),
  userCreatedAtIdx: index('billing_funnel_events_user_created_at_idx').on(table.userId, table.createdAt),
  orderCreatedAtIdx: index('billing_funnel_events_order_created_at_idx').on(table.orderId, table.createdAt),
}))

// URL Accessibility Audits table
export const urlAccessibilityAudits = pgTable('url_accessibility_audits', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  title: text('title'), // Page title
  status: auditStatusEnum('status').notNull().default('pending'),
  creditsUsed: integer('credits_used').notNull().default(5), // URL audits cost more credits
  
  // Audit Results (Multi-Tool Enhanced)
  totalViolations: integer('total_violations').default(0),
  criticalCount: integer('critical_count').default(0),
  seriousCount: integer('serious_count').default(0),
  moderateCount: integer('moderate_count').default(0),
  minorCount: integer('minor_count').default(0),
  
  // Multi-Tool Results Summary
  toolsUsed: jsonb('tools_used'), // Array of tools used ['axe-core', 'pa11y']
  axeCoreResults: jsonb('axe_core_results'), // axe-core summary data
  pa11yResults: jsonb('pa11y_results'), // Pa11y summary data
  consensusViolations: integer('consensus_violations').default(0), // Issues found by multiple tools
  uniqueViolations: integer('unique_violations').default(0), // Issues found by single tool
  
  // AI Analysis
  aiSummary: text('ai_summary'),
  priorityRecommendations: jsonb('priority_recommendations'), // AI-generated priority fixes
  overallScore: integer('overall_score'), // 0-100 accessibility score
  confidenceScore: integer('confidence_score').default(100), // Multi-tool confidence rating
  
  // Processing Info
  processingStartedAt: timestamp('processing_started_at'),
  processingCompletedAt: timestamp('processing_completed_at'),
  errorMessage: text('error_message'),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Detailed Audit Results table (Enhanced for Multi-Tool Support)
export const auditViolations = pgTable('audit_violations', {
  id: uuid('id').defaultRandom().primaryKey(),
  auditId: uuid('audit_id').notNull().references(() => urlAccessibilityAudits.id, { onDelete: 'cascade' }),
  
  // Violation Details
  violationId: text('violation_id').notNull(), // rule ID from various tools
  description: text('description').notNull(),
  impact: severityEnum('impact').notNull(),
  helpUrl: text('help_url'),
  
  // Multi-Tool Source Information
  detectedBy: jsonb('detected_by').notNull(), // Array of tools that detected this ['axe-core', 'pa11y']
  toolSpecificData: jsonb('tool_specific_data'), // Tool-specific raw data
  confidence: integer('confidence').default(100), // Confidence score (higher when multiple tools agree)
  
  // WCAG Information
  wcagCriteria: jsonb('wcag_criteria'), // Array of WCAG criteria
  wcagLevel: text('wcag_level'), // A, AA, AAA
  
  // Element Information
  selector: text('selector'), // CSS selector
  html: text('html'), // HTML snippet
  target: jsonb('target'), // Array of selectors
  
  // AI Analysis for this violation
  aiExplanation: text('ai_explanation'),
  fixSuggestion: text('fix_suggestion'),
  codeExample: text('code_example'),
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// Email Subscriptions table for newsletter signups
export const emailSubscriptions = pgTable('email_subscriptions', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  source: text('source').notNull(), // 'footer', 'blog', 'other'
  isActive: boolean('is_active').notNull().default(true),
  subscribedAt: timestamp('subscribed_at').defaultNow().notNull(),
  unsubscribedAt: timestamp('unsubscribed_at'),
  metadata: jsonb('metadata'), // Additional data like referrer, user agent, etc.
})

// Trial usage tracking for non-logged-in users (by IP address)
export const trialUsage = pgTable('trial_usage', {
  id: uuid('id').defaultRandom().primaryKey(),
  ipAddress: text('ip_address').notNull(),
  tool: toolTypeEnum('tool').notNull(),
  usageCount: integer('usage_count').notNull().default(1),
  inputData: jsonb('input_data'), // Store input parameters (anonymized)
  outputData: jsonb('output_data'), // Store results (for analytics)
  success: boolean('success').notNull().default(true),
  errorMessage: text('error_message'),
  userAgent: text('user_agent'), // For analytics
  country: text('country'), // Derived from IP for analytics
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  transactions: many(creditTransactions),
  toolUsage: many(toolUsage),
  payments: many(payments),
  billingOrders: many(billingOrders),
  billingFunnelEvents: many(billingFunnelEvents),
}))

export const creditTransactionsRelations = relations(creditTransactions, ({ one }) => ({
  user: one(users, {
    fields: [creditTransactions.userId],
    references: [users.id],
  }),
  payment: one(payments, {
    fields: [creditTransactions.id],
    references: [payments.transactionId],
  }),
}))

export const creditPackagesRelations = relations(creditPackages, ({ many }) => ({
  payments: many(payments),
}))

export const toolUsageRelations = relations(toolUsage, ({ one }) => ({
  user: one(users, {
    fields: [toolUsage.userId],
    references: [users.id],
  }),
}))

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
  package: one(creditPackages, {
    fields: [payments.packageId],
    references: [creditPackages.id],
  }),
  transaction: one(creditTransactions, {
    fields: [payments.transactionId],
    references: [creditTransactions.id],
  }),
}))

export const billingOrdersRelations = relations(billingOrders, ({ one, many }) => ({
  user: one(users, {
    fields: [billingOrders.userId],
    references: [users.id],
  }),
  creditTransaction: one(creditTransactions, {
    fields: [billingOrders.creditTransactionId],
    references: [creditTransactions.id],
  }),
  funnelEvents: many(billingFunnelEvents),
}))

export const stripeWebhookEventsRelations = relations(stripeWebhookEvents, ({ one }) => ({
  order: one(billingOrders, {
    fields: [stripeWebhookEvents.orderId],
    references: [billingOrders.id],
  }),
}))

export const razorpayWebhookEventsRelations = relations(razorpayWebhookEvents, ({ one }) => ({
  order: one(billingOrders, {
    fields: [razorpayWebhookEvents.orderId],
    references: [billingOrders.id],
  }),
}))

export const billingFunnelEventsRelations = relations(billingFunnelEvents, ({ one }) => ({
  user: one(users, {
    fields: [billingFunnelEvents.userId],
    references: [users.id],
  }),
  order: one(billingOrders, {
    fields: [billingFunnelEvents.orderId],
    references: [billingOrders.id],
  }),
}))

// New Relations
export const urlAccessibilityAuditsRelations = relations(urlAccessibilityAudits, ({ one, many }) => ({
  user: one(users, {
    fields: [urlAccessibilityAudits.userId],
    references: [users.id],
  }),
  violations: many(auditViolations),
}))

export const auditViolationsRelations = relations(auditViolations, ({ one }) => ({
  audit: one(urlAccessibilityAudits, {
    fields: [auditViolations.auditId],
    references: [urlAccessibilityAudits.id],
  }),
}))

// Types
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type CreditTransaction = typeof creditTransactions.$inferSelect
export type NewCreditTransaction = typeof creditTransactions.$inferInsert
export type CreditPackage = typeof creditPackages.$inferSelect
export type NewCreditPackage = typeof creditPackages.$inferInsert
export type ToolUsage = typeof toolUsage.$inferSelect
export type NewToolUsage = typeof toolUsage.$inferInsert
export type Payment = typeof payments.$inferSelect
export type NewPayment = typeof payments.$inferInsert
export type BillingOrder = typeof billingOrders.$inferSelect
export type NewBillingOrder = typeof billingOrders.$inferInsert
export type StripeWebhookEventRecord = typeof stripeWebhookEvents.$inferSelect
export type NewStripeWebhookEventRecord = typeof stripeWebhookEvents.$inferInsert
export type RazorpayWebhookEventRecord = typeof razorpayWebhookEvents.$inferSelect
export type NewRazorpayWebhookEventRecord = typeof razorpayWebhookEvents.$inferInsert
export type BillingFunnelEvent = typeof billingFunnelEvents.$inferSelect
export type NewBillingFunnelEvent = typeof billingFunnelEvents.$inferInsert
export type UrlAccessibilityAudit = typeof urlAccessibilityAudits.$inferSelect
export type NewUrlAccessibilityAudit = typeof urlAccessibilityAudits.$inferInsert
export type AuditViolation = typeof auditViolations.$inferSelect
export type NewAuditViolation = typeof auditViolations.$inferInsert
export type EmailSubscription = typeof emailSubscriptions.$inferSelect
export type NewEmailSubscription = typeof emailSubscriptions.$inferInsert
export type TrialUsage = typeof trialUsage.$inferSelect
export type NewTrialUsage = typeof trialUsage.$inferInsert

// Desktop app device tokens — one row per connected desktop install.
// The raw token lives only in the app's Keychain; we store its sha256 hash.
export const desktopDevices = pgTable('desktop_devices', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  deviceName: text('device_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at'),
  revokedAt: timestamp('revoked_at'),
}, (t) => ({
  userIdx: index('desktop_devices_user_idx').on(t.userId),
}))

export type DesktopDevice = typeof desktopDevices.$inferSelect
export type NewDesktopDevice = typeof desktopDevices.$inferInsert

// Shared accessibility reports published from the desktop app. The
// annotated finding-sheet PNG is stored inline (base64) and served via
// /api/reports/[slug]/image; the public page lives at /reports/[slug].
export const publishedReports = pgTable('published_reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  slug: text('slug').notNull().unique(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default('Accessibility findings'),
  description: text('description'),
  issues: jsonb('issues').$type<ReportIssue[]>().notNull(),
  imageBase64: text('image_base64').notNull(),
  viewCount: integer('view_count').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  userIdx: index('published_reports_user_idx').on(t.userId),
}))

export interface ReportIssue {
  n: number
  sc?: string
  label: string
  severity: string
  note: string
}

export type PublishedReport = typeof publishedReports.$inferSelect
export type NewPublishedReport = typeof publishedReports.$inferInsert

// Sales prospects — researched outreach leads, one row per company. Every row
// carries a verified accessibility finding and a hand-written email that the
// admin panel displays for copy-and-paste; nothing here is ever sent from the
// app. Research columns are refreshed by scripts/seed-prospects.mjs, while
// `status` and `notes` belong to the operator and a re-seed must not touch them.
export const prospects = pgTable('prospects', {
  id: uuid('id').primaryKey().defaultRandom(),
  company: text('company').notNull().unique(), // Upsert key for the seed script
  website: text('website'),
  country: text('country'), // ISO-ish short code, e.g. "UK", "IE", "CA"
  sector: text('sector'),
  tier: text('tier'), // 'inbound' | 'send-now' | 'send-careful' | 'linkedin-only' | 'hold'
  sendability: text('sendability'), // Short legal note, e.g. "PECR corporate-subscriber exemption"
  emailAddress: text('email_address'), // Verified published address; null when none was found
  addressSource: text('address_source'), // Where that address is published
  contactRole: text('contact_role'), // Job title to approach
  overlay: text('overlay'), // Detected overlay widget, e.g. "accessiBe"
  hasStatement: boolean('has_statement').notNull().default(false),
  statementNote: text('statement_note'),
  findings: jsonb('findings').$type<ProspectFinding[]>(),
  evidence: text('evidence'), // The verified signal paragraph
  subject: text('subject'),
  emailBody: text('email_body'),
  caution: text('caution'), // Warning shown prominently, e.g. "Do not email, France is opt-in"
  score: integer('score').notNull().default(0),
  status: text('status').notNull().default('new'), // 'new' | 'sent' | 'replied' | 'won' | 'dead'
  notes: text('notes'),
  scannedAt: timestamp('scanned_at'),
  sentAt: timestamp('sent_at'), // When the outreach email was actually sent from the admin panel
  resendId: text('resend_id'), // Resend message id for the sent email, for delivery audit
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  tierIdx: index('prospects_tier_idx').on(t.tier),
  statusIdx: index('prospects_status_idx').on(t.status),
  scoreIdx: index('prospects_score_idx').on(t.score),
}))

export interface ProspectFinding {
  n: number
  text: string
}

// 'inbound' is set by /api/tools/url-audit-unlock: the visitor ran the free scan
// and gave their address, so it is a warm lead rather than researched outreach.
export const PROSPECT_TIERS = ['inbound', 'send-now', 'send-careful', 'linkedin-only', 'hold'] as const
export const PROSPECT_STATUSES = ['new', 'sent', 'replied', 'won', 'dead'] as const

export type ProspectTier = (typeof PROSPECT_TIERS)[number]
export type ProspectStatus = (typeof PROSPECT_STATUSES)[number]

export type Prospect = typeof prospects.$inferSelect
export type NewProspect = typeof prospects.$inferInsert


// ---------------------------------------------------------------------------
// Case study comments
// ---------------------------------------------------------------------------
// Reader discussion on /cases/<slug>. Sign-in is required to post, which is the
// single most effective spam control available and means every row has a real
// Clerk identity behind it. Comments are held for review by default: these pages
// name real companies and real litigation, so an unmoderated feed is a legal
// risk as well as a spam one. Flip CASE_COMMENTS_AUTO_APPROVE to change that.
export const caseCommentStatusEnum = pgEnum('case_comment_status', [
  'pending',
  'approved',
  'rejected',
  'spam',
])

export const caseComments = pgTable('case_comments', {
  id: uuid('id').primaryKey().defaultRandom(),
  // Slug of the case study, e.g. "robles-v-dominos". Not a foreign key: case
  // studies are code, not rows, so this is validated against the registry in
  // lib/case-studies.ts before insert.
  caseSlug: text('case_slug').notNull(),
  userId: text('user_id').notNull(), // Clerk user id
  authorName: text('author_name').notNull(), // Display name captured at post time
  authorImage: text('author_image'), // Clerk avatar URL, captured at post time
  body: text('body').notNull(),
  status: caseCommentStatusEnum('status').notNull().default('pending'),
  // Set when an admin approves or rejects, for the audit trail.
  moderatedAt: timestamp('moderated_at'),
  moderatedBy: text('moderated_by'),
  moderationNote: text('moderation_note'),
  // Coarse abuse signals. The IP is stored hashed so the raw address is never
  // at rest, which keeps this consistent with the privacy policy.
  ipHash: text('ip_hash'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  caseIdx: index('case_comments_case_idx').on(t.caseSlug),
  statusIdx: index('case_comments_status_idx').on(t.status),
  createdIdx: index('case_comments_created_idx').on(t.createdAt),
  userIdx: index('case_comments_user_idx').on(t.userId),
}))

export const CASE_COMMENT_STATUSES = ['pending', 'approved', 'rejected', 'spam'] as const
export type CaseCommentStatus = (typeof CASE_COMMENT_STATUSES)[number]

export type CaseComment = typeof caseComments.$inferSelect
export type NewCaseComment = typeof caseComments.$inferInsert

// ===== Curb assistant analytics =====
// One row per question sent to Curb (app/api/assistant/route.ts), written when the answer
// finishes, fails, is stopped, or is refused. Question and answer text are stored with emails,
// phone and card numbers masked (lib/assistant/analytics.ts) and deleted after 90 days, as the
// privacy policy says. The visitor is a salted one-way hash, never a raw IP address.
export const assistantMessages = pgTable('assistant_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: text('conversation_id').notNull(), // Generated by the widget per chat
  turn: integer('turn').notNull().default(1), // 1 for the first question in a chat
  visitorHash: text('visitor_hash'),
  userId: text('user_id'), // Clerk user id when the visitor is signed in
  pagePath: text('page_path'),
  pageTitle: text('page_title'),
  pageContextSent: boolean('page_context_sent').notNull().default(false),
  refersToPage: boolean('refers_to_page').notNull().default(false),
  question: text('question').notNull(),
  answer: text('answer'),
  // answered | empty | error | aborted | rate_limited | unavailable
  status: text('status').notNull(),
  errorMessage: text('error_message'),
  model: text('model'),
  inputTokens: integer('input_tokens'),
  outputTokens: integer('output_tokens'),
  latencyMs: integer('latency_ms'), // Request received to last token
  firstTokenMs: integer('first_token_ms'),
  searchHits: integer('search_hits').notNull().default(0), // Site sections found for the question
  topScore: real('top_score'), // Best search score; low means the site barely covers it
  sources: jsonb('sources').$type<{ path: string; title: string }[]>(),
  feedback: text('feedback'), // helpful | unhelpful
  feedbackAt: timestamp('feedback_at'),
  device: text('device'), // mobile | tablet | desktop
  country: text('country'), // ISO code from the hosting provider's IP lookup
  // What the visitor wants, judged by a separate model call on the conversation
  // (lib/assistant/intent.ts), not by keywords. Null when the classifier did not answer.
  intent: text('intent'), // hire | evaluate | learn | support | other
  intentConfidence: real('intent_confidence'),
  intentServices: jsonb('intent_services').$type<string[]>(),
  intentUrgency: text('intent_urgency'), // none | soon | urgent
  intentTrigger: text('intent_trigger'), // legal_threat | procurement | regulatory_deadline | redesign_or_launch | proactive | unknown
  intentSummary: text('intent_summary'), // One line for the sales side
  leadScore: integer('lead_score'),
  leadOffered: boolean('lead_offered').notNull().default(false), // Contact form shown under this answer
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  createdIdx: index('assistant_messages_created_idx').on(t.createdAt),
  intentIdx: index('assistant_messages_intent_idx').on(t.intent),
  conversationIdx: index('assistant_messages_conversation_idx').on(t.conversationId),
  pageIdx: index('assistant_messages_page_idx').on(t.pagePath),
  statusIdx: index('assistant_messages_status_idx').on(t.status),
}))

// Widget interactions that are not questions: opening Curb, starter suggestions, and clicks on
// links in answers. Same 90-day retention.
export const assistantEvents = pgTable('assistant_events', {
  id: uuid('id').primaryKey().defaultRandom(),
  // opened | suggestion_clicked | source_clicked | answer_link_clicked | new_chat
  type: text('type').notNull(),
  conversationId: text('conversation_id'),
  messageId: uuid('message_id'),
  visitorHash: text('visitor_hash'),
  pagePath: text('page_path'),
  detail: text('detail'), // Suggestion text or link target
  device: text('device'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  createdIdx: index('assistant_events_created_idx').on(t.createdAt),
  typeIdx: index('assistant_events_type_idx').on(t.type),
}))

// Contact requests sent from Curb's lead form. Business correspondence, so these are not
// part of the 90-day purge. Each one is also upserted into `prospects` (tier "inbound").
export const assistantLeads = pgTable('assistant_leads', {
  id: uuid('id').primaryKey().defaultRandom(),
  conversationId: text('conversation_id').notNull(),
  messageId: uuid('message_id'), // The answer the form was offered under, when there was one
  source: text('source').notNull(), // ai_offer | manual
  name: text('name').notNull(),
  email: text('email').notNull(),
  organisation: text('organisation'),
  website: text('website'),
  message: text('message').notNull(),
  services: jsonb('services').$type<string[]>(),
  urgency: text('urgency'),
  trigger: text('trigger'),
  aiSummary: text('ai_summary'),
  score: integer('score').notNull().default(0),
  pagePath: text('page_path'),
  prospectId: uuid('prospect_id'),
  visitorHash: text('visitor_hash'),
  country: text('country'),
  device: text('device'),
  notified: boolean('notified').notNull().default(false), // Notification email accepted by Resend
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  createdIdx: index('assistant_leads_created_idx').on(t.createdAt),
  emailIdx: index('assistant_leads_email_idx').on(t.email),
}))

export type AssistantLead = typeof assistantLeads.$inferSelect
export type AssistantMessage = typeof assistantMessages.$inferSelect
export type NewAssistantMessage = typeof assistantMessages.$inferInsert
export type NewAssistantEvent = typeof assistantEvents.$inferInsert

// ── Paid online courses (migration 0018) ──
// Course text and questions live only in the database: the repo is public. Loaded by
// scripts/courses/seed-course.mjs from the owner's private folder.
export const courseContent = pgTable('course_content', {
  id: uuid('id').defaultRandom().primaryKey(),
  courseSlug: text('course_slug').notNull(),
  kind: text('kind').notNull(), // meta | chapter | question | flashcard
  key: text('key').notNull(),
  position: integer('position').notNull().default(0),
  data: jsonb('data').notNull(),
  edition: text('edition').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  uniqueIdx: uniqueIndex('course_content_unique_idx').on(t.courseSlug, t.kind, t.key),
  kindIdx: index('course_content_kind_idx').on(t.courseSlug, t.kind, t.position),
}))

export const courseLicences = pgTable('course_licences', {
  id: uuid('id').defaultRandom().primaryKey(),
  courseSlug: text('course_slug').notNull(),
  licenceType: text('licence_type').notNull(), // individual | team
  seats: integer('seats').notNull().default(1),
  ownerUserId: text('owner_user_id').references(() => users.id, { onDelete: 'set null' }),
  ownerEmail: text('owner_email').notNull(),
  billingOrderId: uuid('billing_order_id').unique().references(() => billingOrders.id),
  source: text('source').notNull(), // purchase | admin
  grantedBy: text('granted_by'),
  note: text('note'),
  revokedAt: timestamp('revoked_at'),
  revokedReason: text('revoked_reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  ownerIdx: index('course_licences_owner_idx').on(t.ownerUserId),
  courseIdx: index('course_licences_course_idx').on(t.courseSlug),
}))

export const courseSeats = pgTable('course_seats', {
  id: uuid('id').defaultRandom().primaryKey(),
  licenceId: uuid('licence_id').notNull().references(() => courseLicences.id, { onDelete: 'cascade' }),
  email: text('email').notNull(), // lower case
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  claimedAt: timestamp('claimed_at'),
  invitedAt: timestamp('invited_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  licenceEmailIdx: uniqueIndex('course_seats_licence_email_idx').on(t.licenceId, t.email),
  emailIdx: index('course_seats_email_idx').on(t.email),
  userIdx: index('course_seats_user_idx').on(t.userId),
}))

export const courseProgress = pgTable('course_progress', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  courseSlug: text('course_slug').notNull(),
  data: jsonb('data').notNull().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.courseSlug] }),
}))

export type CourseLicence = typeof courseLicences.$inferSelect
export type CourseSeat = typeof courseSeats.$inferSelect

// Immutable answer snapshots keep a completed review independent of later course edits.
export const courseAttempts = pgTable('course_attempts', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  courseSlug: text('course_slug').notNull(),
  id: text('id').notNull(),
  data: jsonb('data').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.courseSlug, t.id] }),
  ownerIdx: index('course_attempts_owner_idx').on(t.userId, t.courseSlug, t.createdAt),
}))

// Completion certificates for skills courses (migration 0022). The public code verifies a
// certificate at /certificates/<code>; history records every admin change.
export const courseCertificates = pgTable('course_certificates', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  courseSlug: text('course_slug').notNull(),
  recipientName: text('recipient_name').notNull(),
  recipientEmail: text('recipient_email').notNull(),
  edition: text('edition').notNull(),
  source: text('source').notNull(), // earned | admin
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  /** Not used since 29 December 2026: certificates do not expire. */
  expiresAt: timestamp('expires_at'),
  /** How many times it was marked as current. The dates are in `history`. */
  renewalCount: integer('renewal_count').notNull().default(0),
  revokedAt: timestamp('revoked_at'),
  revokedReason: text('revoked_reason'),
  history: jsonb('history').notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  userCourseIdx: uniqueIndex('course_certificates_user_course_idx').on(t.userId, t.courseSlug),
  courseIdx: index('course_certificates_course_idx').on(t.courseSlug, t.issuedAt),
}))

export type CourseCertificate = typeof courseCertificates.$inferSelect

// Final exam for skills courses (migration 0022). One status row per learner and course; one row per
// attempt. The paper (question ids, option order, generated variants) is stored server-side and the
// answer key never leaves the server.
export const courseExamStatus = pgTable('course_exam_status', {
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  courseSlug: text('course_slug').notNull(),
  round: integer('round').notNull().default(1),
  attemptsUsed: integer('attempts_used').notNull().default(0),
  extraAttempts: integer('extra_attempts').notNull().default(0),
  /** Attempts at the update exam bought and not yet used. */
  renewalAttemptsLeft: integer('renewal_attempts_left').notNull().default(0),
  cooldownUntil: timestamp('cooldown_until'),
  passedAt: timestamp('passed_at'),
  passedAttemptId: uuid('passed_attempt_id'),
  history: jsonb('history').notNull().default([]),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  pk: primaryKey({ columns: [t.userId, t.courseSlug] }),
}))

export const courseExamAttempts = pgTable('course_exam_attempts', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  courseSlug: text('course_slug').notNull(),
  kind: text('kind').notNull().default('final'), // final | renewal
  round: integer('round').notNull(),
  attemptNo: integer('attempt_no').notNull(),
  edition: text('edition').notNull(),
  paper: jsonb('paper').notNull(),
  answers: jsonb('answers').notNull().default({}),
  timeLimitSeconds: integer('time_limit_seconds').notNull(),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  submittedAt: timestamp('submitted_at'),
  correct: integer('correct'),
  total: integer('total').notNull(),
  passed: boolean('passed'),
  sectionScores: jsonb('section_scores'),
  endReason: text('end_reason'), // submitted | time_expired | voided (from an earlier edition; not counted)
}, (t) => ({
  ownerIdx: index('course_exam_attempts_owner_idx').on(t.userId, t.courseSlug, t.startedAt),
}))

export type CourseExamStatus = typeof courseExamStatus.$inferSelect
export type CourseExamAttempt = typeof courseExamAttempts.$inferSelect

// ── Dodo Payments (migration 0019) ──
export const dodoWebhookEvents = pgTable('dodo_webhook_events', {
  eventId: text('event_id').primaryKey(),
  eventType: text('event_type').notNull(),
  processedAt: timestamp('processed_at'),
  processingStatus: text('processing_status').notNull().default('processing'),
  orderId: uuid('order_id').references(() => billingOrders.id),
  errorMessage: text('error_message'),
  payload: jsonb('payload').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

export const productEntitlements = pgTable('product_entitlements', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  email: text('email').notNull(),
  productSlug: text('product_slug').notNull(),
  licence: text('licence').notNull(),
  billingOrderId: uuid('billing_order_id').unique().references(() => billingOrders.id),
  source: text('source').notNull(),
  note: text('note'),
  revokedAt: timestamp('revoked_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  userIdx: index('product_entitlements_user_idx').on(t.userId),
  emailIdx: index('product_entitlements_email_idx').on(t.email),
}))

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' })

export const productFiles = pgTable('product_files', {
  id: uuid('id').defaultRandom().primaryKey(),
  productSlug: text('product_slug').notNull(),
  filename: text('filename').notNull(),
  contentType: text('content_type').notNull(),
  version: text('version').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  sha256: text('sha256').notNull(),
  data: bytea('data').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  slugFilenameIdx: uniqueIndex('product_files_slug_filename_idx').on(t.productSlug, t.filename),
}))

// Client invoices (Admin > Invoices). Firm, tax and bank details are data in invoice_profile, never code.
export const invoiceProfile = pgTable('invoice_profile', {
  id: text('id').primaryKey().default('default'),
  data: jsonb('data').notNull().default({}),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
})

export const invoices = pgTable('invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  number: text('number').notNull().unique(),
  status: text('status').notNull().default('draft'),
  currency: text('currency').notNull().default('USD'),
  issuedOn: date('issued_on').notNull(),
  dueOn: date('due_on').notNull(),
  period: text('period').notNull().default(''),
  reference: text('reference').notNull().default(''),
  client: jsonb('client').notNull(),
  items: jsonb('items').notNull().default([]),
  notes: text('notes').notNull().default(''),
  issuer: jsonb('issuer').notNull().default({}),
  total: numeric('total', { precision: 12, scale: 2 }).notNull().default('0'),
  amountPaid: numeric('amount_paid', { precision: 12, scale: 2 }).notNull().default('0'),
  payments: jsonb('payments').notNull().default([]),
  history: jsonb('history').notNull().default([]),
  sentAt: timestamp('sent_at'),
  paidAt: timestamp('paid_at'),
  voidedAt: timestamp('voided_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  statusIdx: index('invoices_status_idx').on(t.status, t.dueOn),
  issuedIdx: index('invoices_issued_idx').on(t.issuedOn),
}))
export type InvoiceRow = typeof invoices.$inferSelect

// Page monitoring (lib/monitoring, /dashboard/monitoring). Migration 0024.
export const pageMonitors = pgTable('page_monitors', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  pageKey: text('page_key').notNull(),
  cadence: text('cadence').notNull().default('weekly'),
  status: text('status').notNull().default('active'),
  pauseReason: text('pause_reason'),
  fingerprint: jsonb('fingerprint'),
  changed: jsonb('changed').notNull().default([]),
  knownRules: jsonb('known_rules').notNull().default([]),
  pending: jsonb('pending'),
  failures: integer('failures').notNull().default(0),
  lastProblem: text('last_problem'),
  blockedBy: text('blocked_by'),
  lastCheckedAt: timestamp('last_checked_at'),
  lastAuditId: uuid('last_audit_id').references(() => urlAccessibilityAudits.id, { onDelete: 'set null' }),
  lastAuditAt: timestamp('last_audit_at'),
  auditRequestedAt: timestamp('audit_requested_at'),
  nextCheckAt: timestamp('next_check_at').defaultNow().notNull(),
  lockedUntil: timestamp('locked_until'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
  userPageIdx: uniqueIndex('page_monitors_user_page_idx').on(t.userId, t.pageKey),
  dueIdx: index('page_monitors_due_idx').on(t.nextCheckAt).where(sql`${t.status} = 'active'`),
}))
export type PageMonitorRow = typeof pageMonitors.$inferSelect

export const pageMonitorEvents = pgTable('page_monitor_events', {
  id: uuid('id').defaultRandom().primaryKey(),
  monitorId: uuid('monitor_id').notNull().references(() => pageMonitors.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  detail: jsonb('detail').notNull().default({}),
  auditId: uuid('audit_id').references(() => urlAccessibilityAudits.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => ({
  monitorIdx: index('page_monitor_events_monitor_idx').on(t.monitorId, t.createdAt),
  auditIdx: index('page_monitor_events_audit_idx').on(t.auditId),
}))
