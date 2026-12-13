"use client"

// The only module on the research pages and the ROI calculator that imports recharts.
// It is never imported statically: components/research/lazy-recharts.tsx loads it with
// next/dynamic when a chart comes near the viewport, so recharts stays out of the first load.
// Add a component here (and nowhere else) when a chart needs one that is not listed.

import type { ReactNode } from "react"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

export const rechartsKit = {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
}

export type RechartsKit = typeof rechartsKit

/** Hands the real recharts components to a render function, so chart JSX stays where it is written. */
export default function RechartsKitRenderer({ children }: { children: (kit: RechartsKit) => ReactNode }) {
  return <>{children(rechartsKit)}</>
}
