import type { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  FileText,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  ArrowRight,
  Shield,
  Eye,
  Type,
  Image,
  List,
  Table,
  Languages,
  Bookmark,
} from "lucide-react"
import { ArticleStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { SourcesList } from "@/components/compliance/sources-list"
import pdfStudy from "@/lib/data/government-pdf-accessibility-2026.json"
import { lawSource, siteSource, SHARED_SOURCES, type PageSource } from "@/lib/data/sources"
import { DATES, EXCEPTIONS, SOURCES as TITLE_II_SOURCES } from "@/lib/title-ii/data"
import { pdfPricing } from "@/lib/service-pricing"

// Every figure added to this guide is read from a data file so it follows the source:
// - The study numbers: lib/data/government-pdf-accessibility-2026.json, the dataset
//   behind /research/government-pdf-accessibility-2026 (never edited by hand).
// - The ADA Title II dates and the documents exception: lib/title-ii/data.ts.
// - Our per-page remediation prices: pdfPricing in lib/service-pricing.ts.
const STUDY_ROUTE = "/research/government-pdf-accessibility-2026"
const study = pdfStudy.overall
const pct = (n: number) => `${n}%`
const producers = Object.fromEntries(pdfStudy.byProducer.map((p) => [p.family, p]))
const wordPdfs = producers["Microsoft Word"]
const scannedPdfs = producers["Scanner or OCR"]
const newestPdfs = pdfStudy.byYear[pdfStudy.byYear.length - 1]
const oldestPdfs = pdfStudy.byYear[0]
const studyMeasuredOn = new Date(`${pdfStudy.measuredOn}T00:00:00Z`).toLocaleDateString("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "long",
  year: "numeric",
})

const documentsExceptionRow = EXCEPTIONS.find((exception) => exception.cite === "35.201(b)")
if (!documentsExceptionRow) {
  throw new Error('pdf-accessibility: no "35.201(b)" exception in lib/title-ii/data.ts')
}
// Re-bound after the guard so the narrowed type holds inside the page component.
const documentsException = documentsExceptionRow

const [standardPdfPage, structuredPdfPage, complexPdfPage] = pdfPricing.tiers

const textLink = "text-primary underline underline-offset-4"

const pageSources: PageSource[] = [
  siteSource(STUDY_ROUTE, "US government PDF accessibility study 2026 (Accessibility.build)", `Measured on ${studyMeasuredOn}`),
  SHARED_SOURCES.titleIIDates,
  SHARED_SOURCES.titleIIExceptions,
  SHARED_SOURCES.titleIIInterimRule,
  lawSource("section-508", "Section508.gov", "The Revised 508 Standards incorporate WCAG 2.0 Level AA"),
  { label: "W3C, PDF techniques for WCAG", href: TITLE_II_SOURCES.w3cPdfTechniques },
  { label: "PDF Accessibility Checker (PAC)", href: TITLE_II_SOURCES.pac, note: "Free full PDF/UA checker for Windows" },
  SHARED_SOURCES.titleIIHub,
  siteSource("/compliance/en-301-549", "EN 301 549 guide: chapter 10 covers non-web documents (Accessibility.build)"),
  siteSource("/services/pdf-remediation", "PDF accessibility remediation pricing (Accessibility.build)"),
]

export const metadata: Metadata = {
  title: "How to Make PDFs Accessible: WCAG & PDF/UA Guide",
  description:
    clampDescription("Learn how to create accessible PDFs that comply with WCAG 2.2 and PDF/UA standards. Covers tagged PDFs, headings, alt text, reading order, bookmarks, forms, and remediation techniques."),
  keywords: [
    "accessible pdf",
    "pdf accessibility",
    "pdf wcag compliance",
    "tagged pdf",
    "pdf remediation",
    "pdf/ua",
    "pdf screen reader",
    "how to make pdf accessible",
    "pdf accessibility checker",
    "accessible document",
    "pdf alt text",
    "pdf heading structure",
    "section 508 pdf",
    "ada pdf compliance",
  ],
  openGraph: {
    images: [{ url: "/api/og?title=How%20to%20Make%20PDFs%20Accessible&section=Guide", width: 1200, height: 630, alt: "How to Make PDFs Accessible" }],
    title: "How to Make PDFs Accessible — WCAG & PDF/UA Guide",
    description:
      "Complete guide to creating accessible PDFs. Learn about tags, headings, alt text, and how to test with our PDF accessibility checker.",
    type: "article",
    url: "https://accessibility.build/guides/pdf-accessibility",
  },
  twitter: {
    images: ["/api/og?title=How%20to%20Make%20PDFs%20Accessible&section=Guide"],
    card: "summary_large_image",
    title: "How to Make PDFs Accessible",
    description: "Complete WCAG & PDF/UA guide for creating accessible PDF documents.",
  },
  alternates: {
    canonical: "https://accessibility.build/guides/pdf-accessibility",
  },
  robots: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  { name: "PDF Accessibility", url: "https://accessibility.build/guides/pdf-accessibility" },
]

const faqItems = [
  {
    question: "What is a tagged PDF?",
    answer:
      "A tagged PDF contains structural markup that describes the document's logical structure — headings, paragraphs, lists, tables, and images. Screen readers use these tags to navigate the document and read content in the correct order. Without tags, a PDF is largely inaccessible.",
  },
  {
    question: "What is the difference between WCAG and PDF/UA?",
    answer:
      "WCAG (Web Content Accessibility Guidelines) provides general accessibility requirements that apply to all digital content including PDFs. PDF/UA (ISO 14289) is a standard specifically for accessible PDF documents, defining technical requirements for tags, fonts, alt text, and structure. Meeting PDF/UA generally satisfies the PDF-related WCAG criteria.",
  },
  {
    question: "Can I make a scanned PDF accessible?",
    answer:
      "Yes, but it requires OCR (Optical Character Recognition) processing first to convert the scanned images into actual text. After OCR, you still need to add structural tags, headings, alt text, and reading order. Adobe Acrobat Pro and ABBYY FineReader are common tools for this.",
  },
  {
    question: "How do I test PDF accessibility?",
    answer:
      "Use our PDF Accessibility Checker tool to run its automated checks. For thorough testing, also use the PAC (PDF Accessibility Checker) desktop tool, Adobe Acrobat Pro's built-in checker, and test with an actual screen reader like NVDA or JAWS.",
  },
  {
    question: "Which authoring tools create accessible PDFs?",
    answer:
      "Microsoft Word (with proper heading styles), Adobe InDesign (with export tags mapping), Google Docs (limited), and LibreOffice Writer all support exporting tagged PDFs. The key is using proper styles and structure in the source document before exporting.",
  },
  {
    question: "Is PDF accessibility legally required?",
    answer: `For many organizations, yes. In the United States, the ADA Title II web rule requires state and local governments to make web content, which includes PDFs, conform to WCAG 2.1 Level AA by ${DATES.large.label} (population of 50,000 or more) or ${DATES.small.label} (smaller governments and special districts). Those dates come from an April 2026 interim rule that the National Federation of the Blind is challenging in court. The rule exempts PDFs that were already online before the compliance date, but not a document that is still used to apply for, get access to, or take part in a service (28 CFR 35.201(b)). Section 508 holds US federal agencies to the Revised 508 Standards, which incorporate WCAG 2.0 Level AA. In the EU, chapter 10 of EN 301 549 applies adapted WCAG criteria to PDFs and other non-web documents.`,
  },
]

const accessibilityElements = [
  { icon: Type, label: "Tagged Structure", description: "Headings, paragraphs, lists marked with proper tags" },
  { icon: Image, label: "Alt Text", description: "Every meaningful image has a text description" },
  { icon: Languages, label: "Document Language", description: "Primary language declared for screen readers" },
  { icon: Bookmark, label: "Bookmarks", description: "Navigation bookmarks for documents over 5 pages" },
  { icon: List, label: "Reading Order", description: "Content flows in a logical, meaningful sequence" },
  { icon: Table, label: "Table Headers", description: "Data tables have proper header cell markup" },
]

export default function PdfAccessibilityGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ArticleStructuredData
        headline="How to Make PDFs Accessible: Complete WCAG & PDF/UA Guide"
        description="Learn how to create accessible PDFs that comply with WCAG 2.2 and PDF/UA standards."
        url="https://accessibility.build/guides/pdf-accessibility"
        datePublished="2025-03-30"
        dateModified={getRouteDate("/guides/pdf-accessibility") ?? "2026-03-30"}
        author={{ name: "Khushwant Parihar", url: "https://accessibility.build/about" }}
        publisher={{ name: "Accessibility.build", logo: "https://accessibility.build/images/logo.png" }}
        image="https://accessibility.build/images/guides/pdf-accessibility-og.png"
        wordCount={2800}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: { "@type": "Answer", text: item.answer },
            })),
          }),
        }}
      />

      <div className="min-h-screen pt-12 bg-gradient-to-br from-red-50/50 via-background to-orange-50/50 dark:from-red-950/10 dark:via-background dark:to-orange-950/10">
        <article className="container mx-auto max-w-4xl pb-12 px-4 sm:px-6">
          {/* Hero */}
          <header className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-red-500/10 to-orange-500/10 border border-red-200/50 dark:border-red-800/50 mb-6">
              <BookOpen className="h-4 w-4 text-red-600 dark:text-red-400" />
              <span className="text-sm font-medium text-red-700 dark:text-red-300">Expert Guide</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-6">
              How to Make PDFs{" "}
              <span className="text-red-600 dark:text-red-400">Accessible</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              A complete guide to creating WCAG 2.2 and PDF/UA compliant PDF documents. From authoring to testing to remediation.
            </p>
            <PageByline route="/guides/pdf-accessibility" variant="hero" align="center" />
          </header>

          {/* What Makes a PDF Accessible */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">What Makes a PDF Accessible?</h2>
            <p className="text-muted-foreground mb-8 text-lg">
              An accessible PDF is one that can be read and navigated by people using assistive technology like screen readers. It requires proper structural markup, descriptive alt text, logical reading order, and metadata that helps software understand the document.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {accessibilityElements.map((item, i) => (
                <div key={i} className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                  <item.icon className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-sm">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Tagged vs Untagged */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">Tagged vs Untagged PDFs</h2>
            <p className="text-muted-foreground mb-8">
              The single most important factor in PDF accessibility is whether the document is <strong className="text-foreground">tagged</strong>. Tags are the PDF equivalent of HTML elements — they define the structure and meaning of content.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-2 border-green-200 dark:border-green-800/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                    <CheckCircle className="h-5 w-5" />
                    Tagged PDF
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>Screen readers can navigate by headings, read tables cell-by-cell, and announce image descriptions.</p>
                  <p>Content reflows properly on mobile devices and when zoomed.</p>
                  <p>Copy-paste preserves logical reading order.</p>
                  <p>Search engines can index the document structure.</p>
                </CardContent>
              </Card>

              <Card className="border-2 border-red-200 dark:border-red-800/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-400">
                    <AlertTriangle className="h-5 w-5" />
                    Untagged PDF
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-muted-foreground">
                  <p>Screen readers read content in visual order, which may be meaningless (columns read across instead of down).</p>
                  <p>No heading navigation — users must listen to the entire document linearly.</p>
                  <p>Tables are unstructured — cells read as a flat stream of text.</p>
                  <p>Images are invisible to assistive technology.</p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* What published PDFs look like */}
          <section className="mb-16" aria-labelledby="study-heading">
            <h2 id="study-heading" className="text-3xl font-bold mb-4">How Many Published PDFs Are Tagged?</h2>
            <p className="text-muted-foreground mb-4">
              About half. For our{" "}
              <Link href={STUDY_ROUTE} className={textLink}>
                US government PDF accessibility study
              </Link>
              , measured on {studyMeasuredOn}, we checked {study.documents.toLocaleString("en-US")} PDFs published by{" "}
              {pdfStudy.governments.included} US state, city and county governments. The files came from Common Crawl, so
              no government website was contacted.
            </p>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground mb-4">
              <li>
                <strong className="text-foreground">{pct(study.tagged)}</strong> were tagged.
              </li>
              <li>
                <strong className="text-foreground">{pct(study.language)}</strong> declared a document language.
              </li>
              <li>
                <strong className="text-foreground">{pct(study.title)}</strong> had a meaningful title. The rest were
                blank, &ldquo;Untitled&rdquo; or a file name.
              </li>
              <li>
                <strong className="text-foreground">{pct(study.textLayer)}</strong> had text that could be extracted.
              </li>
              <li>
                <strong className="text-foreground">{pct(study.allFour)}</strong> passed all four of those basic checks.
              </li>
            </ul>
            <p className="text-muted-foreground mb-4">
              How the file was made decided most of the result. {pct(wordPdfs.tagged)} of the PDFs exported from
              Microsoft Word were tagged, against {pct(scannedPdfs.tagged)} of scanned or OCR documents. Newer files
              did better than older ones, but not by enough: {pct(newestPdfs.tagged)} of PDFs created in 2025 or 2026
              were tagged, up from {pct(oldestPdfs.tagged)} of those created before 2015, and only{" "}
              {pct(newestPdfs.allFour)} of the 2025 and 2026 files passed all four checks.
            </p>
            <p className="text-muted-foreground">
              These four checks are a floor, not a pass mark. Tags can be in the wrong order, images can carry useless
              alternative text and tables can have no header cells, and no automated check can judge those. The steps
              below cover what a person has to get right.
            </p>
          </section>

          {/* Creating Accessible PDFs */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">Creating Accessible PDFs</h2>
            <p className="text-muted-foreground mb-8">
              The best approach is to build accessibility into your source document before exporting. Here is how to do it in common authoring tools:
            </p>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Microsoft Word</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Use built-in Heading styles (Heading 1, Heading 2, etc.) instead of manually formatting text as bold/large.</p>
                  <p>Add alt text to images via right-click &gt; Edit Alt Text. Mark decorative images as decorative.</p>
                  <p>Use the built-in table tool with a header row. Run the Accessibility Checker (Review tab) before exporting.</p>
                  <p>Export via File &gt; Save As &gt; PDF, and check &ldquo;Document structure tags for accessibility.&rdquo;</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Adobe InDesign</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Map paragraph styles to PDF tags via Edit &gt; Tags &gt; Map Styles to Tags.</p>
                  <p>Set alt text on images via Object &gt; Object Export Options &gt; Alt Text.</p>
                  <p>Define reading order in the Articles panel (Window &gt; Articles).</p>
                  <p>Export with &ldquo;Create Tagged PDF&rdquo; checked in the Export dialog.</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Google Docs</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-2">
                  <p>Use heading styles from the toolbar dropdown. Add alt text to images via right-click &gt; Alt text.</p>
                  <p>Google Docs generates basic tags on PDF export, but the output often needs remediation for full compliance.</p>
                  <p>For critical documents, consider exporting to .docx first, then using Word for final PDF export.</p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Testing */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">Testing PDF Accessibility</h2>
            <p className="text-muted-foreground mb-6">
              After creating your PDF, validate it using automated tools and manual testing:
            </p>

            <div className="space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 font-bold text-sm flex-shrink-0">1</div>
                <div>
                  <p className="font-medium">Run our PDF Accessibility Checker</p>
                  <p className="text-sm text-muted-foreground">Upload your PDF for 14 automated checks covering structure, metadata, text, images, and navigation.</p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 font-bold text-sm flex-shrink-0">2</div>
                <div>
                  <p className="font-medium">Use the PAC (PDF Accessibility Checker) desktop tool</p>
                  <p className="text-sm text-muted-foreground">
                    <a href={TITLE_II_SOURCES.pac} className={textLink}>
                      PAC
                    </a>{" "}
                    is a free PDF/UA checker for Windows with detailed reporting. Acrobat Pro&apos;s Full Check is the
                    other common option.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3 p-4 rounded-lg border bg-card">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 font-bold text-sm flex-shrink-0">3</div>
                <div>
                  <p className="font-medium">Test with a screen reader</p>
                  <p className="text-sm text-muted-foreground">Open the PDF in NVDA (free) or JAWS and navigate by headings, read tables, and verify alt text is announced correctly.</p>
                </div>
              </div>
            </div>

            {/* CTA */}
            <div className="mt-8 p-6 rounded-xl bg-gradient-to-r from-red-500/10 to-rose-500/10 border border-red-200/50 dark:border-red-800/50 text-center">
              <h3 className="text-xl font-bold mb-2">Check Your PDF Now</h3>
              <p className="text-muted-foreground mb-4">Upload a PDF and get instant accessibility analysis with AI-powered fix suggestions.</p>
              <Link href="/tools/pdf-accessibility-checker">
                <Button size="lg" className="bg-red-600 hover:bg-red-700 text-white">
                  <FileText className="mr-2 h-5 w-5" />
                  Open PDF Checker
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </section>

          {/* Which PDFs the ADA Title II rule covers */}
          <section className="mb-16" aria-labelledby="title-ii-heading">
            <h2 id="title-ii-heading" className="text-3xl font-bold mb-4">Which PDFs to Fix First: the ADA Title II Rule</h2>
            <p className="text-muted-foreground mb-4">
              US state and local governments have dates to work to. The ADA Title II web rule requires web content,
              which includes PDFs, to conform to WCAG 2.1 Level AA by{" "}
              <a href={TITLE_II_SOURCES.s35200} className={textLink}>
                {DATES.large.label}
              </a>{" "}
              for governments with a population of 50,000 or more, and by {DATES.small.label} for smaller governments
              and special districts. The National Federation of the Blind is challenging the 2026 extension that set
              those dates; our{" "}
              <Link href="/compliance/title-ii" className={textLink}>
                ADA Title II hub
              </Link>{" "}
              tracks the case and has a PDF check that runs in your browser without uploading the file.
            </p>
            <p className="text-muted-foreground mb-4">
              The rule has an exception for older documents (
              <a href={TITLE_II_SOURCES.s35201} className={textLink}>
                28 CFR {documentsException.cite}
              </a>
              ), and its limit matters more than the exception itself:
            </p>
            <dl className="mb-4 rounded-lg border bg-card p-4 text-sm">
              <dt className="font-medium">What the exception covers</dt>
              <dd className="text-muted-foreground mb-3">{documentsException.text}</dd>
              <dt className="font-medium">When it does not apply</dt>
              <dd className="text-muted-foreground">{documentsException.catch}</dd>
            </dl>
            <p className="text-muted-foreground">
              So the order of work is forms and anything else people use to get a service, then every document you
              publish from now on, then the archive. In our study, {pct(pdfStudy.forms.share)} of the PDFs were fillable
              forms. {pct(pdfStudy.forms.tagged)} of those forms were tagged and {pct(pdfStudy.forms.allFour)} passed
              all four basic checks.
            </p>
          </section>

          {/* Remediating Existing PDFs */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">Remediating Existing PDFs</h2>
            <p className="text-muted-foreground mb-6">
              If you have existing PDFs that are not accessible, here are your options for remediation:
            </p>

            <div className="space-y-4">
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-2">Adobe Acrobat Pro</h3>
                  <p className="text-sm text-muted-foreground">The most comprehensive tool. Use the Accessibility panel to add tags, set reading order, add alt text, fix headings, and repair table structure. Run the built-in accessibility checker for guidance.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-2">Re-export from Source</h3>
                  <p className="text-sm text-muted-foreground">If you have the original Word/InDesign file, fix the accessibility issues in the source document and re-export. This is often faster and produces better results than remediating the PDF directly. For a Word or PowerPoint source, the{" "}
                    <Link href="/tools/word-powerpoint-accessibility-checker" className="text-primary underline underline-offset-4">
                      Word and PowerPoint Accessibility Checker
                    </Link>{" "}
                    lists the issues to fix before you export. Our guides on{" "}
                    <Link href="/guides/accessible-word-documents" className="text-primary underline underline-offset-4">
                      how to make a Word document accessible
                    </Link>{" "}
                    and{" "}
                    <Link href="/guides/accessible-powerpoint-presentations" className="text-primary underline underline-offset-4">
                      how to make PowerPoint presentations accessible
                    </Link>{" "}
                    show how to fix each issue in the source.
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-2">Third-Party Remediation Tools</h3>
                  <p className="text-sm text-muted-foreground">Tools like CommonLook PDF Validator, axesPDF, and PDFix provide specialized PDF remediation features. For large-scale remediation, consider professional accessibility remediation services.</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-6">
                  <h3 className="font-semibold mb-2">Have It Remediated For You</h3>
                  <p className="text-sm text-muted-foreground">
                    If the backlog is larger than your team can absorb, we remediate documents per page and tag them to
                    PDF/UA and WCAG 2.2 AA. Standard text-led pages are ${standardPdfPage.pricePerPage} per page,
                    structured pages with tables or columns are ${structuredPdfPage.pricePerPage}, and complex pages
                    with forms, charts, or scanned content are ${complexPdfPage.pricePerPage}. See{" "}
                    <Link href="/services/pdf-remediation" className="text-primary underline underline-offset-4">
                      PDF accessibility remediation pricing
                    </Link>
                    .
                  </p>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* PDF/UA Standard */}
          <section className="mb-16">
            <h2 className="text-3xl font-bold mb-4">The PDF/UA Standard</h2>
            <p className="text-muted-foreground mb-4">
              PDF/UA (Universal Accessibility), formally ISO 14289, defines the technical requirements for accessible PDF documents. For meeting WCAG in a PDF, W3C publishes{" "}
              <a href={TITLE_II_SOURCES.w3cPdfTechniques} className={textLink}>
                PDF techniques
              </a>
              . Key PDF/UA requirements include:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                "All content must be tagged",
                "Tags must reflect logical reading order",
                "Images must have alt text (/Alt entry)",
                "Document language must be specified",
                "Fonts must be embedded",
                "Unicode mapping (ToUnicode) required",
                "Bookmarks for documents with 20+ pages",
                "Form fields must have accessible names",
              ].map((req, i) => (
                <div key={i} className="flex items-center gap-2 p-3 rounded-lg border bg-card">
                  <CheckCircle className="h-4 w-4 text-green-500 flex-shrink-0" />
                  <span className="text-sm">{req}</span>
                </div>
              ))}
            </div>
          </section>

          {/* FAQ */}
          <section className="mb-16">
            <h2 className="text-2xl font-bold mb-6 text-center">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {faqItems.map((item, i) => (
                <details key={i} className="group border rounded-lg p-4 bg-card">
                  <summary className="cursor-pointer font-medium list-none flex items-center justify-between">
                    {item.question}
                    <span className="ml-2 text-muted-foreground group-open:rotate-180 transition-transform">&#9662;</span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>

          {/* Sources */}
          <SourcesList sources={pageSources} className="mb-16" />

          {/* Related Content */}
          <section>
            <RelatedContent excludeUrl="/guides/pdf-accessibility"
              content="pdf accessibility document audit report checker wcag compliance"
              title="Related Tools & Resources"
              maxItems={3}
              showDescriptions={true}
            />
          </section>
        </article>
      </div>
    </>
  )
}
