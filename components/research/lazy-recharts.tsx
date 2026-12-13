"use client"

import dynamic from "next/dynamic"
import { useEffect, useRef, useState, type ReactNode } from "react"
import type { RechartsKit } from "./recharts-kit"

/**
 * Draws a recharts chart without putting recharts in the page's first load.
 *
 * Put it inside the element that already gives the chart its size (every chart on the
 * research pages sits in a box with a fixed height and role="img"). It fills that box
 * with a quiet placeholder, so nothing moves when the chart arrives, and fetches the
 * chart code with next/dynamic only once the box is within 600px of the viewport. A box
 * that is display:none (the desktop-only charts on a phone) never fetches it at all.
 *
 * The chart is an enhancement: the role="img" label on the parent and the data table and
 * CSV in ChartSection carry the same information and do not wait for this.
 *
 *   <LazyRecharts>
 *     {({ ResponsiveContainer, BarChart, Bar }) => (
 *       <ResponsiveContainer width="100%" height="100%">...</ResponsiveContainer>
 *     )}
 *   </LazyRecharts>
 */

function ChartPlaceholder() {
  return <div aria-hidden="true" className="h-full w-full rounded-md bg-slate-100 dark:bg-slate-800/60" />
}

const RechartsKitRenderer = dynamic<{ children: (kit: RechartsKit) => ReactNode }>(
  () => import("./recharts-kit"),
  { ssr: false, loading: () => <ChartPlaceholder /> },
)

export function LazyRecharts({ children }: { children: (kit: RechartsKit) => ReactNode }) {
  const boxRef = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const box = boxRef.current
    if (!box || near) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: "600px 0px" },
    )
    observer.observe(box)
    return () => observer.disconnect()
  }, [near])

  return (
    <div ref={boxRef} className="h-full w-full">
      {near ? <RechartsKitRenderer>{children}</RechartsKitRenderer> : <ChartPlaceholder />}
    </div>
  )
}

/**
 * Legend label in the text colour. recharts colours legend text with the series colour,
 * which fails 4.5:1 for most chart palettes; the swatch beside it still carries the colour.
 * Use as <Legend formatter={(value) => chartLegendText(label)} />.
 */
export function chartLegendText(label: ReactNode) {
  return <span className="text-slate-700 dark:text-slate-300">{label}</span>
}
