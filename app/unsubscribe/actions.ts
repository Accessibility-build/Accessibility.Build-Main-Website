"use server"

import { redirect } from "next/navigation"
import { recordUnsubscribe } from "@/lib/email/unsubscribe"
import { verifyUnsubscribeToken } from "@/lib/email/unsubscribe-token"

/** Runs when the person presses the button on /unsubscribe. Opening the page alone changes nothing. */
export async function confirmUnsubscribe(formData: FormData) {
  const token = formData.get("token")
  const check = verifyUnsubscribeToken(token)

  if (check.status !== "ok" || typeof token !== "string") {
    redirect(`/unsubscribe?status=${check.status === "expired" ? "expired" : "invalid"}`)
  }

  let saved = true
  try {
    await recordUnsubscribe(check.email, "page")
  } catch (error) {
    saved = false
    console.error("[email:unsubscribe] Unsubscribe from the page failed", error instanceof Error ? error.message : String(error))
  }

  // The token stays in the address so the next page can name the (masked) inbox.
  redirect(`/unsubscribe?token=${encodeURIComponent(token)}&status=${saved ? "done" : "error"}`)
}
