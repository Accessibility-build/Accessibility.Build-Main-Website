"use client"

import { useState } from "react"
import { computeAccessibleName } from "dom-accessibility-api"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Hash, 
  Search, 
  Eye, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Copy,
  Zap,
  TrendingUp,
  Users,
  Target
} from "lucide-react"

const SAMPLE_HTML = `<main>
  <h1>Account settings</h1>
  <section>
    <h2>Profile</h2>
    <h4>Contact details</h4>
  </section>
  <section>
    <h2>Notifications</h2>
    <h2>Notifications</h2>
  </section>
</main>`

type AnalysisSource = 'url' | 'html'

export interface HeadingData {
  level: number
  /** The accessible name: what a screen reader announces for the heading. */
  text: string
  position: number
  /** How the heading is written, for example "h2" or "div with role heading". */
  element: string
  /** True for role="heading" with no usable aria-level, which browsers treat as level 2. */
  levelAssumed: boolean
}

export interface AnalysisResult {
  source: AnalysisSource
  headings: HeadingData[]
  /** Headings left out because they are hidden from assistive technology. */
  hiddenCount: number
  issues: {
    type: 'error' | 'warning' | 'info'
    message: string
    heading?: HeadingData
    recommendation: string
  }[]
  seoScore: number
  accessibilityScore: number
  totalScore: number
}

const firstRole = (element: Element): string => (element.getAttribute('role') ?? '').trim().toLowerCase().split(/\s+/)[0] ?? ''

/** The heading level an element exposes, or null when it is not a heading. */
function headingLevel(element: Element): { level: number; assumed: boolean } | null {
  const role = firstRole(element)
  const native = /^h([1-6])$/i.exec(element.tagName)
  // A native heading given another role (such as presentation or tab) is no longer a heading.
  if (role ? role !== 'heading' : !native) return null

  const ariaLevel = Number.parseInt(element.getAttribute('aria-level') ?? '', 10)
  if (Number.isInteger(ariaLevel) && ariaLevel >= 1) return { level: ariaLevel, assumed: false }
  if (native) return { level: Number(native[1]), assumed: false }
  // role="heading" without aria-level: ARIA gives it level 2.
  return { level: 2, assumed: true }
}

function isHiddenFromAssistiveTechnology(element: Element, view: Window): boolean {
  if (element.closest('[aria-hidden="true"]')) return true
  const visibility = view.getComputedStyle(element).visibility
  if (visibility === 'hidden' || visibility === 'collapse') return true
  for (let node: Element | null = element; node; node = node.parentElement) {
    if (view.getComputedStyle(node).display === 'none') return true
  }
  return false
}

/** Used only if the name computation throws: text, plus the alt text of images. */
function fallbackName(element: Element): string {
  const label = element.getAttribute('aria-label')
  if (label?.trim()) return label
  const copy = element.cloneNode(true) as Element
  copy.querySelectorAll('img[alt]').forEach((image) => image.replaceWith(` ${image.getAttribute('alt') ?? ''} `))
  return copy.textContent ?? ''
}

/**
 * Reads the headings a screen reader would list: h1 to h6 and role="heading"
 * with aria-level, each with its accessible name, so a heading that holds only
 * an image with alt text is not reported as empty. The document needs a window
 * (see renderInert), because the name computation reads computed styles.
 */
export function extractHeadings(doc: Document): { headings: HeadingData[]; hiddenCount: number } {
  const view = doc.defaultView
  const headings: HeadingData[] = []
  let hiddenCount = 0
  if (!view) return { headings, hiddenCount }

  doc.querySelectorAll('h1, h2, h3, h4, h5, h6, [role]').forEach((element) => {
    const found = headingLevel(element)
    if (!found) return
    if (isHiddenFromAssistiveTechnology(element, view)) {
      hiddenCount += 1
      return
    }

    let name = ''
    try {
      name = computeAccessibleName(element)
    } catch {
      name = fallbackName(element)
    }

    const tag = element.tagName.toLowerCase()
    headings.push({
      level: found.level,
      text: name.replace(/\s+/g, ' ').trim(),
      position: headings.length + 1,
      element: /^h[1-6]$/.test(tag) ? tag : `${tag} with role heading`,
      levelAssumed: found.assumed
    })
  })

  return { headings, hiddenCount }
}

export function analyseHeadingList(
  headings: HeadingData[],
  source: AnalysisSource,
  hiddenCount = 0
): AnalysisResult {
  const issues: AnalysisResult['issues'] = []

  if (headings.length === 0) {
    issues.push({
      type: 'error',
      message: 'No headings found',
      recommendation:
        source === 'url'
          ? 'This tool reads the HTML the server sends and does not run JavaScript. If the page builds its content in the browser, its headings are not in that HTML. Open the page, copy the rendered HTML from your browser developer tools, and paste it into the Analyze HTML tab.'
          : 'Add a level 1 heading that names the page, and a heading for each main section.'
    })
  } else {
    // Check for H1 issues
    const h1Count = headings.filter(h => h.level === 1).length
    if (h1Count === 0) {
      issues.push({
        type: 'error',
        message: 'No level 1 heading found',
        recommendation: 'Add a clear page-level heading so users can identify the main topic. WCAG does not require a specific H1 count.'
      })
    } else if (h1Count > 1) {
      issues.push({
        type: 'info',
        message: `Multiple level 1 headings found (${h1Count})`,
        recommendation: 'Multiple H1 elements are valid HTML, but one clear page title is usually easier for users to understand. Review the outline in context.'
      })
    }
  }

  // Check for empty headings. A heading that holds an image with alt text has a name, so it is not empty.
  headings.filter(h => !h.text).forEach(heading => {
    issues.push({
      type: 'error',
      message: `Empty H${heading.level} heading (${heading.element})`,
      heading,
      recommendation: 'Give the heading text, or an image with alt text, or remove it. A screen reader announces an empty heading with nothing to read.'
    })
  })

  headings.filter(h => h.levelAssumed).forEach(heading => {
    issues.push({
      type: 'warning',
      message: 'role="heading" without aria-level',
      heading,
      recommendation: 'Add aria-level with the level you mean, or use an h1 to h6 element. Without it, browsers treat the heading as level 2.'
    })
  })

  // Check for hierarchy issues. Each skip is counted once, here, including an H1 followed by an H3.
  for (let i = 1; i < headings.length; i++) {
    const current = headings[i]
    const previous = headings[i - 1]

    if (current.level > previous.level + 1) {
      issues.push({
        type: 'warning',
        message: `Heading level skipped: H${previous.level} to H${current.level}`,
        heading: current,
        recommendation: `Use H${previous.level + 1} instead of H${current.level} so the outline does not skip a level.`
      })
    }
  }

  // Check for very long headings (SEO issue)
  headings.filter(h => h.text.length > 70).forEach(heading => {
    issues.push({
      type: 'warning',
      message: `Long heading (${heading.text.length} characters)`,
      heading,
      recommendation: 'Review whether the heading can be shorter without losing meaning. This is a readability heuristic, not a WCAG requirement.'
    })
  })

  // Check for duplicate headings
  const textCounts = new Map<string, number>()
  for (const heading of headings) {
    if (heading.text) textCounts.set(heading.text, (textCounts.get(heading.text) ?? 0) + 1)
  }
  textCounts.forEach((count, text) => {
    if (count > 1) {
      issues.push({
        type: 'info',
        message: `Duplicate heading text: "${text}" (${count} times)`,
        recommendation: 'Review whether each heading describes its own section. Repeated headings are harder to tell apart in a headings list.'
      })
    }
  })

  // Calculate scores
  const errorCount = issues.filter(i => i.type === 'error').length
  const warningCount = issues.filter(i => i.type === 'warning').length

  const seoScore = Math.max(0, 100 - (errorCount * 20) - (warningCount * 10))
  const accessibilityScore = Math.max(0, 100 - (errorCount * 25) - (warningCount * 5))
  const totalScore = Math.round((seoScore + accessibilityScore) / 2)

  return {
    source,
    headings,
    hiddenCount,
    issues,
    seoScore,
    accessibilityScore,
    totalScore
  }
}

const NEVER_RENDERED =
  'script, noscript, template, link, meta, base, iframe, frame, frameset, object, embed, applet, audio, video, source, track'
const LOADING_ATTRIBUTES = ['src', 'srcset', 'sizes', 'data', 'poster', 'background', 'ping', 'autofocus', 'loading']
const stripCssLoads = (css: string): string => css.replace(/@import[^;]*;?/gi, '').replace(/url\([^)]*\)/gi, 'none')

/**
 * Removes everything that would run or load, and nothing a heading needs.
 * Images keep their alt text and lose their source. Inline CSS stays, minus
 * anything it would fetch, so content hidden by a page's own style block is
 * still treated as hidden.
 */
function stripActiveContent(doc: Document): void {
  doc.querySelectorAll(NEVER_RENDERED).forEach((element) => element.remove())
  doc.querySelectorAll('style').forEach((style) => {
    style.textContent = stripCssLoads(style.textContent ?? '')
  })
  doc.querySelectorAll('*').forEach((element) => {
    for (const attribute of Array.from(element.attributes)) {
      const name = attribute.name.toLowerCase()
      if (LOADING_ATTRIBUTES.includes(name) || name.startsWith('on')) {
        element.removeAttribute(attribute.name)
      } else if (name === 'style') {
        element.setAttribute(attribute.name, stripCssLoads(attribute.value))
      } else if ((name === 'href' || name === 'xlink:href') && element.namespaceURI !== 'http://www.w3.org/1999/xhtml') {
        // SVG image and use elements load what their href points to.
        element.removeAttribute(attribute.name)
      }
    }
  })
}

/**
 * The accessible name computation needs a document with a window, which a
 * DOMParser document does not have. The cleaned markup is written into a frame
 * that is off screen, cannot run scripts (sandbox without allow-scripts) and
 * cannot load anything (Content-Security-Policy), read, and removed again.
 */
function renderInert<T>(html: string, read: (doc: Document) => T): T {
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  stripActiveContent(parsed)
  const styles = Array.from(parsed.querySelectorAll('head style'))
    .map((style) => style.outerHTML)
    .join('')

  const frame = document.createElement('iframe')
  frame.setAttribute('sandbox', 'allow-same-origin')
  frame.setAttribute('aria-hidden', 'true')
  frame.setAttribute('tabindex', '-1')
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:1024px;height:768px;border:0;'
  document.body.appendChild(frame)
  try {
    const doc = frame.contentDocument
    if (!doc) throw new Error('The analysis frame is not available')
    doc.open()
    doc.write(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">${styles}</head><body>${parsed.body.innerHTML}</body></html>`
    )
    doc.close()
    return read(doc)
  } finally {
    frame.remove()
  }
}

/** The whole analysis for one piece of markup. Runs in the browser only. */
export function analyzeHeadings(html: string, source: AnalysisSource): AnalysisResult {
  const { headings, hiddenCount } = renderInert(html, extractHeadings)
  return analyseHeadingList(headings, source, hiddenCount)
}

export default function HeadingAnalyzer() {
  const [mode, setMode] = useState<AnalysisSource>('url')
  const [url, setUrl] = useState("")
  const [htmlContent, setHtmlContent] = useState("")
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [results, setResults] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [statusMessage, setStatusMessage] = useState("")

  const activeInput = mode === 'url' ? url.trim() : htmlContent.trim()


  const summarise = (analysis: AnalysisResult): string => {
    const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
    if (analysis.headings.length === 0) {
      return analysis.source === 'url'
        ? 'Analysis complete. No headings were found in the HTML this address returned. The page may build its content with JavaScript, which this tool does not run.'
        : 'Analysis complete. No headings were found in the pasted HTML.'
    }
    const errors = analysis.issues.filter(issue => issue.type === 'error').length
    const warnings = analysis.issues.filter(issue => issue.type === 'warning').length
    const notes = analysis.issues.filter(issue => issue.type === 'info').length
    const hidden = analysis.hiddenCount > 0 ? ` ${count(analysis.hiddenCount, 'hidden heading was', 'hidden headings were')} left out.` : ''
    return `Analysis complete. ${count(analysis.headings.length, 'heading', 'headings')} found. ${count(errors, 'error', 'errors')}, ${count(warnings, 'warning', 'warnings')} and ${count(notes, 'note', 'notes')}.${hidden}`
  }

  // Only the tab that is open is analysed. Text left in the other tab is ignored.
  const handleAnalyze = async () => {
    if (!activeInput) {
      setError(mode === 'url' ? "Enter a website address to analyze." : "Paste some HTML to analyze.")
      return
    }

    setIsAnalyzing(true)
    setError(null)
    setResults(null)
    setStatusMessage(mode === 'url' ? 'Fetching the page.' : 'Analyzing the pasted HTML.')

    try {
      let htmlToAnalyze = htmlContent

      if (mode === 'url') {
        // URL fetching stays first-party and applies server-side private-network checks.
        try {
          const response = await fetch("/api/tools/heading-analyzer", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: url.trim() }),
          })
          const data = await response.json()
          if (!response.ok) throw new Error(data.error || "Unable to fetch URL")
          htmlToAnalyze = data.html
        } catch (fetchError) {
          setError(fetchError instanceof Error ? fetchError.message : "Unable to fetch URL. Try entering the HTML directly.")
          setStatusMessage('')
          setIsAnalyzing(false)
          return
        }
      }

      const analysis = analyzeHeadings(htmlToAnalyze, mode)
      setResults(analysis)
      setStatusMessage(summarise(analysis))
    } catch {
      setError("Failed to analyze content. Please check your input and try again.")
      setStatusMessage('')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const copyResults = async () => {
    if (!results) return

    const reportText = `
Heading Structure Analysis Report
================================

Source: ${results.source === 'url' ? url.trim() : 'Pasted HTML'}
Total Headings: ${results.headings.length}
Structure heuristic: ${results.totalScore}/100

Heading Structure:
${results.headings.map(h => `${'  '.repeat(Math.min(h.level, 6) - 1)}H${h.level}: ${h.text || '(empty)'}`).join('\n')}

Issues Found:
${results.issues.map(issue => `
${issue.type.toUpperCase()}: ${issue.message}
Recommendation: ${issue.recommendation}
`).join('\n')}

Report generated by Accessibility.build
    `.trim()

    try {
      await navigator.clipboard.writeText(reportText)
      setCopied(true)
      setStatusMessage('Report copied to the clipboard.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setStatusMessage('The browser blocked copying. Select the results and copy them by hand.')
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-700 dark:text-green-400"
    if (score >= 70) return "text-yellow-700 dark:text-yellow-400"
    return "text-red-700 dark:text-red-400"
  }

  const getScoreBadgeColor = (score: number) => {
    if (score >= 90) return "bg-green-100 text-green-800 border-green-200"
    if (score >= 70) return "bg-yellow-100 text-yellow-800 border-yellow-200"
    return "bg-red-100 text-red-800 border-red-200"
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="sr-only">Heading analysis workspace</h2>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hash className="h-5 w-5" />
            Analyze Heading Structure
          </CardTitle>
          <CardDescription>
            Choose a tab: fetch a public URL, or paste HTML. Only the tab that is open is analyzed.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* The open tab is the one that gets analyzed. Nothing is picked silently. */}
          <Tabs value={mode} onValueChange={(value) => setMode(value as AnalysisSource)} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="url" className="text-slate-700 dark:text-slate-200">Analyze URL</TabsTrigger>
              <TabsTrigger value="html" className="text-slate-700 dark:text-slate-200">Analyze HTML</TabsTrigger>
            </TabsList>
            
            <TabsContent value="url" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url">Website URL</Label>
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  aria-describedby="url-help"
                />
                <p id="url-help" className="text-sm text-muted-foreground">
                  This reads the HTML the server sends and does not run JavaScript. A page that builds its
                  content in the browser can show no headings here. If that happens, paste the rendered HTML
                  in the Analyze HTML tab.
                </p>
                {htmlContent.trim() ? (
                  <p className="text-sm text-muted-foreground">
                    The HTML in the other tab is kept, and it is not analyzed while this tab is open.
                  </p>
                ) : null}
              </div>
            </TabsContent>
            
            <TabsContent value="html" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="html">HTML Content</Label>
                <Textarea
                  id="html"
                  placeholder="Paste your HTML content here..."
                  value={htmlContent}
                  onChange={(e) => setHtmlContent(e.target.value)}
                  rows={10}
                  aria-describedby="html-help"
                />
                <p id="html-help" className="text-sm text-muted-foreground">
                  The HTML is analyzed in your browser. Scripts in it are not run and nothing in it is loaded.
                  Styles in external files are not applied, so a heading hidden only by an external stylesheet
                  is still listed.
                </p>
                {url.trim() ? (
                  <p className="text-sm text-muted-foreground">
                    The address in the other tab is kept, and it is not analyzed while this tab is open.
                  </p>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHtmlContent(SAMPLE_HTML)}
                >
                  Load sample HTML
                </Button>
              </div>
            </TabsContent>
          </Tabs>

          {error && (
            <Alert className="mt-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button 
            onClick={handleAnalyze}
            disabled={isAnalyzing || !activeInput}
            className="w-full mt-6"
          >
            {isAnalyzing ? (
              <>
                <Zap className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                Analyzing...
              </>
            ) : (
              <>
                <Search className="mr-2 h-4 w-4" aria-hidden="true" />
                {mode === 'url' ? 'Analyze This URL' : 'Analyze the Pasted HTML'}
              </>
            )}
          </Button>
          {/* Always on the page, so a screen reader hears each result when it arrives. */}
          <p role="status" className="mt-4 text-sm font-medium">
            {statusMessage}
          </p>
        </CardContent>
      </Card>

      {results && (
        <div className="space-y-8">
          {results.headings.length === 0 && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
              <h3 className="text-lg font-semibold">No headings found</h3>
              {results.source === 'url' ? (
                <>
                  <p className="mt-2 text-sm">
                    The HTML this address returned contains no headings. That does not prove the page has
                    none. This tool reads the HTML the server sends and does not run JavaScript, so a page
                    that builds its content in the browser looks empty here.
                  </p>
                  <p className="mt-2 text-sm">
                    To check the page as a visitor gets it, open it in your browser, open the developer
                    tools, copy the outer HTML of the html element, and paste it into the Analyze HTML tab.
                  </p>
                  <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => setMode('html')}>
                    Go to the Analyze HTML tab
                  </Button>
                </>
              ) : (
                <p className="mt-2 text-sm">
                  The pasted HTML contains no h1 to h6 elements and no elements with role heading
                  {results.hiddenCount > 0 ? `, apart from ${results.hiddenCount} hidden from assistive technology` : ''}.
                </p>
              )}
            </div>
          )}

          {/* Score Overview. Nothing is scored when there is nothing to score. */}
          {results.headings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  SEO Heuristic
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className={`text-4xl font-bold ${getScoreColor(results.seoScore)}`}>
                    {results.seoScore}
                  </div>
                  <div className="text-sm text-muted-foreground">out of 100</div>
                  <Badge className={`mt-2 ${getScoreBadgeColor(results.seoScore)}`}>
                    {results.seoScore >= 90 ? 'Excellent' : results.seoScore >= 70 ? 'Good' : 'Needs Work'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-blue-600" />
                  Structure Heuristic
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className={`text-4xl font-bold ${getScoreColor(results.accessibilityScore)}`}>
                    {results.accessibilityScore}
                  </div>
                  <div className="text-sm text-muted-foreground">out of 100</div>
                  <Badge className={`mt-2 ${getScoreBadgeColor(results.accessibilityScore)}`}>
                    {results.accessibilityScore >= 90 ? 'Excellent' : results.accessibilityScore >= 70 ? 'Good' : 'Needs Work'}
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-600" />
                  Combined Heuristic
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className={`text-4xl font-bold ${getScoreColor(results.totalScore)}`}>
                    {results.totalScore}
                  </div>
                  <div className="text-sm text-muted-foreground">out of 100</div>
                  <Badge className={`mt-2 ${getScoreBadgeColor(results.totalScore)}`}>
                    {results.totalScore >= 90 ? 'Excellent' : results.totalScore >= 70 ? 'Good' : 'Needs Work'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
          )}

          {/* Heading Structure */}
          <Card>
            <CardHeader>
              <div className="flex flex-col md:!flex-row md:items-center justify-between gap-4 md:gap-0">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Hash className="h-5 w-5" />
                    Heading Structure ({results.headings.length} headings)
                  </CardTitle>
                  <CardDescription>
                    Each heading with its level and its accessible name, which is what a screen reader
                    announces. It covers h1 to h6 and elements with role heading.
                    {results.hiddenCount > 0
                      ? ` ${results.hiddenCount} hidden from assistive technology ${results.hiddenCount === 1 ? 'was' : 'were'} left out.`
                      : ''}
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={() => void copyResults()} className="w-full md:w-auto self-start md:self-auto">
                  {copied ? (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4 text-green-700 dark:text-green-400" aria-hidden="true" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                      Copy Report
                    </>
                  )}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {results.headings.length > 0 ? (
                <ol className="space-y-3">
                  {results.headings.map((heading, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 p-3 rounded-lg border bg-muted/30"
                      style={{ marginLeft: `${(Math.min(heading.level, 6) - 1) * 20}px` }}
                    >
                      <Badge variant="outline" className="text-xs">
                        <span className="sr-only">Level </span>
                        <span aria-hidden="true">H</span>
                        {heading.level}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium break-words">{heading.text || 'Empty heading'}</p>
                        {heading.element.includes('role') && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Written as {heading.element}
                            {heading.levelAssumed ? ', with no aria-level' : ''}
                          </p>
                        )}
                        {heading.text.length > 70 && (
                          <p className="text-xs text-orange-700 dark:text-orange-300 mt-1">
                            Long heading ({heading.text.length} chars)
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Hash className="h-12 w-12 mx-auto mb-4 opacity-20" aria-hidden="true" />
                  <p>No headings found in the content</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Issues */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Issues & Recommendations ({results.issues.length})
              </CardTitle>
              <CardDescription>
                Identified problems and actionable solutions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {results.issues.length > 0 ? (
                // A plain list. The summary above is the one announcement, so these are not alerts.
                <ul className="space-y-4">
                  {results.issues.map((issue, index) => (
                    <li key={index} className={cn(
                      "rounded-lg border p-4",
                      issue.type === 'error' && 'border-red-300 bg-red-50 text-red-950 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100',
                      issue.type === 'warning' && 'border-yellow-300 bg-yellow-50 text-yellow-950 dark:border-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-100',
                      issue.type === 'info' && 'border-blue-300 bg-blue-50 text-blue-950 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-100'
                    )}>
                      <div className="flex items-start gap-3">
                        {issue.type === 'error' && <XCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />}
                        {issue.type === 'warning' && <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />}
                        {issue.type === 'info' && <Eye className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />}
                        <div className="flex-1 min-w-0">
                          <div className="font-medium break-words">
                            <span className="sr-only">
                              {issue.type === 'error' ? 'Error: ' : issue.type === 'warning' ? 'Warning: ' : 'Note: '}
                            </span>
                            {issue.message}
                          </div>
                          <div className="text-sm mt-1">
                            {issue.recommendation}
                          </div>
                          {issue.heading && (
                            <div className="mt-2 text-xs break-words">
                              Affected heading: {issue.heading.text ? `"${issue.heading.text}"` : `empty H${issue.heading.level}`}
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-700 dark:text-green-400" aria-hidden="true" />
                  <p className="font-medium text-green-700 dark:text-green-400">No structural heuristics were triggered.</p>
                  <p>Review heading meaning and page context manually before treating the outline as complete.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
