"use client"

import type { UrlAuditResult } from "@/lib/url-accessibility-auditor-types"
import type { AuditFinding } from "@/lib/url-audit/types"
import { hostOf } from "./meta"

// Report downloads. The spreadsheet and PDF libraries load only when someone asks for a file.

function baseName(audit: UrlAuditResult): string {
  const day = (audit.processingCompletedAt ?? audit.createdAt).slice(0, 10)
  return `accessibility-audit-${hostOf(audit.url).replace(/[^a-z0-9.-]/gi, "-")}-${day}`
}

function rows(findings: AuditFinding[]) {
  return findings.map((finding) => ({
    Outcome: finding.outcome === "violation" ? "Violation" : "Needs review",
    Severity: finding.impact,
    Finding: finding.title,
    WCAG: finding.wcag.join(", ") || "Best practice",
    Level: finding.wcagLevel,
    Elements: finding.nodeCount,
    "Detected by": finding.source,
    Rule: finding.ruleId,
    "How to fix": finding.fix,
    "First selectors": finding.nodes
      .slice(0, 5)
      .map((node) => node.selector)
      .filter(Boolean)
      .join("\n"),
    "Learn more": finding.helpUrl,
  }))
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportCsv(audit: UrlAuditResult) {
  const data = rows(audit.findings ?? [])
  const headers = Object.keys(data[0] ?? { Finding: "" })
  const escape = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`
  const csv = [headers.map(escape).join(","), ...data.map((row) => headers.map((key) => escape(row[key as keyof typeof row])).join(","))].join("\r\n")
  download(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }), `${baseName(audit)}.csv`)
}

/** "1.4.3" becomes the axe tag "wcag143". */
const axeTag = (criterion: string) => `wcag${criterion.replace(/\./g, "")}`

function axeRule(finding: AuditFinding) {
  return {
    id: finding.ruleId,
    impact: finding.impact,
    help: finding.title,
    description: finding.description,
    helpUrl: finding.helpUrl,
    tags: finding.wcag.map(axeTag),
    /** Success criteria as plain numbers, for tools that do not read axe tags. */
    wcag: finding.wcag,
    wcagLevel: finding.wcagLevel,
    source: finding.source,
    category: finding.category,
    fix: finding.fix,
    /** Every affected element. `nodes` lists the first few, as in the report. */
    nodeCount: finding.nodeCount,
    nodes: finding.nodes.map((node) => ({
      target: [node.selector],
      html: node.html,
      ...(node.note ? { failureSummary: node.note } : {}),
    })),
  }
}

/**
 * The audit in the form axe-core writes its results: `{ violations: [...] }`, one entry per failing
 * rule with `id`, `impact`, `help`, `description`, `helpUrl`, `tags` and `nodes`. Items a person
 * has to judge go under `incomplete`, axe's own name for them, so nothing unconfirmed is counted
 * as a violation. The Accessibility Report Generator (/tools/accessibility-report-generator)
 * imports this file as it is. Pure, so it can be checked without a browser.
 */
export function auditToAxeJson(audit: UrlAuditResult) {
  const findings = audit.findings ?? []
  return {
    testEngine: { name: "accessibility.build URL Accessibility Auditor", version: audit.extras?.engine.axeVersion ? `axe-core ${audit.extras.engine.axeVersion}` : "axe-core" },
    testRunner: { name: "accessibility.build" },
    url: audit.url,
    title: audit.title ?? "",
    timestamp: audit.processingCompletedAt ?? audit.createdAt,
    overallScore: audit.overallScore ?? null,
    counts: {
      failingRules: audit.totalViolations ?? 0,
      critical: audit.criticalCount ?? 0,
      serious: audit.seriousCount ?? 0,
      moderate: audit.moderateCount ?? 0,
      minor: audit.minorCount ?? 0,
      needsReview: audit.reviewCount ?? 0,
    },
    notice: "Automated results. They cover part of WCAG only; verify each finding before quoting it.",
    violations: findings.filter((finding) => finding.outcome === "violation").map(axeRule),
    incomplete: findings.filter((finding) => finding.outcome === "review").map(axeRule),
  }
}

export function exportJson(audit: UrlAuditResult) {
  const json = JSON.stringify(auditToAxeJson(audit), null, 2)
  download(new Blob([json], { type: "application/json;charset=utf-8" }), `${baseName(audit)}.json`)
}

export async function exportXlsx(audit: UrlAuditResult) {
  const XLSX = await import("xlsx")
  const workbook = XLSX.utils.book_new()
  const summary = [
    { Field: "Page", Value: audit.url },
    { Field: "Title", Value: audit.title ?? "" },
    { Field: "Scanned", Value: new Date(audit.processingCompletedAt ?? audit.createdAt).toLocaleString("en-GB") },
    { Field: "Score", Value: audit.overallScore ?? "" },
    { Field: "Failing rules", Value: audit.totalViolations ?? 0 },
    { Field: "Critical", Value: audit.criticalCount ?? 0 },
    { Field: "Serious", Value: audit.seriousCount ?? 0 },
    { Field: "Moderate", Value: audit.moderateCount ?? 0 },
    { Field: "Minor", Value: audit.minorCount ?? 0 },
    { Field: "To review", Value: audit.reviewCount ?? 0 },
    { Field: "Engine", Value: "axe-core plus accessibility.build keyboard, reflow, text spacing, motion and page checks" },
  ]
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(summary), "Summary")
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows(audit.findings ?? [])), "Findings")
  if (audit.extras) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(audit.extras.coverage.map((entry) => ({ Criterion: entry.sc, Title: entry.title, Level: entry.level, Status: entry.status, Findings: entry.findings }))),
      "WCAG coverage",
    )
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(audit.extras.manualChecks.map((check) => ({ Check: check.title, WCAG: check.sc.join(", "), Why: check.reason, Steps: check.steps.join("\n") }))),
      "Manual checks",
    )
  }
  XLSX.writeFile(workbook, `${baseName(audit)}.xlsx`)
}

export async function exportPdf(audit: UrlAuditResult) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")])
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" })
  doc.setProperties({ title: `Accessibility audit: ${audit.title ?? audit.url}`, subject: audit.url, creator: "accessibility.build" })
  doc.setFontSize(18)
  doc.text("Accessibility audit", 14, 18)
  doc.setFontSize(10)
  doc.text(audit.url, 14, 25)
  doc.text(
    `Score ${audit.overallScore ?? "-"}/100   Failing rules ${audit.totalViolations ?? 0} (critical ${audit.criticalCount ?? 0}, serious ${audit.seriousCount ?? 0}, moderate ${audit.moderateCount ?? 0}, minor ${audit.minorCount ?? 0})   To review ${audit.reviewCount ?? 0}`,
    14,
    31,
  )
  doc.text(`Scanned ${new Date(audit.processingCompletedAt ?? audit.createdAt).toLocaleString("en-GB")} with axe-core and accessibility.build checks. Automated results; verify before quoting.`, 14, 37)

  autoTable(doc, {
    startY: 43,
    head: [["Outcome", "Severity", "Finding", "WCAG", "Elements", "How to fix", "First selector"]],
    body: (audit.findings ?? []).map((finding) => [
      finding.outcome === "violation" ? "Violation" : "Review",
      finding.impact,
      finding.title,
      finding.wcag.join(", ") || "Best practice",
      String(finding.nodeCount),
      finding.fix,
      finding.nodes[0]?.selector ?? "",
    ]),
    styles: { fontSize: 7.5, cellPadding: 1.8, overflow: "linebreak" },
    headStyles: { fillColor: [15, 118, 110] },
    columnStyles: { 0: { cellWidth: 18 }, 1: { cellWidth: 17 }, 2: { cellWidth: 58 }, 3: { cellWidth: 20 }, 4: { cellWidth: 15 }, 5: { cellWidth: 90 }, 6: { cellWidth: 51 } },
  })
  doc.save(`${baseName(audit)}.pdf`)
}
