import type { ReactNode } from "react"
import { notFound } from "next/navigation"
import { MONITORING_ON } from "@/lib/monitoring/switch"

export default function MonitoringLayout({ children }: { children: ReactNode }) {
  if (!MONITORING_ON) notFound()
  return children
}
