import type { Metadata } from "next"
import { MonitorSetup } from "@/components/monitoring/setup"
import { accountView } from "@/lib/monitoring/dashboard"
import { monitoringAccount } from "@/lib/monitoring/page-account"
import { NEW_MONITOR_PATH } from "@/lib/monitoring/view"

export const metadata: Metadata = { title: "Monitor a Page | Accessibility.build", robots: { index: false, follow: false } }

export default async function NewMonitorPage() {
  return <MonitorSetup {...accountView(await monitoringAccount(NEW_MONITOR_PATH))} />
}
