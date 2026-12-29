import { NextRequest, NextResponse } from "next/server"
import { kitSlug, kitZip } from "@/lib/brand-kit/files"
import { guideHtml, guideTitle } from "@/lib/brand-kit/guide"
import { parseKitInput } from "@/lib/brand-kit/input"
import { buildKit } from "@/lib/brand-kit/kit"
import { printGuide } from "@/lib/brand-kit/pdf"
import { listOwnedKits, saveKitInput } from "@/lib/brand-kit/store"
import { getCourseViewer } from "@/lib/courses/access"
import { createRateLimit } from "@/lib/rate-limit"
import { launchBrowser } from "@/lib/render/browser"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

const kitRateLimit = createRateLimit({ max: 20, windowMs: 15 * 60 * 1000, message: "That is a lot of downloads in a short time. Please try again in a few minutes." })

/** Saves the colors of a kit the signed-in person bought, makes the files and returns them as one zip. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const limited = await kitRateLimit(req)
  if (limited) return limited
  const { id } = await params
  const viewer = await getCourseViewer()
  if (!viewer) return NextResponse.json({ error: "You are signed out. Sign in again, then download your kit." }, { status: 401 })
  const owned = (await listOwnedKits(viewer)).find((k) => k.id === id)
  if (!owned) return NextResponse.json({ error: "This kit is not in your account." }, { status: 404 })
  const parsed = parseKitInput(await req.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ error: parsed.error, field: parsed.field }, { status: 400 })
  if (owned.orderId) await saveKitInput(owned.orderId, parsed.input)

  let browser: Awaited<ReturnType<typeof launchBrowser>> | undefined
  try {
    const kit = buildKit(parsed.input)
    const made = new Date()
    browser = await launchBrowser()
    const pdf = await printGuide(browser, guideHtml(kit, made), guideTitle(kit), made)
    const zip = kitZip(kit, pdf, made)
    return new NextResponse(new Uint8Array(zip), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Length": String(zip.byteLength),
        "Content-Disposition": `attachment; filename="${kitSlug(kit.brand)}-color-kit.zip"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (err) {
    console.error("[api/brand-kit] could not make a kit", err instanceof Error ? err.message : String(err))
    return NextResponse.json({ error: `We could not make your files. ${owned.orderId ? "Your colors are saved. " : ""}Please try again in a minute.` }, { status: 500 })
  } finally {
    await browser?.close().catch(() => {})
  }
}
