import "server-only"
import { notFound, redirect } from "next/navigation"
import { currentUser } from "@clerk/nextjs/server"
import { getUser } from "@/lib/credits"
import { MONITORING_ON } from "./switch"

/** The signed-in account for a monitoring screen. Anyone else goes to sign in and comes back to `path`. */
export async function monitoringAccount(path: string) {
  // The layout answers 404 too, but Next.js renders a page alongside its layout, so this has to stop it.
  if (!MONITORING_ON) notFound()
  if (!(await currentUser())) redirect(`/sign-in?redirect_url=${encodeURIComponent(path)}`)
  return getUser()
}
