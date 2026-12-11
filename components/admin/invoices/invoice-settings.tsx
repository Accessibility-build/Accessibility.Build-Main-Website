"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowLeft, Plus, Trash2 } from "lucide-react"
import { AdminPageHeader } from "@/components/admin/admin-page-header"
import { cn } from "@/lib/utils"
import type { InvoiceProfile, PaymentAccount } from "@/lib/invoices/model"
import { Notice, btn, card, hint, input, labelCls, primary, ring, sectionTitle } from "./ui"

type Form = Omit<InvoiceProfile, "registeredOffice" | "defaultDueDays"> & { registeredOffice: string; defaultDueDays: string }

const FIELDS: Array<{ key: keyof Form; label: string; help?: string; wide?: boolean }> = [
  { key: "brand", label: "Brand shown at the top" },
  { key: "legalName", label: "Legal name" },
  { key: "businessType", label: "Business type", help: "For example: Partnership firm" },
  { key: "mainOffice", label: "Main office", help: "Shown in the footer" },
  { key: "email", label: "Email" },
  { key: "website", label: "Website" },
]
const TAX: Array<{ key: keyof Form; label: string; help?: string }> = [
  { key: "pan", label: "PAN" },
  { key: "udyam", label: "Udyam number" },
  { key: "gstin", label: "GSTIN", help: "Leave empty while not GST-registered. When set, invoices show the GSTIN, SAC codes and IGST 0%." },
  { key: "lutArn", label: "LUT ARN", help: "Needed once a GSTIN is set, for export without IGST." },
  { key: "defaultSac", label: "SAC code", help: "Used only when GST-registered." },
]

export function InvoiceSettings() {
  const [form, setForm] = useState<Form | null>(null)
  const [err, setErr] = useState("")
  const [msg, setMsg] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch("/api/admin/invoices/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.error) return setErr(d.error)
        const p: InvoiceProfile = d.profile
        setForm({ ...p, registeredOffice: p.registeredOffice.join("\n"), defaultDueDays: String(p.defaultDueDays) })
      })
      .catch(() => setErr("Could not load settings"))
  }, [])

  if (!form) {
    return (
      <div className="space-y-4">
        <Notice kind="error">{err}</Notice>
        {!err ? <p className="text-sm text-slate-600 dark:text-slate-400">Loading…</p> : null}
      </div>
    )
  }

  const set = (patch: Partial<Form>) => setForm({ ...form, ...patch })
  const setAccount = (i: number, patch: Partial<PaymentAccount>) => set({ paymentAccounts: form.paymentAccounts.map((a, j) => (j === i ? { ...a, ...patch } : a)) })

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setErr("")
    setMsg("")
    setSaving(true)
    const res = await fetch("/api/admin/invoices/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, registeredOffice: form!.registeredOffice.split("\n") }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) return setErr(data.error || "Could not save")
    const p: InvoiceProfile = data.profile
    setForm({ ...p, registeredOffice: p.registeredOffice.join("\n"), defaultDueDays: String(p.defaultDueDays) })
    setMsg("Saved. Drafts use these details now; invoices already sent keep the details they were sent with.")
  }

  const text = (key: keyof Form, label: string, help?: string) => (
    <label key={key} className={labelCls}>
      {label}
      <input className={input} value={String(form[key] ?? "")} onChange={(e) => set({ [key]: e.target.value } as Partial<Form>)} />
      {help ? <span className={hint}>{help}</span> : null}
    </label>
  )

  return (
    <div className="space-y-6">
      <Link href="/admin/invoices" className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white", ring)}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All invoices
      </Link>
      <AdminPageHeader eyebrow="Invoices" title="Invoice settings" description="Your firm, tax and bank details. They are stored in the database, not in the code, and printed on every invoice." />

      <form onSubmit={save} className="max-w-3xl space-y-6" noValidate>
        <Notice kind="ok">{msg}</Notice>
        <Notice kind="error">{err}</Notice>

        <fieldset className={cn(card, "p-5")}>
          <legend className={cn(sectionTitle, "px-1")}>Firm</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((f) => text(f.key, f.label, f.help))}
            <label className={cn(labelCls, "sm:col-span-2")}>
              Registered office
              <textarea className={cn(input, "min-h-[84px]")} rows={3} value={form.registeredOffice} onChange={(e) => set({ registeredOffice: e.target.value })} />
              <span className={hint}>One line per row.</span>
            </label>
          </div>
        </fieldset>

        <fieldset className={cn(card, "p-5")}>
          <legend className={cn(sectionTitle, "px-1")}>Tax and registration</legend>
          <div className="grid gap-4 sm:grid-cols-2">{TAX.map((f) => text(f.key, f.label, f.help))}</div>
        </fieldset>

        <fieldset className={cn(card, "p-5")}>
          <legend className={cn(sectionTitle, "px-1")}>Numbering and defaults</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("numberPrefix", "Number prefix", "Invoices are numbered PREFIX-YEAR-0001.")}
            <label className={labelCls}>
              Days until due
              <input className={input} inputMode="numeric" value={form.defaultDueDays} onChange={(e) => set({ defaultDueDays: e.target.value })} />
            </label>
            <label className={cn(labelCls, "sm:col-span-2")}>
              Standard note
              <input className={input} value={form.defaultNote} onChange={(e) => set({ defaultNote: e.target.value })} placeholder="Export of services. Place of supply: outside India." />
              <span className={hint}>Printed at the start of the notes on every invoice. &ldquo;All amounts in …&rdquo; is added after it.</span>
            </label>
          </div>
        </fieldset>

        <fieldset className={cn(card, "space-y-4 p-5")}>
          <legend className={cn(sectionTitle, "px-1")}>Payment accounts</legend>
          <p className="text-sm text-slate-600 dark:text-slate-400">Each invoice prints the account for its currency.</p>
          {form.paymentAccounts.map((a, i) => (
            <div key={i} className="space-y-3 rounded-md border border-slate-200 p-4 dark:border-slate-800">
              <div className="grid gap-3 sm:grid-cols-[110px_minmax(0,1fr)_auto] sm:items-end">
                <label className={labelCls}>
                  Currency
                  <input className={input} value={a.currency} maxLength={3} onChange={(e) => setAccount(i, { currency: e.target.value.toUpperCase() })} />
                </label>
                <label className={labelCls}>
                  Heading
                  <input className={input} value={a.title} onChange={(e) => setAccount(i, { title: e.target.value })} placeholder="Pay by US bank transfer (ACH)" />
                </label>
                <button type="button" className={cn(btn, "text-red-700 dark:text-red-300")} onClick={() => set({ paymentAccounts: form.paymentAccounts.filter((_, j) => j !== i) })}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove account
                </button>
              </div>
              <table className="w-full text-sm">
                <caption className="sr-only">{a.currency} account details</caption>
                <thead>
                  <tr className="text-left text-xs text-slate-600 dark:text-slate-400">
                    <th scope="col" className="pb-1 font-medium">Label</th>
                    <th scope="col" className="pb-1 pl-2 font-medium">Value</th>
                    <th scope="col">
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {a.fields.map((f, k) => (
                    <tr key={k}>
                      <td className="py-1 pr-2 align-top">
                        <input aria-label={`Label ${k + 1}`} className={cn(input, "mt-0")} value={f.label} onChange={(e) => setAccount(i, { fields: a.fields.map((x, y) => (y === k ? { ...x, label: e.target.value } : x)) })} />
                      </td>
                      <td className="py-1 pl-2 align-top">
                        <input aria-label={`Value for ${f.label || `row ${k + 1}`}`} className={cn(input, "mt-0")} value={f.value} onChange={(e) => setAccount(i, { fields: a.fields.map((x, y) => (y === k ? { ...x, value: e.target.value } : x)) })} />
                      </td>
                      <td className="w-10 py-1 pl-1 align-top">
                        <button
                          type="button"
                          className={cn("inline-flex h-10 w-10 items-center justify-center rounded text-slate-600 hover:bg-slate-100 hover:text-red-700 dark:text-slate-400 dark:hover:bg-slate-900", ring)}
                          aria-label={`Remove ${f.label || `row ${k + 1}`}`}
                          onClick={() => setAccount(i, { fields: a.fields.filter((_, y) => y !== k) })}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" className={cn(btn, "min-h-[34px] text-xs")} onClick={() => setAccount(i, { fields: [...a.fields, { label: "", value: "" }] })}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add row
              </button>
            </div>
          ))}
          <button type="button" className={btn} onClick={() => set({ paymentAccounts: [...form.paymentAccounts, { currency: "", title: "", fields: [{ label: "Account holder", value: "" }] }] })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add payment account
          </button>
        </fieldset>

        <button type="submit" className={primary} disabled={saving}>
          {saving ? "Saving…" : "Save settings"}
        </button>
      </form>
    </div>
  )
}
