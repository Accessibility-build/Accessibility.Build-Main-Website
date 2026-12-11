import "server-only"
import { launchBrowser } from "@/lib/render/browser"

/** Prints invoice HTML (from renderInvoiceHtml, never outside input) to a tagged one-page A4 PDF. */
export async function invoicePdf(html: string): Promise<Buffer> {
  const browser = await launchBrowser()
  try {
    const page = await browser.newPage()
    await page.setViewport({ width: 794, height: 1123, deviceScaleFactor: 1 })
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 30_000 })
    await page.evaluate(() => document.fonts.ready)
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true, pageRanges: "1" })
    return Buffer.from(pdf)
  } finally {
    await browser.close().catch(() => {})
  }
}
