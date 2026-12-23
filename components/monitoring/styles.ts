import { cn } from "@/lib/utils"

// Class names and words shared by the screens under /dashboard/monitoring, in a file of their own
// because server and client components both read them. They follow the account dashboard's look
// (components/dashboard/dashboard-view.tsx): slate, one blue, 44px targets.

export const focus = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
export const primaryButton = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 aria-disabled:cursor-default dark:bg-blue-400 dark:text-slate-950 dark:hover:bg-blue-300", focus)
export const quietButton = cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 aria-disabled:cursor-default dark:border-slate-600 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-900", focus)
export const inlineLink = cn("rounded-sm font-medium text-blue-700 underline underline-offset-4 hover:text-blue-900 dark:text-blue-300 dark:hover:text-blue-200", focus)
export const muted = "text-sm leading-relaxed text-slate-600 dark:text-slate-400"
export const card = "min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 sm:p-6"

export const plural = (n: number, word: string) => `${n.toLocaleString("en")} ${n === 1 ? word : `${word}s`}`
export const strip = "grid grid-cols-2 gap-x-6 gap-y-6 rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-900/50 sm:p-6 lg:grid-cols-4"
