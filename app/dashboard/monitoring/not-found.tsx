import Link from "next/link"
import { Screen } from "@/components/monitoring/parts"
import { muted, primaryButton } from "@/components/monitoring/styles"
import { MONITORING_PATH } from "@/lib/monitoring/view"

export default function MonitorNotFound() {
  return (
    <Screen>
      <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">We could not find that</h1>
      <p className={`${muted} mt-3 text-base`}>The page may no longer be monitored, or it belongs to another account.</p>
      <Link href={MONITORING_PATH} className={`${primaryButton} mt-6`}>Go to page monitoring</Link>
    </Screen>
  )
}
