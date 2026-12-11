import { NextResponse } from "next/server"
import { AdminAccessError, requireAdminApi } from "@/lib/admin-auth"
import { InvoiceError } from "@/lib/invoices/store"

export const noStore = { "Cache-Control": "no-store" }

export async function adminEmail() {
  const admin = await requireAdminApi()
  return admin.emailAddresses[0]?.emailAddress || admin.id
}

export const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore })

export function fail(e: unknown) {
  if (e instanceof AdminAccessError) return NextResponse.json({ error: e.message }, { status: e.statusCode, headers: noStore })
  if (e instanceof InvoiceError) return bad(e.message)
  console.error("admin invoices", e)
  return bad("Server error", 500)
}
