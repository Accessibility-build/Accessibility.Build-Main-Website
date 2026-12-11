import { NextRequest, NextResponse } from "next/server"
import { parseDraft } from "@/lib/invoices/model"
import {
  backToDraft,
  deleteDraft,
  duplicateInvoice,
  getInvoice,
  markSent,
  recordPayment,
  removePayment,
  updateInvoice,
  voidInvoice,
} from "@/lib/invoices/store"
import { adminEmail, bad, fail, noStore } from "../_shared"

export const dynamic = "force-dynamic"
type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    await adminEmail()
    const invoice = await getInvoice((await params).id)
    return invoice ? NextResponse.json({ invoice }, { headers: noStore }) : bad("Invoice not found", 404)
  } catch (e) {
    return fail(e)
  }
}

/** Saves edits ({ draft }) or runs one action: send, draft, payment, remove-payment, void, duplicate. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  try {
    const by = await adminEmail()
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const ok = (invoice: unknown) => NextResponse.json({ invoice }, { headers: noStore })
    switch (body.action) {
      case "save": {
        const parsed = parseDraft(body.draft)
        if ("error" in parsed) return bad(parsed.error)
        return ok(await updateInvoice(id, parsed.draft, by))
      }
      case "send":
        return ok(await markSent(id, by))
      case "draft":
        return ok(await backToDraft(id, by))
      case "payment":
        return ok(await recordPayment(id, body.payment ?? {}, by))
      case "remove-payment":
        return ok(await removePayment(id, String(body.paymentId ?? ""), by))
      case "void":
        return ok(await voidInvoice(id, String(body.reason ?? "").trim().slice(0, 500), by))
      case "duplicate":
        return ok(await duplicateInvoice(id, by))
      default:
        return bad("Unknown action")
    }
  } catch (e) {
    return fail(e)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    await adminEmail()
    await deleteDraft((await params).id)
    return NextResponse.json({ ok: true }, { headers: noStore })
  } catch (e) {
    return fail(e)
  }
}
