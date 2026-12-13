import { db } from '@/lib/db'
import {
  users,
  creditTransactions,
  toolUsage,
  trialUsage,
  urlAccessibilityAudits,
  billingOrders,
} from '@/lib/db/schema'
import { eq, ne, desc, asc, count, sum, and, gte, lt, lte, or, ilike, inArray, sql } from 'drizzle-orm'
import { createCreditTransaction } from '@/lib/credits'
import {
  bulkGrantKey,
  checkCreditAmount,
  checkCreditReason,
  decideIdempotentRequest,
  planCreditAdjustment,
} from '@/app/api/admin/credits/rules'

// Types
export interface AdminUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  profileImageUrl: string | null
  credits: number
  totalCreditsEarned: number
  totalCreditsUsed: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
  lastLogin?: Date
  totalToolUsage: number
  totalAudits: number
  mostUsedTool?: string
}

export interface ToolPerformanceMetrics {
  tool: string
  /** Signed-in plus anonymous runs. */
  totalUsage: number
  /** Runs by signed-in users (tool_usage), including failed ones. */
  signedInUsage: number
  /** Failed runs by signed-in users. */
  signedInFailures: number
  /** Anonymous free runs (trial_usage). Only successful ones are recorded there. */
  anonymousUsage: number
  /**
   * Share of signed-in runs that succeeded, or null when there were none. Anonymous runs are left
   * out because their failures are never stored (a stored row would use up the visitor's free run).
   */
  successRate: number | null
  /** Average over signed-in runs that recorded a time; 0 when none did. */
  avgProcessingTime: number
  totalCreditsSpent: number
  last24Hours: number
  last7Days: number
  last30Days: number
  popularityTrend: 'up' | 'down' | 'stable'
}

export interface AdminAuditLog {
  id: string
  adminId: string
  adminEmail: string
  action: string
  targetUserId?: string
  /** The target account's current email, when the entry names an account that still exists. */
  targetEmail?: string
  details: Record<string, unknown>
  timestamp: Date
}

export interface DashboardStats {
  totalUsers: number
  activeUsers: number
  totalCreditsDistributed: number
  totalCreditsUsed: number
  totalToolUsage: number
  totalAudits: number
  revenueThisMonth: number
  revenueThisMonthByCurrency: {
    usd: number
    inr: number
    other: number
  }
  billingActionRequired: number
  topTools: Array<{ tool: string; usage: number }>
  recentActivity: Array<{
    type: 'user_signup' | 'tool_usage' | 'credit_purchase' | 'audit_completed'
    description: string
    timestamp: Date
  }>
}

export interface AdminUserFilters {
  search?: string
  isActive?: boolean
  minCredits?: number
  maxCredits?: number
}

export type AdminUserSortBy = 'name' | 'email' | 'credits' | 'created' | 'lastLogin'

/** Typed text matched literally in a LIKE pattern: % and _ are not wildcards. */
function likeLiteral(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`)
}

/** The WHERE conditions behind the Users screen. The list and the CSV export share them. */
function userFilterConditions(filters: AdminUserFilters) {
  const conditions = []

  if (filters.search) {
    const pattern = `%${likeLiteral(filters.search)}%`
    conditions.push(
      or(
        ilike(users.email, pattern),
        ilike(users.firstName, pattern),
        ilike(users.lastName, pattern)
      )
    )
  }

  if (filters.isActive !== undefined) {
    conditions.push(eq(users.isActive, filters.isActive))
  }

  if (filters.minCredits !== undefined) {
    conditions.push(gte(users.credits, filters.minCredits))
  }

  if (filters.maxCredits !== undefined) {
    conditions.push(lte(users.credits, filters.maxCredits))
  }

  return conditions
}

/** The most accounts one CSV export returns. The route says so when the result was cut short. */
export const USER_EXPORT_MAX_ROWS = 5000

export interface AdminUserExportRow {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  isActive: boolean
  credits: number
  totalCreditsEarned: number
  totalCreditsUsed: number
  toolRuns: number
  audits: number
  createdAt: Date
}

/**
 * Every account that matches the Users screen's filters, in the screen's order, for the CSV
 * export. Not paged: the export is the whole filtered result, up to USER_EXPORT_MAX_ROWS.
 */
export async function getUsersForExport(
  filters: AdminUserFilters & { sortBy?: AdminUserSortBy; sortOrder?: 'asc' | 'desc' } = {}
): Promise<{ rows: AdminUserExportRow[]; total: number; truncated: boolean }> {
  const conditions = userFilterConditions(filters)
  const where = conditions.length > 0 ? and(...conditions) : undefined
  const direction = filters.sortOrder === 'asc' ? asc : desc
  const sortColumn =
    filters.sortBy === 'name' ? users.firstName
      : filters.sortBy === 'email' ? users.email
        : filters.sortBy === 'credits' ? users.credits
          : users.createdAt

  // The counts are built as nested queries, not as raw SQL with column placeholders: in a query
  // on one table Drizzle writes such placeholders without the table name, and "id" would then
  // mean the inner table's id.
  const toolRuns = db.select({ n: sql<number>`count(*)::int` }).from(toolUsage).where(eq(toolUsage.userId, users.id))
  const audits = db
    .select({ n: sql<number>`count(*)::int` })
    .from(urlAccessibilityAudits)
    .where(eq(urlAccessibilityAudits.userId, users.id))

  const [rows, totalResult] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        isActive: users.isActive,
        credits: users.credits,
        totalCreditsEarned: users.totalCreditsEarned,
        totalCreditsUsed: users.totalCreditsUsed,
        toolRuns: sql<number>`(${toolRuns})`,
        audits: sql<number>`(${audits})`,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(where)
      .orderBy(direction(sortColumn), asc(users.id))
      .limit(USER_EXPORT_MAX_ROWS),
    db.select({ count: count() }).from(users).where(where),
  ])

  const total = Number(totalResult[0]?.count ?? 0)
  return {
    rows: rows.map((row) => ({ ...row, toolRuns: Number(row.toolRuns) || 0, audits: Number(row.audits) || 0 })),
    total,
    truncated: total > rows.length,
  }
}

export type BulkCreditAudience = 'all_users' | 'active_users' | 'inactive_users'

/** The most accounts one "grant to everyone" run covers. */
export const BULK_AUDIENCE_MAX_ACCOUNTS = 5000

/**
 * The accounts a bulk grant would reach, oldest first. The Credits screen loads this list once,
 * shows its length in the confirmation and then grants to exactly these accounts, so someone who
 * signs up in between is not granted credits the admin never confirmed.
 */
export async function getUserIdsForAudience(
  audience: BulkCreditAudience
): Promise<{ userIds: string[]; truncated: boolean }> {
  const where =
    audience === 'active_users' ? eq(users.isActive, true)
      : audience === 'inactive_users' ? eq(users.isActive, false)
        : undefined

  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(where)
    .orderBy(asc(users.createdAt), asc(users.id))
    .limit(BULK_AUDIENCE_MAX_ACCOUNTS + 1)

  return {
    userIds: rows.slice(0, BULK_AUDIENCE_MAX_ACCOUNTS).map((row) => row.id),
    truncated: rows.length > BULK_AUDIENCE_MAX_ACCOUNTS,
  }
}

/**
 * Get all users with their stats and usage metrics
 */
export async function getAllUsers(filters?: {
  search?: string
  isActive?: boolean
  minCredits?: number
  maxCredits?: number
  sortBy?: 'name' | 'email' | 'credits' | 'created' | 'lastLogin'
  sortOrder?: 'asc' | 'desc'
  limit?: number
  offset?: number
}): Promise<{ users: AdminUser[]; total: number }> {
  
  const {
    search,
    isActive,
    minCredits,
    maxCredits,
    sortBy = 'created',
    sortOrder = 'desc',
    limit = 50,
    offset = 0
  } = filters || {}

  // The export (getUsersForExport) uses the same conditions, so it returns what the screen lists.
  const whereConditions = userFilterConditions({ search, isActive, minCredits, maxCredits })

  // Get users with usage stats
  const usersWithStats = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      profileImageUrl: users.profileImageUrl,
      credits: users.credits,
      totalCreditsEarned: users.totalCreditsEarned,
      totalCreditsUsed: users.totalCreditsUsed,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      totalToolUsage: sql<number>`COALESCE(COUNT(DISTINCT ${toolUsage.id}), 0)`,
      totalAudits: sql<number>`COALESCE(COUNT(DISTINCT ${urlAccessibilityAudits.id}), 0)`,
      mostUsedTool: sql<string>`
        (SELECT tool FROM ${toolUsage} 
         WHERE ${toolUsage.userId} = ${users.id} 
         GROUP BY tool 
         ORDER BY COUNT(*) DESC 
         LIMIT 1)
      `
    })
    .from(users)
    .leftJoin(toolUsage, eq(users.id, toolUsage.userId))
    .leftJoin(urlAccessibilityAudits, eq(users.id, urlAccessibilityAudits.userId))
    .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)
    .groupBy(users.id)
    .orderBy(
      sortOrder === 'asc' ? 
        (sortBy === 'name' ? asc(users.firstName) :
         sortBy === 'email' ? asc(users.email) :
         sortBy === 'credits' ? asc(users.credits) :
         asc(users.createdAt)) :
        (sortBy === 'name' ? desc(users.firstName) :
         sortBy === 'email' ? desc(users.email) :
         sortBy === 'credits' ? desc(users.credits) :
         desc(users.createdAt))
    )
    .limit(limit)
    .offset(offset)

  // Get total count
  const totalResult = await db
    .select({ count: count() })
    .from(users)
    .where(whereConditions.length > 0 ? and(...whereConditions) : undefined)

  return {
    users: usersWithStats as AdminUser[],
    total: totalResult[0]?.count || 0
  }
}

/**
 * Get tool performance metrics
 */
export async function getToolPerformanceMetrics(days: number = 30): Promise<ToolPerformanceMetrics[]> {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [signedIn, anonymous] = await Promise.all([
    db
      .select({
        tool: toolUsage.tool,
        runs: count(toolUsage.id),
        failures: sql<number>`COUNT(*) FILTER (WHERE ${toolUsage.success} = false)`,
        avgProcessingTime: sql<number>`AVG(${toolUsage.processingTime})`,
        creditsSpent: sum(toolUsage.creditsUsed),
        last24Hours: sql<number>`COUNT(*) FILTER (WHERE ${toolUsage.createdAt} >= ${oneDayAgo.toISOString()})`,
        last7Days: sql<number>`COUNT(*) FILTER (WHERE ${toolUsage.createdAt} >= ${sevenDaysAgo.toISOString()})`,
      })
      .from(toolUsage)
      .where(gte(toolUsage.createdAt, startDate))
      .groupBy(toolUsage.tool),
    // trial_usage rows carry a usage_count; every current writer leaves it at 1, but sum it anyway.
    // Only success = true rows are runs: reserveTrialUse (lib/trial-usage.ts) holds a free use as a
    // success = false row until the run finishes, and a crashed run leaves that row behind.
    db
      .select({
        tool: trialUsage.tool,
        runs: sql<number>`COALESCE(SUM(${trialUsage.usageCount}), 0)`,
        last24Hours: sql<number>`COALESCE(SUM(${trialUsage.usageCount}) FILTER (WHERE ${trialUsage.createdAt} >= ${oneDayAgo.toISOString()}), 0)`,
        last7Days: sql<number>`COALESCE(SUM(${trialUsage.usageCount}) FILTER (WHERE ${trialUsage.createdAt} >= ${sevenDaysAgo.toISOString()}), 0)`,
      })
      .from(trialUsage)
      .where(and(gte(trialUsage.createdAt, startDate), eq(trialUsage.success, true)))
      .groupBy(trialUsage.tool),
  ])

  const byTool = new Map<string, ToolPerformanceMetrics>()
  const entry = (tool: string) => {
    let metric = byTool.get(tool)
    if (!metric) {
      metric = {
        tool,
        totalUsage: 0,
        signedInUsage: 0,
        signedInFailures: 0,
        anonymousUsage: 0,
        successRate: null,
        avgProcessingTime: 0,
        totalCreditsSpent: 0,
        last24Hours: 0,
        last7Days: 0,
        last30Days: 0,
        popularityTrend: 'stable',
      }
      byTool.set(tool, metric)
    }
    return metric
  }

  for (const row of signedIn) {
    const metric = entry(row.tool)
    const runs = Number(row.runs) || 0
    const failures = Number(row.failures) || 0
    metric.signedInUsage = runs
    metric.signedInFailures = failures
    metric.successRate = runs > 0 ? ((runs - failures) * 100) / runs : null
    metric.avgProcessingTime = Number(row.avgProcessingTime) || 0
    metric.totalCreditsSpent = Number(row.creditsSpent) || 0
    metric.last24Hours += Number(row.last24Hours) || 0
    metric.last7Days += Number(row.last7Days) || 0
  }
  for (const row of anonymous) {
    const metric = entry(row.tool)
    metric.anonymousUsage = Number(row.runs) || 0
    metric.last24Hours += Number(row.last24Hours) || 0
    metric.last7Days += Number(row.last7Days) || 0
  }

  return [...byTool.values()]
    .map((metric) => {
      const totalUsage = metric.signedInUsage + metric.anonymousUsage
      return {
        ...metric,
        totalUsage,
        last30Days: totalUsage,
        popularityTrend: (metric.last7Days > totalUsage / 4 ? 'up' : metric.last7Days < totalUsage / 6 ? 'down' : 'stable') as ToolPerformanceMetrics['popularityTrend'],
      }
    })
    .sort((a, b) => b.totalUsage - a.totalUsage)
}

/**
 * Get dashboard statistics
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)

  // Get basic stats
  const [userStats] = await db
    .select({
      totalUsers: count(users.id),
      activeUsers: sql<number>`COUNT(CASE WHEN ${users.isActive} = true THEN 1 END)`,
      totalCreditsDistributed: sum(users.totalCreditsEarned),
      totalCreditsUsed: sum(users.totalCreditsUsed)
    })
    .from(users)

  // Get tool usage stats
  const [toolUsageStats] = await db
    .select({
      totalToolUsage: count(toolUsage.id)
    })
    .from(toolUsage)

  // Get audit stats
  const [auditStats] = await db
    .select({
      totalAudits: count(urlAccessibilityAudits.id)
    })
    .from(urlAccessibilityAudits)

  // Revenue stats for current month
  const revenueStats = await db
    .select({
      currency: billingOrders.currency,
      revenueThisMonth: sql<number>`COALESCE(SUM(${billingOrders.amountTotal}), 0)`,
    })
    .from(billingOrders)
    .where(and(eq(billingOrders.status, 'paid'), gte(billingOrders.createdAt, monthStart)))
    .groupBy(billingOrders.currency)

  // Billing orders requiring manual action
  const [actionRequiredStats] = await db
    .select({
      billingActionRequired: count(billingOrders.id),
    })
    .from(billingOrders)
    .where(eq(billingOrders.status, 'action_required'))

  // Get top tools
  const topTools = await db
    .select({
      tool: toolUsage.tool,
      usage: count(toolUsage.id)
    })
    .from(toolUsage)
    .where(gte(toolUsage.createdAt, thirtyDaysAgo))
    .groupBy(toolUsage.tool)
    .orderBy(desc(count(toolUsage.id)))
    .limit(5)

  // Get recent activity
  const recentUsers = await db
    .select({
      type: sql<'user_signup'>`'user_signup'`,
      description: sql<string>`'New user: ' || ${users.email}`,
      timestamp: users.createdAt
    })
    .from(users)
    .where(gte(users.createdAt, oneDayAgo))
    .orderBy(desc(users.createdAt))
    .limit(10)

  const recentToolUsage = await db
    .select({
      type: sql<'tool_usage'>`'tool_usage'`,
      description: sql<string>`'Tool used: ' || ${toolUsage.tool}`,
      timestamp: toolUsage.createdAt
    })
    .from(toolUsage)
    .where(gte(toolUsage.createdAt, oneDayAgo))
    .orderBy(desc(toolUsage.createdAt))
    .limit(10)

  const recentActivity = [...recentUsers, ...recentToolUsage]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .slice(0, 10)

  const revenueThisMonthByCurrency = revenueStats.reduce(
    (totals, row) => {
      const amount = Number(row.revenueThisMonth || 0)
      const currency = row.currency?.toLowerCase()

      if (currency === 'usd') totals.usd += amount
      else if (currency === 'inr') totals.inr += amount
      else totals.other += amount

      return totals
    },
    { usd: 0, inr: 0, other: 0 },
  )

  return {
    totalUsers: userStats?.totalUsers || 0,
    activeUsers: userStats?.activeUsers || 0,
    totalCreditsDistributed: Number(userStats?.totalCreditsDistributed) || 0,
    totalCreditsUsed: Number(userStats?.totalCreditsUsed) || 0,
    totalToolUsage: toolUsageStats?.totalToolUsage || 0,
    totalAudits: auditStats?.totalAudits || 0,
    revenueThisMonth: revenueThisMonthByCurrency.usd,
    revenueThisMonthByCurrency,
    billingActionRequired: Number(actionRequiredStats?.billingActionRequired || 0),
    topTools: topTools.map(t => ({ tool: t.tool, usage: t.usage })),
    recentActivity
  }
}

export type UserStatusChange =
  | { ok: true; changed: boolean; email: string; isActive: boolean }
  | { ok: false; reason: 'user_not_found' }

/**
 * Turns an account on or off.
 *
 * An inactive account cannot spend credits on paid tools (lib/credits.ts refuses it) and is left
 * out of the "Active users" email audience. Its balance, ledger and course licences are kept.
 * Asking for the status the account already has changes nothing and writes no audit entry, so a
 * double click or a retry records one change.
 */
export async function setUserActiveStatus(input: {
  userId: string
  isActive: boolean
  adminId: string
  /** Optional, kept in the audit log. */
  reason?: string | null
}): Promise<UserStatusChange> {
  const { userId, isActive, adminId } = input

  // Only a row whose status differs is updated, so "changed" is decided by the database.
  const [updated] = await db
    .update(users)
    .set({ isActive, updatedAt: new Date() })
    .where(and(eq(users.id, userId), ne(users.isActive, isActive)))
    .returning({ email: users.email })

  if (!updated) {
    const [existing] = await db
      .select({ email: users.email, isActive: users.isActive })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
    if (!existing) return { ok: false, reason: 'user_not_found' }
    return { ok: true, changed: false, email: existing.email, isActive: existing.isActive }
  }

  await logAdminAction(adminId, 'user_status_update', {
    targetUserId: userId,
    targetEmail: updated.email,
    previousStatus: isActive ? 'inactive' : 'active',
    newStatus: isActive ? 'active' : 'inactive',
    ...(input.reason ? { reason: input.reason } : {}),
  })

  return { ok: true, changed: true, email: updated.email, isActive }
}

/**
 * @deprecated Use setUserActiveStatus, which says whether anything changed and takes a reason.
 * Throws "User not found" for an unknown account, as before.
 */
export async function updateUserStatus(userId: string, isActive: boolean, adminId: string): Promise<boolean> {
  const result = await setUserActiveStatus({ userId, isActive, adminId })
  if (!result.ok) throw new Error('User not found')
  return true
}

export type CreditAdjustmentResult =
  | {
      ok: true
      /** True when an earlier request with the same key already made this change. Nothing was changed this time. */
      replayed: boolean
      transactionId: string
      amount: number
      balanceBefore: number
      balanceAfter: number
      targetEmail: string
    }
  | { ok: false; reason: 'user_not_found' }
  | { ok: false; reason: 'would_go_negative'; balance: number; shortBy: number }
  | { ok: false; reason: 'idempotency_conflict'; recordedAmount: number }

/**
 * Adds credits to one account (a positive amount) or takes them away (a negative one).
 *
 * The caller validates the amount, the reason and the key first (app/api/admin/credits/rules.ts).
 * Everything happens in one transaction that holds the account's row:
 * - a request whose key is already on the account's ledger changes nothing and returns the first
 *   result, so a double click, a retry or a resumed bulk run grants once;
 * - the same key with a different amount is refused, because the first request may have gone through;
 * - a removal that would take the balance below zero is refused and nothing is written.
 *
 * A grant raises total_credits_earned and a removal lowers it, so balance = earned - used still
 * holds for the account. The change is one row on the account's ledger, and (unless `audit` is
 * false, which bulk runs use to write one summary entry instead) one audit log entry.
 */
export async function adjustUserCredits(input: {
  userId: string
  /** Positive to grant, negative to remove. Never zero. */
  amount: number
  adminId: string
  reason: string
  idempotencyKey: string
  /** Set by bulkGrantCredits: the key shared by every account in the run. */
  bulkRunKey?: string
  audit?: boolean
}): Promise<CreditAdjustmentResult> {
  const { userId, amount, adminId, reason, idempotencyKey } = input

  const result = await db.transaction(async (tx): Promise<CreditAdjustmentResult> => {
    // Locking the account makes a second request with the same key wait here until the first has
    // committed, so it then finds the first one's ledger row.
    const [account] = await tx
      .select({ credits: users.credits, email: users.email })
      .from(users)
      .where(eq(users.id, userId))
      .for('update')

    if (!account) return { ok: false, reason: 'user_not_found' }

    const [recorded] = await tx
      .select({
        id: creditTransactions.id,
        amount: creditTransactions.amount,
        balanceBefore: creditTransactions.balanceBefore,
        balanceAfter: creditTransactions.balanceAfter,
      })
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.userId, userId),
          sql`${creditTransactions.metadata} ->> 'adminIdempotencyKey' = ${idempotencyKey}`
        )
      )
      .orderBy(desc(creditTransactions.createdAt))
      .limit(1)

    const decision = decideIdempotentRequest(recorded ?? null, amount)
    if (recorded && decision === 'replay') {
      return {
        ok: true,
        replayed: true,
        transactionId: recorded.id,
        amount: recorded.amount,
        balanceBefore: recorded.balanceBefore,
        balanceAfter: recorded.balanceAfter,
        targetEmail: account.email,
      }
    }
    if (recorded && decision === 'conflict') {
      return { ok: false, reason: 'idempotency_conflict', recordedAmount: recorded.amount }
    }

    const plan = planCreditAdjustment(account.credits, amount)
    if (!plan.ok) return { ok: false, reason: 'would_go_negative', balance: plan.balance, shortBy: plan.shortBy }

    await tx
      .update(users)
      .set({
        credits: plan.balanceAfter,
        totalCreditsEarned:
          amount > 0
            ? sql`${users.totalCreditsEarned} + ${amount}`
            : sql`GREATEST(${users.totalCreditsEarned} - ${-amount}, 0)`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))

    const [ledgerRow] = await tx
      .insert(creditTransactions)
      .values({
        userId,
        type: 'bonus',
        amount,
        balanceBefore: plan.balanceBefore,
        balanceAfter: plan.balanceAfter,
        description: `${amount > 0 ? 'Admin credit grant' : 'Admin credit removal'}: ${reason}`,
        metadata: {
          adminAdjustment: true,
          adminId,
          reason,
          adminIdempotencyKey: idempotencyKey,
          ...(input.bulkRunKey ? { bulkRunKey: input.bulkRunKey } : {}),
        },
      })
      .returning({ id: creditTransactions.id })

    return {
      ok: true,
      replayed: false,
      transactionId: ledgerRow.id,
      amount,
      balanceBefore: plan.balanceBefore,
      balanceAfter: plan.balanceAfter,
      targetEmail: account.email,
    }
  })

  if (result.ok && !result.replayed && input.audit !== false) {
    await logAdminAction(adminId, amount > 0 ? 'credit_assignment' : 'credit_removal', {
      targetUserId: userId,
      targetEmail: result.targetEmail,
      amount,
      reason,
      balanceBefore: result.balanceBefore,
      balanceAfter: result.balanceAfter,
      idempotencyKey,
    })
  }

  return result
}

export type BulkGrantOutcome = 'granted' | 'already_granted' | 'failed'

export interface BulkGrantResult {
  results: Array<{ userId: string; outcome: BulkGrantOutcome; error?: string }>
  granted: number
  alreadyGranted: number
  failed: number
}

/**
 * Grants the same amount to each account, one at a time, each under its own key made from the
 * run key and the account id. Sending the same accounts again with the same run key grants only
 * the ones not yet granted, which is what makes a bulk run safe to retry and to resume.
 *
 * Every grant is a row on that account's ledger (with `bulkRunKey` in its metadata). The audit
 * log gets one entry per call, not one per account, and none when nothing new happened.
 */
export async function bulkGrantCredits(input: {
  userIds: string[]
  amount: number
  adminId: string
  reason: string
  runKey: string
}): Promise<BulkGrantResult> {
  const results: BulkGrantResult['results'] = []

  for (const userId of input.userIds) {
    try {
      const result = await adjustUserCredits({
        userId,
        amount: input.amount,
        adminId: input.adminId,
        reason: input.reason,
        idempotencyKey: bulkGrantKey(input.runKey, userId),
        bulkRunKey: input.runKey,
        audit: false,
      })

      if (result.ok) {
        results.push({ userId, outcome: result.replayed ? 'already_granted' : 'granted' })
      } else {
        results.push({
          userId,
          outcome: 'failed',
          error:
            result.reason === 'user_not_found'
              ? 'No such account'
              : result.reason === 'idempotency_conflict'
                ? `This run already granted this account ${result.recordedAmount} credits`
                : 'The balance cannot go below zero',
        })
      }
    } catch (error) {
      console.error(`Bulk credit grant failed for user ${userId}:`, error)
      results.push({ userId, outcome: 'failed', error: 'The grant could not be saved' })
    }
  }

  const granted = results.filter((entry) => entry.outcome === 'granted').length
  const alreadyGranted = results.filter((entry) => entry.outcome === 'already_granted').length
  const failed = results.filter((entry) => entry.outcome === 'failed').length

  if (granted > 0 || failed > 0) {
    await logAdminAction(input.adminId, 'bulk_credit_assignment', {
      runKey: input.runKey,
      totalUsers: input.userIds.length,
      amount: input.amount,
      reason: input.reason,
      success: granted,
      alreadyGranted,
      failed,
      creditsGranted: granted * input.amount,
      failedUserIds: results.filter((entry) => entry.outcome === 'failed').map((entry) => entry.userId).slice(0, 50),
    })
  }

  return { results, granted, alreadyGranted, failed }
}

/**
 * @deprecated Use adjustUserCredits, which takes the caller's idempotency key. Kept for any
 * caller that still has the old signature: it applies the same ceiling and reason rules, but
 * each call is a new grant.
 */
export async function assignCreditsToUser(
  userId: string, 
  amount: number, 
  adminId: string, 
  reason: string
): Promise<boolean> {
  const checkedAmount = checkCreditAmount(amount)
  if (!checkedAmount.ok) throw new Error(checkedAmount.error)
  const checkedReason = checkCreditReason(reason)
  if (!checkedReason.ok) throw new Error(checkedReason.error)

  const result = await adjustUserCredits({
    userId,
    amount: checkedAmount.amount,
    adminId,
    reason: checkedReason.reason,
    idempotencyKey: `single:${crypto.randomUUID()}`,
  })

  if (!result.ok) {
    throw new Error(result.reason === 'user_not_found' ? 'User not found' : 'Credits could not be assigned')
  }

  return true
}

/**
 * @deprecated Use bulkGrantCredits, which takes the run key that makes a retry safe. Each call
 * of this one is a new run.
 */
export async function bulkAssignCredits(
  userIds: string[], 
  amount: number, 
  adminId: string, 
  reason: string
): Promise<{ success: number; failed: number }> {
  const checkedAmount = checkCreditAmount(amount)
  if (!checkedAmount.ok) throw new Error(checkedAmount.error)
  const checkedReason = checkCreditReason(reason)
  if (!checkedReason.ok) throw new Error(checkedReason.error)

  const result = await bulkGrantCredits({
    userIds,
    amount: checkedAmount.amount,
    adminId,
    reason: checkedReason.reason,
    runKey: `bulk:${crypto.randomUUID()}`,
  })

  return { success: result.granted, failed: result.failed }
}

export interface AdminLedgerEntry {
  id: string
  type: string
  status: string
  amount: number
  balanceBefore: number
  balanceAfter: number
  description: string
  toolUsed: string | null
  createdAt: Date
}

/**
 * One page of an account's credit ledger, newest first: every purchase, grant, removal, tool
 * charge and refund, with the balance after each. This is how "why is my balance X" is answered.
 *
 * The audit log lives in the same table as zero-credit rows on the admin's own account. They are
 * left out here; the Audit log screen shows them.
 */
export async function getUserCreditLedger(
  userId: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{
  user: { id: string; email: string; credits: number; totalCreditsEarned: number; totalCreditsUsed: number } | null
  entries: AdminLedgerEntry[]
  total: number
}> {
  const limit = Math.min(Math.max(options.limit ?? 20, 1), 100)
  const offset = Math.max(options.offset ?? 0, 0)

  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      credits: users.credits,
      totalCreditsEarned: users.totalCreditsEarned,
      totalCreditsUsed: users.totalCreditsUsed,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!user) return { user: null, entries: [], total: 0 }

  const where = and(
    eq(creditTransactions.userId, userId),
    sql`(${creditTransactions.metadata} ->> 'adminAction') is distinct from 'true'`
  )

  const [entries, totalResult] = await Promise.all([
    db
      .select({
        id: creditTransactions.id,
        type: creditTransactions.type,
        status: creditTransactions.status,
        amount: creditTransactions.amount,
        balanceBefore: creditTransactions.balanceBefore,
        balanceAfter: creditTransactions.balanceAfter,
        description: creditTransactions.description,
        toolUsed: creditTransactions.toolUsed,
        createdAt: creditTransactions.createdAt,
      })
      .from(creditTransactions)
      .where(where)
      .orderBy(desc(creditTransactions.createdAt), desc(creditTransactions.id))
      .limit(limit)
      .offset(offset),
    db.select({ count: count() }).from(creditTransactions).where(where),
  ])

  return { user, entries, total: Number(totalResult[0]?.count ?? 0) }
}

/** JSON for a log line that must never throw, whatever the details hold. */
function auditDetailsForLog(details: Record<string, unknown>): string {
  try {
    return JSON.stringify(details)
  } catch {
    return '[details could not be serialised]'
  }
}

/**
 * Log admin actions for audit trail.
 *
 * The entry is a zero-credit row on the admin's own account in credit_transactions (there is no
 * audit table). Two things stop it being written: the admin having no row in `users`, and a
 * failed insert. Neither is allowed to break the action that was just carried out, so this never
 * throws. Both write an error line starting "[admin-audit] NOT RECORDED" with the action and its
 * details, so the server log still holds what the audit log is missing.
 */
export async function logAdminAction(
  adminId: string, 
  action: string, 
  details: Record<string, unknown>
): Promise<void> {
  try {
    const [adminUser] = await db
      .select({ id: users.id, credits: users.credits })
      .from(users)
      .where(eq(users.id, adminId))
      .limit(1)

    if (!adminUser) {
      console.error(
        `[admin-audit] NOT RECORDED: admin ${adminId} has no row in the users table, so "${action}" has no audit log entry. Details: ${auditDetailsForLog(details)}`
      )
      return
    }

    await createCreditTransaction({
      userId: adminId,
      type: 'bonus',
      amount: 0,
      balanceBefore: adminUser.credits,
      balanceAfter: adminUser.credits,
      description: `Admin action: ${action}`,
      metadata: { adminAction: true, action, details, timestamp: new Date() }
    })
  } catch (error) {
    console.error(
      `[admin-audit] NOT RECORDED: the audit log entry for "${action}" by admin ${adminId} could not be written. Details: ${auditDetailsForLog(details)}`,
      error
    )
  }
}

/**
 * Whether logAdminAction can write for this admin: it needs the admin's own row in `users`.
 * The Audit log screen warns when it cannot, and the campaign sender refuses to start, because
 * the audit log is its record of what has already been sent.
 */
export async function canRecordAdminActions(adminId: string): Promise<boolean> {
  const [adminUser] = await db.select({ id: users.id }).from(users).where(eq(users.id, adminId)).limit(1)
  return Boolean(adminUser)
}

/** The audit log is the rows of credit_transactions that logAdminAction wrote. */
const isAuditRow = sql`${creditTransactions.metadata} ->> 'adminAction' = 'true'`

type AuditRow = {
  id: string
  userId: string
  metadata: unknown
  createdAt: Date
  adminEmail: string | null
}

function toAuditLogEntry(row: AuditRow): AdminAuditLog {
  const metadata = row.metadata as { action?: string; details?: Record<string, unknown> } | null
  const details: Record<string, unknown> =
    metadata?.details && typeof metadata.details === 'object' ? metadata.details : {}
  const targetUserId = typeof details.targetUserId === 'string' ? details.targetUserId : undefined

  return {
    id: row.id,
    adminId: row.userId,
    adminEmail: row.adminEmail || '',
    action: metadata?.action || 'unknown',
    targetUserId,
    details,
    timestamp: row.createdAt,
  }
}

export interface AdminAuditLogQuery {
  limit?: number
  offset?: number
  /** Exact action name, for example "credit_assignment". */
  action?: string
  /** Entries at or after this moment. */
  from?: Date
  /** Entries before this moment. */
  before?: Date
}

export const AUDIT_LOG_PAGE_MAX = 200

function auditLogConditions(query: AdminAuditLogQuery) {
  const conditions = [isAuditRow]
  if (query.action) conditions.push(sql`${creditTransactions.metadata} ->> 'action' = ${query.action}`)
  if (query.from) conditions.push(gte(creditTransactions.createdAt, query.from))
  if (query.before) conditions.push(lt(creditTransactions.createdAt, query.before))
  return and(...conditions)
}

/**
 * One page of the audit log, newest first, filtered on the server by action and date, with the
 * number of entries that match. Each entry that names an account also carries that account's
 * current email.
 */
export async function getAdminAuditLog(
  query: AdminAuditLogQuery = {}
): Promise<{ actions: AdminAuditLog[]; total: number }> {
  const limit = Math.min(Math.max(query.limit ?? 50, 1), AUDIT_LOG_PAGE_MAX)
  const offset = Math.max(query.offset ?? 0, 0)
  const where = auditLogConditions(query)

  const [rows, totalResult] = await Promise.all([
    db
      .select({
        id: creditTransactions.id,
        userId: creditTransactions.userId,
        metadata: creditTransactions.metadata,
        createdAt: creditTransactions.createdAt,
        adminEmail: users.email,
      })
      .from(creditTransactions)
      .leftJoin(users, eq(creditTransactions.userId, users.id))
      .where(where)
      .orderBy(desc(creditTransactions.createdAt), desc(creditTransactions.id))
      .limit(limit)
      .offset(offset),
    db.select({ count: count() }).from(creditTransactions).where(where),
  ])

  const actions = rows.map(toAuditLogEntry)

  const targetIds = [...new Set(actions.map((entry) => entry.targetUserId).filter((id): id is string => Boolean(id)))]
  if (targetIds.length > 0) {
    const targets = await db.select({ id: users.id, email: users.email }).from(users).where(inArray(users.id, targetIds))
    const emailById = new Map(targets.map((target) => [target.id, target.email]))
    for (const entry of actions) {
      const email = entry.targetUserId ? emailById.get(entry.targetUserId) : undefined
      if (email) entry.targetEmail = email
    }
  }

  return { actions, total: Number(totalResult[0]?.count ?? 0) }
}

/** Every action name in the audit log with how many entries it has, most frequent first. */
export async function getAdminAuditActionTypes(): Promise<Array<{ action: string; count: number }>> {
  const rows = await db
    .select({
      action: sql<string | null>`${creditTransactions.metadata} ->> 'action'`,
      total: count(),
    })
    .from(creditTransactions)
    .where(isAuditRow)
    .groupBy(sql`${creditTransactions.metadata} ->> 'action'`)
    .orderBy(desc(count()))

  return rows.map((row) => ({ action: row.action || 'unknown', count: Number(row.total) || 0 }))
}

/**
 * Audit log entries whose details hold `value` under `key`, oldest first. The campaign sender
 * reads its own batch entries this way (key "campaignId") to see how far a campaign has got.
 */
export async function getAdminActionsByDetail(
  key: string,
  value: string,
  limit: number = 500
): Promise<Array<{ id: string; action: string; details: Record<string, unknown>; timestamp: Date }>> {
  const rows = await db
    .select({
      id: creditTransactions.id,
      metadata: creditTransactions.metadata,
      createdAt: creditTransactions.createdAt,
    })
    .from(creditTransactions)
    .where(and(isAuditRow, sql`${creditTransactions.metadata} -> 'details' ->> ${key}::text = ${value}::text`))
    .orderBy(asc(creditTransactions.createdAt), asc(creditTransactions.id))
    .limit(Math.min(Math.max(limit, 1), 2000))

  return rows.map((row) => {
    const metadata = row.metadata as { action?: string; details?: Record<string, unknown> } | null
    const details: Record<string, unknown> =
      metadata?.details && typeof metadata.details === 'object' ? metadata.details : {}
    return {
      id: row.id,
      action: metadata?.action || 'unknown',
      details,
      timestamp: row.createdAt,
    }
  })
}

/**
 * Get user details by ID
 */
export async function getUserDetails(userId: string): Promise<AdminUser | null> {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      profileImageUrl: users.profileImageUrl,
      credits: users.credits,
      totalCreditsEarned: users.totalCreditsEarned,
      totalCreditsUsed: users.totalCreditsUsed,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      totalToolUsage: sql<number>`COALESCE(COUNT(DISTINCT ${toolUsage.id}), 0)`,
      totalAudits: sql<number>`COALESCE(COUNT(DISTINCT ${urlAccessibilityAudits.id}), 0)`,
      mostUsedTool: sql<string>`
        (SELECT tool FROM ${toolUsage} 
         WHERE ${toolUsage.userId} = ${users.id} 
         GROUP BY tool 
         ORDER BY COUNT(*) DESC 
         LIMIT 1)
      `
    })
    .from(users)
    .leftJoin(toolUsage, eq(users.id, toolUsage.userId))
    .leftJoin(urlAccessibilityAudits, eq(users.id, urlAccessibilityAudits.userId))
    .where(eq(users.id, userId))
    .groupBy(users.id)
    .limit(1)

  return user as AdminUser | null
} 
