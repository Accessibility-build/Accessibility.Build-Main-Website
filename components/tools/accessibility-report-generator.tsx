"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { 
  FileText, 
  Download, 
  Upload,
  Plus,
  Trash2,
  Eye,
  Settings,
  FileSpreadsheet,
  FileCode,
  AlertCircle,
  CheckCircle,
  XCircle,
  Info,
  Sparkles
} from "lucide-react"
import { 
  generateReportHTML, 
  generateReportMarkdown,
  type ReportData
} from "@/lib/report-generator-templates"
import { formatStatementDate, safeHref, toIsoDate } from "@/lib/accessibility-statement-templates"
import { wcagCriteria } from "@/lib/wcag-data"

// The spreadsheet and PDF libraries load only when someone asks for that file.

type Impact = 'critical' | 'serious' | 'moderate' | 'minor'

interface Violation {
  id: string
  description: string
  impact: Impact
  wcagCriteria: string[]
  elementCount?: number
  fixSuggestion?: string
  /** A link to guidance on the rule, kept apart from the fix. */
  reference?: string
}

const IMPACTS: Impact[] = ['critical', 'serious', 'moderate', 'minor']
const MAX_IMPORT_BYTES = 5 * 1024 * 1024
const UNSUPPORTED_FILE =
  'This file could not be read. The generator accepts axe-core results as JSON, and the CSV file from the URL Accessibility Auditor.'

const CRITERIA_BY_NUMBER = new Map(wcagCriteria.map((criterion) => [criterion.number, criterion]))

/** "wcag143" (an axe tag) becomes "1.4.3". Tags that are not criteria, such as "cat.color" or "wcag2aa", return null. */
function criterionNumber(value: string): string | null {
  const trimmed = value.trim()
  const tag = /^wcag(\d)(\d)(\d{1,2})$/i.exec(trimmed)
  if (tag) return `${tag[1]}.${tag[2]}.${tag[3]}`
  const plain = /^(\d\.\d{1,2}\.\d{1,2})\b/.exec(trimmed)
  return plain ? plain[1] : null
}

/** Success criterion numbers from axe tags, a list of numbers or a comma-separated string. */
function criteriaFromImport(value: unknown): string[] {
  const parts = Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;]/) : []
  const numbers: string[] = []
  for (const part of parts) {
    const number = typeof part === 'string' ? criterionNumber(part) : null
    if (number && !numbers.includes(number)) numbers.push(number)
  }
  return numbers
}

/** "1.4.3" becomes "1.4.3 Contrast (Minimum) (Level AA)". Anything else is left as typed. */
export function describeCriterion(value: string): string {
  const trimmed = value.trim()
  const number = criterionNumber(trimmed)
  if (!number || trimmed !== number) return trimmed
  const criterion = CRITERIA_BY_NUMBER.get(number)
  if (criterion) return `${number} ${criterion.title} (Level ${criterion.level})`
  if (number === '4.1.1') return '4.1.1 Parsing (removed in WCAG 2.2)'
  return number
}

const describeCriteria = (criteria: string[]): string =>
  criteria.length > 0 ? criteria.map(describeCriterion).join('; ') : 'None listed'

function summarise(violations: Violation[]) {
  return {
    critical: violations.filter(v => v.impact === 'critical').length,
    serious: violations.filter(v => v.impact === 'serious').length,
    moderate: violations.filter(v => v.impact === 'moderate').length,
    minor: violations.filter(v => v.impact === 'minor').length
  }
}

const asText = (value: unknown): string => (typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '')

interface ImportResult {
  violations: Violation[]
  /** Findings with no usable severity, which were set to moderate. */
  defaultedImpact: number
  /** Rows left out because they are not confirmed violations. */
  skipped: number
  websiteUrl?: string
  organizationName?: string
  overallScore?: number
}

function toViolation(raw: Record<string, unknown>, index: number): { violation: Violation; defaulted: boolean } | null {
  const description = asText(raw.description) || asText(raw.help) || asText(raw.title)
  const id = asText(raw.id) || asText(raw.violationId) || asText(raw.ruleId) || `finding-${index + 1}`
  if (!description && !asText(raw.id)) return null

  const impact = asText(raw.impact).toLowerCase() as Impact
  const known = IMPACTS.includes(impact)
  const nodes = Array.isArray(raw.nodes) ? raw.nodes.length : 0
  const count = Number(raw.elementCount ?? raw.nodeCount) || nodes || 1
  const reference = safeHref(asText(raw.reference) || asText(raw.helpUrl))

  return {
    defaulted: !known,
    violation: {
      id,
      description: description || id,
      impact: known ? impact : 'moderate',
      wcagCriteria: criteriaFromImport(raw.wcagCriteria ?? raw.wcag ?? raw.tags),
      elementCount: Math.max(1, Math.floor(count)),
      fixSuggestion: asText(raw.fixSuggestion) || asText(raw.fix) || undefined,
      reference: reference ?? undefined
    }
  }
}

/** axe-core results (one object, or one per page) and this tool's own JSON shape. */
export function importFromJson(text: string): ImportResult | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  const pages = (Array.isArray(parsed) ? parsed : [parsed]).filter(
    (page): page is Record<string, unknown> =>
      Boolean(page) && typeof page === 'object' && Array.isArray((page as Record<string, unknown>).violations)
  )
  if (pages.length === 0) return null

  const byId = new Map<string, Violation>()
  let defaultedImpact = 0
  let index = 0
  for (const page of pages) {
    for (const entry of page.violations as unknown[]) {
      if (!entry || typeof entry !== 'object') continue
      const mapped = toViolation(entry as Record<string, unknown>, index)
      index += 1
      if (!mapped) continue
      const existing = byId.get(mapped.violation.id)
      if (existing) {
        // The same rule on another page: one finding, with the elements added up.
        existing.elementCount = (existing.elementCount || 1) + (mapped.violation.elementCount || 1)
        continue
      }
      if (mapped.defaulted) defaultedImpact += 1
      byId.set(mapped.violation.id, mapped.violation)
    }
  }

  const first = pages[0]
  const score = Number(first.overallScore)
  return {
    violations: [...byId.values()],
    defaultedImpact,
    skipped: 0,
    websiteUrl: asText(first.websiteUrl) || asText(first.url) || undefined,
    organizationName: asText(first.organizationName) || undefined,
    overallScore: Number.isFinite(score) && score > 0 && score <= 100 ? Math.round(score) : undefined
  }
}

function parseCsv(text: string): string[][] {
  const input = text.replace(/^﻿/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i]
    if (quoted) {
      if (char !== '"') field += char
      else if (input[i + 1] === '"') {
        field += '"'
        i += 1
      } else quoted = false
    } else if (char === '"') {
      quoted = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i += 1
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += char
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}

/** The CSV that the URL Accessibility Auditor downloads (components/tools/url-auditor/export.ts). */
export function importFromAuditorCsv(text: string): ImportResult | null {
  const rows = parseCsv(text)
  if (rows.length < 2) return null
  const headers = rows[0].map((header) => header.trim())
  const column = (name: string) => headers.indexOf(name)
  if (column('Finding') === -1 || column('Severity') === -1 || column('Rule') === -1) return null

  const violations: Violation[] = []
  let defaultedImpact = 0
  let skipped = 0
  rows.slice(1).forEach((cells, index) => {
    const cell = (name: string) => (column(name) === -1 ? '' : (cells[column(name)] ?? '').trim())
    if (cell('Outcome') && cell('Outcome').toLowerCase() !== 'violation') {
      skipped += 1
      return
    }
    const mapped = toViolation(
      {
        id: cell('Rule'),
        description: cell('Finding'),
        impact: cell('Severity'),
        wcagCriteria: cell('WCAG'),
        elementCount: cell('Elements'),
        fixSuggestion: cell('How to fix'),
        reference: cell('Learn more')
      },
      index
    )
    if (!mapped) return
    if (mapped.defaulted) defaultedImpact += 1
    violations.push(mapped.violation)
  })
  return { violations, defaultedImpact, skipped }
}

export default function AccessibilityReportGenerator() {
  const [reportData, setReportData] = useState<Partial<ReportData>>({
    organizationName: '',
    websiteUrl: '',
    reportDate: '',
    reportType: 'executive',
    overallScore: undefined,
    totalViolations: 0,
    violations: [],
    summary: {
      critical: 0,
      serious: 0,
      moderate: 0,
      minor: 0
    },
    recommendations: [],
    nextSteps: []
  })

  const [newViolation, setNewViolation] = useState<Partial<Violation>>({
    id: '',
    description: '',
    impact: 'moderate',
    wcagCriteria: [],
    elementCount: 1
  })

  const [inputMethod, setInputMethod] = useState<'manual' | 'import'>('manual')
  const [previewFormat, setPreviewFormat] = useState<'html' | 'markdown'>('html')
  // Results are announced through these, each next to the control that caused it.
  const [listStatus, setListStatus] = useState('')
  const [importStatus, setImportStatus] = useState('')
  const [reportStatus, setReportStatus] = useState('')
  const [isExporting, setIsExporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const violationsHeadingRef = useRef<HTMLHeadingElement>(null)
  const summaryHeadingRef = useRef<HTMLHeadingElement>(null)
  const hadPreview = useRef(false)

  const canPreview = Boolean(reportData.organizationName && reportData.websiteUrl)

  // Set after mount so the server and the browser never disagree about today's date.
  useEffect(() => {
    setReportData(prev => (prev.reportDate ? prev : { ...prev, reportDate: toIsoDate(new Date()) }))
  }, [])

  useEffect(() => {
    if (canPreview && !hadPreview.current) setReportStatus('Report generated. The preview updates as you edit.')
    if (!canPreview && hadPreview.current) setReportStatus('')
    hadPreview.current = canPreview
  }, [canPreview])

  // Sample data for demonstration
  const loadSampleData = () => {
    const sampleViolations: Violation[] = [
      {
        id: 'color-contrast',
        description: 'Elements must have sufficient color contrast. Text color #777777 on background #ffffff has insufficient contrast ratio of 4.48:1 (needs 4.5:1 for normal text).',
        impact: 'serious',
        wcagCriteria: ['1.4.3', '1.4.6'],
        elementCount: 12,
        fixSuggestion: 'Use darker text color such as #595959 to achieve 7:1 contrast ratio'
      },
      {
        id: 'image-alt',
        description: 'Images must have alternate text. Several decorative and informative images are missing alt attributes.',
        impact: 'critical',
        wcagCriteria: ['1.1.1'],
        elementCount: 8,
        fixSuggestion: 'Add descriptive alt text to informative images, use alt="" for decorative images'
      },
      {
        id: 'link-name',
        description: 'Links must have discernible text. Multiple links with text "click here" or "read more" lack context.',
        impact: 'serious',
        wcagCriteria: ['2.4.4', '4.1.2'],
        elementCount: 5,
        fixSuggestion: 'Use descriptive link text that indicates the destination, e.g., "Read our privacy policy"'
      },
      {
        id: 'heading-order',
        description: 'Heading levels should only increase by one. Page jumps from H1 to H3, skipping H2.',
        impact: 'moderate',
        wcagCriteria: ['1.3.1', '2.4.6'],
        elementCount: 3,
        fixSuggestion: 'Ensure heading levels follow a logical hierarchical order without skipping levels'
      },
      {
        id: 'form-label',
        description: 'Form elements must have labels. Email and phone input fields are missing associated labels.',
        impact: 'critical',
        wcagCriteria: ['1.3.1', '3.3.2', '4.1.2'],
        elementCount: 2,
        fixSuggestion: 'Add <label> elements with for attribute matching the input id'
      },
      {
        id: 'focus-visible',
        description: 'Focus indicator is not clearly visible on interactive elements. Custom styling removes default focus outline.',
        impact: 'serious',
        wcagCriteria: ['2.4.7', '2.4.11'],
        elementCount: 15,
        fixSuggestion: 'Add visible focus styles using CSS :focus-visible pseudo-class'
      },
      {
        id: 'button-name',
        description: 'Buttons must have discernible text. Icon-only buttons lack accessible names.',
        impact: 'serious',
        wcagCriteria: ['4.1.2'],
        elementCount: 4,
        fixSuggestion: 'Add aria-label or visually hidden text to icon-only buttons'
      },
      {
        id: 'target-size',
        description: 'Touch targets are smaller than 24x24 CSS pixels. Some buttons and links are too small.',
        impact: 'minor',
        wcagCriteria: ['2.5.8'],
        elementCount: 6,
        fixSuggestion: 'Increase touch target size to at least 44x44 CSS pixels for better accessibility'
      }
    ]

    setReportData({
      organizationName: 'Acme Corporation',
      websiteUrl: 'https://www.acme-corp.example.com',
      reportDate: toIsoDate(new Date()),
      reportType: 'executive',
      overallScore: 68,
      totalViolations: sampleViolations.length,
      violations: sampleViolations,
      summary: summarise(sampleViolations),
      recommendations: [
        'Prioritize fixing critical image alt text issues immediately',
        'Address color contrast issues across the site',
        'Implement proper form labeling for all input fields',
        'Add visible focus indicators for keyboard navigation'
      ],
      nextSteps: [
        'Schedule remediation sprint for critical issues',
        'Conduct user testing with assistive technology users',
        'Set up automated accessibility testing in CI/CD pipeline'
      ]
    })

    // The preview card is always on the page, so the result is announced there.
    hadPreview.current = true
    setReportStatus(`Sample report loaded with ${sampleViolations.length} violations. Report generated. Every value is an example.`)
  }

  const updateField = (field: keyof ReportData, value: any) => {
    setReportData(prev => ({ ...prev, [field]: value }))
  }

  const violationList = (reportData.violations || []) as Violation[]

  const addViolation = () => {
    if (!newViolation.id || !newViolation.description) {
      setListStatus('Not added. Fill in the violation ID and the description first.')
      return
    }

    const violation: Violation = {
      id: newViolation.id,
      description: newViolation.description,
      impact: newViolation.impact || 'moderate',
      wcagCriteria: newViolation.wcagCriteria || [],
      elementCount: newViolation.elementCount || 1,
      fixSuggestion: newViolation.fixSuggestion
    }

    const violations = [...violationList, violation]

    setReportData(prev => ({
      ...prev,
      violations,
      totalViolations: violations.length,
      summary: summarise(violations)
    }))

    setNewViolation({
      id: '',
      description: '',
      impact: 'moderate',
      wcagCriteria: [],
      elementCount: 1
    })
    setListStatus(`Violation ${violation.id} added. The report now has ${violations.length}.`)
  }

  const removeViolation = (index: number) => {
    const removed = violationList[index]
    const violations = violationList.filter((_, i) => i !== index)

    setReportData(prev => ({
      ...prev,
      violations,
      totalViolations: violations.length,
      summary: summarise(violations)
    }))
    setListStatus(`Violation ${removed?.id ?? ''} removed. ${violations.length} left.`)
    // The button that was pressed is gone, so focus moves to a heading that stays.
    window.setTimeout(() => {
      (violationsHeadingRef.current ?? summaryHeadingRef.current)?.focus()
    }, 0)
  }

  const handleFileImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Clearing the value lets the same file be chosen again after a fix.
    event.target.value = ''
    if (!file) return

    const name = file.name.toLowerCase()
    if (/\.(xlsx|xls)$/.test(name)) {
      setImportStatus(`${file.name} was not imported. Excel files are not read here. In the URL Accessibility Auditor, download the CSV file and import that.`)
      return
    }
    if (!/\.(json|csv)$/.test(name)) {
      setImportStatus(`${file.name} was not imported. ${UNSUPPORTED_FILE}`)
      return
    }
    if (file.size > MAX_IMPORT_BYTES) {
      setImportStatus(`${file.name} was not imported. It is larger than 5 MB.`)
      return
    }

    let result: ImportResult | null = null
    try {
      const text = await file.text()
      result = name.endsWith('.csv') ? importFromAuditorCsv(text) : importFromJson(text)
    } catch (error) {
      console.error(error)
    }

    if (!result) {
      setImportStatus(`${file.name} was not imported. ${UNSUPPORTED_FILE}`)
      return
    }
    if (result.violations.length === 0) {
      setImportStatus(
        `${file.name} was read, but it holds no confirmed violations${result.skipped > 0 ? ` (${result.skipped} needs-review items were left out)` : ''}. Nothing was changed.`
      )
      return
    }

    const imported = result
    setReportData(prev => ({
      ...prev,
      violations: imported.violations,
      totalViolations: imported.violations.length,
      summary: summarise(imported.violations),
      organizationName: prev.organizationName || imported.organizationName || '',
      websiteUrl: prev.websiteUrl || imported.websiteUrl || '',
      overallScore: imported.overallScore ?? prev.overallScore
    }))

    const notes = [
      `Imported ${imported.violations.length} ${imported.violations.length === 1 ? 'violation' : 'violations'} from ${file.name}. They replaced the previous list.`
    ]
    if (imported.skipped > 0) notes.push(`${imported.skipped} needs-review ${imported.skipped === 1 ? 'item was' : 'items were'} left out because they are not confirmed violations.`)
    if (imported.defaultedImpact > 0) notes.push(`${imported.defaultedImpact} had no severity and ${imported.defaultedImpact === 1 ? 'was' : 'were'} set to moderate. Check them in the Manual Entry tab.`)
    setImportStatus(notes.join(' '))
  }

  /** What the templates print: the date in words and each criterion with its title. */
  const reportForOutput = (): ReportData => {
    const data = reportData as ReportData
    return {
      ...data,
      reportDate: formatStatementDate(data.reportDate) || data.reportDate,
      violations: (data.violations || []).map(v => ({ ...v, wcagCriteria: v.wcagCriteria.map(describeCriterion) }))
    }
  }

  const generatePreview = () => {
    if (!canPreview) {
      return 'Please complete organization name and website URL to generate preview.'
    }

    switch (previewFormat) {
      case 'html':
        return generateReportHTML(reportForOutput())
      case 'markdown':
        return generateReportMarkdown(reportForOutput())
      default:
        return ''
    }
  }

  const downloadText = (content: string, type: string, filename: string) => {
    const blob = new Blob([content], { type })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const exportReport = async (format: 'html' | 'markdown' | 'pdf' | 'excel') => {
    if (!canPreview) {
      setReportStatus('Not exported. Complete the organization name and the website URL first.')
      return
    }

    if (isExporting) return

    const data = reportForOutput()
    // The readable criteria are for the two text templates. The PDF and Excel columns format their own.
    const violations = violationList
    const fileStem = `accessibility-report-${data.organizationName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'draft'}`

    setIsExporting(true)
    if (format === 'pdf' || format === 'excel') {
      setReportStatus(`Preparing the ${format === 'pdf' ? 'PDF' : 'Excel'} file.`)
    }
    try {
      switch (format) {
        case 'html':
          downloadText(generateReportHTML(data), 'text/html', `${fileStem}.html`)
          setReportStatus('HTML report downloaded.')
          break

        case 'markdown':
          downloadText(generateReportMarkdown(data), 'text/markdown', `${fileStem}.md`)
          setReportStatus('Markdown report downloaded.')
          break

        case 'pdf': {
          const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
            import('jspdf'),
            import('jspdf-autotable')
          ])
          const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
          doc.setProperties({ title: `Accessibility audit report: ${data.organizationName}`, subject: data.websiteUrl })
          doc.setFontSize(20)
          doc.text('Accessibility Audit Report', 14, 18)

          // Long names and addresses wrap instead of running off the page.
          doc.setFontSize(11)
          let y = 28
          for (const line of [
            `Organization: ${data.organizationName}`,
            `Website: ${data.websiteUrl}`,
            `Report Date: ${data.reportDate}`
          ]) {
            const wrapped: string[] = doc.splitTextToSize(line, 269)
            doc.text(wrapped, 14, y)
            y += wrapped.length * 5.5
          }

          autoTable(doc, {
            head: [['ID', 'Description', 'Impact', 'WCAG Criteria', 'Count', 'Fix Suggestion', 'Reference']],
            body: violations.map(v => [
              v.id,
              v.description,
              v.impact.toUpperCase(),
              describeCriteria(v.wcagCriteria),
              (v.elementCount || 1).toString(),
              v.fixSuggestion || '',
              v.reference || ''
            ]),
            startY: y + 2,
            margin: { left: 14, right: 14 },
            // Every cell wraps, so nothing is cut short.
            styles: { fontSize: 8, cellPadding: 1.8, overflow: 'linebreak', valign: 'top' },
            columnStyles: {
              0: { cellWidth: 28 },
              1: { cellWidth: 72 },
              2: { cellWidth: 18 },
              3: { cellWidth: 44 },
              4: { cellWidth: 13 },
              5: { cellWidth: 56 },
              6: { cellWidth: 38 }
            }
          })

          doc.save(`${fileStem}.pdf`)
          setReportStatus('PDF report downloaded.')
          break
        }

        case 'excel': {
          const XLSX = await import('xlsx')
          const workbook = XLSX.utils.book_new()

          // Summary sheet
          const summaryData = [
            ['Accessibility Audit Report'],
            [''],
            ['Organization', data.organizationName],
            ['Website', data.websiteUrl],
            ['Report Date', data.reportDate],
            [''],
            ['Summary'],
            ['Total Violations', data.totalViolations],
            ['Critical', data.summary.critical],
            ['Serious', data.summary.serious],
            ['Moderate', data.summary.moderate],
            ['Minor', data.summary.minor]
          ]
          const summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
          XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary')

          // Violations sheet
          const violationsData = violations.map(v => ({
            'ID': v.id,
            'Description': v.description,
            'Impact': v.impact.toUpperCase(),
            'WCAG Criteria': describeCriteria(v.wcagCriteria),
            'Element Count': v.elementCount || 1,
            'Fix Suggestion': v.fixSuggestion || '',
            'Reference': v.reference || ''
          }))
          const violationsSheet = XLSX.utils.json_to_sheet(violationsData)
          XLSX.utils.book_append_sheet(workbook, violationsSheet, 'Violations')

          XLSX.writeFile(workbook, `${fileStem}.xlsx`)
          setReportStatus('Excel report downloaded.')
          break
        }
      }
    } catch (error) {
      console.error(error)
      setReportStatus(`The ${format === 'excel' ? 'Excel' : format.toUpperCase()} export failed. Nothing was downloaded. Try again, or choose another format.`)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <h2 className="sr-only">Accessibility report workspace</h2>
      {/* Sample Data Banner */}
      <Card className="border-dashed border-2 border-primary/30 bg-gradient-to-r from-primary/5 to-primary/10">
        <CardContent className="py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium">New to this tool?</p>
                <p className="text-sm text-muted-foreground">Load sample data to see how the report generator works</p>
              </div>
            </div>
            <Button onClick={loadSampleData} variant="default" size="sm">
              <Sparkles className="w-4 h-4 mr-2" />
              Load Sample Report
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs value={inputMethod} onValueChange={(value) => setInputMethod(value as any)}>
        <TabsList>
          <TabsTrigger value="manual" className="text-slate-700 dark:text-slate-200">Manual Entry</TabsTrigger>
          <TabsTrigger value="import" className="text-slate-700 dark:text-slate-200">Import Data</TabsTrigger>
        </TabsList>

        <TabsContent value="manual" className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Report Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="orgName">Organization Name *</Label>
                  <Input
                    id="orgName"
                    value={reportData.organizationName || ''}
                    onChange={(e) => updateField('organizationName', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="websiteUrl">Website URL *</Label>
                  <Input
                    id="websiteUrl"
                    type="url"
                    value={reportData.websiteUrl || ''}
                    onChange={(e) => updateField('websiteUrl', e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="reportDate">Report Date</Label>
                  <Input
                    id="reportDate"
                    type="date"
                    value={reportData.reportDate || ''}
                    onChange={(e) => updateField('reportDate', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="reportType">Report Type</Label>
                  <Select
                    value={reportData.reportType || 'executive'}
                    onValueChange={(value) => updateField('reportType', value)}
                  >
                    <SelectTrigger aria-label="Report type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="executive">Executive Summary</SelectItem>
                      <SelectItem value="technical">Technical Report</SelectItem>
                      <SelectItem value="compliance">Compliance Report</SelectItem>
                      <SelectItem value="progress">Progress Report</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="overallScore">Overall Score (0-100)</Label>
                <Input
                  id="overallScore"
                  type="number"
                  min="0"
                  max="100"
                  value={reportData.overallScore || ''}
                  onChange={(e) => updateField('overallScore', e.target.value ? parseInt(e.target.value) : undefined)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Add Violation */}
          <Card>
            <CardHeader>
              <CardTitle>Add Violation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="violationId">Violation ID *</Label>
                  <Input
                    id="violationId"
                    value={newViolation.id || ''}
                    onChange={(e) => setNewViolation(prev => ({ ...prev, id: e.target.value }))}
                    placeholder="e.g., V001"
                  />
                </div>
                <div>
                  <Label htmlFor="violationImpact">Impact Level</Label>
                  <Select
                    value={newViolation.impact || 'moderate'}
                    onValueChange={(value) => setNewViolation(prev => ({ ...prev, impact: value as any }))}
                  >
                    <SelectTrigger aria-label="Violation impact level">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="critical">Critical</SelectItem>
                      <SelectItem value="serious">Serious</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="minor">Minor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="violationDesc">Description *</Label>
                <Textarea
                  id="violationDesc"
                  value={newViolation.description || ''}
                  onChange={(e) => setNewViolation(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="wcagCriteria">WCAG Criteria (comma-separated)</Label>
                <Input
                  id="wcagCriteria"
                  value={newViolation.wcagCriteria?.join(', ') || ''}
                  onChange={(e) => {
                    const criteria = e.target.value.split(',').map(c => c.trim()).filter(c => c)
                    setNewViolation(prev => ({ ...prev, wcagCriteria: criteria }))
                  }}
                  placeholder="e.g., 1.4.3, 2.4.4"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="elementCount">Element Count</Label>
                  <Input
                    id="elementCount"
                    type="number"
                    min="1"
                    value={newViolation.elementCount || 1}
                    onChange={(e) => setNewViolation(prev => ({ ...prev, elementCount: parseInt(e.target.value) || 1 }))}
                  />
                </div>
                <div>
                  <Label htmlFor="fixSuggestion">Fix Suggestion (optional)</Label>
                  <Input
                    id="fixSuggestion"
                    value={newViolation.fixSuggestion || ''}
                    onChange={(e) => setNewViolation(prev => ({ ...prev, fixSuggestion: e.target.value }))}
                  />
                </div>
              </div>
              <Button onClick={addViolation} className="w-full">
                <Plus className="w-4 h-4 mr-2" aria-hidden="true" />
                Add Violation
              </Button>
              <p role="status" className="text-sm font-medium">
                {listStatus}
              </p>
            </CardContent>
          </Card>

          {/* Violations List */}
          {violationList.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle
                  ref={violationsHeadingRef}
                  tabIndex={-1}
                  className="rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  Violations ({violationList.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {violationList.map((violation, index) => (
                    <li key={index} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start gap-3 mb-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold break-words">{violation.id}</span>
                            <Badge variant={
                              violation.impact === 'critical' ? 'destructive' :
                              violation.impact === 'serious' ? 'default' :
                              'secondary'
                            }>
                              {violation.impact}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1 break-words">{violation.description}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0"
                          aria-label={`Remove violation ${violation.id}`}
                          onClick={() => removeViolation(index)}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                      </div>
                      <dl className="space-y-1 text-sm text-muted-foreground">
                        <div>
                          <dt className="inline font-medium">WCAG criteria: </dt>
                          <dd className="inline">{describeCriteria(violation.wcagCriteria)}</dd>
                        </div>
                        <div>
                          <dt className="inline font-medium">Elements affected: </dt>
                          <dd className="inline">{violation.elementCount || 1}</dd>
                        </div>
                        {violation.fixSuggestion ? (
                          <div>
                            <dt className="inline font-medium">Fix suggestion: </dt>
                            <dd className="inline break-words">{violation.fixSuggestion}</dd>
                          </div>
                        ) : null}
                        {violation.reference ? (
                          <div>
                            <dt className="inline font-medium">Reference: </dt>
                            <dd className="inline">
                              <a
                                href={violation.reference}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="break-all text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"
                              >
                                {violation.reference}
                                <span className="sr-only"> (opens in a new tab)</span>
                              </a>
                            </dd>
                          </div>
                        ) : null}
                      </dl>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Summary Stats */}
          <Card>
            <CardHeader>
              <CardTitle ref={summaryHeadingRef} tabIndex={-1} className="rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                Summary Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-red-700 dark:text-red-300">{reportData.summary?.critical || 0}</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">Critical</div>
                </div>
                <div className="text-center p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-orange-700 dark:text-orange-300">{reportData.summary?.serious || 0}</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">Serious</div>
                </div>
                <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-blue-700 dark:text-blue-300">{reportData.summary?.moderate || 0}</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">Moderate</div>
                </div>
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-900/20 rounded-lg">
                  <div className="text-2xl font-bold text-gray-700 dark:text-gray-200">{reportData.summary?.minor || 0}</div>
                  <div className="text-sm text-slate-700 dark:text-slate-200">Minor</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Import Violations</CardTitle>
              <CardDescription>
                Import axe-core results as a JSON file, or the CSV file downloaded from the URL Accessibility Auditor.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" aria-hidden="true" />
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Choose a file to import
                </Button>
                {/* The button above opens this input, so the input itself stays out of the tab order. */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,.csv,application/json,text/csv"
                  onChange={(event) => void handleFileImport(event)}
                  className="hidden"
                  tabIndex={-1}
                  aria-hidden="true"
                />
                <p className="text-sm text-muted-foreground mt-4">
                  JSON or CSV, up to 5 MB. The file is read in your browser and is not uploaded. Importing replaces
                  the current list of violations. Axe rule tags are turned into WCAG success criteria, and the help
                  link is kept as a reference.
                </p>
                <p role="status" className="text-sm font-medium mt-4">
                  {importStatus}
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Preview & Export */}
      <Card>
        <CardHeader>
          <CardTitle>Preview & Export</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={previewFormat} onValueChange={(value) => setPreviewFormat(value as any)}>
            <TabsList className="xs:flex flex-col h-auto xs:w-full xs2:block xs2:w-auto">
              <TabsTrigger value="html" className="xs:w-full xs2:w-auto text-slate-700 dark:text-slate-200">HTML Preview</TabsTrigger>
              <TabsTrigger value="markdown" className="xs:w-full xs2:w-auto text-slate-700 dark:text-slate-200">Markdown Preview</TabsTrigger>
            </TabsList>
            <TabsContent value={previewFormat} className="mt-4">
              {previewFormat === 'html' && canPreview ? (
                // sandbox="" stops anything in imported data from running as script in the preview.
                <iframe
                  srcDoc={generatePreview()}
                  sandbox=""
                  className="w-full h-96 border rounded-lg bg-white"
                  title="Report Preview"
                />
              ) : (
                <div
                  className="relative border rounded-lg p-4 bg-slate-50 dark:bg-slate-900 max-h-96 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  tabIndex={0}
                  role="region"
                  aria-label="Scrollable report preview"
                >
                  <pre className="text-sm whitespace-pre-wrap break-words font-mono">
                    {generatePreview()}
                  </pre>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void exportReport('html')}>
              <FileCode className="w-4 h-4 mr-2" aria-hidden="true" />
              Export HTML
            </Button>
            <Button onClick={() => void exportReport('markdown')} variant="outline">
              <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
              Export Markdown
            </Button>
            <Button onClick={() => void exportReport('pdf')} variant="outline">
              <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
              Export PDF
            </Button>
            <Button onClick={() => void exportReport('excel')} variant="outline">
              <FileSpreadsheet className="w-4 h-4 mr-2" aria-hidden="true" />
              Export Excel
            </Button>
          </div>
          <p role="status" className="text-sm font-medium">
            {reportStatus}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
