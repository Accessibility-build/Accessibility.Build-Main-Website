/**
 * Every guide listed on /guides, in the order shown there. The page, its search
 * and its filters all read this list. Add a guide here when you publish one, and
 * set demo: true once its page has a live demo.
 */

export type GuideLevel = "Beginner" | "Intermediate" | "Advanced"

export interface GuideEntry {
  href: string
  title: string
  description: string
  level: GuideLevel
  /** Reading time in minutes. */
  minutes: number
  /** Search terms: not shown on the page. */
  topics: string[]
  /** The guide has something to operate, not only to read. */
  demo?: boolean
}

export interface GuideCategory {
  /** Also the section's id on /guides. */
  slug: string
  label: string
  blurb: string
  guides: GuideEntry[]
}

export const guideCategories: GuideCategory[] = [
  {
    slug: "patterns",
    label: "Component patterns",
    blurb: "Start with the rules of ARIA, then build each WAI-ARIA Authoring Practices component, with copy-ready HTML, JavaScript and React.",
    guides: [
      {
        href: "/guides/using-aria",
        title: "How to Use ARIA: Roles, States & Properties",
        description:
          "ARIA changes what a screen reader announces and nothing else, so a wrong attribute makes your interface lie to assistive technology. The cornerstone guide to using ARIA correctly: the five rules of ARIA, when native HTML wins, roles vs states vs properties, accessible names (aria-label vs aria-labelledby vs aria-describedby), landmark roles, the aria-hidden traps that break keyboard users, live regions, and the most common ARIA mistakes. Mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 24,
        topics: ["Five rules of ARIA", "Roles, states, properties", "aria-label vs labelledby", "aria-hidden", "Landmarks"],
        demo: true,
      },
      {
        href: "/guides/aria-label",
        title: "aria-label vs aria-labelledby vs aria-describedby",
        description:
          "When to use each attribute, how browsers pick an accessible name, the roles where aria-label is ignored, the Label in Name trap, and working examples for HTML, React, Angular and Vue.",
        level: "Beginner",
        minutes: 12,
        topics: ["aria-label", "aria-labelledby", "aria-describedby", "Accessible Name", "WCAG 4.1.2"],
        demo: true,
      },
      {
        href: "/guides/accessible-tabs",
        title: "Accessible Tabs Guide",
        description:
          "Build tabs the right way with the WAI-ARIA Tabs pattern: the tablist, tab, and tabpanel roles, aria-selected and aria-controls, roving tabindex, arrow-key navigation, automatic vs manual activation, and vertical tabs. Includes copy-ready HTML, JavaScript, and React mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 18,
        topics: ["ARIA Tabs", "tablist / tabpanel", "Roving Tabindex", "aria-selected", "Arrow Keys"],
        demo: true,
      },
      {
        href: "/guides/accessible-accordion",
        title: "Accessible Accordion & Disclosure Guide",
        description:
          "Build accordions and disclosure widgets the right way: the aria-expanded state, the button-in-heading structure, aria-controls, the native details and summary element, single vs multi-expand, and the keyboard model. Includes copy-ready HTML, JavaScript, and React mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 16,
        topics: ["ARIA Disclosure", "aria-expanded", "details / summary", "Heading Structure", "Expand / Collapse"],
        demo: true,
      },
      {
        href: "/guides/accessible-combobox",
        title: "Accessible Combobox & Autocomplete Guide",
        description:
          "Build autocomplete the right way with the WAI-ARIA Combobox pattern: role=combobox on the input, aria-expanded, aria-autocomplete, and the aria-activedescendant focus model that keeps focus in the field while arrow keys move a virtual highlight. Includes copy-ready HTML, JavaScript, and React mapped to WCAG 2.2.",
        level: "Advanced",
        minutes: 20,
        topics: ["ARIA Combobox", "aria-activedescendant", "aria-autocomplete", "Listbox", "Typeahead"],
        demo: true,
      },
      {
        href: "/guides/accessible-menu",
        title: "Accessible Menu & Menu Button Guide",
        description:
          "Most dropdowns should not use role=menu at all. Learn when the WAI-ARIA Menu pattern applies, how to build a menu button with aria-haspopup and roving tabindex, how menuitemcheckbox and menuitemradio work, and the disclosure pattern your navigation dropdown should use instead.",
        level: "Advanced",
        minutes: 20,
        topics: ["ARIA Menu", "aria-haspopup", "Roving tabindex", "Menu Button", "Nav Dropdowns"],
        demo: true,
      },
      {
        href: "/guides/accessible-dialog",
        title: "Accessible Dialog & Modal Guide",
        description:
          "The hand-rolled focus trap is obsolete. Learn the native <dialog> element and showModal(), where initial focus really belongs (not the close button), focus restoration when the trigger is gone, the inert top layer, alertdialog, zero-JavaScript dialogs with commandfor, and scroll locking at 400% zoom.",
        level: "Advanced",
        minutes: 20,
        topics: ["HTML dialog", "showModal", "Focus trap", "inert", "alertdialog"],
        demo: true,
      },
      {
        href: "/guides/accessible-switch",
        title: "Accessible Switch & Toggle Guide",
        description:
          "A toggle switch is not a checkbox. Learn when a switch is the right control and when a checkbox is, the native input type=checkbox role=switch path that needs almost no JavaScript, why the accessible name must stay fixed as the state moves, non-text contrast for the track and thumb, immediate-effect semantics, and React.",
        level: "Intermediate",
        minutes: 18,
        topics: ["role=switch", "aria-checked", "Switch vs checkbox", "Non-text contrast", "Toggle"],
        demo: true,
      },
      {
        href: "/guides/accessible-slider",
        title: "Accessible Slider & Range Input Guide",
        description:
          "A slider is a value, not two states. Learn the native input type=range that gives you role=slider, keyboard, and click-to-set for free, the full arrow / Home / End / Page keyboard contract, aria-valuenow and the aria-valuetext that turns \"2\" into \"Medium\", the 2.5.7 dragging-alternative rule, and dual-thumb range sliders.",
        level: "Advanced",
        minutes: 22,
        topics: ["role=slider", "aria-valuenow", "aria-valuetext", "Dragging Movements", "Range input"],
        demo: true,
      },
      {
        href: "/guides/accessible-tree-view",
        title: "Accessible Tree View Guide",
        description:
          "A tree view browses and selects nodes in a hierarchy. Learn the role=tree / treeitem / group structure, the roving-tabindex focus model, the context-sensitive Right and Left arrows that expand, collapse, and move between parent and child, aria-expanded, aria-selected, aria-level / setsize / posinset, single vs multi-select, and when a nested list of links is the better choice.",
        level: "Advanced",
        minutes: 22,
        topics: ["role=tree", "treeitem", "Roving tabindex", "aria-expanded", "aria-level"],
        demo: true,
      },
      {
        href: "/guides/accessible-data-grid",
        title: "Accessible Data Grid Guide",
        description:
          "A data grid is a table the user operates, not one they read. Learn the role=grid / row / gridcell structure built on a real <table>, two-dimensional arrow-key navigation, roving tabindex, the two focus modes (Enter to enter a cell, Escape to leave), editable cells, selection, and aria-rowcount / rowindex / colindex for virtualized grids, plus when a plain semantic table is the better choice.",
        level: "Advanced",
        minutes: 24,
        topics: ["role=grid", "gridcell", "2-D navigation", "Actionable mode", "aria-rowindex"],
        demo: true,
      },
      {
        href: "/guides/accessible-listbox",
        title: "Accessible Listbox Guide",
        description:
          "A listbox lets a user pick one or several choices from a set. Learn the role=listbox / option / group structure, single-select where selection follows focus, multi-select with aria-multiselectable and Space to toggle, aria-selected, the roving-tabindex vs aria-activedescendant focus choice, grouped and disabled options, type-ahead, and when a group of checkboxes or a native select is the better choice.",
        level: "Advanced",
        minutes: 20,
        topics: ["role=listbox", "option", "aria-selected", "Multi-select", "Selection follows focus"],
        demo: true,
      },
      {
        href: "/guides/accessible-tooltip",
        title: "Accessible Tooltip & Toggletip Guide",
        description:
          "A tooltip and a toggletip look alike but are two different patterns, and choosing the wrong one is a common cause of broken hover help. Learn the fork: a tooltip is a supplement wired with aria-describedby that shows on hover and focus and holds only plain text, while a toggletip is a button plus a live region that reveals requested information. Covers role=tooltip, why the title attribute is not a tooltip, the rule that a tooltip can never hold a link or button, naming an icon-only control, touch and reflow, mapped to WCAG 1.4.13.",
        level: "Intermediate",
        minutes: 18,
        topics: ["role=tooltip", "Toggletip", "aria-describedby", "1.4.13", "Hover or focus"],
        demo: true,
      },
      {
        href: "/guides/accessible-notifications",
        title: "Accessible Notifications & Toasts Guide",
        description:
          "A toast asks a screen reader user to hear a message and act on it before it disappears, and those demands pull against each other. Learn the two questions that pick the pattern, the live region that must exist before the message, the role=status versus role=alert politeness fork, why auto-dismiss collides with WCAG 2.2.1, why a toast never steals focus, stacking without flooding, and status that never rides on color alone. Copy-ready HTML, JavaScript, and React mapped to WCAG 4.1.3.",
        level: "Intermediate",
        minutes: 20,
        topics: ["role=status", "role=alert", "aria-live", "Auto-dismiss", "4.1.3"],
        demo: true,
      },
    ],
  },
  {
    slug: "foundations",
    label: "Forms, keyboard and focus",
    blurb: "The semantic structure and core interaction layer every accessible interface depends on.",
    guides: [
      {
        href: "/guides/accessible-forms",
        title: "Accessible Forms Guide",
        description:
          "Build forms everyone can complete. Labels, required fields, inline validation, accessible error messages tied with aria-describedby, fieldset grouping, autocomplete, and multi-step patterns. Mapped to WCAG 2.2 AA, with copy-ready code.",
        level: "Intermediate",
        minutes: 22,
        topics: ["Labels", "Validation", "Error Messages", "WCAG 3.3.x"],
        demo: true,
      },
      {
        href: "/guides/accessible-form-validation",
        title: "Accessible Form Validation & Error Handling",
        description:
          "Error handling is where forms fail. Learn when to validate (submit vs blur vs keystroke), tying an error to its field with aria-invalid and aria-describedby, the error-summary pattern with focus management, announcing errors through live regions without double-speaking, error suggestion and prevention, and WCAG 2.2's Redundant Entry and Accessible Authentication. Mapped to WCAG 3.3.1 through 3.3.9.",
        level: "Intermediate",
        minutes: 24,
        topics: ["When to validate", "aria-invalid", "Error summary", "Redundant Entry", "3.3.8 Auth"],
        demo: true,
      },
      {
        href: "/guides/keyboard-accessibility",
        title: "Complete Keyboard Accessibility Guide",
        description:
          "Master keyboard accessibility from fundamentals to advanced patterns. Learn focus management, skip navigation links, roving tabindex, and how to identify and fix keyboard traps with hands-on interactive demos.",
        level: "Intermediate",
        minutes: 30,
        topics: ["Focus Management", "Skip Links", "Roving Tabindex", "Keyboard Traps"],
        demo: true,
      },
      {
        href: "/guides/focus-management",
        title: "Focus Management Guide",
        description:
          "The complete guide to managing keyboard focus: tabindex, :focus-visible, moving focus programmatically, focus traps, restoration, roving tabindex, skip links, and route-change focus. Mapped to WCAG 2.2 (2.4.3, 2.4.7, 2.4.11), with copy-ready code.",
        level: "Intermediate",
        minutes: 24,
        topics: ["tabindex", ":focus-visible", "Focus Traps", "Roving Tabindex", "WCAG 2.4.11"],
        demo: true,
      },
      {
        href: "/guides/skip-links",
        title: "Skip Links & Bypass Blocks Guide",
        description:
          "Build a skip link that actually works: the first-focusable HTML, the visually-hidden-until-focused CSS, and the bug where the page scrolls but focus never moves because a script cancelled the jump. Plus landmarks and headings as further ways to bypass blocks, multiple skip links, and skip links in single-page apps and React, mapped to WCAG 2.4.1.",
        level: "Beginner",
        minutes: 18,
        topics: ["Skip Links", "Bypass Blocks", "tabindex -1", "Landmarks", "WCAG 2.4.1"],
        demo: true,
      },
      {
        href: "/guides/landmarks-page-structure",
        title: "ARIA Landmarks & Page Structure Guide",
        description:
          "The two maps a screen reader user navigates by: landmarks and headings. Covers the eight landmark roles and the HTML that provides them, the scoping rule almost everyone misses (header and footer are only landmarks at the top level), the section trap where a section is not a landmark until you name it, one main and naming repeated regions, the heading map and the HTML5 outline myth, and how real screen readers jump around by structure, mapped to WCAG 1.3.1.",
        level: "Beginner",
        minutes: 20,
        topics: ["ARIA Landmarks", "Semantic HTML", "Page Structure", "Heading Levels", "WCAG 1.3.1"],
        demo: true,
      },
      {
        href: "/guides/accessible-breadcrumbs",
        title: "Accessible Breadcrumb Navigation Guide",
        description:
          "A breadcrumb answers to two audiences at once: screen reader users through ARIA, and search engines through BreadcrumbList structured data. Covers the semantic markup (a named nav landmark wrapping an ordered list), marking the current page with aria-current, hiding the separators from assistive technology, keeping the visible trail and the structured data in sync, and truncating long trails on mobile without breaking either, mapped to WCAG 2.4.8.",
        level: "Beginner",
        minutes: 16,
        topics: ["Breadcrumbs", "aria-current", "BreadcrumbList Schema", "nav aria-label", "WCAG 2.4.8"],
        demo: true,
      },
      {
        href: "/guides/accessible-pagination",
        title: "Accessible Pagination Guide",
        description:
          "Pagination is navigation, not a widget: a named nav landmark wrapping a list of controls. Covers giving each control a name that says what it does so \"Go to page 3\" replaces a bare \"3\", marking the current page with aria-current, choosing links or buttons on purpose, the Previous and Next disabled-state trap, hiding the ellipsis while keeping pages reachable, and announcing the change in single-page apps, with the Load More and infinite-scroll alternatives, mapped to WCAG 2.4.4.",
        level: "Beginner",
        minutes: 18,
        topics: ["Pagination", "aria-current", "Link vs Button", "Load More", "WCAG 2.4.4"],
        demo: true,
      },
    ],
  },
  {
    slug: "design",
    label: "Design, content and media",
    blurb: "Color, typography, plain language, charts, tables, media and documents that work for everyone.",
    guides: [
      {
        href: "/guides/accessible-color-palettes",
        title: "Accessible Color Palette Guide",
        description:
          "Create WCAG-aware color systems for real UI states. Learn how to test buttons, cards, forms, alerts, links, charts, focus rings, disabled states, hover states, and dark mode before colors enter your design system.",
        level: "Beginner",
        minutes: 20,
        topics: ["WCAG Contrast", "Design Tokens", "Dark Mode", "UI States"],
        demo: true,
      },
      {
        href: "/guides/color-blind-friendly-design",
        title: "Colour Blind Friendly Design",
        description:
          "Design for colour vision deficiency: never rely on colour alone, underline links, make errors and status clear without colour, choose palettes that hold up, and test them.",
        level: "Intermediate",
        minutes: 15,
        topics: ["WCAG 1.4.1", "Colour blindness", "Okabe-Ito palette", "Vision simulation"],
        demo: true,
      },
      {
        href: "/guides/fix-brand-colors-wcag",
        title: "Brand Colours That Fail WCAG",
        description:
          "Keep the brand colour and change where it goes: dark text on bright fills, a darker ink shade for text, tints, where 3:1 is enough, dark mode variants and usage rules, with worked contrast ratios.",
        level: "Beginner",
        minutes: 10,
        topics: ["WCAG 1.4.3", "WCAG 1.4.11", "Brand colours", "Contrast"],
        demo: true,
      },
      {
        href: "/guides/text-over-images",
        title: "Text Over Images",
        description:
          "Make text over photos, gradients and hero images pass WCAG contrast: measure the worst point, then fix it with overlays, solid panels, halos or a better crop, with copy-ready CSS.",
        level: "Intermediate",
        minutes: 13,
        topics: ["Contrast 1.4.3", "Overlays and scrims", "Hero images", "Forced colours"],
        demo: true,
      },
      {
        href: "/guides/oklch-apca-color-systems",
        title: "OKLCH + APCA Color Systems",
        description:
          "The complete deep-dive on building accessible color systems with OKLCH perceptual lightness, 11-stop scales, APCA grading, color-blindness simulation, and design-token exports to Tailwind, Figma, iOS, and Android.",
        level: "Advanced",
        minutes: 12,
        topics: ["OKLCH", "APCA", "WCAG 3", "Design Tokens", "Color Blindness"],
        demo: true,
      },
      {
        href: "/guides/apca-vs-wcag-contrast",
        title: "APCA vs WCAG 2 Contrast",
        description:
          "The WCAG 2.2 contrast formula and APCA Lc levels side by side, real color pairs where they disagree, APCA's actual status in the WCAG 3 draft, and which to follow in 2026.",
        level: "Intermediate",
        minutes: 10,
        topics: ["APCA", "Contrast Ratio", "WCAG 1.4.3", "WCAG 3", "Dark Mode"],
        demo: true,
      },
      {
        href: "/guides/accessible-typography-wcag",
        title: "Accessible Typography (WCAG 2.2 + 3)",
        description:
          "Build typography systems that meet WCAG 2.2: modular type scales, fluid clamp() sizing, the 1.4.12 text-spacing override test, dyslexia & cognitive research, Flesch-Kincaid scoring, and token exports for every platform.",
        level: "Advanced",
        minutes: 13,
        topics: ["Modular scale", "WCAG 1.4.12", "Fluid typography", "Dyslexia", "Design Tokens"],
        demo: true,
      },
      {
        href: "/guides/cognitive-accessibility",
        title: "Cognitive Accessibility & Plain Language",
        description:
          "Design for the largest and most varied group of disabled users, and the one checkers help least. Plain language and reading level, scannable structure, consistent navigation and help, less reliance on memory, and forgiving forms, mapped to the WCAG 2.2 cognitive criteria (3.2.6 Consistent Help, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication) and the W3C COGA guidance.",
        level: "Intermediate",
        minutes: 26,
        topics: ["Plain language", "Reading level", "Consistent Help 3.2.6", "Redundant Entry 3.3.7", "Memory load"],
        demo: true,
      },
      {
        href: "/guides/how-to-write-alt-text",
        title: "How to Write Alt Text",
        description:
          "Write alt text by what each image does: a decision process, good and bad examples for product photos, logos, icon buttons, charts, tables and art, the markup, and alt text on social media.",
        level: "Beginner",
        minutes: 12,
        topics: ["Alt text", "WCAG 1.1.1", "Decorative images", "Social media alt text"],
        demo: true,
      },
      {
        href: "/guides/accessible-charts",
        title: "Accessible Charts & Data Visualization",
        description:
          "A chart is a picture of data. The accessible version is the data itself, as text. Learn the data table that is the real text alternative, choosing SVG vs canvas vs images, labelling an SVG with role=img and aria-labelledby, never coding a series by color alone, keeping axis labels as scalable text, keyboard-navigable interactive charts and hover-or-focus tooltips, and what charting libraries actually give you.",
        level: "Intermediate",
        minutes: 22,
        topics: ["Data table alternative", "SVG role=img", "Color not alone", "1.4.13 tooltips", "Charting libraries"],
        demo: true,
      },
      {
        href: "/guides/accessible-data-tables",
        title: "Accessible Data Tables",
        description:
          "A data table is accessible when the markup says which cell is a header for which data. Learn the semantic table, caption, and th scope structure, when to use scope vs the headers and id method for complex tables, responsive tables that survive 320px, sortable tables with aria-sort and named row controls, and when a plain table beats an ARIA grid. Includes copy-ready HTML mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 22,
        topics: ["th scope", "caption", "headers/id", "aria-sort", "Responsive tables"],
        demo: true,
      },
      {
        href: "/guides/accessible-email",
        title: "Accessible Email HTML",
        description:
          "Email clients force you into the nested-table, inline-CSS layouts the web abandoned, so email accessibility is about making that table soup read as a linear document. Learn role=\"presentation\" on layout tables, real semantic content inside them, the lang attribute templates forget, alt text that survives blocked images, bulletproof accessible buttons, single-column reflow, dark-mode contrast, and how to test an email with a screen reader, with copy-ready HTML mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 22,
        topics: ["role=presentation", "Alt text", "Bulletproof buttons", "lang attribute", "Dark mode"],
      },
      {
        href: "/guides/accessible-maps",
        title: "Accessible Maps & Geospatial Content",
        description:
          "An interactive map is a picture of spatial data, so the accessible version is usually the same information delivered as text and controls, not the pixels. Learn how to decide what job the map is doing, build the map-plus-list pattern where the list is the source of truth, add titles to embedded maps, make markers and pan and zoom controls keyboard operable, provide a single-pointer alternative to dragging, write alt text for static maps, and make choropleth data maps accessible as charts, with copy-ready HTML mapped to WCAG 2.2.",
        level: "Intermediate",
        minutes: 24,
        topics: ["Map + list pattern", "iframe title", "Keyboard pan/zoom", "Marker names", "Data maps"],
        demo: true,
      },
      {
        href: "/guides/accessible-video-player",
        title: "Accessible Video & Media Players",
        description:
          "Accessible media is a stack of parallel alternatives: captions turn the audio into text, audio description turns the picture into sound, and a transcript covers everyone. Learn which alternatives your media owes (prerecorded vs live, audio vs picture), captions vs subtitles, WebVTT and the <track> element, when audio description is required, keyboard-operable players that never autoplay sound, embedded YouTube/Vimeo, and React.",
        level: "Intermediate",
        minutes: 24,
        topics: ["Captions vs subtitles", "Transcripts", "Audio description", "WebVTT & track", "Keyboard player"],
        demo: true,
      },
      {
        href: "/guides/pdf-accessibility",
        title: "How to Make PDFs Accessible",
        description:
          "Complete guide to accessible PDFs: tags, headings, reading order, alt text, and PDF/UA conformance, plus how to test documents before you publish them.",
        level: "Intermediate",
        minutes: 25,
        topics: ["Tagged PDF", "PDF/UA", "Reading Order", "Testing"],
      },
      {
        href: "/guides/accessible-word-documents",
        title: "Accessible Word Documents",
        description:
          "Make a Word document accessible step by step: title, language, heading styles, real lists, alt text, tables with header rows, link text, contrast and tagged PDF export, with a printable checklist.",
        level: "Beginner",
        minutes: 20,
        topics: ["Heading styles", "Alt text", "Tables", "PDF export"],
      },
      {
        href: "/guides/accessible-powerpoint-presentations",
        title: "Accessible PowerPoint Presentations",
        description:
          "Make PowerPoint accessible: unique slide titles, reading order, alt text for pictures and charts, tables, contrast, captions and PDF export, plus presenting with live subtitles and a checklist.",
        level: "Beginner",
        minutes: 22,
        topics: ["Slide titles", "Reading order", "Alt text", "Captions"],
      },
    ],
  },
  {
    slug: "frameworks",
    label: "Frameworks and platforms",
    blurb: "Framework-specific accessibility for React, Angular, Vue, Svelte, native mobile, and AI-powered chat features.",
    guides: [
      {
        href: "/guides/react-accessibility",
        title: "React Accessibility Guide",
        description:
          "Build accessible React apps: semantic JSX, focus management on route changes, accessible modals, ARIA in JSX, live-region announcements, forms with useId, and a testing workflow with eslint-plugin-jsx-a11y, jest-axe, and Playwright. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 20,
        topics: ["React", "Focus Management", "ARIA in JSX", "useId", "jest-axe"],
      },
      {
        href: "/guides/angular-accessibility",
        title: "Angular Accessibility Guide",
        description:
          "Build accessible Angular apps: semantic templates, ARIA binding with [attr.aria-*], focus management on router navigation, dialogs with cdkTrapFocus, LiveAnnouncer for dynamic updates, accessible reactive forms, and testing with @angular-eslint, jasmine-axe, and Playwright. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 20,
        topics: ["Angular", "CDK a11y", "[attr.aria-*]", "Router Focus", "LiveAnnouncer"],
      },
      {
        href: "/guides/vue-accessibility",
        title: "Vue Accessibility Guide",
        description:
          "Build accessible Vue 3 apps: semantic templates, reactive :aria-* binding, focus on Vue Router navigation, dialogs with Teleport, live regions that actually announce, the $attrs fallthrough fix, accessible forms, and testing with eslint-plugin-vuejs-accessibility and vitest-axe. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 20,
        topics: ["Vue 3", ":aria-*", "$attrs", "Teleport", "vitest-axe"],
      },
      {
        href: "/guides/svelte-accessibility",
        title: "Svelte Accessibility Guide",
        description:
          "Build accessible Svelte 5 and SvelteKit apps: the compiler's built-in a11y warnings, reactive ARIA with runes, focus traps packaged as use: actions, SvelteKit route announcements and focus, live regions that announce, accessible forms, and testing with svelte-check and vitest-axe. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 22,
        topics: ["Svelte 5", "a11y warnings", "use: actions", "SvelteKit", "svelte-check"],
      },
      {
        href: "/guides/mobile-accessibility",
        title: "Mobile Accessibility Guide",
        description:
          "Build accessible mobile apps and mobile web: touch target sizing, pointer gestures and cancellation, orientation and text scaling, native iOS (UIKit & SwiftUI), native Android (View & Jetpack Compose), mobile web, and VoiceOver + TalkBack testing. Mapped to WCAG 2.2 AA and WCAG2ICT.",
        level: "Intermediate",
        minutes: 24,
        topics: ["iOS", "Android", "Touch Targets", "SwiftUI", "Compose"],
        demo: true,
      },
      {
        href: "/guides/accessible-ai-chat",
        title: "Accessible AI Chat Interfaces & Conversational UI",
        description:
          "Build accessible AI chat and chatbot interfaces: announce streaming responses without flooding the screen reader, structure the message log, keep focus in the composer, make Send, Stop, and per-message actions keyboard-operable, and render AI output as semantic HTML. Mapped to WCAG 2.2 with copy-ready React.",
        level: "Intermediate",
        minutes: 22,
        topics: ["AI Chat", "Streaming", "Live Regions", "WCAG 4.1.3"],
        demo: true,
      },
    ],
  },
  {
    slug: "testing",
    label: "Testing and auditing",
    blurb: "Audit any site and pick the right tools, from automated scanners to hands-on manual review.",
    guides: [
      {
        href: "/guides/how-to-audit-website-accessibility",
        title: "How to Audit a Website for Accessibility",
        description:
          "A nine-step process for performing a WCAG 2.2 Level AA audit on any website. Combines automated scanning, keyboard testing, screen reader review, and AI-assisted remediation, with a copy-ready checklist.",
        level: "Beginner",
        minutes: 15,
        topics: ["WCAG Audit", "Testing", "Remediation", "Checklist"],
      },
      {
        href: "/guides/what-to-expect-accessibility-audit",
        title: "What to Expect From an Accessibility Audit",
        description:
          "An audit from first call to retest: scoping questions, the access you provide, what testing covers, realistic timelines, the order to fix things in, what you can skip and the red flags before you sign.",
        level: "Beginner",
        minutes: 12,
        topics: ["Audit Process", "Scoping", "Retests", "Hiring"],
      },
      {
        href: "/guides/accessibility-audit-report",
        title: "What a Good Accessibility Audit Report Contains",
        description:
          "Every part of an audit report and whether you actually need it: scope, sample, method, findings, severity and retests, plus a finding written badly and well, and the signs of a scan sold as an audit.",
        level: "Beginner",
        minutes: 12,
        topics: ["Audit Reports", "Findings", "Severity", "WCAG-EM"],
      },
      {
        href: "/guides/ai-accessibility-audit",
        title: "AI Accessibility Audit",
        description:
          "How AI-assisted audits compare to manual audits and automated scanners. Use cases for developers, QA, and compliance teams, plus a side-by-side breakdown of cost, speed, and coverage.",
        level: "Beginner",
        minutes: 12,
        topics: ["AI Audit", "WCAG", "Automation", "Workflow"],
      },
      {
        href: "/guides/automated-vs-manual-accessibility-testing",
        title: "Automated vs Manual Accessibility Testing",
        description:
          "What automated scanners actually catch, what only manual testing finds, and how to combine both into a workflow that holds up in an audit.",
        level: "Beginner",
        minutes: 20,
        topics: ["Automated Testing", "Manual Testing", "CI", "Workflow"],
      },
      {
        href: "/guides/axe-vs-wave",
        title: "axe vs WAVE: Testing Tools Compared",
        description:
          "A factual comparison of the two most popular accessibility testing tools: strengths, workflows, pricing, and when to use each (or both).",
        level: "Beginner",
        minutes: 15,
        topics: ["axe", "WAVE", "Tool Comparison", "Testing"],
      },
      {
        href: "/guides/accessibility-testing-ci-cd",
        title: "Accessibility Testing in CI/CD",
        description:
          "Working setups for axe with Playwright and Cypress, jest-axe, Pa11y CI and Lighthouse CI, a GitHub Actions workflow, a rollout plan that does not block every merge, and what automation misses.",
        level: "Intermediate",
        minutes: 14,
        topics: ["CI/CD", "axe-core", "Playwright", "Pa11y", "GitHub Actions"],
      },
      {
        href: "/guides/accessibility-tool-pricing",
        title: "Accessibility Testing Tool Pricing (2026)",
        description:
          "What testing and monitoring tools cost, taken only from vendors' own pricing pages: free engines, Pope Tech, WAVE API, SortSite, Stark, BrowserStack, the quote-only platforms and overlays.",
        level: "Beginner",
        minutes: 8,
        topics: ["Pricing", "Testing Tools", "Monitoring", "Buyer's Guide"],
      },
    ],
  },
  {
    slug: "screen-readers",
    label: "Screen reader testing",
    blurb: "Test with the screen readers real users run: NVDA, JAWS, VoiceOver, and TalkBack.",
    guides: [
      {
        href: "/guides/screen-reader-testing",
        title: "Screen Reader Testing Guide",
        description:
          "A practical guide to testing your websites and applications with the most popular screen readers. Covers NVDA and JAWS on Windows, VoiceOver on macOS and iOS, and TalkBack on Android with step-by-step workflows.",
        level: "Intermediate",
        minutes: 35,
        topics: ["NVDA", "JAWS", "VoiceOver", "TalkBack"],
      },
      {
        href: "/guides/nvda-vs-jaws",
        title: "NVDA vs JAWS: Which Screen Reader to Test With",
        description:
          "2026 usage from WebAIM's survey #11, current versions and prices, the browse mode and forms mode differences that change test results, and a test order for your team.",
        level: "Beginner",
        minutes: 9,
        topics: ["NVDA", "JAWS", "Screen Readers", "WebAIM Survey", "Testing"],
      },
      {
        href: "/guides/nvda-screen-reader-testing",
        title: "NVDA Screen Reader Testing Guide",
        description:
          "The complete guide to testing with NVDA, the free Windows screen reader: install and configure it, master browse vs focus mode, use the NVDA modifier key and Elements List, and run a repeatable testing workflow with a full keyboard command cheat sheet. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 18,
        topics: ["NVDA", "Browse Mode", "Focus Mode", "Cheat Sheet", "WCAG 4.1.2"],
      },
      {
        href: "/guides/jaws-screen-reader-testing",
        title: "JAWS Screen Reader Testing Guide",
        description:
          "The complete guide to testing with JAWS, the most widely used Windows screen reader: install it in demo mode, master the JAWS key, the Virtual Cursor and Forms Mode, quick navigation keys, and run a repeatable testing workflow with a full command cheat sheet. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 18,
        topics: ["JAWS", "Virtual Cursor", "Forms Mode", "Cheat Sheet", "WCAG 4.1.2"],
      },
      {
        href: "/guides/voiceover-screen-reader-testing",
        title: "VoiceOver Screen Reader Testing Guide",
        description:
          "The complete guide to testing with VoiceOver, Apple's built-in screen reader on macOS and iOS: turn it on, master the VO keys and the Rotor, use iPhone gestures, and run a repeatable testing workflow with full macOS and iOS command cheat sheets. Mapped to WCAG 2.2 AA.",
        level: "Intermediate",
        minutes: 18,
        topics: ["VoiceOver", "macOS", "iOS", "Rotor", "WCAG 4.1.2"],
      },
      {
        href: "/guides/talkback-screen-reader-testing",
        title: "TalkBack Screen Reader Testing Guide",
        description:
          "The complete guide to testing with TalkBack, Android's built-in screen reader: turn it on, master explore by touch, swipe navigation, reading controls, and multi-finger gestures, and run a repeatable mobile testing workflow. Mapped to WCAG 2.2 AA, including Target Size and Pointer Gestures.",
        level: "Intermediate",
        minutes: 18,
        topics: ["TalkBack", "Android", "Explore by Touch", "Reading Controls", "WCAG 2.5.8"],
      },
    ],
  },
  {
    slug: "standards",
    label: "Standards and compliance",
    blurb: "Understand what WCAG 2.2 actually requires, and how the versions differ, before you build.",
    guides: [
      {
        href: "/guides/wcag-2-2-aa-requirements",
        title: "WCAG 2.2 Level AA Requirements: Complete List",
        description:
          "What WCAG 2.2 AA conformance actually requires: all 55 Level A and AA success criteria in one checklist grouped by POUR principle, why AA is the legal standard worldwide, and how to verify conformance.",
        level: "Beginner",
        minutes: 15,
        topics: ["WCAG 2.2 AA", "Checklist", "Conformance", "Legal Standard"],
      },
      {
        href: "/guides/wcag-2-1-vs-2-2",
        title: "WCAG 2.1 vs 2.2: What Changed",
        description:
          "Every difference between WCAG 2.1 and 2.2: the 9 new success criteria, the removal of 4.1.1 Parsing, a side-by-side comparison table, the legal context, and a practical migration plan from 2.1 AA to 2.2 AA.",
        level: "Beginner",
        minutes: 12,
        topics: ["WCAG 2.2", "New Criteria", "Migration", "Comparison"],
      },
      {
        href: "/guides/vpat-accessibility-conformance-report",
        title: "VPAT & Accessibility Conformance Reports",
        description:
          "The procurement document demystified: VPAT versus ACR, the four editions and who asks for each, how to read one before you buy, how to produce one that survives scrutiny, and why European buyers now ask for the EN 301 549 edition.",
        level: "Intermediate",
        minutes: 14,
        topics: ["VPAT", "ACR", "Procurement", "EN 301 549"],
      },
      {
        href: "/guides/accessibility-maturity-model",
        title: "W3C Accessibility Maturity Model",
        description:
          "The W3C model's seven dimensions and four levels from Inactive to Optimize, how to run an assessment with evidence, and how to turn the results into a roadmap.",
        level: "Intermediate",
        minutes: 14,
        topics: ["W3C maturity model", "Maturity levels", "Proof points", "Procurement"],
      },
      {
        href: "/guides/vpat-request-deadline",
        title: "Customer Asked for a VPAT by Friday?",
        description:
          "What to send this week when a deal is blocked on a VPAT or accessibility questionnaire: a realistic timeline, how to fill in an honest ACR, the roadmap to send with it, and what not to do.",
        level: "Beginner",
        minutes: 11,
        topics: ["VPAT", "ACR", "Procurement", "Deadlines"],
      },
      {
        href: "/guides/accessibility-rfp-clauses",
        title: "Accessibility Clauses for a Redesign Brief or RFP",
        description:
          "Twelve copyable clauses for a website redesign brief or RFP, with US, UK and EU wording: the standard to name, evidence and acceptance testing, fixes at the agency's cost, warranty, CMS authoring and handover.",
        level: "Intermediate",
        minutes: 14,
        topics: ["Procurement", "RFP", "Contracts", "WCAG 2.2"],
      },
    ],
  },
  {
    slug: "law",
    label: "Law and litigation",
    blurb: "The lawsuits, settlements and compliance deadlines shaping web accessibility in 2026.",
    guides: [
      {
        href: "/guides/ada-demand-letter",
        title: "Received an ADA Website Demand Letter?",
        description:
          "What the letter means, what to do in the first 72 hours and the next 30 days, the mistakes that turn a letter into a lawsuit, and where an audit helps.",
        level: "Beginner",
        minutes: 8,
        topics: ["Demand Letters", "ADA", "Litigation", "Next Steps"],
      },
      {
        href: "/guides/eaa-complaint-notice",
        title: "Got an EAA Complaint or Regulator Notice?",
        description:
          "What to do when a customer, a consumer body or a national authority raises the European Accessibility Act: your first 7 days, how to answer an authority, who enforces it in 11 countries, and the penalties.",
        level: "Beginner",
        minutes: 13,
        topics: ["EAA", "Enforcement", "Penalties", "Next Steps"],
      },
      {
        href: "/guides/fashion-nova-accessibility-settlement",
        title: "Fashion Nova's Proposed $5.15M Accessibility Settlement",
        description:
          "Where Alcazar v. Fashion Nova stands: a proposed $5.15 million class settlement that the Department of Justice opposed and the court has not approved. What the proposal contains and what online retailers can take from it.",
        level: "Beginner",
        minutes: 10,
        topics: ["Case Study", "Unruh Act", "E-Commerce", "Settlements"],
      },
      {
        href: "/guides/ada-website-lawsuit-cost",
        title: "How Much Does an ADA Website Lawsuit Cost?",
        description:
          "A data-backed breakdown of what a web accessibility lawsuit really costs in 2026 (from $1K demand letters to a $5.15M class action), what drives the number up or down, and why proactive remediation is almost always the cheaper path.",
        level: "Beginner",
        minutes: 10,
        topics: ["Settlement Costs", "ADA", "Risk", "ROI"],
      },
      {
        href: "/guides/accessibility-audit-cost",
        title: "How Much Does a Web Accessibility Audit Cost?",
        description:
          "The honest buying guide: attributed market ranges, why quotes vary so wildly, the structural factors that actually drive price, why an automated scan is a different product, and the UK and Ireland legal drivers behind the spend.",
        level: "Beginner",
        minutes: 12,
        topics: ["Audit Pricing", "UK & Ireland", "Scoping", "Buying"],
      },
      {
        href: "/guides/how-to-write-an-accessibility-statement",
        title: "How to Write an Accessibility Statement",
        description:
          "Three legal regimes, one page: the mandatory PSBAR model for UK public bodies, the EU model statement for the public sector, and the EAA information duty for private companies. What every good statement contains and the mistakes that create risk.",
        level: "Beginner",
        minutes: 14,
        topics: ["Statements", "PSBAR", "EAA", "Templates"],
      },
      {
        href: "/guides/ai-accessibility-lawsuits",
        title: "How AI Is Fueling ADA Website Lawsuits in 2026",
        description:
          "AI drafting tools and free scanners have lowered the cost of filing a web accessibility lawsuit. Federal pro se ADA Title III filings grew about 40% in 2025 over 2024 (Seyfarth Shaw), which is growth and not a share of cases. What the numbers say and how to protect your site.",
        level: "Beginner",
        minutes: 10,
        topics: ["AI", "Litigation Trends", "Pro Se", "2026"],
      },
      {
        href: "/guides/doj-title-ii-deadline-extension",
        title: "DOJ Title II Deadline Extension",
        description:
          "What the April 20, 2026 DOJ interim final rule changed: Title II web compliance moved to April 26, 2027 and April 26, 2028, and the WCAG 2.1 AA standard stayed the same. Plus where the NFB v. DOJ challenge to the extension stands.",
        level: "Intermediate",
        minutes: 12,
        topics: ["ADA Title II", "WCAG 2.1 AA", "Public Sector", "Editorial"],
      },
      {
        href: "/guides/section-504-web-accessibility-deadline",
        title: "Section 504 Web Accessibility Deadline",
        description:
          "HHS moved the Section 504 web deadlines to May 11, 2027 and May 10, 2028. Who's covered, what WCAG 2.1 AA requires, what still applies today, and how to use the extra time.",
        level: "Intermediate",
        minutes: 13,
        topics: ["Section 504", "Healthcare", "HHS", "WCAG 2.1 AA"],
      },
    ],
  },
  {
    slug: "overlays",
    label: "Accessibility overlays",
    blurb: "Why accessibility overlay widgets fall short, and what to do instead.",
    guides: [
      {
        href: "/guides/accessibility-overlays",
        title: "Accessibility Overlays: Why They Fail",
        description:
          "An evidence-based look at accessibility overlay widgets: what they can and cannot fix, the lawsuit data on overlay-equipped sites, and what to do instead.",
        level: "Beginner",
        minutes: 20,
        topics: ["Overlays", "Widgets", "Lawsuit Risk", "Remediation"],
      },
      {
        href: "/guides/accessibility-overlay-alternatives",
        title: "Accessibility Overlay Alternatives",
        description:
          "Real alternatives to overlay widgets ranked by effort and impact: remediation, automated testing in CI, professional audits, and training, with a cost comparison.",
        level: "Beginner",
        minutes: 20,
        topics: ["Overlays", "Remediation", "Cost Comparison", "Migration"],
      },
      {
        href: "/guides/accessibility-overlays-eu-uk-law",
        title: "Do Overlays Meet the EAA and UK Law?",
        description:
          "The legal answer on accessibility overlays in Europe: why a widget does not change WCAG conformance, what the European Disability Forum reports, the obligation-of-result principle, and the litigation data on sued overlay customers.",
        level: "Beginner",
        minutes: 11,
        topics: ["Overlays", "EAA", "Equality Act", "Legal"],
      },
    ],
  },
  {
    slug: "certification",
    label: "Certification",
    blurb: "The IAAP CPACC and WAS exams: what they cost, when they run, who can apply and how to prepare.",
    guides: [
      {
        href: "/guides/cpacc-certification",
        title: "CPACC Certification, Explained",
        description:
          "Fees, all six 2027 exam sessions with their deadlines, who can apply, how the exam is scored, retakes, and an honest view of when it is worth the money.",
        level: "Beginner",
        minutes: 8,
        topics: ["CPACC", "IAAP", "Certification", "Exam dates", "Cost", "Passing score"],
      },
      {
        href: "/guides/was-certification",
        title: "WAS Certification, Explained",
        description:
          "The Web Accessibility Specialist exam: the experience rule that stops many applications, fees, 2027 dates, what the questions ask of you, and scoring.",
        level: "Intermediate",
        minutes: 8,
        topics: ["WAS", "IAAP", "Web Accessibility Specialist", "Certification", "CPWA"],
      },
      {
        href: "/guides/cpacc-vs-was",
        title: "CPACC or WAS: Which to Take First",
        description:
          "The two IAAP exams side by side: what each one tests, which fits your job, what both cost together and how they become the CPWA.",
        level: "Beginner",
        minutes: 5,
        topics: ["CPACC", "WAS", "CPWA", "Comparison", "Career"],
      },
      {
        href: "/guides/cpacc-study-guide",
        title: "CPACC Study Guide",
        description:
          "What each of the three domains asks of you, the points people mix up, a six-week plan with hours, and how to use practice tests.",
        level: "Beginner",
        minutes: 9,
        topics: ["CPACC", "Study plan", "Body of Knowledge", "Exam preparation"],
      },
      {
        href: "/guides/was-study-guide",
        title: "WAS Study Guide",
        description:
          "What each domain asks of you, six exercises on real pages, the points people mix up, and an eight-week plan that is half practice.",
        level: "Intermediate",
        minutes: 9,
        topics: ["WAS", "Study plan", "WCAG 2.2", "ARIA", "Exam preparation"],
      },
    ],
  },
]

export const allGuides = guideCategories.flatMap((category) => category.guides)
export const guidesWithDemo = allGuides.filter((guide) => guide.demo)
