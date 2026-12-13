import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import { formatDistanceToNowStrict } from "date-fns"
import { ArrowRight, Award, Bot, CheckCircle2, CircleDollarSign, Clock3, Inbox, Send, Webhook, Wrench } from "lucide-react"
import { requireAdmin } from "@/lib/admin-auth"
import {
  CERTIFICATE_WINDOW_DAYS,
  ORDER_WINDOW_DAYS,
  TOOL_MIN_RUNS,
  TOOL_MIN_SUCCESS_RATE,
  getTodayData,
  type ToolFailure,
} from "@/lib/admin/dashboard"
import { REPORT_TIME_ZONE, REPORT_TIME_ZONE_LABEL } from "@/lib/assistant/admin-stats"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { DashboardRefreshButton } from "@/components/admin/dashboard-refresh-button"
import { cn } from "@/lib/utils"

export const metadata = {
  title: "Admin Dashboard",
  description: "What is waiting today: leads, orders, payment webhooks, tool failures and certificates",
  robots: { index: false, follow: false },
}

// The dashboard answers one question: what needs the owner today. Each queue links to the screen
// that handles it and shows a count and the age of its oldest item. A queue with nothing in it
// moves to the short "Nothing waiting" list; a queue whose query failed says so and leaves the
// rest of the page standing. The queries live in lib/admin/dashboard.ts.
//
// The shell (sidebar, top bar, main landmark) comes from app/admin/layout.tsx.

const TOOL_WORDS: Record<string, string> = { url: "URL", pdf: "PDF", json: "JSON", base64: "Base64" }

function formatToolName(tool: string) {
  const words = tool.split("_").map((word) => TOOL_WORDS[word] ?? word)
  const name = words.join(" ")
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** "3 days", "2 hours": the gap between now and a moment, past or future. */
const span = (date: Date) => formatDistanceToNowStrict(date)

const countOf = (value: number, one: string, many: string) => `${value.toLocaleString("en-GB")} ${value === 1 ? one : many}`

/** One currency's total. Minor units become major units by that currency's own number of decimals. */
function formatMoney(amountMinor: number, currency: string) {
  try {
    const format = new Intl.NumberFormat("en-GB", { style: "currency", currency, currencyDisplay: "code" })
    const decimals = format.resolvedOptions().maximumFractionDigits ?? 2
    return format.format(amountMinor / 10 ** decimals)
  } catch {
    return `${amountMinor.toLocaleString("en-GB")} ${currency} (minor units)`
  }
}

const formatDay = (date: Date) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: REPORT_TIME_ZONE, day: "numeric", month: "long", year: "numeric" }).format(date)

const mutedText = "text-slate-600 dark:text-slate-400"
const inlineLink =
  "inline-block rounded-sm py-0.5 font-medium text-slate-950 underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-white dark:focus-visible:outline-teal-300"

type QueueCardProps = {
  icon: LucideIcon
  /** Something broke, as opposed to something waiting for a reply. */
  problem?: boolean
  count: number
  /** The count stopped at the query's row cap, so the real number may be higher. */
  capped?: boolean
  /** Reads on from the count: "inbound leads not answered". */
  title: string
  href: string
  /** One line about age, such as "Oldest has waited 3 days." */
  age?: string | null
  children?: ReactNode
}

function QueueCard({ icon: Icon, problem = false, count, capped = false, title, href, age, children }: QueueCardProps) {
  return (
    <li className="rounded-md border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex gap-4">
        <span
          className={cn(
            "mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
            problem
              ? "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300"
              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold leading-6">
            <Link
              href={href}
              className="inline-flex flex-wrap items-baseline gap-x-2 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-300"
            >
              <span className="text-2xl leading-8 tabular-nums">
                {count.toLocaleString("en-GB")}
                {capped ? "+" : null}
              </span>
              {/* A real space, so the link reads "2 inbound leads" and not "2inbound leads". The gap is only visual. */}
              {" "}
              <span className="underline decoration-1 underline-offset-4">{title}</span>
              <ArrowRight className="h-4 w-4 shrink-0 self-center" aria-hidden="true" />
            </Link>
          </h3>
          {age ? <p className={cn("mt-1 text-sm", mutedText)}>{age}</p> : null}
          {children}
        </div>
      </div>
    </li>
  )
}

type UnloadedQueue = { key: string; title: string; message: string; href: string; linkLabel: string }

function toolLine(tool: ToolFailure) {
  return `${tool.failures.toLocaleString("en-GB")} of ${countOf(tool.runs, "run", "runs")} failed`
}

export default async function AdminDashboardPage() {
  await requireAdmin()

  const data = await getTodayData()

  const waiting: ReactNode[] = []
  const clear: string[] = []
  const unloaded: UnloadedQueue[] = []
  const couldNotLoad = "Could not load. The rest of this page is not affected."

  // ── Prospects: inbound leads, ready to send, sent with no reply ──
  if (!data.prospects.ok) {
    unloaded.push({ key: "prospects", title: "Inbound leads and prospects", message: couldNotLoad, href: "/admin/prospects", linkLabel: "Open Prospects" })
  } else {
    const queue = data.prospects.data

    if (queue.inboundWaiting > 0) {
      waiting.push(
        <QueueCard
          key="inbound"
          icon={Inbox}
          count={queue.inboundWaiting}
          title={queue.inboundWaiting === 1 ? "inbound lead not answered" : "inbound leads not answered"}
          href="/admin/prospects?view=inbound-open"
          age={queue.inboundOldest ? `Oldest has waited ${span(queue.inboundOldest)}.` : null}
        >
          {data.inboundRecent.ok ? (
            <ul className="mt-3 space-y-1.5 text-sm">
              {data.inboundRecent.data.map((lead) => (
                <li key={lead.id} className="[overflow-wrap:anywhere]">
                  <Link href={`/admin/prospects/${lead.id}`} className={inlineLink}>{lead.company}</Link>
                  <span className={mutedText}>
                    {lead.emailAddress && lead.emailAddress !== lead.company ? `, ${lead.emailAddress}` : ""}, arrived {span(lead.createdAt)} ago
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cn("mt-3 text-sm", mutedText)}>The newest names could not load.</p>
          )}
        </QueueCard>,
      )
    } else {
      clear.push("No inbound leads waiting")
    }

    const sentThisWeek = `${queue.sentLast7Days === 0 ? "None" : queue.sentLast7Days.toLocaleString("en-GB")} sent in the last 7 days`
    if (queue.readyToSend > 0) {
      waiting.push(
        <QueueCard
          key="ready"
          icon={Send}
          count={queue.readyToSend}
          title={queue.readyToSend === 1 ? "prospect ready to send" : "prospects ready to send"}
          href="/admin/prospects?view=ready"
          age={`${sentThisWeek}.${queue.readyOldest ? ` Oldest has been ready for ${span(queue.readyOldest)}.` : ""}`}
        />,
      )
    } else {
      clear.push(`No prospects ready to send (${sentThisWeek.charAt(0).toLowerCase()}${sentThisWeek.slice(1)})`)
    }

    if (queue.awaitingReply > 0) {
      waiting.push(
        <QueueCard
          key="awaiting"
          icon={Clock3}
          count={queue.awaitingReply}
          title="sent, no reply after 7 days"
          href="/admin/prospects?view=follow-up"
          age={queue.awaitingOldest ? `Oldest was sent ${span(queue.awaitingOldest)} ago.` : null}
        />,
      )
    } else {
      clear.push("No sent email has gone 7 days without a reply recorded")
    }
  }

  // ── Orders that need a decision ──
  if (!data.orders.ok) {
    unloaded.push({ key: "orders", title: "Orders that need a decision", message: couldNotLoad, href: "/admin/billing", linkLabel: "Open Billing" })
  } else if (data.orders.data.total > 0) {
    const orders = data.orders.data
    waiting.push(
      <QueueCard
        key="orders"
        icon={CircleDollarSign}
        problem
        count={orders.total}
        title={orders.total === 1 ? "order needs a decision" : "orders need a decision"}
        href="/admin/billing"
        age={orders.oldest ? `Oldest has waited ${span(orders.oldest)}.` : null}
      >
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
          {orders.paymentMismatch > 0 ? (
            <li>{countOf(orders.paymentMismatch, "Dodo payment", "Dodo payments")} did not match the order, so nothing was fulfilled</li>
          ) : null}
          {orders.stuckPending > 0 ? (
            <li>{orders.stuckPending.toLocaleString("en-GB")} still pending more than a day after checkout started (last {ORDER_WINDOW_DAYS} days)</li>
          ) : null}
          {orders.actionRequired > 0 ? <li>{orders.actionRequired.toLocaleString("en-GB")} marked action required</li> : null}
        </ul>
      </QueueCard>,
    )
  } else {
    clear.push("No orders need a decision")
  }

  // ── Payment webhooks, active provider only ──
  if (!data.webhooks.ok) {
    unloaded.push({ key: "webhooks", title: "Payment webhook problems", message: couldNotLoad, href: "/admin/billing", linkLabel: "Open Billing" })
  } else if (!data.webhooks.data.checked) {
    unloaded.push({
      key: "webhooks",
      title: "Payment webhooks not checked",
      message: `The active payment provider is ${data.webhooks.data.provider}. This check reads Dodo webhook events only.`,
      href: "/admin/billing",
      linkLabel: "Open Billing",
    })
  } else {
    const hooks = data.webhooks.data
    const total = hooks.failed + hooks.stuck + hooks.rejectedSignatures
    if (total > 0) {
      const parts = [
        hooks.failed > 0 ? `${hooks.failed.toLocaleString("en-GB")} failed` : null,
        hooks.stuck > 0 ? `${hooks.stuck.toLocaleString("en-GB")} stuck in processing` : null,
        hooks.rejectedSignatures > 0 ? `${hooks.rejectedSignatures.toLocaleString("en-GB")} rejected for a bad signature` : null,
      ].filter(Boolean)
      waiting.push(
        <QueueCard
          key="webhooks"
          icon={Webhook}
          problem
          count={total}
          capped={hooks.capped}
          title={total === 1 ? "Dodo webhook problem in the last 24 hours" : "Dodo webhook problems in the last 24 hours"}
          href="/admin/billing"
          age={hooks.oldest ? `Oldest was ${span(hooks.oldest)} ago.` : null}
        >
          <p className="mt-3 text-sm">{parts.join(", ")}.</p>
          {hooks.latest ? (
            <p className={cn("mt-1 text-sm [overflow-wrap:anywhere]", mutedText)}>
              Latest: {hooks.latest.eventType}, {hooks.latest.kind === "failed" ? "failed" : "stuck"} {span(hooks.latest.at)} ago
              {hooks.latest.message ? `. ${hooks.latest.message}` : "."}
            </p>
          ) : null}
        </QueueCard>,
      )
    } else {
      clear.push("No Dodo webhook problems in the last 24 hours")
    }
  }

  // ── Tool failures ──
  const successFloor = `${Math.round(TOOL_MIN_SUCCESS_RATE * 100)}%`
  if (!data.tools.ok) {
    unloaded.push({ key: "tools", title: "Tool failures", message: couldNotLoad, href: "/admin/tools", linkLabel: "Open Tools" })
  } else {
    const { flagged, notFlagged } = data.tools.data
    const others = notFlagged.map((tool) => `${formatToolName(tool.tool)} (${toolLine(tool)})`).join(", ")
    if (flagged.length > 0) {
      waiting.push(
        <QueueCard
          key="tools"
          icon={Wrench}
          problem
          count={flagged.length}
          title={flagged.length === 1 ? "tool failing in the last 7 days" : "tools failing in the last 7 days"}
          href="/admin/tools"
          age={`Signed-in runs only. Flagged at ${TOOL_MIN_RUNS} or more runs with under ${successFloor} success.`}
        >
          <ul className="mt-3 space-y-2 text-sm">
            {flagged.map((tool) => (
              <li key={tool.tool} className="[overflow-wrap:anywhere]">
                <span className="font-medium">{formatToolName(tool.tool)}:</span> {toolLine(tool)}
                {tool.latestAt ? `, latest ${span(tool.latestAt)} ago` : ""}.{" "}
                {tool.latestError ? <span className={cn("block", mutedText)}>Latest error: {tool.latestError}</span> : null}
              </li>
            ))}
          </ul>
          {others ? <p className={cn("mt-3 text-sm [overflow-wrap:anywhere]", mutedText)}>Not flagged: {others}.</p> : null}
        </QueueCard>,
      )
    } else {
      clear.push(others ? `No tool is failing. Had a failed run but not flagged: ${others}` : "No tool had a failed signed-in run in the last 7 days")
    }
  }

  // ── Assistant leads ──
  if (!data.assistantLeads.ok) {
    unloaded.push({ key: "assistant", title: "Assistant leads", message: couldNotLoad, href: "/admin/assistant?range=90", linkLabel: "Open Assistant" })
  } else if (data.assistantLeads.data.waiting > 0) {
    const leads = data.assistantLeads.data
    waiting.push(
      <QueueCard
        key="assistant"
        icon={Bot}
        count={leads.waiting}
        capped={leads.capped}
        title={leads.waiting === 1 ? "assistant lead without a reply" : "assistant leads without a reply"}
        href="/admin/assistant?range=90"
        age={leads.oldest ? `Oldest has waited ${span(leads.oldest)}.` : null}
      >
        <ul className="mt-3 space-y-1.5 text-sm">
          {leads.recent.map((lead) => (
            <li key={lead.id} className="[overflow-wrap:anywhere]">
              <Link href={`/admin/assistant?range=90&conversation=${encodeURIComponent(lead.conversationId)}`} className={inlineLink}>
                {lead.name}
              </Link>
              <span className={mutedText}>
                {lead.organisation ? `, ${lead.organisation}` : ""}, {span(lead.createdAt)} ago
              </span>
            </li>
          ))}
        </ul>
        {leads.notEmailed > 0 ? (
          <p className="mt-3 text-sm">
            {leads.notEmailed === 1 ? "1 of these was" : `${leads.notEmailed.toLocaleString("en-GB")} of these were`} never emailed to you: the notification was not accepted.
          </p>
        ) : null}
        <p className={cn("mt-3 text-sm", mutedText)}>
          A lead leaves this list when its prospect is emailed from Prospects or its status changes.
        </p>
      </QueueCard>,
    )
  } else {
    clear.push("No assistant leads waiting for a reply")
  }

  // ── Certificates ──
  if (!data.certificates.ok) {
    unloaded.push({ key: "certificates", title: "Certificates about to expire", message: couldNotLoad, href: "/admin/certificates", linkLabel: "Open Certificates" })
  } else if (data.certificates.data.total > 0) {
    const certificates = data.certificates.data
    const soonest = certificates.next[0]
    waiting.push(
      <QueueCard
        key="certificates"
        icon={Award}
        count={certificates.total}
        capped={certificates.capped}
        title={`${certificates.total === 1 ? "certificate expires" : "certificates expire"} in the next ${CERTIFICATE_WINDOW_DAYS} days`}
        href="/admin/certificates"
        age={soonest ? `Next expires in ${span(soonest.expiresAt)}.` : null}
      >
        <ul className="mt-3 space-y-1.5 text-sm">
          {certificates.next.map((certificate) => (
            <li key={certificate.code} className="[overflow-wrap:anywhere]">
              <span className="font-medium">{certificate.recipientName}</span>
              <span className={mutedText}>, {certificate.courseSlug}, expires {formatDay(certificate.expiresAt)}</span>
            </li>
          ))}
        </ul>
      </QueueCard>,
    )
  } else {
    clear.push(`No certificates expire in the next ${CERTIFICATE_WINDOW_DAYS} days`)
  }

  const paid = data.paidThisMonth.ok ? data.paidThisMonth.data : null
  const paidOrders = paid ? paid.reduce((total, row) => total + row.orders, 0) : null
  const scans = data.scansThisMonth.ok ? data.scansThisMonth.data : null
  const checkedAt = new Intl.DateTimeFormat("en-GB", {
    timeZone: REPORT_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data.generatedAt)
  const cell = "bg-white p-5 dark:bg-slate-900"
  const cellLabel = cn("text-sm", mutedText)
  const cellValue = "mt-2 text-xl font-semibold tabular-nums"

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Today"
        title="Admin dashboard"
        description="What is waiting on you, with the age of the oldest item. Each line opens the screen that handles it."
        actions={<DashboardRefreshButton />}
      />

      <section aria-labelledby="waiting-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="waiting-heading" className="text-xl font-semibold">Needs you today</h2>
          <p className={cn("text-sm", mutedText)}>Checked {checkedAt}, {REPORT_TIME_ZONE_LABEL}.</p>
        </div>

        {waiting.length > 0 || unloaded.length > 0 ? (
          <ul className="mt-4 grid gap-4 xl:grid-cols-2">
            {waiting}
            {unloaded.map((queue) => (
              <li key={queue.key} className="rounded-md border border-amber-300 bg-amber-50 p-5 dark:border-amber-700 dark:bg-amber-950/30">
                <h3 className="text-base font-semibold">{queue.title}</h3>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                  {queue.message} <Link href={queue.href} className={inlineLink}>{queue.linkLabel}</Link>
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-md border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900">
            Nothing is waiting on you.
          </p>
        )}

        <p className={cn("mt-4 text-sm", mutedText)}>
          {data.accounts.ok
            ? data.accounts.data.last7Days === 0
              ? "No new accounts in the last 7 days."
              : `${countOf(data.accounts.data.last7Days, "new account", "new accounts")} in the last 7 days.`
            : "New accounts in the last 7 days could not load."}{" "}
          <Link href="/admin/users" className={inlineLink}>Open Users</Link>
        </p>
      </section>

      {clear.length > 0 ? (
        <section aria-labelledby="clear-heading">
          <h2 id="clear-heading" className="text-base font-semibold">Nothing waiting</h2>
          <ul className="mt-3 grid gap-x-8 gap-y-2 text-sm text-slate-700 dark:text-slate-300 md:grid-cols-2">
            {clear.map((line) => (
              <li key={line} className="flex gap-2 [overflow-wrap:anywhere]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="month-heading">
        <h2 id="month-heading" className="text-base font-semibold">
          This month <span className={cn("font-normal", mutedText)}>({data.monthLabel}, {REPORT_TIME_ZONE_LABEL})</span>
        </h2>
        <dl className="mt-3 grid gap-px overflow-hidden rounded-md border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 sm:grid-cols-2 xl:grid-cols-4">
          <div className={cell}>
            <dt className={cellLabel}>Paid orders</dt>
            <dd className={cellValue}>{paidOrders === null ? "Could not load" : paidOrders.toLocaleString("en-GB")}</dd>
          </div>
          <div className={cell}>
            <dt className={cellLabel}>Revenue, per currency</dt>
            {paid === null ? (
              <dd className={cellValue}>Could not load</dd>
            ) : paid.length === 0 ? (
              <dd className={cellValue}>None yet</dd>
            ) : (
              paid.map((row) => (
                <dd key={row.currency} className={cellValue}>
                  {formatMoney(row.amountMinor, row.currency)}{" "}
                  <span className={cn("text-sm font-normal", mutedText)}>from {countOf(row.orders, "order", "orders")}</span>
                </dd>
              ))
            )}
          </div>
          <div className={cell}>
            <dt className={cellLabel}>New accounts</dt>
            <dd className={cellValue}>{data.accounts.ok ? data.accounts.data.thisMonth.toLocaleString("en-GB") : "Could not load"}</dd>
          </div>
          <div className={cell}>
            <dt className={cellLabel}>URL scans run</dt>
            <dd className={cellValue}>{scans ? (scans.signedIn + scans.free).toLocaleString("en-GB") : "Could not load"}</dd>
            {scans ? (
              <dd className={cn("mt-1 text-sm", mutedText)}>
                {scans.signedIn.toLocaleString("en-GB")} signed in, {scans.free.toLocaleString("en-GB")} free
              </dd>
            ) : null}
          </div>
        </dl>
      </section>
    </div>
  )
}
