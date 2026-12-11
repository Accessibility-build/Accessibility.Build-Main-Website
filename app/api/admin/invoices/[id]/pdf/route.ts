import { NextRequest, NextResponse } from "next/server"
import { renderInvoiceHtml } from "@/lib/invoices/render"
import { invoicePdf } from "@/lib/invoices/pdf"
import { getInvoice, getProfile } from "@/lib/invoices/store"
import { adminEmail, bad, fail } from "../../_shared"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

/** ?format=html returns the same document the PDF is printed from (used by the preview). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await adminEmail()
    const inv = await getInvoice((await params).id)
    if (!inv) return bad("Invoice not found", 404)
    // Drafts show the current firm details; sent invoices keep the ones they were sent with.
    const issuer = inv.status === "draft" ? await getProfile() : inv.issuer
    const html = renderInvoiceHtml(inv, issuer, { void: inv.status === "void" })
    if (req.nextUrl.searchParams.get("format") === "html") {
      return new NextResponse(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } })
    }
    const pdf = await invoicePdf(html)
    const inline = req.nextUrl.searchParams.get("inline") === "1"
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="Invoice-${inv.number}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Robots-Tag": "noindex",
      },
    })
  } catch (e) {
    return fail(e)
  }
}
