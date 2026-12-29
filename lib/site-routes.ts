import { wcagCriteria } from "./wcag-data"
import { wcagSlug } from "./wcag-pages"
import { recipeRoute, recipes } from "./recipes"

// Single source of truth for the site's public, indexable routes.
// Consumed by app/sitemap.ts (XML sitemap) and app/sitemap-page (HTML sitemap).
//
// lastModified must be a real content date, never "now", because search engines learn
// to ignore a lastmod that is always fresh. Dates were seeded from git history
// (July 2026). When you substantively update a page, update its date here.
//
// Deliberately excluded (noindexed/private): /hell, /welcome, /reports,
// /accessible-table, /dashboard, /admin/*, /billing*, auth pages, /onboarding,
// /desktop/connect, and the off-topic utility tools (json-formatter,
// password-generator, base64-converter, url-encoder-decoder).

export type ChangeFrequency =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never"

export interface SiteRoute {
  route: string
  label: string
  group: string
  lastModified: string // YYYY-MM-DD
  priority: number
  changeFrequency?: ChangeFrequency
}

const core: SiteRoute[] = [
  { route: "/wordpress-plugin", label: "Free WordPress Accessibility Plugin", group: "Core", lastModified: "2026-10-30", priority: 0.8 },
  { route: "", label: "Home", group: "Core", lastModified: "2026-09-02", priority: 1.0, changeFrequency: "weekly" },
  { route: "/pricing", label: "Pricing", group: "Core", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/faq", label: "FAQ", group: "Core", lastModified: "2026-12-13", priority: 0.91, changeFrequency: "weekly" },
  { route: "/about", label: "About Accessibility.build", group: "Core", lastModified: "2026-07-28", priority: 0.88 },
  { route: "/contact", label: "Contact", group: "Core", lastModified: "2026-12-13", priority: 0.82 },
  { route: "/newsletter", label: "Newsletter", group: "Core", lastModified: "2026-12-13", priority: 0.5 },
  { route: "/trust", label: "Trust Centre", group: "Core", lastModified: "2026-12-13", priority: 0.78 },
  { route: "/methodology", label: "Audit Methodology", group: "Core", lastModified: "2026-12-13", priority: 0.84 },
  { route: "/authors/khushwant-parihar", label: "Khushwant Parihar", group: "Core", lastModified: "2026-07-28", priority: 0.82 },
  { route: "/sample-audit-report", label: "Sample Accessibility Audit Report", group: "Core", lastModified: "2026-09-02", priority: 0.86 },
  { route: "/procurement", label: "Procurement Centre", group: "Core", lastModified: "2026-07-12", priority: 0.76 },
  { route: "/subprocessors", label: "Subprocessor Register", group: "Core", lastModified: "2026-10-28", priority: 0.55 },
  { route: "/bot", label: "AccessibilityBuildBot", group: "Core", lastModified: "2026-12-06", priority: 0.5 },
  { route: "/resources", label: "Resources", group: "Core", lastModified: "2026-12-13", priority: 0.85, changeFrequency: "weekly" },
  { route: "/templates", label: "Accessibility Templates", group: "Templates", lastModified: "2026-11-11", priority: 0.8 },
  { route: "/templates/wcag-audit-workbook", label: "WCAG Audit Workbook (Excel and Google Sheets)", group: "Templates", lastModified: "2026-11-11", priority: 0.85 },
  { route: "/templates/title-ii-compliance-kit", label: "ADA Title II Web Accessibility Compliance Kit", group: "Templates", lastModified: "2026-11-11", priority: 0.85 },
  { route: "/brand-color-kit", label: "Brand Color Kit (accessible color guide for one brand)", group: "Templates", lastModified: "2026-12-29", priority: 0.85 },
  { route: "/courses", label: "Accessibility Courses", group: "Courses", lastModified: "2026-12-29", priority: 0.8 },
  { route: "/courses/cpacc-crash-course", label: "CPACC Crash Course (online course and practice exams)", group: "Courses", lastModified: "2026-12-29", priority: 0.85 },
  { route: "/courses/was-crash-course", label: "WAS Crash Course (online course and practice exams)", group: "Courses", lastModified: "2026-12-29", priority: 0.85 },
  { route: "/courses/cpacc-crash-course/practice-test", label: "Free CPACC Practice Test (25 questions)", group: "Courses", lastModified: "2026-12-29", priority: 0.9 },
  { route: "/courses/was-crash-course/practice-test", label: "Free WAS Practice Test (25 questions)", group: "Courses", lastModified: "2026-12-29", priority: 0.9 },
  { route: "/courses/accessible-design", label: "Accessible Design for Designers (online course)", group: "Courses", lastModified: "2026-12-28", priority: 0.85 },
  { route: "/courses/accessible-design/sample", label: "Focus Indicators: free lesson from Accessible Design for Designers", group: "Courses", lastModified: "2026-12-28", priority: 0.7 },
  { route: "/resources/wcag-data", label: "WCAG 2.2 Data Download (CSV, Excel, JSON)", group: "Core", lastModified: "2026-11-11", priority: 0.8 },
  { route: "/resources/accessibility-calendar-2027", label: "Accessibility Calendar 2027: Conferences, Awareness Days and Deadlines", group: "Core", lastModified: "2026-12-28", priority: 0.8, changeFrequency: "weekly" },
  { route: "/desktop", label: "Mac App", group: "Core", lastModified: "2026-11-20", priority: 0.7 },
  { route: "/desktop/privacy", label: "Mac App Privacy Policy", group: "Core", lastModified: "2026-10-29", priority: 0.3 },
  { route: "/android/review", label: "Android App Walkthrough", group: "Core", lastModified: "2026-12-16", priority: 0.4 },
  { route: "/docs", label: "Developer Resources", group: "Core", lastModified: "2026-12-13", priority: 0.7 },
  { route: "/help", label: "Help Center", group: "Core", lastModified: "2026-07-13", priority: 0.7 },
  { route: "/sitemap-page", label: "Sitemap", group: "Core", lastModified: "2026-07-09", priority: 0.3 },
]

const cases: SiteRoute[] = [
  { route: "/cases", label: "Accessibility Case Studies", group: "Cases", lastModified: "2026-12-17", priority: 0.9, changeFrequency: "monthly" },
  { route: "/cases/robles-v-dominos", label: "Robles v. Domino's Pizza", group: "Cases", lastModified: "2026-09-02", priority: 0.92 },
  { route: "/cases/gil-v-winn-dixie", label: "Gil v. Winn-Dixie Stores", group: "Cases", lastModified: "2026-09-02", priority: 0.92 },
  { route: "/cases/nfb-v-target", label: "National Federation of the Blind v. Target", group: "Cases", lastModified: "2026-09-02", priority: 0.92 },
  { route: "/cases/nad-v-netflix", label: "National Association of the Deaf v. Netflix", group: "Cases", lastModified: "2026-12-07", priority: 0.9 },
  { route: "/cases/acheson-hotels-v-laufer", label: "Acheson Hotels v. Laufer", group: "Cases", lastModified: "2026-12-07", priority: 0.9 },
  { route: "/cases/maguire-v-socog", label: "Maguire v. Sydney Organising Committee for the Olympic Games", group: "Cases", lastModified: "2026-12-28", priority: 0.9 },
  { route: "/cases/ftc-accessibe-order", label: "FTC: In the Matter of accessiBe", group: "Cases", lastModified: "2026-12-17", priority: 0.9 },
  { route: "/cases/us-v-regents-uc-berkeley", label: "United States v. Regents of the University of California (UC Berkeley)", group: "Cases", lastModified: "2026-12-17", priority: 0.9 },
  { route: "/cases/helsami-daily-fine", label: "The HelsaMi Inspection: Norway's Daily Fine", group: "Cases", lastModified: "2026-12-17", priority: 0.9 },
]

const reference: SiteRoute[] = [
  { route: "/reference/aria", label: "ARIA Roles & Attributes Reference", group: "Reference", lastModified: "2026-12-13", priority: 0.96 },
  { route: "/reference/screen-reader-commands", label: "Screen Reader Commands, Side by Side", group: "Reference", lastModified: "2026-12-28", priority: 0.95 },
  { route: "/reference/ada-website-case-law", label: "ADA Website Case Law by Circuit", group: "Reference", lastModified: "2026-09-03", priority: 0.94 },
  { route: "/glossary", label: "Web Accessibility Glossary", group: "Reference", lastModified: "2026-12-13", priority: 0.88 },
]

const tools: SiteRoute[] = [
  { route: "/tools", label: "Tools Hub", group: "Tools", lastModified: "2026-10-30", priority: 0.98, changeFrequency: "weekly" },
  { route: "/tools/accessibility-statement-checker", label: "Accessibility Statement Checker", group: "Tools", lastModified: "2026-08-28", priority: 0.97 },
  { route: "/tools/heading-analyzer", label: "Heading Structure Analyzer", group: "Tools", lastModified: "2026-12-13", priority: 0.97 },
  { route: "/tools/accessible-name-previewer", label: "Accessible Name Previewer", group: "Tools", lastModified: "2026-10-31", priority: 0.97 },
  { route: "/tools/readability-checker", label: "Readability Checker", group: "Tools", lastModified: "2026-10-28", priority: 0.96 },
  { route: "/tools/text-over-image-contrast-checker", label: "Text Over Image Contrast Checker", group: "Tools", lastModified: "2026-10-28", priority: 0.95 },
  { route: "/tools/dark-mode-contrast-checker", label: "Dark Mode Contrast Checker", group: "Tools", lastModified: "2026-11-11", priority: 0.93 },
  { route: "/tools/website-vision-simulator", label: "Website Vision Simulator", group: "Tools", lastModified: "2026-10-28", priority: 0.95 },
  { route: "/tools/screen-reader-simulator", label: "Screen Reader Simulator", group: "Tools", lastModified: "2026-10-28", priority: 0.95 },
  { route: "/tools/word-powerpoint-accessibility-checker", label: "Word and PowerPoint Accessibility Checker", group: "Tools", lastModified: "2026-10-28", priority: 0.94 },
  { route: "/tools/alt-text-checker", label: "Alt Text Checker", group: "Tools", lastModified: "2026-10-28", priority: 0.94 },
  { route: "/tools/focus-order-checker", label: "Keyboard Focus Order Checker", group: "Tools", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/tools/target-size-checker", label: "Target Size Checker", group: "Tools", lastModified: "2026-10-28", priority: 0.93 },
  { route: "/tools/accessibility-maturity-assessment", label: "Accessibility Maturity Assessment", group: "Tools", lastModified: "2026-10-28", priority: 0.93 },
  { route: "/tools/contrast-checker", label: "WCAG Color Contrast Checker", group: "Tools", lastModified: "2026-12-13", priority: 0.96 },
  { route: "/tools/accessible-palette-studio", label: "Accessible Palette Studio", group: "Tools", lastModified: "2026-05-22", priority: 0.96 },
  { route: "/tools/accessible-typography-studio", label: "Accessible Typography Studio", group: "Tools", lastModified: "2026-05-22", priority: 0.96 },
  { route: "/accessible-color-palettes", label: "Accessible Color Palettes Library", group: "Tools", lastModified: "2026-11-24", priority: 0.95 },
  { route: "/tools/color-palette-generator", label: "Color Palette Generator", group: "Tools", lastModified: "2026-12-13", priority: 0.95 },
  { route: "/tools/mobile-accessibility-checker", label: "Mobile Accessibility Checker", group: "Tools", lastModified: "2026-12-13", priority: 0.94 },
  { route: "/tools/accessibility-code-generator", label: "AI Accessibility Code Generator", group: "Tools", lastModified: "2026-09-02", priority: 0.93 },
  { route: "/tools/overlay-detector", label: "Accessibility Overlay Detector", group: "Tools", lastModified: "2026-12-13", priority: 0.93 },
  { route: "/tools/eaa-scope-checker", label: "EAA Scope Checker", group: "Tools", lastModified: "2026-12-28", priority: 0.92 },
  { route: "/tools/eaa-disproportionate-burden-assessment", label: "EAA Disproportionate Burden Assessment", group: "Tools", lastModified: "2026-12-28", priority: 0.92 },
  { route: "/tools/accessibility-law-finder", label: "Accessibility Law Finder", group: "Tools", lastModified: "2026-12-28", priority: 0.92 },
  { route: "/tools/social-media-accessibility-checker", label: "Social Media Accessibility Checker", group: "Tools", lastModified: "2026-12-28", priority: 0.95 },
  { route: "/tools/alt-text-generator", label: "AI Alt Text Generator", group: "Tools", lastModified: "2026-12-28", priority: 0.92 },
  { route: "/tools/pdf-accessibility-checker", label: "PDF Accessibility Checker", group: "Tools", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/tools/url-accessibility-auditor", label: "URL Accessibility Auditor", group: "Tools", lastModified: "2026-12-28", priority: 0.91 },
  { route: "/tools/accessibility-roi-calculator", label: "Accessibility ROI Calculator", group: "Tools", lastModified: "2026-03-15", priority: 0.91 },
  { route: "/tools/scope-checker", label: "Scope Checker", group: "Tools", lastModified: "2026-09-02", priority: 0.9 },
  { route: "/tools/accessibility-audit-helper", label: "AI Accessibility Audit Helper", group: "Tools", lastModified: "2026-09-02", priority: 0.9 },
  { route: "/tools/accessibility-report-generator", label: "Accessibility Report Generator", group: "Tools", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/tools/accessibility-statement-generator", label: "Accessibility Statement Generator", group: "Tools", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/tools/ada-compliance-risks", label: "ADA Compliance Risk Assessment", group: "Tools", lastModified: "2025-12-05", priority: 0.88 },
  { route: "/tools/image-color-picker", label: "Image Color Picker", group: "Tools", lastModified: "2026-09-02", priority: 0.8 },
]

const research: SiteRoute[] = [
  { route: "/research", label: "Research Hub", group: "Research", lastModified: "2026-11-14", priority: 0.92, changeFrequency: "weekly" },
  { route: "/research/state-of-accessibility", label: "State of Accessibility Report", group: "Research", lastModified: "2026-11-14", priority: 0.95 },
  { route: "/research/web-accessibility-statistics", label: "Web Accessibility Statistics 2026", group: "Research", lastModified: "2026-12-28", priority: 0.96, changeFrequency: "monthly" },
  { route: "/research/screen-reader-survey-2026", label: "Screen Reader Survey 2026", group: "Research", lastModified: "2026-10-14", priority: 0.95 },
  { route: "/research/accessibility-testing-tools-benchmark", label: "Accessibility Testing Tools Benchmark 2026", group: "Research", lastModified: "2026-12-28", priority: 0.95 },
  { route: "/research/ai-agent-readiness", label: "AI Agent Readiness Study 2026", group: "Research", lastModified: "2026-10-22", priority: 0.96 },
  { route: "/research/government-pdf-accessibility-2026", label: "US Government PDF Accessibility Study 2026", group: "Research", lastModified: "2026-12-12", priority: 0.96 },
  { route: "/research/sebi-digital-accessibility-2026", label: "SEBI Digital Accessibility Study 2026", group: "Research", lastModified: "2026-11-29", priority: 0.94 },
  { route: "/research/wcag-2-2-eu-retail-2026", label: "WCAG 2.2 and EU Online Retailers 2026", group: "Research", lastModified: "2026-11-29", priority: 0.94 },
  { route: "/research/wad-monitoring-2022-2024", label: "EU Web Accessibility Directive Monitoring 2022 to 2024", group: "Research", lastModified: "2026-11-29", priority: 0.94 },
  { route: "/research/fortune-100-accessibility-2026", label: "Fortune 100 Homepage Accessibility 2026", group: "Research", lastModified: "2026-11-16", priority: 0.96 },
  { route: "/research/accessibility-statements-2026", label: "State of Accessibility Statements 2026", group: "Research", lastModified: "2026-12-28", priority: 0.95 },
  { route: "/research/accessibility-by-technology", label: "Web Accessibility by Technology Stack", group: "Research", lastModified: "2026-08-27", priority: 0.94 },
  { route: "/research/accessibility-by-industry", label: "Web Accessibility by Industry", group: "Research", lastModified: "2026-08-27", priority: 0.94 },
  { route: "/research/section-508-assessment", label: "Section 508 Federal Agency Assessment", group: "Research", lastModified: "2026-08-27", priority: 0.94 },
  { route: "/research/disability-statistics", label: "US Disability Prevalence", group: "Research", lastModified: "2026-11-14", priority: 0.95 },
  { route: "/research/accessibility-salary", label: "Digital Accessibility Salary Report", group: "Research", lastModified: "2026-12-12", priority: 0.94 },
  { route: "/research/european-accessibility-act", label: "European Accessibility Act Tracker", group: "Research", lastModified: "2026-12-12", priority: 0.94 },
  { route: "/research/eaa-penalties", label: "EAA Fines and Penalties by Country", group: "Research", lastModified: "2026-11-14", priority: 0.94 },
  { route: "/research/wcag-automation-coverage", label: "WCAG 2.2 Criteria: Which Testing Engines Have a Rule", group: "Research", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/research/component-library-accessibility-2026", label: "React Component Libraries: Keyboard and ARIA Checks", group: "Research", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/research/accessibility-2026-year-in-review", label: "Accessibility in 2026: Year in Review", group: "Research", lastModified: "2026-12-28", priority: 0.95 },
  { route: "/research/accessibility-laws", label: "Accessibility Laws by Jurisdiction", group: "Research", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/research/accessibility-lawsuits", label: "Accessibility Lawsuit Tracker", group: "Research", lastModified: "2026-12-28", priority: 0.93 },
]

const compliance: SiteRoute[] = [
  { route: "/compliance", label: "Compliance & Laws Hub", group: "Compliance", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/compliance/ada", label: "ADA Website Compliance", group: "Compliance", lastModified: "2026-12-28", priority: 0.93 },
  { route: "/compliance/title-ii", label: "ADA Title II Web Accessibility Hub", group: "Compliance", lastModified: "2026-12-28", priority: 0.95, changeFrequency: "weekly" },
  { route: "/compliance/eaa", label: "European Accessibility Act (EAA)", group: "Compliance", lastModified: "2026-12-28", priority: 0.93 },
  { route: "/compliance/section-508", label: "Section 508 Compliance", group: "Compliance", lastModified: "2026-12-13", priority: 0.91 },
  { route: "/compliance/en-301-549", label: "EN 301 549 Standard", group: "Compliance", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/compliance/en-301-549-v4", label: "EN 301 549 V4.1.1 Clause by Clause", group: "Compliance", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/compliance/california", label: "California & the Unruh Act", group: "Compliance", lastModified: "2026-12-28", priority: 0.9 },
  { route: "/compliance/new-york", label: "New York Accessibility Laws", group: "Compliance", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/compliance/uk", label: "UK Website Accessibility Law", group: "Compliance", lastModified: "2026-08-27", priority: 0.94 },
  { route: "/compliance/eaa-ireland", label: "EAA Compliance in Ireland", group: "Compliance", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/compliance/india", label: "India Web Accessibility Law (RPwD Act & IS 17802)", group: "Compliance", lastModified: "2026-10-19", priority: 0.94 },
  { route: "/compliance/canada", label: "Canada Web Accessibility Law (ACA, 2025 Rules, AODA)", group: "Compliance", lastModified: "2026-11-11", priority: 0.94 },
  { route: "/compliance/australia", label: "Australia Web Accessibility Law (DDA 1992 & AHRC Guidelines)", group: "Compliance", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/compliance/ai", label: "AI and Accessibility Law (EU AI Act, Colorado, California)", group: "Compliance", lastModified: "2026-11-11", priority: 0.92 },
  { route: "/compliance/deadlines", label: "Accessibility Compliance Deadlines Calendar", group: "Compliance", lastModified: "2026-12-28", priority: 0.94, changeFrequency: "weekly" },
]

const industries: SiteRoute[] = [
  { route: "/industries", label: "Accessibility by Industry", group: "Industries", lastModified: "2026-12-13", priority: 0.85 },
  { route: "/industries/ecommerce", label: "E-commerce Accessibility", group: "Industries", lastModified: "2026-12-28", priority: 0.89 },
  { route: "/industries/healthcare", label: "Healthcare Accessibility", group: "Industries", lastModified: "2026-12-13", priority: 0.88 },
  { route: "/industries/education", label: "Education Accessibility", group: "Industries", lastModified: "2026-12-13", priority: 0.88 },
  { route: "/industries/government", label: "Government Accessibility", group: "Industries", lastModified: "2026-12-13", priority: 0.88 },
  { route: "/industries/finance", label: "Banking & Financial Services Accessibility", group: "Industries", lastModified: "2026-12-28", priority: 0.9 },
]

const guides: SiteRoute[] = [
  { route: "/guides", label: "Guides Hub", group: "Guides", lastModified: "2026-12-16", priority: 0.91, changeFrequency: "weekly" },
  { route: "/guides/wcag-2-1-vs-2-2", label: "WCAG 2.1 vs 2.2", group: "Guides", lastModified: "2026-12-13", priority: 0.94 },
  { route: "/guides/wcag-2-2-aa-requirements", label: "WCAG 2.2 AA Requirements", group: "Guides", lastModified: "2026-12-13", priority: 0.94 },
  { route: "/guides/oklch-apca-color-systems", label: "OKLCH & APCA Color Systems", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/accessible-typography-wcag", label: "Accessible Typography", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/react-accessibility", label: "React Accessibility Guide", group: "Guides", lastModified: "2026-12-13", priority: 0.95 },
  { route: "/guides/angular-accessibility", label: "Angular Accessibility Guide", group: "Guides", lastModified: "2026-12-13", priority: 0.95 },
  { route: "/guides/vue-accessibility", label: "Vue Accessibility Guide", group: "Guides", lastModified: "2026-12-13", priority: 0.95 },
  { route: "/guides/svelte-accessibility", label: "Svelte Accessibility Guide", group: "Guides", lastModified: "2026-12-13", priority: 0.95 },
  { route: "/guides/mobile-accessibility", label: "Mobile Accessibility Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/accessible-ai-chat", label: "Accessible AI Chat Interfaces Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/cognitive-accessibility", label: "Cognitive Accessibility & Plain Language Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/how-to-write-alt-text", label: "How to Write Alt Text", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/text-over-images", label: "Text Over Images: Contrast and Overlays", group: "Guides", lastModified: "2026-12-16", priority: 0.93 },
  { route: "/guides/color-blind-friendly-design", label: "Colour Blind Friendly Design Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.93 },
  { route: "/guides/cpacc-certification", label: "CPACC Certification: Cost, 2027 Dates, Requirements", group: "Guides", lastModified: "2026-12-29", priority: 0.94 },
  { route: "/guides/was-certification", label: "WAS Certification: Cost, 2027 Dates, Requirements", group: "Guides", lastModified: "2026-12-29", priority: 0.94 },
  { route: "/guides/cpacc-vs-was", label: "CPACC vs WAS: Which to Take First", group: "Guides", lastModified: "2026-12-29", priority: 0.92 },
  { route: "/guides/cpacc-study-guide", label: "CPACC Study Guide and Six-Week Plan", group: "Guides", lastModified: "2026-12-29", priority: 0.94 },
  { route: "/guides/was-study-guide", label: "WAS Study Guide and Eight-Week Plan", group: "Guides", lastModified: "2026-12-29", priority: 0.94 },
  { route: "/guides/accessibility-maturity-model", label: "W3C Accessibility Maturity Model Guide", group: "Guides", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/guides/accessible-word-documents", label: "How to Make a Word Document Accessible", group: "Guides", lastModified: "2026-10-28", priority: 0.94 },
  { route: "/guides/accessible-powerpoint-presentations", label: "How to Make PowerPoint Presentations Accessible", group: "Guides", lastModified: "2026-10-28", priority: 0.94 },
  { route: "/guides/using-aria", label: "How to Use ARIA: Roles, States & Properties", group: "Guides", lastModified: "2026-12-16", priority: 0.95 },
  { route: "/guides/accessible-forms", label: "Accessible Forms Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-form-validation", label: "Accessible Form Validation & Error Handling Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/keyboard-accessibility", label: "Keyboard Accessibility", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/focus-management", label: "Focus Management Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-tabs", label: "Accessible Tabs Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-accordion", label: "Accessible Accordion & Disclosure Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-combobox", label: "Accessible Combobox & Autocomplete Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-menu", label: "Accessible Menu & Menu Button Guide", group: "Guides", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/guides/accessible-dialog", label: "Accessible Dialog & Modal Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-switch", label: "Accessible Switch & Toggle Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-slider", label: "Accessible Slider & Range Input Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-tree-view", label: "Accessible Tree View Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-data-grid", label: "Accessible Data Grid Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-listbox", label: "Accessible Listbox Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-color-palettes", label: "Accessible Color Palettes", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-charts", label: "Accessible Charts & Data Visualization Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-data-tables", label: "Accessible Data Tables Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/skip-links", label: "Skip Links & Bypass Blocks Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/landmarks-page-structure", label: "ARIA Landmarks & Page Structure Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-breadcrumbs", label: "Accessible Breadcrumb Navigation Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-pagination", label: "Accessible Pagination Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-tooltip", label: "Accessible Tooltip & Toggletip Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-notifications", label: "Accessible Notifications & Toasts Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-email", label: "Accessible Email HTML Guide", group: "Guides", lastModified: "2026-08-13", priority: 0.94 },
  { route: "/guides/accessible-maps", label: "Accessible Maps & Geospatial Content Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/accessible-video-player", label: "Accessible Video & Media Player Guide", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/screen-reader-testing", label: "Screen Reader Testing", group: "Guides", lastModified: "2026-12-28", priority: 0.93 },
  { route: "/guides/nvda-screen-reader-testing", label: "NVDA Screen Reader Testing Guide", group: "Guides", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/guides/voiceover-screen-reader-testing", label: "VoiceOver Screen Reader Testing Guide", group: "Guides", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/guides/jaws-screen-reader-testing", label: "JAWS Screen Reader Testing Guide", group: "Guides", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/guides/talkback-screen-reader-testing", label: "TalkBack Screen Reader Testing Guide", group: "Guides", lastModified: "2026-08-05", priority: 0.94 },
  { route: "/guides/vpat-request-deadline", label: "Customer Asked for a VPAT: What to Do", group: "Guides", lastModified: "2026-12-02", priority: 0.9 },
  { route: "/guides/eaa-complaint-notice", label: "EAA Complaint or Regulator Notice: What to Do", group: "Guides", lastModified: "2026-12-28", priority: 0.9 },
  { route: "/guides/accessibility-rfp-clauses", label: "Accessibility Clauses for a Redesign RFP", group: "Guides", lastModified: "2026-12-02", priority: 0.9 },
  { route: "/guides/fix-brand-colors-wcag", label: "Brand Colours That Fail WCAG", group: "Guides", lastModified: "2026-12-16", priority: 0.9 },
  { route: "/guides/ada-demand-letter", label: "ADA Website Demand Letter: What to Do", group: "Guides", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/guides/ada-website-lawsuit-cost", label: "ADA Website Lawsuit Cost", group: "Guides", lastModified: "2026-12-13", priority: 0.91 },
  { route: "/guides/accessibility-audit-cost", label: "Accessibility Audit Cost (UK & Ireland)", group: "Guides", lastModified: "2026-08-27", priority: 0.93 },
  { route: "/guides/how-to-write-an-accessibility-statement", label: "How to Write an Accessibility Statement", group: "Guides", lastModified: "2026-12-13", priority: 0.93 },
  { route: "/guides/vpat-accessibility-conformance-report", label: "VPAT & Accessibility Conformance Reports", group: "Guides", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/guides/accessibility-overlays-eu-uk-law", label: "Overlays and EU/UK Law", group: "Guides", lastModified: "2026-12-13", priority: 0.92 },
  { route: "/guides/accessibility-overlays", label: "Accessibility Overlays", group: "Guides", lastModified: "2026-12-28", priority: 0.91 },
  { route: "/guides/accessibility-overlay-alternatives", label: "Overlay Alternatives", group: "Guides", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/guides/automated-vs-manual-accessibility-testing", label: "Automated vs Manual Testing", group: "Guides", lastModified: "2026-12-28", priority: 0.9 },
  { route: "/guides/aria-label", label: "aria-label vs aria-labelledby vs aria-describedby", group: "Guides", lastModified: "2026-12-16", priority: 0.94 },
  { route: "/guides/nvda-vs-jaws", label: "NVDA vs JAWS", group: "Guides", lastModified: "2026-12-28", priority: 0.92 },
  { route: "/guides/accessibility-testing-ci-cd", label: "Accessibility Testing in CI/CD", group: "Guides", lastModified: "2026-11-24", priority: 0.92 },
  { route: "/guides/accessibility-tool-pricing", label: "Accessibility Testing Tool Pricing", group: "Guides", lastModified: "2026-11-24", priority: 0.9 },
  { route: "/guides/apca-vs-wcag-contrast", label: "APCA vs WCAG 2 Contrast", group: "Guides", lastModified: "2026-12-16", priority: 0.92 },
  { route: "/guides/axe-vs-wave", label: "axe vs WAVE", group: "Guides", lastModified: "2026-07-09", priority: 0.89 },
  { route: "/guides/pdf-accessibility", label: "PDF Accessibility", group: "Guides", lastModified: "2026-12-13", priority: 0.91 },
  { route: "/guides/how-to-audit-website-accessibility", label: "How to Audit Website Accessibility", group: "Guides", lastModified: "2026-12-13", priority: 0.91 },
  { route: "/guides/accessibility-audit-report", label: "What a Good Accessibility Audit Report Contains", group: "Guides", lastModified: "2026-12-14", priority: 0.9 },
  { route: "/guides/what-to-expect-accessibility-audit", label: "What to Expect From an Accessibility Audit", group: "Guides", lastModified: "2026-12-14", priority: 0.9 },
  { route: "/guides/ai-accessibility-audit", label: "AI Accessibility Audit", group: "Guides", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/guides/ai-accessibility-lawsuits", label: "AI Accessibility Lawsuits", group: "Guides", lastModified: "2026-12-13", priority: 0.9 },
  { route: "/guides/fashion-nova-accessibility-settlement", label: "Fashion Nova Settlement", group: "Guides", lastModified: "2026-12-28", priority: 0.9 },
  { route: "/guides/doj-title-ii-deadline-extension", label: "DOJ Title II Deadline", group: "Guides", lastModified: "2026-12-13", priority: 0.89 },
  { route: "/guides/section-504-web-accessibility-deadline", label: "Section 504 Deadline", group: "Guides", lastModified: "2026-11-11", priority: 0.89 },
]

const checklists: SiteRoute[] = [
  { route: "/checklists", label: "Checklists Hub", group: "Checklists", lastModified: "2026-12-13", priority: 0.87 },
  { route: "/checklists/wcag-2-2", label: "WCAG 2.2 Checklist", group: "Checklists", lastModified: "2026-12-13", priority: 0.96 },
  { route: "/checklists/en-301-549", label: "EN 301 549 Interactive Checklist", group: "Checklists", lastModified: "2026-12-13", priority: 0.94 },
  { route: "/checklists/eaa", label: "EAA Readiness Checklist", group: "Checklists", lastModified: "2026-12-28", priority: 0.94 },
  { route: "/checklists/wcag-2-2/aaa", label: "WCAG 2.2 AAA Checklist", group: "Checklists", lastModified: "2026-07-24", priority: 0.8 },
  { route: "/checklists/wcag-2-2/excel", label: "WCAG 2.2 Excel Checklist", group: "Checklists", lastModified: "2026-12-13", priority: 0.75 },
  { route: "/checklists/interactive", label: "Interactive Checklist", group: "Checklists", lastModified: "2026-09-02", priority: 0.85 },
]

// Accessibility Recipes: the index plus one route per entry in lib/recipes.ts.
const recipeRoutes: SiteRoute[] = [
  { route: "/recipes", label: "Accessibility Recipes", group: "Recipes", lastModified: "2026-10-29", priority: 0.85, changeFrequency: "monthly" },
  ...recipes.map((r) => ({ route: recipeRoute(r.slug), label: r.title, group: "Recipes", lastModified: r.publishedAt, priority: 0.88 })),
]

const learn: SiteRoute[] = [
  { route: "/learn", label: "Component Patterns Hub", group: "Learn", lastModified: "2026-09-02", priority: 0.85 },
  { route: "/learn/carousels", label: "Accessible Carousels", group: "Learn", lastModified: "2026-12-13", priority: 0.8 },
  { route: "/learn/modals", label: "Accessible Modals", group: "Learn", lastModified: "2026-12-13", priority: 0.8 },
  { route: "/learn/pagination", label: "Accessible Pagination", group: "Learn", lastModified: "2026-12-13", priority: 0.8 },
  { route: "/learn/search", label: "Accessible Search", group: "Learn", lastModified: "2026-12-13", priority: 0.8 },
  { route: "/learn/table", label: "Accessible Tables", group: "Learn", lastModified: "2026-12-13", priority: 0.8 },
]

const wcag3: SiteRoute[] = [
  { route: "/wcag-3", label: "WCAG 3.0 Guide", group: "WCAG 3.0", lastModified: "2026-11-24", priority: 0.88 },
  { route: "/wcag-3/comparison", label: "WCAG 3.0 vs 2.2", group: "WCAG 3.0", lastModified: "2026-12-13", priority: 0.85 },
  { route: "/wcag-3/concepts", label: "WCAG 3.0 Concepts", group: "WCAG 3.0", lastModified: "2026-09-11", priority: 0.85 },
  { route: "/wcag-3/guidelines", label: "WCAG 3.0 Guidelines", group: "WCAG 3.0", lastModified: "2026-09-11", priority: 0.85 },
  { route: "/wcag-3/preparation", label: "Preparing for WCAG 3.0", group: "WCAG 3.0", lastModified: "2026-12-13", priority: 0.85 },
]

// Only the hub is static. Individual posts now live in Sanity and are appended
// to the XML sitemap (app/sitemap.ts) and HTML sitemap (app/sitemap-page) from
// the CMS at request time, so they are not hardcoded here.
const blog: SiteRoute[] = [
  { route: "/blog", label: "Blog", group: "Blog", lastModified: "2026-07-10", priority: 0.95, changeFrequency: "daily" },
]

const services: SiteRoute[] = [
  { route: "/services", label: "Services Hub", group: "Services", lastModified: "2026-09-02", priority: 0.93 },
  { route: "/services/accessibility-audits", label: "Accessibility Audits", group: "Services", lastModified: "2026-10-31", priority: 0.88 },
  { route: "/services/accessibility-training", label: "Accessibility Training", group: "Services", lastModified: "2026-09-02", priority: 0.86 },
  { route: "/services/compliance-documentation", label: "Compliance Documentation", group: "Services", lastModified: "2026-09-02", priority: 0.84 },
  { route: "/services/pdf-remediation", label: "PDF Accessibility Remediation (from $3 per page)", group: "Services", lastModified: "2026-09-02", priority: 0.87 },
  { route: "/services/accessible-website-development", label: "Accessible Website Development", group: "Services", lastModified: "2026-12-12", priority: 0.86 },
  { route: "/services/remediation-support", label: "Remediation Support", group: "Services", lastModified: "2026-09-02", priority: 0.82 },
  { route: "/services/design-reviews", label: "Design Reviews", group: "Services", lastModified: "2026-09-02", priority: 0.8 },
  { route: "/services/user-testing", label: "User Testing", group: "Services", lastModified: "2026-09-02", priority: 0.78 },
  { route: "/services/sebi-accessibility-audit", label: "SEBI IAAP Accessibility Audit (from ₹39,999)", group: "Services", lastModified: "2026-12-13", priority: 0.86 },
  { route: "/services/eaa-shopify-audit", label: "EAA Audit for Shopify Stores (from €590)", group: "Services", lastModified: "2026-11-26", priority: 0.86 },
  { route: "/services/aoda-compliance", label: "AODA Website Compliance (from CA$1,190)", group: "Services", lastModified: "2026-11-26", priority: 0.86 },
]

const legal: SiteRoute[] = [
  { route: "/accessibility", label: "Accessibility Statement", group: "Legal", lastModified: "2026-09-02", priority: 0.7, changeFrequency: "yearly" },
  { route: "/privacy", label: "Privacy Policy", group: "Legal", lastModified: "2026-10-28", priority: 0.4, changeFrequency: "yearly" },
  { route: "/android/privacy", label: "Android App Privacy Policy", group: "Legal", lastModified: "2026-10-31", priority: 0.3, changeFrequency: "yearly" },
  { route: "/terms", label: "Terms of Service", group: "Legal", lastModified: "2026-07-12", priority: 0.4, changeFrequency: "yearly" },
  { route: "/cookies", label: "Cookie Policy", group: "Legal", lastModified: "2026-07-30", priority: 0.4, changeFrequency: "yearly" },
  { route: "/refund", label: "Refund Policy", group: "Legal", lastModified: "2026-09-02", priority: 0.4, changeFrequency: "yearly" },
  { route: "/editorial-policy", label: "Editorial Policy", group: "Legal", lastModified: "2026-07-12", priority: 0.5, changeFrequency: "yearly" },
  { route: "/corrections-policy", label: "Corrections Policy", group: "Legal", lastModified: "2026-12-13", priority: 0.45, changeFrequency: "yearly" },
]

// WCAG criterion pages: dates for the original 38 come from git history; pages
// added in the July 2026 buildout share that date. High-value criteria
// (new-in-2.2 / most-failed) get a small priority boost.
const wcagPageDates: Record<string, string> = {
  "1-1-1": "2025-11-15",
  "1-2-1": "2026-01-24",
  "1-2-2": "2026-01-24",
  "1-2-3": "2026-01-24",
  "1-3-1": "2026-01-24",
  "1-3-2": "2026-01-24",
  "1-3-3": "2026-01-24",
  "1-4-1": "2025-12-12",
  "1-4-2": "2026-01-29",
  "1-4-3": "2026-01-29",
  "1-4-10": "2026-07-05",
  "1-4-11": "2026-06-28",
  "1-4-12": "2026-07-07",
  "1-4-13": "2026-12-16",
  "2-1-1": "2026-01-29",
  "2-1-2": "2026-01-29",
  "2-1-4": "2026-01-29",
  "2-2-1": "2026-01-29",
  "2-2-2": "2026-01-29",
  "2-3-1": "2026-01-29",
  "2-4-1": "2026-01-29",
  "2-4-2": "2026-01-29",
  "2-4-3": "2026-01-29",
  "2-4-4": "2026-06-28",
  "2-4-6": "2026-07-08",
  "2-4-7": "2026-06-26",
  "2-4-11": "2026-06-29",
  "2-5-7": "2026-07-02",
  "2-5-8": "2026-06-25",
  "3-1-1": "2026-07-09",
  "3-2-6": "2026-07-04",
  "3-3-1": "2026-06-30",
  "3-3-2": "2026-06-26",
  "3-3-3": "2026-06-30",
  "3-3-7": "2026-07-03",
  "3-3-8": "2026-07-01",
  "4-1-2": "2026-06-25",
  "4-1-3": "2026-06-29",
}
const WCAG_BUILDOUT_DATE = "2026-07-09"
const highValueWcag = new Set([
  "1-4-10", "1-4-11", "1-4-12", "1-4-13", "2-4-6", "2-4-7", "2-4-11",
  "2-5-7", "2-5-8", "3-1-1", "3-2-6", "3-3-1", "3-3-2", "3-3-3", "3-3-7",
  "3-3-8", "4-1-2", "4-1-3", "1-4-4", "1-4-5",
])

/**
 * The real last-modified date for a WCAG criterion page, by slug ("1-3-1").
 * Single source of truth shared by the XML sitemap and the page's JSON-LD, so
 * schema dates can never drift from the sitemap.
 */
export function getWcagPageDate(slug: string): string {
  return wcagPageDates[slug] ?? WCAG_BUILDOUT_DATE
}

/**
 * Last substantive content date for any route in the table, as YYYY-MM-DD.
 * This is the single source for the XML sitemap's lastmod, for schema
 * dateModified on guides and compliance pages, and for the visible "Updated"
 * byline, so the three can never disagree. Returns null for routes that are
 * not in the table (callers should then omit the date rather than invent one).
 */
export function getRouteDate(route: string): string | null {
  const normalized = route === "/" ? "" : route.replace(/\/+$/, "")
  const match = siteRoutes.find((r) => r.route === normalized)
  return match?.lastModified ?? null
}

/** Human-readable form of a route date, e.g. "September 2026". */
export function formatRouteDate(date: string | null, style: "month" | "long" = "month"): string | null {
  if (!date) return null
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString("en-US", {
    timeZone: "UTC",
    year: "numeric",
    month: "long",
    ...(style === "long" ? { day: "numeric" } : {}),
  })
}

const wcagPages: SiteRoute[] = [
  { route: "/wcag", label: "WCAG Success Criteria Hub", group: "WCAG", lastModified: "2026-07-09", priority: 0.94, changeFrequency: "weekly" },
  ...wcagCriteria.map((c) => {
    const slug = wcagSlug(c.number)
    return {
      route: `/wcag/${slug}`,
      label: `${c.number} ${c.title}`,
      group: "WCAG",
      lastModified: wcagPageDates[slug] ?? WCAG_BUILDOUT_DATE,
      priority: highValueWcag.has(slug) ? 0.9 : c.level === "AAA" ? 0.82 : 0.88,
    }
  }),
]

export const siteRoutes: SiteRoute[] = [
  ...cases,
  ...core,
  ...reference,
  ...tools,
  ...research,
  ...compliance,
  ...industries,
  ...guides,
  ...checklists,
  ...learn,
  ...recipeRoutes,
  ...wcag3,
  ...wcagPages,
  ...blog,
  ...services,
  ...legal,
]
