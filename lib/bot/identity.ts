/**
 * The one identity every outbound request from our tools carries: the page renderer behind the URL
 * auditor, vision simulator, screen reader preview and the other URL tools, and the plain fetches of
 * the statement checker, scope checker, heading analyzer, readability checker and alt text generator.
 *
 * Site owners see one name in their logs, can address it in robots.txt, and Cloudflare can verify it
 * with Web Bot Auth (lib/bot/web-bot-auth.ts). Change the version only when behaviour changes, and
 * keep /bot in step: Cloudflare compares the public description with what it observes.
 */

export const BOT_NAME = "AccessibilityBuildBot"
export const BOT_VERSION = "1.0"
export const BOT_ORIGIN = "https://accessibility.build"
export const BOT_INFO_URL = `${BOT_ORIGIN}/bot`
/** Signature-Agent: where verifiers find our key directory, under /.well-known/. */
export const SIGNATURE_AGENT = BOT_ORIGIN
export const KEY_DIRECTORY_PATH = "/.well-known/http-message-signatures-directory"

/** The product token, in the form crawlers conventionally append to a user agent. */
export const BOT_TOKEN = `${BOT_NAME}/${BOT_VERSION}`
const COMMENT = `(compatible; ${BOT_TOKEN}; +${BOT_INFO_URL})`

/** User agent for plain HTTP fetches. */
export const BOT_USER_AGENT = `Mozilla/5.0 ${COMMENT}`

/**
 * User agent for the headless browser: the real browser string with our token appended, so sites
 * still get an honest engine and version to pick a layout from, and still see who is asking.
 */
export function browserBotUserAgent(browserUserAgent: string): string {
  if (browserUserAgent.includes(BOT_NAME)) return browserUserAgent
  return `${browserUserAgent.trim()} ${COMMENT}`
}
