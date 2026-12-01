/**
 * Shown the moment a course link is pressed, while the server prepares the page. Next.js prefetches
 * this shell, so navigation responds at once instead of waiting with the old page frozen.
 * Decorative blocks are hidden from assistive technology; the status line announces the wait.
 */
export function CourseLoading() {
  const bar = "rounded bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800"
  return (
    <div className="min-h-dvh w-full bg-white dark:bg-slate-950">
      <p role="status" className="sr-only">Loading</p>
      <div aria-hidden="true">
        <div className="border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-6">
          <div className="flex items-center gap-4">
            <div className={`${bar} h-10 w-10 rounded-xl`} />
            <div className={`${bar} h-5 w-56`} />
          </div>
          <div className="mt-4 flex gap-2">
            {[0, 1, 2, 3].map((i) => <div key={i} className={`${bar} h-9 w-24`} />)}
          </div>
        </div>
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
          <div className={`${bar} h-4 w-32`} />
          <div className={`${bar} mt-4 h-9 w-3/4`} />
          <div className="mt-8 space-y-3">
            {[100, 96, 92, 98, 70].map((w, i) => <div key={i} className={bar + " h-4"} style={{ width: `${w}%` }} />)}
          </div>
          <div className={`${bar} mt-10 h-48 w-full rounded-xl`} />
        </div>
      </div>
    </div>
  )
}
