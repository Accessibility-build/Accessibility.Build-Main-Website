"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useDemoLog } from "@/components/guides/demo/guide-demo"
import { IsolatedDemoFrame } from "@/components/guides/demo/isolated-demo-frame"
import { cn } from "@/lib/utils"

/** Parts every guide demo shares: in-text link style, the example panel, and the sandboxed broken example. */

export const demoLink =
  "font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-400"

/** Focus ring for hand-built controls inside an example. */
export const demoFocus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:focus-visible:outline-blue-400"

/**
 * Text for a polite status, set once the reader changes something and then
 * stops, so dragging a slider does not announce every step. Silent on load.
 */
export function useSettledResult(result: string) {
  const [spoken, setSpoken] = useState("")
  const last = useRef(result)
  useEffect(() => {
    if (last.current === result) return
    const timer = setTimeout(() => {
      last.current = result
      setSpoken(result)
    }, 700)
    return () => clearTimeout(timer)
  }, [result])
  return spoken
}

/** The white panel an accessible example sits in, so it reads as a page inside the guide. */
export function ExamplePage({
  label = "Example page",
  children,
  className,
}: {
  label?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-300 bg-white p-5 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100",
        className,
      )}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

/**
 * A deliberately broken example in its sandboxed frame, wired to the demo's log,
 * with a reset button outside the frame so the reader can always get out.
 *
 * Markup rules for the body: no landmarks, no h1 or h2 (start at h3), and no
 * static axe violations, because scanners read frames as part of the page.
 */
export function BrokenExample({
  title,
  body,
  css,
  script,
  minHeight = 300,
}: {
  /** What it is, for the frame's name: "Broken modal example". */
  title: string
  body: string
  css?: string
  script?: string
  minHeight?: number
}) {
  const log = useDemoLog()
  const [run, setRun] = useState(0)

  return (
    <div>
      <IsolatedDemoFrame
        key={run}
        title={`${title} (sandboxed, broken on purpose)`}
        body={body}
        css={css}
        script={script}
        minHeight={minHeight}
        onLog={log}
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 whitespace-normal py-1.5 text-left"
          onClick={() => {
            setRun((n) => n + 1)
            log("Reset: the broken example started again.")
          }}
        >
          <RotateCcw aria-hidden="true" />
          Reset the broken example
        </Button>
        <p className="text-xs text-muted-foreground">Lives outside the frame, so you can always get out.</p>
      </div>
    </div>
  )
}
