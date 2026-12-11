import "server-only"
import { randomUUID } from "node:crypto"
import { desc, eq, sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { invoiceProfile, invoices, type InvoiceRow } from "@/lib/db/schema"
import {
  EMPTY_PROFILE,
  addDaysIso,
  invoiceTotal,
  parseProfile,
  round2,
  todayIso,
  type Invoice,
  type InvoiceClient,
  type InvoiceDraft,
  type InvoiceHistory,
  type InvoicePayment,
  type InvoiceProfile,
} from "./model"

export class InvoiceError extends Error {}

const toIso = (d: Date | string | null) => (d ? new Date(d).toISOString() : null)

function toInvoice(r: InvoiceRow): Invoice {
  return {
    id: r.id,
    number: r.number,
    status: r.status as Invoice["status"],
    currency: r.currency,
    issuedOn: String(r.issuedOn),
    dueOn: String(r.dueOn),
    period: r.period,
    reference: r.reference,
    client: r.client as InvoiceClient,
    items: (r.items as Invoice["items"]) ?? [],
    notes: r.notes,
    issuer: (r.issuer as Partial<InvoiceProfile>) ?? {},
    total: Number(r.total),
    amountPaid: Number(r.amountPaid),
    payments: (r.payments as InvoicePayment[]) ?? [],
    history: (r.history as InvoiceHistory[]) ?? [],
    sentAt: toIso(r.sentAt),
    paidAt: toIso(r.paidAt),
    voidedAt: toIso(r.voidedAt),
    createdAt: toIso(r.createdAt)!,
    updatedAt: toIso(r.updatedAt)!,
  }
}

const entry = (by: string, action: string, detail?: string): InvoiceHistory => ({ at: new Date().toISOString(), by, action, ...(detail ? { detail } : {}) })
const append = (e: InvoiceHistory) => sql`${invoices.history} || ${JSON.stringify([e])}::jsonb`

// ---------- Firm profile ----------

export async function getProfile(): Promise<InvoiceProfile> {
  const [row] = await db.select().from(invoiceProfile).where(eq(invoiceProfile.id, "default")).limit(1)
  return { ...EMPTY_PROFILE, ...((row?.data as Partial<InvoiceProfile>) ?? {}) }
}

export async function saveProfile(input: unknown): Promise<InvoiceProfile> {
  const data = parseProfile(input)
  await db
    .insert(invoiceProfile)
    .values({ id: "default", data, updatedAt: new Date() })
    .onConflictDoUpdate({ target: invoiceProfile.id, set: { data, updatedAt: new Date() } })
  return data
}

// ---------- Invoices ----------

export async function listInvoices(): Promise<Invoice[]> {
  const rows = await db.select().from(invoices).orderBy(desc(invoices.issuedOn), desc(invoices.number)).limit(1000)
  return rows.map(toInvoice)
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  const [row] = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1)
  return row ? toInvoice(row) : null
}

/** Next number in the series PREFIX-YEAR-NNNN, e.g. AB-2026-0003. */
export async function nextInvoiceNumber(prefix?: string, year = new Date().getUTCFullYear()) {
  const p = prefix ?? (await getProfile()).numberPrefix
  const stem = `${p}-${year}-`
  const rows = await db.select({ number: invoices.number }).from(invoices).where(sql`${invoices.number} LIKE ${stem + "%"}`)
  const max = rows.reduce((m, r) => Math.max(m, Number(r.number.slice(stem.length)) || 0), 0)
  return `${stem}${String(max + 1).padStart(4, "0")}`
}

/** Defaults for a new invoice: the next number, today, the usual payment terms. */
export async function newInvoiceDefaults(): Promise<InvoiceDraft> {
  const profile = await getProfile()
  const issuedOn = todayIso()
  return {
    number: await nextInvoiceNumber(profile.numberPrefix),
    currency: profile.paymentAccounts[0]?.currency ?? "USD",
    issuedOn,
    dueOn: addDaysIso(issuedOn, profile.defaultDueDays),
    period: "",
    reference: "",
    client: { name: "", attn: "", address: [], email: "", taxId: "" },
    items: [{ title: "", detail: "", qty: 1, rate: 0 }],
    notes: "",
  }
}

/** Clients billed before, newest first, so a repeat invoice can be filled in one step. */
export async function savedClients(): Promise<InvoiceClient[]> {
  const rows = await db.select({ client: invoices.client }).from(invoices).orderBy(desc(invoices.createdAt)).limit(500)
  const seen = new Map<string, InvoiceClient>()
  for (const r of rows) {
    const c = r.client as InvoiceClient
    const key = c.name.trim().toLowerCase()
    if (key && !seen.has(key)) seen.set(key, c)
  }
  return [...seen.values()]
}

async function assertNumberFree(number: string, exceptId?: string) {
  const [row] = await db.select({ id: invoices.id }).from(invoices).where(eq(invoices.number, number)).limit(1)
  if (row && row.id !== exceptId) throw new InvoiceError(`Invoice ${number} already exists. Use another number.`)
}

export async function createInvoice(draft: InvoiceDraft, by: string): Promise<Invoice> {
  await assertNumberFree(draft.number)
  const issuer = await getProfile()
  const [row] = await db
    .insert(invoices)
    .values({ ...draft, issuer, status: "draft", total: String(invoiceTotal(draft.items)), history: [entry(by, "created")] })
    .returning()
  return toInvoice(row)
}

export async function updateInvoice(id: string, draft: InvoiceDraft, by: string): Promise<Invoice> {
  const current = await getInvoice(id)
  if (!current) throw new InvoiceError("Invoice not found")
  if (current.status === "void") throw new InvoiceError("A void invoice cannot be changed")
  if (current.status === "paid") throw new InvoiceError("A paid invoice cannot be changed. Remove the payment first if it was recorded by mistake.")
  await assertNumberFree(draft.number, id)
  const total = invoiceTotal(draft.items)
  if (total < current.amountPaid) throw new InvoiceError("The new total is less than the payments already recorded")
  // Drafts pick up the latest firm details; once sent, the invoice keeps the details it was sent with.
  const issuer = current.status === "draft" ? await getProfile() : current.issuer
  const [row] = await db
    .update(invoices)
    .set({ ...draft, issuer, total: String(total), updatedAt: new Date(), history: append(entry(by, "edited", current.status === "draft" ? undefined : "edited after sending")) })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function markSent(id: string, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status !== "draft") throw new InvoiceError("Only a draft can be marked as sent")
  const issuer = await getProfile()
  const [row] = await db
    .update(invoices)
    .set({ status: "sent", issuer, sentAt: new Date(), updatedAt: new Date(), history: append(entry(by, "marked sent")) })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function backToDraft(id: string, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status !== "sent" || inv.amountPaid > 0) throw new InvoiceError("Only a sent invoice with no payments can go back to draft")
  const [row] = await db
    .update(invoices)
    .set({ status: "draft", sentAt: null, updatedAt: new Date(), history: append(entry(by, "moved back to draft")) })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function recordPayment(id: string, input: Record<string, unknown>, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status === "void") throw new InvoiceError("A void invoice cannot take payments")
  if (inv.status === "paid") throw new InvoiceError("This invoice is already paid in full")
  const amount = round2(Number(input.amount))
  const balance = round2(inv.total - inv.amountPaid)
  if (!Number.isFinite(amount) || amount <= 0) throw new InvoiceError("Enter the amount received")
  if (amount > balance) throw new InvoiceError(`That is more than the balance of ${balance.toFixed(2)}`)
  const date = String(input.date ?? "")
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new InvoiceError("Enter the date the payment arrived")
  const payment: InvoicePayment = {
    id: randomUUID(),
    date,
    amount,
    method: String(input.method ?? "").trim().slice(0, 60),
    reference: String(input.reference ?? "").trim().slice(0, 120),
    note: String(input.note ?? "").trim().slice(0, 500),
    recordedBy: by,
    recordedAt: new Date().toISOString(),
  }
  const paid = round2(inv.amountPaid + amount)
  const full = paid >= inv.total
  const [row] = await db
    .update(invoices)
    .set({
      payments: sql`${invoices.payments} || ${JSON.stringify([payment])}::jsonb`,
      amountPaid: String(paid),
      status: full ? "paid" : "sent",
      sentAt: inv.sentAt ? undefined : new Date(),
      paidAt: full ? new Date(`${date}T00:00:00Z`) : null,
      updatedAt: new Date(),
      history: append(entry(by, full ? "paid in full" : "payment recorded", `${inv.currency} ${amount.toFixed(2)} on ${date}${payment.reference ? `, ref ${payment.reference}` : ""}`)),
    })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function removePayment(id: string, paymentId: string, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status === "void") throw new InvoiceError("A void invoice cannot be changed")
  const p = inv.payments.find((x) => x.id === paymentId)
  if (!p) throw new InvoiceError("Payment not found")
  const payments = inv.payments.filter((x) => x.id !== paymentId)
  const paid = round2(payments.reduce((a, x) => a + x.amount, 0))
  const [row] = await db
    .update(invoices)
    .set({
      payments,
      amountPaid: String(paid),
      status: "sent",
      paidAt: null,
      updatedAt: new Date(),
      history: append(entry(by, "payment removed", `${inv.currency} ${p.amount.toFixed(2)} on ${p.date}`)),
    })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function voidInvoice(id: string, reason: string, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status === "void") throw new InvoiceError("Already void")
  if (inv.status === "draft") throw new InvoiceError("Delete a draft instead of voiding it")
  if (!reason) throw new InvoiceError("Add a reason; it is kept in the invoice history")
  const [row] = await db
    .update(invoices)
    .set({ status: "void", voidedAt: new Date(), updatedAt: new Date(), history: append(entry(by, "voided", reason)) })
    .where(eq(invoices.id, id))
    .returning()
  return toInvoice(row)
}

export async function deleteDraft(id: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  if (inv.status !== "draft") throw new InvoiceError("Only drafts can be deleted. Void a sent invoice instead, so the number stays accounted for.")
  await db.delete(invoices).where(eq(invoices.id, id))
}

export async function duplicateInvoice(id: string, by: string) {
  const inv = await getInvoice(id)
  if (!inv) throw new InvoiceError("Invoice not found")
  const defaults = await newInvoiceDefaults()
  return createInvoice({ ...defaults, currency: inv.currency, period: inv.period, reference: "", client: inv.client, items: inv.items, notes: inv.notes }, by)
}
