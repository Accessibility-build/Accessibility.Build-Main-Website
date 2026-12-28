import { cn } from "@/lib/utils"
import type { CellStatus } from "./types"

// A small shape that sits next to each status word in the matrix and its legend. Every status has
// its own shape as well as its own colour (solid square, half square, ring, dashed ring, nothing),
// and the word is always printed beside it, so neither colour nor shape is the only cue.
// Decorative: aria-hidden.

const SHAPE: Record<CellStatus, string> = {
  fail: "rounded-[3px] bg-teal-700 dark:bg-teal-400",
  "fail-off":
    "rounded-[3px] bg-[linear-gradient(to_right,#0f766e_50%,transparent_50%)] shadow-[inset_0_0_0_1.5px_#0f766e] dark:bg-[linear-gradient(to_right,#2dd4bf_50%,transparent_50%)] dark:shadow-[inset_0_0_0_1.5px_#2dd4bf]",
  review: "rounded-full shadow-[inset_0_0_0_2px_#b45309] dark:shadow-[inset_0_0_0_2px_#fbbf24]",
  "review-off": "rounded-full border-2 border-dashed border-amber-700 dark:border-amber-400",
  none: "",
}

export function StatusMark({ status, className }: { status: CellStatus; className?: string }) {
  if (status === "none") return null
  return <span aria-hidden="true" className={cn("inline-block h-3 w-3 shrink-0 [forced-color-adjust:none]", SHAPE[status], className)} />
}
