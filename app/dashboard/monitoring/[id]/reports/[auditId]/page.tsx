import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MonitorReportView } from "@/components/monitoring/report"
import { loadReport } from "@/lib/monitoring/dashboard"
import { monitoringAccount } from "@/lib/monitoring/page-account"
import { reportPath } from "@/lib/monitoring/view"

export const metadata: Metadata = { title: "Monitoring Report | Accessibility.build", robots: { index: false, follow: false } }

export default async function MonitorReportPage({ params }: { params: Promise<{ id: string; auditId: string }> }) {
  const { id, auditId } = await params
  const report = await loadReport(await monitoringAccount(reportPath(id, auditId)), id, auditId)
  if (!report) notFound()
  return <MonitorReportView report={report} />
}
