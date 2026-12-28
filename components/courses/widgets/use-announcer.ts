"use client"
import { useEffect, useRef, useState } from "react"

/**
 * Debounced text for a polite live region, so dragging a slider does not flood screen readers. It stays empty
 * until the person does something: a lesson that starts talking when it opens interrupts what they came to read.
 */
export function useAnnouncer(message: string, delay = 700) {
  const [spoken, setSpoken] = useState("")
  const used = useRef(false)
  useEffect(() => {
    const mark = () => { used.current = true }
    const events = ["input", "change", "click"] as const
    for (const e of events) window.addEventListener(e, mark, true)
    return () => { for (const e of events) window.removeEventListener(e, mark, true) }
  }, [])
  useEffect(() => {
    if (!used.current) return
    const t = setTimeout(() => setSpoken(message), delay)
    return () => clearTimeout(t)
  }, [message, delay])
  return spoken
}
