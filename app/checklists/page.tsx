import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import Link from "next/link"
import { createMetadata } from "@/lib/metadata"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Shield,
  CheckCircle,
  Star,
  ArrowRight,
  Download,
  Eye,
  Target,
  Award,
  Zap, ScrollText, ClipboardCheck
} from "lucide-react"
import { NextStep } from "@/components/next-step"
import { getWCAGStats } from "@/lib/wcag-data"
import en301549V3 from "@/lib/data/en-301-549-checklist.json"
import en301549V4 from "@/lib/data/en-301-549-v4-checklist.json"
import eaaChecklist from "@/lib/data/eaa-checklist.json"

// Every count on this hub is read from the data the checklists themselves use.
const wcag = getWCAGStats()
const enV3Requirements = en301549V3.rows.filter((r) => r.kind === "requirement").length
const enV4Requirements = en301549V4.counts.requirements
const enV3WcagRows = en301549V3.rows.filter((r) => r.chapter === "9" && r.wcag).length
const enV4WcagRows = en301549V4.rows.filter((r) => r.chapter === "9" && r.wcag).length
const eaaObligations = eaaChecklist.rows.length
const eaaSections = eaaChecklist.sections.length

// Topics without a checklist of their own, linked to the page that covers each one today.
const relatedReferences = [
  {
    href: "/guides/mobile-accessibility",
    title: "Mobile accessibility guide",
    body: "Touch target sizing, pointer gestures, orientation and text scaling, native iOS and Android accessibility, and VoiceOver and TalkBack testing, mapped to WCAG 2.2 AA.",
  },
  {
    href: "/reference/aria",
    title: "ARIA roles and attributes reference",
    body: "Searchable roles and attributes with a live playground, screen reader behaviour and comparisons with native HTML.",
  },
  {
    href: "/compliance/section-508",
    title: "Section 508 compliance guide",
    body: "Who must comply, what the 2017 refresh requires, how VPATs and ACRs work, and how Section 508 differs from the ADA.",
  },
]

export const metadata = createMetadata({
  title: "WCAG Checklist - Professional Accessibility Checklists",
  path: "/checklists",
  description:
    "Access comprehensive, interactive WCAG checklist covering WCAG 2.2 and other standards. Professional tools for developers, designers, and QA teams to ensure digital inclusion. Export to Excel and PDF.",
  keywords: [
    "wcag checklist",
    "WCAG checklist",
    "accessibility checklist",
    "compliance audit",
    "digital accessibility",
    "inclusive design",
    "WCAG 2.2 checklist",
    "WCAG checklist excel"
  ]
})

export default function ChecklistsPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Checklists Hub", url: "https://accessibility.build/checklists" }]} />
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* Hero: plain editorial heading; counts come from the data files */}
      <header className="border-b border-slate-200 bg-white pt-12 dark:border-slate-800 dark:bg-slate-950">
        <div className="container-wide py-10 lg:py-14">
          <p className="text-sm font-semibold uppercase text-blue-700 dark:text-blue-300">Free checklists</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
            Accessibility checklists
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-700 dark:text-slate-300">
            Interactive checklists for WCAG 2.2, EN 301 549 and the European Accessibility Act. Each one
            saves your progress in the browser, takes a note per row and exports to Excel. No account
            needed.
          </p>
          <dl className="mt-8 grid max-w-3xl gap-x-8 gap-y-5 sm:grid-cols-3">
            <div className="border-l-2 border-slate-300 pl-4 dark:border-slate-600">
              <dt className="text-sm text-slate-700 dark:text-slate-300">WCAG 2.2 success criteria</dt>
              <dd className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">{wcag.total}</dd>
            </div>
            <div className="border-l-2 border-slate-300 pl-4 dark:border-slate-600">
              <dt className="text-sm text-slate-700 dark:text-slate-300">EN 301 549 requirements, v3.2.1 and v4.1.1</dt>
              <dd className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">
                {enV3Requirements} and {enV4Requirements}
              </dd>
            </div>
            <div className="border-l-2 border-slate-300 pl-4 dark:border-slate-600">
              <dt className="text-sm text-slate-700 dark:text-slate-300">European Accessibility Act obligations</dt>
              <dd className="mt-1 text-3xl font-semibold text-slate-900 dark:text-white">{eaaObligations}</dd>
            </div>
          </dl>
        </div>
      </header>

      {/* Featured Checklist */}
      <div className="relative py-16">
        <div className="container-wide">
          <div className="max-w-7xl mx-auto">
            <div className="mb-10 max-w-3xl">
              <h2 className="text-3xl font-semibold text-slate-900 dark:text-white sm:text-4xl">
                Start with WCAG 2.2
              </h2>
              <p className="mt-3 text-lg text-slate-700 dark:text-slate-300">
                Most laws, procurement rules and EN 301 549 point to WCAG at Level A and AA, so this is the
                checklist most audits begin with. The two below it cover the European standard and the Act.
              </p>
            </div>

            <Card className="bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-slate-600/5 to-blue-600/5"></div>
                <CardHeader className="relative bg-gradient-to-r from-blue-50 to-slate-50 dark:from-blue-900/20 dark:to-slate-900/20 pb-8">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-4 bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl">
                        <Shield className="w-10 h-10 text-white" />
                      </div>
                      <div>
                        <CardTitle className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
                          WCAG 2.2 Interactive Checklist
                        </CardTitle>
                        <p className="text-slate-600 dark:text-slate-300 text-lg">
                          All {wcag.total} success criteria, with progress tracking, notes and export
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Badge className="bg-gradient-to-r from-blue-600 to-blue-700 text-white border-0 text-sm px-3 py-1">
                        <Star className="w-3 h-3 mr-1" />
                        Most Popular
                      </Badge>
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-sm px-3 py-1">
                        Free
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="relative p-8">
                  <div className="grid md:grid-cols-2 gap-8 mb-8">
                    <div className="space-y-6">
                      <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-200">
                        Key Features
                      </h3>
                      <div className="space-y-4">
                        <div className="flex items-start p-4 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-slate-800/20 rounded-xl border border-blue-100 dark:border-blue-800">
                          <CheckCircle className="w-5 h-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-blue-800 dark:text-blue-300">Interactive Progress Tracking</div>
                            <div className="text-sm text-blue-700 dark:text-blue-400">Check off completed criteria with real-time progress updates</div>
                          </div>
                        </div>
                        <div className="flex items-start p-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800/20 dark:to-slate-800/20 rounded-xl border border-slate-100 dark:border-slate-700">
                          <Download className="w-5 h-5 text-slate-600 mr-3 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-slate-800 dark:text-slate-300">Professional Export Options</div>
                            <div className="text-sm text-slate-700 dark:text-slate-400">Generate Excel reports and PDF documentation for stakeholders</div>
                          </div>
                        </div>
                        <div className="flex items-start p-4 bg-gradient-to-r from-blue-50 to-white dark:from-blue-900/20 dark:to-slate-800/20 rounded-xl border border-blue-100 dark:border-blue-800">
                          <Target className="w-5 h-5 text-blue-600 mr-3 mt-0.5 flex-shrink-0" />
                          <div>
                            <div className="font-medium text-blue-800 dark:text-blue-300">Advanced Filtering & Search</div>
                            <div className="text-sm text-blue-700 dark:text-blue-400">Filter by level, principle, or search specific criteria</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-6">
                      <h3 className="text-xl font-semibold text-slate-800 dark:text-slate-200 flex items-center">
                        <Award className="w-6 h-6 text-slate-600 mr-3" />
                        Coverage Details
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-700">
                          <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 mb-1">{wcag.byLevel.A}</div>
                          <div className="text-xs text-blue-800 dark:text-blue-200 font-medium">Level A</div>
                          <div className="text-xs text-blue-800 dark:text-blue-200 mt-1">Basic</div>
                        </div>
                        <div className="text-center p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/20 dark:to-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700">
                          <div className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-1">{wcag.byLevel.AA}</div>
                          <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">Level AA</div>
                          <div className="text-xs text-slate-700 dark:text-slate-300 mt-1">Standard</div>
                        </div>
                        <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-700">
                          <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 mb-1">{wcag.byLevel.AAA}</div>
                          <div className="text-xs text-blue-800 dark:text-blue-200 font-medium">Level AAA</div>
                          <div className="text-xs text-blue-800 dark:text-blue-200 mt-1">Enhanced</div>
                        </div>
                      </div>
                      
                      <div className="bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-800 dark:to-blue-900/20 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
                        <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-3 flex items-center">
                          <Zap className="w-4 h-4 text-blue-600 mr-2" />
                          Perfect For:
                        </h4>
                        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                            Web developers & designers
                          </div>
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-slate-500 rounded-full mr-3"></div>
                            QA teams & accessibility auditors
                          </div>
                          <div className="flex items-center">
                            <div className="w-2 h-2 bg-blue-500 rounded-full mr-3"></div>
                            Product managers & compliance officers
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white border-0 text-lg px-8 py-4 rounded-xl">
                      <Link href="/checklists/wcag-2-2" className="flex items-center gap-3">
                        <Eye className="w-5 h-5" />
                        Start Checklist
                        <ArrowRight className="w-5 h-5" />
                      </Link>
                    </Button>
                    <Button variant="outline" size="lg" asChild className="border-2 border-slate-500 dark:border-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 text-lg px-8 py-4 rounded-xl">
                      <Link href="/checklists/wcag-2-2/excel" className="flex items-center gap-3">
                        <Download className="w-5 h-5" aria-hidden="true" />
                        Download Excel Template
                      </Link>
                    </Button>
                  </div>
                  <p className="mt-6 text-center text-sm text-slate-700 dark:text-slate-300">
                    Other ways in:{" "}
                    <Link href="/checklists/interactive" className="font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300">
                      a simple list grouped by principle
                    </Link>
                    , with a link to the page for each criterion, or the{" "}
                    <Link href="/checklists/wcag-2-2/aaa" className="font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300">
                      Level AAA criteria on their own
                    </Link>
                    . Ticks are shared between them.
                  </p>
                </CardContent>
              </div>
            </Card>

            {/* EN 301 549 Checklist */}
            <Card className="mt-10 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-teal-50 to-slate-50 dark:from-teal-900/20 dark:to-slate-900/20 pb-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    <div className="p-4 bg-gradient-to-r from-blue-600 to-teal-600 rounded-2xl">
                      <ScrollText className="w-10 h-10 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        EN 301 549 Interactive Checklist
                      </CardTitle>
                      <p className="text-slate-600 dark:text-slate-300 text-lg">
                        The European ICT accessibility standard behind the EAA, clause by clause
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Badge className="bg-gradient-to-r from-teal-600 to-teal-700 text-white border-0 text-sm px-3 py-1">
                      New
                    </Badge>
                    <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-sm px-3 py-1">
                      Free
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  <div className="text-center p-4 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-900/20 dark:to-teal-900/30 rounded-xl border border-teal-200 dark:border-teal-700">
                    <div className="text-2xl font-bold text-teal-700 dark:text-teal-300 mb-1">{enV3Requirements} / {enV4Requirements}</div>
                    <div className="text-xs text-teal-800 dark:text-teal-200 font-medium">Requirements (v3.2.1 / v4.1.1)</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/20 dark:to-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-1">2</div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">Editions: v3.2.1 and v4.1.1</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-700">
                    <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 mb-1">{enV3WcagRows} / {enV4WcagRows}</div>
                    <div className="text-xs text-blue-800 dark:text-blue-200 font-medium">WCAG-mapped web clauses</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-900/30 rounded-xl border border-amber-200 dark:border-amber-700">
                    <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mb-1">4</div>
                    <div className="text-xs text-amber-800 dark:text-amber-200 font-medium">Product scopes</div>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-3xl">
                  Switch between v3.2.1 (cited today) and v4.1.1 (WCAG 2.2, published September
                  2026, with every new or changed row flagged); filter by websites, documents,
                  software, hardware, or EAA conformance table; every web clause links to its WCAG
                  criterion page; void slots are shown so the numbering makes sense; progress and
                  notes auto-save per edition and export to Excel. Built for European Accessibility
                  Act and Web Accessibility Directive audits.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white border-0 text-lg px-8 py-4 rounded-xl">
                    <Link href="/checklists/en-301-549" className="flex items-center gap-3">
                      <Eye className="w-5 h-5" />
                      Start EN 301 549 Checklist
                      <ArrowRight className="w-5 h-5" />
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild className="border-2 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-lg px-8 py-4 rounded-xl">
                    <Link href="/compliance/en-301-549" className="flex items-center gap-3">
                      What is EN 301 549?
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* EAA Readiness Checklist */}
            <Card className="mt-10 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-indigo-50 to-slate-50 dark:from-indigo-900/20 dark:to-slate-900/20 pb-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-center gap-4">
                    <div className="p-4 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl">
                      <ClipboardCheck className="w-10 h-10 text-white" aria-hidden="true" />
                    </div>
                    <div>
                      <CardTitle className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-2">
                        EAA Readiness Checklist
                      </CardTitle>
                      <p className="text-slate-600 dark:text-slate-300 text-lg">
                        Every obligation in the European Accessibility Act, cited to its article or annex
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Badge className="bg-gradient-to-r from-indigo-600 to-indigo-700 text-white border-0 text-sm px-3 py-1">
                      New
                    </Badge>
                    <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 text-sm px-3 py-1">
                      Free
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-8">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                  <div className="text-center p-4 bg-gradient-to-br from-indigo-50 to-indigo-100 dark:from-indigo-900/20 dark:to-indigo-900/30 rounded-xl border border-indigo-200 dark:border-indigo-700">
                    <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300 mb-1">{eaaObligations}</div>
                    <div className="text-xs text-indigo-800 dark:text-indigo-200 font-medium">Obligations</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800/20 dark:to-slate-800/30 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="text-2xl font-bold text-slate-700 dark:text-slate-300 mb-1">{eaaSections}</div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">Sections of the Act</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 rounded-xl border border-blue-200 dark:border-blue-700">
                    <div className="text-2xl font-bold text-blue-700 dark:text-blue-300 mb-1">8</div>
                    <div className="text-xs text-blue-800 dark:text-blue-200 font-medium">Sector scopes</div>
                  </div>
                  <div className="text-center p-4 bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-900/30 rounded-xl border border-amber-200 dark:border-amber-700">
                    <div className="text-2xl font-bold text-amber-700 dark:text-amber-300 mb-1">2019/882</div>
                    <div className="text-xs text-amber-800 dark:text-amber-200 font-medium">Directive covered</div>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-3xl">
                  The Annex I service and sector requirements, the Article 13 published accessibility
                  information, the Article 14 disproportionate burden trail, the Article 32 transition and
                  the enforcement route, one row per obligation. Filter by sector, record the evidence to
                  keep, track status with notes, and export to Excel. Verified against the EUR-Lex text on
                  19 October 2026.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button asChild size="lg" className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white border-0 text-lg px-8 py-4 rounded-xl">
                    <Link href="/checklists/eaa" className="flex items-center gap-3">
                      <Eye className="w-5 h-5" />
                      Start EAA Checklist
                      <ArrowRight className="w-5 h-5" />
                    </Link>
                  </Button>
                  <Button variant="outline" size="lg" asChild className="border-2 border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 text-lg px-8 py-4 rounded-xl">
                    <Link href="/compliance/eaa" className="flex items-center gap-3">
                      What is the EAA?
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Related references. These topics have no checklist here; each link goes to the page that covers it today. */}
      <section aria-labelledby="related-references-heading" className="border-t border-slate-200 py-16 dark:border-slate-800">
        <div className="container-wide">
          <h2 id="related-references-heading" className="text-3xl font-semibold text-slate-900 dark:text-white">
            Covered elsewhere on the site
          </h2>
          <p className="mt-3 max-w-3xl text-lg text-slate-700 dark:text-slate-300">
            Mobile apps, ARIA and Section 508 do not have a checklist of their own here. These pages cover
            them.
          </p>
          <ul className="mt-8 grid gap-6 md:grid-cols-3">
            {relatedReferences.map((item) => (
              <li
                key={item.href}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900"
              >
                <h3 className="text-lg font-semibold">
                  <Link
                    href={item.href}
                    className="text-slate-900 underline underline-offset-4 hover:decoration-2 dark:text-white"
                  >
                    {item.title}
                  </Link>
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">{item.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Next step: the free scan */}
      <div className="container-wide pb-16">
        <NextStep
          source="checklists_hub"
          heading="Let a scan do the first pass"
          body="A scan finds the failures a machine can detect in a minute or two, which leaves your time for the criteria that need a person. Paste a page, fix what it reports, then work through a checklist for the rest."
        />
      </div>
    </div>
    </>
  )
}
