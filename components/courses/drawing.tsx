"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Maximize2, X } from "lucide-react"
import { drawingScale } from "@/lib/courses/drawing-scale"
import { cn } from "@/lib/utils"

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-blue-300 dark:focus-visible:ring-offset-slate-950"

/** Below this, in CSS px, the smallest words in a drawing are hard to read, so a larger view is offered. */
const READABLE = 12
/** The size the smallest words get in the larger view. */
const COMFORTABLE = 16

/**
 * Course drawings keep their proportions, so on a phone their labels shrink with them. When the smallest
 * words fall under a readable size this adds a button that opens the drawing at full size in a dialog that
 * scrolls. The drawing is hidden from assistive technology; its alt text is read instead, in both places.
 */
export function LargerDrawing({ width, smallest, label, alt, drawing, children }: { width: number; smallest: number | null; label: string; alt: string; drawing: ReactNode; children: ReactNode }) {
  const holder = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [small, setSmall] = useState(false)
  const [open, setOpen] = useState(false)
  const id = useId()
  const title = label.replace(/\*\*|`/g, "")
  useEffect(() => {
    const el = holder.current
    if (!el || !width || smallest === null) return
    const measure = () => {
      const shown = el.querySelector("svg")?.getBoundingClientRect().width ?? 0
      setSmall(shown > 0 && (shown / width) * smallest < READABLE)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    measure()
    return () => observer.disconnect()
  }, [width, smallest])
  const full = width && smallest ? Math.round(width * Math.max(1, COMFORTABLE / smallest)) : width
  return (
    <div ref={holder}>
      {children}
      {small ? (
        <div className="border-t border-slate-200 bg-white px-3 py-2 dark:border-slate-800">
          <button type="button" onClick={() => { setOpen(true); dialog.current?.showModal() }} className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-sm font-semibold text-blue-800 underline underline-offset-2 hover:decoration-2", ring)}>
            <Maximize2 aria-hidden="true" focusable="false" className="h-4 w-4 shrink-0" />
            {/* Several of these can be on a page, so each name says which drawing it opens. */}
            <span>View larger<span className="sr-only">: {title.split(/(?<=[.!?])\s/)[0]}</span></span>
          </button>
        </div>
      ) : null}
      {/* A native dialog: the page behind is inert, Escape closes it and focus returns to the button. */}
      <dialog ref={dialog} aria-labelledby={`${id}-title`} onClose={() => setOpen(false)} className="m-0 h-[100dvh] max-h-none w-screen max-w-none bg-white p-0 text-slate-900 backdrop:bg-slate-950/70">
        {open ? (
          <div className="flex h-full flex-col">
            <div className="flex items-start justify-between gap-3 border-b border-slate-300 p-3">
              <h2 id={`${id}-title`} className="text-base font-semibold leading-snug">{title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-slate-500 bg-white px-3 text-sm font-semibold text-slate-900 hover:bg-slate-50", ring)}><X aria-hidden="true" focusable="false" className="h-4 w-4" />Close</button>
            </div>
            <div role="region" aria-label="Drawing at full size, scrolls in both directions" tabIndex={0} className={cn("relative min-h-0 flex-1 overflow-auto overscroll-contain p-3", ring)}>
              <div role="img" aria-label={alt} style={{ width: full }} className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full">{drawing}</div>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  )
}

/** A drawing stored as SVG text in the private course data. It is validated when the course is seeded. */
export function Drawing({ svg, alt, label, className }: { svg: string; alt: string; label: string; className?: string }) {
  const markup = { __html: svg.trim().replace(/^<svg\b/, '<svg aria-hidden="true" focusable="false"') }
  // Ids inside a drawing (gradients, patterns) would repeat in the larger copy, so that copy gets its own.
  const copy = { __html: markup.__html.replace(/\bid="([^"]+)"/g, 'id="$1-large"').replace(/url\(#([^)]+)\)/g, "url(#$1-large)").replace(/href="#([^"]+)"/g, 'href="#$1-large"') }
  const { width, smallest } = drawingScale(svg)
  return (
    <LargerDrawing width={width} smallest={smallest} label={label} alt={alt} drawing={<div className="[&>svg]:block [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={copy} />}>
      <div role="img" aria-label={alt} className={className} dangerouslySetInnerHTML={markup} />
    </LargerDrawing>
  )
}
