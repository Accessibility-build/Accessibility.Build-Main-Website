import type { Metadata } from "next"
import Link from "next/link"
import {
  BreadcrumbStructuredData,
  FAQStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  ArrowRight,
  SquareMenu,
  Keyboard,
  ShieldCheck,
  ListChecks,
  Navigation,
  Layers,
  MousePointerClick,
  Code2,
  GitBranch,
  AlertTriangle,
} from "lucide-react"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { clampDescription } from "@/lib/metadata"
import { MenuDemo } from "@/components/guides/demos/menu-demo"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

const pageTitle = "Accessible Menu & Menu Button: ARIA Pattern + Code"
const pageDescription =
  "Most dropdowns on the web should not use role=\"menu\" at all. This guide covers when the WAI-ARIA Menu pattern applies, the menu button (aria-haspopup, aria-expanded), roving tabindex focus, menuitemcheckbox and menuitemradio, and the disclosure pattern that navigation dropdowns should use instead — with copy-ready HTML, JavaScript, and React mapped to WCAG 2.2."

// Written for the search result (Search Console, Dec 2026: positions 6-10 but
// a 0.2-1.3% click rate while the long description was cut off mid-sentence).
const searchDescription =
  "When to use role=menu and when a disclosure is better: menu button ARIA, keyboard focus and copy-ready HTML, JavaScript and React, mapped to WCAG 2.2."

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(searchDescription),
  keywords: [
    "accessible menu",
    "accessible dropdown menu",
    "aria menu pattern",
    "role menu",
    "role menuitem",
    "menubar accessibility",
    "aria-haspopup",
    "menu button accessibility",
    "accessible navigation dropdown",
    "roving tabindex menu",
    "menuitemcheckbox",
    "menuitemradio",
    "wai-aria menu",
    "menu keyboard navigation",
    "react accessible menu",
    "disclosure navigation pattern",
    "wcag dropdown menu",
  ],
  alternates: {
    canonical: "/guides/accessible-menu",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/guides/accessible-menu",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent("Accessible Menu & Menu Button Guide")}&section=Guide`,
        width: 1200,
        height: 630,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [
      {
        url: `/api/og?title=${encodeURIComponent("Accessible Menu & Menu Button Guide")}&section=Guide`,
        width: 1200,
        height: 630,
      },
    ],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "Accessible Menu & Menu Button Guide",
    url: "https://accessibility.build/guides/accessible-menu",
  },
]

const faqs = [
  {
    question: "Should my site navigation use role=\"menubar\" and role=\"menuitem\"?",
    answer:
      "Almost certainly not. The ARIA menu and menubar roles model an application menu — the File, Edit, and View menus of a desktop program — where each item runs a command inside the current application. A site navigation bar is a set of links to other pages, and links are exactly what it should expose. Wrapping your navigation in role=\"menubar\" replaces link semantics with menu semantics, so screen reader users lose the links list, lose the \"link\" announcement that tells them the item navigates, and gain a keyboard model where Tab no longer moves between items. Use a <nav> element containing a <ul> of <a> elements. Reach for role=\"menu\" only when the items are actions rather than destinations, such as a Copy / Duplicate / Delete row-action menu in an editor.",
  },
  {
    question: "What is the difference between a menu button and a disclosure?",
    answer:
      "Both are a button that reveals a hidden container, and from the outside they look identical. The difference is what is inside and how the keyboard behaves. A disclosure button carries aria-expanded and reveals arbitrary content — a list of links, a panel of text, a form — and the keyboard just keeps Tabbing through whatever is inside. A menu button carries aria-haspopup=\"menu\" plus aria-expanded and reveals a role=\"menu\" that contains only menu items; opening it moves focus into the menu, arrow keys move between items, Tab leaves the menu, and Escape closes it and returns focus to the button. If your dropdown holds navigation links, you want the disclosure. If it holds commands, you want the menu button.",
  },
  {
    question: "Can menu items be links with href?",
    answer:
      "You can put role=\"menuitem\" on an anchor, and the APG shows navigation menubars built that way, but it comes at a real cost: the role overrides the implicit link role, so assistive technology announces \"menu item\" instead of \"link\". The element disappears from the screen reader's list of links, and users lose the cue that activating it will leave the page. Right-click, middle-click, and open-in-new-tab still work in the browser but are no longer advertised. For a dropdown of destinations, the better answer is not to use the menu pattern at all — use a disclosure button revealing a plain <ul> of links, so every link stays a link.",
  },
  {
    question: "How does focus work inside an ARIA menu?",
    answer:
      "A menu is a composite widget: Tab never moves between its items, and the arrow keys do. The usual technique is roving tabindex. One item has tabindex=\"0\" and every other item has tabindex=\"-1\"; when the user presses Down, you set the current item to tabindex=\"-1\", set the next item to tabindex=\"0\", and call focus() on it. In a menu opened from a button you can also leave every item at tabindex=\"-1\", as the APG does, because your script puts focus in the menu and Tab closes it. Either way real DOM focus moves, which is the opposite of a combobox, where focus stays in the input and aria-activedescendant marks the active option. Opening the menu should move focus to the first item, and closing it with Escape must return focus to the button that opened it.",
  },
  {
    question: "Why does Tab close the menu instead of moving to the next item?",
    answer:
      "Because a menu is a composite widget. Inside the menu, the arrow keys are the navigation mechanism, so Tab is free to mean what it means everywhere else on the page: leave this widget. In a menu opened from a menu button, pressing Tab closes the menu and moves focus onward through the normal tab sequence. This is also what keeps you clear of WCAG 2.1.2 No Keyboard Trap — a keyboard user always has two ways out, Escape to dismiss and return to the button, or Tab to move past. If Tab moved item to item, an open ten-item menu would put ten stops between the button and the rest of the page.",
  },
  {
    question: "How do I add checkable options, like a sort order or a set of toggles?",
    answer:
      "Use role=\"menuitemcheckbox\" for independent toggles and role=\"menuitemradio\" for a set where exactly one option applies, and put aria-checked=\"true\" or \"false\" on each. Wrap a radio set in an element with role=\"group\" and give the group an accessible name with aria-label or aria-labelledby, so a screen reader announces the group's purpose before reading the options. Arrow keys move between them like any other menu item. Enter changes aria-checked and closes the menu. The APG also allows Space to change it and leave the menu open, so people can set several options in a row. A checkbox item toggles its own value, while a radio item sets itself to true and its siblings to false.",
  },
  {
    question: "Should I build a menu from scratch or use a library?",
    answer:
      "Build one by hand to understand the mechanics, then ship a library. The menu pattern has more moving parts than it first appears: roving tabindex, focus return on close, Escape and Tab handling, click-outside dismissal, first-character typeahead, checkable items, positioning that stays on screen, and submenu timing if you have submenus. Radix UI's DropdownMenu, React Aria's Menu, and Headless UI's Menu all implement the core pattern and can position the menu for you. Check what each one covers before you choose: Headless UI's Menu, for example, has no checkable items or submenus. And if your dropdown is really navigation, all three libraries also ship a disclosure or popover that is the better fit.",
  },
]

const keyboardRows = [
  {
    key: "Enter / Space (on the button)",
    action:
      "Opens the menu and moves focus to the first menu item. This is the primary way the menu opens.",
  },
  {
    key: "Down Arrow (on the button)",
    action:
      "Optional in the APG: opens the menu and moves focus to the first item. Up Arrow opens it and moves focus to the last item.",
  },
  {
    key: "Down / Up Arrow (in the menu)",
    action:
      "Moves focus to the next / previous menu item. Wrapping from last to first and back is optional.",
  },
  {
    key: "Home / End",
    action:
      "Moves focus to the first / last menu item. The APG asks for these when the arrow keys do not wrap, and they help in any long menu.",
  },
  {
    key: "Escape",
    action:
      "Closes the menu and returns focus to the button that opened it. Required — this is the user's way out.",
  },
  {
    key: "Enter / Space (on an item)",
    action:
      "Enter activates the item and closes the menu. Space is optional in the APG: on a plain item it does the same, and on a checkable item it can change aria-checked and leave the menu open.",
  },
  {
    key: "Tab",
    action:
      "Closes the menu and moves focus to the next element in the page tab sequence. It never moves between menu items.",
  },
  {
    key: "Printable characters",
    action:
      "Optional typeahead: moves focus to the next item whose label starts with that character. Valuable in long menus.",
  },
  {
    key: "Left / Right Arrow",
    action:
      "In a horizontal menubar, moves between top-level items. In a vertical menu with submenus, opens and closes them.",
  },
]

const attributeRows = [
  {
    element: "The trigger button",
    role: "<button> (no role needed)",
    attrs:
      'aria-haspopup="menu" and aria-expanded="true|false". aria-controls="<menu-id>" is optional in the APG pattern. Has a visible label or an accessible name via aria-label.',
  },
  {
    element: "The popup container",
    role: 'role="menu"',
    attrs:
      'A unique id, which the button\'s aria-controls points at when you use it, and aria-labelledby pointing at the button so the menu is named. Hidden when collapsed.',
  },
  {
    element: "A command item",
    role: 'role="menuitem"',
    attrs:
      'tabindex="0" on the one active item, tabindex="-1" on the rest (roving tabindex), or tabindex="-1" on all of them in a menu opened from a button. Contains the visible item label.',
  },
  {
    element: "A toggle item",
    role: 'role="menuitemcheckbox"',
    attrs:
      'aria-checked="true|false", toggled on activation. Use for independent on/off options.',
  },
  {
    element: "A one-of-many item",
    role: 'role="menuitemradio"',
    attrs:
      'aria-checked="true|false", with only one true per group. Wrap the set in role="group" with an accessible name.',
  },
  {
    element: "A visual divider",
    role: 'role="separator"',
    attrs:
      "Groups items visually and semantically. Not focusable, and skipped by arrow-key navigation.",
  },
]

const antiPatterns = [
  {
    bad: 'role="menubar" and role="menuitem" on the site navigation.',
    why: "The roles override link semantics, so items are announced as menu items, vanish from the links list, and no longer signal that they navigate (1.3.1, 4.1.2).",
    fix: "Use <nav> with a <ul> of plain <a> links, and a disclosure button for any dropdown.",
  },
  {
    bad: 'role="menu" on a container with a search field, a heading, or paragraphs inside.',
    why: "A menu may only contain menu items, groups, and separators; other content is not reliably reachable or announced (1.3.1).",
    fix: "Use a non-menu popover or disclosure for mixed content, and keep role=\"menu\" for pure item lists.",
  },
  {
    bad: "Every menu item is in the tab sequence.",
    why: "An open ten-item menu adds ten tab stops, and the arrow-key model that role=\"menu\" promises is lost. This breaks the pattern, though it is not a WCAG failure in itself.",
    fix: 'Use roving tabindex: one item at tabindex="0", the rest at tabindex="-1" (or all of them, in a menu opened from a button), and arrow keys move focus.',
  },
  {
    bad: "Escape does not close the menu, or focus is left stranded when it does.",
    why: "The keyboard user has no reliable way out and can be trapped inside the widget (2.1.2, 2.4.3).",
    fix: "Escape closes the menu and returns focus to the trigger button, every time.",
  },
  {
    bad: "The button has no aria-expanded, or it never updates.",
    why: "Assistive technology cannot tell whether the menu is open, so the user does not know the content appeared (4.1.2).",
    fix: "Toggle aria-expanded on the button itself between true and false on every open and close.",
  },
  {
    bad: "The menu opens on hover only.",
    why: "Keyboard users cannot open it at all, and touch users get an unreliable tap-then-hover interaction (2.1.1).",
    fix: "Make click and Enter/Space open the menu. Treat hover as an enhancement, never the only trigger.",
  },
  {
    bad: "Focus stays on the button after the menu opens.",
    why: "Arrow keys appear to do nothing and a screen reader user is never taken to the items (2.4.3).",
    fix: "Move focus to the first menu item on open, and back to the button on close.",
  },
]

const tocEntries: GuideTocEntry[] = [
  { id: "why", label: "An over-applied role" },
  { id: "try-it", label: "Try it: live demo" },
  { id: "wcag", label: "WCAG 2.2 criteria" },
  { id: "decision", label: "1. Menu, disclosure or list" },
  { id: "anatomy", label: "2. Roles and properties" },
  { id: "roving-tabindex", label: "3. Roving tabindex" },
  { id: "full-html-markup", label: "4. The complete HTML" },
  { id: "keyboard", label: "5. The keyboard model" },
  { id: "javascript", label: "6. The JavaScript" },
  { id: "checkable-items", label: "7. Checkable items" },
  { id: "navigation-disclosure", label: "8. Navigation dropdowns" },
  { id: "react", label: "9. Menus in React" },
  { id: "submenus", label: "10. Submenus" },
  { id: "testing", label: "How to test" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "checklist", label: "Checklist" },
  { id: "faq", label: "FAQ" },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What a real menu gives people",
      items: [
        "One Tab stop, with arrow keys to move between the items",
        "Focus on the first item as soon as it opens",
        "Escape to close it, with focus back on the button",
        "A button that says it opens a menu, and whether it is open",
      ],
    },
    {
      kind: "todo",
      title: "Decide before you build",
      items: [
        "Are the items commands? Links belong in a disclosure",
        "Can it hold only menu items, groups and separators?",
        "Will it open on click and Enter, never on hover alone?",
        "Will you write every key yourself, or use a tested library?",
      ],
    },
  ],
}

export default function AccessibleMenuGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route="/guides/accessible-menu" title={pageTitle} description={pageDescription} datePublished="2026-07-23" />
      <FAQStructuredData faqs={faqs} />

      <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
        {/* Breadcrumb Navigation */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <div className={cn(guideContainer, "py-3")}>
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link
                    href="/"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">
                  /
                </li>
                <li>
                  <Link
                    href="/guides"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  >
                    Guides
                  </Link>
                </li>
                <li aria-hidden="true" className="text-slate-400">
                  /
                </li>
                <li>
                  <span className="text-slate-900 dark:text-white font-medium">
                    Accessible Menu
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero
            route="/guides/accessible-menu"
            badge="Component Pattern Guide"
            title={<>Accessible Menu &amp; Menu Button Guide</>}
            glance={glance}
            demo
            checklistId="checklist"
          >
            Most dropdowns on the web should not use{" "}
            <code>role=&quot;menu&quot;</code> at all. This guide covers when
            the WAI-ARIA Menu pattern actually applies, the menu button
            built from <code>aria-haspopup</code> and{" "}
            <code>aria-expanded</code>, the roving-tabindex focus model, and
            the disclosure pattern your navigation dropdown should use
            instead — with copy-ready HTML, JavaScript, and React mapped to
            WCAG 2.2.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* What & why */}
            <GuideSection id="why">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                One of the Most Over-Applied Roles in ARIA
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Search for &ldquo;accessible dropdown menu&rdquo; and some of what
                  you find will still tell you to add{" "}
                  <code>role=&quot;menu&quot;</code> and{" "}
                  <code>role=&quot;menuitem&quot;</code> to your navigation. Early
                  Bootstrap 3 documentation put both roles on its dropdown examples;
                  today&apos;s Bootstrap docs say <code>role=&quot;menu&quot;</code>{" "}
                  is specific to application-like menus. Following the old advice makes your
                  navigation harder to use with a screen reader than plain,
                  unstyled HTML would have been.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The ARIA menu roles model an{" "}
                  <strong className="text-slate-900 dark:text-white">
                    application menu
                  </strong>
                  : the File, Edit, and View menus at the top of a desktop
                  program, where each item runs a command inside the app you are
                  already in. They come with a specific contract: focus moves into
                  the menu when it opens, arrow keys move between items, Tab
                  leaves, and items are commands, not destinations. A site navigation bar
                  breaks every part of that contract. Its items are links to
                  other pages, and &ldquo;link&rdquo; is precisely the
                  information a screen reader user needs to hear.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  So this guide does two things. It teaches the real menu pattern
                  properly — the menu button, roving tabindex, checkable items,
                  and the keyboard model defined by the{" "}
                  <a
                    href="https://www.w3.org/WAI/ARIA/apg/patterns/menubar/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                  >
                    WAI-ARIA Authoring Practices Menu and Menubar pattern
                  </a>{" "}
                  — because when you need a genuine command menu, you need to get
                  it right. And it shows you the much simpler pattern to use for
                  the case you probably actually have, which is a dropdown full
                  of links.
                </p>
                <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-5 my-6">
                  <p className="text-sm text-slate-800 dark:text-amber-100 leading-relaxed flex gap-3">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>
                      <strong>
                        The one-sentence test: are the items commands or
                        destinations?
                      </strong>{" "}
                      Commands that act on the current page — Duplicate, Delete,
                      Sort by date — are a menu. Destinations that navigate
                      somewhere else are links, and they belong in a{" "}
                      <code>&lt;nav&gt;</code> with a{" "}
                      <Link
                        href="/guides/accessible-accordion"
                        className="underline font-medium"
                      >
                        disclosure button
                      </Link>{" "}
                      if they need to be hidden behind a toggle.
                    </span>
                  </p>
                </div>
              </div>
            </GuideSection>

            {/* Live demo */}
            <GuideSection id="live-demo" wide>
              <MenuDemo />
            </GuideSection>

            {/* WCAG mapping */}
            <GuideSection id="wcag">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                The WCAG 2.2 Criteria a Menu Must Satisfy
              </h2>
              <div tabIndex={0} role="region" aria-label="WCAG 2.2 success criteria that a correctly built menu or menu button satisfies and what each requires" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    WCAG 2.2 success criteria that a correctly built menu or menu
                    button satisfies and what each requires
                  </caption>
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Criterion
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        Level
                      </th>
                      <th scope="col" className="px-4 py-3 font-semibold">
                        What the menu must do
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-3-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.3.1 Info &amp; Relationships
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Items are exposed with the role that matches what they do — menu items for commands, links for destinations.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-1-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.1.1 Keyboard
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Open, move through items, activate, and close — all from the keyboard, never hover-only.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.1.2 No Keyboard Trap
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Escape dismisses the menu and Tab moves past it, so focus is never stuck inside.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-3" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.3 Focus Order
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Focus moves into the menu on open and returns to the trigger button on close.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.7 Focus Visible
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">The focused menu item has a clearly visible indicator, not just a faint hover tint.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.8 Target Size (Minimum)
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Menu items are at least 24 by 24 CSS pixels, or spaced so that a 24-pixel circle centered on each one touches no other target.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/4-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          4.1.2 Name, Role, Value
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">The button exposes its expanded state and popup type; checkable items expose <code>aria-checked</code>.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </GuideSection>

            {/* Decision */}
            <GuideSection id="decision">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <GitBranch className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                1. First, Decide: Menu, Disclosure, or Plain List?
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                There are three ways to go, and only one of them uses{" "}
                <code>role=&quot;menu&quot;</code>. Picking the wrong one is how many
                broken menus start, so make this decision before you write a line of
                markup.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">ARIA menu button</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      The items are{" "}
                      <strong className="text-slate-900 dark:text-white">
                        commands
                      </strong>{" "}
                      acting on the current view — Duplicate, Export, Delete, Sort
                      by name. Arrow keys move inside it, Tab leaves it,{" "}
                      <code>role=&quot;menu&quot;</code>. This is the pattern the
                      rest of this guide builds.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Disclosure button</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      The dropdown holds{" "}
                      <strong className="text-slate-900 dark:text-white">
                        links or mixed content
                      </strong>{" "}
                      — a navigation submenu, a filter panel, an account menu with
                      a heading. Just <code>aria-expanded</code> on a button, and
                      Tab keeps working normally.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">No dropdown at all</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Fewer than about five destinations that fit on screen? Show
                      them. A visible <code>&lt;nav&gt;</code> with a{" "}
                      <code>&lt;ul&gt;</code> of links needs no JavaScript, no
                      ARIA, and no focus management, and it is faster for
                      everyone.
                    </p>
                  </CardContent>
                </Card>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                The decision resembles the one between{" "}
                <Link href="/guides/accessible-tabs" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  tabs
                </Link>{" "}
                and an{" "}
                <Link href="/guides/accessible-accordion" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  accordion
                </Link>
                : the pattern you choose is a promise about how the keyboard will
                behave. Choose the one whose promise matches what your component
                actually is, then keep that promise exactly.
              </p>
            </GuideSection>

            {/* Anatomy */}
            <GuideSection id="anatomy">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Layers className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                2. Anatomy: The Roles, States, and Properties
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                A menu button is two elements that reference each other: a real{" "}
                <code>&lt;button&gt;</code> that announces it owns a popup, and a
                container with <code>role=&quot;menu&quot;</code> that holds the
                items. One rule constrains everything else — a{" "}
                <code>role=&quot;menu&quot;</code> may only contain menu items,
                groups, and separators. Any other content you put inside is not
                reliably reachable.
              </p>
              <div tabIndex={0} role="region" aria-label="The elements in an ARIA menu button and the roles and attributes each needs" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    The elements in an ARIA menu button and the roles and
                    attributes each needs
                  </caption>
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Element</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Role</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Key attributes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    {attributeRows.map((row, i) => (
                      <tr key={i}>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top whitespace-nowrap">
                          {row.element}
                        </th>
                        <td className="px-4 py-3 align-top font-mono text-xs">{row.role}</td>
                        <td className="px-4 py-3 align-top">{row.attrs}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-6">
                Two clarifications that trip people up.{" "}
                <code>aria-haspopup=&quot;true&quot;</code> is treated as
                identical to <code>aria-haspopup=&quot;menu&quot;</code>, so both
                are correct, but writing <code>menu</code> explicitly is clearer.
                And <code>role=&quot;menubar&quot;</code> is not a separate kind of
                widget. It is a menu that stays visible, usually as a horizontal bar
                whose items open submenus, so Left and Right move between the
                top-level items. For how each role
                and state is exposed to assistive technology, see the{" "}
                <Link href="/reference/aria" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  ARIA roles &amp; attributes reference
                </Link>
                .
              </p>
            </GuideSection>

            {/* Roving tabindex */}
            <GuideSection id="roving-tabindex">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <MousePointerClick className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                3. Roving Tabindex: How Focus Moves Inside a Menu
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                A menu is a composite widget, which means it takes up at most{" "}
                <strong className="text-slate-900 dark:text-white">
                  one stop
                </strong>{" "}
                in the page tab sequence and the arrow keys move within it. The
                usual way to deliver this is roving tabindex, the same technique tabs
                and toolbars use.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Roving tabindex (menus, tabs)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Real DOM focus moves. Exactly one item has{" "}
                      <code>tabindex=&quot;0&quot;</code>; the rest have{" "}
                      <code>tabindex=&quot;-1&quot;</code>. On Down, you flip the
                      old item to <code>-1</code>, the new item to{" "}
                      <code>0</code>, and call <code>focus()</code> on it.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Virtual focus (combobox)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Focus never leaves the input;{" "}
                      <Link href="/guides/accessible-combobox" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                        <code>aria-activedescendant</code>
                      </Link>{" "}
                      points at the active option&apos;s id. Used when the user
                      must keep typing — which a menu never requires.
                    </p>
                  </CardContent>
                </Card>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Menus use roving tabindex because there is no text field to
                protect: moving real focus is simpler, and it means{" "}
                <code>document.activeElement</code> always tells you the truth
                about where the user is. The consequence to remember is that{" "}
                <code>tabindex=&quot;-1&quot;</code> makes an element focusable
                by script but skipped by Tab, and that is the whole trick. For a menu
                opened from a button, the APG keeps every item at{" "}
                <code>-1</code>, because script puts focus in the menu and Tab closes
                it. Both versions behave the same for the user. A menubar stays on
                the page, so it does need one item at <code>0</code>.{" "}
                <Link href="/guides/focus-management" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  The focus management guide
                </Link>{" "}
                covers the technique in depth, including focus restoration, which
                a menu depends on when it closes — and the{" "}
                <Link href="/guides/accessible-dialog" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  accessible dialog guide
                </Link>{" "}
                shows how the native <code>&lt;dialog&gt;</code> element does
                that restoration for you.
              </p>
            </GuideSection>

            {/* Full HTML markup */}
            <GuideSection id="full-html-markup">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Code2 className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                4. The Menu Button: Complete Conformant HTML
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Here is a full menu button in its open state, with the first item
                holding the roving <code>tabindex</code>. Note that the menu is
                named by the button through <code>aria-labelledby</code>, so a
                screen reader can announce &ldquo;Actions, menu&rdquo; rather than an
                unnamed one.
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<button
  type="button"
  id="actions-button"
  aria-haspopup="menu"
  aria-expanded="true"
  aria-controls="actions-menu"
>
  Actions
</button>

<ul
  id="actions-menu"
  role="menu"
  aria-labelledby="actions-button"
>
  <li role="menuitem" tabindex="0">Duplicate</li>
  <li role="menuitem" tabindex="-1">Export as CSV</li>
  <li role="separator"></li>
  <li role="menuitem" tabindex="-1">Delete</li>
</ul>`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4 mb-4">
                When the menu is closed, which is how the page should load, set{" "}
                <code>aria-expanded=&quot;false&quot;</code> on the button and
                hide the list with the <code>hidden</code> attribute or{" "}
                <code>display: none</code>. Do not hide it with{" "}
                <code>opacity: 0</code> or by moving it off screen — those leave
                the items focusable and reachable by a screen reader while
                invisible on screen.
              </p>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 my-6">
                <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Why <code>&lt;li role=&quot;menuitem&quot;&gt;</code> and not{" "}
                  <code>&lt;button&gt;</code>?
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Both work. The APG&apos;s action menu examples put the role on an{" "}
                  <code>&lt;li&gt;</code>. On a <code>&lt;button&gt;</code>,{" "}
                  <code>role=&quot;menuitem&quot;</code> replaces the button role, so
                  both are announced the same way. What differs is the keyboard:
                  with a plain <code>&lt;li&gt;</code> you handle Enter and Space
                  yourself, while a <code>&lt;button&gt;</code> still fires a click
                  for both. If you use buttons, remove the Enter and Space case
                  from the script in section 6 so the browser does that work. Also note the{" "}
                  <code>&lt;ul&gt;</code> loses its list semantics once it
                  carries <code>role=&quot;menu&quot;</code>, which is expected —
                  a menu is not announced as a list.
                </p>
              </div>
            </GuideSection>

            {/* Keyboard */}
            <GuideSection id="keyboard">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Keyboard className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                5. The Keyboard Model You Must Implement
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Choosing <code>role=&quot;menu&quot;</code> is a promise that
                these keys work. Users of screen readers and keyboard-only users
                recognise the pattern from operating-system menus and will expect them.
                Where the APG treats a key as optional, the table says so.
              </p>
              <div tabIndex={0} role="region" aria-label="Keyboard commands for a menu button and its menu" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Keyboard commands for a menu button and its menu
                  </caption>
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Key</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Expected behavior</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    {keyboardRows.map((row, i) => (
                      <tr key={i}>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top whitespace-nowrap">
                          {row.key}
                        </th>
                        <td className="px-4 py-3 align-top">{row.action}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-6">
                Escape and Tab are easy to skip, and they are the two rows that keep
                you clear of{" "}
                <Link href="/wcag/2-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.1.2 No Keyboard Trap
                </Link>
                . A user must always have a way out of an open menu without
                activating anything in it. For the broader keyboard contract every
                custom widget owes, see the{" "}
                <Link href="/guides/keyboard-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  keyboard accessibility guide
                </Link>
                .
              </p>
            </GuideSection>

            {/* JavaScript */}
            <GuideSection id="javascript">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Code2 className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                6. The JavaScript: Open, Move, Activate, Close
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                The whole implementation comes down to four jobs. Keep one
                source of truth for the open state so{" "}
                <code>aria-expanded</code>, the <code>hidden</code> attribute,
                and focus can never disagree.
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`const button = document.querySelector("#actions-button")
const menu = document.querySelector("#actions-menu")
const items = Array.from(menu.querySelectorAll('[role^="menuitem"]'))

function openMenu(focusLast = false) {
  menu.hidden = false
  button.setAttribute("aria-expanded", "true")
  focusItem(focusLast ? items.length - 1 : 0)
}

function closeMenu(returnFocus = true) {
  menu.hidden = true
  button.setAttribute("aria-expanded", "false")
  // Focus restoration is not optional - without it the user is stranded.
  if (returnFocus) button.focus()
}

// Roving tabindex: exactly one item is tabbable at a time.
function focusItem(index) {
  items.forEach((item, i) => {
    item.tabIndex = i === index ? 0 : -1
  })
  items[index].focus()
}

button.addEventListener("click", () => {
  const isOpen = button.getAttribute("aria-expanded") === "true"
  isOpen ? closeMenu() : openMenu()
})

// Alt, Ctrl and Command combinations belong to the browser.
const isShortcut = (event) => event.ctrlKey || event.altKey || event.metaKey

button.addEventListener("keydown", (event) => {
  if (isShortcut(event)) return
  if (event.key === "ArrowDown") { event.preventDefault(); openMenu() }
  if (event.key === "ArrowUp") { event.preventDefault(); openMenu(true) }
})

menu.addEventListener("keydown", (event) => {
  // Let Tab do its normal thing, but do not restore focus to the button.
  // Checked first, because Safari users may be pressing Option+Tab.
  if (event.key === "Tab") return closeMenu(false)
  if (isShortcut(event)) return
  const current = items.indexOf(document.activeElement)

  switch (event.key) {
    case "ArrowDown":
      event.preventDefault()
      focusItem((current + 1) % items.length)
      break
    case "ArrowUp":
      event.preventDefault()
      focusItem((current - 1 + items.length) % items.length)
      break
    case "Home":
      event.preventDefault()
      focusItem(0)
      break
    case "End":
      event.preventDefault()
      focusItem(items.length - 1)
      break
    case "Escape":
      closeMenu()
      break
    case "Enter":
    case " ":
      event.preventDefault()
      // event.repeat: the Enter that opened the menu may still be held down.
      if (!event.repeat) document.activeElement.click()
      break
  }
})

// One place runs the command, whether the click came from a key or a pointer.
menu.addEventListener("click", (event) => {
  const item = event.target.closest('[role^="menuitem"]')
  if (!item) return
  // ...run the command for this item...
  closeMenu()
})

// Clicking outside closes the menu without stealing focus back.
document.addEventListener("pointerdown", (event) => {
  if (!menu.contains(event.target) && !button.contains(event.target)) {
    closeMenu(false)
  }
})`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Three details in that code are load-bearing.{" "}
                <code>preventDefault()</code> on the arrow keys stops the page
                from scrolling underneath the open menu. Escape restores focus to
                the button, but Tab deliberately does not, because Tab is already
                moving focus onward and pulling it back would fight the user.
                And <code>focusItem</code> updates{" "}
                <code>tabIndex</code> on every item before calling{" "}
                <code>focus()</code>, so the menu always exposes exactly one tab
                stop no matter where the user left it.
              </p>
            </GuideSection>

            {/* Checkable items */}
            <GuideSection id="checkable-items">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ListChecks className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                7. Checkable Items: Toggles and One-of-Many Choices
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Menus frequently carry state — a sort order, a set of visible
                columns, a density setting. ARIA has two roles for this, and the
                distinction is the same as between an HTML checkbox and a radio
                group.
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<ul id="view-menu" role="menu" aria-labelledby="view-button">
  <!-- Independent toggles: any combination may be checked. -->
  <li role="menuitemcheckbox" aria-checked="true" tabindex="0">
    Show archived
  </li>
  <li role="menuitemcheckbox" aria-checked="false" tabindex="-1">
    Show drafts
  </li>

  <li role="separator"></li>

  <!-- One-of-many: the group needs its own accessible name. -->
  <li role="none">
    <ul role="group" aria-label="Sort by">
      <li role="menuitemradio" aria-checked="true" tabindex="-1">Date</li>
      <li role="menuitemradio" aria-checked="false" tabindex="-1">Name</li>
      <li role="menuitemradio" aria-checked="false" tabindex="-1">Size</li>
    </ul>
  </li>
</ul>`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Activating a <code>menuitemcheckbox</code> flips its{" "}
                <code>aria-checked</code>. Activating a{" "}
                <code>menuitemradio</code> sets it to <code>true</code> and its
                siblings to <code>false</code>. In the APG, Enter then closes the
                menu, while Space can leave it open so the user can set several
                options at once. Never convey the checked state with a tick
                icon alone — the icon is invisible to a screen reader, and{" "}
                <code>aria-checked</code> is what actually gets announced. The{" "}
                <code>role=&quot;none&quot;</code> on the wrapping{" "}
                <code>&lt;li&gt;</code> removes its list item semantics, so the group
                sits directly inside the menu.
              </p>
            </GuideSection>

            {/* Navigation disclosure */}
            <GuideSection id="navigation-disclosure">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Navigation className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                8. The Right Way to Build a Navigation Dropdown
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                This is the section most readers actually need. If your dropdown
                contains links to other pages, do not use any of the markup
                above. Use a disclosure button and leave the links as links —
                it is less code, and it is more accessible.
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<nav aria-label="Main">
  <ul>
    <li><a href="/pricing">Pricing</a></li>
    <li>
      <button type="button" aria-expanded="false" aria-controls="resources-submenu">
        Resources
      </button>
      <ul id="resources-submenu" hidden>
        <li><a href="/guides">Guides</a></li>
        <li><a href="/checklists">Checklists</a></li>
        <li><a href="/tools">Tools</a></li>
      </ul>
    </li>
    <li><a href="/contact">Contact</a></li>
  </ul>
</nav>`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4 mb-4">
                Count what you get for free. Every link is still announced as a
                link and still appears in the screen reader&apos;s links list. The
                surrounding <code>&lt;ul&gt;</code> still reports its item count.
                Tab moves through the revealed links in the obvious way, with no
                roving tabindex to maintain. There is no focus to move on open.
                The entire JavaScript requirement is toggling{" "}
                <code>aria-expanded</code> and the <code>hidden</code> attribute,
                plus closing on Escape as a courtesy, with focus back on the button
                if it was inside.
              </p>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 my-6">
                <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Finishing touches for a navigation disclosure
                </p>
                <ul className="text-sm text-muted-foreground leading-relaxed space-y-1 list-disc pl-5">
                  <li>Name the landmark with <code>aria-label</code> if the page has more than one <code>&lt;nav&gt;</code>, so users can tell them apart.</li>
                  <li>Mark the current page with <code>aria-current=&quot;page&quot;</code> on its link.</li>
                  <li>Close the open submenu on Escape and return focus to its toggle button.</li>
                  <li>Never open on hover alone; if you add hover, keep click and Enter working identically.</li>
                  <li>Make sure the toggle is a real <code>&lt;button&gt;</code>, not a <code>&lt;div&gt;</code> or an <code>&lt;a href=&quot;#&quot;&gt;</code>.</li>
                </ul>
              </div>
              <p className="text-muted-foreground leading-relaxed">
                This is the same disclosure mechanic covered in depth by the{" "}
                <Link href="/guides/accessible-accordion" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  accordion and disclosure guide
                </Link>{" "}
                — one button, one <code>aria-expanded</code>, one hidden region.
                Navigation is simply its most common application.
              </p>
            </GuideSection>

            {/* React */}
            <GuideSection id="react">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Code2 className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                9. Menus in React
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                React changes nothing about the roles or the keyboard model, but
                it does change where the hard parts live. Focus has to be moved
                imperatively through refs after render, and the menu must be
                positioned so it never opens off screen. Here is the shape of a
                hand-rolled version:
              </p>
              <pre tabIndex={0} className="overflow-x-auto rounded-lg bg-slate-900 dark:bg-slate-950 border border-slate-800 p-4 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`function ActionsMenu({ items }) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const buttonRef = useRef(null)
  const itemRefs = useRef([])
  const id = useId()

  // Move real DOM focus whenever the active item changes.
  useEffect(() => {
    if (open) itemRefs.current[activeIndex]?.focus()
  }, [open, activeIndex])

  function close({ returnFocus = true } = {}) {
    setOpen(false)
    if (returnFocus) buttonRef.current?.focus()
  }

  function choose(item) {
    item.onSelect()
    close()
  }

  function onMenuKeyDown(event) {
    // Tab first: Safari users may be pressing Option+Tab. Let it move on.
    if (event.key === "Tab") return close({ returnFocus: false })
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const last = items.length - 1
    switch (event.key) {
      case "ArrowDown": setActiveIndex((i) => (i === last ? 0 : i + 1)); break
      case "ArrowUp": setActiveIndex((i) => (i === 0 ? last : i - 1)); break
      case "Home": setActiveIndex(0); break
      case "End": setActiveIndex(last); break
      case "Escape": close(); break
      case "Enter":
      case " ":
        // An <li> has no click of its own, so both keys are yours to handle.
        if (!event.repeat) choose(items[activeIndex])
        break
      default: return
    }
    event.preventDefault()
  }

  return (
    <>
      <button
        type="button"
        ref={buttonRef}
        id={\`\${id}-button\`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={\`\${id}-menu\`}
        onClick={() => { setActiveIndex(0); setOpen((o) => !o) }}
      >
        Actions
      </button>

      {/* Hidden, not unmounted: Tab and Shift+Tab carry on from the item that had focus. */}
      <ul
        id={\`\${id}-menu\`}
        role="menu"
        aria-labelledby={\`\${id}-button\`}
        hidden={!open}
        onKeyDown={onMenuKeyDown}
      >
        {items.map((item, i) => (
          <li
            key={item.id}
            role="menuitem"
            ref={(el) => { itemRefs.current[i] = el }}
            tabIndex={i === activeIndex ? 0 : -1}
            onClick={() => choose(item)}
          >
            {item.label}
          </li>
        ))}
      </ul>
    </>
  )
}`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                That covers the mechanics, but it is not what you should ship.
                Production menus also need collision-aware positioning, portal
                rendering so the menu escapes <code>overflow: hidden</code>,
                click-outside handling, typeahead, and submenu timing.{" "}
                <a
                  href="https://www.radix-ui.com/primitives/docs/components/dropdown-menu"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                >
                  Radix DropdownMenu
                </a>
                , React Aria&apos;s <code>Menu</code>, and Headless UI&apos;s{" "}
                <code>Menu</code> all implement the core pattern. See the{" "}
                <Link href="/guides/react-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  React accessibility guide
                </Link>{" "}
                for how these primitives fit into a component library, and the{" "}
                <Link href="/guides/vue-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  Vue
                </Link>{" "}
                and{" "}
                <Link href="/guides/angular-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  Angular
                </Link>{" "}
                guides for their equivalents. In Angular, the CDK&apos;s{" "}
                <code>FocusKeyManager</code> moves focus between items with the arrow
                keys, and its <code>CdkMenu</code> directives implement the whole
                menu pattern.
              </p>
            </GuideSection>

            {/* Submenus */}
            <GuideSection id="submenus">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                10. Submenus, and Why to Think Twice
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                A submenu is a menu item that opens another menu. The markup is
                predictable: the parent item takes{" "}
                <code>aria-haspopup=&quot;menu&quot;</code> and{" "}
                <code>aria-expanded</code>, exactly like the trigger button, and the
                nested <code>role=&quot;menu&quot;</code> comes right after it, inside
                the parent menu. Right Arrow opens the submenu and focuses its first
                item; Left Arrow and Escape close it and return focus to the parent
                item.
              </p>
              <p className="text-muted-foreground leading-relaxed mb-4">
                The reason to hesitate is not the ARIA — it is everything around
                it. Submenus that open on hover need a forgiving delay so the
                pointer can travel diagonally without the menu snapping shut,
                which is difficult to tune and hostile to users with motor
                impairments. On touch screens there is no hover at all, so the
                interaction has to be redesigned. And nested menus quickly run out of room on a
                small screen or at high zoom, where they can fail{" "}
                <Link href="/wcag/1-4-10" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  1.4.10 Reflow
                </Link>
                .
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Before adding a level, ask whether a flat menu with{" "}
                <code>role=&quot;separator&quot;</code> groups would carry the
                same information. It usually does, it is far easier to operate
                with a keyboard or a screen reader, and it removes an entire class
                of pointer-timing bugs. When you do need submenus, use a library
                — this is the part of the pattern that is genuinely hard to get
                right by hand.
              </p>
            </GuideSection>

            {/* Testing */}
            <GuideSection id="testing">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Keyboard className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                How to Test an Accessible Menu
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                Automated tools catch a heading or a form field inside a menu, or an
                open button whose <code>aria-controls</code> points at nothing. They
                do not notice a missing <code>aria-expanded</code>, and they cannot
                tell where focus goes or whether you can get out. That takes a few
                minutes by hand.
              </p>
              <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Put the mouse away.</strong>{" "}
                  Tab to the button, press Enter, and confirm the menu opens{" "}
                  <em>and</em> that focus lands on the first item.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Arrow through every item.</strong>{" "}
                  Focus should move visibly, wrap or stop consistently, and never
                  scroll the page behind the menu.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Press Escape.</strong>{" "}
                  The menu closes and focus is back on the button — not on{" "}
                  <code>&lt;body&gt;</code>, and not at the top of the page.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Press Tab from inside.</strong>{" "}
                  The menu closes and focus continues to the next element after
                  the button. Tab should never step through items one by one.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Count the tab stops.</strong>{" "}
                  With the menu closed, Tab past it. The whole component should
                  cost exactly one stop.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Listen with a screen reader.</strong>{" "}
                  You should hear the button&apos;s name, &ldquo;menu
                  pop-up,&rdquo; the collapsed or expanded state, and then each
                  item with its position. Use the{" "}
                  <Link href="/guides/screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    screen reader testing guide
                  </Link>{" "}
                  for the commands.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Check the links list.</strong>{" "}
                  If the dropdown holds navigation, open the screen reader&apos;s
                  links list. Missing entries mean{" "}
                  <code>role=&quot;menuitem&quot;</code> has eaten your link
                  semantics.
                </li>
              </ol>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Layer automated checks on top with <code>axe-core</code>, and see{" "}
                <Link href="/guides/automated-vs-manual-accessibility-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  automated vs manual testing
                </Link>{" "}
                for where each fits. Scan the live page with the{" "}
                <Link href="/tools/url-accessibility-auditor" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  URL accessibility auditor
                </Link>
                .
              </p>
            </GuideSection>

            {/* Anti-patterns */}
            <GuideSection id="mistakes">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Common Menu Mistakes &amp; How to Fix Them
              </h2>
              <div tabIndex={0} role="region" aria-label="Common accessible-menu anti-patterns, why they fail, and the fix" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Common accessible-menu anti-patterns, why they fail, and the
                    fix
                  </caption>
                  <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Anti-pattern</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Why it fails</th>
                      <th scope="col" className="px-4 py-3 font-semibold">The fix</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    {antiPatterns.map((row, i) => (
                      <tr key={i}>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top">
                          {row.bad}
                        </th>
                        <td className="px-4 py-3 align-top">{row.why}</td>
                        <td className="px-4 py-3 align-top">{row.fix}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GuideSection>

            {/* Checklist */}
            <GuideSection id="checklist">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ListChecks className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                Accessible Menu Checklist
              </h2>
              <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Right pattern.</strong>{" "}
                  The items are commands, not links. If they navigate, it is a
                  disclosure with a <code>&lt;nav&gt;</code> of links instead.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Real button.</strong>{" "}
                  A native <code>&lt;button&gt;</code> with{" "}
                  <code>aria-haspopup=&quot;menu&quot;</code>,{" "}
                  <code>aria-expanded</code> that updates.{" "}
                  <code>aria-controls</code> is optional; if it is there, it points at
                  the menu.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Clean menu contents.</strong>{" "}
                  <code>role=&quot;menu&quot;</code> holds only menu items,
                  groups, and separators — no headings, forms, or prose.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">One tab stop.</strong>{" "}
                  Roving <code>tabindex</code> — one item at <code>0</code>, the
                  rest at <code>-1</code> — with arrow keys moving focus.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Focus moves and returns.</strong>{" "}
                  Opening focuses the first item; Escape closes and restores focus
                  to the button.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Tab escapes.</strong>{" "}
                  Tab closes the menu and continues through the page, satisfying{" "}
                  <Link href="/wcag/2-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    2.1.2
                  </Link>
                  .
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">State is announced.</strong>{" "}
                  Checkable items carry <code>aria-checked</code>, never a tick
                  icon alone.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Visible focus, adequate targets.</strong>{" "}
                  A clear focus indicator on the active item, and items at least
                  24 by 24 CSS pixels (
                  <Link href="/wcag/2-5-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    2.5.8
                  </Link>
                  ).
                </li>
              </ol>
              <p className="text-muted-foreground leading-relaxed mt-6">
                Work through the full{" "}
                <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 checklist
                </Link>{" "}
                to see the menu in the context of every other requirement.
              </p>
            </GuideSection>

            {/* CTA */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Check Your Menus on a Live Page
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  Scan any page with our free axe-core-powered auditor to catch a
                  broken <code>aria-controls</code> target or a{" "}
                  <code>role=&quot;menu&quot;</code> full of content that does not
                  belong in one, then run the seven-step manual pass above.
                </p>
                <div className="flex flex-wrap gap-3 md:col-start-2 md:row-span-2 md:row-start-1 md:flex-col md:items-stretch">
                  <Button asChild size="lg" className="gap-2">
                    <Link href="/tools/url-accessibility-auditor">
                      Scan a Page Now
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="gap-2">
                    <Link href="/guides/keyboard-accessibility">
                      Keyboard Accessibility Guide
                    </Link>
                  </Button>
                </div>
              </div>
            </GuideSection>

            {/* FAQ */}
            <GuideSection id="faq" wide>
              <h2 className="text-2xl sm:text-3xl font-bold mb-6 text-slate-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="grid gap-4 xl:grid-cols-2 xl:items-start">
                {faqs.map((item, i) => (
                  <details key={i} className="group border rounded-lg p-4 bg-card">
                    <summary className="cursor-pointer font-medium list-none flex items-center justify-between">
                      {item.question}
                      <span className="ml-2 text-muted-foreground group-open:rotate-180 transition-transform">
                        &#9662;
                      </span>
                    </summary>
                    <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </GuideSection>
          </GuideBody>

          <GuideAfter>
            <RelatedContent
              content="accessible menu menu button dropdown role menu menuitem menubar aria-haspopup aria-expanded roving tabindex menuitemcheckbox menuitemradio navigation disclosure keyboard accessibility focus management escape key react menu screen reader wcag 4.1.2 2.1.1 2.1.2 aria pattern tabs accordion combobox"
              title="Related Guides & Tools"
              maxItems={6}
              showDescriptions={true}
              excludeUrl="/guides/accessible-menu"
            />
          </GuideAfter>
        </article>
      </div>
    </>
  )
}
