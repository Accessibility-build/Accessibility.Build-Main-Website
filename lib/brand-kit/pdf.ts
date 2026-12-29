import type { Browser } from "puppeteer-core"
import { finishPdf } from "./pdf-ua"

/**
 * Prints the guide as a tagged PDF with bookmarks. The browser is passed in, so the site uses the one that works on
 * Vercel and the sample script a local one. The page may load nothing: everything it needs is inside the document.
 */
export async function printGuide(browser: Browser, html: string, title: string, made: Date): Promise<Uint8Array> {
  const page = await browser.newPage()
  try {
    await page.setJavaScriptEnabled(false)
    await page.setRequestInterception(true)
    page.on("request", (r) => void (/^(data:|about:)/.test(r.url()) ? r.continue() : r.abort()).catch(() => {}))
    await page.setContent(html, { waitUntil: "load", timeout: 20_000 })
    return await finishPdf(await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true, timeout: 30_000 }), title, made)
  } finally {
    await page.close().catch(() => {})
  }
}
