// The public corrections log shown on /corrections-policy.
//
// One entry per factual correction: the page, what it said, and what it says
// now. Wording changes that do not alter meaning do not belong here (see the
// "Minor changes" section of the policy).
//
// Rules for editing:
// - Add new entries at the top of the array, newest date first.
// - `date` is the day the correction was made, YYYY-MM-DD.
// - `route` must be a page on this site. The page title is shown as the link
//   text, so write `page` the way a reader would recognise it.
// - Say what was wrong and what replaced it, in one sentence each way. Name the
//   source the corrected statement rests on where there is room.
// - No em or en dashes in any string.

export interface CorrectionEntry {
  /** YYYY-MM-DD */
  date: string
  route: string
  page: string
  change: string
}

export const correctionsLog: CorrectionEntry[] = [
  /* ---------------- 28 December 2026: blog posts corrected on the live blog ---------------- */
  {
    date: "2026-12-28",
    route: "/blog/midterms-2026-ada-website-enforcement-outlook",
    page: "Blog: Democrats Won Congress and DOJ's Civil Rights Chief Resigned",
    change:
      "The list of pending federal bills left out H.R. 7328, the Protecting Small Businesses from Predatory Website Lawsuits Act, and did not say that the House Judiciary Committee ordered H.R. 6453 reported, as amended, by 16 votes to 8 on 26 March 2026. Both were added, and the list no longer reads as complete. Source: the bill status records and bill texts on govinfo, read on 28 December 2026.",
  },
  {
    date: "2026-12-28",
    route: "/blog/web-accessibility-lawsuits-2026-midyear-numbers",
    page: "Blog: On Track for 6,000 Lawsuits",
    change:
      "The post gave UsableNet's 2025 total as 4,928 web accessibility lawsuits. UsableNet's tracker now gives 5,114 (3,210 in federal courts and 1,904 in New York and California state courts), and the post and its description now use that figure. Source: UsableNet's lawsuit tracker, read on 28 December 2026.",
  },
  {
    date: "2026-12-28",
    route: "/blog/nfb-v-doj-title-ii-deadline-extension-lawsuit",
    page: "Blog: NFB v. DOJ, Could a Court Restore the Original Deadlines?",
    change:
      "The post's account of the docket stopped at entry 18, the order of 13 November 2026. It now records the two entries dated 25 November 2026, says the public copy does not show who filed them, and says no ruling appears as of 28 December 2026. Source: CourtListener's copy of the docket, last updated on 1 December 2026.",
  },
  /* ---------------- 28 December 2026: errors found while building new pages and checking old ones against the sources ---------------- */
  {
    date: "2026-12-28",
    route: "/tools/url-accessibility-auditor",
    page: "URL Accessibility Auditor",
    change:
      "The auditor failed any field whose label had an asterisk or the word required but no required attribute, and said screen readers do not announce it. A label that says required is read with its field, and W3C technique H90 accepts it for WCAG 3.3.2, so the check now reports only an asterisk the form does not explain, for review. The keyboard pass also no longer fails a text field whose only focus indicator is its text cursor, which W3C's Understanding document for 2.4.7 gives as an example of a visible indicator.",
  },
  {
    date: "2026-12-28",
    route: "/tools/focus-order-checker",
    page: "Focus Order Checker",
    change:
      "The checker failed a text field whose only focus indicator is its text cursor and said the cursor is not counted. W3C's Understanding document for 2.4.7 gives that cursor as an example of a visible focus indicator, so a text field that shows its cursor now passes. A cursor that is transparent or moved out of the field still fails, and a read-only field is left for a person to check.",
  },
  {
    date: "2026-12-28",
    route: "/research/accessibility-lawsuits",
    page: "Accessibility lawsuit tracker",
    change:
      "UsableNet's count for November 2026 was given as 405; its tracker now shows 424 as the final figure. Its 2025 total was given as 4,928; UsableNet has restated it to 5,114 (3,210 in federal courts and 1,904 in New York and California state courts). The page also said the monthly count covers federal courts plus New York and California state courts; the tracker now names New York, California and Florida state courts and select federal district courts, so the page no longer presents November as a like for like fall from October. Source: UsableNet's lawsuit tracker, read on 28 December 2026.",
  },
  {
    date: "2026-12-28",
    route: "/research/web-accessibility-statistics",
    page: "Web accessibility statistics 2026",
    change:
      "The answer on 2025 lawsuits gave UsableNet's combined federal and state count as 4,928. UsableNet has since restated it to 5,114, and the page now says so. Source: UsableNet's lawsuit tracker, read on 28 December 2026.",
  },
  {
    date: "2026-12-28",
    route: "/industries/ecommerce",
    page: "Ecommerce accessibility",
    change:
      "The page said retail and e-commerce drew around 3,450 of the 4,928 lawsuits UsableNet counted for 2025. UsableNet has since restated the total to 5,114, so the page now says around 3,600 of 5,114 (70% of the total, to the nearest 50). Its note on the EAA exemption now says a micro-enterprise needs to meet only one of the two money tests.",
  },
  {
    date: "2026-12-28",
    route: "/industries/finance",
    page: "Finance accessibility",
    change:
      "UsableNet's combined federal and state lawsuit count for 2025 was given as 4,928. UsableNet has since restated it to 5,114, and the page now uses that figure.",
  },
  {
    date: "2026-12-28",
    route: "/compliance/ada",
    page: "ADA compliance",
    change:
      "UsableNet's combined federal and state lawsuit count for 2025 was given as 4,928. UsableNet has since restated it to 5,114, and the page now uses that figure.",
  },
  {
    date: "2026-12-28",
    route: "/compliance/california",
    page: "California accessibility law",
    change:
      "UsableNet's combined federal and state lawsuit count for 2025 was given as 4,928. UsableNet has since restated it to 5,114, and the page now uses that figure.",
  },
  {
    date: "2026-12-28",
    route: "/guides/fashion-nova-accessibility-settlement",
    page: "Fashion Nova accessibility settlement",
    change:
      "UsableNet's combined federal and state lawsuit count for 2025 was given as 4,928. UsableNet has since restated it to 5,114, and the page now uses that figure.",
  },
  {
    date: "2026-12-28",
    route: "/guides/accessibility-overlays",
    page: "Accessibility overlays",
    change:
      "The guide quoted UsableNet's November 2026 count as 405 lawsuits. The tracker's final figure is 424, and the guide now quotes that. The 2025 total it cites is now UsableNet's restated 5,114.",
  },
  {
    date: "2026-12-28",
    route: "/compliance/title-ii",
    page: "ADA Title II web accessibility hub",
    change:
      "The date finder told every state government its date was 26 April 2027 because every state has more than 50,000 people. The rule counts American Samoa and the Northern Mariana Islands as States (42 U.S.C. 12103(2), 28 CFR 35.104), and their 2020 Census counts were 49,710 and 47,329, so their date is 26 April 2028 under 28 CFR 35.200(b)(2). The finder now asks a state or territory for its population.",
  },
  {
    date: "2026-12-28",
    route: "/research/accessibility-laws",
    page: "Accessibility laws by jurisdiction",
    change:
      "The dataset cited the CVAA as 47 U.S.C. 255 and 617 to 619. Section 255 comes from the Telecommunications Act of 1996, and the video provisions were missing. It now reads 47 U.S.C. 303(u), (z), (aa), (bb); 613; 617 to 620, checked against the United States Code.",
  },
  {
    date: "2026-12-28",
    route: "/tools/alt-text-generator",
    page: "AI alt text generator",
    change:
      "The platform check enforced alt text limits of 2,200 characters for Instagram, 500 for Facebook and 300 for LinkedIn. None of those comes from the platforms: the Instagram, Facebook and LinkedIn help pages give no number, and LinkedIn states 4,086 characters only for a field of its API. The check now enforces a limit only where the platform states one (X 1,000, Pinterest 500, LinkedIn's API 4,086) and labels its suggested lengths as our own.",
  },
  {
    date: "2026-12-28",
    route: "/research/accessibility-statements-2026",
    page: "State of Accessibility Statements 2026",
    change:
      "The second sample was called FTSE 100 constituents. It is 127 websites that Wikidata lists for current and former FTSE 100 companies: some companies appear more than once, and eleven of the 53 statements found belong to companies that were not in the index on 2 September 2026, by FTSE Russell's record of additions and deletions. The group has been renamed and the figures are unchanged, because the published data cannot be split by company; they are not a rate for the FTSE 100.",
  },
  {
    date: "2026-12-28",
    route: "/cases/maguire-v-socog",
    page: "Maguire v. Sydney Organising Committee for the Olympic Games",
    change:
      "The section on what came after stopped at the Commission's 2010 advisory notes and said no version read mentions the case. The Australian Human Rights Commission's Guidelines on equal access to digital goods and services, published in April 2025 as an update of those notes, summarise Maguire (No 2) in their first chapter, and the page now says so.",
  },
  {
    date: "2026-12-28",
    route: "/tools/eaa-scope-checker",
    page: "EAA Scope Checker",
    change:
      "The checker applied one consumer question to products and services alike and said business-to-business sales do not count. Article 2(1) of Directive (EU) 2019/882 covers the listed products when they are placed on the EU market, whoever buys them, so the checker now asks about products first and applies the consumer test to services only. It offered two of the five product categories; it now offers all five, so a microenterprise that makes e-readers or audiovisual or communications equipment is no longer told it is exempt (Article 4(5) exempts only microenterprises providing services). The microenterprise test named turnover only; Article 3(23) is fewer than 10 persons and an annual turnover or an annual balance sheet total of no more than EUR 2 million.",
  },
  {
    date: "2026-12-28",
    route: "/checklists/eaa",
    page: "EAA readiness checklist",
    change:
      "The FAQ said an agency with 8 staff and EUR 3 million turnover is not a microenterprise; under Article 3(23) it still is one if its balance sheet total is EUR 2 million or less. The disproportionate burden answer left out that a service provider must renew the assessment when the authority asks (Article 14(5)(b)). A checklist note defined net cost; Annex VI lists the cost elements but does not define the term. The note that crossing either threshold ends the exemption now says it ends at 10 persons, or when both turnover and balance sheet total exceed EUR 2 million.",
  },
  {
    date: "2026-12-28",
    route: "/compliance/eaa",
    page: "European Accessibility Act (EAA)",
    change:
      "The guide said the micro-enterprise exemption is per legal entity. The Directive does not say that: Recital 53 points to Commission Recommendation 2003/361/EC, which counts partner and linked enterprises. The definition now follows Article 3(23): fewer than 10 persons, and an annual turnover or an annual balance sheet total of no more than EUR 2 million. The disproportionate burden paragraph left out that service providers must renew the assessment at least every five years (Article 14(5)(c)).",
  },
  {
    date: "2026-12-28",
    route: "/compliance/eaa-ireland",
    page: "EAA compliance in Ireland",
    change:
      "The page defined a microenterprise by headcount and turnover only; Regulation 2 of S.I. No. 636 of 2023 also allows an annual balance sheet total of no more than EUR 2 million. It said the Regulations cover products sold to consumers; Regulation 3(1) covers the listed products when they are placed on the market, whoever buys them, and the list now includes consumer equipment for electronic communications and for audiovisual media services. It said every disproportionate burden claim needs a documented assessment; a microenterprise dealing with products does not have to document it but must give the market surveillance authority the facts on request (Regulation 15).",
  },
  {
    date: "2026-12-28",
    route: "/research/accessibility-laws",
    page: "Accessibility laws by jurisdiction",
    change:
      "The FAQ said the European Accessibility Act exempts micro-enterprises with fewer than 10 employees and under 2 million EUR turnover. Only micro-enterprises providing services are exempt (Article 4(5) of Directive (EU) 2019/882), and the test is fewer than 10 persons and an annual turnover or an annual balance sheet total of no more than EUR 2 million (Article 3(23)).",
  },
  {
    date: "2026-12-28",
    route: "/guides/eaa-complaint-notice",
    page: "EAA complaint or regulator notice",
    change:
      "The FAQ told a microenterprise to show its headcount and turnover figures; the balance sheet total is an alternative to turnover (Article 3(23) of Directive (EU) 2019/882). The guide said a disproportionate burden assessment must always be documented; a microenterprise dealing with products does not have to document it but must give the authority the facts on request (Article 14(4)).",
  },
  {
    date: "2026-12-28",
    route: "/guides/screen-reader-testing",
    page: "Screen reader testing",
    change:
      "Several commands were wrong. For JAWS the guide gave semicolon for landmarks and K for links; Freedom Scientific's hotkeys page gives R for the next region, Q for the main region and Tab for the next link (K moves to a PlaceMarker). The TalkBack table gave swipe up then down for Home and Back and two-part swipes for headings and links; Google's gesture list gives up then left for Home, down then left for Back, and headings and links through the reading controls. For VoiceOver on Mac, landmarks are reached through the rotor (VO+U); the VO+Command+N the guide gave is not in Apple's guide. Ctrl+Alt+N starts or restarts NVDA and does not stop it (NVDA+Q, then Enter). The NVDA modifier is Insert by default whatever the keyboard layout, and Caps Lock is a VoiceOver modifier by default.",
  },
  {
    date: "2026-12-28",
    route: "/guides/jaws-screen-reader-testing",
    page: "JAWS screen reader testing",
    change:
      "The quick key table listed K for the next link. On Freedom Scientific's JAWS hotkeys page K is Next PlaceMarker, and links are Tab and Shift+Tab, with U for unvisited and V for visited links. JAWS+F12 was listed as a verbosity toggle; it speaks the system time, and the row now gives Insert+Space then S, which switches speech modes. The Virtual Cursor was also described as the PC Cursor, which is a separate cursor.",
  },
  {
    date: "2026-12-28",
    route: "/guides/nvda-screen-reader-testing",
    page: "NVDA screen reader testing",
    change:
      "The guide said the number keys 1 to 6 jump to headings by level; NV Access documents 1 to 9. It said NVDA+Down Arrow reads from the top; say all starts from the current position. It described the mode change sounds as a low and a higher beep, which the NVDA User Guide does not say.",
  },
  {
    date: "2026-12-28",
    route: "/guides/voiceover-screen-reader-testing",
    page: "VoiceOver screen reader testing",
    change:
      "VO+F7 was listed as reading the item summary. In Apple's VoiceOver User Guide VO-Fn-F7 reads the date and time, and VO-Fn-F3 describes the item in the VoiceOver cursor. The guide told readers to turn on Caps Lock as the VoiceOver modifier; Apple documents Caps Lock and Control-Option as the modifier by default. It also said iOS has no VO key and no keyboard commands; Apple documents both for an external keyboard. VO+A reads from the current place to the end of a web page, not from the top.",
  },
  {
    date: "2026-12-28",
    route: "/guides/nvda-vs-jaws",
    page: "NVDA vs JAWS",
    change:
      "The latest NVDA version was given as 2026.3.1; NV Access released 2026.3.3 on 21 December 2026. The setup notes said a laptop keyboard needs the Caps Lock modifier layout; in NVDA, Caps Lock as a modifier key is a setting separate from the keyboard layout.",
  },
  {
    date: "2026-12-28",
    route: "/research/accessibility-testing-tools-benchmark",
    page: "Accessibility testing tools benchmark",
    change:
      "The page said axe-core dropped its duplicate id rules in version 4. The rules still ship; they are marked deprecated and switched off by default, and only the rule for ids referenced by ARIA or a label runs. The positive tabindex row now says axe and Lighthouse report it as a best practice, not as a failure of 2.4.3.",
  },
  {
    date: "2026-12-28",
    route: "/guides/automated-vs-manual-accessibility-testing",
    page: "Automated vs manual accessibility testing",
    change:
      "The guide listed duplicate IDs among the things automated tools catch. axe-core now reports only duplicate ids that ARIA or a label points to. It also said a scanner cannot tell when keyboard focus gets stuck; a scanner that presses Tab for real, as our URL auditor does, can catch that.",
  },
  {
    date: "2026-12-28",
    route: "/guides/accessible-menu",
    page: "Accessible menu",
    change:
      "The guide listed aria-controls among the attributes a menu button needs. The ARIA Authoring Practices Guide (APG) marks it as optional.",
  },
  {
    date: "2026-12-28",
    route: "/research/eaa-penalties",
    page: "EAA fines and penalties by country",
    change:
      "The header gave two different dates for the last check, 14 and 28 November 2026. The register was last checked on 28 November 2026, and both now say so.",
  },

  /* ---------------- 16 December 2026: every guide with a live demo checked against the standards ---------------- */
  {
    date: "2026-12-16",
    route: "/guides/accessible-tabs",
    page: "Accessible tabs",
    change:
      "The guide called wrapping from the last tab to the first optional. In the ARIA Authoring Practices Guide (APG) it is part of the pattern, and Home and End are the optional keys. Panels that do not start with a focusable element now take focus themselves. Reach UI, which supports only React 16 and 17, was removed from the recommendations here and in the React guide.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-accordion",
    page: "Accessible accordion",
    change:
      "The guide listed Arrow, Home and End keys between headers as optional parts of the APG pattern, which no longer includes them. The single-expand React sample had its condition reversed, so closed sections never opened. Headless UI was credited with an accordion it does not ship.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-menu",
    page: "Accessible menu",
    change:
      "The React sample ignored Enter and Space, and the plain JavaScript sample ignored mouse clicks on items. The guide said Escape closes a whole chain of submenus; it closes one level (APG).",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-dialog",
    page: "Accessible dialog",
    change:
      "In the sample, pressing Enter in a field pressed Cancel, a later Escape could be treated as another save in Firefox and Safari, and a display rule showed the closed dialog. The guide also said axe-core reports a native dialog with no name; version 4.11 does not.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-combobox",
    page: "Accessible combobox",
    change:
      "In the sample script, every option passed with the arrow keys stayed marked as selected, and Down Arrow on an empty field could throw an error. The guide recommended a Radix combobox, which does not exist, and described the history of the combobox role backwards (ARIA 1.2 moved the role back to the input).",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-listbox",
    page: "Accessible listbox",
    change:
      "Arrow keys stuck at disabled options in the sample, although the text said they stay reachable. The grouped markup hid its options from assistive technology, two samples had comments inside a tag, and the React sample did not compile. All now run as printed and follow the APG.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-tree-view",
    page: "Accessible tree view",
    change:
      "A sample marked a branch as collapsed but left its children showing, and the keyboard script called functions that were never defined. The guide said React Aria renders a tree; it renders a treegrid. It also ruled out aria-checked, which the APG allows.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-data-grid",
    page: "Accessible data grid",
    change:
      "Samples left controls inside cells in the Tab order, against the guide's own rule of one Tab stop, and treated Ctrl+Home and Ctrl+End as plain Home and End. The React sample never moved focus. The guide also credited AG Grid with an accessibility mode it does not have.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-tooltip",
    page: "Accessible tooltips and toggletips",
    change:
      "The guide said the title attribute fails WCAG 1.4.13; the criterion exempts tooltips drawn by the browser. The CSS sample left a gap that closed the tooltip as the pointer moved to it, and the toggletip sample did not close when focus left, as its comment claimed.",
  },
  {
    date: "2026-12-16",
    route: "/wcag/1-4-13",
    page: "WCAG 1.4.13 Content on Hover or Focus",
    change:
      "The page said the title attribute fails this criterion. W3C names it as an example of content the criterion exempts, though it remains a poor choice. The Escape sample now listens on the document, so it also works for tooltips opened with a mouse.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-switch",
    page: "Accessible switch",
    change:
      "The guide said automated scanners catch a missing switch role and an aria-checked value that never updates; they do not. The CSS sample drew the thumb as an off-center oval.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-slider",
    page: "Accessible slider",
    change:
      "The samples printed the value in an output element, which is a live region by default, so the value could be announced twice: the mistake the guide warns about. The custom sample lost focus on press, and Headless UI was recommended although it has no slider.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-notifications",
    page: "Accessible notifications",
    change:
      "The guide said popular toast libraries keep a live region on the page. That is true of Sonner, but Radix Toast creates a region per toast and react-hot-toast adds the role and the text together. The timer sample could remove a toast that still had focus.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-data-tables",
    page: "Accessible data tables",
    change:
      "The guide had the announcements reversed: moving down a column typically repeats the row header, not the column header. It said scanners reliably flag tables without header cells (the axe-core rule is experimental and off by default), and a scope=\"colgroup\" sample was invalid HTML.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-pagination",
    page: "Accessible pagination",
    change:
      "The guide recommended the disabled attribute on Next and Previous for pagers that update in place, which drops keyboard focus on the last page. It now uses aria-disabled. It also put aria-label on a plain span, which ARIA does not allow.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-breadcrumbs",
    page: "Accessible breadcrumbs",
    change:
      "The guide said separators added with the CSS content property are hidden from screen readers. Browsers expose them. The sample now draws the separator as a border, as the APG example does.",
  },
  {
    date: "2026-12-16",
    route: "/guides/landmarks-page-structure",
    page: "Landmarks and page structure",
    change:
      "A sample nested the search element and role=\"search\", which creates two search landmarks. The guide said five of the eight landmark roles come from native elements (it is six), and called unnamed landmarks WCAG failures in themselves.",
  },
  {
    date: "2026-12-16",
    route: "/guides/skip-links",
    page: "Skip links",
    change:
      "The guide said that without tabindex=\"-1\" on the target, the next Tab press returns to the top of the page. Current versions of Chrome, Firefox and WebKit continue from the target. It also said screen reader users rarely use skip links; 31% use them always or often (WebAIM survey 9).",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-forms",
    page: "Accessible forms",
    change:
      "The error summary sample used role=\"alert\" and also took focus, so it could be read twice. Two samples used the wrong autocomplete values for a new password and a street address.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-form-validation",
    page: "Accessible form validation",
    change:
      "The React sample removed aria-invalid from valid fields, which lets the browser's own check show through; it now always writes true or false. The guide also misstated parts of 3.3.1 and 3.3.7, and said React Hook Form leaves moving focus to you; it focuses the first invalid field by default.",
  },
  {
    date: "2026-12-16",
    route: "/guides/focus-management",
    page: "Focus management",
    change:
      "A sample moved focus to list rows without the tabindex=\"-1\" they need. The guide said axe-core has a rule for missing focus rings (it does not) and named 2.4.13 as the stricter version of 2.4.11 (it is 2.4.12).",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-ai-chat",
    page: "Accessible AI chat",
    change:
      "The guide said role=\"log\" announces additions and not edits; by default it announces both (ARIA 1.2). It said a disabled Send button must meet 4.5:1, which WCAG 1.4.3 exempts, and a sample moved focus to the composer whenever a reply ended.",
  },
  {
    date: "2026-12-16",
    route: "/guides/keyboard-accessibility",
    page: "Keyboard accessibility",
    change:
      "One of the page's demos took focus as the page loaded, and others lost focus or let it out of the dialog. The guide called modals an exception to 2.1.2 and said aria-modal makes the page behind inert; neither is true. It now explains how Safari handles the Tab key.",
  },
  {
    date: "2026-12-16",
    route: "/guides/using-aria",
    page: "How to use ARIA",
    change:
      "The guide said a broken aria-labelledby reference leaves a control with no name; browsers fall back to the next source. A sample put a tab role inside a heading, which is invalid, and the guide said inert hides content from sight. It now notes that W3C discontinued its Using ARIA document in February 2026.",
  },
  {
    date: "2026-12-16",
    route: "/guides/aria-label",
    page: "aria-label, aria-labelledby and aria-describedby",
    change:
      "The guide said a broken aria-labelledby reference leaves a control with no name; browsers fall back to the next source. It also listed several problems as axe-core violations that version 4.11 reports only as needing review.",
  },
  {
    date: "2026-12-16",
    route: "/guides/how-to-write-alt-text",
    page: "How to write alt text",
    change:
      "The figure sample placed figcaption where HTML does not allow it, and the guide misquoted how Facebook starts its automatic descriptions (\"May be\").",
  },
  {
    date: "2026-12-16",
    route: "/guides/mobile-accessibility",
    page: "Mobile accessibility",
    change:
      "The guide said laws measure apps against WCAG 2.2 AA; Section 508 names 2.0 and the ADA Title II rule names 2.1. Dragging was listed under 2.5.1 instead of 2.5.7, the 2.5.8 spacing rule was incomplete, and the Android sample used a method deprecated in API 36.",
  },
  {
    date: "2026-12-16",
    route: "/guides/cognitive-accessibility",
    page: "Cognitive accessibility",
    change:
      "The guide said US and EU laws already require 3.2.6, 3.3.7 and 3.3.8. Those criteria are new in WCAG 2.2, which most current laws do not name yet. The wording of several criteria was corrected, and a reference to a COGA checklist that does not exist was removed.",
  },
  {
    date: "2026-12-16",
    route: "/guides/color-blind-friendly-design",
    page: "Colour blind friendly design",
    change:
      "Seven contrast ratios were rounded up and are now cut off at two decimals. The guide said a design that works in greyscale is safe for every type of colour vision. It misses one case: reds look darker with protanopia.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-color-palettes",
    page: "Accessible color palettes",
    change:
      "The guide said disabled controls are often exempt from the contrast minimums; they are fully exempt under WCAG 1.4.3 and 1.4.11.",
  },
  {
    date: "2026-12-16",
    route: "/guides/fix-brand-colors-wcag",
    page: "Brand colours that fail WCAG",
    change:
      "The contrast range given for the sample brand colours on white was 1.59 to 2.22; it is 1.59 to 2.60.",
  },
  {
    date: "2026-12-16",
    route: "/guides/apca-vs-wcag-contrast",
    page: "APCA vs WCAG 2 contrast",
    change:
      "Four contrast ratios and two Lc values were rounded up and are now cut off, and the Lc table now gives the font sizes that APCA attaches to each level.",
  },
  {
    date: "2026-12-16",
    route: "/guides/oklch-apca-color-systems",
    page: "OKLCH and APCA color systems",
    change:
      "The guide recommended stop 600 for buttons with white labels, which reaches 4.5:1 at only about a quarter of hues; it now recommends 700. An answer on dark mode suggested text colors with contrast as low as 1.8:1, and a column presented APCA levels as equivalent to WCAG ratios, which they are not.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-typography-wcag",
    page: "Accessible typography",
    change:
      "Two unsourced claims that 1.4.12 is the most failed criterion, or one of them, were removed, British Dyslexia Association advice was misquoted, a clamp() formula was wrong by a factor of 100, and 1.4.8 is now marked as Level AAA.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-charts",
    page: "Accessible charts",
    change:
      "The guide told readers to send each focused value to a live region, which is usually read twice; the focused point's name is enough. It also placed a data table inside a canvas with role=\"img\", which hides it from assistive technology. The React sample always described the trend as a rise, whatever the data.",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-maps",
    page: "Accessible maps",
    change:
      "The guide said the European Accessibility Act applies to maps like the rest of a page. Article 2(4)(c) exempts online maps if navigational maps also give the essential information accessibly. 2.4.7 was listed as Level A (it is AA), and pinch zoom under 2.5.7 (it is 2.5.1).",
  },
  {
    date: "2026-12-16",
    route: "/guides/accessible-video-player",
    page: "Accessible video player",
    change:
      "The caption sample named speakers only in a tag that browsers do not display. The guide recommended Plyr and Vidstack, which are both deprecated in favor of Video.js 10, and did not mention 2.1.4, which applies to single-key player shortcuts.",
  },
  /* ---------------- 13 December 2026: site-wide audit of legal and statistical claims ---------------- */
  {
    date: "2026-12-13",
    route: "/guides/doj-title-ii-deadline-extension",
    page: "DOJ Title II deadline extension",
    change:
      "The guide told public entities to keep 24 April 2026 as their working deadline and called the original dates the operative ones. The operative dates are 26 April 2027 and 26 April 2028 (28 CFR 35.200(b)); the guide now says so and tracks NFB v. DOJ. It also said 61 million Americans have a disability (CDC data: 28.7% of adults, about 73.4 million), wrote \"over 3,117\" federal lawsuits for an exact count of 3,117, and called success criterion 2.4.11 Focus Appearance (it is Focus Not Obscured (Minimum)).",
  },
  {
    date: "2026-12-13",
    route: "/guides/fashion-nova-accessibility-settlement",
    page: "Fashion Nova accessibility settlement",
    change:
      "The guide said Alcazar v. Fashion Nova \"settled for $5.15 million in 2025\" and called it the second-largest settlement on record. It is a proposed class settlement that the Department of Justice opposed in February 2026 and the court has not approved. The attorney fee figure was changed from $1,287,500 to the $2.52 million the Justice Department objected to.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ai-accessibility-lawsuits",
    page: "AI and ADA website lawsuits",
    change:
      "The guide said about 40% of 2025 federal cases were filed pro se. Seyfarth Shaw's 40% is the year on year growth in federal pro se Title III filings, not a share of cases. It also said 2026 would top 5,500 federal filings; the only 2026 projection we hold is UsableNet's 6,176 for federal and state courts combined. The same two claims were corrected on the guides index.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ada-website-lawsuit-cost",
    page: "ADA website lawsuit cost",
    change:
      "Fashion Nova was described as settled (it is a proposed settlement); the FTC action against accessiBe was described as a settlement (it is a final order of 22 April 2025); New York damages were called statutory (they are compensatory and punitive); the out of court settlement range now matches the lawsuit tracker; disability prevalence corrected from about 27% to 28.7%.",
  },
  {
    date: "2026-12-13",
    route: "/guides/how-to-audit-website-accessibility",
    page: "How to audit a website for accessibility",
    change:
      "The guide said WCAG 2.2 is the version referenced by the DOJ Title II rule and the European Accessibility Act (the rule names WCAG 2.1 AA, and EN 301 549 V3.2.1 incorporates WCAG 2.1); that automated tools catch 30 to 40% of failures (our benchmark: 40% to 63% of seeded defects, by tool); that a small-site audit costs $5,000 to $15,000 (published prices: $1,500 to $5,500); and that NVDA is the most widely used screen reader (WebAIM Survey #11: JAWS 55.0%, NVDA 32.9%).",
  },
  {
    date: "2026-12-13",
    route: "/guides/automated-vs-manual-accessibility-testing",
    page: "Automated vs manual accessibility testing",
    change:
      "The unsourced headline figure that automated tools catch 30 to 40% of WCAG issues was replaced with our four-tool benchmark (40% to 63% of thirty seeded defects) and Deque's 2021 figure of 57% of issues by volume, each linked. The same replacement was made in the AI audit, JAWS, NVDA, VoiceOver, React, Vue, Svelte and Angular guides, the Section 508 guide, the WCAG 3.0 preparation page and the FAQ.",
  },
  {
    date: "2026-12-13",
    route: "/guides/ai-accessibility-audit",
    page: "AI accessibility audit",
    change:
      "A consulting audit was priced at $5,000 to $40,000 or more; the guide now gives the published range of $1,500 to $5,500 for a small site and links the audit cost guide. Unsourced claims of a 60 to 80% cost reduction were removed.",
  },
  {
    date: "2026-12-13",
    route: "/guides/keyboard-accessibility",
    page: "Keyboard accessibility",
    change:
      "US disability prevalence corrected from 26% to 28.7% of adults (CDC, 2022). An unsourced figure of 7.5% for motor disability affecting pointer use was removed.",
  },
  {
    date: "2026-12-13",
    route: "/guides/screen-reader-testing",
    page: "Screen reader testing",
    change:
      "An unsourced market share table was replaced with WebAIM Survey #11 figures; the JAWS price was corrected from $90 to $104.50 a year (Home Annual); the recommended first pairing is now NVDA with Chrome, in line with the NVDA vs JAWS guide.",
  },
  {
    date: "2026-12-13",
    route: "/guides/oklch-apca-color-systems",
    page: "OKLCH and APCA color systems",
    change:
      "The guide said WCAG 2.2 is what the ADA, Section 508, EN 301 549 and the European Accessibility Act cite. They name different versions: WCAG 2.1 AA (ADA Title II rule), WCAG 2.0 AA (Section 508) and WCAG 2.1 AA through EN 301 549 V3.2.1. The same claim was corrected in the accessible email, WCAG 2.1 vs 2.2, WCAG 2.2 AA requirements and mobile accessibility guides, the WCAG 3.0 comparison page and the FAQ.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlays-eu-uk-law",
    page: "Accessibility overlays under EU and UK law",
    change:
      "The FTC order against accessiBe was dated January 2025. The final order was approved on 22 April 2025; 3 January 2025 was the proposal. The guide also said meeting the European Accessibility Act means WCAG 2.2 AA; until EN 301 549 V4.1.1 is cited in the Official Journal the working benchmark is V3.2.1, which incorporates WCAG 2.1 AA.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlay-alternatives",
    page: "Accessibility overlay alternatives",
    change:
      "The FTC order date was corrected as above; \"roughly a quarter\" of sued sites running an overlay became UsableNet's roughly 20%; overlay and audit price ranges now follow the tool pricing and audit cost guides.",
  },
  {
    date: "2026-12-13",
    route: "/guides/accessibility-overlays",
    page: "Accessibility overlays",
    change:
      "Audit prices of $3,000 to $10,000 were corrected to the published $1,500 to $5,500; the 30 to 40% automation figure was replaced with the benchmark; case citations and remediation prices we could not source were removed, and the FTC final order and the UserWay class action were added with their sources.",
  },
  {
    date: "2026-12-13",
    route: "/guides/pdf-accessibility",
    page: "PDF accessibility",
    change:
      "A statement that the PAC checker validates against WCAG 2.2 could not be sourced and was removed. The legal answer, which named four laws without a rule or a date, now gives the Title II web rule's dates (26 April 2027 and 26 April 2028) and its exception for older documents (28 CFR 35.201(b)).",
  },
  {
    date: "2026-12-13",
    route: "/compliance/en-301-549",
    page: "EN 301 549",
    change:
      "Pages that said Ireland's National Disability Authority \"expects\" EN 301 549 V4.1.1 to be cited in the Official Journal on 16 December 2026 now state the last date we checked (not cited as of 11 December 2026) and that the Authority said it expected that date. This applies to the EN 301 549, EN 301 549 V4.1.1, European Accessibility Act, EAA Ireland and deadlines pages and the RFP clauses guide. The EN 301 549 FAQ no longer says conformance gives a presumption of conformity under every law that references the standard.",
  },
  {
    date: "2026-12-13",
    route: "/compliance/new-york",
    page: "New York accessibility laws",
    change:
      "Added State Technology Law 103-d (state agency websites, effective 1 January 2027), which the page omitted. Removed a statement that online-only retailers cannot easily be sued in the Eleventh Circuit: that court's opinion was vacated in December 2021. Sector claims now give each sector's 2025 share of lawsuits.",
  },
  {
    date: "2026-12-13",
    route: "/compliance/california",
    page: "California accessibility law",
    change:
      "Added the outcomes of AB 1757 (died in 2024) and AB 2190 (died on 31 August 2026) and Government Code 11546.7, which the page omitted. \"National totals exceed 5,000\" was corrected to UsableNet's 4,928 for 2025, and Unruh damages now follow Civil Code 52(a).",
  },
  {
    date: "2026-12-13",
    route: "/compliance/ada",
    page: "ADA compliance",
    change:
      "The page said five circuits require a nexus to a physical place; three do (Third, Sixth and Ninth). It attributed a physical-place rule to the Eleventh Circuit, which has no controlling decision since it vacated its opinion. \"More than 5,000\" lawsuits was corrected to 4,928 for 2025. The same circuit count was corrected on the ADA website case law reference.",
  },
  {
    date: "2026-12-13",
    route: "/industries/healthcare",
    page: "Healthcare accessibility",
    change:
      "The roadmap said the HHS Section 504 web deadline had passed. The dates are 11 May 2027 and 10 May 2028. Added the Texas v. Kennedy judgment of 23 September 2026 and the ONC rule that takes effect on 28 December 2026.",
  },
  {
    date: "2026-12-13",
    route: "/industries/ecommerce",
    page: "Ecommerce accessibility",
    change:
      "Fashion Nova's $5.15 million was described as a settlement; it is a proposed settlement that has not been approved. The page said the European Accessibility Act requires EN 301 549; no edition is cited under the Act yet, so it is the working benchmark. The micro-enterprise exemption now states both conditions.",
  },
  {
    date: "2026-12-13",
    route: "/industries/education",
    page: "Education accessibility",
    change:
      "Removed an exception for password-protected course content, which is not among the five exceptions in 28 CFR 35.201. Advice to treat the original 2026 date as an internal target was replaced with the current dates, as it was on the government page.",
  },
  {
    date: "2026-12-13",
    route: "/industries/government",
    page: "Government accessibility",
    change:
      "Success criterion 2.4.11 was called Focus Appearance (it is Focus Not Obscured (Minimum)); the Colorado remedy is now the $3,500 statutory fine in HB21-1110.",
  },
  {
    date: "2026-12-13",
    route: "/industries/finance",
    page: "Finance accessibility",
    change:
      "\"Roughly 5,000\" lawsuits in 2025 was corrected to UsableNet's 4,928, and the industries index no longer mixes the federal count with UsableNet's combined share.",
  },
  {
    date: "2026-12-13",
    route: "/reference/aria",
    page: "ARIA reference",
    change:
      "The page called the reference complete and counted 25 roles; it covers 27 roles and 20 attributes, and no longer claims to be complete. The native equivalent of the combobox role was given as a select with a datalist; it is an input whose list attribute points at a datalist.",
  },
  {
    date: "2026-12-13",
    route: "/glossary",
    page: "Glossary",
    change:
      "The title said 50+ terms; the count is now taken from the glossary itself. The EN 301 549 entry no longer calls it the harmonised standard for the European Accessibility Act.",
  },
  {
    date: "2026-12-13",
    route: "/compliance",
    page: "Compliance guides",
    change:
      "\"21 jurisdictions\" in the laws tracker was a stale count and is now derived from the tracker. Added a table of the WCAG version each law names, with sources.",
  },
  {
    date: "2026-12-13",
    route: "/docs",
    page: "Documentation",
    change:
      "The page said there is no public API. The site publishes read-only research datasets at /api/research, in JSON and CSV, and the page now describes them.",
  },
  {
    date: "2026-12-13",
    route: "/resources",
    page: "Resources",
    change:
      "Removed the claims that the list is community curated, regularly updated and verified; the last recorded link check was in December 2024.",
  },
  {
    date: "2026-12-13",
    route: "/accessibility",
    page: "Accessibility statement",
    change: "Removed a stale count of \"more than 280 pages\".",
  },
]

/** Entries grouped by date, newest first, in the order they appear above. */
export function getCorrectionsByDate(): { date: string; entries: CorrectionEntry[] }[] {
  const groups = new Map<string, CorrectionEntry[]>()
  for (const entry of correctionsLog) {
    const list = groups.get(entry.date) ?? []
    list.push(entry)
    groups.set(entry.date, list)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
    .map(([date, entries]) => ({ date, entries }))
}
