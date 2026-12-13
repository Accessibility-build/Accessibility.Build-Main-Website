import { NextRequest, NextResponse } from "next/server"
import { AxePuppeteer } from "@axe-core/puppeteer"
import { parsePublicUrl } from "@/lib/public-url"
import { withRenderedPage } from "@/lib/render/browser"
import { recordUrlToolRun, toolErrorResponse, urlToolRateLimit } from "@/lib/render/route"
import { OVERLAY_VENDORS, type OverlayVendor } from "@/lib/overlay-vendors"

export const runtime = "nodejs"
export const maxDuration = 60

// POST { url }. Loads the page in the shared headless Chrome (lib/render/browser.ts), looks for
// the signatures of known overlay widgets, then runs axe-core on the page as the overlay left it.
//
// The page is loaded through withRenderedPage and nothing else: the address is resolved and
// refused if it is private, every redirect and subresource the page asks for goes through the
// same check, the browser keeps its same-origin rules, robots.txt is honoured and the request is
// signed as AccessibilityBuildBot. This route used to launch its own Chrome with web security
// switched off, which let a hostile page read any HTTP service the function could reach.

/** Per-address hourly limit, the same as the other tools that launch Chrome. */
const rateLimit = urlToolRateLimit(15)
/** Overlay widgets inject themselves after load; give them time before looking. */
const WIDGET_SETTLE_MS = 3_000
/** axe-core gets what is left of the function's 60 seconds, and never less than this. */
const RUN_BUDGET_MS = 52_000
const MIN_AXE_MS = 6_000

// Shape of a single vendor detection result produced inside page.evaluate
interface OverlayDetection {
  vendorKey: string
  scriptUrl: string | null
  widgetFound: boolean
  domPatterns: string[]
  globalVarsFound: string[]
}

interface AxeSummary {
  /** False when axe-core could not finish on this page; the numbers are then empty, not zero findings. */
  ran: boolean
  /** Failing elements, by the severity of the rule they fail. */
  violations: { critical: number; serious: number; moderate: number; minor: number; total: number }
  /** Rules with at least one failing element. axe-core reports rules; the counts above are elements. */
  failingRules: number
  totalPasses: number
  accessibilityScore: number
  topViolations: Array<{ id: string; impact: string; description: string; help: string; helpUrl: string; count: number }>
}

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 } as const

/**
 * Runs inside the page. Looks for each vendor's script URLs, inline script references, element ids
 * and classes, very high z-index widgets and window globals.
 */
function detectOverlays(vendors: Record<string, OverlayVendor>): OverlayDetection[] {
      const detected: Array<{
        vendorKey: string
        scriptUrl: string | null
        widgetFound: boolean
        domPatterns: string[]
        globalVarsFound: string[]
      }> = []

      // 1. Check all script sources
      const scripts = Array.from(document.querySelectorAll("script[src]"))
      const scriptSrcs = scripts.map((s) => (s as HTMLScriptElement).src.toLowerCase())

      // 2. Check inline scripts
      const inlineScripts = Array.from(document.querySelectorAll("script:not([src])"))
      const inlineContent = inlineScripts.map((s) => s.textContent?.toLowerCase() || "").join(" ")

      for (const [vendorKey, vendor] of Object.entries(vendors)) {
        let matchedScriptUrl: string | null = null
        let widgetFound = false
        const matchedDomPatterns: string[] = []
        const matchedGlobalVars: string[] = []

        // Check script sources
        for (const src of scriptSrcs) {
          for (const pattern of vendor.scriptPatterns) {
            if (src.includes(pattern.toLowerCase())) {
              matchedScriptUrl = scripts.find(
                (s) => (s as HTMLScriptElement).src.toLowerCase().includes(pattern.toLowerCase())
              )?.getAttribute("src") || src
              break
            }
          }
          if (matchedScriptUrl) break
        }

        // Check inline scripts for vendor references
        if (!matchedScriptUrl) {
          for (const pattern of vendor.scriptPatterns) {
            if (inlineContent.includes(pattern.toLowerCase())) {
              matchedScriptUrl = `inline (contains "${pattern}")`
              break
            }
          }
        }

        // Check DOM patterns (IDs, classes, data attributes)
        for (const pattern of vendor.domPatterns) {
          const lowerPattern = pattern.toLowerCase()
          const byId = document.getElementById(pattern)
          const byClass = document.querySelector(`.${pattern}`)
          const byDataAttr = document.querySelector(`[data-${lowerPattern}]`)
          const byIdContains = document.querySelector(`[id*="${lowerPattern}"]`)
          const byClassContains = document.querySelector(`[class*="${lowerPattern}"]`)

          if (byId || byClass || byDataAttr || byIdContains || byClassContains) {
            matchedDomPatterns.push(pattern)
            widgetFound = true
          }
        }

        // Check for fixed-position widget elements (common overlay pattern)
        if (!widgetFound) {
          const fixedElements = document.querySelectorAll("*")
          for (const el of fixedElements) {
            const style = window.getComputedStyle(el)
            const zIndex = parseInt(style.zIndex) || 0
            if (
              (style.position === "fixed" || style.position === "absolute") &&
              zIndex > 999999
            ) {
              const elHtml = el.outerHTML.toLowerCase()
              for (const pattern of vendor.domPatterns) {
                if (elHtml.includes(pattern.toLowerCase())) {
                  matchedDomPatterns.push(`high-z-index widget (${pattern})`)
                  widgetFound = true
                  break
                }
              }
            }
            if (widgetFound) break
          }
        }

        // Check global variables
        for (const varName of vendor.globalVars) {
          try {
            if ((window as any)[varName] !== undefined) {
              matchedGlobalVars.push(varName)
            }
          } catch {
            // Ignore access errors
          }
        }

        // If any signal was found, add to detected
        if (matchedScriptUrl || matchedDomPatterns.length > 0 || matchedGlobalVars.length > 0) {
          detected.push({
            vendorKey,
            scriptUrl: matchedScriptUrl,
            widgetFound,
            domPatterns: matchedDomPatterns,
            globalVarsFound: matchedGlobalVars,
          })
        }
      }

      return detected
}

const EMPTY_AXE: AxeSummary = {
  ran: false,
  violations: { critical: 0, serious: 0, moderate: 0, minor: 0, total: 0 },
  failingRules: 0,
  totalPasses: 0,
  accessibilityScore: 0,
  topViolations: [],
}

/** axe-core on the page as the overlay left it. Resolves to `ran: false` instead of throwing. */
async function runAxe(page: ConstructorParameters<typeof AxePuppeteer>[0], budgetMs: number): Promise<AxeSummary> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const axeResults = await Promise.race([
      new AxePuppeteer(page).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("axe-core ran out of time")), budgetMs)
      }),
    ]).finally(() => clearTimeout(timer))

    const violations = { critical: 0, serious: 0, moderate: 0, minor: 0, total: 0 }
    for (const rule of axeResults.violations) {
      const impact = rule.impact as keyof typeof IMPACT_ORDER
      if (impact in IMPACT_ORDER) violations[impact] += rule.nodes.length
      violations.total += rule.nodes.length
    }

    const totalChecks = axeResults.violations.length + axeResults.passes.length
    const weighted = violations.critical * 10 + violations.serious * 5 + violations.moderate * 2 + violations.minor
    const accessibilityScore = totalChecks > 0 ? Math.max(0, Math.round(100 - (weighted / (totalChecks + weighted)) * 100)) : 0

    const topViolations = [...axeResults.violations]
      .sort(
        (a, b) =>
          (IMPACT_ORDER[a.impact as keyof typeof IMPACT_ORDER] ?? 4) - (IMPACT_ORDER[b.impact as keyof typeof IMPACT_ORDER] ?? 4),
      )
      .slice(0, 5)
      .map((rule) => ({
        id: rule.id,
        impact: rule.impact || "moderate",
        description: rule.description,
        help: rule.help,
        helpUrl: rule.helpUrl,
        count: rule.nodes.length,
      }))

    return {
      ran: true,
      violations,
      failingRules: axeResults.violations.length,
      totalPasses: axeResults.passes.length,
      accessibilityScore,
      topViolations,
    }
  } catch (error) {
    // axe-core cannot finish on some pages. Say so in the result; the overlay detection still stands.
    console.error("[Overlay Detector] axe-core did not finish:", error)
    return EMPTY_AXE
  }
}

export async function POST(request: NextRequest) {
  const limited = await rateLimit(request)
  if (limited) return limited

  const started = Date.now()
  let url: URL | null = null
  try {
    const body = await request.json().catch(() => ({}))
    url = await parsePublicUrl(body?.url)
    const target = url

    const scan = await withRenderedPage(
      target,
      { viewport: { width: 1280, height: 800 }, settleMs: WIDGET_SETTLE_MS, navigationTimeoutMs: 20_000 },
      async ({ page, title, finalUrl }) => {
        const detections = (await page.evaluate(detectOverlays, OVERLAY_VENDORS)) as OverlayDetection[]
        const axe = await runAxe(
          page as unknown as ConstructorParameters<typeof AxePuppeteer>[0],
          Math.max(MIN_AXE_MS, started + RUN_BUDGET_MS - Date.now()),
        )
        return { detections, axe, title, finalUrl }
      },
    )

    const overlays = scan.detections.map((detection) => ({
      vendor: OVERLAY_VENDORS[detection.vendorKey]?.name || detection.vendorKey,
      vendorWebsite: OVERLAY_VENDORS[detection.vendorKey]?.website || "",
      scriptUrl: detection.scriptUrl,
      widgetFound: detection.widgetFound,
      domPatterns: detection.domPatterns,
      globalVarsFound: detection.globalVarsFound,
    }))
    const scanDuration = Date.now() - started

    recordUrlToolRun(request, {
      tool: "overlay_detector",
      url,
      ok: true,
      durationMs: scanDuration,
      properties: { overlays: overlays.length, axe_ran: scan.axe.ran, failing_rules: scan.axe.failingRules },
    })

    return NextResponse.json(
      {
        url: target.toString(),
        finalUrl: scan.finalUrl,
        pageTitle: scan.title,
        overlayDetected: overlays.length > 0,
        overlays,
        axeRan: scan.axe.ran,
        accessibilityScore: scan.axe.accessibilityScore,
        totalPasses: scan.axe.totalPasses,
        failingRules: scan.axe.failingRules,
        violations: scan.axe.violations,
        topViolations: scan.axe.topViolations,
        scanDuration,
      },
      { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } },
    )
  } catch (error) {
    recordUrlToolRun(request, {
      tool: "overlay_detector",
      url,
      ok: false,
      durationMs: Date.now() - started,
      error: error instanceof Error ? error.message.slice(0, 200) : "unknown",
    })
    // Only messages written for visitors (PublicUrlError) are passed on; anything else is logged
    // and answered with the fixed sentence.
    return toolErrorResponse(error, "The overlay scan failed. Please try again.")
  }
}
