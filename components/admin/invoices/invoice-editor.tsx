"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { cn } from "@/lib/utils"
import { CURRENCIES, addDaysIso, formatAmount, invoiceTotal, lineAmount, type Invoice, type InvoiceClient, type InvoiceDraft } from "@/lib/invoices/model"
import { InvoicePaper, Notice, btn, card, hint, input, labelCls, primary, ring, sectionTitle } from "./ui"

type ItemForm = { key: number; title: string; detail: string; qty: string; rate: string }
type Form = Omit<InvoiceDraft, "items" | "client"> & { client: Omit<InvoiceClient, "address"> & { address: string }; items: ItemForm[] }

let keySeq = 1
const toForm = (d: InvoiceDraft): Form => ({
  ...d,
  client: { ...d.client, address: d.client.address.join("\n") },
  items: d.items.map((it) => ({ key: keySeq++, title: it.title, detail: it.detail, qty: String(it.qty), rate: it.rate ? String(it.rate) : "" })),
})
const toDraft = (f: Form) => ({
  ...f,
  client: { ...f.client, address: f.client.address.split("\n") },
  items: f.items.map(({ title, detail, qty, rate }) => ({ title, detail, qty: Number(qty), rate: Number(rate) })),
})

export function InvoiceEditor({ invoiceId }: { invoiceId?: string }) {
  const router = useRouter()
  const [form, setForm] = useState<Form | null>(null)
  const [status, setStatus] = useState<Invoice["status"]>("draft")
  const [clients, setClients] = useState<InvoiceClient[]>([])
  const [currencies, setCurrencies] = useState<string[]>([])
  const [err, setErr] = useState("")
  const [saving, setSaving] = useState(false)
  const [html, setHtml] = useState("")
  const [previewBusy, setPreviewBusy] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => {
    ;(async () => {
      const base = await fetch("/api/admin/invoices", { cache: "no-store" }).then((r) => r.json())
      if (base.error) return setErr(base.error)
      setClients(base.clients)
      setCurrencies(base.currencies)
      if (!invoiceId) return setForm(toForm(base.defaults))
      const one = await fetch(`/api/admin/invoices/${invoiceId}`, { cache: "no-store" }).then((r) => r.json())
      if (one.error) return setErr(one.error)
      setStatus(one.invoice.status)
      setForm(toForm(one.invoice))
    })().catch(() => setErr("Could not load the invoice"))
  }, [invoiceId])

  // Live preview, a moment after typing stops.
  useEffect(() => {
    if (!form) return
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      setPreviewBusy(true)
      const res = await fetch("/api/admin/invoices/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(toDraft(form)) })
      if (res.ok) setHtml(await res.text())
      setPreviewBusy(false)
    }, 350)
    return () => clearTimeout(timer.current)
  }, [form])

  const total = useMemo(() => (form ? invoiceTotal(toDraft(form).items.map((i) => ({ ...i, qty: i.qty || 0, rate: i.rate || 0 }))) : 0), [form])

  if (!form) {
    return (
      <div className="space-y-4">
        <Notice kind="error">{err}</Notice>
        {!err ? <p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p> : null}
      </div>
    )
  }

  const set = (patch: Partial<Form>) => setForm({ ...form, ...patch })
  const setClient = (patch: Partial<Form["client"]>) => setForm({ ...form, client: { ...form.client, ...patch } })
  const setItem = (key: number, patch: Partial<ItemForm>) => setForm({ ...form, items: form.items.map((it) => (it.key === key ? { ...it, ...patch } : it)) })
  const currencyOptions = [...new Set([...currencies, ...CURRENCIES, form.currency])]

  function pickClient(name: string) {
    const c = clients.find((x) => x.name === name)
    if (c) setForm({ ...form!, client: { ...c, address: c.address.join("\n") } })
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setErr("")
    setSaving(true)
    const draft = toDraft(form!)
    const res = invoiceId
      ? await fetch(`/api/admin/invoices/${invoiceId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", draft }) })
      : await fetch("/api/admin/invoices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) return setErr(data.error || "Could not save the invoice")
    router.push(`/admin/invoices/${data.invoice.id}`)
    router.refresh()
  }

  const back = invoiceId ? `/admin/invoices/${invoiceId}` : "/admin/invoices"

  return (
    <div className="space-y-6">
      <Link href={back} className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white", ring)}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {invoiceId ? `Back to ${form.number}` : "All invoices"}
      </Link>
      <AdminPageHeader
        eyebrow="Invoices"
        title={invoiceId ? `Edit ${form.number}` : "New invoice"}
        description={status === "sent" ? "This invoice has been sent. If you change it, send the client the new PDF." : "The preview updates as you type. Save it as a draft, then mark it as sent when it goes out."}
      />

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <form onSubmit={save} className="space-y-6" noValidate>
          <Notice kind="error">{err}</Notice>

          <fieldset className={cn(card, "space-y-4 p-5")}>
            <legend className={cn(sectionTitle, "px-1")}>Billed to</legend>
            {clients.length ? (
              <label className={labelCls}>
                Saved client
                <select className={input} value="" onChange={(e) => pickClient(e.target.value)}>
                  <option value="">Choose a client billed before…</option>
                  {clients.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                Company or name
                <input className={input} required value={form.client.name} onChange={(e) => setClient({ name: e.target.value })} autoComplete="organization" />
              </label>
              <label className={labelCls}>
                Attention <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                <input className={input} value={form.client.attn} onChange={(e) => setClient({ attn: e.target.value })} placeholder="Attn: Jane Smith" />
              </label>
              <label className={cn(labelCls, "sm:col-span-2")}>
                Address
                <textarea className={cn(input, "min-h-[84px]")} rows={3} value={form.client.address} onChange={(e) => setClient({ address: e.target.value })} />
                <span className={hint}>One line per row, up to six lines.</span>
              </label>
              <label className={labelCls}>
                Email <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                <input className={input} type="email" value={form.client.email} onChange={(e) => setClient({ email: e.target.value })} />
              </label>
              <label className={labelCls}>
                Client tax ID <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                <input className={input} value={form.client.taxId} onChange={(e) => setClient({ taxId: e.target.value })} />
              </label>
            </div>
          </fieldset>

          <fieldset className={cn(card, "space-y-4 p-5")}>
            <legend className={cn(sectionTitle, "px-1")}>Details</legend>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <label className={labelCls}>
                Invoice number
                <input className={input} required value={form.number} onChange={(e) => set({ number: e.target.value })} />
              </label>
              <label className={labelCls}>
                Currency
                <select className={input} value={form.currency} onChange={(e) => set({ currency: e.target.value })}>
                  {currencyOptions.map((c) => (
                    <option key={c} value={c}>
                      {c}
                      {currencies.includes(c) ? "" : " (no payment account)"}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Service period <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                <input className={input} value={form.period} onChange={(e) => set({ period: e.target.value })} placeholder="October 2026" />
              </label>
              <label className={labelCls}>
                Issue date
                <input className={input} type="date" required value={form.issuedOn} onChange={(e) => set({ issuedOn: e.target.value })} />
              </label>
              <label className={labelCls}>
                Due date
                <input className={input} type="date" required value={form.dueOn} onChange={(e) => set({ dueOn: e.target.value })} />
                <span className="mt-1.5 flex gap-1.5">
                  {[7, 14, 30].map((d) => (
                    <button key={d} type="button" className={cn(btn, "min-h-[28px] px-2 text-xs")} onClick={() => set({ dueOn: addDaysIso(form.issuedOn, d) })}>
                      {d} days
                    </button>
                  ))}
                </span>
              </label>
              <label className={labelCls}>
                PO or reference <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                <input className={input} value={form.reference} onChange={(e) => set({ reference: e.target.value })} />
              </label>
            </div>
          </fieldset>

          <fieldset className={cn(card, "p-5")}>
            <legend className={cn(sectionTitle, "px-1")}>Line items</legend>
            <ol className="space-y-4">
              {form.items.map((it, i) => (
                <li key={it.key} className="rounded-md border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-600 dark:text-slate-400">Line {i + 1}</p>
                    {form.items.length > 1 ? (
                      <button
                        type="button"
                        className={cn("inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs font-medium text-red-700 hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-950", ring)}
                        onClick={() => set({ items: form.items.filter((x) => x.key !== it.key) })}
                        aria-label={`Remove line ${i + 1}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-2 grid gap-3 sm:grid-cols-[minmax(0,1fr)_90px_130px]">
                    <label className={labelCls}>
                      Title
                      <input className={input} value={it.title} onChange={(e) => setItem(it.key, { title: e.target.value })} placeholder="Accessibility audit" />
                    </label>
                    <label className={labelCls}>
                      Qty
                      <input className={input} inputMode="decimal" value={it.qty} onChange={(e) => setItem(it.key, { qty: e.target.value })} />
                    </label>
                    <label className={labelCls}>
                      Rate
                      <input className={input} inputMode="decimal" value={it.rate} onChange={(e) => setItem(it.key, { rate: e.target.value })} placeholder="0.00" />
                    </label>
                    <label className={cn(labelCls, "sm:col-span-3")}>
                      Description <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
                      <textarea className={cn(input, "min-h-[60px]")} rows={2} value={it.detail} onChange={(e) => setItem(it.key, { detail: e.target.value })} />
                    </label>
                  </div>
                  <p className="mt-2 text-right text-sm tabular-nums text-slate-700 dark:text-slate-300">
                    {formatAmount(lineAmount({ title: "", detail: "", qty: Number(it.qty) || 0, rate: Number(it.rate) || 0 }), form.currency)}
                  </p>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-800">
              <button type="button" className={btn} onClick={() => set({ items: [...form.items, { key: keySeq++, title: "", detail: "", qty: "1", rate: "" }] })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add line
              </button>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                Total <span className="ml-2 text-lg font-semibold tabular-nums text-slate-950 dark:text-white">{formatAmount(total, form.currency)}</span>
              </p>
            </div>
          </fieldset>

          <fieldset className={cn(card, "p-5")}>
            <legend className={cn(sectionTitle, "px-1")}>Notes</legend>
            <label className={labelCls}>
              Extra note on the invoice <span className="font-normal text-slate-600 dark:text-slate-400">(optional)</span>
              <textarea className={cn(input, "min-h-[72px]")} rows={3} value={form.notes} onChange={(e) => set({ notes: e.target.value })} />
              <span className={hint}>The export note, payment terms and payment reference are added for you.</span>
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primary} disabled={saving}>
              {saving ? "Saving…" : invoiceId ? "Save changes" : "Save draft"}
            </button>
            <Link href={back} className={btn}>
              Cancel
            </Link>
          </div>
        </form>

        <aside aria-label="Preview" className="xl:sticky xl:top-6 xl:self-start">
          <p className={cn(sectionTitle, "mb-3")}>Preview</p>
          <InvoicePaper html={html} title={`Preview of invoice ${form.number}`} busy={previewBusy} />
        </aside>
      </div>
    </div>
  )
}
