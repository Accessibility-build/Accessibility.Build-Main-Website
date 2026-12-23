import type { Metadata } from "next"
import { MonitoringHomeView } from "@/components/monitoring/home"
import { loadHome } from "@/lib/monitoring/dashboard"
import { monitoringAccount } from "@/lib/monitoring/page-account"
import { MONITORING_PATH } from "@/lib/monitoring/view"

export const metadata: Metadata = { title: "Page Monitoring | Accessibility.build", robots: { index: false, follow: false } }

export default async function MonitoringPage() {
  const user = await monitoringAccount(MONITORING_PATH)
  return <MonitoringHomeView home={await loadHome(user)} />
}
