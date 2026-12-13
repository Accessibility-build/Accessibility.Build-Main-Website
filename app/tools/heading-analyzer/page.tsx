import type { Metadata } from "next"
import HeadingAnalyzer from "@/components/tools/heading-analyzer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Hash,
  Search,
  Eye,
  CheckCircle,
  Zap,
  ArrowUp,
  Users,
  Target
} from "lucide-react"
import { ToolStructuredData, BreadcrumbStructuredData, HowToStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"

export const metadata: Metadata = {
  title: "Heading Structure Analyzer | SEO & Accessibility",
  description:
    "Inspect H1-H6 hierarchy from a public URL or pasted HTML, identify skipped levels and empty headings, and copy a review report.",
  keywords: [
    "heading structure analyzer",
    "H1 H2 H3 hierarchy",
    "SEO headings checker",
    "accessibility heading analysis",
    "screen reader navigation",
    "WCAG heading review",
    "semantic HTML checker",
    "heading SEO optimization",
    "document outline analyzer",
    "free heading tool"
  ],
  openGraph: {
    title: "Free Heading Structure Analyzer | SEO & Accessibility Testing",
    description: "Inspect H1-H6 hierarchy, skipped levels, empty headings, and duplicate labels from a URL or pasted HTML.",
    type: "website",
    images: [
      {
        url: "https://accessibility.build/images/tools/heading-analyzer-og.png",
        width: 1200,
        height: 630,
        alt: "Heading Structure Analyzer Tool for SEO and Accessibility"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Free Heading Structure Analyzer - SEO & Accessibility",
    description: "Inspect H1-H6 hierarchy and common structural issues from a URL or pasted HTML.",
    images: ["https://accessibility.build/images/tools/heading-analyzer-og.png"]
  },
  alternates: {
    canonical: "/tools/heading-analyzer"
  }
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "Heading Structure Analyzer", url: "https://accessibility.build/tools/heading-analyzer" }
]

const howToSteps = [
  {
    name: "Enter a URL or Paste HTML",
    text: "Open the Analyze URL tab and enter a public address, or open the Analyze HTML tab and paste markup. URL mode reads the HTML the server sends and does not run JavaScript, so paste the rendered HTML for a page that builds its content in the browser",
    url: "https://accessibility.build/tools/heading-analyzer#step-1"
  },
  {
    name: "Start Analysis",
    text: "Press the analyze button. Only the tab that is open is analyzed, and the tool lists H1-H6 elements and elements with role heading",
    url: "https://accessibility.build/tools/heading-analyzer#step-2"
  },
  {
    name: "Review Results",
    text: "Examine the heading hierarchy, identify missing levels, and check for accessibility issues",
    url: "https://accessibility.build/tools/heading-analyzer#step-3"
  },
  {
    name: "Implement Fixes",
    text: "Apply the suggested improvements to optimize your heading structure for SEO and accessibility",
    url: "https://accessibility.build/tools/heading-analyzer#step-4"
  }
]

export default function Page() {
  return (
    <>
      {/* Enhanced Structured Data */}
      <ToolStructuredData
        name="Heading Structure Analyzer"
        description="Tool for reviewing H1-H6 hierarchy, skipped levels, empty headings, and duplicate labels"
        url="https://accessibility.build/tools/heading-analyzer"
        applicationCategory="DeveloperApplication"
        operatingSystem="Any"
        offers={{
          price: "0",
          priceCurrency: "USD"
        }}
        steps={howToSteps}
      />

      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <HowToStructuredData
        name="How to Analyze Heading Structure for SEO and Accessibility"
        description="Review H1-H6 heading structure and investigate common outline heuristics"
        image="https://accessibility.build/images/guides/heading-analysis-guide.png"
        totalTime="PT5M"
        estimatedCost="0"
        tool={["Heading Structure Analyzer", "Web Browser"]}
        steps={howToSteps}
      />

      <div className="container-wide py-12">
        <header className="mb-8 max-w-3xl">
          <div className="flex h-11 w-11 items-center justify-center rounded-md bg-slate-900 text-white dark:bg-white dark:text-slate-950">
            <Hash className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-4xl font-semibold text-slate-950 dark:text-white">Heading Structure Analyzer</h1>
          <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-slate-300">
            Inspect the page outline, find common structural problems, and prepare a report for manual review.
          </p>

          {/* Feature Badges */}
          <div className="mt-5 flex flex-wrap gap-2">
            <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 px-4 py-2">
              <CheckCircle className="h-4 w-4 mr-2" />
              100% Free
            </Badge>
            <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 px-4 py-2">
              <Eye className="h-4 w-4 mr-2" />
              WCAG-Informed Checks
            </Badge>
            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400 px-4 py-2">
              <Zap className="h-4 w-4 mr-2" />
              Instant Results
            </Badge>
            <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400 px-4 py-2">
              <Search className="h-4 w-4 mr-2" />
              SEO Heuristics
            </Badge>
          </div>
        </header>

        {/* Main Tool Component */}
        <HeadingAnalyzer />

        {/* Enhanced Features Section */}
        <div className="mt-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            <span className="text-slate-900 dark:text-white">Why Use Our </span>
            <span className="bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              Heading Analyzer?
            </span>
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <Card className="border-2 border-blue-100 dark:border-blue-900/20 hover:border-blue-200 dark:hover:border-blue-800/40 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
                  <Search className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-blue-700 dark:text-blue-300">SEO Optimization</CardTitle>
                <CardDescription>
                  Review semantic hierarchy and make section topics easier for people and crawlers to interpret.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 border-green-100 dark:border-green-900/20 hover:border-green-200 dark:hover:border-green-800/40 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-green-600 rounded-lg flex items-center justify-center mb-4">
                  <Eye className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-green-700 dark:text-green-300">Assistive Technology Review</CardTitle>
                <CardDescription>
                  Identify outline patterns that can make heading navigation confusing, then verify them in context.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 border-purple-100 dark:border-purple-900/20 hover:border-purple-200 dark:hover:border-purple-800/40 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center mb-4">
                  <Target className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-purple-700 dark:text-purple-300">Accessible Names</CardTitle>
                <CardDescription>
                  Each heading is listed with the name a screen reader announces, so a heading that holds only a
                  logo image with alt text is not reported as empty. Elements with role heading are included.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 border-orange-100 dark:border-orange-900/20 hover:border-orange-200 dark:hover:border-orange-800/40 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-orange-600 rounded-lg flex items-center justify-center mb-4">
                  <Users className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-orange-700 dark:text-orange-300">User Experience</CardTitle>
                <CardDescription>
                  Improve content readability and navigation for all users, including those using assistive technologies.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 border-slate-100 dark:border-slate-700 hover:border-slate-200 dark:hover:border-slate-600 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-slate-600 rounded-lg flex items-center justify-center mb-4">
                  <Zap className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-slate-700 dark:text-slate-300">Free, No Account</CardTitle>
                <CardDescription>
                  No registration or payment. Pasted HTML is analyzed in your browser, with its scripts switched off.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-2 border-blue-100 dark:border-blue-900/20 hover:border-blue-200 dark:hover:border-blue-800/40 transition-all duration-200">
              <CardHeader>
                <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center mb-4">
                  <ArrowUp className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-blue-700 dark:text-blue-300">One Change per Issue</CardTitle>
                <CardDescription>
                  Each issue names the heading and the change to make. A skipped level is counted once, not twice.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>

        {/* FAQ Section for SEO */}
        <div className="mt-20">
          <h2 className="text-3xl md:text-4xl font-bold text-center mb-12">
            <span className="text-slate-900 dark:text-white">Frequently Asked </span>
            <span className="bg-gradient-to-r from-blue-600 to-blue-800 bg-clip-text text-transparent">
              Questions
            </span>
          </h2>

          <div className="max-w-4xl mx-auto space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">What is heading structure analysis?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Heading structure analysis lists the headings on a page in order, with their levels, and looks for
                  patterns that make the outline hard to follow: no level 1 heading, skipped levels, empty headings
                  and repeated text. This tool reads H1-H6 elements and elements with role heading, and reports each
                  heading&apos;s accessible name, which is what a screen reader announces. The results are prompts for a
                  manual review, not a pass or fail.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Why does the tool say no headings were found?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  In URL mode the tool reads the HTML the server sends and does not run JavaScript. Many sites
                  build their content in the browser, so the HTML that arrives first holds no headings even though
                  the finished page has them. To check the page as a visitor gets it, open it in your browser,
                  open the developer tools, copy the outer HTML of the html element, and paste it into the Analyze
                  HTML tab.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Why is proper heading structure important for SEO?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Search engines use heading structure to understand content hierarchy and context. Proper H1-H6 organization helps search engines
                  index your content more effectively, potentially improving rankings and featured snippet opportunities.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">How does heading structure affect accessibility?</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">
                  Screen readers and assistive technologies rely on proper heading structure to navigate content efficiently.
                  Users can jump between headings to quickly find relevant sections, making your content more accessible to people with disabilities.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="mt-16">
          <RelatedContent excludeUrl="/tools/heading-analyzer"
            content="heading structure SEO accessibility semantic HTML"
            title="Related Tools & Resources"
            maxItems={3}
            showDescriptions={true}
          />
        </div>
      </div>
    </>
  )
}
