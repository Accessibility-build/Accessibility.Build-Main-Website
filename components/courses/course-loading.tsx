/**
 * Placeholder for the course content column while the next course page loads. The header,
 * sections and outline stay in place (CourseWorkspaceFrame); only the content area changes.
 * The blocks are decorative; the frame's status line announces the wait.
 */
export function CourseContentLoading() {
  const bar = "rounded bg-slate-200 motion-safe:animate-pulse dark:bg-slate-800"
  return (
    <div aria-hidden="true" data-course-loading className="mx-auto w-full max-w-3xl py-4">
      <div className={`${bar} h-4 w-32`} />
      <div className={`${bar} mt-4 h-9 w-3/4`} />
      <div className="mt-8 space-y-3">
        {[100, 96, 92, 98, 70].map((w, i) => <div key={i} className={bar + " h-4"} style={{ width: `${w}%` }} />)}
      </div>
      <div className={`${bar} mt-10 h-48 w-full rounded-xl`} />
    </div>
  )
}
