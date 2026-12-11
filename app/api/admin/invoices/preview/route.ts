import { NextRequest, NextResponse } from "next/server"
import { parseDraft } from "@/lib/invoices/model"
import { renderInvoiceHtml } from "@/lib/invoices/render"
import { getProfile } from "@/lib/invoices/store"
import { adminEmail, fail } from "../_shared"

export const dynamic = "force-dynamic"

/** Live preview for the editor. Unfinished drafts still render, with gaps highlighted. */
export async function POST(req: NextRequest) {
  try {
    await adminEmail()
    const body = await req.json().catch(() => ({}))
    const parsed = parseDraft(body)
    const draft = "draft" in parsed ? parsed.draft : looseDraft(body)
    const html = renderInvoiceHtml(draft, await getProfile())
    return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
  } catch (e) {
    return fail(e)
  }
}

function looseDraft(b: any) {
  const items = (Array.isArray(b?.items) ? b.items : []).slice(0, 40).map((it: any) => ({
    title: String(it?.title ?? "").slice(0, 200),
    detail: String(it?.detail ?? "").slice(0, 1000),
    qty: Number(it?.qty) || 0,
    rate: Number(it?.rate) || 0,
  }))
  const iso = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v)) ? String(v) : new Date().toISOString().slice(0, 10))
  const c = b?.client ?? {}
  return {
    number: String(b?.number ?? "").slice(0, 40),
    currency: /^[A-Z]{3}$/.test(String(b?.currency)) ? String(b.currency) : "USD",
    issuedOn: iso(b?.issuedOn),
    dueOn: iso(b?.dueOn),
    period: String(b?.period ?? "").slice(0, 120),
    reference: String(b?.reference ?? "").slice(0, 120),
    client: {
      name: String(c.name ?? "").slice(0, 160),
      attn: String(c.attn ?? "").slice(0, 160),
      address: (Array.isArray(c.address) ? c.address : String(c.address ?? "").split("\n")).map((l: unknown) => String(l).slice(0, 200)).filter(Boolean).slice(0, 6),
      email: String(c.email ?? "").slice(0, 200),
      taxId: String(c.taxId ?? "").slice(0, 80),
    },
    items,
    notes: String(b?.notes ?? "").slice(0, 2000),
  }
}
