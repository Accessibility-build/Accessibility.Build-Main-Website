// Mint guest preview links: a signed link that opens one course until a set date.
//
//   node --env-file=.env.local scripts/courses/preview-link.mjs --guest guest-one --until 2027-02-28
//   node --env-file=.env.local scripts/courses/preview-link.mjs --guest guest-one,guest-two --days 45
//
// Options: --course (default accessible-design), --guest (one key per person, comma-separated),
// --until YYYY-MM-DD (the link works to the end of that day, UTC) or --days N (default 45),
// --base (default https://accessibility.build). COURSE_PREVIEW_SECRET must match the value on
// Vercel, or the links will not open. lib/courses/preview-pass.ts checks what this signs.
// To end a link early, add its guest key to COURSE_PREVIEW_REVOKED on Vercel.
import { createHmac } from "node:crypto"
import { pathToFileURL } from "node:url"

export const PREVIEW_MAX_DAYS = 120
const GUEST_RE = /^[a-z0-9][a-z0-9-]{1,39}$/
const COURSES = ["accessible-design", "cpacc-crash-course", "was-crash-course"]

export function mintPreviewToken(secret, slug, guest, expiresAt) {
  if (!secret) throw new Error("COURSE_PREVIEW_SECRET is not set")
  if (!GUEST_RE.test(guest)) throw new Error(`Guest key "${guest}": use 2 to 40 lower-case letters, digits or hyphens`)
  const exp = Math.floor(expiresAt.getTime() / 1000)
  const mac = createHmac("sha256", secret).update(`course-preview|${slug}|${guest}|${exp}`).digest("base64url")
  return `${guest}.${exp}.${mac}`
}

function arg(name) {
  const i = process.argv.indexOf(`--${name}`)
  return i > 0 ? process.argv[i + 1] : undefined
}

function main() {
  const slug = arg("course") || "accessible-design"
  if (!COURSES.includes(slug)) throw new Error(`Unknown course "${slug}"`)
  const guests = (arg("guest") || "").split(",").map((g) => g.trim().toLowerCase()).filter(Boolean)
  if (!guests.length) throw new Error("Give at least one --guest key, for example --guest guest-one")
  const until = arg("until")
  const expiresAt = until ? new Date(`${until}T23:59:59Z`) : new Date(Date.now() + Number(arg("days") || 45) * 86_400_000)
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) throw new Error("The expiry must be a future date")
  if (expiresAt.getTime() > Date.now() + PREVIEW_MAX_DAYS * 86_400_000) throw new Error(`A preview can last at most ${PREVIEW_MAX_DAYS} days`)
  const base = (arg("base") || "https://accessibility.build").replace(/\/$/, "")
  console.log(`Preview links for ${slug}, valid until ${expiresAt.toISOString().slice(0, 16).replace("T", " ")} UTC:`)
  for (const guest of guests) {
    console.log(`${guest}\t${base}/courses/${slug}/preview/${mintPreviewToken(process.env.COURSE_PREVIEW_SECRET, slug, guest, expiresAt)}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main()
  } catch (e) {
    console.error(e instanceof Error ? e.message : e)
    process.exit(1)
  }
}
