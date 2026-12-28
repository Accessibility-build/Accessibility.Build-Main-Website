export const wRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"
export const wButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-slate-500 bg-white px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-slate-50 dark:border-slate-500 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800 ${wRing}`
export const wPanel = "rounded-lg border border-slate-300 bg-white p-4 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
export const wLabel = "block text-sm font-semibold text-slate-900 dark:text-white"
// overflow-hidden: Safari lets the chosen option of a select run past its box, which makes a narrow page scroll sideways.
export const wInput = `mt-1 block min-h-11 w-full overflow-hidden text-ellipsis rounded-md border border-slate-500 bg-white px-3 py-2 text-base text-slate-950 dark:bg-slate-900 dark:text-white ${wRing}`
export const wPass = "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-sm font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
export const wFail = "inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-sm font-semibold text-red-800 dark:bg-red-950 dark:text-red-200"
// Columns follow the room a tool has, not the window: with the course outline open and the text at 150%, a tool on a
// 1280 px laptop has 354 px. One column, or two when each is at least 15rem wide.
export const wPair = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(15rem,calc(50%_-_0.5rem))),1fr))] gap-4"
