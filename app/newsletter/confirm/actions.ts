"use server"

import { redirect } from "next/navigation"
import { sql } from "drizzle-orm"
import { db } from "@/lib/db"
import { emailSubscriptions } from "@/lib/db/schema"
import { sendNewsletterWelcomeEmail } from "@/lib/email/service"
import { clearMarketingOptOut } from "@/lib/email/unsubscribe"
import { CONFIRM_LINK_MAX_AGE_MS, hashConfirmToken } from "@/lib/newsletter/guard"

export async function confirmSubscription(formData: FormData) {
  const token = formData.get("token")
  if (typeof token !== "string" || token.length < 20 || token.length > 200) {
    redirect("/newsletter/confirm?status=invalid")
  }

  const tokenHash = hashConfirmToken(token)
  const [row] = await db
    .select()
    .from(emailSubscriptions)
    .where(sql`${emailSubscriptions.metadata}->>'confirmTokenHash' = ${tokenHash}`)
    .limit(1)

  if (!row) redirect("/newsletter/confirm?status=invalid")

  const meta = (row.metadata ?? {}) as Record<string, unknown>
  const sentAt = typeof meta.confirmSentAt === "string" ? Date.parse(meta.confirmSentAt) : NaN
  if (!Number.isFinite(sentAt) || Date.now() - sentAt > CONFIRM_LINK_MAX_AGE_MS) {
    redirect("/newsletter/confirm?status=expired")
  }

  const rest = { ...meta }
  delete rest.confirmTokenHash
  const confirmedAt = new Date()
  // Confirming is a fresh, explicit opt-in, so it also lifts an earlier
  // unsubscribe recorded against an account with this address. Both changes
  // commit together: a subscriber is never left confirmed but still blocked.
  await db.transaction(async (tx) => {
    await tx
      .update(emailSubscriptions)
      .set({
        isActive: true,
        subscribedAt: confirmedAt,
        unsubscribedAt: null,
        metadata: { ...rest, confirmedAt: confirmedAt.toISOString() },
      })
      .where(sql`${emailSubscriptions.id} = ${row.id}`)

    await clearMarketingOptOut(row.email, tx)
  })

  // Not awaited: the email service keeps the send alive after the redirect.
  void sendNewsletterWelcomeEmail({
    type: "newsletter_welcome",
    recipient: { email: row.email },
    source: row.source === "blog" || row.source === "other" ? row.source : "footer",
    nonce: confirmedAt.getTime().toString(),
  })

  redirect("/newsletter/confirm?status=confirmed")
}
