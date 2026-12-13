import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

// Evidence graphics added with the 2026-12 studies. SplitBoard sets two lines
// of authority side by side; ArchivePair shows what an archived page said
// before and after a dispute, quoted and linked to the capture rather than
// reproduced as a screenshot of someone else's site.

export interface SplitItem {
  /** Court or body, e.g. "Second Circuit". */
  who: string
  /** Case name, italicised in display. */
  name: string
  /** Citation and year. */
  cite: string
  /** One short line on what happened to it later, if anything. */
  later?: string
}

export function SplitBoard({
  title,
  lede,
  leftHeading,
  rightHeading,
  left,
  right,
  note,
}: {
  title: string
  lede: string
  leftHeading: string
  rightHeading: string
  left: SplitItem[]
  right: SplitItem[]
  note?: ReactNode
}) {
  const column = (heading: string, items: SplitItem[], side: "left" | "right") => (
    <section
      aria-label={heading}
      className="bg-white p-5 dark:bg-slate-900 sm:p-6"
    >
      <h3
        className={cn(
          "flex items-center gap-2 border-b pb-3 text-xs font-semibold uppercase tracking-[0.08em]",
          side === "left"
            ? "border-emerald-700/30 text-emerald-800 dark:border-emerald-400/30 dark:text-emerald-300"
            : "border-rose-700/30 text-rose-800 dark:border-rose-400/30 dark:text-rose-300",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block h-2.5 w-2.5",
            side === "left" ? "rounded-full bg-emerald-700 dark:bg-emerald-400" : "rotate-45 bg-rose-700 dark:bg-rose-400",
          )}
        />
        {heading}
        <span className="ml-auto font-mono tabular-nums">{items.length}</span>
      </h3>
      <ul className="mt-4 space-y-4">
        {items.map((item) => (
          <li key={item.name + item.cite}>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.who}</p>
            <p className="text-[0.95rem] leading-6 text-slate-700 dark:text-slate-300">
              <i>{item.name}</i>, {item.cite}
            </p>
            {item.later ? (
              <p className="mt-0.5 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.later}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  )

  return (
    <figure className="not-prose my-10">
      <figcaption className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">{title}</figcaption>
      <p className="mb-5 max-w-[62ch] text-sm leading-6 text-slate-600 dark:text-slate-400">{lede}</p>
      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 dark:border-slate-800 dark:bg-slate-800 md:grid-cols-2">
        {column(leftHeading, left, "left")}
        {column(rightHeading, right, "right")}
      </div>
      {note ? <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">{note}</p> : null}
    </figure>
  )
}

export interface ArchiveCapture {
  /** Human date, e.g. "22 September 2020". */
  date: string
  /** Short label, e.g. "Two days before the suit". */
  label: string
  /** The archived URL, shown as the address. */
  address: string
  /** Full Wayback Machine URL with its 14-digit timestamp. */
  href: string
  /** What the capture shows, in our words or as a short quotation. */
  body: ReactNode
  tone?: "before" | "after"
}

export function ArchivePair({
  title,
  lede,
  captures,
  note,
}: {
  title: string
  lede: string
  captures: ArchiveCapture[]
  note?: ReactNode
}) {
  return (
    <figure className="not-prose my-10">
      <figcaption className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">{title}</figcaption>
      <p className="mb-5 max-w-[62ch] text-sm leading-6 text-slate-600 dark:text-slate-400">{lede}</p>
      <ol className="grid grid-cols-1 gap-5 md:grid-cols-2" role="list">
        {captures.map((c) => (
          <li
            key={c.href}
            className="min-w-0 overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            {/* A drawn browser bar: decorative, the address is repeated as text below. */}
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
              <span aria-hidden="true" className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-600" />
              </span>
              <span className="min-w-0 flex-1 truncate rounded bg-white px-2 py-0.5 font-mono text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                {c.address}
              </span>
            </div>
            <div className="p-5">
              <p
                className={cn(
                  "text-xs font-semibold uppercase tracking-[0.08em]",
                  c.tone === "after" ? "text-amber-800 dark:text-amber-300" : "text-slate-600 dark:text-slate-400",
                )}
              >
                {c.label}
              </p>
              <p className="mt-1 font-mono text-sm tabular-nums text-slate-900 dark:text-white">{c.date}</p>
              <div className="mt-3 text-[0.95rem] leading-6 text-slate-700 dark:text-slate-300">{c.body}</div>
              <p className="mt-4 text-sm">
                <a
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-teal-800 underline decoration-teal-800/30 underline-offset-2 hover:decoration-teal-800 dark:text-teal-300 dark:decoration-teal-300/30"
                >
                  Open the archived capture<span className="sr-only"> from {c.date} (opens in a new tab)</span>
                </a>
              </p>
            </div>
          </li>
        ))}
      </ol>
      {note ? <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">{note}</p> : null}
    </figure>
  )
}

/**
 * An original drawing of a video frame with captions, labelling the three kinds
 * of non-dialogue information a caption track has to carry. The caption lines
 * are invented examples; nothing here is a still from any real programme.
 */
export function CaptionAnatomy({
  title,
  lede,
  parts,
  note,
}: {
  title: string
  lede: string
  parts: { cue: string; label: string; detail: string }[]
  note?: ReactNode
}) {
  return (
    <figure className="not-prose my-10">
      <figcaption className="mb-1 text-lg font-semibold text-slate-900 dark:text-white">{title}</figcaption>
      <p className="mb-5 max-w-[62ch] text-sm leading-6 text-slate-600 dark:text-slate-400">{lede}</p>
      <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800">
        <div aria-hidden="true" className="relative aspect-[16/7] bg-slate-900">
          <svg viewBox="0 0 800 350" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="caption-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#334155" />
                <stop offset="1" stopColor="#0f172a" />
              </linearGradient>
            </defs>
            <rect width="800" height="350" fill="url(#caption-sky)" />
            <rect x="80" y="70" width="180" height="200" rx="4" fill="#1e293b" />
            <rect x="110" y="110" width="50" height="160" fill="#475569" />
            <circle cx="150" cy="190" r="4" fill="#cbd5e1" />
            <circle cx="520" cy="130" r="34" fill="#64748b" />
            <rect x="480" y="166" width="80" height="110" rx="30" fill="#64748b" />
            <rect x="0" y="276" width="800" height="74" fill="#020617" opacity="0.6" />
          </svg>
          <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-1 px-4 sm:bottom-5">
            {parts.map((p) => (
              <span
                key={p.cue}
                className="rounded bg-black/85 px-2 py-0.5 font-mono text-xs text-white sm:text-sm"
              >
                {p.cue}
              </span>
            ))}
          </div>
        </div>
        <ul className="grid grid-cols-1 divide-y divide-slate-200 bg-white text-sm dark:divide-slate-800 dark:bg-slate-900 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {parts.map((p) => (
            <li key={p.label} className="p-4">
              <p className="font-mono text-xs text-slate-600 dark:text-slate-400">{p.cue}</p>
              <p className="mt-1 font-semibold text-slate-900 dark:text-white">{p.label}</p>
              <p className="mt-1 leading-6 text-slate-700 dark:text-slate-300">{p.detail}</p>
            </li>
          ))}
        </ul>
      </div>
      {note ? <p className="mt-3 text-xs leading-5 text-slate-600 dark:text-slate-400">{note}</p> : null}
    </figure>
  )
}
