import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageDetailView } from "@/components/monitoring/page-detail"
import { loadPage } from "@/lib/monitoring/dashboard"
import { monitoringAccount } from "@/lib/monitoring/page-account"
import { monitorPath } from "@/lib/monitoring/view"

export const metadata: Metadata = { title: "Monitored Page | Accessibility.build", robots: { index: false, follow: false } }

export default async function MonitoredPagePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const detail = await loadPage(await monitoringAccount(monitorPath(id)), id)
  if (!detail) notFound()
  return <PageDetailView detail={detail} />
}
