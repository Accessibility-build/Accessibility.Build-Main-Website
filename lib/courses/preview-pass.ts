import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

/**
 * Guest preview passes: a signed link that opens one course until a set date, for people the
 * owner invites to review it or contribute to it. The link sets a cookie; any signed-in account
 * holding that cookie can read the course. The final exam and certificate stay with licence holders.
 *
 * Links are minted with `scripts/courses/preview-link.mjs`, which signs the same payload with the
 * same COURSE_PREVIEW_SECRET, so that secret must have one value in .env.local and on Vercel.
 * Revoke a pass early by adding its guest key to COURSE_PREVIEW_REVOKED (comma-separated).
 */

export interface PreviewPass {
  guest: string
  expiresAt: Date
}

export const PREVIEW_MAX_DAYS = 120
const GUEST_RE = /^[a-z0-9][a-z0-9-]{1,39}$/

export function previewCookieName(slug: string) {
  return `course_preview_${slug.replace(/[^a-z0-9-]/g, "")}`
}

function secret() {
  return process.env.COURSE_PREVIEW_SECRET || null
}

function sign(key: string, slug: string, guest: string, exp: number) {
  return createHmac("sha256", key).update(`course-preview|${slug}|${guest}|${exp}`).digest("base64url")
}

function revoked(guest: string) {
  return (process.env.COURSE_PREVIEW_REVOKED || "")
    .split(",")
    .map((g) => g.trim().toLowerCase())
    .includes(guest)
}

/** `<guest>.<expiry, unix seconds>.<signature>`. Used by tests; links are minted by the script. */
export function createPreviewToken(slug: string, guest: string, expiresAt: Date) {
  const key = secret()
  if (!key) throw new Error("COURSE_PREVIEW_SECRET is not set")
  if (!GUEST_RE.test(guest)) throw new Error("Guest key: 2 to 40 lower-case letters, digits or hyphens")
  const exp = Math.floor(expiresAt.getTime() / 1000)
  return `${guest}.${exp}.${sign(key, slug, guest, exp)}`
}

/** The pass a token grants for this course right now, or null if it is unsigned, for another course, expired or revoked. */
export function readPreviewToken(slug: string, token: string | null | undefined, now = Date.now()): PreviewPass | null {
  const key = secret()
  if (!key || !token || token.length > 200) return null
  const parts = token.split(".")
  if (parts.length !== 3) return null
  const [guest, expRaw, mac] = parts
  const exp = Number(expRaw)
  if (!GUEST_RE.test(guest) || !Number.isInteger(exp) || !mac) return null
  // A pass never runs longer than the maximum, whatever expiry was signed.
  if (exp * 1000 <= now || exp * 1000 > now + PREVIEW_MAX_DAYS * 86_400_000) return null
  const expected = Buffer.from(sign(key, slug, guest, exp))
  const given = Buffer.from(mac)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null
  if (revoked(guest)) return null
  return { guest, expiresAt: new Date(exp * 1000) }
}
