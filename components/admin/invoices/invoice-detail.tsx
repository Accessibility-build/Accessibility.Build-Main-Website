"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, Copy, Download, Pencil, Send, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { displayStatus, formatAmount, formatDay, round2, todayIso, type Invoice } from "@/lib/invoices/model"
import { InvoicePaper, Notice, StatusBadge, btn, card, dangerBtn, input, labelCls, primary, ring, sectionTitle } from "./ui"

type DialogKind = "payment" | "void" | "delete" | "remove-payment"
type RecordedPayment = Invoice["payments"][number]

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

export function InvoiceDetail({ id }: { id: string }) {
  const router = useRouter()
  const [inv, setInv] = useState<Invoice | null>(null)
  const [html, setHtml] = useState("")
  const [err, setErr] = useState("")
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)
  const [dialog, setDialog] = useState<DialogKind | null>(null)
  const [dialogErr, setDialogErr] = useState("")
  const [pay, setPay] = useState({ amount: "", date: todayIso(), method: "Bank transfer", reference: "", note: "" })
  const [reason, setReason] = useState("")
  // The payment the remove-payment dialog is about. Kept apart from the list so the dialog
  // states exactly the payment that was chosen, even if the list reloads meanwhile.
  const [paymentToRemove, setPaymentToRemove] = useState<RecordedPayment | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const focusAfterClose = useRef<HTMLElement | null>(null)
  const paymentsHeadingRef = useRef<HTMLHeadingElement>(null)

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/invoices/${id}`, { cache: "no-store" })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setErr(data.error || "Could not load the invoice")
    setInv(data.invoice)
    const doc = await fetch(`/api/admin/invoices/${id}/pdf?format=html`, { cache: "no-store" })
    if (doc.ok) setHtml(await doc.text())
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function act(body: Record<string, unknown>, done: string) {
    setErr("")
    setMsg("")
    setBusy(true)
    const res = await fetch(`/api/admin/invoices/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    setBusy(false)
    if (!res.ok) return { error: data.error || "That did not work" }
    if (body.action === "duplicate") {
      router.push(`/admin/invoices/${data.invoice.id}/edit`)
      return {}
    }
    setMsg(done)
    await load()
    return {}
  }

  function open(kind: DialogKind, trigger: HTMLElement, payment?: RecordedPayment) {
    returnFocus.current = trigger
    setDialog(kind)
    setDialogErr("")
    setReason("")
    setPaymentToRemove(kind === "remove-payment" ? (payment ?? null) : null)
    if (kind === "payment" && inv) setPay({ amount: String(round2(inv.total - inv.amountPaid)), date: todayIso(), method: "Bank transfer", reference: "", note: "" })
    requestAnimationFrame(() => dialogRef.current?.showModal())
  }

  async function submitDialog(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setDialogErr("")
    let result: { error?: string } = {}
    if (dialog === "payment") result = await act({ action: "payment", payment: pay }, "Payment recorded.")
    if (dialog === "void") result = await act({ action: "void", reason }, "Invoice voided.")
    if (dialog === "remove-payment" && paymentToRemove && inv) {
      result = await act(
        { action: "remove-payment", paymentId: paymentToRemove.id },
        `Payment of ${formatAmount(paymentToRemove.amount, inv.currency)} received ${formatDay(paymentToRemove.date)} removed.`
      )
      // Its Remove button is gone once the list reloads, so focus goes to the Payments heading.
      if (!result.error) focusAfterClose.current = paymentsHeadingRef.current
    }
    if (dialog === "delete") {
      const res = await fetch(`/api/admin/invoices/${id}`, { method: "DELETE" })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) result = { error: data.error || "Could not delete the draft" }
      else {
        router.push("/admin/invoices")
        return
      }
    }
    if (result.error) return setDialogErr(result.error)
    dialogRef.current?.close()
  }

  if (!inv) {
    return (
      <div className="space-y-4">
        <Notice kind="error">{err}</Notice>
        {!err ? <p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p> : null}
      </div>
    )
  }

  const shown = displayStatus(inv)
  const balance = round2(inv.total - inv.amountPaid)
  const canEdit = inv.status === "draft" || inv.status === "sent"
  const canPay = inv.status === "sent"
  const dialogTitle =
    dialog === "payment"
      ? "Record a payment"
      : dialog === "void"
        ? `Void ${inv.number}`
        : dialog === "remove-payment"
          ? paymentToRemove
            ? `Remove the payment of ${formatAmount(paymentToRemove.amount, inv.currency)}?`
            : "Remove a payment?"
          : `Delete draft ${inv.number}`
  const receivedAfterRemoval = paymentToRemove ? round2(inv.amountPaid - paymentToRemove.amount) : inv.amountPaid
  const balanceAfterRemoval = paymentToRemove ? round2(balance + paymentToRemove.amount) : balance

  return (
    <div className="space-y-6">
      <Link href="/admin/invoices" className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white", ring)}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All invoices
      </Link>

      <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-semibold text-slate-950 dark:text-white">{inv.number}</h1>
            <StatusBadge status={shown} />
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {inv.client.name} · {formatAmount(inv.total, inv.currency)} · due {formatDay(inv.dueOn)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/admin/invoices/${inv.id}/pdf`} className={primary}>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download PDF
          </a>
          {inv.status === "draft" ? (
            <button type="button" className={btn} disabled={busy} onClick={() => act({ action: "send" }, "Marked as sent. The firm details on it are now fixed.")}>
              <Send className="h-4 w-4" aria-hidden="true" />
              Mark as sent
            </button>
          ) : null}
          {canPay ? (
            <button type="button" className={btn} onClick={(e) => open("payment", e.currentTarget)}>
              <Wallet className="h-4 w-4" aria-hidden="true" />
              Record payment
            </button>
          ) : null}
          {canEdit ? (
            <Link href={`/admin/invoices/${inv.id}/edit`} className={btn}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>
          ) : null}
          <button type="button" className={btn} disabled={busy} onClick={() => act({ action: "duplicate" }, "")}>
            <Copy className="h-4 w-4" aria-hidden="true" />
            Duplicate
          </button>
        </div>
      </header>

      <Notice kind="ok">{msg}</Notice>
      <Notice kind="error">{err}</Notice>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label="Invoice document">
          <InvoicePaper html={html} title={`Invoice ${inv.number}`} />
        </section>

        <div className="space-y-6">
          <section aria-labelledby="sum-h" className={cn(card, "p-5")}>
            <h2 id="sum-h" className={sectionTitle}>
              Summary
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              {[
                ["Billed to", inv.client.name + (inv.client.attn ? `, ${inv.client.attn.replace(/^attn:\s*/i, "")}` : "")],
                ["Service period", inv.period || "–"],
                ["Issued", formatDay(inv.issuedOn)],
                ["Due", formatDay(inv.dueOn)],
                ["Sent", inv.sentAt ? when(inv.sentAt) : "Not yet"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-600 dark:text-slate-400">{k}</dt>
                  <dd className="text-right font-medium text-slate-900 dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
              <div className="flex justify-between">
                <dt className="text-slate-600 dark:text-slate-400">Total</dt>
                <dd className="tabular-nums text-slate-900 dark:text-white">{formatAmount(inv.total, inv.currency)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-600 dark:text-slate-400">Received</dt>
                <dd className="tabular-nums text-slate-900 dark:text-white">{formatAmount(inv.amountPaid, inv.currency)}</dd>
              </div>
              <div className="flex justify-between text-base">
                <dt className="font-medium text-slate-900 dark:text-white">Balance</dt>
                <dd className="font-semibold tabular-nums text-slate-950 dark:text-white">{inv.status === "void" ? "–" : formatAmount(balance, inv.currency)}</dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="pay-h" className={cn(card, "p-5")}>
            <h2 id="pay-h" ref={paymentsHeadingRef} tabIndex={-1} className={cn(sectionTitle, "focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600")}>
              Payments
            </h2>
            {inv.payments.length ? (
              <ul className="mt-3 divide-y divide-slate-100 text-sm dark:divide-slate-900">
                {inv.payments.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium tabular-nums text-slate-900 dark:text-white">{formatAmount(p.amount, inv.currency)}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {formatDay(p.date)}
                        {p.method ? ` · ${p.method}` : ""}
                        {p.reference ? ` · ${p.reference}` : ""}
                      </p>
                      {p.note ? <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{p.note}</p> : null}
                    </div>
                    {inv.status !== "void" ? (
                      <button
                        type="button"
                        className={cn("min-h-[32px] rounded px-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950", ring)}
                        disabled={busy}
                        onClick={(e) => open("remove-payment", e.currentTarget, p)}
                        aria-label={`Remove payment of ${formatAmount(p.amount, inv.currency)} on ${formatDay(p.date)}`}
                      >
                        Remove
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">{inv.status === "draft" ? "Mark the invoice as sent to start recording payments." : "No payments recorded yet."}</p>
            )}
          </section>

          <section aria-labelledby="act-h" className={cn(card, "p-5")}>
            <h2 id="act-h" className={sectionTitle}>
              Activity
            </h2>
            <ol className="mt-3 space-y-3 text-sm">
              {[...inv.history].reverse().map((h, i) => (
                <li key={i} className="border-l-2 border-slate-200 pl-3 dark:border-slate-800">
                  <p className="font-medium capitalize text-slate-900 dark:text-white">{h.action}</p>
                  {h.detail ? <p className="text-slate-700 dark:text-slate-300">{h.detail}</p> : null}
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {when(h.at)} · {h.by}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="more-h" className="space-y-2">
            <h2 id="more-h" className="sr-only">
              Other actions
            </h2>
            <div className="flex flex-wrap gap-2">
              {inv.status === "sent" && inv.amountPaid === 0 ? (
                <button type="button" className={btn} disabled={busy} onClick={() => act({ action: "draft" }, "Moved back to draft.")}>
                  Move back to draft
                </button>
              ) : null}
              {inv.status === "sent" || inv.status === "paid" ? (
                <button type="button" className={dangerBtn} onClick={(e) => open("void", e.currentTarget)}>
                  Void invoice
                </button>
              ) : null}
              {inv.status === "draft" ? (
                <button type="button" className={dangerBtn} onClick={(e) => open("delete", e.currentTarget)}>
                  Delete draft
                </button>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="dlg-title"
        onClose={() => {
          setDialog(null)
          const target = focusAfterClose.current ?? returnFocus.current
          focusAfterClose.current = null
          target?.focus()
        }}
        className="w-[min(92vw,460px)] rounded-lg border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50 dark:border-slate-800 dark:bg-slate-950 dark:text-white"
      >
        {dialog ? (
          <form onSubmit={submitDialog} className="space-y-4 p-6">
            <h2 id="dlg-title" className="text-lg font-semibold">
              {dialogTitle}
            </h2>
            <Notice kind="error">{dialogErr}</Notice>
            {dialog === "payment" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={labelCls}>
                  Amount ({inv.currency})
                  <input className={input} inputMode="decimal" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
                </label>
                <label className={labelCls}>
                  Date received
                  <input className={input} type="date" required value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} />
                </label>
                <label className={labelCls}>
                  Method
                  <input className={input} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} list="pay-methods" />
                  <datalist id="pay-methods">
                    <option value="Bank transfer" />
                    <option value="Skydo" />
                    <option value="Wise" />
                    <option value="PayPal" />
                    <option value="Card" />
                  </datalist>
                </label>
                <label className={labelCls}>
                  Reference <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                  <input className={input} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} placeholder="FIRA or transaction ID" />
                </label>
                <label className={cn(labelCls, "sm:col-span-2")}>
                  Note <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                  <input className={input} value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} />
                </label>
                <p className="text-xs text-slate-600 dark:text-slate-400 sm:col-span-2">Balance before this payment: {formatAmount(balance, inv.currency)}. Payments are for your records; the invoice PDF does not change.</p>
              </div>
            ) : null}
            {dialog === "void" ? (
              <label className={labelCls}>
                Reason
                <textarea className={cn(input, "min-h-[72px]")} required value={reason} onChange={(e) => setReason(e.target.value)} />
                <span className="mt-1 block text-xs text-slate-600 dark:text-slate-400">The number stays used and the PDF is marked void. This cannot be undone.</span>
              </label>
            ) : null}
            {dialog === "delete" ? <p className="text-sm text-slate-700 dark:text-slate-300">The draft is removed for good and its number can be used again.</p> : null}
            {dialog === "remove-payment" ? (
              paymentToRemove ? (
                <div className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                  <p className="font-medium text-slate-900 dark:text-white">
                    {formatAmount(paymentToRemove.amount, inv.currency)} received {formatDay(paymentToRemove.date)}
                    {paymentToRemove.method ? ` by ${paymentToRemove.method}` : ""}
                    {paymentToRemove.reference ? `, reference ${paymentToRemove.reference}` : ""}
                  </p>
                  <p>
                    {inv.number} will then show {formatAmount(Math.max(0, receivedAfterRemoval), inv.currency)} received and{" "}
                    {formatAmount(balanceAfterRemoval, inv.currency)} still due, and its status goes back to sent
                    {inv.status === "paid" ? " (no longer paid)" : ""}. The removal is listed under Activity.
                  </p>
                  <p>Removing it cannot be undone here; to put it back, record the payment again.</p>
                </div>
              ) : (
                <p className="text-sm text-slate-700 dark:text-slate-300">That payment is no longer on this invoice.</p>
              )
            ) : null}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className={btn} onClick={() => dialogRef.current?.close()}>
                Cancel
              </button>
              <button
                type="submit"
                className={dialog === "payment" ? primary : cn(primary, "bg-red-700 hover:bg-red-800 dark:bg-red-600 dark:text-white dark:hover:bg-red-700")}
                disabled={busy || (dialog === "remove-payment" && !paymentToRemove)}
              >
                {dialog === "payment"
                  ? "Record payment"
                  : dialog === "void"
                    ? "Void invoice"
                    : dialog === "remove-payment"
                      ? paymentToRemove
                        ? `Remove ${formatAmount(paymentToRemove.amount, inv.currency)} payment`
                        : "Remove payment"
                      : "Delete draft"}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </div>
  )
}
