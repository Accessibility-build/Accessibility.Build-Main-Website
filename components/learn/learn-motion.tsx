"use client"

import type { ReactNode } from "react"
import { MotionConfig } from "framer-motion"

/**
 * Wraps every /learn page (see app/learn/layout.tsx). With reducedMotion="user", framer-motion
 * reads the visitor's "reduce motion" setting: when it is on, every motion.* element below skips
 * its movement (slides, scales, layout shifts) and keeps only fades. CSS animations and
 * transitions are already stopped by the prefers-reduced-motion rule in app/globals.css.
 *
 * A separate client component because the layout exports metadata and so must stay on the server.
 */
export function LearnMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
