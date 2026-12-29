import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { billingOrders, users } from "@/lib/db/schema"
import { getCourse, parseCourseCatalogKey } from "@/lib/courses/config"
import { getTemplateProduct, parseTemplateKey } from "@/lib/billing/sellables"
import { BRAND_KIT_SLUG } from "@/lib/brand-kit/product"
import type { Product } from "@/lib/products"
import { isEmailServiceEnabled } from "./resend"
import { deliverEmail, isSyntheticEmail, keepAlive } from "./send"

const SITE = "https://accessibility.build"

function esc(v: string) {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

function layout(title: string, preheader: string, body: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title>
<style>body{margin:0;background:#f9fafb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1f2937}.c{max-width:560px;margin:0 auto;padding:40px 24px}.k{background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:32px}h1{font-size:22px;margin:0 0 16px;color:#111827}p{font-size:15px;line-height:1.6;margin:0 0 12px;color:#374151}.b{display:inline-block;background:#1d4ed8;color:#fff!important;padding:12px 20px;border-radius:6px;font-weight:600;text-decoration:none}.m{font-size:13px;color:#4b5563}a{color:#1d4ed8}</style></head>
<body><span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span><div class="c"><div class="k">${body}</div>
<p class="m" style="text-align:center;margin-top:16px">Accessibility.build</p></div></body></html>`
}

// Transactional: receipts and access links. No marketing content and no unsubscribe link.
// The key is Resend's real Idempotency-Key, so a repeated webhook cannot send a second receipt.
async function send(to: string, subject: string, html: string, key: string) {
  if (!isEmailServiceEnabled() || !to || isSyntheticEmail(to)) return
  const result = await deliverEmail({ to, subject, html, idempotencyKey: key, emailType: "course" })
  if (!result.success) console.error("[email:course] send failed", key, result.error)
}

async function purchaseRecipient(order: typeof billingOrders.$inferSelect) {
  if (order.userId) {
    const [user] = await db.select({ email: users.email, firstName: users.firstName }).from(users).where(eq(users.id, order.userId)).limit(1)
    return user
  }
  // Written only by fulfilment after the signed Dodo payment confirmation.
  const meta = order.metadata as Record<string, unknown> | null
  if (order.status === "paid" && meta?.guestCheckout === true && typeof meta.buyerEmail === "string") {
    return { email: meta.buyerEmail, firstName: null }
  }
  return undefined
}

// Each exported sender hands its whole task (the order lookup as well as the send) to keepAlive,
// so the function is not frozen part-way when a caller does not wait for it.

/** Receipt and access link after a course purchase. Never throws. */
export function sendCoursePurchaseEmail(orderId: string): Promise<void> {
  return keepAlive(coursePurchaseEmail(orderId))
}

async function coursePurchaseEmail(orderId: string): Promise<void> {
  try {
    const [order] = await db.select().from(billingOrders).where(eq(billingOrders.id, orderId)).limit(1)
    const parsed = parseCourseCatalogKey(order?.catalogKey)
    if (!order || !parsed) return
    const course = getCourse(parsed.slug)!
    const user = await purchaseRecipient(order)
    if (!user) return
    const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: order.currency || "USD" }).format(order.amountTotal / 100)
    const licence = course.licences[parsed.licence]
    const teamLine =
      parsed.licence === "team"
        ? `<p>Your Team licence has ${licence.seats} seats, including yours. Add your colleagues by email on the <a href="${SITE}${course.homeRoute}/team">team page</a>; each of them gets access when they sign in with that email.</p>`
        : ""
    const html = layout(
      `${course.title}: you are in`,
      `Your ${course.title} access is ready.`,
      `<h1>You are in</h1><p>${user.firstName ? `Hi ${esc(user.firstName)},` : "Hi,"}</p>
<p>Thank you for buying ${esc(named(course))} (${esc(licence.name)} licence). Your access is ready now. Sign in or create a free account with this email address to start.</p>
<p><a class="b" href="${SITE}${course.homeRoute}">Open the course</a></p>${teamLine}
<p class="m">Amount paid: ${esc(amount)}. Order ID: ${esc(order.id)}.</p>
${course.kind === "exam-prep" ? `<p class="m">This is an independent study course. It is not affiliated with, approved by or endorsed by IAAP.</p>` : ""}`
    )
    await send(user.email, `Your ${course.title} access is ready`, html, `course_purchase_${order.id}`)
  } catch (err) {
    console.error("[email:course] purchase email failed", err instanceof Error ? err.message : String(err))
  }
}

/** The course's name inside a sentence: "the CPACC Crash Course", but "Accessible Design for Designers". */
const named = (course: { kind: string; title: string }) => course.kind === "exam-prep" ? `the ${course.title}` : course.title

/** Invitation to a team seat. Never throws. */
export function sendCourseSeatInviteEmail(input: { to: string; courseSlug: string; inviterName: string | null; seatId: string }): Promise<void> {
  return keepAlive(courseSeatInviteEmail(input))
}

async function courseSeatInviteEmail(input: { to: string; courseSlug: string; inviterName: string | null; seatId: string }): Promise<void> {
  const course = getCourse(input.courseSlug)
  if (!course) return
  const who = input.inviterName ? esc(input.inviterName) : "A colleague"
  const html = layout(
    `You have a seat on ${named(course)}`,
    `${who} added you to ${named(course)}.`,
    `<h1>You have a seat on ${esc(named(course))}</h1>
<p>${who} added you to their team licence for ${esc(named(course))} on Accessibility.build.</p>
<p>Sign in or create a free account with <strong>${esc(input.to)}</strong>, then open the course.</p>
<p><a class="b" href="${SITE}${course.homeRoute}">Open the course</a></p>
<p class="m">If you were not expecting this, you can ignore this email.</p>`
  )
  await send(input.to, `You have a seat on ${named(course)}`, html, `course_seat_${input.seatId}`)
}

/** Sent once, when a certificate is first issued. Never throws. */
export function sendCertificateIssuedEmail(input: { to: string; slug: string; name: string; code: string }): Promise<void> {
  const course = getCourse(input.slug)
  if (!course) return Promise.resolve()
  const url = `${SITE}/certificates/${input.code}`
  const html = layout(
    `Your ${course.title} certificate`,
    `Credential ID ${input.code}.`,
    `<h1>Your certificate is ready</h1><p>${esc(input.name)}, you passed the final exam and completed ${esc(named(course))}. Congratulations.</p>
<p><a class="b" href="${url}">Open your certificate</a></p>
<p>That page is public, so you can share it. From it you can download the PDF or add the certificate to LinkedIn.</p>
<p class="m">Credential ID: ${esc(input.code)}. It does not expire.</p>`
  )
  return keepAlive(send(input.to, `Your ${course.title} certificate`, html, `course_certificate_${input.code}`))
}

/** When the wait after a failed round of the final exam is over. Never throws. */
export function sendExamRetakeEmail(input: { to: string; userId: string; slug: string; round: number }): Promise<void> {
  const course = getCourse(input.slug)
  if (!course?.finalExam) return Promise.resolve()
  const html = layout(
    `You can take the ${course.title} exam again`,
    `${course.finalExam.attemptsPerRound} new attempts, at no extra cost.`,
    `<h1>You can take the final exam again</h1><p>The waiting time after your last attempt is over. You have ${course.finalExam.attemptsPerRound} new attempts at the ${esc(course.title)} final exam, at no extra cost.</p>
<p>The lessons on the topics you missed were marked as unread, and the exam opens once you have read them again. The exam page shows what is left.</p>
<p><a class="b" href="${SITE}${course.homeRoute}/exam">Open the exam page</a></p>`
  )
  return keepAlive(send(input.to, `You can take the ${course.title} exam again`, html, `course_retake_${input.slug}_${input.round}_${input.userId}`))
}

/** Receipt and download link after a template purchase. Never throws. */
export function sendTemplatePurchaseEmail(orderId: string): Promise<void> {
  return keepAlive(templatePurchaseEmail(orderId))
}

async function templatePurchaseEmail(orderId: string): Promise<void> {
  try {
    const [order] = await db.select().from(billingOrders).where(eq(billingOrders.id, orderId)).limit(1)
    const parsed = parseTemplateKey(order?.catalogKey)
    if (!order || !parsed) return
    const product: Product = getTemplateProduct(parsed.slug)!
    const kit = parsed.slug === BRAND_KIT_SLUG
    const licence = product.licences.find((l) => l.id === parsed.licence)
    const user = await purchaseRecipient(order)
    if (!user) return
    const amount = new Intl.NumberFormat("en-US", { style: "currency", currency: order.currency || "USD" }).format(order.amountTotal / 100)
    const html = kit ? layout(
      `${product.name}: open your kit`,
      `Your ${product.name} is ready.`,
      `<h1>Your kit is ready</h1><p>${user.firstName ? `Hi ${esc(user.firstName)},` : "Hi,"}</p>
<p>Thank you for buying the ${esc(product.name)}. Sign in with this email address to download it. You can change your colors there and download a new copy at any time.</p>
<p><a class="b" href="${SITE}${product.successPath}">Open your kit</a></p>
<p class="m">Amount paid: ${esc(amount)}. Order ID: ${esc(order.id)}.</p>`
    ) : layout(
      `${product.name}: your download`,
      `Your ${product.name} is ready to download.`,
      `<h1>Your download is ready</h1><p>${user.firstName ? `Hi ${esc(user.firstName)},` : "Hi,"}</p>
<p>Thank you for buying the ${esc(product.name)}${licence ? ` (${esc(licence.name)} licence)` : ""}. Sign in with this email address to download the files at any time.</p>
<p><a class="b" href="${SITE}/account/downloads">Go to your downloads</a></p>
<p class="m">Amount paid: ${esc(amount)}. Order ID: ${esc(order.id)}.</p>`
    )
    await send(user.email, kit ? `Your ${product.name} is ready` : `Your ${product.name} is ready to download`, html, `template_purchase_${order.id}`)
  } catch (err) {
    console.error("[email:course] template email failed", err instanceof Error ? err.message : String(err))
  }
}
