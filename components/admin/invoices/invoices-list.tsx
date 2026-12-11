"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { Download, Plus, Settings2 } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { cn } from "@/lib/utils"
import { displayStatus, formatAmount, formatDay, round2, todayIso, type DisplayStatus, type Invoice } from "@/lib/invoices/model"
import { Notice, StatusBadge, btn, card, input, primary, ring } from "./ui"

type Filter = "all" | "draft" | "open" | "paid" | "void"
const FILTERS: Array<{ id: Filter; label: string; match: (s: DisplayStatus) => boolean }> = [
  { id: "all", label: "All", match: () => true },
  { id: "draft", label: "Drafts", match: (s) => s === "draft" },
  { id: "open", label: "Outstanding", match: (s) => s === "sent" || s === "partial" || s === "overdue" },
  { id: "paid", label: "Paid", match: (s) => s === "paid" },
  { id: "void", label: "Void", match: (s) => s === "void" },
]

/** Sums per currency, shown as "$7,500.00 · €200.00". */
function sumByCurrency(rows: Invoice[], pick: (i: Invoice) => number) {
  const m = new Map<string, number>()
  for (const r of rows) m.set(r.currency, round2((m.get(r.currency) ?? 0) + pick(r)))
  const parts = [...m.entries()].filter(([, v]) => v > 0).map(([c, v]) => formatAmount(v, c))
  return parts.length ? parts.join(" · ") : formatAmount(0, rows[0]?.currency ?? "USD")
}

export function InvoicesList() {
  const [rows, setRows] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState("")
  const [filter, setFilter] = useState<Filter>("all")
  const [q, setQ] = useState("")

  useEffect(() => {
    fetch("/api/admin/invoices", { cache: "no-store" })
      .then(async (r) => ({ ok: r.ok, data: await r.json().catch(() => ({})) }))
      .then(({ ok, data }) => (ok ? setRows(data.invoices) : setErr(data.error || "Could not load invoices")))
      .catch(() => setErr("Could not load invoices"))
      .finally(() => setLoading(false))
  }, [])

  const today = todayIso()
  const withStatus = useMemo(() => rows.map((r) => ({ ...r, shown: displayStatus(r, today) })), [rows, today])
  const year = today.slice(0, 4)
  const open = withStatus.filter((r) => ["sent", "partial", "overdue"].includes(r.shown))
  const overdue = withStatus.filter((r) => r.shown === "overdue")
  const paidThisYear = withStatus.filter((r) => r.status !== "void" && r.payments.some((p) => p.date.startsWith(year)))
  const stats = [
    { label: "Outstanding", value: sumByCurrency(open, (i) => i.total - i.amountPaid), note: `${open.length} invoice${open.length === 1 ? "" : "s"}` },
    { label: "Overdue", value: sumByCurrency(overdue, (i) => i.total - i.amountPaid), note: `${overdue.length} past due`, alert: overdue.length > 0 },
    {
      label: `Received in ${year}`,
      value: sumByCurrency(paidThisYear, (i) => i.payments.filter((p) => p.date.startsWith(year)).reduce((a, p) => a + p.amount, 0)),
      note: `${paidThisYear.length} invoice${paidThisYear.length === 1 ? "" : "s"}`,
    },
    { label: "Drafts", value: String(withStatus.filter((r) => r.shown === "draft").length), note: "not sent yet" },
  ]

  const f = FILTERS.find((x) => x.id === filter)!
  const needle = q.trim().toLowerCase()
  const shown = withStatus.filter((r) => f.match(r.shown) && (!needle || `${r.number} ${r.client.name} ${r.client.attn} ${r.period}`.toLowerCase().includes(needle)))

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="People and revenue"
        title="Invoices"
        description="Create invoices, download them as PDF and keep track of what has been paid."
        actions={
          <>
            <Link href="/admin/invoices/settings" className={btn}>
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Settings
            </Link>
            <Link href="/admin/invoices/new" className={primary}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New invoice
            </Link>
          </>
        }
      />

      <Notice kind="error">{err}</Notice>

      <section aria-label="Summary">
        <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className={cn(card, "p-4")}>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{s.label}</dt>
              <dd className={cn("mt-1 text-xl font-semibold tabular-nums text-slate-950 dark:text-white", s.alert && "text-red-700 dark:text-red-300")}>{loading ? "…" : s.value}</dd>
              <dd className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{loading ? "" : s.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="inv-list" className="space-y-3">
        <h2 id="inv-list" className="sr-only">Invoice list</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Show" className="inline-flex flex-wrap gap-1 rounded-md bg-slate-100 p-1 dark:bg-slate-900">
            {FILTERS.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-pressed={filter === x.id}
                onClick={() => setFilter(x.id)}
                className={cn(
                  "min-h-[34px] rounded px-3 text-sm font-medium",
                  ring,
                  filter === x.id ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white" : "text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white",
                )}
              >
                {x.label}
              </button>
            ))}
          </div>
          <label className="sm:w-72">
            <span className="sr-only">Search invoices</span>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search number or client" className={cn(input, "mt-0")} />
          </label>
        </div>

        <div role="region" aria-labelledby="inv-cap" tabIndex={0} className={cn(card, "overflow-x-auto", ring)}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption id="inv-cap" className="sr-only">
              {loading ? "Loading invoices" : `${f.label} invoices, ${shown.length}`}
            </caption>
            <thead className="border-b border-slate-200 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <tr>
                {["Invoice", "Client", "Issued", "Due", "Amount", "Balance", "Status"].map((h) => (
                  <th key={h} scope="col" className={cn("px-4 py-3 font-medium", (h === "Amount" || h === "Balance") && "text-right")}>
                    {h}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  <span className="sr-only">Download</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800 dark:divide-slate-900 dark:text-slate-200">
              {shown.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/invoices/${r.id}`} className={cn("font-medium text-slate-950 underline-offset-4 hover:underline dark:text-white", ring)}>
                      {r.number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className="block font-medium">{r.client.name}</span>
                    {r.period ? <span className="block text-xs text-slate-600 dark:text-slate-400">{r.period}</span> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDay(r.issuedOn)}</td>
                  <td className={cn("whitespace-nowrap px-4 py-3", r.shown === "overdue" && "font-medium text-red-700 dark:text-red-300")}>{formatDay(r.dueOn)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatAmount(r.total, r.currency)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{r.status === "void" ? "–" : formatAmount(round2(r.total - r.amountPaid), r.currency)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.shown} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <a href={`/api/admin/invoices/${r.id}/pdf`} className={cn(btn, "min-h-[34px] px-2.5")} aria-label={`Download ${r.number} as PDF`}>
                      <Download className="h-4 w-4" aria-hidden="true" />
                      PDF
                    </a>
                  </td>
                </tr>
              ))}
              {!loading && !shown.length ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-600 dark:text-slate-400">
                    {rows.length ? "No invoices match." : (
                      <>
                        No invoices yet.{" "}
                        <Link href="/admin/invoices/new" className="font-medium text-slate-950 underline underline-offset-4 dark:text-white">
                          Create the first one
                        </Link>
                      </>
                    )}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
