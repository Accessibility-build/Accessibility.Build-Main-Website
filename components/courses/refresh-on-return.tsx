"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"

/** Set when the browser's Back or Forward was pressed, until a page has asked for its data again. */
let returned = false
if (typeof window !== "undefined") window.addEventListener("popstate", () => { returned = true })

export function takeReturn() {
  const was = returned
  returned = false
  return was
}

/**
 * Back and Forward show a page as it was first loaded. A page that counts progress would then show old
 * numbers, so it asks for them again.
 */
export function RefreshOnReturn() {
  const router = useRouter()
  useEffect(() => { if (takeReturn()) router.refresh() }, [router])
  return null
}
