import { NextRequest, NextResponse } from "next/server"
import { parseDraft } from "@/lib/invoices/model"
import { createInvoice, getProfile, listInvoices, newInvoiceDefaults, savedClients } from "@/lib/invoices/store"
import { adminEmail, bad, fail, noStore } from "./_shared"

export const dynamic = "force-dynamic"

/** Every invoice, plus what the editor needs: defaults for a new one and clients billed before. */
export async function GET() {
  try {
    await adminEmail()
    const [invoices, defaults, clients, profile] = await Promise.all([listInvoices(), newInvoiceDefaults(), savedClients(), getProfile()])
    return NextResponse.json({ invoices, defaults, clients, currencies: profile.paymentAccounts.map((a) => a.currency) }, { headers: noStore })
  } catch (e) {
    return fail(e)
  }
}

export async function POST(req: NextRequest) {
  try {
    const by = await adminEmail()
    const parsed = parseDraft(await req.json().catch(() => ({})))
    if ("error" in parsed) return bad(parsed.error)
    const invoice = await createInvoice(parsed.draft, by)
    return NextResponse.json({ invoice }, { status: 201, headers: noStore })
  } catch (e) {
    return fail(e)
  }
}
