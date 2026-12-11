// Shared invoice types, validation and money maths. Safe to import in client and server code.

export const CURRENCIES = ["USD", "EUR", "GBP", "INR", "AUD", "CAD"] as const
export type Currency = (typeof CURRENCIES)[number]

export const CURRENCY_SYMBOLS: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", INR: "₹", AUD: "A$", CAD: "C$" }
const CURRENCY_NAMES: Record<string, [string, string]> = {
  USD: ["US dollars", "cents"],
  EUR: ["euros", "cents"],
  GBP: ["pounds sterling", "pence"],
  INR: ["rupees", "paise"],
  AUD: ["Australian dollars", "cents"],
  CAD: ["Canadian dollars", "cents"],
}

export type InvoiceStatus = "draft" | "sent" | "paid" | "void"
/** What the admin sees: the stored status plus "partial" and "overdue", worked out from payments and dates. */
export type DisplayStatus = InvoiceStatus | "partial" | "overdue"

export type InvoiceClient = { name: string; attn: string; address: string[]; email: string; taxId: string }
export type InvoiceItem = { title: string; detail: string; qty: number; rate: number }
export type InvoicePayment = { id: string; date: string; amount: number; method: string; reference: string; note: string; recordedBy: string; recordedAt: string }
export type InvoiceHistory = { at: string; by: string; action: string; detail?: string }

export type PaymentAccount = { currency: string; title: string; fields: Array<{ label: string; value: string }> }
export type InvoiceProfile = {
  brand: string
  legalName: string
  businessType: string
  email: string
  website: string
  registeredOffice: string[]
  mainOffice: string
  pan: string
  gstin: string
  lutArn: string
  udyam: string
  defaultSac: string
  numberPrefix: string
  defaultDueDays: number
  defaultNote: string
  paymentAccounts: PaymentAccount[]
}

export type Invoice = {
  id: string
  number: string
  status: InvoiceStatus
  currency: string
  issuedOn: string
  dueOn: string
  period: string
  reference: string
  client: InvoiceClient
  items: InvoiceItem[]
  notes: string
  issuer: Partial<InvoiceProfile>
  total: number
  amountPaid: number
  payments: InvoicePayment[]
  history: InvoiceHistory[]
  sentAt: string | null
  paidAt: string | null
  voidedAt: string | null
  createdAt: string
  updatedAt: string
}

/** The editable part of an invoice, as the editor sends it. */
export type InvoiceDraft = Pick<Invoice, "number" | "currency" | "issuedOn" | "dueOn" | "period" | "reference" | "client" | "items" | "notes">

export const EMPTY_PROFILE: InvoiceProfile = {
  brand: "",
  legalName: "",
  businessType: "",
  email: "",
  website: "",
  registeredOffice: [],
  mainOffice: "",
  pan: "",
  gstin: "",
  lutArn: "",
  udyam: "",
  defaultSac: "998313",
  numberPrefix: "AB",
  defaultDueDays: 14,
  defaultNote: "",
  paymentAccounts: [],
}

export const round2 = (n: number) => Math.round(n * 100) / 100
export const lineAmount = (it: InvoiceItem) => round2((Number(it.qty) || 0) * (Number(it.rate) || 0))
export const invoiceTotal = (items: InvoiceItem[]) => round2(items.reduce((a, it) => a + lineAmount(it), 0))

export const formatMoney = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
export const formatAmount = (n: number, currency: string) => `${CURRENCY_SYMBOLS[currency] ?? ""}${formatMoney(n)}${CURRENCY_SYMBOLS[currency] ? "" : ` ${currency}`}`
export const formatDay = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })

export const todayIso = () => new Date().toISOString().slice(0, 10)
export const addDaysIso = (iso: string, days: number) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10)

export function displayStatus(inv: Pick<Invoice, "status" | "dueOn" | "total" | "amountPaid">, today = todayIso()): DisplayStatus {
  if (inv.status !== "sent") return inv.status
  if (inv.amountPaid > 0 && inv.amountPaid < inv.total) return inv.dueOn < today ? "overdue" : "partial"
  return inv.dueOn < today ? "overdue" : "sent"
}

export const STATUS_LABELS: Record<DisplayStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  partial: "Part paid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
}

/** "US dollars seven thousand five hundred only" */
export function amountInWords(amount: number, currency: string) {
  const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
  const words = (n: number): string => {
    if (n < 20) return ones[n]
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? "-" + ones[n % 10] : "")
    if (n < 1000) return ones[Math.floor(n / 100)] + " hundred" + (n % 100 ? " " + words(n % 100) : "")
    for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"]] as const) {
      if (n >= size) return words(Math.floor(n / size)) + " " + name + (n % size ? " " + words(n % size) : "")
    }
    return ""
  }
  const [major, minor] = CURRENCY_NAMES[currency] ?? [currency, "cents"]
  const whole = Math.floor(amount)
  const cents = Math.round((amount - whole) * 100)
  return `${major[0].toUpperCase() + major.slice(1)} ${words(whole) || "zero"}${cents ? ` and ${words(cents)} ${minor}` : ""} only`
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const str = (v: unknown, max = 500) => String(v ?? "").replace(/\s+$/g, "").slice(0, max)
const lines = (v: unknown, maxLines = 6) =>
  (Array.isArray(v) ? v : String(v ?? "").split("\n")).map((l) => str(l, 200).trim()).filter(Boolean).slice(0, maxLines)

/** Cleans what the editor sent. Returns the draft or a message saying what to fix. */
export function parseDraft(body: unknown): { draft: InvoiceDraft } | { error: string } {
  const b = (body ?? {}) as Record<string, any>
  const number = str(b.number, 40).trim()
  if (!/^[A-Za-z0-9][A-Za-z0-9\-/_.]{0,39}$/.test(number)) return { error: "Enter an invoice number: letters, digits and - / _ . only" }
  const currency = str(b.currency, 3).toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) return { error: "Choose a currency" }
  const issuedOn = str(b.issuedOn, 10)
  const dueOn = str(b.dueOn, 10)
  if (!ISO_DATE.test(issuedOn)) return { error: "Enter the issue date" }
  if (!ISO_DATE.test(dueOn)) return { error: "Enter the due date" }
  if (dueOn < issuedOn) return { error: "The due date is before the issue date" }
  const c = (b.client ?? {}) as Record<string, unknown>
  const client: InvoiceClient = {
    name: str(c.name, 160).trim(),
    attn: str(c.attn, 160).trim(),
    address: lines(c.address),
    email: str(c.email, 200).trim(),
    taxId: str(c.taxId, 80).trim(),
  }
  if (!client.name) return { error: "Enter who the invoice is billed to" }
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 40) : []
  const items: InvoiceItem[] = rawItems
    .map((it: any) => ({ title: str(it?.title, 200).trim(), detail: str(it?.detail, 1000).trim(), qty: Number(it?.qty), rate: Number(it?.rate) }))
    .filter((it: InvoiceItem) => it.title || it.detail || it.rate)
  if (!items.length) return { error: "Add at least one line item" }
  for (const [i, it] of items.entries()) {
    if (!it.title) return { error: `Line ${i + 1} needs a title` }
    if (!Number.isFinite(it.qty) || it.qty <= 0 || it.qty > 1e6) return { error: `Line ${i + 1} needs a quantity above zero` }
    if (!Number.isFinite(it.rate) || it.rate < 0 || it.rate > 1e9) return { error: `Line ${i + 1} needs a valid rate` }
    it.qty = Math.round(it.qty * 1000) / 1000
    it.rate = round2(it.rate)
  }
  return {
    draft: {
      number,
      currency,
      issuedOn,
      dueOn,
      period: str(b.period, 120).trim(),
      reference: str(b.reference, 120).trim(),
      client,
      items,
      notes: str(b.notes, 2000).trim(),
    },
  }
}

export function parseProfile(body: unknown): InvoiceProfile {
  const b = (body ?? {}) as Record<string, any>
  const s = (k: keyof InvoiceProfile, max = 200) => str(b[k], max).trim()
  const accounts = (Array.isArray(b.paymentAccounts) ? b.paymentAccounts : []).slice(0, 8).map((a: any) => ({
    currency: str(a?.currency, 3).toUpperCase(),
    title: str(a?.title, 120).trim(),
    fields: (Array.isArray(a?.fields) ? a.fields : [])
      .slice(0, 16)
      .map((f: any) => ({ label: str(f?.label, 60).trim(), value: str(f?.value, 200).trim() }))
      .filter((f: { label: string; value: string }) => f.label && f.value),
  })).filter((a: PaymentAccount) => /^[A-Z]{3}$/.test(a.currency))
  return {
    brand: s("brand"),
    legalName: s("legalName"),
    businessType: s("businessType", 80),
    email: s("email"),
    website: s("website"),
    registeredOffice: lines(b.registeredOffice),
    mainOffice: s("mainOffice"),
    pan: s("pan", 20).toUpperCase(),
    gstin: s("gstin", 20).toUpperCase(),
    lutArn: s("lutArn", 40),
    udyam: s("udyam", 40).toUpperCase(),
    defaultSac: s("defaultSac", 12),
    numberPrefix: s("numberPrefix", 12).replace(/[^A-Za-z0-9]/g, "") || "INV",
    defaultDueDays: Math.min(120, Math.max(0, Math.round(Number(b.defaultDueDays) || 14))),
    defaultNote: str(b.defaultNote, 1000).trim(),
    paymentAccounts: accounts,
  }
}
