import type { Metadata } from "next"
import MobileAccessibilityChecker from "@/components/tools/mobile-accessibility-checker"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Smartphone,
  Eye,
  Hand,
  Gauge,
  Monitor
} from "lucide-react"
import { AccessibilityToolStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { getToolBySlug } from "@/lib/tool-catalog"

// The check runs as a server action on this page (app/actions/mobile-accessibility-checker-action.ts):
// robots.txt, a headless Chrome start, up to 20 seconds of navigation with one retry, a settle
// wait, then axe-core and the touch target, viewport and timing checks. Most pages finish in 15 to
// 30 seconds; a slow site with a cold browser start can need about 80.
export const maxDuration = 90

/** One price for the badge and the button, from the catalogue the charge is checked against. */
const CREDIT_COST = getToolBySlug("mobile-accessibility-checker")?.credits ?? 2

export const metadata: Metadata = {
  title: "Mobile Accessibility Checker | Touch Targets",
  description:
    "Scan a public page at mobile viewport sizes for touch-target, viewport, responsive-layout, performance, and automated accessibility findings.",
  keywords: "mobile accessibility, touch targets, mobile WCAG, responsive accessibility, mobile screen reader, accessibility testing",
  openGraph: {
    title: "Mobile Accessibility Checker | Touch Targets & Mobile WCAG",
    description: "Scan mobile viewports for touch-target, viewport, responsive-layout, performance, and automated accessibility findings.",
    type: "website",
    url: "https://accessibility.build/tools/mobile-accessibility-checker",
    images: [
      {
        url: "https://accessibility.build/images/tools/mobile-checker-og.png",
        width: 1200,
        height: 630,
        alt: "Mobile Accessibility Checker Interface"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Mobile Accessibility Checker | Touch Targets & Mobile WCAG",
    description: "Scan mobile viewports for touch-target, viewport, responsive-layout, performance, and automated accessibility findings.",
    images: ["https://accessibility.build/images/tools/mobile-checker-twitter.png"]
  },
  alternates: {
    canonical: "/tools/mobile-accessibility-checker"
  }
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "Mobile Accessibility Checker", url: "https://accessibility.build/tools/mobile-accessibility-checker" }
]

export default function MobileAccessibilityCheckerPage() {
  return (
    <>
      <AccessibilityToolStructuredData
        name="Mobile Accessibility Checker"
        description="Scan mobile viewports for touch-target, viewport, responsive-layout, performance, and automated accessibility findings."
        url="https://accessibility.build/tools/mobile-accessibility-checker"
        applicationCategory="DeveloperApplication"
        operatingSystem="Web Browser"
        offers={{
          price: "0",
          priceCurrency: "USD"
        }}
        accessibilityFeatures={[
          "screenReaderSupport",
          "keyboardNavigation",
          "highContrastDisplay",
          "mobileOptimization"
        ]}
      />
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-grid-pattern opacity-5"></div>
          <div className="container-wide py-16 relative">
            <div className="max-w-4xl mx-auto text-center">
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="p-3 rounded-full bg-primary/10 border border-primary/20">
                  <Smartphone className="h-8 w-8 text-primary" />
                </div>
                <Badge variant="secondary" className="text-sm font-medium">
                  {CREDIT_COST} Credits • Mobile First
                </Badge>
              </div>

              <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                Mobile Accessibility Checker
              </h1>

              <p className="text-xl md:text-2xl text-muted-foreground mb-8 leading-relaxed">
                Test mobile-specific accessibility requirements including touch targets,
                <br className="hidden md:block" />
                viewport settings, responsive behavior, and automated WCAG-oriented findings.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-6 mb-12">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Hand className="h-5 w-5 text-blue-600" />
                  <span className="font-medium">Touch Target Testing</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Gauge className="h-5 w-5 text-green-600" />
                  <span className="font-medium">Performance Impact</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Monitor className="h-5 w-5 text-purple-600" />
                  <span className="font-medium">Multi-Device Testing</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tool Component */}
        <div className="container-wide pb-16">
          <MobileAccessibilityChecker creditCost={CREDIT_COST} />

          {/* Benefits Section */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950">
                    <Hand className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Touch Target Analysis</CardTitle>
                    <CardDescription>WCAG 2.2 AA Compliance</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Automatically detect touch targets smaller than 44x44px and identify potential
                  issues for users with motor impairments or limited dexterity.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-green-100 dark:bg-green-950">
                    <Gauge className="h-6 w-6 text-green-600 dark:text-green-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Mobile Performance</CardTitle>
                    <CardDescription>Speed & Accessibility</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Measure how accessibility features impact mobile performance and get
                  recommendations for optimizing both speed and inclusive design.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 hover:border-primary/20 transition-colors">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-950">
                    <Monitor className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Device Testing</CardTitle>
                    <CardDescription>Multi-Device Simulation</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Test across different mobile devices, screen sizes, and orientations to ensure
                  consistent accessibility across the mobile ecosystem.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Information Section */}
          <Card className="mt-12">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5" />
                Mobile Accessibility Requirements
              </CardTitle>
              <CardDescription>
                Key considerations for mobile-first accessible design
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Hand className="h-4 w-4 text-blue-600" />
                  Touch Target Guidelines
                </h3>
                <ul className="space-y-2 text-muted-foreground list-disc pl-6">
                  <li>Minimum target size: 24 by 24 CSS pixels (WCAG 2.2 Level AA, criterion 2.5.8). 44 by 44 is the Level AAA target (2.5.5) and the size this tool recommends</li>
                  <li>Adequate spacing between interactive elements</li>
                  <li>Consider thumb reach zones and one-handed usage</li>
                  <li>Ensure targets work for both touch and stylus input</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Eye className="h-4 w-4 text-green-600" />
                  Mobile Screen Reader Support
                </h3>
                <ul className="space-y-2 text-muted-foreground list-disc pl-6">
                  <li>Optimize for VoiceOver (iOS) and TalkBack (Android)</li>
                  <li>Ensure swipe gestures work with screen readers</li>
                  <li>Test reading order and navigation flow</li>
                  <li>Verify custom gestures don't conflict with assistive technology</li>
                </ul>
              </div>

              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-purple-600" />
                  Responsive Design Best Practices
                </h3>
                <ul className="space-y-2 text-muted-foreground list-disc pl-6">
                  <li>Ensure content reflows properly at different zoom levels</li>
                  <li>Test portrait and landscape orientations</li>
                  <li>Verify form inputs work on mobile keyboards</li>
                  <li>Check that focus indicators are visible on mobile</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Related Content */}
          <div className="mt-16">
            <RelatedContent excludeUrl="/tools/mobile-accessibility-checker"
              content="mobile accessibility touch targets responsive design screen readers"
              title="Related Tools & Resources"
              maxItems={3}
              showDescriptions={true}
            />
          </div>
        </div>
      </div>
    </>
  )
}
