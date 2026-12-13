"use client"

import { useState, useCallback, useRef } from "react"
import Link from "next/link"
import { useUser } from "@clerk/nextjs"
import { useCredits } from "@/hooks/use-credits"
import {
  FileText,
  Upload,
  Loader2,
  Copy,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  HelpCircle,
  Info,
  Sparkles,
  BarChart3,
  ArrowRight,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { IDEMPOTENCY_HEADER, UPLOAD_LIMIT_BYTES, UPLOAD_LIMIT_LABEL } from "@/lib/tools/ai-tool-limits"
import { newIdempotencyKey, readApiReply, signInUrlFor } from "@/lib/tools/client-fetch"

const TOOL_PATH = "/tools/pdf-accessibility-checker"
/**
 * Credits one scan costs. The route charges getToolCreditCost("pdf_accessibility_checker") and
 * reports what it charged; this is only the figure shown before a scan, so keep the two the same.
 */
const SCAN_CREDITS = 2

type CheckStatus = "pass" | "fail" | "not_checked"

interface PDFCheck {
  id: string
  category: "structure" | "text" | "navigation" | "metadata" | "images"
  name: string
  description: string
  wcagCriteria: string
  severity: "critical" | "serious" | "moderate" | "minor"
  /** pass, fail, or not_checked when the file did not let the check be made. */
  status: CheckStatus
  passed: boolean
  details: string
}

interface PDFResult {
  fileName: string
  /** Size of the file in bytes, as measured by the server. */
  fileSize: number
  pageCount: number
  checks: PDFCheck[]
  score: number
  summary: {
    total: number
    passed: number
    failed: number
    notChecked: number
    critical: number
    serious: number
    moderate: number
    minor: number
  }
  aiAnalysis?: {
    overview: string
    topIssues: Array<{ issue: string; fix: string; priority: string }>
    recommendation: string
  }
  creditsUsed?: number
  remainingCredits?: number
}

/** The per-page starting price of the remediation service, read from lib/service-pricing.ts by the page. */
export interface RemediationOffer {
  href: string
  /** Formatted, for example "$3". */
  fromPricePerPage: string
  /** Formatted, for example "$150". */
  minimumOrder: string
}

const statusOf = (check: PDFCheck): CheckStatus => check.status ?? (check.passed ? "pass" : "fail")

// The hover colours repeat the resting ones, so the badge's default hover background cannot sit behind this text.
const severityColors: Record<string, string> = {
  critical: "bg-red-100 text-red-800 hover:bg-red-100 dark:bg-red-950 dark:text-red-200 dark:hover:bg-red-950",
  serious: "bg-orange-100 text-orange-800 hover:bg-orange-100 dark:bg-orange-950 dark:text-orange-200 dark:hover:bg-orange-950",
  moderate: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 dark:bg-yellow-950 dark:text-yellow-200 dark:hover:bg-yellow-950",
  minor: "bg-blue-100 text-blue-800 hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-200 dark:hover:bg-blue-950",
}

const categoryLabels: Record<string, { label: string; icon: typeof FileText }> = {
  structure: { label: "Document Structure", icon: BarChart3 },
  text: { label: "Text & Fonts", icon: FileText },
  navigation: { label: "Navigation", icon: FileText },
  metadata: { label: "Metadata", icon: Info },
  images: { label: "Images", icon: FileText },
}

export default function PDFAccessibilityChecker({ remediation }: { remediation?: RemediationOffer }) {
  const { isSignedIn } = useUser()
  const { refreshCredits } = useCredits()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // The route's reason for a refusal (INSUFFICIENT_CREDITS, SIGN_IN_REQUIRED...), which picks the next step offered.
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [result, setResult] = useState<PDFResult | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null)

  const fail = (message: string, code: string | null = null) => {
    setError(message)
    setErrorCode(code)
  }

  const handleFile = useCallback(
    (file: File) => {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name)
      if (!isPdf) {
        fail("Please upload a PDF file")
        return
      }
      // The file is sent as base64 inside JSON, and a request over about 4.5 MB is rejected before it
      // reaches the tool, so 3 MB of PDF is the most that can be checked here. The server measures
      // the file again; this check only saves the wait.
      if (file.size > UPLOAD_LIMIT_BYTES) {
        fail(
          `This PDF is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Files must be ${UPLOAD_LIMIT_LABEL} or smaller to be checked here. Try a smaller export, or split the document.`
        )
        return
      }
      if (!isSignedIn) {
        fail(`Please sign in to use the PDF Accessibility Checker. Each scan costs ${SCAN_CREDITS} credits.`, "SIGN_IN_REQUIRED")
        return
      }
      setSelectedFile({ name: file.name, size: file.size })
      setError(null)
      setErrorCode(null)
      setResult(null)

      // Read and upload
      const reader = new FileReader()
      reader.onload = async (event) => {
        const fileData = event.target?.result as string
        await analyzeFile(fileData, file.name)
      }
      reader.onerror = () => fail("That file could not be read. Please try again.")
      reader.readAsDataURL(file)
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isSignedIn]
  )

  const analyzeFile = async (fileData: string, fileName: string) => {
    setIsLoading(true)
    setError(null)
    setErrorCode(null)

    try {
      const response = await fetch("/api/tools/pdf-accessibility-checker", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // One key per file dropped, so a request the browser or network repeats is charged once.
          [IDEMPOTENCY_HEADER]: newIdempotencyKey(),
        },
        // The size is not sent: the server measures the bytes it receives.
        body: JSON.stringify({ fileData, fileName }),
      })

      // Read as text first. An oversized request or a timeout is answered by the platform with an
      // error page, and parsing that as JSON would show "Unexpected token" instead of a reason.
      const reply = await readApiReply<PDFResult>(response, "The scan failed. Please try again.")
      if (!reply.ok || !reply.data) {
        const message = reply.error ?? "The scan failed. Please try again."
        fail(message, reply.code)
        toast.error(message)
        return
      }

      setResult(reply.data)
      refreshCredits()
      toast.success("PDF scan completed")
    } catch {
      const message = "We could not reach the PDF checker. Check your connection and try again."
      fail(message)
      toast.error(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)
      if (e.dataTransfer.files?.[0]) {
        handleFile(e.dataTransfer.files[0])
      }
    },
    [handleFile]
  )

  const copyResults = useCallback(() => {
    if (!result) return
    const notChecked = result.checks.filter((c) => statusOf(c) === "not_checked")
    const text = `PDF Accessibility Report: ${result.fileName}\n\nScore: ${result.score}/100 (automated checks only)\nPages: ${result.pageCount}\nChecks: ${result.summary.passed}/${result.summary.total} passed\nFailed: ${result.summary.critical} critical, ${result.summary.serious} serious, ${result.summary.moderate} moderate, ${result.summary.minor} minor\n\n${result.checks
      .filter((c) => statusOf(c) === "fail")
      .map((c) => `[${c.severity.toUpperCase()}] ${c.name}: ${c.details}`)
      .join("\n")}${
      notChecked.length > 0 ? `\n\nCould not be checked:\n${notChecked.map((c) => `${c.name}: ${c.details}`).join("\n")}` : ""
    }\n\nAutomated checks do not establish WCAG or PDF/UA conformance. Manual review is required.\nScanned by Accessibility.build`
    navigator.clipboard.writeText(text)
    toast.success("Results copied to clipboard!")
  }, [result])

  const downloadResults = useCallback(() => {
    if (!result) return
    const payload = {
      generatedAt: new Date().toISOString(),
      notice: "Automated checks do not establish WCAG or PDF/UA conformance. Manual review is required.",
      ...result,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const href = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = `${result.fileName.replace(/\.pdf$/i, "")}-accessibility-scan.json`
    anchor.click()
    URL.revokeObjectURL(href)
    toast.success("JSON evidence downloaded")
  }, [result])

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-700 dark:text-green-400"
    if (score >= 70) return "text-yellow-800 dark:text-yellow-400"
    if (score >= 50) return "text-orange-700 dark:text-orange-400"
    return "text-red-700 dark:text-red-400"
  }

  // Group checks by category
  const groupedChecks = result
    ? result.checks.reduce(
        (acc, check) => {
          if (!acc[check.category]) acc[check.category] = []
          acc[check.category].push(check)
          return acc
        },
        {} as Record<string, PDFCheck[]>
      )
    : {}

  const failedCount = result ? result.summary.failed : 0
  const notCheckedCount = result ? result.summary.notChecked ?? 0 : 0

  // What a screen reader hears while the scan runs and when the report is ready. Errors go to the alert.
  const liveMessage = isLoading
    ? "Scanning the PDF. This usually takes less than a minute."
    : result
      ? `Scan complete for ${result.fileName}. Score ${result.score} out of 100. ${result.summary.passed} checks passed, ${failedCount} failed${
          notCheckedCount > 0 ? `, ${notCheckedCount} could not be checked` : ""
        }. The report is below.`
      : ""

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 sm:px-6">
      <h2 className="sr-only">PDF accessibility scan workspace</h2>
      {/* Always in the page, so that a change to its text is announced. */}
      <div role="status" aria-live="polite" className="sr-only">
        {liveMessage}
      </div>
      {/* Upload Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-red-500" />
            PDF Accessibility Checker
          </CardTitle>
          <CardDescription>
            Upload a PDF to inspect detectable structure, metadata, text, image, and navigation signals. Manual PDF/UA review is still required.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Drag & Drop Zone */}
          <div
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
              dragActive
                ? "border-primary bg-primary/5"
                : "border-muted-foreground/25 hover:border-primary/50",
              isLoading && "pointer-events-none opacity-60"
            )}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            aria-label="Upload PDF file"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                fileInputRef.current?.click()
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              aria-label="Upload a PDF"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0])
              }}
              disabled={isLoading}
            />
            {isLoading ? (
              <>
                <Loader2 className="mx-auto h-10 w-10 animate-spin text-red-500 mb-3" />
                <p className="text-lg font-medium">Analyzing PDF...</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Checking tags, metadata, text, images, fonts, forms, tables and links, then writing a short summary.
                </p>
              </>
            ) : (
              <>
                <Upload className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-lg font-medium">
                  {selectedFile ? selectedFile.name : "Drop a PDF here or click to upload"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  PDF files up to {UPLOAD_LIMIT_LABEL}. Each scan costs {SCAN_CREDITS} credits, returned if the scan fails.
                </p>
              </>
            )}
          </div>

          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              <p className="mb-1 font-medium leading-none">Error</p>
              <AlertDescription>
                {error}
                {errorCode === "INSUFFICIENT_CREDITS" && (
                  <div className="mt-3">
                    <Button asChild variant="outline" size="sm">
                      <Link href="/pricing">Buy credits</Link>
                    </Button>
                  </div>
                )}
                {errorCode === "SIGN_IN_REQUIRED" && (
                  <div className="mt-3">
                    <Button asChild variant="outline" size="sm">
                      <Link href={signInUrlFor(TOOL_PATH)}>Sign in</Link>
                    </Button>
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          {!isSignedIn && (
            <div className="mt-4 flex items-start gap-3 rounded-lg border p-4 text-sm">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="mb-1 font-medium leading-none">Sign in required</p>
                <p className="text-muted-foreground">
                  <Link href={signInUrlFor(TOOL_PATH)} className="font-medium text-foreground underline underline-offset-2">
                    Sign in
                  </Link>{" "}
                  to use the PDF Accessibility Checker. Each scan costs {SCAN_CREDITS} credits, and new accounts start with 100.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <div className="space-y-6 mt-6">
          {/* Score Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-lg font-bold">{result.fileName}</h3>
                  <p className="text-sm text-muted-foreground">
                    {result.pageCount} pages &middot; {(result.fileSize / 1024).toFixed(0)} KB
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={copyResults}>
                    <Copy className="mr-2 h-3 w-3" />
                    Copy
                  </Button>
                  <Button variant="outline" size="sm" onClick={downloadResults}>
                    <Download className="mr-2 h-3 w-3" />
                    JSON
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Score */}
                <div className="text-center p-4 rounded-lg border">
                  <div className={cn("text-4xl font-bold", getScoreColor(result.score))}>
                    {result.score}
                    <span className="text-lg text-muted-foreground">/100</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Automated Scan Score</p>
                  <Progress value={result.score} aria-label="Automated scan score out of 100" className="mt-2 h-2" />
                </div>

                {/* Passed/Failed */}
                <div className="text-center p-4 rounded-lg border">
                  <div className="flex items-center justify-center gap-4">
                    <div>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-400">{result.summary.passed}</p>
                      <p className="text-xs text-muted-foreground">Passed</p>
                    </div>
                    <div className="h-8 w-px bg-border" />
                    <div>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400">{result.summary.failed}</p>
                      <p className="text-xs text-muted-foreground">Failed</p>
                    </div>
                    {notCheckedCount > 0 && (
                      <>
                        <div className="h-8 w-px bg-border" />
                        <div>
                          <p className="text-2xl font-bold">{notCheckedCount}</p>
                          <p className="text-xs text-muted-foreground">Not checked</p>
                        </div>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">{result.summary.total} total checks</p>
                </div>

                {/* Severity Breakdown */}
                <div className="p-4 rounded-lg border space-y-1.5">
                  <p className="sr-only">Failed checks by severity</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-red-700 dark:text-red-400">Critical</span>
                    <span className="font-bold">{result.summary.critical}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-orange-700 dark:text-orange-400">Serious</span>
                    <span className="font-bold">{result.summary.serious}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-yellow-800 dark:text-yellow-400">Moderate</span>
                    <span className="font-bold">{result.summary.moderate}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-blue-700 dark:text-blue-400">Minor</span>
                    <span className="font-bold">{result.summary.minor}</span>
                  </div>
                </div>
              </div>

              <p className="mt-4 text-sm text-muted-foreground">
                The score covers these automated checks only. It does not establish WCAG or PDF/UA conformance: reading
                order, the accuracy of alt text and whether the tags match the content need a person.
                {typeof result.creditsUsed === "number" && result.creditsUsed > 0
                  ? ` ${result.creditsUsed} credits used${typeof result.remainingCredits === "number" ? `, ${result.remainingCredits} left` : ""}.`
                  : ""}
              </p>
            </CardContent>
          </Card>

          {/* One contextual next step, only when something failed. */}
          {failedCount > 0 && remediation && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
              <p className="text-sm">
                <span className="font-medium">{failedCount === 1 ? "1 check failed." : `${failedCount} checks failed.`}</span>{" "}
                PDF remediation by hand, from {remediation.fromPricePerPage} per page ({remediation.minimumOrder} minimum order).
              </p>
              <Button asChild size="sm">
                <Link href={remediation.href}>
                  Get these pages fixed
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}

          {/* AI Analysis */}
          {result.aiAnalysis && (
            <Card className="border-purple-200 dark:border-purple-800/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Sparkles className="h-5 w-5 text-purple-500" />
                  AI Analysis
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm">{result.aiAnalysis.overview}</p>

                {result.aiAnalysis.topIssues.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-semibold text-sm">Priority Fixes</h4>
                    {result.aiAnalysis.topIssues.map((issue, i) => (
                      <div key={i} className="p-3 rounded-lg border bg-card">
                        <div className="flex items-start gap-2">
                          <Badge variant="outline" className="text-xs flex-shrink-0 mt-0.5">
                            {issue.priority || `#${i + 1}`}
                          </Badge>
                          <div>
                            <p className="text-sm font-medium">{issue.issue}</p>
                            <p className="text-xs text-muted-foreground mt-1">{issue.fix}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {result.aiAnalysis.recommendation && (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription className="text-sm">
                      {result.aiAnalysis.recommendation}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )}

          {/* Detailed Checks by Category */}
          {Object.entries(groupedChecks).map(([category, checks]) => (
            <Card key={category}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {categoryLabels[category]?.label || category}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {checks.map((check) => {
                  const status = statusOf(check)
                  return (
                    <div
                      key={check.id}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-lg border",
                        status === "pass"
                          ? "bg-green-50/50 dark:bg-green-900/10 border-green-200 dark:border-green-800/30"
                          : "bg-card"
                      )}
                    >
                      {/* The outcome is also written out below, so it never depends on the icon or its colour. */}
                      {status === "pass" ? (
                        <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      ) : status === "fail" ? (
                        <XCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <HelpCircle className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-medium">{check.name}</span>
                          <span className="text-xs font-medium text-muted-foreground">
                            {status === "pass" ? "Passed" : status === "fail" ? "Failed" : "Could not be checked"}
                          </span>
                          {status === "fail" && (
                            <Badge className={cn("text-xs", severityColors[check.severity])}>
                              {check.severity}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">{check.details}</p>
                        <p className="text-xs text-muted-foreground mt-1">{check.wcagCriteria}</p>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
