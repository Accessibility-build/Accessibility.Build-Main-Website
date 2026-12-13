import { NextRequest, NextResponse } from "next/server"
import { launchBrowser } from "@/lib/render/browser"
import { getCertificateByCode } from "@/lib/courses/certificates"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

// Rendered PDFs, kept in memory per server instance so that a repeat download does not launch Chrome
// again. Only the bytes are cached, never the decision to serve them: every request reads the
// certificate from the database first and is refused if it is missing, revoked or expired. The key
// holds the certificate's updated_at, which every rename, revocation, reinstatement and renewal
// moves, so a certificate that has changed in any way is rendered afresh.
const PDF_CACHE_MAX = 24
const pdfCache = new Map<string, Buffer>()
const rendering = new Map<string, Promise<Buffer>>()
// A new deployment can change the design, so it is part of the ETag as well.
const BUILD = (process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_GIT_COMMIT_SHA || "local").slice(-12)
// A browser may keep its copy but must ask before using it; that check runs the validity tests above.
const CACHE_CONTROL = "private, no-cache, must-revalidate"

function remember(version: string, code: string, pdf: Buffer) {
  for (const key of pdfCache.keys()) if (key.startsWith(`${code}:`)) pdfCache.delete(key)
  pdfCache.set(version, pdf)
  while (pdfCache.size > PDF_CACHE_MAX) pdfCache.delete(pdfCache.keys().next().value as string)
}

async function renderWithChrome(code: string, origin: string): Promise<Buffer> {
  // Only ever our own origin and a validated code, so this cannot be pointed at another site.
  const target = new URL(`/certificates/${code}/print`, origin)
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 1123, height: 794, deviceScaleFactor: 1 })
    const res = await page.goto(target.href, { waitUntil: "networkidle0", timeout: 30_000 })
    if (!res?.ok()) throw new Error(`Print view returned ${res?.status()}`)
    await page.evaluate(() => document.fonts.ready)
    const pdf = await page.pdf({ width: "297mm", height: "210mm", printBackground: true, preferCSSPageSize: true, tagged: true, pageRanges: "1" })
    return Buffer.from(pdf)
  } finally {
    await browser.close().catch(() => {})
  }
}

/** The cached bytes for this version of the certificate, or one Chrome render shared by concurrent requests. */
function getPdf(version: string, code: string, origin: string): Promise<Buffer> {
  const cached = pdfCache.get(version)
  if (cached) {
    // Most recently used goes last; the oldest entry is the one evicted.
    pdfCache.delete(version)
    pdfCache.set(version, cached)
    return Promise.resolve(cached)
  }
  let pending = rendering.get(version)
  if (!pending) {
    pending = renderWithChrome(code, origin)
      .then((pdf) => {
        remember(version, code, pdf)
        return pdf
      })
      .finally(() => rendering.delete(version))
    rendering.set(version, pending)
  }
  return pending
}

function etagMatches(header: string | null, etag: string) {
  if (!header) return false
  return header.split(",").some((value) => {
    const candidate = value.trim().replace(/^W\//, "")
    return candidate === "*" || candidate === etag
  })
}

/**
 * Downloads the certificate as a tagged PDF. Chrome renders our own print view (the fixed A4 landscape
 * design, served with the site font), so the PDF matches the design exactly and keeps the text,
 * headings and reading order for screen readers.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const cert = await getCertificateByCode(code)
  if (!cert) return NextResponse.json({ error: "Certificate not found" }, { status: 404 })
  if (cert.revokedAt) return NextResponse.json({ error: "This certificate has been revoked" }, { status: 410 })
  if (cert.expiresAt && cert.expiresAt.getTime() <= Date.now()) return NextResponse.json({ error: "This certificate has expired. Renew it to download a current copy." }, { status: 410 })

  const updatedAt = cert.updatedAt.getTime()
  const etag = `"${cert.code}-${updatedAt}-${BUILD}"`
  if (etagMatches(req.headers.get("if-none-match"), etag)) {
    return new NextResponse(null, { status: 304, headers: { ETag: etag, "Cache-Control": CACHE_CONTROL, "X-Robots-Tag": "noindex" } })
  }

  try {
    const pdf = await getPdf(`${cert.code}:${updatedAt}`, cert.code, req.nextUrl.origin)
    // A copy for this response; the cached bytes are never handed out directly.
    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="accessibility-build-certificate-${cert.code}.pdf"`,
        "Cache-Control": CACHE_CONTROL,
        ETag: etag,
        "X-Robots-Tag": "noindex",
      },
    })
  } catch (e) {
    console.error("certificate pdf", cert.code, e)
    return NextResponse.json({ error: "The PDF could not be created. Try again in a moment." }, { status: 502 })
  }
}
