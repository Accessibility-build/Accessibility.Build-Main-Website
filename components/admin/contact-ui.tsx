import type { ContactState } from "@/lib/contact/states"
import { cn } from "@/lib/utils"

const STATE_CLASSES: Record<ContactState, string> = {
  "needs-reply": "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
  answered: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
  client: "border-teal-300 bg-teal-50 text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200",
  closed: "border-slate-300 bg-slate-50 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300",
}

/** The status of one contact, as text in a bordered chip (never colour alone). */
export function ContactStateBadge({ state, label, className }: { state: ContactState; label: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-semibold",
        STATE_CLASSES[state],
        className,
      )}
    >
      {label}
    </span>
  )
}
