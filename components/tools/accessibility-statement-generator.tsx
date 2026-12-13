"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { useAuth } from "@clerk/nextjs"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import {
  AlertTriangle,
  FileText,
  Download,
  Copy,
  ChevronRight,
  ChevronLeft,
  CheckCircle,
  Database,
  Loader2,
  RefreshCw,
  Trash2
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  OTHER_STANDARD_OPTIONS,
  STATEMENT_REGIMES,
  STATEMENT_STORAGE_KEY,
  TECHNOLOGY_OPTIONS,
  TESTING_METHOD_OPTIONS,
  applyScanImport,
  createEmptyStatementData,
  formatStatementDate,
  generateStatement,
  generateStatementHTML,
  getMissingItems,
  getRecommendedItems,
  getStatementWarnings,
  isStatementEmpty,
  parseStatementDraft,
  scanMethodLine,
  serializeStatementDraft,
  toIsoDate,
  type AssessmentType,
  type ConformanceStatus,
  type MissingItem,
  type StatementData,
  type StatementFormat,
  type StatementRegimeChoice,
  type StatementTemplate,
  type UkNation,
  type WcagLevel,
  type WcagVersion
} from "@/lib/accessibility-statement-templates"

interface AuditHistoryItem {
  id: string
  url: string
  title?: string | null
  status: string
  overallScore?: number | null
  totalViolations?: number | null
  criticalCount?: number | null
  seriousCount?: number | null
  moderateCount?: number | null
  minorCount?: number | null
  createdAt: string
  processingCompletedAt?: string | null
  aiSummary?: string | null
}

interface AuditHistoryResponse {
  audits?: AuditHistoryItem[]
}

const STEP_TITLES = [
  "Rules and organisation",
  "Scope, standard and status",
  "Content and testing",
  "Feedback, enforcement and dates",
  "Preview and export"
] as const

const TOTAL_STEPS = STEP_TITLES.length

const STEP_HEADING_CLASS =
  "rounded-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

const TEMPLATE_LABELS: Record<StatementTemplate, string> = {
  basic: "Required sections only",
  comprehensive: "Detailed: adds legal basis, technologies, improvement plan and scan figures",
  legal: "Legal basis: adds the legal basis and other standards",
  developer: "Technical: adds technologies and scan figures"
}

const FORMAT_LABELS: Record<StatementFormat, string> = {
  html: "HTML",
  markdown: "Markdown",
  text: "Plain text"
}

const REGIME_ORDER: StatementRegimeChoice[] = ["uk-psbar", "eu-wad", "eaa", "general"]

const UK_NATION_CHOICES: ChoiceOption<UkNation>[] = [
  {
    value: "gb",
    label: "England, Scotland or Wales",
    description: "The statement names the Equality and Human Rights Commission and the Equality Advisory and Support Service."
  },
  {
    value: "ni",
    label: "Northern Ireland",
    description: "The statement names the Equality Commission for Northern Ireland."
  },
  {
    value: "uk",
    label: "All of the UK",
    description: "The statement names both routes."
  }
]

const ASSESSMENT_CHOICES: ChoiceOption<AssessmentType>[] = [
  {
    value: "self",
    label: "Self-assessment",
    description: "Your own organisation carried out the assessment."
  },
  {
    value: "third-party",
    label: "Third-party assessment",
    description: "An outside auditor or certifier carried it out."
  }
]

interface ChoiceOption<T extends string> {
  value: T
  label: string
  description?: string
}

interface ChoiceGroupProps<T extends string> {
  legend: string
  /** Also the prefix of each radio id: `${name}-${value}`. */
  name: string
  options: ChoiceOption<T>[]
  value: T | ""
  onChange: (value: T) => void
  help?: string
}

/** A radio group built from native inputs, so it works with every assistive technology. */
function ChoiceGroup<T extends string>({ legend, name, options, value, onChange, help }: ChoiceGroupProps<T>) {
  const helpId = `${name}-help`
  return (
    <fieldset aria-describedby={help ? helpId : undefined}>
      <legend className="text-sm font-medium">{legend}</legend>
      {help ? (
        <p id={helpId} className="mt-1 text-sm text-muted-foreground">
          {help}
        </p>
      ) : null}
      <div className="mt-2 space-y-2">
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={`${name}-${option.value}`}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-md border p-3",
              value === option.value ? "border-primary bg-primary/5" : "border-border"
            )}
          >
            <input
              type="radio"
              id={`${name}-${option.value}`}
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <span>
              <span className="block text-sm font-medium">{option.label}</span>
              {option.description ? (
                <span className="block text-sm text-muted-foreground">{option.description}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function HelpText({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="mt-1 text-sm text-muted-foreground">
      {children}
    </p>
  )
}

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`

export default function AccessibilityStatementGenerator() {
  const [currentStep, setCurrentStep] = useState(1)
  const [template, setTemplate] = useState<StatementTemplate>('comprehensive')
  const [previewFormat, setPreviewFormat] = useState<StatementFormat>('html')
  const [auditHistory, setAuditHistory] = useState<AuditHistoryItem[]>([])
  const [selectedAuditId, setSelectedAuditId] = useState('')
  const [isLoadingAudits, setIsLoadingAudits] = useState(true)
  const [auditLoadMessage, setAuditLoadMessage] = useState('')
  const [data, setData] = useState<StatementData>(createEmptyStatementData)
  const [draftReady, setDraftReady] = useState(false)
  const [importStatus, setImportStatus] = useState('')
  const [formStatus, setFormStatus] = useState('')
  const [exportStatus, setExportStatus] = useState('')
  const stepHeadingRef = useRef<HTMLHeadingElement>(null)
  const importHeadingRef = useRef<HTMLHeadingElement>(null)
  /** Where focus goes after the step changes: the step heading, or one field. */
  const focusAfterStep = useRef<string | null>(null)

  // The draft lives in this browser, so a refresh does not lose it.
  useEffect(() => {
    let saved: ReturnType<typeof parseStatementDraft> = null
    try {
      saved = parseStatementDraft(window.localStorage.getItem(STATEMENT_STORAGE_KEY))
    } catch {
      saved = null
    }
    if (saved) {
      setData(saved.data)
      setTemplate(saved.template)
      if (!isStatementEmpty(saved.data)) setFormStatus('Your saved draft was restored.')
    } else {
      setData((previous) => ({ ...previous, preparedDate: previous.preparedDate || toIsoDate(new Date()) }))
    }
    setDraftReady(true)
  }, [])

  useEffect(() => {
    if (!draftReady) return
    try {
      window.localStorage.setItem(STATEMENT_STORAGE_KEY, serializeStatementDraft(data, template))
    } catch {
      // Storage can be full or switched off. The form still works without it.
    }
  }, [data, template, draftReady])

  useEffect(() => {
    const target = focusAfterStep.current
    if (!target) return
    focusAfterStep.current = null
    const field = target === 'heading' ? null : document.getElementById(target)
    ;(field ?? stepHeadingRef.current)?.focus()
  }, [currentStep])

  const goToStep = (step: number, fieldId?: string) => {
    const next = Math.min(TOTAL_STEPS, Math.max(1, step))
    if (next === currentStep) {
      const field = fieldId ? document.getElementById(fieldId) : null
      ;(field ?? stepHeadingRef.current)?.focus()
      return
    }
    focusAfterStep.current = fieldId ?? 'heading'
    setCurrentStep(next)
  }

  const selectedAudit = useMemo(
    () => auditHistory.find((audit) => audit.id === selectedAuditId),
    [auditHistory, selectedAuditId]
  )

  const { isLoaded, isSignedIn } = useAuth()

  const loadAuditHistory = async () => {
    // Signed-out visitors have no audit history: say so without asking the server, which would
    // answer 401 and log a console error on every visit.
    if (!isSignedIn) {
      setAuditHistory([])
      setSelectedAuditId('')
      setAuditLoadMessage('Sign in to import scan results from your audit history.')
      return
    }
    setIsLoadingAudits(true)
    setAuditLoadMessage('')

    try {
      const response = await fetch('/api/user/audit-history', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      })

      if (response.status === 401) {
        setAuditHistory([])
        setSelectedAuditId('')
        setAuditLoadMessage('Sign in to import scan results from your audit history.')
        return
      }

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const payload = await response.json() as AuditHistoryResponse
      const completedAudits = (payload.audits ?? []).filter(audit => audit.status === 'completed')
      setAuditHistory(completedAudits)
      setSelectedAuditId(previous =>
        previous && completedAudits.some(audit => audit.id === previous)
          ? previous
          : (completedAudits[0]?.id ?? '')
      )

      if (completedAudits.length === 0) {
        setAuditLoadMessage('No completed URL accessibility scans found yet.')
      }
    } catch (error) {
      console.error('Failed to load audit history for statement generator:', error)
      setAuditHistory([])
      setSelectedAuditId('')
      setAuditLoadMessage('Unable to load scan history right now. Try again in a moment.')
    } finally {
      setIsLoadingAudits(false)
    }
  }

  useEffect(() => {
    if (!isLoaded) return
    void loadAuditHistory()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, isSignedIn])

  const regime = data.regime
  const statusWord = STATEMENT_REGIMES[regime].statusWord
  const missing = useMemo(() => getMissingItems(data), [data])
  const recommended = useMemo(() => getRecommendedItems(data), [data])
  const warnings = useMemo(() => getStatementWarnings(data), [data])
  const preview = useMemo(() => generateStatement(data, template, previewFormat), [data, template, previewFormat])
  const draftNote =
    missing.length > 0
      ? ` ${plural(missing.length, 'required item is', 'required items are')} still needed and marked in the text.`
      : ''

  const updateField = <K extends keyof StatementData>(field: K, value: StatementData[K]) => {
    setData((previous) => ({ ...previous, [field]: value }))
  }

  const toggleListItem = (field: 'testingMethods' | 'otherStandards' | 'technologies', item: string) => {
    setData((previous) => {
      const current = previous[field]
      return {
        ...previous,
        [field]: current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]
      }
    })
  }

  // An import adds one assessment method. It never ticks a manual method,
  // lists a limitation or claims a status the user did not choose.
  const importSelectedAudit = () => {
    if (!selectedAudit) {
      setImportStatus('Select a completed scan first.')
      return
    }

    const statusWasUnset = data.conformanceStatus === ''
    setData((previous) => applyScanImport(previous, selectedAudit))
    setImportStatus(
      statusWasUnset
        ? `Scan imported. One line was added to the assessment methods. The status was set to partially ${statusWord}, because an automated scan cannot establish it. Change it in step 2 if you have evidence for a different status.`
        : 'Scan imported. One line was added to the assessment methods. Your status and your other entries were not changed.'
    )
  }

  const removeImportedScan = () => {
    updateField('scanImport', null)
    setImportStatus('Imported scan removed. Your other entries were not changed.')
    importHeadingRef.current?.focus()
  }

  const addScanSummaryToList = () => {
    const summary = data.scanImport?.summary
    if (!summary) return
    setData((previous) => {
      if (previous.nonCompliantContent.includes(summary)) return previous
      const existing = previous.nonCompliantContent.trimEnd()
      return { ...previous, nonCompliantContent: existing ? `${existing}\n${summary}` : summary }
    })
    setImportStatus('Summary added to the list in step 3. Check it against the page and rewrite it in your own words.')
  }

  // Example entries only. Nothing here describes a real organisation.
  const loadSampleData = () => {
    if (!isStatementEmpty(data) && !window.confirm('Replace what you have entered with the sample? This cannot be undone.')) {
      return
    }
    const today = toIsoDate(new Date())
    setData({
      ...createEmptyStatementData(),
      organizationName: 'Example Organisation',
      websiteUrl: 'https://www.example.com',
      scopeNotes: 'It covers the main website. It does not cover the careers site, which has its own statement.',
      conformanceStatus: 'partial',
      conformanceNotes: 'Most pages meet the standard. The problems we know about are listed below.',
      nonCompliantContent: [
        'Some PDF documents published before 2024 have no tags, so screen readers cannot read their structure (WCAG 1.3.1). Ask us for the information in another format.',
        'The live chat window cannot be used with a keyboard alone (WCAG 2.1.1). Email us instead.'
      ].join('\n'),
      assessmentType: 'self',
      testingMethods: ['Manual keyboard testing', 'Screen reader testing'],
      testingDate: today,
      technologies: ['HTML', 'CSS', 'JavaScript'],
      contactEmail: 'accessibility@example.com',
      contactPhone: '+44 20 7946 0000',
      feedbackUrl: 'https://www.example.com/accessibility-feedback',
      responseTime: '5 working days',
      preparedDate: today,
      reviewedDate: today
    })
    setFormStatus('Sample loaded in the general format. Every value is an example, so replace all of it.')
    goToStep(TOTAL_STEPS)
  }

  const clearForm = () => {
    if (!window.confirm('Clear everything you have entered? This cannot be undone.')) return
    try {
      window.localStorage.removeItem(STATEMENT_STORAGE_KEY)
    } catch {
      // Nothing to remove when storage is unavailable.
    }
    setData({ ...createEmptyStatementData(), preparedDate: toIsoDate(new Date()) })
    setTemplate('comprehensive')
    setImportStatus('')
    setExportStatus('')
    setFormStatus('Form cleared.')
    goToStep(1)
  }

  const fileStem = () => {
    const slug = data.organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    return `accessibility-statement-${slug || 'draft'}`
  }

  const exportStatement = (format: StatementFormat | 'pdf') => {
    if (format === 'pdf') {
      // The browser prints the HTML version, which is how it becomes a PDF.
      const printWindow = window.open('', '_blank')
      if (!printWindow) {
        setExportStatus('The print window was blocked. Allow pop-ups for this site, or download the HTML file and print that.')
        return
      }
      printWindow.document.write(generateStatementHTML(data, template))
      printWindow.document.close()
      printWindow.focus()
      printWindow.print()
      setExportStatus(`Print window opened. Choose "Save as PDF" in the print dialog.${draftNote}`)
      return
    }

    const extension = format === 'html' ? 'html' : format === 'markdown' ? 'md' : 'txt'
    const mimeType = format === 'html' ? 'text/html' : format === 'markdown' ? 'text/markdown' : 'text/plain'
    const blob = new Blob([generateStatement(data, template, format)], { type: `${mimeType};charset=utf-8` })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${fileStem()}.${extension}`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setExportStatus(`${FORMAT_LABELS[format]} file downloaded.${draftNote}`)
  }

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(preview)
      setExportStatus(`${FORMAT_LABELS[previewFormat]} copied.${draftNote}`)
    } catch {
      setExportStatus('The browser blocked copying. Use a download button instead.')
    }
  }

  const neededList = (items: MissingItem[]) => (
    <ul className="mt-2 space-y-2">
      {items.map((item) => (
        <li key={item.id} className="flex flex-col gap-1 text-sm sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <span>{item.label.charAt(0).toUpperCase() + item.label.slice(1)}</span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0 self-start sm:self-auto"
            onClick={() => goToStep(item.step, item.fieldId)}
          >
            Go to step {item.step}
            <span className="sr-only">: {item.label}</span>
          </Button>
        </li>
      ))}
    </ul>
  )

  const warningsBlock =
    warnings.length > 0 ? (
      <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          Check before you publish
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    ) : null

  return (
    <div className="space-y-6">
      <h2 className="sr-only">Accessibility statement workspace</h2>
      <p className="rounded-md border border-border bg-muted/30 p-4 text-sm">
        This tool drafts the wording from what you enter. It does not test your website, and publishing a
        statement does not make a website compliant. Have the draft checked by whoever is responsible for
        legal compliance before you publish it.
      </p>

      {/* Import from Scan Results */}
      <Card className="border border-border/60">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1.5">
              <CardTitle
                ref={importHeadingRef}
                tabIndex={-1}
                className={cn("flex items-center gap-2 text-lg", STEP_HEADING_CLASS)}
              >
                <Database className="h-5 w-5 text-primary" aria-hidden="true" />
                Import a scan (optional)
              </CardTitle>
              <CardDescription>
                Adds one line to the assessment methods: the automated test, the number of pages and the date.
                It does not tick manual methods, list problems or decide your status.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadAuditHistory()}
              disabled={isLoadingAudits}
            >
              {isLoadingAudits ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              )}
              Refresh scans
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {isLoadingAudits ? (
            <div className="flex items-center gap-2 rounded-md border border-dashed border-border/80 bg-muted/20 p-3 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading completed scans...
            </div>
          ) : auditHistory.length === 0 ? (
            <div className="rounded-md border border-dashed border-border/80 bg-muted/20 p-3 text-sm text-muted-foreground">
              {auditLoadMessage || 'No completed scans available yet. Run a URL accessibility audit first.'}
            </div>
          ) : (
            <div className="grid gap-3 md:grid-cols-[1fr_auto]">
              <Select value={selectedAuditId} onValueChange={setSelectedAuditId}>
                <SelectTrigger aria-label="Completed scan to import">
                  <SelectValue placeholder="Select a completed URL scan" />
                </SelectTrigger>
                <SelectContent>
                  {auditHistory.map((audit) => {
                    const issues = audit.totalViolations ?? 0
                    const date = formatStatementDate(audit.processingCompletedAt ?? audit.createdAt)

                    return (
                      <SelectItem key={audit.id} value={audit.id}>
                        {`${audit.url}, ${plural(issues, 'failing check', 'failing checks')}${date ? `, ${date}` : ''}`}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>
              <Button onClick={importSelectedAudit} disabled={!selectedAuditId}>
                <Database className="mr-2 h-4 w-4" aria-hidden="true" />
                Import scan
              </Button>
            </div>
          )}
          <p role="status" className="text-sm font-medium">
            {importStatus}
          </p>
          {data.scanImport ? (
            <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-sm">
              <p className="font-medium">Imported scan</p>
              <p>
                {scanMethodLine(data.scanImport)}. Page tested: <span className="break-all">{data.scanImport.url}</span>.
                Result: {plural(data.scanImport.totalViolations, 'failing check', 'failing checks')} (
                {data.scanImport.critical} critical, {data.scanImport.serious} serious, {data.scanImport.moderate}{' '}
                moderate, {data.scanImport.minor} minor).
              </p>
              {data.scanImport.summary ? (
                <>
                  <p className="font-medium">Scan summary, for reference</p>
                  <p>{data.scanImport.summary}</p>
                  <p className="text-muted-foreground">
                    This summary was written by AI from the scan and is not part of your statement. Check it
                    against the page before you use it.
                  </p>
                </>
              ) : null}
              <div className="flex flex-wrap gap-2 pt-1">
                {data.scanImport.summary ? (
                  <Button type="button" variant="outline" size="sm" onClick={addScanSummaryToList}>
                    Add the summary to my list in step 3
                  </Button>
                ) : null}
                <Button type="button" variant="outline" size="sm" onClick={removeImportedScan}>
                  <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Remove imported scan
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Saved draft, sample and reset */}
      <Card className="border border-dashed border-border/80 bg-muted/20">
        <CardContent className="py-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-medium">Your draft is saved in this browser</p>
              <p className="text-sm text-muted-foreground">
                A refresh does not lose it. It stays on this device until you clear the form.
              </p>
              <p role="status" className="mt-1 text-sm font-medium">
                {formStatus}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={loadSampleData} variant="outline" size="sm">
                Load sample statement
              </Button>
              <Button type="button" onClick={clearForm} variant="outline" size="sm">
                <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
                Clear form
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress Indicator */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:!flex-row items-center justify-between gap-4 mb-4">
            <ol aria-label="Steps" className="flex items-center gap-1 sm:gap-2">
              {STEP_TITLES.map((title, index) => {
                const step = index + 1
                return (
                  <li key={title} className="flex items-center" aria-current={step === currentStep ? 'step' : undefined}>
                    <span
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold sm:h-10 sm:w-10 sm:text-base",
                        step === currentStep
                          ? "bg-primary text-primary-foreground"
                          : step < currentStep
                            ? "bg-emerald-700 text-white"
                            : "bg-muted text-muted-foreground"
                      )}
                    >
                      {step < currentStep ? (
                        <CheckCircle className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true">{step}</span>
                      )}
                      <span className="sr-only">{`Step ${step}: ${title}`}</span>
                    </span>
                    {step < TOTAL_STEPS && (
                      <span
                        aria-hidden="true"
                        className={cn("h-1 w-4 sm:w-12", step < currentStep ? "bg-emerald-700" : "bg-muted")}
                      />
                    )}
                  </li>
                )
              })}
            </ol>
            <Badge variant="outline" className="text-sm w-full sm:w-auto justify-center">
              Step {currentStep} of {TOTAL_STEPS}: {STEP_TITLES[currentStep - 1]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Format: {STATEMENT_REGIMES[regime].label}.{' '}
            {missing.length === 0
              ? 'Every required item is filled in.'
              : `${plural(missing.length, 'required item is', 'required items are')} still needed. The full list is in step ${TOTAL_STEPS}.`}
          </p>
        </CardContent>
      </Card>

      {/* Step 1: Rules and organisation */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle ref={stepHeadingRef} tabIndex={-1} className={STEP_HEADING_CLASS}>
              Rules and organisation
            </CardTitle>
            <CardDescription>
              Choose the format the statement has to follow, then say whose website it is.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <ChoiceGroup<StatementRegimeChoice>
              legend="Which rules apply to you?"
              name="regime"
              value={regime}
              onChange={(value) => updateField('regime', value)}
              help="This sets the section headings, the wording of the status and what the statement has to contain."
              options={REGIME_ORDER.map((value) => ({
                value,
                label: STATEMENT_REGIMES[value].label,
                description: STATEMENT_REGIMES[value].description
              }))}
            />
            {regime === 'uk-psbar' && (
              <ChoiceGroup<UkNation>
                legend="Where are your users? (required)"
                name="ukNation"
                value={data.ukNation}
                onChange={(value) => updateField('ukNation', value)}
                help="The enforcement body is set by the regulations, so the statement names it for you."
                options={UK_NATION_CHOICES}
              />
            )}
            {(regime === 'eu-wad' || regime === 'eaa') && (
              <div>
                <Label htmlFor="nationalLaw">
                  {regime === 'eu-wad' ? 'National law that applies (required)' : 'National law that applies (optional)'}
                </Label>
                <Input
                  id="nationalLaw"
                  value={data.nationalLaw}
                  onChange={(e) => updateField('nationalLaw', e.target.value)}
                  aria-describedby="nationalLaw-help"
                  aria-required={regime === 'eu-wad'}
                />
                <HelpText id="nationalLaw-help">
                  {regime === 'eu-wad'
                    ? 'The law in your country that puts the Web Accessibility Directive into effect. The statement cites it by name, so write it as it should read after "in accordance with". We do not fill this in because it differs by country.'
                    : 'The law in your country that puts the European Accessibility Act into effect. Leave it blank and the statement cites the Directive only.'}
                </HelpText>
              </div>
            )}
            <div>
              <Label htmlFor="orgName">Organisation name (required)</Label>
              <Input
                id="orgName"
                value={data.organizationName}
                onChange={(e) => updateField('organizationName', e.target.value)}
                autoComplete="organization"
                aria-required="true"
              />
            </div>
            <div>
              <Label htmlFor="websiteUrl">Website address (required)</Label>
              <Input
                id="websiteUrl"
                type="url"
                value={data.websiteUrl}
                onChange={(e) => updateField('websiteUrl', e.target.value)}
                placeholder="https://example.com"
                aria-describedby="websiteUrl-help"
                aria-required="true"
              />
              <HelpText id="websiteUrl-help">
                The site the statement applies to, for example https://example.com.
              </HelpText>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Scope, standard and status */}
      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle ref={stepHeadingRef} tabIndex={-1} className={STEP_HEADING_CLASS}>
              Scope, standard and status
            </CardTitle>
            <CardDescription>
              The standard and level you measure against are one fact. How far you meet them is another. The
              statement keeps them apart.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="scopeNotes">What the statement covers (optional)</Label>
              <Textarea
                id="scopeNotes"
                value={data.scopeNotes}
                onChange={(e) => updateField('scopeNotes', e.target.value)}
                aria-describedby="scopeNotes-help"
                rows={3}
              />
              <HelpText id="scopeNotes-help">
                The statement already says it applies to your website address. Add any subdomains, apps or
                documents that are included or left out.
              </HelpText>
            </div>

            {regime === 'eaa' && (
              <>
                <div>
                  <Label htmlFor="serviceDescription">Describe the service (required)</Label>
                  <Textarea
                    id="serviceDescription"
                    value={data.serviceDescription}
                    onChange={(e) => updateField('serviceDescription', e.target.value)}
                    aria-describedby="serviceDescription-help"
                    aria-required="true"
                    rows={3}
                  />
                  <HelpText id="serviceDescription-help">
                    Annex V asks for a general description of the service. Say what it is and who it is for, in
                    your own words.
                  </HelpText>
                </div>
                <div>
                  <Label htmlFor="serviceOperation">How the service works (optional)</Label>
                  <Textarea
                    id="serviceOperation"
                    value={data.serviceOperation}
                    onChange={(e) => updateField('serviceOperation', e.target.value)}
                    aria-describedby="serviceOperation-help"
                    rows={3}
                  />
                  <HelpText id="serviceOperation-help">
                    What a person needs to know to use it, such as how to create an account or place an order.
                  </HelpText>
                </div>
                <div>
                  <Label htmlFor="serviceCompliance">How the service meets the accessibility requirements (required)</Label>
                  <Textarea
                    id="serviceCompliance"
                    value={data.serviceCompliance}
                    onChange={(e) => updateField('serviceCompliance', e.target.value)}
                    aria-describedby="serviceCompliance-help"
                    aria-required="true"
                    rows={4}
                  />
                  <HelpText id="serviceCompliance-help">
                    Describe what you have built or checked, for example that every function works with a
                    keyboard. Only write what is true of the service today.
                  </HelpText>
                </div>
              </>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="wcagVersion">WCAG version</Label>
                <Select value={data.wcagVersion} onValueChange={(value) => updateField('wcagVersion', value as WcagVersion)}>
                  <SelectTrigger id="wcagVersion">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2.2">WCAG 2.2</SelectItem>
                    <SelectItem value="2.1">WCAG 2.1</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="wcagLevel">Level you measure against</Label>
                <Select value={data.wcagLevel} onValueChange={(value) => updateField('wcagLevel', value as WcagLevel)}>
                  <SelectTrigger id="wcagLevel">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Level A</SelectItem>
                    <SelectItem value="AA">Level AA</SelectItem>
                    <SelectItem value="AAA">Level AAA</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <ChoiceGroup<ConformanceStatus>
              legend="How far does the website meet that standard? (required)"
              name="status"
              value={data.conformanceStatus}
              onChange={(value) => updateField('conformanceStatus', value)}
              help="This is your own judgement, based on evidence. An automated scan cannot establish it. After an import the tool starts you at partially, and you can change it."
              options={[
                {
                  value: 'full',
                  label: `Fully ${statusWord}`,
                  description: 'Every page and function meets the standard, with no exceptions, and you have tested all of it.'
                },
                {
                  value: 'partial',
                  label: `Partially ${statusWord}`,
                  description: 'Some content meets the standard and some does not. You list what does not in step 3.'
                },
                {
                  value: 'none',
                  label: `Not ${statusWord}`,
                  description: 'Most content does not meet the standard.'
                }
              ]}
            />
            {warningsBlock}
            <div>
              <Label htmlFor="conformanceNotes">Explanation of the status (optional)</Label>
              <Textarea
                id="conformanceNotes"
                value={data.conformanceNotes}
                onChange={(e) => updateField('conformanceNotes', e.target.value)}
                aria-describedby="conformanceNotes-help"
                rows={3}
              />
              <HelpText id="conformanceNotes-help">
                Printed under the status, for example what the status is based on.
              </HelpText>
            </div>

            <fieldset aria-describedby="otherStandards-help">
              <legend className="text-sm font-medium">Other standards and laws you work to (optional)</legend>
              <HelpText id="otherStandards-help">
                Tick only the ones that apply to you. They are printed in every template except the shortest.
              </HelpText>
              <div className="mt-2 grid grid-cols-1 gap-2">
                {OTHER_STANDARD_OPTIONS.map((standard, index) => (
                  <div key={standard} className="flex items-center space-x-2">
                    <Checkbox
                      id={`standard-${index}`}
                      checked={data.otherStandards.includes(standard)}
                      onCheckedChange={() => toggleListItem('otherStandards', standard)}
                    />
                    <label htmlFor={`standard-${index}`} className="cursor-pointer py-1 text-sm">
                      {standard}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Non-accessible content and testing */}
      {currentStep === 3 && (
        <Card>
          <CardHeader>
            <CardTitle ref={stepHeadingRef} tabIndex={-1} className={STEP_HEADING_CLASS}>
              Content and testing
            </CardTitle>
            <CardDescription>
              List what is not accessible and why, then say how the website was assessed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="nonCompliantContent">
                {regime === 'general' ? 'Known limitations' : 'Content that does not meet the standard'}
                {data.conformanceStatus === 'full' ? ' (optional)' : ' (required)'}
              </Label>
              <Textarea
                id="nonCompliantContent"
                value={data.nonCompliantContent}
                onChange={(e) => updateField('nonCompliantContent', e.target.value)}
                aria-describedby="nonCompliantContent-help"
                rows={6}
              />
              <HelpText id="nonCompliantContent-help">
                One item per line. Say what the problem is, who it affects and what they can do instead. Add
                the success criterion it fails if you know it.
              </HelpText>
            </div>
            {regime !== 'general' && (
              <div>
                <Label htmlFor="disproportionateBurden">
                  {regime === 'eaa'
                    ? 'Disproportionate burden or fundamental alteration (optional)'
                    : 'Disproportionate burden (optional)'}
                </Label>
                <Textarea
                  id="disproportionateBurden"
                  value={data.disproportionateBurden}
                  onChange={(e) => updateField('disproportionateBurden', e.target.value)}
                  aria-describedby="disproportionateBurden-help"
                  rows={3}
                />
                <HelpText id="disproportionateBurden-help">
                  One item per line. Only list content here if you have a documented assessment that supports
                  the claim.
                </HelpText>
              </div>
            )}
            {(regime === 'uk-psbar' || regime === 'eu-wad') && (
              <div>
                <Label htmlFor="outOfScopeContent">Content outside the scope of the law (optional)</Label>
                <Textarea
                  id="outOfScopeContent"
                  value={data.outOfScopeContent}
                  onChange={(e) => updateField('outOfScopeContent', e.target.value)}
                  aria-describedby="outOfScopeContent-help"
                  rows={3}
                />
                <HelpText id="outOfScopeContent-help">
                  One item per line. Check the exemptions in the law before you list anything here.
                </HelpText>
              </div>
            )}

            <ChoiceGroup<AssessmentType>
              legend={`Who assessed the website?${regime === 'uk-psbar' || regime === 'eu-wad' ? ' (required)' : ' (optional)'}`}
              name="assessment"
              value={data.assessmentType}
              onChange={(value) => updateField('assessmentType', value)}
              options={ASSESSMENT_CHOICES}
            />
            {data.assessmentType === 'third-party' && (
              <div>
                <Label htmlFor="assessorName">Name of the assessor (optional)</Label>
                <Input
                  id="assessorName"
                  value={data.assessorName}
                  onChange={(e) => updateField('assessorName', e.target.value)}
                />
              </div>
            )}

            <fieldset aria-describedby="methods-help">
              <legend className="text-sm font-medium">Testing methods you used</legend>
              <HelpText id="methods-help">
                Tick only what was actually done. Importing a scan never ticks anything here.
              </HelpText>
              {data.scanImport ? (
                <p className="mt-2 rounded-md border border-border bg-muted/30 p-2 text-sm">
                  Listed from your import: {scanMethodLine(data.scanImport)}.
                </p>
              ) : null}
              <div className="mt-2 grid grid-cols-1 gap-2">
                {TESTING_METHOD_OPTIONS.map((method, index) => (
                  <div key={method} className="flex items-center space-x-2">
                    <Checkbox
                      id={`method-${index}`}
                      checked={data.testingMethods.includes(method)}
                      onCheckedChange={() => toggleListItem('testingMethods', method)}
                    />
                    <label htmlFor={`method-${index}`} className="cursor-pointer py-1 text-sm">
                      {method}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="otherMethods">Other methods (optional)</Label>
              <Textarea
                id="otherMethods"
                value={data.otherMethods}
                onChange={(e) => updateField('otherMethods', e.target.value)}
                aria-describedby="otherMethods-help"
                rows={3}
              />
              <HelpText id="otherMethods-help">
                One method per line, in your own words, for example the screen reader and browser you tested with.
              </HelpText>
            </div>
            <div>
              <Label htmlFor="testingDate">Date last tested (recommended)</Label>
              <Input
                id="testingDate"
                type="date"
                value={data.testingDate}
                onChange={(e) => updateField('testingDate', e.target.value)}
                className="sm:max-w-xs"
              />
            </div>

            <fieldset aria-describedby="technologies-help">
              <legend className="text-sm font-medium">Technologies the website relies on (optional)</legend>
              <HelpText id="technologies-help">Printed in the detailed and technical templates.</HelpText>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {TECHNOLOGY_OPTIONS.map((tech, index) => (
                  <div key={tech} className="flex items-center space-x-2">
                    <Checkbox
                      id={`tech-${index}`}
                      checked={data.technologies.includes(tech)}
                      onCheckedChange={() => toggleListItem('technologies', tech)}
                    />
                    <label htmlFor={`tech-${index}`} className="cursor-pointer py-1 text-sm">
                      {tech}
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
            <div>
              <Label htmlFor="improvementPlan">What you are doing to improve (optional)</Label>
              <Textarea
                id="improvementPlan"
                value={data.improvementPlan}
                onChange={(e) => updateField('improvementPlan', e.target.value)}
                aria-describedby="improvementPlan-help"
                rows={3}
              />
              <HelpText id="improvementPlan-help">
                Printed in the detailed template. Write only what you have planned, with dates where you have them.
              </HelpText>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4: Feedback, enforcement and dates */}
      {currentStep === 4 && (
        <Card>
          <CardHeader>
            <CardTitle ref={stepHeadingRef} tabIndex={-1} className={STEP_HEADING_CLASS}>
              Feedback, enforcement and dates
            </CardTitle>
            <CardDescription>
              How people reach you, where they can take a complaint further, and when the statement was prepared.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <fieldset aria-describedby="contact-help" className="space-y-4">
              <legend className="text-sm font-medium">How people can contact you (at least one is required)</legend>
              <HelpText id="contact-help">
                Use a route that someone reads. Every route you fill in is printed in the statement.
              </HelpText>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <Label htmlFor="contactEmail">Email address</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={data.contactEmail}
                    onChange={(e) => updateField('contactEmail', e.target.value)}
                    autoComplete="email"
                  />
                </div>
                <div>
                  <Label htmlFor="contactPhone">Phone number</Label>
                  <Input
                    id="contactPhone"
                    type="tel"
                    value={data.contactPhone}
                    onChange={(e) => updateField('contactPhone', e.target.value)}
                    autoComplete="tel"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="feedbackUrl">Feedback form address</Label>
                <Input
                  id="feedbackUrl"
                  type="url"
                  value={data.feedbackUrl}
                  onChange={(e) => updateField('feedbackUrl', e.target.value)}
                  placeholder="https://example.com/feedback"
                />
              </div>
            </fieldset>
            <div>
              <Label htmlFor="responseTime">How quickly you reply (recommended)</Label>
              <Input
                id="responseTime"
                value={data.responseTime}
                onChange={(e) => updateField('responseTime', e.target.value)}
                aria-describedby="responseTime-help"
                className="sm:max-w-xs"
              />
              <HelpText id="responseTime-help">
                A length of time, for example 5 working days. It is printed as a sentence that starts
                &quot;We aim to reply within&quot;. Leave it blank and the statement promises nothing.
              </HelpText>
            </div>

            {regime === 'uk-psbar' ? (
              <div className="rounded-md border border-border bg-muted/30 p-4 text-sm">
                <p className="font-medium">Enforcement procedure</p>
                <p className="mt-1">
                  {data.ukNation
                    ? 'Set by the regulations from your answer in step 1, so there is nothing to type here.'
                    : 'Choose where your users are in step 1 and the statement names the correct enforcement body.'}
                </p>
                {!data.ukNation && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => goToStep(1, 'ukNation-gb')}
                  >
                    Go to step 1
                  </Button>
                )}
              </div>
            ) : (
              <fieldset aria-describedby="enforcement-help" className="space-y-4">
                <legend className="text-sm font-medium">
                  {regime === 'eu-wad' ? 'Enforcement procedure (required)' : 'Where a complaint can go next (optional)'}
                </legend>
                <HelpText id="enforcement-help">
                  {regime === 'eu-wad'
                    ? 'Each EU country names its own body for complaints about public sector websites. We do not fill this in because it differs by country.'
                    : regime === 'eaa'
                      ? 'The authority that checks whether services meet the Act in your country. Some national laws ask you to name it, so check the law in each country you sell in.'
                      : 'For example an ombudsman or a regulator. Leave both blank and the statement has no such section.'}
                </HelpText>
                <div>
                  <Label htmlFor="enforcementBody">Name of the body</Label>
                  <Input
                    id="enforcementBody"
                    value={data.enforcementBody}
                    onChange={(e) => updateField('enforcementBody', e.target.value)}
                    aria-required={regime === 'eu-wad'}
                    aria-describedby="enforcementBody-help"
                  />
                  <HelpText id="enforcementBody-help">
                    Write it as it should read after &quot;you can contact&quot;.
                  </HelpText>
                </div>
                <div>
                  <Label htmlFor="enforcementContact">Link or contact details</Label>
                  <Input
                    id="enforcementContact"
                    value={data.enforcementContact}
                    onChange={(e) => updateField('enforcementContact', e.target.value)}
                    aria-required={regime === 'eu-wad'}
                    aria-describedby="enforcementContact-help"
                  />
                  <HelpText id="enforcementContact-help">
                    The address of its complaints page, or how to reach it.
                  </HelpText>
                </div>
              </fieldset>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="preparedDate">Date the statement was prepared (required)</Label>
                <Input
                  id="preparedDate"
                  type="date"
                  value={data.preparedDate}
                  onChange={(e) => updateField('preparedDate', e.target.value)}
                  aria-required="true"
                  aria-describedby="preparedDate-help"
                />
                <HelpText id="preparedDate-help">
                  {data.preparedDate
                    ? `Printed as ${formatStatementDate(data.preparedDate) || 'a date'}, which reads the same in every country.`
                    : 'Printed in words, for example 13 December 2026.'}
                </HelpText>
              </div>
              <div>
                <Label htmlFor="reviewedDate">Date last reviewed (optional)</Label>
                <Input
                  id="reviewedDate"
                  type="date"
                  value={data.reviewedDate}
                  onChange={(e) => updateField('reviewedDate', e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5: Preview and export */}
      {currentStep === 5 && (
        <Card>
          <CardHeader>
            <CardTitle ref={stepHeadingRef} tabIndex={-1} className={STEP_HEADING_CLASS}>
              Preview and export
            </CardTitle>
            <CardDescription>
              Read the draft, fill in what is still needed, then export it for review.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <section
              aria-labelledby="still-needed-heading"
              className={cn(
                "rounded-md border p-4",
                missing.length > 0
                  ? "border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100"
                  : "border-border bg-muted/30"
              )}
            >
              <h4 id="still-needed-heading" className="text-base font-semibold">
                Still needed ({missing.length})
              </h4>
              {missing.length > 0 ? (
                <>
                  <p className="mt-1 text-sm">
                    The {STATEMENT_REGIMES[regime].label} format requires these. Until you add them, each one is
                    printed in the draft as [Still needed: ...] so it cannot be missed.
                  </p>
                  {neededList(missing)}
                </>
              ) : (
                <p className="mt-1 text-sm">
                  Every item the {STATEMENT_REGIMES[regime].label} format requires is filled in. That does not
                  mean what you entered is correct, so read the draft before you publish.
                </p>
              )}
              {recommended.length > 0 && (
                <>
                  <p className="mt-4 text-sm font-semibold">Worth adding ({recommended.length})</p>
                  <p className="mt-1 text-sm">Not required for this format. Left out of the draft when blank.</p>
                  {neededList(recommended)}
                </>
              )}
            </section>
            {warningsBlock}

            <div>
              <Label htmlFor="statementTemplate">Sections to include</Label>
              <Select value={template} onValueChange={(value) => setTemplate(value as StatementTemplate)}>
                <SelectTrigger id="statementTemplate">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TEMPLATE_LABELS) as StatementTemplate[]).map((value) => (
                    <SelectItem key={value} value={value}>
                      {TEMPLATE_LABELS[value]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <h4 id="preview-heading" className="text-sm font-medium">
                Preview
              </h4>
              <Tabs
                value={previewFormat}
                onValueChange={(value) => setPreviewFormat(value as StatementFormat)}
                className="mt-2"
              >
                <TabsList aria-label="Preview format">
                  <TabsTrigger value="html">HTML</TabsTrigger>
                  <TabsTrigger value="markdown">Markdown</TabsTrigger>
                  <TabsTrigger value="text">Plain text</TabsTrigger>
                </TabsList>
                <TabsContent value={previewFormat} className="mt-4">
                  {previewFormat === 'html' ? (
                    <iframe
                      srcDoc={preview}
                      sandbox=""
                      className="h-96 w-full rounded-lg border bg-white"
                      title="Statement preview"
                    />
                  ) : (
                    <div
                      tabIndex={0}
                      role="region"
                      aria-label={`Statement preview, ${FORMAT_LABELS[previewFormat]}`}
                      className="relative max-h-96 overflow-auto rounded-lg border bg-muted/30 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <pre className="text-sm whitespace-pre-wrap break-words font-mono">{preview}</pre>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => exportStatement('html')}>
                <Download className="w-4 h-4 mr-2" aria-hidden="true" />
                Download HTML
              </Button>
              <Button onClick={() => exportStatement('markdown')} variant="outline">
                <Download className="w-4 h-4 mr-2" aria-hidden="true" />
                Download Markdown
              </Button>
              <Button onClick={() => exportStatement('text')} variant="outline">
                <Download className="w-4 h-4 mr-2" aria-hidden="true" />
                Download text
              </Button>
              <Button onClick={() => exportStatement('pdf')} variant="outline">
                <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
                Print or save as PDF
              </Button>
              <Button onClick={() => void copyToClipboard()} variant="outline">
                <Copy className="w-4 h-4 mr-2" aria-hidden="true" />
                Copy {FORMAT_LABELS[previewFormat]}
              </Button>
            </div>
            <p role="status" className="text-sm font-medium">
              {exportStatus}
            </p>
            {STATEMENT_REGIMES[regime].checkerRegime ? (
              <p className="text-sm text-muted-foreground">
                Once the statement is published, run its address through the{' '}
                <Link
                  href="/tools/accessibility-statement-checker"
                  className="text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"
                >
                  accessibility statement checker
                </Link>{' '}
                to confirm the page still contains every required part.
              </p>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => goToStep(currentStep - 1)}
          disabled={currentStep === 1}
        >
          <ChevronLeft className="w-4 h-4 mr-2" aria-hidden="true" />
          Previous
        </Button>
        {currentStep < TOTAL_STEPS ? (
          <Button onClick={() => goToStep(currentStep + 1)}>
            Next
            <ChevronRight className="w-4 h-4 ml-2" aria-hidden="true" />
          </Button>
        ) : (
          <Button onClick={() => goToStep(1)} variant="outline">
            Back to step 1
          </Button>
        )}
      </div>
    </div>
  )
}
