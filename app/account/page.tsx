import type { Metadata } from "next"
import { redirect } from "next/navigation"

// /account used to be a 404: only /account/downloads existed, so trimming the
// URL, or guessing it, led nowhere. The dashboard is the account home (it sends
// signed-out visitors to sign in itself).
export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
}

export default function AccountPage() {
  redirect("/dashboard")
}
