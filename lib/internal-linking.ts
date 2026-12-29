// Smart Internal Linking System for SEO
// Automatically suggests relevant internal links based on content context

import { wcagCriteria } from "./wcag-data"
import { staticBlogPosts } from "./static-blog-posts"
import retiredBlogPosts from "./retired-blog-posts.json"

interface InternalLink {
  url: string
  title: string
  description: string
  type: 'tool' | 'article' | 'resource' | 'checklist' | 'guide'
  keywords: string[]
  priority: number
}

interface ContentMatch {
  link: InternalLink
  relevanceScore: number
  matchedKeywords: string[]
}

// Comprehensive internal link database
const INTERNAL_LINKS: InternalLink[] = [
  {
    url: '/research/ai-agent-readiness',
    title: 'Can an AI Agent Use Your Website?',
    description: 'Measured accessibility-tree view of FTSE 100 and UK council home pages: nameless controls, missing alt, unlabelled fields',
    type: 'resource',
    keywords: ['agent', 'ai', 'accessibility tree', 'accessible name', 'button', 'study', 'ftse', 'council'],
    priority: 9
  },
  {
    url: '/research/government-pdf-accessibility-2026',
    title: 'How Accessible Are US Government PDFs?',
    description: 'PDFs from US states, large cities and counties checked for tags, language, title and readable text ahead of the ADA Title II deadline',
    type: 'resource',
    keywords: ['pdf', 'title ii', 'government', 'state', 'local', 'city', 'county', 'documents', 'tagged pdf', 'pdf/ua', 'study', 'ada'],
    priority: 9
  },
  {
    url: '/research/sebi-digital-accessibility-2026',
    title: "Are India's Brokers and Fund Houses Ready for SEBI's Deadline?",
    description: 'Automated WCAG, keyboard and login checks on 106 SEBI-regulated mutual funds, brokers and market institutions before the January 2027 deadline',
    type: 'resource',
    keywords: ['sebi', 'india', 'rpwd', 'mutual fund', 'broker', 'kyc', 'financial services', 'is 17802', 'gigw', 'study', 'wcag 2.1'],
    priority: 9
  },
  {
    url: '/research/wcag-2-2-eu-retail-2026',
    title: "Are Europe's Online Shops Ready for WCAG 2.2?",
    description: 'EU online retailers tested on target size, focus not obscured and accessible authentication, the WCAG 2.2 criteria EN 301 549 V4.1.1 adds',
    type: 'resource',
    keywords: ['wcag 2.2', 'eaa', 'european accessibility act', 'ecommerce', 'online shop', 'retail', 'target size', 'focus not obscured', 'en 301 549', 'study'],
    priority: 9
  },
  {
    url: '/research/wad-monitoring-2022-2024',
    title: "What Europe's Public-Sector Accessibility Reports Say",
    description: 'Every 2022 to 2024 monitoring report under the EU Web Accessibility Directive compiled: sample sizes, headline results, statements and common failures',
    type: 'resource',
    keywords: ['web accessibility directive', 'wad', 'eu', 'europe', 'public sector', 'monitoring', 'en 301 549', 'accessibility statement', 'government', 'member states'],
    priority: 9
  },
  {
    url: '/research/fortune-100-accessibility-2026',
    title: 'How Accessible Are Fortune 100 Homepages?',
    description: 'axe-core plus manual checks of all 100 Fortune 100 homepages: keyboard traps, alt text, reflow, overlays',
    type: 'resource',
    keywords: ['fortune', 'fortune 100', 'fortune 500', 'corporate', 'homepage', 'study', 'axe', 'overlay', 'keyboard', 'cookie banner'],
    priority: 9
  },
  {
    url: '/research/accessibility-statements-2026',
    title: 'State of Accessibility Statements 2026',
    description: 'How many UK councils and websites of current and former FTSE 100 companies publish a statement, and which mandatory elements are missing',
    type: 'resource',
    keywords: ['accessibility statement', 'psbar', 'eaa', 'compliance', 'public sector', 'gds', 'study'],
    priority: 9
  },
  {
    url: '/research/accessibility-testing-tools-benchmark',
    title: 'Accessibility Testing Tools Benchmark 2026',
    description: 'axe, Lighthouse, HTML_CodeSniffer and IBM Equal Access tested against thirty seeded WCAG defects',
    type: 'resource',
    keywords: ['axe', 'lighthouse', 'pa11y', 'wave', 'ibm equal access', 'automated testing', 'testing tools', 'benchmark', 'false positive'],
    priority: 9
  },
  {
    url: '/research/web-accessibility-statistics',
    title: 'Web Accessibility Statistics 2026',
    description: 'Sourced, dated figures on disability, WCAG failure rates, screen readers, lawsuits, regulation and cost',
    type: 'resource',
    keywords: ['statistics', 'data', 'numbers', 'percent', 'lawsuits', 'disability', 'webaim', 'screen reader', 'research'],
    priority: 10
  },
  {
    url: '/reference/ada-website-case-law',
    title: 'ADA Website Case Law by Circuit',
    description: 'Which federal courts have decided whether the ADA covers websites, and which decisions still bind',
    type: 'resource',
    keywords: ['ada', 'lawsuit', 'circuit', 'court', 'nexus', 'public accommodation', 'case law', 'title iii'],
    priority: 9
  },
  {
    url: '/tools/accessible-name-previewer',
    title: 'Accessible Name Previewer',
    description: 'See what a screen reader or AI agent will call every control in your markup',
    type: 'tool',
    keywords: ['accessible name', 'aria-label', 'screen reader', 'button', 'link', 'label', 'agent', 'name role value'],
    priority: 9
  },
  {
    url: '/tools/readability-checker',
    title: 'Readability Checker',
    description: 'Check reading level and plain language in text or a web page',
    type: 'tool',
    keywords: ['readability', 'reading level', 'plain language', 'flesch', 'wcag 3.1.5', 'passive voice', 'abbreviations', 'content'],
    priority: 8
  },
  {
    url: '/tools/text-over-image-contrast-checker',
    title: 'Text Over Image Contrast Checker',
    description: 'Measure text contrast against every pixel of a photo or gradient background',
    type: 'tool',
    keywords: ['text over image', 'background image', 'hero image', 'overlay', 'gradient', 'contrast', '1.4.3'],
    priority: 8
  },
  {
    url: '/tools/dark-mode-contrast-checker',
    title: 'Dark Mode Contrast Checker',
    description: 'Render a page in light and dark mode, find contrast failures and invisible text that only appear in dark, and check Safari Adaptive Dark Mode readiness',
    type: 'tool',
    keywords: ['dark mode', 'dark theme', 'color-scheme', 'prefers-color-scheme', 'light-dark', 'dark mode contrast', 'safari adaptive dark mode', '1.4.3', '1.4.1'],
    priority: 8
  },
  {
    url: '/tools/website-vision-simulator',
    title: 'Website Vision Simulator',
    description: 'See a page with simulated colour blindness, blur and low contrast sensitivity',
    type: 'tool',
    keywords: ['colour blindness', 'color blindness', 'simulator', 'low vision', 'use of colour', 'deuteranopia', '1.4.1'],
    priority: 8
  },
  {
    url: '/tools/screen-reader-simulator',
    title: 'Screen Reader Simulator',
    description: 'Read what a screen reader would announce on any page, with headings, landmarks, links and controls checked',
    type: 'tool',
    keywords: ['screen reader', 'screen reader simulator', 'accessibility tree', 'headings', 'landmarks', 'link text', 'nvda', 'voiceover', 'browse mode'],
    priority: 9
  },
  {
    url: '/tools/word-powerpoint-accessibility-checker',
    title: 'Word and PowerPoint Accessibility Checker',
    description: 'Check Word and PowerPoint files for alt text, headings, slide titles, tables, links and language, in your browser',
    type: 'tool',
    keywords: ['word accessibility', 'powerpoint accessibility', 'docx', 'pptx', 'office documents', 'slide titles', 'alt text', 'accessible documents'],
    priority: 9
  },
  {
    url: '/tools/alt-text-checker',
    title: 'Alt Text Checker',
    description: 'Check the alt text of every image on a page, with an optional AI review',
    type: 'tool',
    keywords: ['alt text checker', 'alt tag checker', 'missing alt text', 'image accessibility', 'decorative images', 'wcag 1.1.1'],
    priority: 8
  },
  {
    url: '/tools/focus-order-checker',
    title: 'Keyboard Focus Order Checker',
    description: 'Tab through a page to find invisible focus, hidden focus, keyboard traps and small targets',
    type: 'tool',
    keywords: ['focus order', 'tab order', 'keyboard', 'focus visible', 'keyboard trap', 'focus not obscured', 'sticky header', '2.4.7', '2.4.11'],
    priority: 8
  },
  {
    url: '/tools/target-size-checker',
    title: 'Target Size Checker',
    description: 'Measure every link and button on a page against the WCAG 2.5.8 minimum, on a phone or desktop screen',
    type: 'tool',
    keywords: ['target size', 'touch target', 'tap target', '2.5.8', '2.5.5', 'mobile', 'button size', 'spacing'],
    priority: 8
  },
  {
    url: '/tools/accessibility-maturity-assessment',
    title: 'Accessibility Maturity Assessment',
    description: 'Rate your organisation against the W3C Accessibility Maturity Model',
    type: 'tool',
    keywords: ['maturity', 'programme', 'governance', 'procurement', 'training', 'policy', 'organisation', 'w3c'],
    priority: 8
  },
  // Tools
  {
    url: '/tools/accessibility-audit-helper',
    title: 'AI Accessibility Audit Helper',
    description: 'Expert WCAG analysis and accessibility guidance with AI',
    type: 'tool',
    keywords: ['accessibility', 'audit', 'wcag', 'ai', 'analysis', 'compliance', 'helper', 'testing'],
    priority: 10
  },
  {
    url: '/tools/accessibility-statement-checker',
    title: 'Accessibility Statement Checker',
    description: 'Check whether an accessibility statement contains what PSBAR, the EU Web Accessibility Directive, or the EAA requires',
    type: 'tool',
    keywords: ['accessibility statement', 'statement checker', 'psbar', 'eaa', 'compliance', 'enforcement', 'public sector', 'model statement'],
    priority: 9
  },
  {
    url: '/tools/heading-analyzer',
    title: 'Heading Structure Analyzer',
    description: 'Free tool to analyze H1-H6 heading hierarchy for SEO and accessibility',
    type: 'tool',
    keywords: ['heading', 'structure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hierarchy', 'seo', 'semantic html'],
    priority: 9
  },
  {
    url: '/tools/contrast-checker',
    title: 'Color Contrast Checker',
    description: 'WCAG compliant color contrast ratio checker for accessibility',
    type: 'tool',
    // We already appear for these head terms but rank poorly on them, so the
    // tool needs to win the internal link whenever a page mentions contrast.
    keywords: [
      'color', 'contrast', 'ratio', 'wcag', 'accessibility', 'vision', 'colorblind',
      'contrast checker', 'color contrast checker', 'colour contrast checker',
      'wcag contrast checker', 'contrast ratio', 'contrast ratio checker',
      'aa contrast', 'aaa contrast', 'non-text contrast', '4.5:1', '3:1',
      'apca', 'check color contrast', 'accessibility color checker',
    ],
    priority: 9
  },
  {
    url: '/checklists/wcag-2-2',
    title: 'WCAG 2.2 Interactive Checklist',
    description: 'Complete interactive checklist with all 86 WCAG 2.2 success criteria',
    type: 'checklist',
    keywords: ['wcag 2.2', 'checklist', 'success criteria', 'compliance'],
    priority: 10
  },
  // Research Pages
  {
    url: '/research/state-of-accessibility',
    title: 'State of Web Accessibility Report',
    description: 'Annual data-driven research report on web accessibility across the top websites with interactive charts and downloadable data',
    type: 'resource',
    keywords: ['accessibility statistics', 'research', 'web accessibility data', 'audit results', 'accessibility report', 'state of accessibility', 'wcag violations', 'accessibility trends'],
    priority: 10
  },
  {
    url: '/research/accessibility-by-technology',
    title: 'Web Accessibility by Technology Stack',
    description: 'Average detected accessibility errors per home page by CMS, JavaScript framework, library, web framework, and ecommerce platform, measured across one million sites in February 2026',
    type: 'resource',
    keywords: ['most accessible cms', 'cms accessibility', 'wordpress accessibility', 'drupal accessibility', 'squarespace accessibility', 'wix accessibility', 'shopify accessibility', 'magento accessibility', 'accessible javascript framework', 'react accessibility statistics', 'vue accessibility statistics', 'astro accessibility', 'next.js accessibility', 'jquery accessibility', 'bootstrap accessibility', 'carousel accessibility', 'javascript library accessibility', 'platform accessibility comparison', 'accessibility by technology'],
    priority: 9
  },
  {
    url: '/research/accessibility-by-industry',
    title: 'Web Accessibility by Industry',
    description: 'Average detected accessibility errors per home page across 29 industry sectors and 17 languages, showing why regulated sectors such as government and education lead while retail trails',
    type: 'resource',
    keywords: ['accessibility by industry', 'accessibility by sector', 'government website accessibility', 'ecommerce accessibility statistics', 'healthcare website accessibility', 'education website accessibility', 'retail accessibility', 'industry benchmark', 'sector accessibility comparison', 'accessibility statistics by industry', 'wcag compliance by industry'],
    priority: 9
  },
  {
    url: '/research/disability-statistics',
    title: 'US Disability Prevalence',
    description: 'How many adults report a disability, prevalence by type from cognitive to vision, and the 2016 to 2022 trend, from CDC BRFSS data',
    type: 'resource',
    keywords: ['disability statistics', 'how many people have a disability', 'disability prevalence', 'percentage of adults with disabilities', 'cdc disability data', 'cognitive disability statistics', 'vision impairment statistics', 'hearing loss statistics', 'mobility disability', 'disability by type', 'accessibility business case', 'disability demographics'],
    priority: 10
  },
  {
    url: '/research/section-508-assessment',
    title: 'Section 508 Federal Agency Assessment',
    description: 'How United States federal agencies scored on accessibility conformance, policy, acquisition, and testing in the FY2025 governmentwide Section 508 assessment, with all 60 agencies ranked',
    type: 'resource',
    keywords: ['section 508 assessment', 'federal agency accessibility', 'section 508 compliance statistics', 'government accessibility data', 'accessibility conformance index', 'gsa section 508 report', 'federal accessibility scorecard', 'government website accessibility'],
    priority: 9
  },
  {
    url: '/research/screen-reader-survey-2026',
    title: 'Screen Reader Survey 2026: JAWS, NVDA and AI Use',
    description: 'WebAIM Screen Reader User Survey #11 compared with #10: primary screen reader share, JAWS vs NVDA by region, headings navigation, AI for alt text, and PDF barriers',
    type: 'resource',
    keywords: ['screen reader statistics', 'screen reader usage 2026', 'jaws vs nvda', 'webaim screen reader survey', 'screen reader market share', 'most popular screen reader', 'jaws usage', 'nvda usage', 'voiceover usage', 'screen reader users ai', 'screen reader survey 11'],
    priority: 9
  },
  {
    url: '/research/accessibility-salary',
    title: 'Digital Accessibility Salary Report',
    description: 'What digital accessibility professionals earn by country, experience, work location, organisation size, and role, from the WebAIM global salary survey',
    type: 'resource',
    keywords: ['accessibility salary', 'digital accessibility salary', 'a11y salary', 'accessibility specialist salary', 'accessibility jobs', 'accessibility career', 'accessibility consultant rates', 'webaim salary survey', 'accessibility pay'],
    priority: 9
  },
  {
    url: '/research/european-accessibility-act',
    title: 'European Accessibility Act Tracker',
    description: 'Every EAA statutory date quoted from Directive (EU) 2019/882, national transposition measures for all 27 Member States, and the status of enforcement data',
    type: 'resource',
    keywords: ['european accessibility act', 'eaa deadline', 'eaa transposition', 'directive 2019/882', 'eaa enforcement', 'eu accessibility law', '28 june 2025', 'eaa member states', 'eaa compliance date'],
    priority: 9
  },
  {
    url: '/research/accessibility-lawsuits',
    title: 'Accessibility Lawsuit Tracker',
    description: 'Updated statistics on ADA and accessibility lawsuits by year, industry, and jurisdiction with settlement cost data',
    type: 'resource',
    keywords: ['accessibility lawsuits', 'ada lawsuits', 'lawsuit tracker', 'accessibility legal', 'settlement costs', 'lawsuit statistics', 'ada compliance', 'litigation'],
    priority: 10
  },
  // Guides
  {
    url: '/guides/accessible-forms',
    title: 'Accessible Forms Guide',
    description: 'Build forms everyone can complete: labels, required fields, accessible validation and error messages, fieldset grouping, autocomplete, and multi-step patterns mapped to WCAG 2.2 AA',
    type: 'guide',
    keywords: ['accessible forms', 'form accessibility', 'accessible form validation', 'accessible error messages', 'form labels', 'aria-describedby', 'aria-invalid', 'fieldset legend', 'autocomplete', 'required fields', 'error prevention', 'wcag 3.3.1', 'wcag 3.3.2', 'multi-step forms'],
    priority: 9
  },
  {
    url: '/guides/keyboard-accessibility',
    title: 'Complete Keyboard Accessibility Guide',
    description: 'Definitive guide to keyboard accessibility with interactive demos, code examples, and testing checklists',
    type: 'guide',
    keywords: ['keyboard accessibility', 'focus management', 'skip links', 'keyboard navigation', 'tab order', 'roving tabindex', 'keyboard trap', 'focus trapping', 'wcag 2.1.1'],
    priority: 9
  },
  {
    url: '/guides/screen-reader-testing',
    title: 'Screen Reader Testing Guide',
    description: 'Comprehensive guide to testing with NVDA, JAWS, VoiceOver, and TalkBack with command references and testing procedures',
    type: 'guide',
    keywords: ['screen reader testing', 'nvda', 'jaws', 'voiceover', 'talkback', 'assistive technology', 'screen reader commands', 'accessibility testing'],
    priority: 9
  },
  // WCAG 3.0 Pages
  {
    url: '/wcag-3',
    title: 'WCAG 3.0 Guide: W3C Accessibility Guidelines 3.0',
    description: 'Comprehensive guide to WCAG 3.0 with overview, guidelines, comparison, key concepts, and preparation steps',
    type: 'guide',
    keywords: ['wcag 3.0', 'wcag 3', 'w3c accessibility guidelines', 'wcag 3.0 overview', 'accessibility standards', 'next generation wcag'],
    priority: 10
  },
  {
    url: '/wcag-3/guidelines',
    title: 'WCAG 3.0 Guideline Categories Explained',
    description: 'Deep dive into all 12 WCAG 3.0 guideline categories with examples and WCAG 2.x mapping',
    type: 'guide',
    keywords: ['wcag 3.0 guidelines', 'wcag 3 categories', 'wcag 3.0 12 categories', 'guideline categories', 'pour principles'],
    priority: 9
  },
  {
    url: '/wcag-3/comparison',
    title: 'WCAG 3.0 vs WCAG 2.2 Comparison',
    description: 'Side-by-side comparison of WCAG 3.0 and WCAG 2.2 covering conformance, scope, structure, and testing differences',
    type: 'guide',
    keywords: ['wcag 3 vs wcag 2', 'wcag comparison', 'wcag 3.0 differences', 'wcag 2.2 vs 3.0', 'conformance model'],
    priority: 9
  },
  {
    url: '/wcag-3/concepts',
    title: 'WCAG 3.0 Key Concepts and Terminology',
    description: 'Reference guide to WCAG 3.0 terminology: outcomes, methods, assertions, functional needs, and requirements',
    type: 'guide',
    keywords: ['wcag 3.0 concepts', 'wcag 3 terminology', 'outcomes', 'methods', 'assertions', 'functional needs', 'requirements'],
    priority: 8
  },
  {
    url: '/wcag-3/preparation',
    title: 'How to Prepare for WCAG 3.0',
    description: 'Practical action plan for teams and organizations to prepare for WCAG 3.0 transition',
    type: 'guide',
    keywords: ['prepare wcag 3.0', 'wcag 3 preparation', 'wcag 3 transition', 'wcag 3 action plan', 'accessibility roadmap'],
    priority: 8
  },
  // ROI Calculator Tool
  {
    url: '/tools/accessibility-roi-calculator',
    title: 'Accessibility ROI Calculator',
    description: 'Calculate the return on investment for accessibility improvements including lawsuit risk and revenue impact',
    type: 'tool',
    keywords: ['accessibility roi', 'business case accessibility', 'roi calculator', 'accessibility investment', 'cost benefit accessibility', 'lawsuit risk', 'accessibility budget'],
    priority: 8
  },
  // ARIA Roles & Attributes Reference
  {
    url: '/reference/aria',
    title: 'ARIA Roles & Attributes Reference',
    description: 'Interactive WAI-ARIA reference with searchable roles, attributes, live playground, screen reader behavior, and copy-paste patterns',
    type: 'guide',
    keywords: ['aria', 'aria roles', 'aria attributes', 'aria-label', 'aria-labelledby', 'wai-aria', 'cheat sheet', 'reference', 'playground', 'screen reader', 'aria-hidden', 'aria-expanded', 'accessibility tree'],
    priority: 10
  },
  {
    url: '/reference/screen-reader-commands',
    title: 'Screen Reader Commands, Side by Side',
    description: 'The same tasks in NVDA, JAWS, Narrator, VoiceOver and TalkBack, with every command read from the vendor documentation',
    type: 'guide',
    keywords: ['screen reader', 'nvda', 'jaws', 'narrator', 'voiceover', 'talkback', 'keyboard shortcuts', 'commands', 'gestures', 'cheat sheet', 'rotor', 'browse mode', 'screen reader testing'],
    priority: 9
  },
  {
    url: '/research/eaa-penalties',
    title: 'EAA Fines and Penalties by Country',
    description: 'Maximum penalties under each EU state\'s European Accessibility Act law, by enforcement route, with the provision quoted and verification status shown',
    type: 'resource',
    keywords: ['eaa fines', 'eaa penalties', 'eaa fines by country', 'european accessibility act fines', 'eaa enforcement', 'bfsg bussgeld'],
    priority: 9
  },
  {
    url: '/research/wcag-automation-coverage',
    title: 'WCAG 2.2 Criteria: Which Testing Engines Have a Rule',
    description: 'Which WCAG 2.2 success criteria have a rule in axe-core, Lighthouse, WAVE, IBM Equal Access, HTML_CodeSniffer and Alfa',
    type: 'resource',
    keywords: ['automated testing', 'axe', 'lighthouse', 'wave', 'pa11y', 'ibm equal access', 'alfa', 'act rules', 'wcag rules by engine', 'testing tools', 'manual testing'],
    priority: 9
  },
  {
    url: '/research/component-library-accessibility-2026',
    title: 'React Component Libraries: Keyboard and ARIA Checks',
    description: 'The first documentation demo of the dialog, menu, combobox, tabs, accordion and tooltip in eight React component libraries, tested with real key presses in three browsers. No score and no ranking',
    type: 'resource',
    keywords: ['react', 'component library', 'radix', 'base ui', 'react aria', 'mui', 'mantine', 'chakra', 'ark ui', 'headless ui', 'keyboard', 'aria', 'apg', 'dialog', 'menu', 'combobox', 'tabs', 'accordion', 'tooltip', 'study'],
    priority: 9
  },
  {
    url: '/research/accessibility-2026-year-in-review',
    title: 'Accessibility in 2026: Year in Review',
    description: 'What we measured and recorded in 2026: every study restated with its sample, date and method, the law and standards timeline, and the dates set for 2027',
    type: 'resource',
    keywords: ['year in review', '2026', 'annual review', 'research', 'statistics', 'studies', 'timeline', 'deadlines', '2027'],
    priority: 9
  },
  {
    url: '/resources/accessibility-calendar-2027',
    title: 'Accessibility Calendar 2027: Conferences, Days and Deadlines',
    description: 'Accessibility conferences, awareness days, standards meetings and legal deadlines for 2027 in date order, each entry showing where its date comes from, with .ics calendar feeds',
    type: 'resource',
    keywords: ['accessibility calendar 2027', 'accessibility conferences 2027', 'accessibility events', 'accessibility awareness days', 'global accessibility awareness day', 'csun conference', 'axe-con', 'disability awareness days', 'accessibility conference dates', 'ics calendar'],
    priority: 8
  },
  // Accessibility Laws by Jurisdiction
  {
    url: '/research/accessibility-laws',
    title: 'Accessibility Laws by Jurisdiction',
    description: 'Global tracker of accessibility laws comparing WCAG requirements, penalties, and enforcement by jurisdiction',
    type: 'resource',
    keywords: ['accessibility laws', 'ada title ii', 'european accessibility act', 'eaa', 'section 508', 'wcag legal', 'accessibility regulations', 'web accessibility laws', 'accessibility compliance', 'ada deadline', 'unruh act', 'aoda'],
    priority: 10
  },
  // Overlay Detector Tool
  {
    url: '/tools/overlay-detector',
    title: 'Accessibility Overlay Detector',
    description: 'Check if a website uses an accessibility overlay widget and see real WCAG violations the overlay fails to fix',
    type: 'tool',
    keywords: ['overlay', 'widget', 'accessibe', 'userway', 'audioeye', 'equalweb', 'overlay detector', 'overlay detection', 'accessibility widget'],
    priority: 9
  },
  // EAA Scope Checker Tool
  {
    url: '/tools/eaa-scope-checker',
    title: 'EAA Scope Checker',
    description: 'Answer four questions about your customers, sector, and size to see whether the European Accessibility Act likely applies to your business, including the e-commerce net and the microenterprise exemption',
    type: 'tool',
    keywords: ['eaa scope', 'european accessibility act scope', 'does the eaa apply to me', 'eaa applicability', 'eaa checker', 'eaa microenterprise', 'is my website covered by the eaa', 'eaa quiz'],
    priority: 9
  },
  {
    url: '/tools/eaa-disproportionate-burden-assessment',
    title: 'EAA Disproportionate Burden Assessment',
    description: 'Worksheet for a documented disproportionate burden assessment under Article 14 and Annex VI of the European Accessibility Act, with the two ratios, a printable record and an Excel export',
    type: 'tool',
    keywords: ['disproportionate burden', 'eaa disproportionate burden', 'article 14', 'annex vi', 'fundamental alteration', 'eaa exemption', 'eaa assessment', 'eaa microenterprise'],
    priority: 9
  },
  {
    url: '/tools/accessibility-law-finder',
    title: 'Accessibility Law Finder',
    description: 'Answer a few questions about where your organisation is, who it serves and what it offers to see which accessibility laws likely apply, which may apply and why, with the standard, next deadline and enforcement route for each',
    type: 'tool',
    keywords: ['which accessibility laws apply', 'accessibility law finder', 'does the ada apply to me', 'accessibility laws by country', 'law applicability', 'section 508', 'section 504', 'european accessibility act', 'aoda', 'equality act', 'compliance requirements'],
    priority: 9
  },
  {
    url: '/tools/social-media-accessibility-checker',
    title: 'Social Media Accessibility Checker',
    description: 'Check a post for hashtag, emoji, fancy text and alt text problems before you publish',
    type: 'tool',
    keywords: ['social media', 'hashtag', 'emoji', 'alt text', 'image description', 'fancy text', 'unicode', 'captions', 'post', 'camel case'],
    priority: 8
  },
  // PDF Accessibility Checker Tool
  {
    url: '/tools/pdf-accessibility-checker',
    title: 'PDF Accessibility Checker',
    description: 'Upload a PDF to check for WCAG and PDF/UA compliance with AI-powered fix suggestions',
    type: 'tool',
    keywords: ['pdf', 'pdf accessibility', 'document', 'tagged pdf', 'pdf/ua', 'pdf checker', 'pdf remediation', 'pdf structure', 'pdf audit'],
    priority: 9
  },
  // Accessibility Overlays Guide
  {
    url: '/guides/accessibility-overlays',
    title: 'Accessibility Overlays: Why They Fail & What To Do Instead',
    description: 'Expert guide on why accessibility overlays do not work and what alternatives provide real WCAG compliance',
    type: 'guide',
    keywords: ['overlay', 'accessibe', 'userway', 'audioeye', 'widget', 'overlay alternative', 'overlay fail', 'overlay lawsuit', 'accessibility overlay'],
    priority: 8
  },
  // PDF Accessibility Guide
  {
    url: '/guides/pdf-accessibility',
    title: 'How to Make PDFs Accessible: WCAG & PDF/UA Guide',
    description: 'Complete guide to creating accessible PDFs with proper tags, headings, alt text, and reading order',
    type: 'guide',
    keywords: ['pdf', 'accessible pdf', 'tagged pdf', 'pdf/ua', 'pdf wcag', 'pdf remediation', 'document accessibility', 'pdf heading', 'pdf alt text'],
    priority: 8
  },
  // WCAG 2.5.8 Target Size (Minimum)
  {
    url: '/wcag/2-5-8',
    title: 'WCAG 2.5.8 Target Size (Minimum) Guide',
    description: 'Complete guide to the 24×24 CSS pixel tap target rule, all five exceptions, the spacing technique, code examples, and testing methods',
    type: 'guide',
    keywords: ['target size', 'wcag 2.5.8', '24x24 pixels', 'tap target size', 'touch target size', 'minimum target size', 'pointer target', 'mobile accessibility', 'button size', 'clickable area', 'wcag 2.2', 'spacing exception'],
    priority: 9
  },
  // WCAG 4.1.2 Name, Role, Value
  {
    url: '/wcag/4-1-2',
    title: 'WCAG 4.1.2 Name, Role, Value Guide',
    description: 'Complete guide to name, role, state, and value for UI components: accessible name computation, native HTML vs ARIA, code examples, common failures, and testing',
    type: 'guide',
    keywords: ['name role value', 'wcag 4.1.2', 'accessible name', 'aria-label', 'aria-labelledby', 'aria-pressed', 'aria role', 'custom component accessibility', 'accessibility tree', 'screen reader', 'form label', 'programmatically determinable', 'robust accessibility'],
    priority: 9
  },
  // WCAG 3.3.2 Labels or Instructions
  {
    url: '/wcag/3-3-2',
    title: 'WCAG 3.3.2 Labels or Instructions Guide',
    description: 'Complete guide to accessible form labels: the four label association methods, why placeholders fail, required and format hints, code examples, and testing',
    type: 'guide',
    keywords: ['labels or instructions', 'wcag 3.3.2', 'form labels', 'accessible forms', 'label association', 'placeholder not a label', 'aria-label', 'aria-describedby', 'fieldset legend', 'required field', 'form accessibility', 'input label', 'missing form label', 'level a'],
    priority: 9
  },
  // WCAG 3.3.1 Error Identification
  {
    url: '/wcag/3-3-1',
    title: 'WCAG 3.3.1 Error Identification Guide',
    description: 'Complete guide to identifying form errors and describing them in text: aria-invalid, aria-describedby, error summaries, live regions, code examples, and testing',
    type: 'guide',
    keywords: ['error identification', 'wcag 3.3.1', 'accessible form errors', 'form validation accessibility', 'aria-invalid', 'aria-describedby', 'error message accessibility', 'error summary', 'role alert', 'aria-live errors', 'inline validation', 'level a', 'form accessibility'],
    priority: 9
  },
  // WCAG 2.4.7 Focus Visible
  {
    url: '/wcag/2-4-7',
    title: 'WCAG 2.4.7 Focus Visible Guide',
    description: 'Complete guide to visible keyboard focus indicators: why never to remove the outline, :focus-visible, contrast and thickness, forced-colors support, code examples, and testing',
    type: 'guide',
    keywords: ['focus visible', 'wcag 2.4.7', 'keyboard focus indicator', 'focus-visible', 'focus ring', 'outline none', 'visible focus', 'focus styles css', 'keyboard accessibility', 'focus management', 'tab key focus', 'focus indicator contrast', 'level aa', 'wcag 2.2'],
    priority: 9
  },
  // WCAG 4.1.3 Status Messages
  {
    url: '/wcag/4-1-3',
    title: 'WCAG 4.1.3 Status Messages Guide',
    description: 'Complete guide to announcing dynamic changes to screen readers without moving focus: ARIA live regions, role=status vs role=alert, toasts, form errors, result counts, code examples, and testing',
    type: 'guide',
    keywords: ['status messages', 'wcag 4.1.3', 'aria-live', 'role status', 'role alert', 'aria-live polite', 'aria-live assertive', 'live region', 'screen reader announcement', 'toast accessibility', 'form validation accessibility', 'aria-atomic', 'dynamic content', 'level aa', 'wcag 2.1'],
    priority: 9
  },
  // WCAG 1.4.12 Text Spacing
  {
    url: '/wcag/1-4-12',
    title: 'WCAG 1.4.12 Text Spacing Guide',
    description: 'Complete guide to the four text-spacing values users must be able to override (line height 1.5, paragraph spacing 2×, letter spacing 0.12, word spacing 0.16), plus the test bookmarklet, why fixed-height containers clip text, CSS fixes, and testing',
    type: 'guide',
    keywords: ['text spacing', 'wcag 1.4.12', 'line height accessibility', 'letter spacing', 'word spacing', 'paragraph spacing', 'text spacing bookmarklet', 'fixed height clipping', 'line-height 1.5', 'min-height', 'overflow hidden', 'low vision', 'dyslexia', 'readability', 'distinguishable', 'level aa', 'wcag 2.1'],
    priority: 9
  },
  // WCAG 1.4.13 Content on Hover or Focus
  {
    url: '/wcag/1-4-13',
    title: 'WCAG 1.4.13 Content on Hover or Focus Guide',
    description: 'Complete guide to accessible tooltips and hover menus: the Dismissible, Hoverable, and Persistent conditions, why the title attribute fails, aria-describedby, copy-ready code, and testing',
    type: 'guide',
    keywords: ['content on hover or focus', 'wcag 1.4.13', 'accessible tooltip', 'tooltip accessibility', 'dismissible hoverable persistent', 'hover content accessibility', 'popover accessibility', 'hover menu accessibility', 'title attribute accessibility', 'aria-describedby tooltip', 'escape to dismiss', 'magnification accessibility', 'low vision', 'level aa', 'wcag 2.2'],
    priority: 9
  },
  // WCAG 2.4.11 Focus Not Obscured (Minimum)
  {
    url: '/wcag/2-4-11',
    title: 'WCAG 2.4.11 Focus Not Obscured (Minimum) Guide',
    description: 'Complete guide to keeping the keyboard-focused element visible: why sticky headers hide focus, the scroll-padding and scroll-margin fix, code examples, and testing',
    type: 'guide',
    keywords: ['focus not obscured', 'wcag 2.4.11', 'sticky header accessibility', 'scroll-padding', 'scroll-padding-top', 'scroll-margin', 'keyboard focus hidden', 'focus obscured', 'sticky footer', 'cookie banner accessibility', 'focus management', 'focus visible', 'keyboard accessibility', 'level aa', 'wcag 2.2'],
    priority: 9
  },
  // WCAG 2.5.7 Dragging Movements
  {
    url: '/wcag/2-5-7',
    title: 'WCAG 2.5.7 Dragging Movements Guide',
    description: 'Complete guide to providing a single-pointer alternative to every drag action: accessible patterns for sliders, sortable lists, kanban boards and maps, the two exceptions, code examples, and testing',
    type: 'guide',
    keywords: ['dragging movements', 'wcag 2.5.7', 'drag and drop accessibility', 'single pointer alternative', 'accessible drag and drop', 'sortable list accessibility', 'kanban accessibility', 'slider accessibility', 'reorder list accessibility', 'pointer input', 'motor disability', 'touch accessibility', 'level aa', 'wcag 2.2'],
    priority: 9
  },
  // WCAG 3.2.6 Consistent Help
  {
    url: '/wcag/3-2-6',
    title: 'WCAG 3.2.6 Consistent Help Guide',
    description: 'Complete guide to keeping help mechanisms in the same relative order across pages: the four covered help types, contact and chat placement, code examples, common mistakes, and testing',
    type: 'guide',
    keywords: ['consistent help', 'wcag 3.2.6', 'help mechanism accessibility', 'consistent navigation', 'contact information accessibility', 'help link placement', 'chat widget accessibility', 'chatbot accessibility', 'self-help option', 'same relative order', 'cognitive accessibility', 'predictable', 'level a', 'wcag 2.2'],
    priority: 9
  },
  // WCAG Success Criteria Hub
  {
    url: '/wcag',
    title: 'WCAG Success Criteria Guides',
    description: 'In-depth guides to WCAG Level A and AA success criteria with interactive examples, testing methods, and implementation code',
    type: 'guide',
    keywords: ['wcag', 'success criteria', 'wcag 2.2', 'level a', 'level aa', 'wcag guides', 'accessibility guidelines', 'wcag criteria'],
    priority: 9
  },
  // Fashion Nova Settlement Case Study
  {
    url: '/guides/fashion-nova-accessibility-settlement',
    title: 'Fashion Nova: the Proposed $5.15M Accessibility Settlement',
    description: 'Where Alcazar v. Fashion Nova stands: a proposed class settlement the Department of Justice opposed and the court has not approved, and what it means for e-commerce',
    type: 'guide',
    keywords: ['fashion nova settlement', 'accessibility lawsuit', 'web accessibility class action', 'unruh act', 'ecommerce accessibility lawsuit', 'settlement', 'ada website settlement', 'litigation'],
    priority: 8
  },
  {
    url: '/guides/ada-demand-letter',
    title: 'Received an ADA Website Demand Letter? What to Do Next',
    description: 'What an ADA website demand letter means, what to do in the first 72 hours and 30 days, the mistakes that make it worse, and how an audit helps',
    type: 'guide',
    keywords: ['ada demand letter', 'demand letter', 'accessibility lawsuit', 'ada website lawsuit', 'litigation', 'settlement', 'lawsuit risk', 'unruh act', 'ada compliance'],
    priority: 9
  },
  {
    url: '/guides/vpat-request-deadline',
    title: 'Customer Asked for a VPAT by Friday? What to Do',
    description: 'What to send this week when a deal is blocked on a VPAT or accessibility questionnaire, how to fill in an honest ACR, and what to avoid',
    type: 'guide',
    keywords: ['vpat', 'vpat request', 'acr', 'accessibility conformance report', 'procurement', 'accessibility questionnaire', 'hecvat', 'section 508', 'compliance documentation'],
    priority: 8
  },
  {
    url: '/guides/eaa-complaint-notice',
    title: 'Got an EAA Complaint or Regulator Notice? What to Do Next',
    description: 'What to do when a customer, consumer body or national authority raises the European Accessibility Act: first 7 days, who enforces it, penalties and how to respond',
    type: 'guide',
    keywords: ['eaa', 'european accessibility act', 'eaa complaint', 'eaa enforcement', 'eaa penalties', 'market surveillance', 'litigation', 'en 301 549'],
    priority: 8
  },
  {
    url: '/guides/accessibility-rfp-clauses',
    title: 'Accessibility Clauses for a Website Redesign Brief or RFP',
    description: 'Copyable accessibility clauses for a website redesign brief or RFP with US, UK and EU wording, agency questions and acceptance testing',
    type: 'guide',
    keywords: ['procurement', 'rfp', 'accessibility contract', 'contract clauses', 'redesign', 'wcag 2.2', 'acceptance testing', 'en 301 549', 'agency'],
    priority: 8
  },
  {
    url: '/guides/accessibility-audit-report',
    title: 'What a Good Accessibility Audit Report Contains',
    description: 'Every part of an accessibility audit report and whether you need it: scope, sample, method, findings, severity, retests, and the signs of a scan sold as an audit',
    type: 'guide',
    keywords: ['accessibility audit report', 'audit report', 'audit findings', 'severity', 'wcag-em', 'sample', 'retest', 'vpat', 'acr', 'accessibility audit'],
    priority: 8
  },
  {
    url: '/guides/what-to-expect-accessibility-audit',
    title: 'What to Expect From an Accessibility Audit',
    description: 'An accessibility audit from first call to retest: scoping, access, testing, timelines, fixing order, what you can skip and red flags before hiring an auditor',
    type: 'guide',
    keywords: ['accessibility audit process', 'accessibility audit', 'audit scope', 'retest', 'remediation', 'hiring an auditor', 'audit timeline', 'wcag-em', 'red flags'],
    priority: 8
  },
  {
    url: '/guides/fix-brand-colors-wcag',
    title: 'Brand Colours That Fail WCAG: Fix Them Without a Rebrand',
    description: 'Keep the brand colour and change where it goes: dark text, ink shades, tints, 3:1 rules, dark mode variants and usage rules with worked contrast ratios',
    type: 'guide',
    keywords: ['brand colours', 'brand colors', 'color contrast', 'colour contrast', 'contrast', '1.4.3', '1.4.11', 'palette', 'design system'],
    priority: 8
  },
  // ADA Website Lawsuit Cost Guide
  {
    url: '/guides/ada-website-lawsuit-cost',
    title: 'How Much Does an ADA Website Lawsuit Cost?',
    description: 'Data-backed breakdown of web accessibility lawsuit costs in 2026: demand letters, settlements, judgments, class actions, and defense fees',
    type: 'guide',
    keywords: ['ada website lawsuit cost', 'accessibility lawsuit', 'settlement cost', 'settlement costs', 'lawsuit defense cost', 'ada compliance', 'litigation', 'roi', 'lawsuit risk'],
    priority: 8
  },
  {
    url: '/guides/accessibility-audit-cost',
    title: 'Web Accessibility Audit Cost (UK & Ireland)',
    description: 'What accessibility audits actually cost and why prices vary: attributed market ranges, the structural factors that drive quotes (templates, flows, depth, platforms, deliverables), why automated-only scans are a different product, and the UK and Ireland legal drivers from the Equality Act to EAA criminal penalties',
    type: 'guide',
    keywords: ['accessibility audit cost', 'web accessibility audit cost uk', 'wcag audit cost', 'how much does an accessibility audit cost', 'accessibility audit pricing', 'audit cost ireland', 'accessibility audit quote'],
    priority: 9
  },
  {
    url: '/guides/how-to-write-an-accessibility-statement',
    title: 'How to Write an Accessibility Statement',
    description: 'The three statement regimes kept straight: the mandatory PSBAR model format for UK public bodies, the EU Web Accessibility Directive model in Implementing Decision 2018/1523, and the EAA Annex V information duty for private companies that has no template. Plus what every good statement contains, the mistakes that create risk, and the free generator',
    type: 'guide',
    keywords: ['accessibility statement', 'how to write an accessibility statement', 'accessibility statement template', 'accessibility statement example', 'psbar statement', 'eaa accessibility statement', 'wcag statement', 'accessibility statement generator'],
    priority: 9
  },
  {
    url: '/guides/vpat-accessibility-conformance-report',
    title: 'VPAT & Accessibility Conformance Report Guide',
    description: 'VPAT and ACR demystified: the template versus the report, the four editions (508, EU, WCAG, INT) and who asks for each, how to read an ACR before buying, how to produce one that survives scrutiny with testing behind it, and why EAA-era European buyers ask for the EN 301 549 edition',
    type: 'guide',
    keywords: ['vpat', 'accessibility conformance report', 'acr', 'vpat template', 'how to create a vpat', 'vpat 508', 'vpat en 301 549', 'read a vpat', 'vpat guide', 'section 508 procurement'],
    priority: 9
  },
  {
    url: '/guides/accessibility-overlays-eu-uk-law',
    title: 'Do Accessibility Overlays Meet the EAA and UK Law?',
    description: 'The legal answer on overlays in Europe: why an overlay widget does not change WCAG conformance of the delivered page, what the EDF and European Commission say, the obligation-of-result principle from the Caen ruling, the Equality Act anticipatory duty, and the litigation data showing roughly 20% of sued companies ran an overlay',
    type: 'guide',
    keywords: ['accessibility overlay eaa', 'overlay european accessibility act', 'overlay legal compliance', 'overlay equality act', 'accessibe eaa', 'userway eaa', 'overlay lawsuit europe', 'accessibility widget legal'],
    priority: 8
  },
  // AI-Driven Accessibility Lawsuits
  {
    url: '/guides/ai-accessibility-lawsuits',
    title: 'How AI Is Fueling ADA Website Lawsuits in 2026',
    description: 'How generative AI and automated scanners collapsed the cost of filing a web accessibility lawsuit: the pro se surge, repeat defendants, and how to protect your site',
    type: 'guide',
    keywords: ['ai accessibility lawsuits', 'accessibility lawsuit', 'pro se', 'automated scanner', 'ada lawsuits', 'litigation', '2026 accessibility litigation', 'ada compliance', 'generative ai'],
    priority: 8
  }
]

// The rest of the database is generated from the site's data modules so new
// content is linkable without hand-maintaining this file.

const curatedUrls = new Set(INTERNAL_LINKS.map((l) => l.url))

// Every WCAG criterion page (skipping ones with richer curated entries above)
const wcagCriterionLinks: InternalLink[] = wcagCriteria
  .filter((c) => !curatedUrls.has(`/wcag/${c.number.replace(/\./g, "-")}`))
  .map((c) => ({
    url: `/wcag/${c.number.replace(/\./g, "-")}`,
    title: `WCAG ${c.number} ${c.title} Guide`,
    description: c.description,
    type: "guide" as const,
    keywords: [
      `wcag ${c.number}`,
      c.title.toLowerCase(),
      `level ${c.level.toLowerCase()}`,
      c.guideline.toLowerCase().replace(/^[\d.]+ /, ""),
      "wcag 2.2",
      "success criteria",
    ],
    priority: 7,
  }))

// Retired posts redirect to a stronger page (lib/retired-blog-posts.json, which
// also drives the redirects, the sitemap and the blog index). Reading the same
// file here means a post retired later stops being suggested with no edit to
// this module.
const retiredBlogSlugs = new Set(Object.keys(retiredBlogPosts.redirects))

// Static blog posts (Sanity posts are surfaced via their own related-posts UI)
const blogLinks: InternalLink[] = staticBlogPosts
  .filter((p) => !retiredBlogSlugs.has(p.slug))
  .map((p) => ({
    url: `/blog/${p.slug}`,
    title: p.title,
    description: p.excerpt,
    type: "article" as const,
    // De-duplicated after trimming punctuation: a category that repeats a
    // title word ("Testing", or "tools:" beside "tools") used to score twice.
    keywords: Array.from(
      new Set(
        [...p.title.toLowerCase().split(" "), p.category.toLowerCase()]
          .map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
          .filter((w) => w.length > 3),
      ),
    ),
    priority: 6,
  }))

// Legacy posts that are still published but cover, more thinly, the subject of
// a newer page. The newer page never suggests the post it replaced; every other
// page is unaffected. Key: the post's URL. Value: the page that supersedes it.
// To drop a post from related links everywhere, retire it in
// lib/retired-blog-posts.json instead.
const SUPERSEDED_BY: Record<string, string> = {
  "/blog/accessibility-testing-tools": "/research/accessibility-testing-tools-benchmark",
}

const MORE_LINKS: InternalLink[] = [
  // Learn section
  { url: "/learn", title: "Accessible Component Patterns", description: "Interactive tutorials for building accessible UI components with live demos and code", type: "resource", keywords: ["component patterns", "accessible components", "ui patterns", "tutorials", "learn accessibility"], priority: 8 },
  { url: "/learn/table", title: "Accessible Data Table Pattern", description: "Build accessible data tables with semantic markup, sorting, and responsive behavior", type: "resource", keywords: ["accessible table", "data table", "table accessibility", "aria-sort", "semantic table"], priority: 7 },
  { url: "/learn/modals", title: "Accessible Modal Dialog Pattern", description: "Build accessible modal dialogs with focus trapping and keyboard controls", type: "resource", keywords: ["accessible modal", "dialog", "focus trap", "modal accessibility", "keyboard modal"], priority: 7 },
  { url: "/learn/carousels", title: "Accessible Carousel Pattern", description: "Build accessible carousels with keyboard navigation and reduced-motion support", type: "resource", keywords: ["accessible carousel", "slider accessibility", "carousel pattern", "reduced motion"], priority: 7 },
  { url: "/learn/pagination", title: "Accessible Pagination Pattern", description: "Accessible pagination, infinite scroll, and load-more patterns", type: "resource", keywords: ["accessible pagination", "infinite scroll accessibility", "pagination pattern"], priority: 7 },
  { url: "/learn/search", title: "Accessible Search Pattern", description: "Accessible search with ARIA combobox, announcements, and loading states", type: "resource", keywords: ["accessible search", "combobox", "autocomplete accessibility", "search pattern"], priority: 7 },
  { url: "/recipes", title: "Accessibility Recipes", description: "Small, tested accessibility techniques, each with a live demo, copy-ready code and the cases it does not cover", type: "resource", keywords: ["accessibility recipes", "accessibility techniques", "accessible css", "code examples", "live demos"], priority: 7 },
  { url: "/recipes/two-tone-focus-ring", title: "The Two-Tone Focus Ring", description: "A two-band focus indicator that keeps at least 3:1 contrast on any solid background, with a live lab, the 9:1 pair rule and five failure cases", type: "guide", keywords: ["focus indicator", "focus ring", "focus visible", "focus appearance", "two-tone focus", "two color focus indicator", "non-text contrast", "outline", "box-shadow", "forced colors", "focus-visible"], priority: 8 },
  { url: "/recipes/invisible-hit-area", title: "The Invisible Hit Area", description: "Grow a small icon button's target to 24px or 44px with one transparent pseudo-element, with a target inspector, a tap test, the spacing exception and where the trick backfires", type: "guide", keywords: ["target size", "touch target", "tap target", "hit area", "click area", "icon button", "2.5.8", "2.5.5", "spacing exception", "pointer target"], priority: 8 },
  { url: "/recipes/text-spacing-survivor", title: "The Text-Spacing Survivor", description: "Fixed-size boxes clip or cover text when readers widen line, letter and word spacing; a live lab applies WCAG 1.4.12's values, measures what is lost, and shows the min-height and em padding fix plus the cases it does not cover", type: "guide", keywords: ["text spacing", "1.4.12", "line height", "letter spacing", "word spacing", "clipped text", "overflow hidden", "min-height", "f104", "text spacing bookmarklet"], priority: 8 },
  { url: "/recipes/status-message-that-arrives", title: "The Announcement That Arrives", description: "Make status messages like Added to basket reach screen reader users: an empty role=status region present from the start, a clear-then-write announce function, debounced updates, and six ways announcements still get lost", type: "guide", keywords: ["status messages", "4.1.3", "aria-live", "role status", "live region", "screen reader announcement", "aria-atomic", "announce", "toast accessibility", "role alert"], priority: 8 },
  // Compliance pages
  { url: "/compliance", title: "Accessibility Compliance & Laws Hub", description: "ADA, EAA, Section 508, EN 301 549, and state accessibility law guides", type: "resource", keywords: ["compliance", "accessibility laws", "legal requirements", "regulations"], priority: 8 },
  { url: "/compliance/ada", title: "ADA Website Compliance Guide", description: "ADA digital accessibility requirements, Title II and III, deadlines, and lawsuit risk", type: "guide", keywords: ["ada compliance", "ada website", "title ii", "title iii", "ada requirements", "doj rule"], priority: 9 },
  { url: "/compliance/eaa", title: "European Accessibility Act (EAA) Guide", description: "EAA compliance requirements, deadlines, scope, and how it relates to EN 301 549 and WCAG", type: "guide", keywords: ["eaa", "european accessibility act", "eu accessibility", "eaa compliance", "eaa deadline"], priority: 9 },
  { url: "/compliance/title-ii", title: "ADA Title II Web Accessibility Hub", description: "Title II deadline checker for state and local governments, rule status tracker, exceptions, and a free in-browser PDF check", type: "tool", keywords: ["title ii", "ada title ii", "state and local government", "public entity", "title ii deadline", "special district", "pdf accessibility", "wcag 2.1 aa", "section 504"], priority: 9 },
  { url: "/compliance/section-508", title: "Section 508 Compliance Guide", description: "Section 508 requirements for federal agencies and vendors, VPATs, and WCAG mapping", type: "guide", keywords: ["section 508", "508 compliance", "vpat", "federal accessibility", "government procurement"], priority: 8 },
  { url: "/compliance/en-301-549", title: "EN 301 549 Standard Guide", description: "The EU ICT accessibility standard explained: structure, WCAG relationship, and who needs it", type: "guide", keywords: ["en 301 549", "eu standard", "ict accessibility", "harmonized standard"], priority: 8 },
  { url: "/compliance/en-301-549-v4", title: "EN 301 549 V4.1.1 Clause by Clause", description: "What changed from v3.2.1 to v4.1.1: the six WCAG 2.2 criteria now required, the user-preferences rework, the clause 6 total conversation and RTT rewrite, Annex ZB and the A.2 conformance tables, document and software changes, a migration list, and where the Official Journal citation stands", type: "guide", keywords: ["en 301 549 v4", "en 301 549 v4.1.1", "en 301 549 wcag 2.2", "en 301 549 2026", "total conversation", "annex zb", "en 301 549 changes"], priority: 9 },
  { url: "/compliance/california", title: "California Website Accessibility & Unruh Act", description: "California web accessibility law: the Unruh Act, statutory damages, and lawsuit trends", type: "guide", keywords: ["california accessibility", "unruh act", "california ada", "unruh damages"], priority: 8 },
  { url: "/compliance/uk", title: "UK Website Accessibility Law: Equality Act & PSBAR", description: "How UK law reaches websites: the Equality Act 2010 anticipatory reasonable-adjustments duty, PSBAR and its mandatory accessibility statements, GDS monitoring against WCAG 2.2 AA, the new statutory Services Code of Practice in force August 2026, and how the European Accessibility Act catches UK businesses selling into the EU", type: "guide", keywords: ["uk website accessibility law", "equality act website", "equality act 2010 web accessibility", "psbar", "public sector bodies accessibility regulations", "reasonable adjustments website", "uk web accessibility requirements", "wcag uk law", "accessibility law uk", "gds accessibility monitoring"], priority: 9 },
  { url: "/compliance/eaa-ireland", title: "EAA Compliance in Ireland: S.I. 636/2023", description: "The European Accessibility Act as Irish law: S.I. No. 636/2023, the six sectoral regulators from the CCPC to the Central Bank, criminal penalties up to EUR 60,000 and 18 months imprisonment with personal officer liability, the microenterprise exemption, the 2030 transitional misconception, and the EN 301 549 route to conformity", type: "guide", keywords: ["european accessibility act ireland", "eaa ireland", "si 636 2023", "irish accessibility regulations", "ccpc accessibility", "irish website accessibility law", "eaa compliance ireland", "accessibility law ireland", "eaa criminal penalties"], priority: 9 },
  { url: "/compliance/india", title: "India Web Accessibility Law: RPwD Act and IS 17802", description: "India's digital accessibility regime: RPwD Act 2016 sections 40 to 46 and 89, rule 15's IS 17802 mandate in force since May 2023, the Supreme Court's 2024 Rajive Raturi ruling that held rule 15 recommendatory and ultra vires, and the draft 2026 rules with turnover-based deadlines, mandatory public machine-readable Accessibility Conformance Reports, grievance officers and licence sanctions, plus GIGW 3.0 for government websites", type: "guide", keywords: ["india web accessibility law", "rpwd act website accessibility", "is 17802", "rights of persons with disabilities amendment rules 2026", "accessibility conformance report india", "digital accessibility india", "gigw 3.0", "rajive raturi", "en 301 549 india", "accessibility law india", "wcag india"], priority: 9 },
  { url: "/compliance/canada", title: "Canada Web Accessibility Law: ACA, 2025 Rules and AODA", description: "The Accessible Canada Act and the SOR/2025-255 digital rules: who must make web pages, apps and documents accessible by 5 December 2027 and 5 December 2028, CAN/ASC-EN 301 549 (WCAG 2.1 AA), penalty tiers, the withdrawn Treasury Board web standard, Ontario's AODA, Manitoba and Quebec", type: "guide", keywords: ["canada web accessibility law", "accessible canada act", "accessible canada regulations", "sor/2025-255", "can/asc-en 301 549", "aoda website requirements", "ontario accessibility law", "manitoba accessibility", "sgqri 008", "jodhan", "wcag canada"], priority: 9 },
  { url: "/compliance/australia", title: "Australia Web Accessibility Law: DDA 1992 and AHRC Guidance", description: "How Australian law reaches websites and apps: section 24 of the Disability Discrimination Act 1992, unjustifiable hardship, complaints to the Australian Human Rights Commission and the federal courts, the Commission's 2025 guidelines recommending WCAG 2.2 AA without binding force, the transport standards' WCAG 2.1 AA rule, the Digital Experience Policy for federal services, AS EN 301 549 in procurement, state government policies and the review of the Act", type: "guide", keywords: ["australia web accessibility law", "disability discrimination act website", "dda section 24", "ahrc digital accessibility guidelines", "wcag australia", "digital experience policy", "digital inclusion standard", "as en 301 549", "unjustifiable hardship", "maguire v socog", "disability standards for accessible public transport", "accessibility law australia"], priority: 9 },
  { url: "/compliance/ai", title: "AI Accessibility Law: EU AI Act, Colorado and California", description: "Every law requiring accessible AI notices, labels and chatbot disclosures: EU AI Act Article 50(5) and 16(l), the Commission's Article 50 guidelines and Code of Practice, Colorado's WCAG 2.2 draft rule, California ADMT notices, AI hiring accommodation rules, and a checklist for accessible AI interfaces", type: "guide", keywords: ["ai accessibility law", "eu ai act accessibility", "article 50 accessibility", "article 16(l)", "accessible ai disclosure", "accessible chatbot", "colorado ai rules wcag 2.2", "california admt notice", "code of practice ai-generated content", "can-asc-6.2", "ai hiring reasonable accommodation"], priority: 9 },
  { url: "/compliance/deadlines", title: "Accessibility Compliance Deadlines Calendar 2026 to 2030", description: "Every dated digital accessibility deadline from 2026 to 2030 across the US, EU, UK, Ireland and Canada, each with a primary source and status, downloadable as .ics calendar files", type: "resource", keywords: ["accessibility compliance deadlines", "accessibility deadlines calendar", "ada title ii deadline", "section 504 deadline", "eaa deadlines", "en 301 549 official journal", "accessible canada regulations deadline", "aoda compliance report", "ics calendar"], priority: 9 },
  { url: "/brand-color-kit", title: "Brand Color Kit", description: "Enter your brand colors and get a PDF guide to the pairs that pass WCAG contrast for text, buttons and charts, plus Figma variables and slide files. Paid, one payment", type: "tool", keywords: ["brand colors", "brand color guide", "accessible brand colors", "color palette", "color contrast", "figma variables", "chart colors", "dark mode"], priority: 7 },
  { url: "/templates/wcag-audit-workbook", title: "WCAG Audit Workbook (Excel and Google Sheets)", description: "A paid WCAG 2.2 and 2.1 audit workbook: test steps for every success criterion, a results grid by page, one issue log, suggested ACR conformance levels in ITI's terms, and draft remarks", type: "resource", keywords: ["wcag audit template", "wcag 2.2 audit template", "accessibility audit spreadsheet", "wcag checklist excel", "acr template", "accessibility conformance report", "wcag-em", "audit workbook"], priority: 7 },
  { url: "/templates/title-ii-compliance-kit", title: "ADA Title II Web Accessibility Compliance Kit", description: "Paid Word templates and a planning workbook for the DOJ Title II web and mobile app rule: policy, accessibility statement, ADA notice, grievance procedure, procurement clauses, vendor letters and the 35.204 statement", type: "resource", keywords: ["ada title ii", "title ii web rule", "accessibility policy template", "accessibility statement template", "state and local government accessibility", "28 cfr 35.200", "procurement accessibility clause", "wcag 2.1 aa"], priority: 7 },
  { url: "/courses/cpacc-crash-course", title: "CPACC Crash Course (online course and practice exams)", description: "An independent, paid online course for the IAAP CPACC exam: chapters mapped to the Body of Knowledge, 506 original practice questions with explanations, full practice exams under exam conditions, flashcards, and what has changed since the Body of Knowledge was written", type: "resource", keywords: ["cpacc", "cpacc study guide", "cpacc practice exam", "cpacc practice questions", "iaap certification", "cpacc exam prep", "accessibility certification", "body of knowledge"], priority: 7 },
  { url: "/courses/was-crash-course", title: "WAS Crash Course (online course and practice exams)", description: "An independent, paid online course for the IAAP WAS exam: every WCAG 2.2 success criterion, ARIA patterns, testing with assistive technologies, remediation and procurement, 639 original practice questions with code, full practice exams under exam conditions and flashcards", type: "resource", keywords: ["was", "web accessibility specialist", "was exam prep", "was practice questions", "iaap was", "wcag 2.2", "aria", "accessibility certification"], priority: 7 },
  { url: "/courses/cpacc-crash-course/practice-test", title: "Free CPACC Practice Test", description: "25 original CPACC practice questions in 30 minutes, with a score for each domain and every answer explained. No account needed", type: "resource", keywords: ["cpacc practice test", "cpacc practice questions", "cpacc sample questions", "cpacc exam questions", "cpacc mock exam", "iaap certification"], priority: 8 },
  { url: "/courses/was-crash-course/practice-test", title: "Free WAS Practice Test", description: "25 original practice questions for the IAAP Web Accessibility Specialist exam, some with code, with a score for each domain and every answer explained", type: "resource", keywords: ["was practice test", "was practice questions", "web accessibility specialist", "was exam questions", "iaap was", "accessibility certification"], priority: 8 },
  { url: "/guides/cpacc-certification", title: "CPACC Certification: Cost, 2027 Dates, Requirements", description: "What the IAAP CPACC exam costs, every 2027 exam session with its deadlines, who can apply, the passing score, retakes and whether it is worth it", type: "guide", keywords: ["cpacc", "cpacc certification", "cpacc cost", "cpacc exam dates", "cpacc requirements", "iaap certification", "accessibility career"], priority: 8 },
  { url: "/guides/was-certification", title: "WAS Certification: Cost, 2027 Dates, Requirements", description: "The IAAP Web Accessibility Specialist exam: the experience rule, fees, every 2027 exam session, format, scoring and retakes", type: "guide", keywords: ["was certification", "web accessibility specialist", "iaap was", "was exam", "accessibility certification", "accessibility career"], priority: 8 },
  { url: "/guides/cpacc-vs-was", title: "CPACC vs WAS: Which to Take First", description: "The two IAAP certifications compared by content, experience, cost and job, and how holding both becomes the CPWA", type: "guide", keywords: ["cpacc vs was", "cpwa", "iaap certification", "accessibility certification", "accessibility career"], priority: 7 },
  { url: "/guides/cpacc-study-guide", title: "CPACC Study Guide", description: "What each CPACC domain asks of you, the points people mix up and a six-week study plan", type: "guide", keywords: ["cpacc study guide", "cpacc study plan", "cpacc body of knowledge", "cpacc exam preparation", "disability models", "universal design"], priority: 8 },
  { url: "/guides/was-study-guide", title: "WAS Study Guide", description: "What each WAS domain asks of you, six hands-on exercises and an eight-week study plan", type: "guide", keywords: ["was study guide", "was body of knowledge", "was exam preparation", "web accessibility specialist", "accessibility testing"], priority: 8 },
  { url: "/courses/accessible-design", title: "Accessible Design for Designers (online course)", description: "A paid online course for UI and UX designers: color and contrast, typography, reflow, focus indicators, target size, keyboard and focus order, motion, components, forms, data visualization and design annotations, with interactive tools and practice questions mapped to WCAG 2.2 AA", type: "resource", keywords: ["accessible design course", "accessibility for designers", "inclusive design", "wcag for designers", "color contrast", "focus indicators", "target size", "design annotations", "accessible forms"], priority: 7 },
  { url: "/resources/wcag-data", title: "WCAG 2.2 Data Download (CSV, Excel, JSON)", description: "All WCAG 2.2 success criteria as CSV, Excel and JSON with the W3C's verbatim text, levels, guidelines and Understanding links, rebuilt from the W3C's own data", type: "resource", keywords: ["wcag 2.2 json", "wcag 2.2 csv", "wcag success criteria list", "wcag data download", "wcag dataset", "wcag 2.2 spreadsheet", "wcag json export"], priority: 8 },
  { url: "/compliance/new-york", title: "New York Website Accessibility Laws", description: "New York web accessibility litigation landscape and state/city human rights laws", type: "guide", keywords: ["new york accessibility", "ny ada lawsuits", "nyshrl", "nychrl"], priority: 8 },
  // Industries
  { url: "/industries", title: "Accessibility by Industry", description: "Industry-specific accessibility compliance guides", type: "resource", keywords: ["industry accessibility", "sector compliance"], priority: 7 },
  { url: "/industries/ecommerce", title: "E-commerce Accessibility Guide", description: "WCAG and ADA compliance for online stores: product images, checkout, and lawsuit risk", type: "guide", keywords: ["ecommerce accessibility", "online store", "retail accessibility", "checkout accessibility", "shopify accessibility"], priority: 8 },
  { url: "/industries/healthcare", title: "Healthcare Website Accessibility Guide", description: "Accessibility compliance for healthcare: ADA, Section 1557, patient portals, telehealth", type: "guide", keywords: ["healthcare accessibility", "patient portal", "telehealth accessibility", "section 1557", "hospital website"], priority: 8 },
  { url: "/industries/finance", title: "Banking & Financial Services Accessibility", description: "Accessibility for banks, insurers, and fintechs: EAA consumer banking obligations enforced by the Central Bank of Ireland with criminal penalties, the FCA Consumer Duty and Equality Act in the UK, ADA exposure in the US, and the WCAG failures that block customers most, from 3.3.8 authentication to untagged PDF statements and session timeouts", type: "guide", keywords: ["banking accessibility", "financial services accessibility", "accessible banking website", "fintech accessibility", "eaa banking", "bank wcag compliance", "insurance website accessibility", "accessible online banking", "fca consumer duty accessibility"], priority: 8 },
  { url: "/industries/education", title: "Education & EdTech Accessibility Guide", description: "Accessibility for schools and universities: Title II deadlines, Section 504, LMS content", type: "guide", keywords: ["education accessibility", "university accessibility", "edtech", "lms accessibility", "school website"], priority: 8 },
  { url: "/industries/government", title: "Government Web Accessibility Guide", description: "Section 508 and DOJ Title II requirements for government websites", type: "guide", keywords: ["government accessibility", "public sector", "title ii", "508 government", "municipal website"], priority: 8 },
  // Glossary + version/comparison guides
  { url: "/glossary", title: "Web Accessibility Glossary", description: "Plain-language definitions of web accessibility terms", type: "resource", keywords: ["glossary", "definitions", "terminology", "what is", "accessibility terms"], priority: 7 },
  { url: "/guides/wcag-2-1-vs-2-2", title: "WCAG 2.1 vs 2.2: What Changed", description: "The 9 new success criteria, the removal of 4.1.1, and how to migrate to WCAG 2.2", type: "guide", keywords: ["wcag 2.1 vs 2.2", "wcag differences", "new wcag criteria", "wcag migration", "wcag 2.2 changes"], priority: 9 },
  { url: "/guides/wcag-2-2-aa-requirements", title: "WCAG 2.2 Level AA Requirements", description: "Complete list of every Level A and AA requirement for WCAG 2.2 conformance", type: "guide", keywords: ["wcag 2.2 aa", "aa requirements", "level aa checklist", "wcag conformance", "legal standard"], priority: 9 },
  { url: "/guides/react-accessibility", title: "React Accessibility Guide", description: "Semantic JSX, focus management, accessible modals, ARIA in JSX, live regions, forms with useId, and testing with jest-axe", type: "guide", keywords: ["react accessibility", "react a11y", "accessible react components", "react aria", "react focus management", "eslint-plugin-jsx-a11y", "jest-axe", "next.js accessibility"], priority: 9 },
  { url: "/guides/angular-accessibility", title: "Angular Accessibility Guide", description: "Semantic templates, ARIA binding with [attr.aria-*], focus on router navigation, dialogs with cdkTrapFocus, LiveAnnouncer, accessible reactive forms, and testing with @angular-eslint and jasmine-axe", type: "guide", keywords: ["angular accessibility", "angular a11y", "accessible angular components", "angular aria", "angular cdk a11y", "attr.aria-label", "angular focus management", "angular router focus", "liveannouncer", "cdktrapfocus", "angular reactive forms accessibility", "angular-eslint", "jasmine-axe", "wcag angular"], priority: 9 },
  { url: "/guides/vue-accessibility", title: "Vue Accessibility Guide", description: "Semantic templates, reactive :aria-* binding, focus on Vue Router navigation, dialogs with Teleport and focus traps, live regions with v-show, the inheritAttrs/$attrs fallthrough fix, accessible forms, and testing with eslint-plugin-vuejs-accessibility and vitest-axe", type: "guide", keywords: ["vue accessibility", "vue a11y", "vue 3 accessibility", "accessible vue components", "vue aria", "vue aria binding", "vue focus management", "vue router focus", "vue teleport dialog", "vue live region", "attribute fallthrough", "inheritattrs", "vue $attrs", "eslint-plugin-vuejs-accessibility", "vitest-axe", "wcag vue", "nuxt accessibility"], priority: 9 },
  { url: "/guides/svelte-accessibility", title: "Svelte Accessibility Guide", description: "Semantic markup, the Svelte compiler's built-in a11y warnings, reactive ARIA with runes, focus traps packaged as use: actions, SvelteKit route announcements and focus management, live regions that announce, accessible forms with bind:value, and testing with svelte-check and vitest-axe", type: "guide", keywords: ["svelte accessibility", "sveltekit accessibility", "svelte a11y", "svelte 5 accessibility", "accessible svelte components", "svelte aria", "svelte compiler a11y warnings", "svelte focus management", "sveltekit router focus", "sveltekit route announcements", "svelte use action focus trap", "svelte live region", "svelte accessible forms", "eslint-plugin-svelte", "svelte-check", "wcag svelte"], priority: 9 },
  { url: "/guides/mobile-accessibility", title: "Mobile Accessibility Guide", description: "Touch target sizing, pointer gestures and cancellation, orientation and text scaling, native iOS accessibility (UIKit and SwiftUI), native Android accessibility (View and Jetpack Compose), mobile web, and VoiceOver and TalkBack testing, mapped to WCAG 2.2 AA and WCAG2ICT", type: "guide", keywords: ["mobile accessibility", "mobile app accessibility", "ios accessibility", "android accessibility", "accessible mobile app", "swiftui accessibility", "uikit accessibility", "jetpack compose accessibility", "touch target size", "mobile wcag", "wcag2ict", "voiceover accessibility", "talkback accessibility", "dynamic type", "pointer gestures", "mobile web accessibility", "accessible touch targets", "wcag mobile"], priority: 9 },
  { url: "/guides/accessible-ai-chat", title: "Accessible AI Chat Interfaces Guide", description: "Build accessible AI chat and chatbot interfaces: announce streaming responses without flooding the screen reader, structure the message log with role=log, keep focus in the composer, make Send, Stop, and per-message actions keyboard-operable, and render AI output as semantic HTML, mapped to WCAG 2.2 with React", type: "guide", keywords: ["accessible ai chat", "accessible chatbot", "conversational ui accessibility", "ai chat accessibility", "chatbot accessibility", "streaming response accessibility", "aria-live chat", "role log chat", "accessible chat interface", "screen reader chatbot", "accessible ai assistant", "ai chat wcag", "live region streaming", "accessible llm interface", "chat focus management", "accessible conversational ai", "wcag 4.1.3", "status messages"], priority: 9 },
  { url: "/guides/how-to-write-alt-text", title: "How to Write Alt Text: Examples and Best Practices", description: "Write alt text by what each image does: a decision process based on the W3C tree, good and bad examples for product photos, logos, icon buttons, charts, tables, people, art, screenshots and decorative images, the 125-character myth, common mistakes, the markup, and alt text on Instagram, X, LinkedIn and Facebook", type: "guide", keywords: ["how to write alt text", "how to write alt text for images", "alt text examples", "alt text examples for images", "alt text for a logo", "alt text for graphs", "alt text for tables", "alt text for art", "decorative images alt text", "alt text best practices", "alt text length", "alt text for instagram", "empty alt attribute", "image alt text", "alt text for icons", "wcag 1.1.1"], priority: 9 },
  { url: "/guides/text-over-images", title: "Text Over Image Accessibility: Contrast and Overlays", description: "Make text over photos, gradients and hero images pass WCAG 1.4.3: why the worst point decides it, how to measure it, overlay opacity that passes over any image, solid panels, text-shadow halos, repositioning, background colour fallbacks, forced colours, responsive crops and carousels, with copy-ready CSS", type: "guide", keywords: ["text over image accessibility", "text on background image accessibility", "text on image contrast", "hero image text contrast", "overlay for text on image", "text shadow accessibility", "image overlay opacity", "scrim text on image", "gradient overlay text", "background image contrast wcag", "wcag 1.4.3 background image"], priority: 9 },
  { url: "/guides/color-blind-friendly-design", title: "Colour Blind Friendly Design Guide", description: "Make a website colour blind friendly: colour vision deficiency types and prevalence, WCAG 1.4.1, 1.4.3 and 1.4.11, never using colour alone for links, form errors, status and charts, colour pairs to avoid and why lightness beats hue, the Okabe and Ito palette, and how to test with a vision simulator and greyscale", type: "guide", keywords: ["color blind friendly website", "colour blind friendly design", "is my website color blind friendly", "designing for color blindness", "what colors are colorblind friendly", "color blindness guidelines", "color blind accessibility", "colorblind friendly palette", "okabe ito palette", "wcag 1.4.1 use of color", "color blind safe colors", "color blind friendly charts", "deuteranopia"], priority: 8 },
  { url: "/guides/accessibility-maturity-model", title: "W3C Accessibility Maturity Model Guide", description: "The W3C Accessibility Maturity Model explained: its status as a Group Note, the seven dimensions with example proof points, the four levels from Inactive to Optimize, how to run an assessment with evidence, turning results into a roadmap, how it compares with other maturity models, and how it relates to the EAA, procurement and ISO/IEC 30071-1", type: "guide", keywords: ["accessibility maturity model", "w3c accessibility maturity model", "accessibility maturity model w3c", "accessibility maturity assessment", "digital accessibility maturity model", "accessibility maturity levels", "inactive launch integrate optimize", "accessibility proof points", "accessibility programme maturity", "accessibility governance", "accessibility roadmap", "iso 30071-1"], priority: 8 },
  { url: "/guides/accessible-word-documents", title: "How to Make a Word Document Accessible", description: "Step-by-step Word accessibility in Microsoft 365: document title and language, heading styles, real lists, alt text and decorative images, tables with header rows, link text, contrast, text boxes, templates, what Check Accessibility misses, and tagged PDF export, with a checklist", type: "guide", keywords: ["how to make a word document accessible", "accessible word document", "word accessibility checklist", "word accessibility checker", "heading styles word accessibility", "alt text in word", "accessible tables in word", "check accessibility word", "accessibility assistant", "mark as decorative", "repeat header rows", "accessible pdf from word", "document accessibility", "docx accessibility"], priority: 9 },
  { url: "/guides/accessible-powerpoint-presentations", title: "How to Make PowerPoint Presentations Accessible", description: "PowerPoint accessibility in Microsoft 365: unique and hidden slide titles, layouts and placeholders, reading order and the reversed Selection Pane, alt text for charts and SmartArt, tables, link text, contrast, font size, motion, captions, Check Accessibility, PDF export and presenting with live subtitles, with a checklist", type: "guide", keywords: ["how to make powerpoint accessible", "powerpoint accessibility", "powerpoint accessibility checklist", "powerpoint reading order", "accessible powerpoint slides", "alt text powerpoint", "slide titles accessibility", "hidden slide title", "selection pane reading order", "reading order pane", "powerpoint captions", "powerpoint live subtitles", "pptx accessibility", "accessible presentations"], priority: 9 },
  { url: "/guides/cognitive-accessibility", title: "Cognitive Accessibility & Plain Language Guide", description: "Design for cognitive accessibility: plain language and reading level, scannable structure, consistent navigation and help, reduced memory load, and forgiving forms, mapped to the WCAG 2.2 cognitive criteria (3.2.6 Consistent Help, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication) and the W3C COGA guidance", type: "guide", keywords: ["cognitive accessibility", "plain language", "cognitive disability accessibility", "accessible content", "wcag cognitive", "coga", "making content usable", "readability accessibility", "reading level", "memory load accessibility", "accessible authentication", "redundant entry", "consistent help", "neurodiversity web accessibility", "low literacy accessibility", "dyslexia web content", "attention accessibility", "plain language guidelines", "wcag 3.3.8", "wcag 3.3.7"], priority: 9 },
  { url: "/guides/using-aria", title: "How to Use ARIA: Roles, States & Properties", description: "The cornerstone guide to using ARIA correctly: the five rules of ARIA, when native HTML wins, roles vs states vs properties, accessible names (aria-label vs aria-labelledby vs aria-describedby), landmark roles, the aria-hidden traps that break keyboard users, live regions, and the most common ARIA mistakes, mapped to WCAG 2.2", type: "guide", keywords: ["how to use aria", "using aria", "wai-aria", "aria roles states and properties", "aria roles", "five rules of aria", "rules of aria", "when not to use aria", "no aria is better than bad aria", "aria-label vs aria-labelledby", "aria-labelledby", "aria-describedby", "aria-hidden", "aria landmark roles", "aria live regions", "accessible name computation", "aria best practices", "wai-aria guide", "aria accessibility", "aria attributes"], priority: 9 },
  { url: "/guides/focus-management", title: "Focus Management Guide", description: "tabindex, :focus-visible, focus traps, restoration, roving tabindex, skip links, and route-change focus, mapped to WCAG 2.2", type: "guide", keywords: ["focus management", "tabindex", "focus-visible", "focus trap", "focus order", "roving tabindex", "skip link", "programmatic focus", "focus restoration", "wcag 2.4.3", "wcag 2.4.7", "focus not obscured"], priority: 9 },
  { url: "/guides/accessible-tabs", title: "Accessible Tabs Guide", description: "Build tabs with the WAI-ARIA Tabs pattern: tablist, tab, and tabpanel roles, aria-selected and aria-controls, roving tabindex, arrow-key navigation, automatic vs manual activation, and vertical tabs, with HTML, JavaScript, and React mapped to WCAG 2.2", type: "guide", keywords: ["accessible tabs", "aria tabs", "tabs pattern", "wai-aria tabs", "tablist", "tabpanel", "role tab", "aria-selected", "aria-controls", "tabs keyboard navigation", "accessible tab component", "roving tabindex", "tabs arrow keys", "manual vs automatic activation", "vertical tabs", "react accessible tabs", "wcag tabs"], priority: 9 },
  { url: "/guides/accessible-accordion", title: "Accessible Accordion & Disclosure Guide", description: "Build accessible accordions and disclosure widgets: the aria-expanded state, button-in-heading structure, aria-controls, the native details and summary element, single vs multi-expand, and the keyboard model, with HTML, JavaScript, and React mapped to WCAG 2.2", type: "guide", keywords: ["accessible accordion", "accordion accessibility", "disclosure widget", "aria disclosure pattern", "aria-expanded", "accordion aria", "details summary accessibility", "html details element", "accessible collapsible", "expand collapse accessibility", "accordion keyboard navigation", "accordion heading structure", "react accessible accordion", "single expand accordion", "wcag accordion", "show hide content"], priority: 9 },
  { url: "/guides/accessible-dialog", title: "Accessible Dialog & Modal Guide", description: "Build modal dialogs with the native <dialog> element and showModal(): where initial focus belongs, focus restoration when the trigger is removed, the inert top layer that replaces hand-rolled focus traps, alertdialog, declarative dialogs with command and commandfor, scroll locking and 400% zoom, plus the full ARIA fallback, mapped to WCAG 2.2", type: "guide", keywords: ["accessible dialog", "accessible modal", "html dialog element", "showModal accessibility", "aria-modal", "role dialog", "role alertdialog", "focus trap accessibility", "modal focus management", "inert attribute", "dialog keyboard accessibility", "escape key close modal", "focus restoration modal", "react accessible modal", "commandfor dialog", "wai-aria dialog pattern", "modal scroll lock accessibility"], priority: 9 },
  { url: "/guides/accessible-switch", title: "Accessible Switch & Toggle Guide", description: "When a toggle switch is the right control and when a checkbox is, the native input type=checkbox role=switch path that needs almost no JavaScript, keeping the accessible name fixed as the state moves, non-text contrast for the track and thumb, target size, immediate-effect semantics under 3.2.2 On Input, and React, with copy-ready code mapped to WCAG 2.2", type: "guide", keywords: ["accessible switch", "accessible toggle", "toggle switch accessibility", "role switch", "aria-checked", "switch vs checkbox", "aria switch pattern", "toggle button accessibility", "on off switch accessibility", "wai-aria switch pattern", "switch keyboard accessibility", "react accessible switch", "switch screen reader", "non-text contrast switch", "switch aria label", "wcag toggle switch"], priority: 9 },
  { url: "/guides/accessible-slider", title: "Accessible Slider & Range Input Guide", description: "Build accessible sliders and range inputs: the native <input type=range> that gives role=slider, keyboard, and click-to-set for free; the arrow / Home / End / Page keyboard contract; aria-valuenow, aria-valuemin, aria-valuemax and the aria-valuetext that turns a number into a readable value; the 2.5.7 dragging-movements alternative; dual-thumb range sliders; and React, mapped to WCAG 2.2", type: "guide", keywords: ["accessible slider", "accessible range input", "accessible range slider", "role slider", "aria-valuenow", "aria-valuetext", "aria-valuemin", "aria-valuemax", "input type range accessibility", "slider keyboard accessibility", "dual thumb range slider", "price range slider accessibility", "volume slider accessibility", "wai-aria slider pattern", "slider screen reader", "dragging movements", "react accessible slider", "wcag slider"], priority: 9 },
  { url: "/guides/accessible-tree-view", title: "Accessible Tree View Guide", description: "Build an accessible tree view: the role=tree / treeitem / group structure, the roving-tabindex focus model, the context-sensitive Right and Left arrows that expand, collapse, and move between parent and child, aria-expanded, aria-selected, aria-level, aria-setsize and aria-posinset, single vs multi-select, type-ahead, and React, mapped to WCAG 2.2, plus when a nested list of links is the better choice", type: "guide", keywords: ["accessible tree view", "role tree", "role treeitem", "aria tree pattern", "wai-aria tree view pattern", "tree view keyboard navigation", "roving tabindex tree", "aria-expanded tree", "aria-selected tree", "aria-level", "aria-setsize", "aria-posinset", "tree view accessibility", "file explorer accessibility", "accessible tree component react", "multi-select tree accessibility", "nested list accessibility", "wcag tree view"], priority: 9 },
  { url: "/guides/accessible-data-grid", title: "Accessible Data Grid Guide", description: "Build an accessible data grid: the role=grid / row / gridcell / columnheader structure built on a real <table>, two-dimensional arrow-key navigation, roving tabindex, the two focus modes (navigation vs actionable: Enter to enter a cell, Escape to leave), editable cells, cell and row selection, aria-rowcount / aria-colcount / aria-rowindex / aria-colindex for virtualized grids, treegrid, and React, mapped to WCAG 2.2, plus when a plain semantic table is the better choice", type: "guide", keywords: ["accessible data grid", "role grid", "role gridcell", "aria grid pattern", "wai-aria grid pattern", "data grid keyboard navigation", "grid arrow key navigation", "roving tabindex grid", "aria-colindex", "aria-rowindex", "aria-rowcount", "aria-colcount", "editable grid accessibility", "data grid accessibility", "accessible data table interactive", "grid vs table accessibility", "treegrid accessibility", "accessible data grid react", "spreadsheet accessibility", "wcag data grid"], priority: 9 },
  { url: "/guides/accessible-listbox", title: "Accessible Listbox Guide", description: "Build an accessible listbox: the role=listbox / option / group structure, single-select where selection follows focus, multi-select with aria-multiselectable and Space to toggle, aria-selected, the roving-tabindex vs aria-activedescendant focus choice, grouped and disabled options, type-ahead, and React, mapped to WCAG 2.2, plus when a group of checkboxes or a native select is the better choice", type: "guide", keywords: ["accessible listbox", "role listbox", "role option", "aria listbox pattern", "wai-aria listbox pattern", "listbox keyboard navigation", "aria-selected", "aria-multiselectable", "multi-select accessibility", "single select listbox", "roving tabindex listbox", "aria-activedescendant listbox", "selection follows focus", "accessible multi-select", "listbox vs select", "listbox vs checkbox group", "accessible listbox react", "listbox group option", "wcag listbox"], priority: 9 },
  { url: "/guides/accessible-form-validation", title: "Accessible Form Validation & Error Handling Guide", description: "Handle form errors so everyone can recover: when to validate (submit vs blur vs keystroke), tying an error to its field with aria-invalid and aria-describedby, the error-summary pattern with focus management, announcing inline errors through live regions without double-speaking, error suggestion and prevention, and WCAG 2.2's Redundant Entry and Accessible Authentication, mapped to WCAG 3.3.1 through 3.3.9 with React examples", type: "guide", keywords: ["accessible form validation", "accessible error messages", "form error accessibility", "aria-invalid", "aria-describedby", "aria-errormessage", "error summary pattern", "form validation accessibility", "inline validation accessibility", "aria-live form errors", "role alert form", "when to validate a form", "error identification", "error suggestion", "error prevention", "redundant entry", "accessible authentication", "novalidate", "constraint validation api", "accessible form errors react", "wcag 3.3.1", "wcag 3.3.3", "wcag 3.3.4", "wcag 3.3.7", "wcag 3.3.8", "screen reader form errors"], priority: 9 },
  { url: "/guides/accessible-menu", title: "Accessible Menu & Menu Button Guide", description: "When the WAI-ARIA Menu pattern applies and when it does not: the menu button built from aria-haspopup and aria-expanded, the roving-tabindex focus model, menuitemcheckbox and menuitemradio, submenus, and the disclosure pattern navigation dropdowns should use instead, with HTML, JavaScript, and React mapped to WCAG 2.2", type: "guide", keywords: ["accessible menu", "accessible dropdown menu", "aria menu pattern", "role menu", "role menuitem", "menubar accessibility", "aria-haspopup", "menu button accessibility", "accessible navigation dropdown", "roving tabindex menu", "menuitemcheckbox", "menuitemradio", "wai-aria menu", "menu keyboard navigation", "react accessible menu", "disclosure navigation pattern", "dropdown accessibility"], priority: 9 },
  { url: "/guides/accessible-combobox", title: "Accessible Combobox & Autocomplete Guide", description: "Build accessible autocomplete with the WAI-ARIA Combobox pattern: role=combobox on the input, aria-expanded, aria-controls, aria-autocomplete, and the aria-activedescendant virtual-focus model, plus the native datalist element, result-count announcements, and the keyboard model, with HTML, JavaScript, and React mapped to WCAG 2.2", type: "guide", keywords: ["accessible combobox", "combobox accessibility", "accessible autocomplete", "aria combobox pattern", "aria-activedescendant", "role combobox", "aria-autocomplete", "aria-controls listbox", "typeahead accessibility", "autosuggest accessibility", "wai-aria combobox", "combobox keyboard navigation", "react accessible combobox", "datalist accessibility", "accessible search suggestions", "listbox option", "wcag combobox"], priority: 9 },
  { url: "/guides/nvda-screen-reader-testing", title: "NVDA Screen Reader Testing Guide", description: "Test websites with NVDA, the free Windows screen reader: install, browse vs focus mode, the NVDA modifier key, Elements List, and a full keyboard command cheat sheet mapped to WCAG 2.2 AA", type: "guide", keywords: ["nvda", "nvda screen reader", "nvda testing", "how to use nvda", "nvda keyboard shortcuts", "nvda cheat sheet", "nvda browse mode", "nvda focus mode", "nvda modifier key", "screen reader testing", "elements list", "status messages", "wcag 4.1.2", "wcag 4.1.3"], priority: 9 },
  { url: "/guides/voiceover-screen-reader-testing", title: "VoiceOver Screen Reader Testing Guide", description: "Test websites with VoiceOver on macOS and iOS: turn it on, master the VO keys and the Rotor, use iPhone gestures, and run a repeatable testing workflow with full command cheat sheets mapped to WCAG 2.2 AA", type: "guide", keywords: ["voiceover", "voiceover screen reader", "voiceover testing", "how to use voiceover", "voiceover mac", "voiceover ios", "voiceover iphone", "voiceover keyboard shortcuts", "voiceover rotor", "vo keys", "voiceover gestures", "voiceover cheat sheet", "screen reader testing", "wcag 4.1.2", "wcag 4.1.3"], priority: 9 },
  { url: "/guides/jaws-screen-reader-testing", title: "JAWS Screen Reader Testing Guide", description: "Test websites with JAWS, the most used Windows screen reader: demo mode install, the JAWS key, Virtual Cursor vs Forms Mode, quick navigation keys, element lists, and a full command cheat sheet mapped to WCAG 2.2 AA", type: "guide", keywords: ["jaws", "jaws screen reader", "jaws testing", "how to use jaws", "jaws keyboard shortcuts", "jaws cheat sheet", "jaws commands", "jaws key", "jaws virtual cursor", "jaws forms mode", "jaws quick navigation keys", "freedom scientific", "jaws vs nvda", "screen reader testing", "wcag 4.1.2", "wcag 4.1.3"], priority: 9 },
  { url: "/guides/talkback-screen-reader-testing", title: "TalkBack Screen Reader Testing Guide", description: "Test websites with TalkBack, Android's built-in screen reader: explore by touch, swipe navigation, reading controls, multi-finger gestures, and a full workflow mapped to WCAG 2.2 AA including Target Size and Pointer Gestures", type: "guide", keywords: ["talkback", "talkback screen reader", "talkback testing", "how to use talkback", "talkback gestures", "talkback cheat sheet", "talkback reading controls", "android screen reader", "android accessibility", "explore by touch", "mobile accessibility testing", "talkback vs voiceover", "screen reader testing", "wcag 2.5.8", "wcag 2.5.1", "wcag 4.1.2"], priority: 9 },
  { url: "/guides/accessibility-overlay-alternatives", title: "Accessibility Overlay Alternatives", description: "Real alternatives to overlay widgets: remediation, testing, audits, and training", type: "guide", keywords: ["overlay alternatives", "accessibe alternative", "userway alternative", "overlay replacement", "instead of overlay"], priority: 8 },
  { url: "/guides/automated-vs-manual-accessibility-testing", title: "Automated vs Manual Accessibility Testing", description: "What automated scans catch, what only manual testing finds, and the hybrid workflow", type: "guide", keywords: ["automated testing", "manual testing", "accessibility testing comparison", "testing workflow", "ci testing"], priority: 8 },
  { url: "/guides/aria-label", title: "aria-label vs aria-labelledby vs aria-describedby", description: "When to use each ARIA naming attribute, how browsers compute the accessible name, where aria-label is ignored, and examples for HTML, React, Angular and Vue", type: "guide", keywords: ["aria-label", "aria label", "aria-labelledby", "aria-describedby", "aria description", "accessible name", "label in name", "2.5.3", "4.1.2", "name role value", "aria label angular", "html aria label", "icon button label"], priority: 8 },
  { url: "/guides/nvda-vs-jaws", title: "NVDA vs JAWS", description: "Which Windows screen reader to test with: 2026 usage data, versions, prices and the behaviour differences that change results", type: "guide", keywords: ["nvda vs jaws", "jaws vs nvda", "nvda", "jaws", "screen reader comparison", "screen reader survey", "screen reader testing", "browse mode", "forms mode"], priority: 7 },
  { url: "/guides/accessibility-testing-ci-cd", title: "Accessibility Testing in CI/CD", description: "Run axe, Pa11y CI and Lighthouse CI in your pipeline with working configs and a GitHub Actions workflow", type: "guide", keywords: ["ci cd", "ci/cd", "continuous integration", "github actions", "axe-core", "playwright", "cypress", "pa11y", "lighthouse ci", "jest-axe", "automated accessibility testing", "automated testing"], priority: 7 },
  { url: "/guides/accessibility-tool-pricing", title: "Accessibility Testing Tool Pricing", description: "What accessibility testing and monitoring tools cost, from vendors' own pricing pages", type: "guide", keywords: ["accessibility tool pricing", "accessibility software pricing", "testing tools pricing", "axe devtools pricing", "wave pricing", "pope tech", "siteimprove", "monitoring cost", "accessibility testing tools"], priority: 6 },
  { url: "/guides/apca-vs-wcag-contrast", title: "APCA vs WCAG 2 Contrast", description: "The WCAG 2.2 contrast formula and APCA Lc compared, with real color pairs and APCA's status in WCAG 3", type: "guide", keywords: ["apca", "apca vs wcag", "contrast ratio", "contrast formula", "relative luminance", "wcag 3 contrast", "1.4.3", "1.4.11", "dark mode contrast", "lc"], priority: 7 },
  { url: "/accessible-color-palettes", title: "Accessible Color Palettes Library", description: "Ready-made light and dark palettes with every pairing checked against WCAG 2.2, plus color-blind-safe chart palettes", type: "tool", keywords: ["accessible color palettes", "accessible colour palettes", "color palette examples", "color blind friendly palette", "okabe-ito", "wcag color palette", "dark mode palette", "chart colors", "accessible color combinations", "color palette"], priority: 8 },
  { url: "/guides/axe-vs-wave", title: "axe vs WAVE Comparison", description: "Factual comparison of the two most popular accessibility testing tools", type: "guide", keywords: ["axe", "wave", "axe vs wave", "testing tools", "axe-core", "webaim wave"], priority: 8 },
  { url: "/guides/how-to-audit-website-accessibility", title: "How to Audit Website Accessibility", description: "Step-by-step accessibility audit methodology", type: "guide", keywords: ["accessibility audit", "how to audit", "audit methodology", "wcag audit", "audit process"], priority: 8 },
  { url: "/guides/ai-accessibility-audit", title: "AI Accessibility Audit Guide", description: "How AI-assisted accessibility auditing works and where it fits", type: "guide", keywords: ["ai audit", "ai accessibility", "automated audit", "ai testing"], priority: 7 },
  { url: "/guides/doj-title-ii-deadline-extension", title: "DOJ Title II Deadline Extension", description: "What the 2026 interim final rule changed (compliance dates of April 26, 2027 and April 26, 2028) and where the NFB v. DOJ challenge stands", type: "guide", keywords: ["doj title ii", "title ii deadline", "wcag deadline", "public entities", "april 2026"], priority: 8 },
  { url: "/guides/section-504-web-accessibility-deadline", title: "Section 504 Web Accessibility Deadline", description: "Section 504 digital accessibility requirements and deadlines", type: "guide", keywords: ["section 504", "504 deadline", "hhs rule", "recipients federal funding"], priority: 7 },
  { url: "/guides/accessible-color-palettes", title: "Accessible Color Palettes Guide", description: "How to build WCAG-compliant color systems for design systems and dark mode", type: "guide", keywords: ["accessible colors", "color palette", "color system", "dark mode accessibility", "design tokens"], priority: 8 },
  { url: "/guides/accessible-charts", title: "Accessible Charts & Data Visualization Guide", description: "Make charts, graphs, and dashboards accessible: the data table that is the real text alternative, SVG vs canvas vs images, labelling an SVG with role=img and aria-labelledby, never coding a series by colour alone, scalable axis text, keyboard-navigable interactive charts and hover-or-focus tooltips, what charting libraries give you, and React, mapped to WCAG 2.2", type: "guide", keywords: ["accessible charts", "accessible data visualization", "accessible graphs", "chart accessibility", "svg accessibility", "screen reader charts", "accessible bar chart", "chart alt text", "accessible data table chart", "figure figcaption chart", "color blind friendly charts", "accessible chart colors", "chart aria label", "svg role img", "svg title desc", "canvas chart accessibility", "d3 accessibility", "chart.js accessibility", "recharts accessibility", "highcharts accessibility", "accessible dashboard", "wcag charts", "images of text charts"], priority: 9 },
  { url: "/guides/accessible-data-tables", title: "Accessible Data Tables Guide", description: "Build data tables screen readers can read: the semantic table, caption, and th scope structure, scope vs the headers and id method for complex tables, responsive tables that keep their meaning at 320px, sortable and interactive tables with aria-sort and named row controls, ARIA table roles as a fallback, and when a plain table beats a grid, mapped to WCAG 2.2", type: "guide", keywords: ["accessible data tables", "accessible tables", "html table accessibility", "table scope attribute", "th scope col row", "table caption accessibility", "headers id attribute table", "complex table accessibility", "responsive accessible table", "aria-sort", "sortable table accessibility", "screen reader table navigation", "data table vs layout table", "role table", "wcag 1.3.1 tables", "semantic html table", "accessible table markup", "table header association", "accessible tables wcag"], priority: 9 },
  { url: "/guides/skip-links", title: "Skip Links & Bypass Blocks Guide", description: "Build a skip link that actually works: the first-focusable HTML, the visually-hidden-until-focused CSS, and the bug where the page scrolls but keyboard focus never moves because a script cancelled the jump. Plus landmarks and headings as further ways to bypass blocks, multiple skip links, skip links in single-page apps and React, and how to test bypass blocks, mapped to WCAG 2.4.1", type: "guide", keywords: ["skip links", "skip link", "skip to main content", "skip navigation", "bypass blocks", "wcag 2.4.1", "skip link not working", "skip link focus", "skip link tabindex -1", "visually hidden skip link", "skip link css", "skip navigation link", "landmark regions accessibility", "aria landmarks", "skip link react", "skip link single page app", "keyboard bypass repeated content", "accessible skip link"], priority: 8 },
  { url: "/guides/landmarks-page-structure", title: "ARIA Landmarks & Page Structure Guide", description: "Landmarks and headings are the two maps a screen reader user navigates by, so an accessible page has to put its structure in the markup. Covers the eight landmark roles and the HTML that provides them, the scoping rule where header and footer are only landmarks at the top level, the section trap where a section is not a landmark until it has an accessible name, one main and naming repeated regions, the heading map and the debunked HTML5 document outline, complete coverage and reading order, and how NVDA, JAWS, and VoiceOver navigate by structure, mapped to WCAG 2.2", type: "guide", keywords: ["aria landmarks", "landmark roles", "html landmarks", "page structure accessibility", "semantic html accessibility", "accessible page structure", "landmark regions", "banner landmark", "main landmark", "navigation landmark", "complementary landmark", "contentinfo landmark", "region role", "search landmark", "section vs region aria", "html5 sectioning elements", "html5 document outline", "heading structure accessibility", "one main per page", "how to label landmarks", "screen reader landmark navigation", "semantic html", "wcag 1.3.1"], priority: 8 },
  { url: "/guides/accessible-breadcrumbs", title: "Accessible Breadcrumb Navigation Guide", description: "A breadcrumb trail shows where the current page sits in a site's hierarchy, and it answers to two audiences at once: screen reader users through ARIA, and search engines through BreadcrumbList structured data. Covers the semantic markup of a named nav landmark wrapping an ordered list, marking the current page with aria-current, hiding the separators from assistive technology, keeping the visible trail and the structured data in sync, and truncating long trails on mobile without breaking either, mapped to WCAG 2.4.8", type: "guide", keywords: ["accessible breadcrumbs", "breadcrumb accessibility", "aria breadcrumb", "breadcrumb navigation accessibility", "aria-current page", "aria-current breadcrumb", "breadcrumb aria-label", "accessible breadcrumb navigation", "breadcrumb separators accessibility", "breadcrumblist schema", "breadcrumb structured data", "breadcrumb ol vs ul", "breadcrumb wcag", "wcag 2.4.8 location", "breadcrumb screen reader", "accessible breadcrumb html", "breadcrumb current page", "responsive breadcrumbs accessibility", "nav aria-label breadcrumb"], priority: 8 },
  { url: "/guides/accessible-pagination", title: "Accessible Pagination Guide", description: "Pagination breaks a long list across pages, and it is navigation rather than a widget: a named nav landmark wrapping a list of controls. Covers giving each control an accessible name so 'Go to page 3' replaces a bare '3', marking the current page with aria-current, choosing links or buttons deliberately, the Previous and Next disabled-state trap where aria-disabled does not disable, hiding the ellipsis while keeping every page reachable, announcing the page change in single-page apps through a live region, and the Load More and infinite-scroll alternatives, mapped to WCAG 2.4.4", type: "guide", keywords: ["accessible pagination", "pagination accessibility", "aria pagination", "accessible pagination html", "pagination aria-current", "nav aria-label pagination", "pagination screen reader", "pagination previous next accessibility", "aria-disabled pagination", "accessible page numbers", "pagination link vs button", "accessible load more", "infinite scroll accessibility", "pagination wcag", "pagination link purpose", "pagination current page", "accessible pagination react", "pagination live region", "pagination keyboard accessibility", "pagination ellipsis accessibility"], priority: 8 },
  { url: "/guides/accessible-tooltip", title: "Accessible Tooltip & Toggletip Guide", description: "A tooltip and a toggletip look alike but are two different patterns, and choosing the wrong one is a common cause of broken hover help. A tooltip is a supplement wired with aria-describedby that appears on hover and focus and holds only plain text; a toggletip is a button plus a live region that reveals information the user requests. Covers role=tooltip, why the title attribute is not an accessible tooltip, the rule that a tooltip can never contain a link or a button, naming an icon-only button versus describing it, touch and reflow, and testing, mapped to WCAG 1.4.13 Content on Hover or Focus", type: "guide", keywords: ["accessible tooltip", "tooltip accessibility", "aria tooltip", "role tooltip", "accessible toggletip", "toggletip vs tooltip", "tooltip aria-describedby", "accessible tooltip html", "tooltip screen reader", "tooltip keyboard accessibility", "title attribute accessibility", "tooltip wcag", "wcag 1.4.13", "content on hover or focus", "tooltip focus hover", "accessible tooltip react", "tooltip role status", "tooltip vs popover", "tooltip on mobile", "icon button tooltip accessibility"], priority: 8 },
  { url: "/guides/accessible-notifications", title: "Accessible Notifications & Toasts Guide", description: "A toast asks a screen reader user to hear a message and act on it before it disappears, and those two demands pull against each other. Covers the two questions that pick the pattern, the live region that has to exist before the message does, the role=status versus role=alert politeness fork, why auto-dismiss collides with WCAG 2.2.1 Timing Adjustable, why a toast must never take focus, stacking and queueing without flooding, status that never depends on color alone, and how to test with a screen reader. Copy-ready HTML, JavaScript, and React mapped to WCAG 4.1.3 Status Messages", type: "guide", keywords: ["accessible notifications", "accessible toast", "toast accessibility", "accessible toast notification", "aria-live toast", "role status vs role alert", "snackbar accessibility", "aria-live polite vs assertive", "accessible notification react", "screen reader notification", "toast wcag", "wcag 4.1.3", "status messages", "live region toast", "auto dismiss accessibility", "notification focus management", "accessible alert banner", "react toast accessibility", "aria live region not announcing", "toast screen reader not reading"], priority: 8 },
  { url: "/guides/accessible-email", title: "Accessible Email HTML Guide", description: "Email clients force you into the nested-table, inline-CSS layouts the web abandoned, so email accessibility is about making that table soup read as a linear document. Covers role=presentation on layout tables, real semantic content, the lang attribute email templates forget, alt text that survives blocked images, bulletproof accessible buttons, descriptive links, single-column reflow, dark-mode contrast, the preheader, the plain-text alternative, and how to test an email with a screen reader, mapped to WCAG 2.2", type: "guide", keywords: ["accessible email", "email accessibility", "accessible html email", "accessible email design", "email accessibility best practices", "role presentation email table", "email layout table accessibility", "email alt text", "accessible email button", "bulletproof button accessibility", "email lang attribute", "email dark mode accessibility", "email preheader accessibility", "screen reader email", "wcag email", "accessible newsletter", "accessible marketing email"], priority: 8 },
  { url: "/guides/accessible-maps", title: "Accessible Maps & Geospatial Content Guide", description: "An interactive map is a picture of spatial data, so the accessible version is usually the same information delivered as text and structured controls. Covers deciding what job the map is doing, the map-plus-list pattern where the list is the source of truth, titles on embedded map iframes, keyboard-operable pan and zoom, markers as real named controls, single-pointer alternatives to dragging, static maps and alt text, and choropleth data maps as charts, mapped to WCAG 2.2", type: "guide", keywords: ["accessible maps", "map accessibility", "accessible interactive map", "accessible store locator", "google maps accessibility", "leaflet accessibility", "mapbox accessibility", "keyboard accessible map", "accessible map alternative", "map alt text", "accessible data map", "choropleth accessibility", "screen reader map", "embedded map accessibility", "accessible location finder", "map marker accessibility", "geospatial accessibility", "wcag maps"], priority: 8 },
  { url: "/guides/accessible-video-player", title: "Accessible Video & Media Player Guide", description: "Make video and audio accessible: which alternatives your media owes (captions, transcript, audio description) by prerecorded-vs-live and where the information lives, captions vs subtitles, WebVTT and the track element, when audio description is required (1.2.3 vs 1.2.5), transcripts as the underrated hero, keyboard-operable players that never autoplay sound, embedded YouTube and Vimeo, and React, mapped to WCAG 2.2", type: "guide", keywords: ["accessible video player", "accessible media", "video accessibility", "captions vs subtitles", "closed captions", "webvtt", "track element", "html5 video accessibility", "audio description", "video transcript accessibility", "descriptive transcript", "live captions", "cart captioning", "accessible audio player", "podcast transcript accessibility", "autoplay accessibility", "keyboard accessible video controls", "youtube video accessibility", "vimeo accessibility", "iframe title video", "media accessibility wcag", "wcag 1.2.1", "wcag 1.2.2", "wcag 1.2.5", "react accessible video"], priority: 9 },
  { url: "/guides/oklch-apca-color-systems", title: "OKLCH & APCA Color Systems Guide", description: "Perceptual color spaces and next-gen contrast for accessible design systems", type: "guide", keywords: ["oklch", "apca", "perceptual color", "wcag 3 contrast", "color science"], priority: 7 },
  { url: "/guides/accessible-typography-wcag", title: "Accessible Typography Guide", description: "WCAG-compliant typography: type scales, spacing, readability, and dyslexia-friendly choices", type: "guide", keywords: ["accessible typography", "font accessibility", "type scale", "readability", "dyslexia fonts"], priority: 8 },
  // Checklists
  { url: "/checklists/wcag-2-2/aaa", title: "WCAG 2.2 Level AAA Checklist", description: "Checklist for all Level AAA success criteria", type: "checklist", keywords: ["aaa checklist", "level aaa", "enhanced accessibility"], priority: 7 },
  { url: "/checklists/interactive", title: "Interactive WCAG Checklist", description: "Track your WCAG 2.2 compliance progress interactively", type: "checklist", keywords: ["interactive checklist", "progress tracking", "compliance tracking"], priority: 7 },
  { url: "/checklists/eaa", title: "EAA Readiness Checklist", description: "Every obligation in the European Accessibility Act as a trackable row: 82 items from Directive (EU) 2019/882 cited to their article or annex, with sector scopes, evidence to keep, four-state status, notes and Excel export", type: "checklist", keywords: ["eaa checklist", "european accessibility act checklist", "eaa readiness", "eaa compliance checklist", "eaa excel", "directive 2019/882", "annex v", "annex i", "disproportionate burden", "eaa requirements", "eaa obligations", "article 13"], priority: 9 },
  { url: "/checklists/en-301-549", title: "EN 301 549 Interactive Checklist", description: "Every requirement of EN 301 549 in plain language, in both current editions: 285 requirements in v3.2.1 and 319 in v4.1.1 (WCAG 2.2), with change tracking against v3.2.1, EAA conformance-table scopes, WCAG cross-links, void slots explained, notes, progress tracking, and Excel export for EAA and Web Accessibility Directive audits", type: "checklist", keywords: ["en 301 549 checklist", "en 301 549 requirements", "en 301 549 excel", "en 301 549 v4 checklist", "eaa checklist", "european accessibility act checklist", "ict accessibility checklist", "en 301 549 audit", "en 301 549 wcag mapping"], priority: 9 },
  // Remaining on-topic tools
  { url: "/tools/alt-text-generator", title: "AI Alt Text Generator", description: "Generate accessible alt text for images with AI", type: "tool", keywords: ["alt text", "image accessibility", "alt text generator", "image description"], priority: 8 },
  { url: "/tools/mobile-accessibility-checker", title: "Mobile Accessibility Checker", description: "Check touch targets and mobile WCAG compliance", type: "tool", keywords: ["mobile accessibility", "touch targets", "mobile wcag", "tap target"], priority: 7 },
  // The colour tools are the site's highest-traffic entry points (they carry
  // almost all organic clicks), so they get top priority and full keyword
  // coverage of the palette/colour query cluster rather than three terms each.
  { url: "/tools/color-palette-generator", title: "Accessible Color Palette Generator", description: "Generate WCAG-compliant color palettes with live UI preview", type: "tool", keywords: ["color palette generator", "accessible color palette generator", "accessible palette", "accessible colors", "wcag colors", "wcag color palette", "wcag color palette generator", "color palette builder", "accessible color scheme", "accessible color combinations", "ada color palette", "508 compliant colors", "dark mode palette", "color tokens", "tailwind colors", "colour palette generator", "accessible colour palette"], priority: 9 },
  { url: "/tools/accessible-palette-studio", title: "Accessible Palette Studio", description: "OKLCH + APCA + WCAG color system builder with design tokens export", type: "tool", keywords: ["palette studio", "oklch generator", "oklch", "apca palette", "apca contrast", "design tokens", "color system builder", "accessible design system colors", "perceptual color space"], priority: 9 },
  { url: "/tools/accessible-typography-studio", title: "Accessible Typography Studio", description: "WCAG + APCA type scale generator with readability analysis", type: "tool", keywords: ["typography studio", "type scale generator", "readability analyzer", "fluid typography", "accessible typography", "font size accessibility", "line height accessibility", "wcag text spacing"], priority: 9 },
  { url: "/tools/url-accessibility-auditor", title: "URL Accessibility Auditor", description: "Audit any URL with axe-core and AI analysis", type: "tool", keywords: ["url auditor", "website audit", "axe-core", "page audit"], priority: 8 },
  { url: "/tools/scope-checker", title: "Scope Checker", description: "Crawl a site to find URLs, documents, and page titles for audit scoping", type: "tool", keywords: ["scope checker", "site crawler", "audit scope", "url finder"], priority: 6 },
  { url: "/tools/accessibility-code-generator", title: "AI Accessibility Code Generator", description: "Generate WCAG-compliant component code with AI", type: "tool", keywords: ["code generator", "accessible code", "component generator"], priority: 7 },
  { url: "/tools/accessibility-report-generator", title: "Accessibility Report Generator", description: "Generate professional PDF and Excel accessibility reports", type: "tool", keywords: ["report generator", "audit report", "pdf report", "vpat"], priority: 6 },
  { url: "/tools/accessibility-statement-generator", title: "Accessibility Statement Generator", description: "Create a WCAG-conformant accessibility statement for your site", type: "tool", keywords: ["accessibility statement", "statement generator", "conformance statement"], priority: 7 },
  { url: "/tools/ada-compliance-risks", title: "ADA Compliance Risk Assessment", description: "Assess your legal risk with current lawsuit data", type: "tool", keywords: ["ada risk", "compliance risk", "lawsuit risk", "risk calculator"], priority: 7 },
  // Title and description are the ones in lib/tool-catalog.ts. Keywords are
  // limited to the tool's own name (no bare "image" or "palette"), so it never
  // displaces the contrast and palette tools above.
  // The four developer utilities (base64-converter, json-formatter,
  // password-generator, url-encoder-decoder) are left out on purpose: they are
  // noindexed and kept out of lib/site-routes.ts and the tools hub as off-topic,
  // so related links should not point at them either.
  { url: "/tools/image-color-picker", title: "Image Color Picker", description: "Sample colors from an uploaded image, build a palette, and export values for design work.", type: "tool", keywords: ["image color picker", "color picker", "pixel sampling"], priority: 6 },
  // Case studies
  { url: "/cases", title: "Accessibility Case Studies", description: "Sourced studies of the litigation that shaped web accessibility law", type: "resource", keywords: ["case study", "case studies", "accessibility lawsuit", "litigation analysis", "legal case"], priority: 8 },
  { url: "/cases/robles-v-dominos", title: "Robles v. Domino's Pizza", description: "The landmark US web accessibility case: what broke, how it was defended, and what it cost", type: "resource", keywords: ["robles", "dominos", "domino's pizza", "dominos lawsuit", "ada lawsuit", "supreme court accessibility", "nexus test", "ada title iii case", "web accessibility lawsuit"], priority: 9 },
  { url: "/cases/nad-v-netflix", title: "NAD v. Netflix", description: "How a streaming service with no premises was held covered by the ADA, and the captioning decree that followed", type: "resource", keywords: ["netflix", "nad v netflix", "netflix lawsuit", "captions lawsuit", "closed captions ada", "streaming accessibility", "web-only business ada", "carparts", "video captions law"], priority: 8 },
  { url: "/cases/acheson-hotels-v-laufer", title: "Acheson Hotels v. Laufer", description: "The Supreme Court ADA tester case: the hotel reservation rule, the circuit split, and why it ended as moot", type: "resource", keywords: ["acheson", "laufer", "ada tester", "tester standing", "hotel reservation website", "reservation rule", "36.302", "hotel accessibility information", "supreme court ada"], priority: 8 },
  { url: "/cases/maguire-v-socog", title: "Maguire v. SOCOG", description: "The Sydney 2000 Olympics website case: the earliest decided web accessibility case we know of, and the 368-day estimate that failed", type: "resource", keywords: ["maguire", "socog", "sydney olympics", "olympics website", "australia accessibility law", "disability discrimination act", "first web accessibility case", "image map alt text", "unjustifiable hardship"], priority: 8 },
  { url: "/cases/ftc-accessibe-order", title: "FTC and accessiBe", description: "The $1 million overlay order: what the FTC alleged about accessWidget, what the order forbids, and what it leaves open", type: "resource", keywords: ["ftc accessibe", "accessibe", "accesswidget", "overlay lawsuit", "accessibility overlay", "overlay widget", "ftc accessibility", "deceptive accessibility claims", "ai accessibility claims"], priority: 8 },
  { url: "/cases/us-v-regents-uc-berkeley", title: "United States v. UC Berkeley", description: "How free online lectures led to a Justice Department consent decree naming WCAG 2.0 AA", type: "resource", keywords: ["uc berkeley", "berkeley consent decree", "title ii consent decree", "university accessibility lawsuit", "mooc accessibility", "video captions law", "automatic captions", "higher education accessibility"], priority: 8 },
  { url: "/cases/helsami-daily-fine", title: "HelsaMi: Norway's Daily Fine", description: "How a regulator tested a patient portal, found 119 errors and charged 50,000 kroner a day until they were fixed", type: "resource", keywords: ["helsami", "norway accessibility", "daily fine", "uu-tilsynet", "health portal accessibility", "patient portal", "accessibility fines europe", "en 301 549 enforcement", "accessibility regulator"], priority: 8 },
  // Research + reference
  { url: "/research", title: "Accessibility Research Hub", description: "Original accessibility research, data, and reports", type: "resource", keywords: ["research", "accessibility data", "reports", "statistics"], priority: 7 },
  { url: "/services/accessibility-audits", title: "Professional Accessibility Audits", description: "Expert manual WCAG audits with prioritized remediation guidance", type: "resource", keywords: ["professional audit", "manual audit", "audit service", "expert audit", "wcag audit service"], priority: 8 },
  { url: "/services/accessible-website-development", title: "Accessible Website Development", description: "Interactive websites and web apps designed, built and tested to WCAG 2.2 AA, from $4,500", type: "resource", keywords: ["accessible website development", "accessible web design", "build accessible website", "wcag compliant website", "accessible web app", "website rebuild"], priority: 8 },
  { url: "/services/pdf-remediation", title: "PDF Accessibility Remediation", description: "Per-page PDF tagging to PDF/UA and WCAG 2.2 AA, from $3 per page", type: "resource", keywords: ["pdf remediation", "pdf remediation cost", "pdf tagging service", "accessible pdf service", "pdf/ua", "tagged pdf", "document remediation", "remediate pdf"], priority: 8 },
  { url: "/services/sebi-accessibility-audit", title: "SEBI IAAP Accessibility Audit", description: "IAAP-certified audits with usability testing by persons with disabilities for SEBI-regulated entities, from ₹39,999", type: "resource", keywords: ["sebi accessibility audit", "sebi iaap auditor", "sebi digital accessibility", "iaap auditor india", "accessibility audit stock broker", "amc accessibility audit"], priority: 8 },
  { url: "/services/eaa-shopify-audit", title: "EAA Audit for Shopify Stores", description: "European Accessibility Act audits of Shopify themes, apps and content, with an accessibility statement, from €590", type: "resource", keywords: ["shopify accessibility audit", "eaa shopify", "european accessibility act shopify", "shopify wcag", "ecommerce eaa audit"], priority: 8 },
  { url: "/services/aoda-compliance", title: "AODA Website Compliance", description: "WCAG 2.0 AA website audits and AODA compliance report support for Ontario organizations, from CA$1,190", type: "resource", keywords: ["aoda compliance", "aoda website audit", "aoda compliance report", "ontario accessibility audit", "iasr section 14"], priority: 8 },
]

const ALL_LINKS: InternalLink[] = [
  ...INTERNAL_LINKS,
  ...wcagCriterionLinks,
  ...blogLinks,
  ...MORE_LINKS,
]

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "how", "in",
  "is", "it", "of", "on", "or", "that", "the", "this", "to", "use", "using",
  "with", "your", "you", "we", "our", "all", "can", "not", "into", "than",
])

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.\s-]/g, " ")
    .split(/\s+/)
    .map((t) => t.replace(/^[.-]+|[.-]+$/g, ""))
    .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
}

const descriptionsByUrl = new Map(ALL_LINKS.map((link) => [link.url, link.description]))

/** The one-line description of a page, for indexes such as /llms.txt. */
export function linkDescriptionFor(url: string): string | undefined {
  return descriptionsByUrl.get(url)
}

/**
 * Get related internal links for content.
 *
 * Scoring is whole-word: a link keyword matches only when every one of its
 * words appears in the content (as a word, not a substring). Multi-word
 * keywords score more than single words, and a keyword that appears in the
 * content as an exact phrase scores more again. The previous version used
 * `includes()` in both directions on space-split tokens, so the substring
 * "accessible" matched almost every page and the top results were noise.
 */
export function getRelatedLinks(content: string, maxResults: number = 5, excludeUrl?: string): ContentMatch[] {
  const normalizedContent = ` ${content.toLowerCase().replace(/[^a-z0-9.\s-]/g, " ").replace(/\s+/g, " ")} `
  const contentTokens = new Set(tokenize(content))
  if (contentTokens.size === 0) return []
  const matches: ContentMatch[] = []

  ALL_LINKS.forEach(link => {
    // A page is never "related" to itself.
    if (excludeUrl && link.url === excludeUrl) return
    // Nor to the legacy post it replaced.
    if (excludeUrl && SUPERSEDED_BY[link.url] === excludeUrl) return

    let score = 0
    const matchedKeywords: string[] = []

    link.keywords.forEach(linkKeyword => {
      const words = tokenize(linkKeyword)
      if (words.length === 0) return
      const allWordsPresent = words.every((w) => contentTokens.has(w))
      if (!allWordsPresent) return
      const phrase = ` ${linkKeyword.toLowerCase().trim()} `
      const exactPhrase = words.length > 1 && normalizedContent.includes(phrase)
      // 1 word: 2 points. 2+ words all present: 3. Exact phrase: 5.
      score += exactPhrase ? 5 : words.length > 1 ? 3 : 2
      if (!matchedKeywords.includes(linkKeyword)) matchedKeywords.push(linkKeyword)
    })

    // A title match is a strong signal that the pages are about the same thing.
    const titleWords = tokenize(link.title)
    if (titleWords.length > 0 && titleWords.every((w) => contentTokens.has(w))) score += 3

    if (score > 0) {
      matches.push({
        link,
        relevanceScore: score + (link.priority ?? 0) / 10,
        matchedKeywords
      })
    }
  })

  return matches
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, maxResults)
}

// Export types
export type { InternalLink, ContentMatch } 