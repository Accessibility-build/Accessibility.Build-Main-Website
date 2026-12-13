"use client"

import { useState, useCallback } from "react"
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Loader2,
  Copy,
  Download,
  ExternalLink,
  Search,
  AlertCircle,
  ShieldAlert,
  ShieldCheck,
  Info,
} from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import Link from "next/link"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { AUTOMATED_COVERAGE } from "@/lib/data/site-facts"
import { postTool } from "@/lib/render/client"

interface OverlayResult {
  vendor: string
  vendorWebsite: string
  scriptUrl: string | null
  widgetFound: boolean
  domPatterns: string[]
  globalVarsFound: string[]
}

interface ViolationSummary {
  id: string
  impact: string
  description: string
  help: string
  helpUrl: string
  count: number
}

interface ScanResult {
  url: string
  pageTitle: string
  overlayDetected: boolean
  overlays: OverlayResult[]
  /** False when axe-core could not finish on the page: the numbers below are then empty, not a clean result. */
  axeRan?: boolean
  accessibilityScore: number
  totalPasses: number
  /** Rules with at least one failing element. The counts in `violations` are elements. */
  failingRules?: number
  violations: {
    critical: number
    serious: number
    moderate: number
    minor: number
    total: number
  }
  topViolations: ViolationSummary[]
  scanDuration: number
}

const impactColors: Record<string, string> = {
  critical: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  serious: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300",
  moderate: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  minor: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
}

export default function OverlayDetector() {
  const [url, setUrl] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<ScanResult | null>(null)
  // Read out from the status region: the scan starting, then its outcome. Errors use the alert.
  const [statusMessage, setStatusMessage] = useState("")

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!url.trim() || isLoading) return

      setIsLoading(true)
      setError(null)
      setResult(null)
      setStatusMessage("Scanning the page for overlays and running the accessibility checks. This can take up to a minute.")

      try {
        // postTool turns the route's errors and the rate limiter's 429 into the sentence to show.
        const data = await postTool<ScanResult>("/api/tools/overlay-detector", { url: url.trim() })
        setResult(data)
        setStatusMessage(
          `Scan complete. ${
            data.overlayDetected ? `Overlay detected: ${data.overlays.map((overlay) => overlay.vendor).join(", ")}.` : "No overlay detected."
          } ${
            data.axeRan === false
              ? "The accessibility checks could not run on this page."
              : `${data.violations.total} failing ${data.violations.total === 1 ? "element" : "elements"} found by the automated checks.`
          }`,
        )
        toast.success("Scan completed!")
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : "The overlay scan failed. Please try again."
        setError(msg)
        // The alert announces the reason itself.
        setStatusMessage("")
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    },
    [url, isLoading]
  )

  const copyResults = useCallback(() => {
    if (!result) return
    const text = `Overlay Detection Results for ${result.url}\n\nOverlay Detected: ${result.overlayDetected ? "Yes" : "No"}\n${
      result.overlays.length > 0
        ? `Vendors: ${result.overlays.map((o) => o.vendor).join(", ")}\n`
        : ""
    }${
      result.axeRan === false
        ? "Accessibility scan: could not run on this page\n"
        : `Automated Scan Score: ${result.accessibilityScore}/100\nFailing elements: ${result.violations.total} (${result.violations.critical} critical, ${result.violations.serious} serious)\n`
    }Scan Duration: ${(result.scanDuration / 1000).toFixed(1)}s\n\nScanned by Accessibility.build`
    navigator.clipboard.writeText(text)
    toast.success("Results copied to clipboard!")
  }, [result])

  const downloadResults = useCallback(() => {
    if (!result) return
    const payload = {
      generatedAt: new Date().toISOString(),
      notice: "Overlay signatures and automated checks require manual verification.",
      ...result,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" })
    const href = URL.createObjectURL(blob)
    const anchor = document.createElement("a")
    anchor.href = href
    anchor.download = "overlay-detection-evidence.json"
    anchor.click()
    URL.revokeObjectURL(href)
    toast.success("JSON evidence downloaded")
  }, [result])

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-600 dark:text-green-400"
    // yellow-600 is 2.9:1 on white, under the 3:1 that even large text needs.
    if (score >= 70) return "text-yellow-700 dark:text-yellow-400"
    if (score >= 50) return "text-orange-600 dark:text-orange-400"
    return "text-red-600 dark:text-red-400"
  }

  return (
    <div className="container mx-auto max-w-4xl py-8 px-4 sm:px-6">
      <h2 className="sr-only">Overlay detection workspace</h2>
      {/* Always mounted, so screen readers hear the scan start and finish. */}
      <p className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </p>
      {/* Input Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-amber-500" />
            Accessibility Overlay Detector
          </CardTitle>
          <CardDescription>
            Enter a URL to check if the website uses an accessibility overlay widget and see real accessibility issues the overlay fails to fix.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="url">Website URL</Label>
              <div className="flex gap-2">
                <Input
                  id="url"
                  type="text"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={isLoading}
                  className="flex-1"
                  aria-describedby="url-help"
                />
                <Button type="submit" disabled={isLoading || !url.trim()}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Scanning...
                    </>
                  ) : (
                    <>
                      <Search className="mr-2 h-4 w-4" />
                      Scan
                    </>
                  )}
                </Button>
              </div>
              <p id="url-help" className="text-sm text-muted-foreground">
                We&apos;ll scan the page for known overlay vendors (accessiBe, UserWay, AudioEye, EqualWeb, and more) and run a real WCAG accessibility audit.
              </p>
            </div>
          </form>

          {error && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Error</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Loading State */}
      {isLoading && (
        <Card className="mt-6">
          <CardContent className="py-12 text-center">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-amber-500 mb-4" />
            <p className="text-lg font-medium">Scanning website...</p>
            <p className="text-sm text-muted-foreground mt-1">
              Loading page, detecting overlays, and running WCAG audit. This can take up to a minute.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {result && (
        <div className="space-y-6 mt-6">
          {/* Detection Result */}
          <Card className={cn(
            "border-2",
            result.overlayDetected
              ? "border-amber-500/50 dark:border-amber-500/30"
              : "border-green-500/50 dark:border-green-500/30"
          )}>
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                {result.overlayDetected ? (
                  <ShieldAlert className="h-10 w-10 text-amber-500 flex-shrink-0" />
                ) : (
                  <ShieldCheck className="h-10 w-10 text-green-500 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl font-bold">
                    {result.overlayDetected
                      ? `Overlay Detected: ${result.overlays.map((o) => o.vendor).join(", ")}`
                      : "No Overlay Detected"}
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1 truncate">
                    {result.pageTitle || result.url}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Scanned in {(result.scanDuration / 1000).toFixed(1)}s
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
            </CardContent>
          </Card>

          {/* Overlay Details */}
          {result.overlayDetected && result.overlays.map((overlay, i) => (
            <Card key={i}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  {overlay.vendor}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {overlay.scriptUrl && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Script Source</p>
                      <p className="text-sm font-mono break-all mt-1">{overlay.scriptUrl}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Widget Visible</p>
                    <p className="text-sm mt-1">
                      {overlay.widgetFound ? (
                        <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20">Yes - Widget injected into page</Badge>
                      ) : (
                        <Badge variant="outline">Script loaded, widget not visible</Badge>
                      )}
                    </p>
                  </div>
                  {overlay.domPatterns.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">DOM Signatures Found</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {overlay.domPatterns.map((p, j) => (
                          <Badge key={j} variant="secondary" className="text-xs">{p}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {overlay.globalVarsFound.length > 0 && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Global Variables</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {overlay.globalVarsFound.map((v, j) => (
                          <Badge key={j} variant="secondary" className="text-xs font-mono">{v}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertTitle>Why This Matters</AlertTitle>
                  <AlertDescription>
                    Accessibility overlays add a widget to websites that claims to fix accessibility issues automatically. However, research and expert consensus show they cannot remediate most WCAG violations. The accessibility scan below shows real issues that persist despite the overlay being active.
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          ))}

          {/* Accessibility Score */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Shield className="h-5 w-5" />
                Real Accessibility Scan Results
                {result.overlayDetected && (
                  <Badge variant="outline" className="ml-2 text-xs">
                    With overlay active
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {result.overlayDetected
                  ? "These are real WCAG violations found while the overlay is running. The overlay does not fix these issues."
                    : "Automated WCAG-oriented scan results for this page; manual testing is still required."}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* axe-core cannot finish on some pages. Say so, instead of showing empty counts that read as a clean page. */}
              {result.axeRan === false && (
                <p className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
                  The automated accessibility checks could not finish on this page, so there is no score and no list of issues. This is not a clean result. The overlay detection above is unaffected. Try the scan again, or run the page through the{" "}
                  <Link href="/tools/url-accessibility-auditor" className="font-semibold underline underline-offset-2 hover:decoration-2">
                    URL Accessibility Auditor
                  </Link>
                  .
                </p>
              )}

              {/* Score Display */}
              {result.axeRan !== false && (
              <div className="text-center">
                <div className={cn("text-5xl font-bold", getScoreColor(result.accessibilityScore))}>
                  {result.accessibilityScore}
                  <span className="text-lg text-muted-foreground">/100</span>
                </div>
                <p className="text-sm text-muted-foreground mt-1">Automated Scan Score</p>
                <Progress
                  value={result.accessibilityScore}
                  aria-label={`Automated scan score: ${result.accessibilityScore} out of 100`}
                  className="mt-3 h-2 max-w-xs mx-auto"
                />
              </div>
              )}

              {/* Failing elements, by the severity of the rule they fail */}
              {result.axeRan !== false && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="text-center p-3 rounded-lg bg-red-50 dark:bg-red-900/20">
                  <XCircle className="h-5 w-5 text-red-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">{result.violations.critical}</p>
                  <p className="text-xs text-muted-foreground">Critical</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-orange-50 dark:bg-orange-900/20">
                  <AlertTriangle className="h-5 w-5 text-orange-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">{result.violations.serious}</p>
                  <p className="text-xs text-muted-foreground">Serious</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
                  <AlertCircle className="h-5 w-5 text-yellow-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-yellow-800 dark:text-yellow-300">{result.violations.moderate}</p>
                  <p className="text-xs text-muted-foreground">Moderate</p>
                </div>
                <div className="text-center p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                  <Info className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{result.violations.minor}</p>
                  <p className="text-xs text-muted-foreground">Minor</p>
                </div>
              </div>
              )}

              {/* axe-core reports failing rules; the four tiles above count the elements that fail them. */}
              {result.axeRan !== false && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground px-1">
                <span>
                  {result.violations.total} failing {result.violations.total === 1 ? "element" : "elements"}
                  {typeof result.failingRules === "number" ? ` across ${result.failingRules} ${result.failingRules === 1 ? "rule" : "rules"}` : ""}
                </span>
                <span>{result.totalPasses} rules passed</span>
              </div>
              )}

              {/* Top Violations */}
              {result.topViolations.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm">Top Issues Found</h4>
                  {result.topViolations.map((v, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-card"
                    >
                      <Badge className={cn("text-xs flex-shrink-0 mt-0.5", impactColors[v.impact])}>
                        {v.impact}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{v.help}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{v.description}</p>
                        <div className="flex items-center gap-3 mt-1.5">
                          <span className="text-xs text-muted-foreground">
                            {v.count} {v.count === 1 ? "instance" : "instances"}
                          </span>
                          <a
                            href={v.helpUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-primary underline underline-offset-2 hover:decoration-2 inline-flex items-center gap-1"
                          >
                            Learn more
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.axeRan !== false && result.violations.total === 0 && (
                <div className="text-center py-6">
                  <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400 mx-auto mb-2" aria-hidden="true" />
                  <p className="font-medium text-green-700 dark:text-green-300">
                    No automated WCAG violations detected
                  </p>
                  {/* The figure is the site's own benchmark (lib/data/site-facts.ts), not a remembered statistic. */}
                  <p className="text-sm text-muted-foreground mt-1">
                    That is not the same as an accessible page. {AUTOMATED_COVERAGE.sentence} See the{" "}
                    <Link href={AUTOMATED_COVERAGE.benchmarkRoute} className="font-medium text-foreground underline underline-offset-2 hover:decoration-2">
                      {AUTOMATED_COVERAGE.benchmarkLabel.toLowerCase()}
                    </Link>
                    . Manual testing is still needed.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Educational Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">What Are Accessibility Overlays?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                Accessibility overlays are third-party JavaScript widgets that claim to automatically detect and fix website accessibility issues. They typically add a toolbar icon that offers features like text resizing, contrast adjustment, and screen reader optimization.
              </p>
              <div>
                <h4 className="font-semibold text-foreground mb-2">Why Experts Oppose Overlays</h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    They cannot fix most WCAG violations. A script can only repair what a script can detect, and detection is partial: automated checkers found {AUTOMATED_COVERAGE.short} (
                    <Link href={AUTOMATED_COVERAGE.benchmarkRoute} className="font-medium text-foreground underline underline-offset-2 hover:decoration-2">
                      our benchmark
                    </Link>
                    )
                  </li>
                  <li>They may introduce new accessibility barriers (focus traps, screen reader conflicts, performance issues)</li>
                  <li>The presence of an overlay does not itself demonstrate legal or WCAG conformance</li>
                  <li>They are not a substitute for building accessibility into your design and development process</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-foreground mb-2">Better Alternatives</h4>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Conduct manual accessibility audits with assistive technology testing</li>
                  <li>Train your development team on WCAG 2.2 guidelines</li>
                  <li>Use automated testing tools (like axe-core) as part of your CI/CD pipeline</li>
                  <li>Engage users with disabilities for usability testing</li>
                  <li>Build accessibility into your design system from the ground up</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
