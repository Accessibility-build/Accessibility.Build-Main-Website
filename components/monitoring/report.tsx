"use client"

import { useRouter } from "next/navigation"
import { KnownChanges } from "@/components/tools/url-auditor/audit-changes"
import { AuditReport } from "@/components/tools/url-auditor/audit-report"
import type { MonitorReport } from "@/lib/monitoring/dashboard"
import { MONITORING_PATH, monitorPath, reportPath } from "@/lib/monitoring/view"
import { Screen, Trail } from "./parts"
import { When } from "./when"

/** One audit of a monitored page, in full. The report itself is the auditor's. */
export function MonitorReportView({ report }: { report: MonitorReport }) {
  const router = useRouter()
  const { page, audit, changes } = report
  return (
    <Screen>
      <Trail items={[{ label: "Page monitoring", href: MONITORING_PATH }, { label: page.name, href: monitorPath(page.id) }]} />
      <h1 className="mb-8 text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">Audit of <When at={audit.processingCompletedAt ?? audit.createdAt} day /></h1>
      <AuditReport audit={audit} changes={changes ? <KnownChanges changes={changes} onOpen={(auditId) => router.push(reportPath(page.id, auditId))} /> : undefined} />
    </Screen>
  )
}
