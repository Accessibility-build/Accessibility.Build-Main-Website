// Renders an invoice as a standalone A4 HTML document (the "Minimal" design). The same HTML is shown
// in the admin preview and printed to PDF by headless Chrome, so what you see is what is sent.
import {
  CURRENCY_SYMBOLS,
  EMPTY_PROFILE,
  amountInWords,
  formatDay,
  formatMoney,
  invoiceTotal,
  lineAmount,
  type InvoiceDraft,
  type InvoiceProfile,
} from "./model"

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
/** Escapes, and marks anything missing so it cannot slip through unnoticed. */
const need = (s: string | undefined, what: string) => (s ? esc(s) : `<span class="ph">${esc(what)}</span>`)

const CURRENCY_MAJOR: Record<string, string> = { USD: "US dollars", EUR: "euros", GBP: "pounds sterling", INR: "Indian rupees", AUD: "Australian dollars", CAD: "Canadian dollars" }

const LOGO = `<svg class="mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="8mm" height="8mm" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="22" fill="#111827"/><path d="M24 10 L14 38 L18 38 L20 32 L28 32 L30 38 L34 38 L24 10 Z" fill="#ffffff"/><path d="M21 28 L27 28 L24 19 L21 28 Z" fill="#111827"/><path d="M14 22 Q24 16 34 22" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none"/><path d="M14 26 Q24 32 34 26" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" fill="none"/></svg>`

// Fixed-weight Inter files, on purpose. The Google Fonts stylesheet gives Chrome the variable font, which
// Chrome can only print as Type 3 glyphs, and upload forms that read the invoice's details fail on those.
// Fixed-weight TrueType files are embedded as normal text.
const FONT_FACES = Object.entries({ 400: "uLyfMZg", 500: "uI6fMZg", 700: "uFuYMZg", 800: "uDyYMZg" })
  .map(([weight, file]) => `@font-face { font-family: Inter; font-style: normal; font-weight: ${weight}; src: url(https://fonts.gstatic.com/s/inter/v21/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEV${file}.ttf) format("truetype"); }`)
  .join("\n  ")

const CSS = `
  ${FONT_FACES}
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  /* No alternate glyphs: Inter swaps the hyphen in "AB-2026" and aligned figures for glyphs stored under private
     codes, so a PDF reader loses the hyphens in the invoice number and the digits in the total. */
  body { margin: 0; background: #e5e7eb; color: #111827; font-variant-ligatures: none; font-feature-settings: "calt" 0; }
  h1, h2, h3, p { margin: 0; }
  table { border-collapse: collapse; width: 100%; }
  .page { width: 210mm; height: 297mm; margin: 0 auto; background: #fff; position: relative; overflow: hidden;
    padding: 16mm 20mm 18mm; font-size: 9.5pt; line-height: 1.5; font-family: Inter, "Helvetica Neue", Helvetica, Arial, sans-serif; }
  @media print { body { background: #fff; } }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .ph { background: #fef3c7; color: #78350f; padding: 0 3px; border-radius: 3px; }
  .num { text-align: right; white-space: nowrap; }
  .grid { display: grid; grid-template-columns: repeat(12, 1fr); column-gap: 4mm; }
  .brand { grid-column: span 6; font-size: 13pt; font-weight: 700; letter-spacing: -.2px; white-space: nowrap; display: flex; align-items: center; gap: 2.5mm; }
  .brand .mark { flex: none; display: block; }
  .contact { grid-column: span 6; text-align: right; color: #4b5563; font-size: 8.5pt; }
  h1 { font-size: 56pt; font-weight: 700; letter-spacing: -3px; line-height: .9; margin: 12mm 0 7mm; }
  /* Keep label tracking small: wider gaps are read as spaces ("T O TA L D U E") when text is extracted. */
  .label { font-size: 7.5pt; text-transform: uppercase; letter-spacing: .5px; color: #6b7280; margin-bottom: 1.5mm; }
  .info { padding: 6mm 0; border-top: 1px solid #111827; }
  .info > div { grid-column: span 3; }
  .info p { font-size: 9pt; }
  .info .label + p + .label { margin-top: 3mm; }
  table.items { margin-top: 8mm; }
  table.items th { font-size: 7.5pt; text-transform: uppercase; letter-spacing: .5px; color: #6b7280; font-weight: 500; text-align: left; padding: 0 0 3mm; border-bottom: 1px solid #111827; }
  table.items th.num { text-align: right; }
  table.items td { padding: 3mm 0; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  table.items td + td { padding-left: 3mm; }
  table.items td:first-child { width: 10mm; color: #6b7280; }
  table.items td small { display: block; color: #4b5563; font-size: 8.5pt; max-width: 95mm; white-space: pre-line; }
  .end { margin-top: 7mm; }
  .end .left { grid-column: span 7; font-size: 8.5pt; color: #374151; }
  .end .left p + p { margin-top: 1.5mm; }
  .end .left p.free { white-space: pre-line; }
  .end .right { grid-column: 9 / span 4; }
  .totals th { text-align: left; font-weight: 400; color: #4b5563; padding: 1.2mm 0; }
  .totals td { padding: 1.2mm 0; }
  .big { margin-top: 4mm; border-top: 1px solid #111827; padding-top: 3mm; }
  .big .amt { font-size: 26pt; font-weight: 700; letter-spacing: -1px; color: #2563eb; }
  .words { font-size: 8pt; color: #4b5563; margin-top: 1mm; }
  .pay { margin-top: 7mm; padding-top: 5mm; border-top: 1px solid #111827; font-size: 8.5pt; }
  .pay .bank { grid-column: span 8; }
  .pay .bank dl { margin: 0; display: grid; grid-template-columns: 32mm 1fr; gap: .8mm 4mm; }
  .pay dt { color: #6b7280; } .pay dd { margin: 0; }
  .pay .reg { grid-column: 9 / span 4; }
  .pay .reg dl { margin: 0; display: grid; grid-template-columns: auto 1fr; gap: 1mm 4mm; }
  footer { position: absolute; left: 20mm; right: 20mm; bottom: 9mm; font-size: 7.5pt; color: #6b7280; display: flex; justify-content: space-between; }
  .void { position: absolute; top: 120mm; left: 0; right: 0; text-align: center; font-size: 110pt; font-weight: 800; color: rgba(220, 38, 38, .12); transform: rotate(-24deg); letter-spacing: 8px; }
`

export function renderInvoiceHtml(inv: InvoiceDraft, profile: Partial<InvoiceProfile>, opts: { void?: boolean } = {}) {
  const biz: InvoiceProfile = { ...EMPTY_PROFILE, ...profile }
  const sym = CURRENCY_SYMBOLS[inv.currency] ?? ""
  const total = invoiceTotal(inv.items)
  const gst = Boolean(biz.gstin)
  const major = CURRENCY_MAJOR[inv.currency] ?? inv.currency
  const pay = biz.paymentAccounts.find((a) => a.currency === inv.currency)
  const c = inv.client
  const due = formatDay(inv.dueOn)
  const exportNote = gst
    ? `Supply meant for export under LUT (ARN ${need(biz.lutArn, "LUT ARN")}) without payment of IGST.`
    : esc(biz.defaultNote)

  const rows = inv.items
    .map((l, i) => {
      const detail = [l.detail ? esc(l.detail.replace(/\.?$/, ".")) : "", gst ? `SAC ${esc(biz.defaultSac)}` : ""].filter(Boolean).join(" ")
      return `<tr><td>${String(i + 1).padStart(2, "0")}</td><td><strong>${esc(l.title)}</strong>${detail ? `<small>${detail}</small>` : ""}</td><td class="num">${l.qty}</td><td class="num">${formatMoney(l.rate)}</td><td class="num">${formatMoney(lineAmount(l))}</td></tr>`
    })
    .join("\n")

  const registration = [
    gst ? `<dt>GSTIN</dt><dd>${esc(biz.gstin)}</dd>` : "",
    biz.pan ? `<dt>PAN</dt><dd>${esc(biz.pan)}</dd>` : "",
    biz.udyam ? `<dt>Udyam</dt><dd>${esc(biz.udyam)}</dd>` : "",
  ].join("")

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Invoice ${esc(inv.number)} · ${esc(biz.legalName)}</title>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<style>${CSS}</style>
</head>
<body>
<main class="page">
  ${opts.void ? `<p class="void" aria-hidden="true">VOID</p>` : ""}
  <header class="grid">
    <p class="brand">${LOGO}<span>${need(biz.brand, "Brand")}</span></p>
    <p class="contact">${esc(biz.email)}<br>${esc(biz.website)}</p>
  </header>

  <h1>Invoice${opts.void ? `<span class="sr-only"> (void)</span>` : ""}</h1>

  <section class="grid info" aria-label="Invoice details">
    <div><p class="label">Invoice no.</p><p>${esc(inv.number)}</p>${inv.reference ? `<p class="label">PO / Ref</p><p>${esc(inv.reference)}</p>` : ""}${inv.period ? `<p class="label">Service period</p><p>${esc(inv.period)}</p>` : ""}</div>
    <div><p class="label">Issued</p><p>${formatDay(inv.issuedOn)}</p><p class="label">Due</p><p>${due}</p></div>
    <div><p class="label">Billed to</p><p><strong>${need(c.name, "Client")}</strong>${c.attn ? `<br>${esc(c.attn)}` : ""}${c.address.map((l) => `<br>${esc(l)}`).join("")}${c.email ? `<br>${esc(c.email)}` : ""}${c.taxId ? `<br>Tax ID ${esc(c.taxId)}` : ""}</p></div>
    <div><p class="label">From</p><p><strong>${need(biz.legalName, "Legal name")}</strong>${biz.registeredOffice.map((l) => `<br>${esc(l)}`).join("")}</p></div>
  </section>

  <table class="items">
    <caption class="sr-only">Services billed</caption>
    <thead><tr><th scope="col">No.</th><th scope="col">Description</th><th scope="col" class="num">Qty</th><th scope="col" class="num">Rate</th><th scope="col" class="num">Amount</th></tr></thead>
    <tbody>
${rows}
    </tbody>
  </table>

  <section class="grid end">
    <div class="left">
      <p class="label">Notes</p>
      <p>${exportNote ? `${exportNote} ` : ""}All amounts in ${esc(major)}.</p>
      <p>Payment due by ${due}. Please quote ${esc(inv.number)} as the payment reference.</p>
      ${inv.notes ? `<p class="free">${esc(inv.notes)}</p>` : ""}
    </div>
    <div class="right">
      <table class="totals">
        <caption class="sr-only">Totals</caption>
        <tr><th scope="row">Subtotal</th><td class="num">${formatMoney(total)}</td></tr>
        ${gst ? `<tr><th scope="row">IGST 0%</th><td class="num">0.00</td></tr>` : ""}
      </table>
      <div class="big"><p class="label">Total due, ${esc(inv.currency)}</p><p class="amt">${sym}${formatMoney(total)}</p><p class="words">${esc(amountInWords(total, inv.currency))}</p></div>
    </div>
  </section>

  <section class="grid pay" aria-label="Payment and registration">
    <div class="bank">
      <p class="label">${pay ? esc(pay.title) : "Payment"}</p>
      ${pay
        ? `<dl>${pay.fields.map((f) => `<dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd>`).join("")}<dt>Reference</dt><dd>${esc(inv.number)}</dd></dl>`
        : `<p><span class="ph">Add a ${esc(inv.currency)} payment account in Invoice settings</span></p>`}
    </div>
    ${registration ? `<div class="reg"><p class="label">Registration</p><dl>${registration}</dl></div>` : ""}
  </section>

  <footer><span>${esc(biz.legalName)}${biz.businessType ? `, ${esc(biz.businessType.toLowerCase())}` : ""}.${biz.mainOffice ? ` Main office ${esc(biz.mainOffice)}.` : ""}</span><span>1 / 1</span></footer>
</main>
</body>
</html>
`
}
