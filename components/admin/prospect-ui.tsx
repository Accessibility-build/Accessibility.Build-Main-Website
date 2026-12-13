"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { ProspectPipelineView } from "@/lib/prospects/pipeline"
import {
  ALL_VALUE,
  NONE_VALUE,
  PROSPECT_ADDED_LABELS,
  viewLabel,
  type ProspectFilters,
} from "@/lib/prospects/queue"

/**
 * Shared presentation for the prospects admin screens.
 *
 * Two rules run through this file:
 *  - Tier and status are always spelled out in text. Colour only repeats what
 *    the words already say, so nothing depends on distinguishing hues.
 *  - Copy confirmations are announced through a live region that the page
 *    renders once and keeps in the DOM, not one injected alongside its message.
 */

/** Focus ring for links in these screens, visible on light and dark cards. */
export const LINK_FOCUS =
  "rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-2 dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950"

/** Secondary text that keeps 4.5:1 on white and on dark cards (slate-500 on a dark card is 3.75:1). */
export const MUTED_TEXT = "text-slate-600 dark:text-slate-400"

export const SELECT_CLASSES =
  "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"

const DAY_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

/**
 * "13 Dec 2026". Fixed locale and UTC, so the server render and the browser
 * agree and nothing shifts on hydration. Accepts an ISO time or a YYYY-MM-DD day.
 */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "Not recorded"
  const date = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value)
  return Number.isNaN(date.getTime()) ? "Not recorded" : DAY_FORMAT.format(date)
}

export type ProspectRecord = {
  id: string
  company: string
  website: string | null
  country: string | null
  sector: string | null
  tier: string | null
  sendability: string | null
  emailAddress: string | null
  addressSource: string | null
  contactRole: string | null
  overlay: string | null
  hasStatement: boolean
  statementNote: string | null
  findings: Array<{ n: number; text: string }> | null
  evidence: string | null
  subject: string | null
  emailBody: string | null
  caution: string | null
  score: number
  status: string
  /** The operator's own notes. The pipeline state stored beside them is in `pipeline`. */
  notes: string | null
  scannedAt: string | null
  sentAt: string | null
  resendId: string | null
  createdAt: string | null
  updatedAt: string | null
  /** Inbound enquiries, the follow-up date and the reply marker. */
  pipeline: ProspectPipelineView
}

export const TIER_LABELS: Record<string, string> = {
  inbound: "Inbound",
  "send-now": "Send now",
  "send-careful": "Send carefully",
  "linkedin-only": "LinkedIn only",
  hold: "Hold",
}

export const STATUS_LABELS: Record<string, string> = {
  new: "New",
  sent: "Sent",
  replied: "Replied",
  won: "Won",
  dead: "Dead",
}

const TIER_CLASSES: Record<string, string> = {
  inbound: "border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-100",
  "send-now": "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100",
  "send-careful": "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100",
  "linkedin-only": "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100",
  hold: "border-slate-300 bg-slate-100 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100",
}

const STATUS_CLASSES: Record<string, string> = {
  new: "border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
  sent: "border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-100",
  replied: "border-violet-300 bg-violet-50 text-violet-900 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-100",
  won: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100",
  dead: "border-slate-300 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
}

const PILL = "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"

/**
 * Freshness. The daily routine adds a small number of prospects each evening,
 * and those are the ones worth acting on first. "New" means added in the last
 * 24 hours: the server works that out, because the list is filtered there and
 * a rolling day does not depend on anybody's time zone.
 *
 * Carries its own text, so it never depends on colour to read as new.
 */
export function NewBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        PILL,
        "border-teal-400 bg-teal-100 text-teal-950 dark:border-teal-500 dark:bg-teal-900 dark:text-teal-50",
        className
      )}
    >
      New
    </span>
  )
}

/** A prospect with an inbound enquiry nobody has answered yet. */
export function InboundOpenBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        PILL,
        "border-violet-500 bg-violet-700 text-white dark:border-violet-300 dark:bg-violet-200 dark:text-violet-950",
        className
      )}
    >
      New enquiry
    </span>
  )
}

/** A sent prospect whose follow-up date has arrived. */
export function FollowUpDueBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        PILL,
        "border-amber-400 bg-amber-100 text-amber-950 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-100",
        className
      )}
    >
      Follow-up due
    </span>
  )
}

export function tierLabel(tier: string | null) {
  if (!tier) return "Untiered"
  return TIER_LABELS[tier] ?? tier
}

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? status
}

/**
 * The queue a set of filters describes, in words: "Ready to send", or
 * "Tier Send now, status New" for the plain filters the dashboard links to.
 */
export function queueName(filters: ProspectFilters): string {
  const parts: string[] = []
  if (filters.tier !== ALL_VALUE) parts.push(`tier ${filters.tier === NONE_VALUE ? "Untiered" : tierLabel(filters.tier)}`)
  if (filters.status !== ALL_VALUE) parts.push(`status ${statusLabel(filters.status)}`)
  if (filters.country !== ALL_VALUE) parts.push(`country ${filters.country === NONE_VALUE ? "not recorded" : filters.country}`)
  if (filters.sector) parts.push(`sector containing "${filters.sector}"`)
  if (filters.q) parts.push(`matching "${filters.q}"`)
  if (filters.minScore !== null || filters.maxScore !== null) {
    parts.push(`score ${filters.minScore ?? 0} to ${filters.maxScore ?? 100}`)
  }
  if (filters.added !== "any") parts.push(`added in the ${PROSPECT_ADDED_LABELS[filters.added].toLowerCase()}`)
  if (filters.caution === "none") parts.push("no caution note")
  if (filters.caution === "only") parts.push("with a caution note")

  const base = filters.view === "all" ? (parts.length > 0 ? "" : "All prospects") : viewLabel(filters.view)
  if (parts.length === 0) return base
  const detail = parts.join(", ")
  return base ? `${base}, ${detail}` : detail.charAt(0).toUpperCase() + detail.slice(1)
}

/**
 * Moving focus to the next screen's heading. A link or button that opens
 * another prospects screen marks its target here; that screen focuses its
 * heading once, when it mounts. A full page load or a link opened in a new
 * tab leaves focus where the browser puts it.
 */
const HEADING_FOCUS_KEY = "admin-prospects:focus-heading"
/** A mark older than this is from a navigation that never finished, and is dropped. */
const HEADING_FOCUS_TTL_MS = 15_000

/** A plain left click, not one that opens a new tab or window. */
export function isPlainClick(event: { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
}

export function markHeadingFocus(target: string) {
  try {
    window.sessionStorage.setItem(HEADING_FOCUS_KEY, JSON.stringify({ target, at: Date.now() }))
  } catch {
    // Storage blocked: the browser keeps its own focus.
  }
}

/**
 * Focuses the returned element when a mark for `target` is waiting. Runs on
 * mount and again whenever `trigger` changes, which is how a screen that stays
 * mounted across a navigation (the list, when only its query changes) reacts.
 */
export function useHeadingFocus<T extends HTMLElement = HTMLHeadingElement>(target: string, trigger = "") {
  const ref = useRef<T>(null)
  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(HEADING_FOCUS_KEY)
      if (!raw) return
      const mark = JSON.parse(raw) as { target?: unknown; at?: unknown }
      const fresh = typeof mark.at === "number" && Date.now() - mark.at < HEADING_FOCUS_TTL_MS
      if (fresh && mark.target !== target) return
      window.sessionStorage.removeItem(HEADING_FOCUS_KEY)
      if (fresh) ref.current?.focus()
    } catch {
      try {
        window.sessionStorage.removeItem(HEADING_FOCUS_KEY)
      } catch {
        // Storage blocked: nothing to clear.
      }
    }
  }, [target, trigger])
  return ref
}

/** Heading styles for a heading that receives focus from script. */
export const FOCUSABLE_HEADING =
  "rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-teal-700 focus-visible:ring-offset-4 dark:focus-visible:ring-teal-300 dark:focus-visible:ring-offset-slate-950"

export function TierBadge({ tier }: { tier: string | null }) {
  const key = tier ?? ""
  return (
    <span className={cn(PILL, TIER_CLASSES[key] ?? TIER_CLASSES.hold)}>{tierLabel(tier)}</span>
  )
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn(PILL, STATUS_CLASSES[status] ?? STATUS_CLASSES.new)}>{statusLabel(status)}</span>
  )
}

/**
 * A persistent polite live region. Render it once per page and feed it through
 * `useAnnouncer`; the element exists from first paint so assistive technology
 * is already watching when a message arrives.
 */
export function useAnnouncer() {
  const [message, setMessage] = useState("")
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const announce = useCallback((text: string) => {
    if (timerRef.current) clearTimeout(timerRef.current)
    // Clear first so repeating the same message still registers as a change.
    setMessage("")
    timerRef.current = setTimeout(() => setMessage(text), 60)
  }, [])

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  return { message, announce }
}

export function LiveRegion({ message }: { message: string }) {
  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  )
}

type CopyButtonProps = {
  /** The text placed on the clipboard. */
  value: string | null | undefined
  /** Visible button text, e.g. "Copy email". */
  label: string
  /** What the live region says on success, e.g. "Email body copied". */
  announcement: string
  onAnnounce: (message: string) => void
  variant?: "default" | "outline" | "secondary" | "ghost"
  size?: "default" | "sm" | "lg"
  className?: string
}

export function CopyButton({
  value,
  label,
  announcement,
  onAnnounce,
  variant = "outline",
  size = "sm",
  className,
}: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle")
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current)
  }, [])

  const handleCopy = async () => {
    if (!value) return

    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable")
      }
      await navigator.clipboard.writeText(value)
      setState("copied")
      onAnnounce(`${announcement}.`)
    } catch {
      setState("error")
      onAnnounce(`${label} failed. Select the text and copy it manually.`)
    }

    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setState("idle"), 2500)
  }

  return (
    <Button
      type="button"
      variant={state === "copied" ? "default" : variant}
      size={size}
      onClick={handleCopy}
      disabled={!value}
      className={className}
    >
      {state === "copied" ? (
        <Check className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Copy className="h-4 w-4" aria-hidden="true" />
      )}
      {state === "copied" ? "Copied" : state === "error" ? `${label} failed` : label}
    </Button>
  )
}
