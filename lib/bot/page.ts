import "server-only"
import type { HTTPRequest, Page } from "puppeteer-core"
import { browserBotUserAgent } from "./identity"
import { configuredSigningKey, webBotAuthHeaders } from "./web-bot-auth"

/**
 * For tools that drive their own Puppeteer page instead of lib/render/browser.ts (the overlay
 * detector and the mobile checker): our bot token on the user agent, and a Web Bot Auth signature
 * on every http(s) request. Call it after any setUserAgent of the tool's own and before goto.
 * Do not use it on a page that already intercepts requests; add the headers in that handler.
 */
export async function identifyPageAsBot(page: Page, browserUserAgent?: string): Promise<void> {
  await page.setUserAgent(browserBotUserAgent(browserUserAgent ?? (await page.browser().userAgent())))
  if (!configuredSigningKey()) return
  await page.setRequestInterception(true)
  page.on("request", (request: HTTPRequest) => {
    if (request.isInterceptResolutionHandled()) return
    const url = request.url()
    if (!/^https?:/i.test(url)) return void request.continue().catch(() => {})
    request.continue({ headers: { ...request.headers(), ...webBotAuthHeaders(url) } }).catch(() => {})
  })
}
