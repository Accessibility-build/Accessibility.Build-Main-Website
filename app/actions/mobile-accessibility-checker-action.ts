"use server"

import { AxePuppeteer } from '@axe-core/puppeteer'
import type { Page } from 'puppeteer-core'
import { currentUser } from "@clerk/nextjs/server"
import { completeTrialUse, releaseTrialUse, reserveTrialUse } from "@/lib/trial-usage"
import { hasServerUnlimitedAccess } from "@/lib/unlimited-access-server"
import { refundCredits, reserveCredits, settleCredits, type CreditReservation } from "@/lib/credits"
import { PublicUrlError, parsePublicUrl } from "@/lib/public-url"
import { withRenderedPage } from "@/lib/render/browser"
import type { MobileCheckOutcome } from "@/lib/tools/mobile-check"
import { creditRefusal, trialRefusal, unavailableRefusal, type RefusedRun } from "@/lib/tools/tool-refusals"

import {
  AccessibilityImpact,
  AccessibilityIssue,
  MOBILE_ACCESSIBILITY_AUDIT_DEVICES,
  MobileFriendlyIssue,
  MobileAccessibilityAuditResult,
} from '@/lib/mobile-accessibility-checker-types'

const TOOL = "mobile_accessibility_checker" as const
const AXE_IMPACT_WEIGHTS: Record<AccessibilityImpact, number> = {
  critical: 12,
  serious: 8,
  moderate: 4,
  minor: 2,
}

/**
 * A modern iOS user agent, for sites that pick their mobile layout from it. The shared renderer
 * appends our bot token and signs every request (Web Bot Auth), so sites can see and verify who
 * is asking.
 */
const PHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1'

/**
 * Evaluates a page's accessibility using Axe (WCAG 2.2 and best-practice tags), extracts violations, and reports a simple screen-reader compatibility indicator.
 *
 * @param page - Puppeteer Page instance to analyze
 * @returns An object with:
 *  - `score`: numeric accessibility score (0–100)
 *  - `issues`: array of Axe violation help strings
 *  - `screenReaderCompatibility`: `true` if `score` is greater than 85 and common semantic landmarks are present, `false` otherwise
 */
async function analyzeAccessibility(page: Page) {
  // Use WCAG 2.2 tags explicitly
  const axeResults = await new AxePuppeteer(page as unknown as ConstructorParameters<typeof AxePuppeteer>[0])
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze()

  const issues: AccessibilityIssue[] = axeResults.violations
    .map((violation) => {
      const impact = (violation.impact || 'moderate') as AccessibilityImpact
      const sampleNodes = violation.nodes.slice(0, 3).map((node) => ({
        selector: node.target.join(', ') || 'Unavailable selector',
        htmlSnippet: (node.html || '').replace(/\s+/g, ' ').slice(0, 180),
        failureSummary: node.failureSummary || 'Review this element in context.',
      }))

      return {
        id: violation.id,
        impact,
        title: violation.help,
        description: violation.description,
        recommendation: violation.help,
        helpUrl: violation.helpUrl,
        wcagCriteria: violation.tags.filter((tag) => tag.startsWith('wcag')),
        affectedNodes: violation.nodes.length,
        sampleNodes,
      }
    })
    .sort((left, right) => {
      const leftWeight = AXE_IMPACT_WEIGHTS[left.impact]
      const rightWeight = AXE_IMPACT_WEIGHTS[right.impact]
      if (leftWeight !== rightWeight) {
        return rightWeight - leftWeight
      }

      return right.affectedNodes - left.affectedNodes
    })

  const summary = issues.reduce(
    (acc, issue) => {
      acc.total += 1
      acc[issue.impact] += 1
      return acc
    },
    {
      total: 0,
      critical: 0,
      serious: 0,
      moderate: 0,
      minor: 0,
    }
  )

  const penalty = issues.reduce((sum, issue) => {
    return sum + (AXE_IMPACT_WEIGHTS[issue.impact] * Math.min(issue.affectedNodes, 5))
  }, 0)
  const score = Math.max(0, 100 - penalty)

  // Check for critical semantic structures for slightly more "dynamic" compatibility check
  const hasLandmarks = await page.evaluate(() => {
    const roles = ['main', 'navigation', 'banner', 'contentinfo', 'search'];
    return roles.some(role => document.querySelector(`[role="${role}"]`) !== null) || 
           document.querySelector('main, nav, header, footer') !== null;
  });

  return { 
    score, 
    summary,
    issues, 
    screenReaderCompatibility: score >= 85 && hasLandmarks && summary.critical === 0
  }
}

/**
 * Analyzes interactive elements on the page for touch target size issues.
 *
 * Flags elements that are not visible or have zero area as ignored, marks targets smaller than 44×44 CSS pixels as warnings, and marks targets smaller than 24×24 CSS pixels as errors.
 *
 * @returns An object with:
 *  - `total`: number of interactive targets inspected,
 *  - `passing`: number of targets meeting the recommended size,
 *  - `failing`: number of targets below the recommended size,
 *  - `issues`: array of detected issues where each item includes `element` (identifier), `size` (`width`/`height` in CSS pixels), `position` (`x`/`y`), `severity` (`'warning'` or `'error'`), and `recommendation`.
 */
async function analyzeTouchTargets(page: Page) {
  return page.evaluate(() => {
    const interactiveSelectors = 'a, button, input, select, textarea, summary, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])';
    const elements = Array.from(document.querySelectorAll(interactiveSelectors)) as HTMLElement[];

    const getSelector = (el: HTMLElement) => {
      if (el.id) return `#${el.id}`;
      const classNames = Array.from(el.classList).slice(0, 2);
      if (classNames.length > 0) {
        return `${el.tagName.toLowerCase()}.${classNames.join('.')}`;
      }
      return el.tagName.toLowerCase();
    };

    const getLabel = (el: HTMLElement) => {
      const ariaLabel = el.getAttribute('aria-label');
      const ariaLabelledBy = el.getAttribute('aria-labelledby');
      const title = el.getAttribute('title');
      const placeholder = el.getAttribute('placeholder');
      const text = el.textContent?.replace(/\s+/g, ' ').trim();

      return ariaLabel || ariaLabelledBy || title || placeholder || text || null;
    };
    
    let total = 0;
    let passing = 0;
    let failing = 0;
    let errorCount = 0;
    let warningCount = 0;
    const issues: any[] = [];

    for (const el of elements) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      
      // Strict WCAG 2.5.5 compliance check: Target Size (Enhanced) is 44x44 CSS pixels
      // Note: WCAG 2.2 SC 2.5.8 Target Size (Minimum) is 24x24 px. 
      // We will flag < 24px as error (WCAG 2.2 AA) and < 44px as warning (AAA / Best Practice).
      
      const isVisuallyHidden =
        rect.width <= 1 ||
        rect.height <= 1 ||
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.opacity === '0' ||
        style.pointerEvents === 'none';

      if (isVisuallyHidden) {
        continue;
      }

      total++;
      
      const width = rect.width;
      const height = rect.height;
      const minimalSize = 24; // WCAG 2.2 AA SC 2.5.8
      const recommendedSize = 44; // WCAG 2.1 AAA SC 2.5.5

      if (width < recommendedSize || height < recommendedSize) {
        failing++;
        const selector = getSelector(el);
        const label = getLabel(el);
        const name = label ? `${selector} "${label.slice(0, 30)}"` : selector;
        const severity = (width < minimalSize || height < minimalSize) ? 'error' : 'warning';
        const reason =
          width < minimalSize && height < minimalSize
            ? 'Both dimensions are below the 24x24px WCAG 2.2 AA minimum.'
            : width < minimalSize
              ? 'Width is below the 24px WCAG 2.2 AA minimum.'
              : height < minimalSize
                ? 'Height is below the 24px WCAG 2.2 AA minimum.'
                : 'Target is usable but below the recommended 44x44px mobile target size.';
        const recommendation = severity === 'error' 
          ? 'Must be at least 24x24px (WCAG 2.2 AA).' 
          : 'Should be at least 44x44px (WCAG AAA / Apple HIG).';

        if (severity === 'error') errorCount++;
        else warningCount++;

        issues.push({
          selector,
          element: name,
          label,
          size: { width: Math.round(width), height: Math.round(height) },
          position: { x: Math.round(rect.x), y: Math.round(rect.y) },
          severity,
          reason,
          recommendation
        });
      } else {
        passing++;
      }
    }

    issues.sort((left, right) => {
      if (left.severity !== right.severity) {
        return left.severity === 'error' ? -1 : 1;
      }

      return (left.size.width * left.size.height) - (right.size.width * right.size.height);
    });

    return { total, passing, failing, errorCount, warningCount, issues };
  });
}

/**
 * Reads the page's own timings once it has loaded. The shared renderer hands the page over after
 * navigation, so nothing can be injected beforehand; the browser keeps these entries for us:
 *  - `loadTime`: navigation start to the end of the load event (Navigation Timing),
 *  - `cumulativeLayoutShift`: the sum of buffered layout-shift entries without recent input,
 *  - `firstContentfulPaint`: the largest contentful paint, or first contentful paint when the
 *    browser reported none, or `loadTime` when neither exists.
 */
async function analyzePerformance(page: Page) {
  const metrics = await page.evaluate(async () => {
    /** Entries of a type the browser buffered since navigation, read through an observer. */
    const buffered = (type: string) =>
      new Promise<PerformanceEntry[]>((resolve) => {
        const entries: PerformanceEntry[] = []
        try {
          const observer = new PerformanceObserver((list) => {
            list.getEntries().forEach((entry) => entries.push(entry))
          })
          observer.observe({ type, buffered: true })
          // Buffered entries are delivered in the next task.
          setTimeout(() => {
            observer.takeRecords().forEach((entry) => entries.push(entry))
            observer.disconnect()
            resolve(entries)
          }, 150)
        } catch {
          resolve(entries)
        }
      })

    const [shifts, paints] = await Promise.all([buffered('layout-shift'), buffered('largest-contentful-paint')])
    const cls = shifts.reduce((sum, entry) => {
      const shift = entry as PerformanceEntry & { value?: number; hadRecentInput?: boolean }
      return shift.hadRecentInput ? sum : sum + (shift.value ?? 0)
    }, 0)
    const lcp = paints.length ? paints[paints.length - 1].startTime : 0
    const fcp = performance.getEntriesByType('paint').find((entry) => entry.name === 'first-contentful-paint')?.startTime ?? 0
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    const loadTime = navigation?.loadEventEnd || navigation?.domContentLoadedEventEnd || performance.now()
    return { cls, lcp, fcp, loadTime }
  })

  return {
    loadTime: metrics.loadTime,
    cumulativeLayoutShift: metrics.cls || 0,
    firstContentfulPaint: metrics.lcp || metrics.fcp || metrics.loadTime,
  }
}

/**
 * Evaluates whether a page is mobile-friendly by checking viewport meta, content fit, text readability, and link clickability.
 *
 * @param page - Puppeteer `Page` to inspect
 * @param touchFailingCount - Number of touch targets that failed size checks; used to determine link clickability
 * @returns An object with:
 *  - `hasViewportMeta`: `true` if a `<meta name="viewport">` is present on the page.
 *  - `textReadable`: `true` if inspected text elements have a computed font size of at least 12px.
 *  - `linksClickable`: `true` if `touchFailingCount` equals 0 (strict: any failing touch target marks links as not clickable).
 *  - `contentFitsViewport`: `true` if the document width is less than or equal to the window inner width (allows a 2px rounding tolerance).
 */
async function analyzeMobileFriendliness(page: Page, touchFailingCount: number) {
  const viewportContent = await page.$eval(
    'meta[name="viewport"]',
    (node) => node.getAttribute('content'),
  ).catch(() => null)
  const hasViewportMeta = !!viewportContent
  
  const {
    contentFitsViewport,
    textReadable,
    minFontSize,
    smallTextExamples,
    smallFormControlExamples,
    documentWidth,
    viewportWidth,
  } = await page.evaluate(() => {
    const docWidth = document.documentElement.scrollWidth;
    const windowWidth = window.innerWidth;
    // Allow small rounding errors
    const fits = docWidth <= windowWidth + 2; 
    
    const visibleTextSelectors = 'p, li, label, a, button, td, th, small, span, div';
    const textNodes = Array.from(document.querySelectorAll(visibleTextSelectors)) as HTMLElement[];
    const smallTextExamples: string[] = [];
    let minFontSize = Number.POSITIVE_INFINITY;

    for (const el of textNodes) {
      if (!el.textContent?.trim()) continue;

      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (
        rect.width === 0 ||
        rect.height === 0 ||
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.opacity === '0'
      ) {
        continue;
      }

      const pxSize = parseFloat(style.fontSize);
      if (!Number.isFinite(pxSize)) continue;
      minFontSize = Math.min(minFontSize, pxSize);

      if (pxSize < 12 && smallTextExamples.length < 5) {
        const text = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 60);
        smallTextExamples.push(`${el.tagName.toLowerCase()} (${Math.round(pxSize)}px): ${text}`);
      }
    }

    const formControls = Array.from(document.querySelectorAll('input, select, textarea, button')) as HTMLElement[];
    const smallFormControlExamples: string[] = [];

    for (const el of formControls) {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      if (
        rect.width === 0 ||
        rect.height === 0 ||
        style.display === 'none' ||
        style.visibility === 'hidden'
      ) {
        continue;
      }

      const pxSize = parseFloat(style.fontSize);
      if (!Number.isFinite(pxSize) || pxSize >= 16 || smallFormControlExamples.length >= 5) {
        continue;
      }

      const label = el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.textContent?.trim() || el.tagName.toLowerCase();
      smallFormControlExamples.push(`${el.tagName.toLowerCase()} (${Math.round(pxSize)}px): ${label.slice(0, 60)}`);
    }
    
    return {
      contentFitsViewport: fits,
      textReadable: smallTextExamples.length === 0,
      minFontSize: Number.isFinite(minFontSize) ? minFontSize : null,
      smallTextExamples,
      smallFormControlExamples,
      documentWidth: docWidth,
      viewportWidth: windowWidth,
    }
  })

  const issues: MobileFriendlyIssue[] = []

  if (!hasViewportMeta) {
    issues.push({
      id: 'viewport-meta-missing',
      title: 'Viewport meta tag is missing',
      severity: 'error',
      details: 'Mobile browsers will not size the layout correctly without a viewport declaration.',
      recommendation: 'Add `<meta name="viewport" content="width=device-width, initial-scale=1">`.',
    })
  } else if (/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(?:\.0)?/i.test(viewportContent)) {
    issues.push({
      id: 'viewport-zoom-disabled',
      title: 'Viewport settings disable or restrict zoom',
      severity: 'error',
      details: `Viewport content: ${viewportContent}`,
      recommendation: 'Allow pinch zoom by removing `user-scalable=no` and restrictive `maximum-scale` values.',
    })
  }

  if (!contentFitsViewport) {
    issues.push({
      id: 'horizontal-overflow',
      title: 'Content overflows the mobile viewport',
      severity: 'error',
      details: `Document width is ${Math.round(documentWidth)}px while the viewport is ${Math.round(viewportWidth)}px.`,
      recommendation: 'Prevent horizontal scrolling by constraining wide content and reviewing fixed-width elements.',
    })
  }

  if (!textReadable) {
    issues.push({
      id: 'small-text',
      title: 'Text is too small on mobile',
      severity: 'warning',
      details: smallTextExamples.join(' | '),
      recommendation: 'Increase text to at least 12px for general readability on mobile screens.',
    })
  }

  if (smallFormControlExamples.length > 0) {
    issues.push({
      id: 'small-form-controls',
      title: 'Form controls use text below 16px',
      severity: 'warning',
      details: smallFormControlExamples.join(' | '),
      recommendation: 'Use at least 16px font size for interactive form controls to avoid iOS auto-zoom and improve readability.',
    })
  }

  if (touchFailingCount > 0) {
    issues.push({
      id: 'unclickable-targets',
      title: 'Some interactive targets are too small for reliable tapping',
      severity: 'warning',
      details: `${touchFailingCount} touch target issue(s) fell below the WCAG minimum.`,
      recommendation: 'Increase control hit areas and add spacing around dense tap targets.',
    })
  }

  return {
    hasViewportMeta,
    textReadable,
    linksClickable: touchFailingCount === 0, // Strict: Fail if ANY touch target is too small (below minimum)
    contentFitsViewport,
    viewportContent,
    minFontSize,
    smallTextExamples,
    smallFormControlExamples,
    issues,
  }
}

/** The checks themselves, on a page the shared renderer has already loaded. Throws when axe-core cannot run. */
async function auditLoadedPage(
  page: Page,
  deviceName: string,
  deviceConfig: MobileAccessibilityAuditResult["viewport"],
): Promise<MobileAccessibilityAuditResult> {
    // Each secondary check has its own try-catch so one failure does not lose the whole report.
    // axe-core is the exception: without it there is no result worth charging for, so its failure
    // fails the run and the caller gives the credits or the free use back.
    let accessibility: MobileAccessibilityAuditResult["accessibility"]
    try {
      accessibility = await analyzeAccessibility(page)
    } catch (e) {
      console.error("Accessibility audit failed", e)
      throw new PublicUrlError("The accessibility checks could not run on this page, so there is no result to show. Nothing was charged. Try again in a minute.", 502)
    }

    // Touch Targets (Critical)
    let touchTargets: MobileAccessibilityAuditResult["touchTargets"]
    try {
      touchTargets = await analyzeTouchTargets(page)
    } catch (e) {
      console.error("Touch target audit failed", e)
      touchTargets = { total: 0, passing: 0, failing: 0, errorCount: 0, warningCount: 0, issues: [] }
    }

    // Performance (Non-critical)
    let perfMetrics: MobileAccessibilityAuditResult["performance"]
    try {
      perfMetrics = await analyzePerformance(page)
    } catch (e) {
      console.warn("Performance audit failed", e)
      perfMetrics = { loadTime: 0, cumulativeLayoutShift: 0, firstContentfulPaint: 0 }
    }
    
    // Mobile Friendly (Composite)
    let mobileFriendly: MobileAccessibilityAuditResult["mobileFriendly"]
    try {
      const strictTouchFailures = touchTargets.errorCount;
      mobileFriendly = await analyzeMobileFriendliness(page, strictTouchFailures)
    } catch (e) {
      console.error("Mobile friendliness check failed", e)
      mobileFriendly = {
        hasViewportMeta: false,
        textReadable: false,
        linksClickable: false,
        contentFitsViewport: false,
        viewportContent: null,
        minFontSize: null,
        smallTextExamples: [],
        smallFormControlExamples: [],
        issues: [{
          id: 'mobile-friendly-check-failed',
          title: 'Failed to evaluate mobile-specific requirements',
          severity: 'error' as const,
          details: 'The mobile heuristic checks did not complete.',
          recommendation: 'Retry the scan and inspect the page for script/runtime errors.',
        }],
      }
    }

    // --- Composite Scoring Logic ---
    const axeScore = accessibility.score;
    const touchScore = touchTargets.total > 0 
      ? (touchTargets.passing / touchTargets.total) * 100 
      : 100;
      
    const compositeScore = Math.round((axeScore * 0.6) + (touchScore * 0.4));
    
    const finalAccessibility = {
      ...accessibility,
      score: compositeScore 
    };

    return {
      device: deviceName,
      viewport: deviceConfig,
      touchTargets,
      performance: perfMetrics,
      accessibility: finalAccessibility,
      mobileFriendly
    }
}

/**
 * Checks one public page at a phone or tablet viewport: axe-core, touch target sizes, viewport and
 * text-size heuristics, and the page's own load timings.
 *
 * The page is loaded only through the shared renderer (lib/render/browser.ts), so the address is
 * resolved and refused if it is private or not http(s), every request the page makes is checked
 * the same way, certificate errors are not ignored, robots.txt is honoured and the request is
 * signed as AccessibilityBuildBot.
 *
 * Payment is taken BEFORE the browser starts: a hold on a signed-in user's credits, or one of an
 * anonymous visitor's free uses. It is settled when the check succeeds and given back when it
 * fails.
 *
 * Nothing is thrown. A refusal (bad address, too few credits, free uses spent, robots.txt) and a
 * failed scan both come back as `{ status: "failed", errorMessage }`, because Next.js hides the
 * message of an error thrown from a server action in production.
 *
 * @param url - The page to check; "example.com" is accepted as readily as a full URL
 * @param deviceName - A key of MOBILE_ACCESSIBILITY_AUDIT_DEVICES (falls back to "iPhone 14")
 * @param unlimitedAccess - Honoured only when the server also finds a valid unlimited-access cookie
 */
export async function runMobileAccessibilityChecker(
  url: string,
  deviceName: string,
  unlimitedAccess: boolean = false
): Promise<MobileCheckOutcome> {
  const started = Date.now()
  const failed = (run: string | RefusedRun): MobileCheckOutcome =>
    typeof run === "string" ? { status: "failed", errorMessage: run } : { status: "failed", errorMessage: run.message, refusal: run.refusal }

  // 1. The address, before anything is reserved.
  let target: URL
  try {
    target = await parsePublicUrl(url)
  } catch (error) {
    return failed(error instanceof PublicUrlError ? error.message : "Enter a website address, for example https://example.com")
  }
  const knownDevice = Object.prototype.hasOwnProperty.call(MOBILE_ACCESSIBILITY_AUDIT_DEVICES, deviceName)
  const device = knownDevice ? deviceName : "iPhone 14"
  const deviceConfig = MOBILE_ACCESSIBILITY_AUDIT_DEVICES[device]
  const inputData = { url: target.toString(), deviceName: device }

  // 2. Who pays. Fails closed: if the allowance cannot be read, the run does not start.
  let credits: CreditReservation | null = null
  let trialReservationId: string | null = null
  try {
    const user = await currentUser()
    const effectiveUnlimitedAccess = unlimitedAccess && (await hasServerUnlimitedAccess())
    if (!effectiveUnlimitedAccess) {
      if (user) {
        const reserved = await reserveCredits({ userId: user.id, tool: TOOL, metadata: inputData })
        if (!reserved.ok) return failed(creditRefusal(reserved, "A mobile check"))
        credits = reserved.reservation
      } else {
        const trial = await reserveTrialUse(TOOL)
        if (!trial.allowed || !trial.reservationId) return failed(trial.allowed ? unavailableRefusal() : trialRefusal(trial))
        trialReservationId = trial.reservationId
      }
    }
  } catch (error) {
    console.error("Mobile checker could not reserve credits or a free use:", error)
    return failed(unavailableRefusal())
  }

  // 3. The check.
  let result: MobileAccessibilityAuditResult
  try {
    result = await withRenderedPage(
      target,
      {
        viewport: { width: deviceConfig.width, height: deviceConfig.height, deviceScaleFactor: 2, isMobile: deviceConfig.isMobile, hasTouch: deviceConfig.hasTouch },
        userAgent: PHONE_USER_AGENT,
        navigationTimeoutMs: 20_000,
      },
      ({ page }) => auditLoadedPage(page, device, deviceConfig),
    )
  } catch (error) {
    console.error("Mobile check failed:", error)
    // Give back what was taken. For a signed-in user refundCredits also records the failed run
    // for Admin → Tools; an anonymous failure is never written as a used free run.
    if (credits) await refundCredits(credits, "the mobile check failed", { error, inputData, processingTime: Date.now() - started })
    await releaseTrialUse(trialReservationId)
    return failed(
      error instanceof PublicUrlError
        ? error.message
        : "The mobile check could not finish. Nothing was charged. Try again in a minute.",
    )
  }

  // 4. Record the finished run. The result is already paid for (the hold stands), so a problem
  // writing the record is logged and the result is still returned.
  try {
    if (credits) {
      await settleCredits(credits, {
        success: true,
        processingTime: Date.now() - started,
        inputData,
        outputData: {
          score: result.accessibility.score,
          axeViolations: result.accessibility.summary.total,
          touchTargetErrors: result.touchTargets.errorCount,
        },
      })
    }
    await completeTrialUse(trialReservationId, { inputData })
  } catch (error) {
    console.error("Mobile checker could not record the finished run:", error)
  }

  return { status: "completed", result }
}
