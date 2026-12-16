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
  Focus,
  Route,
  Eye,
  MousePointerClick,
  ListChecks,
  ShieldCheck,
  Bug,
  Undo2,
  MoveRight,
  KeyRound,
  EyeOff,
} from "lucide-react"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { clampDescription } from "@/lib/metadata"
import { FocusManagementDemo } from "@/components/guides/demos/focus-management-demo"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

const pageTitle = "Focus Management: The Complete Accessibility Guide"
const pageDescription =
  "Master focus management for accessible web apps: tabindex, :focus-visible, moving focus programmatically, focus traps, focus restoration, roving tabindex, skip links, and route-change focus — with copy-ready code mapped to WCAG 2.2 (2.4.3, 2.4.7, 2.4.11)."

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "focus management",
    "focus management accessibility",
    "tabindex",
    "focus-visible",
    "focus trap",
    "focus order",
    "wcag 2.4.3",
    "wcag 2.4.7 focus visible",
    "focus not obscured",
    "wcag 2.4.11",
    "roving tabindex",
    "skip link",
    "keyboard focus",
    "programmatic focus",
    "focus restoration",
    "element.focus",
    "accessible modal focus",
  ],
  alternates: {
    canonical: "/guides/focus-management",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/guides/focus-management",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent("Focus Management Guide")}&section=Guide`,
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
        url: `/api/og?title=${encodeURIComponent("Focus Management Guide")}&section=Guide`,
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
    name: "Focus Management Guide",
    url: "https://accessibility.build/guides/focus-management",
  },
]

const faqs = [
  {
    question: "What is focus management in web accessibility?",
    answer:
      "Focus management is the practice of controlling which element on a page is currently focused — the element that receives keyboard input and is highlighted by a focus indicator. For keyboard users, focus is the cursor, and screen reader users rely on it too, alongside their own reading cursor: it is how they know where they are and what their next key press will act on. Good focus management means the Tab order follows a logical reading sequence, the focused element is always visible, and focus is moved deliberately when the interface changes — a dialog opens, a route changes, content is inserted or removed. When focus is mishandled, users get silently stranded, lose their place, or are sent back to an earlier part of the page. It underpins WCAG 2.4.3 Focus Order, 2.4.7 Focus Visible, and 2.4.11 Focus Not Obscured.",
  },
  {
    question: "What is the difference between tabindex 0, -1, and a positive value?",
    answer:
      "tabindex=\"0\" inserts an element into the natural Tab order at its DOM position and makes it focusable — use it to make a genuinely custom interactive element reachable by keyboard. tabindex=\"-1\" makes an element focusable from script (via element.focus()) and by clicking it, but keeps it out of the Tab sequence. Use it for headings, containers, or list rows you want to move focus to but not tab to. A positive tabindex (1, 2, 3…) forces an explicit Tab order that overrides DOM order for the whole page; this is almost always a mistake because it is fragile, hard to maintain, and creates surprising jumps. The rule of thumb: never use a positive tabindex, use 0 sparingly on real custom controls, and use -1 for programmatic focus targets.",
  },
  {
    question: "What is a focus trap and when should I use one?",
    answer:
      "A focus trap keeps keyboard focus cycling inside a specific region so that Tab and Shift+Tab cannot move focus to content behind it. It is required for modal dialogs: while a modal is open, the rest of the page is inert, so focus must stay inside the dialog until it closes. The key distinction is intentional vs accidental. An intentional, escapable trap (a modal you can close with Escape) is correct and satisfies WCAG. An accidental trap — a widget that captures focus with no keyboard way out — fails WCAG 2.1.2 No Keyboard Trap. The native <dialog> element with showModal() gives you this without a hand-written trap: the page behind becomes inert, so Tab reaches only the dialog and the browser's own toolbar, and Escape closes it.",
  },
  {
    question: "What is :focus-visible and how is it different from :focus?",
    answer:
      "The :focus pseudo-class matches any focused element, including one focused by a mouse click, which is why removing outlines with :focus (or worse, outline: none globally) is so damaging — it hides the indicator from keyboard users too. The :focus-visible pseudo-class matches only when the browser heuristically determines a visible focus indicator is needed, which is essentially keyboard focus and not a plain mouse click on a button. (Text fields match it however they are focused, because typing comes next.) This lets you show a strong focus ring for keyboard users while not showing one on mouse click, giving you the visual polish designers often want without failing WCAG 2.4.7 Focus Visible. Always style :focus-visible, and never remove a focus indicator without providing a clearly visible replacement.",
  },
  {
    question: "How do I move focus without the page scrolling abruptly?",
    answer:
      "Call element.focus({ preventScroll: true }). By default, focusing an element that is out of view scrolls it into view, usually to about the middle of the window, which can feel like a jump. If the element is already visible, browsers leave the page where it is. preventScroll: true moves focus without scrolling, letting you control scrolling separately (or not at all). This is useful when your own code or your router already sets the scroll position, for example after a route change. Be careful, though: if the focus target is off-screen, you must ensure the user can still see where focus went. Never move focus to something invisible without also bringing it into view.",
  },
  {
    question: "When should I use roving tabindex instead of aria-activedescendant?",
    answer:
      "Both are techniques for making a composite widget — tabs, a menu, a listbox, a grid — expose a single Tab stop while arrow keys move between its items. With roving tabindex, exactly one item has tabindex=\"0\" (the rest are tabindex=\"-1\") and DOM focus actually moves as arrow keys are pressed; you update tabindex and call focus() on the newly active item. With aria-activedescendant, DOM focus stays on the container and you set aria-activedescendant to the id of the virtually-active child. Roving tabindex is simpler and works well for most menus, toolbars, and tab sets. aria-activedescendant suits cases where focus must remain on an input — such as a combobox where the text field keeps focus while options are navigated.",
  },
]

const antiPatterns = [
  {
    bad: "outline: none on :focus (or globally on *).",
    why: "Removes the only cue keyboard users have for where they are (WCAG 2.4.7).",
    fix: "Style :focus-visible with a visible ring; never remove without a replacement.",
  },
  {
    bad: "Positive tabindex values (tabindex=\"1\", \"2\"…).",
    why: "Overrides DOM order page-wide, creating fragile, surprising jumps (2.4.3).",
    fix: "Order the DOM logically; use only tabindex=\"0\" or \"-1\".",
  },
  {
    bad: "Dialog opens but focus stays on the page behind it.",
    why: "Keyboard users tab through hidden content; screen readers get lost (2.4.3).",
    fix: "Move focus into the dialog on open; trap it while open.",
  },
  {
    bad: "Menu or widget with no keyboard way out.",
    why: "Accidental keyboard trap — users are stuck (2.1.2 No Keyboard Trap).",
    fix: "Ensure Tab/Escape always releases focus; only modals trap intentionally.",
  },
  {
    bad: "Deleting the focused element without moving focus.",
    why: "Focus falls back to <body>: no ring, nothing for Enter to act on, and where Tab goes next is up to the browser.",
    fix: "Move focus to a sensible neighbor before removing the element.",
  },
  {
    bad: "Sticky header covering the focused field on scroll.",
    why: "Focused element is hidden behind fixed content (2.4.11 Focus Not Obscured).",
    fix: "Add scroll-margin-top or scroll-padding-top so focus stays visible below the header.",
  },
]

const tocEntries: GuideTocEntry[] = [
  { id: "why", label: "Why focus management matters" },
  { id: "try-it", label: "Try it: live demo" },
  { id: "wcag", label: "WCAG 2.2 criteria" },
  { id: "focus-order-tabindex", label: "1. Focus order and tabindex" },
  { id: "focus-visible", label: "2. Keep focus visible" },
  { id: "moving-focus-programmatically", label: "3. Moving focus from script" },
  { id: "focus-traps", label: "4. Focus traps for modals" },
  { id: "focus-restoration", label: "5. Restoring focus" },
  { id: "roving-tabindex", label: "6. Roving tabindex" },
  { id: "skip-links-route-change", label: "7. Skip links and navigation" },
  { id: "focus-not-obscured", label: "8. Focus not obscured" },
  { id: "testing", label: "How to test" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "checklist", label: "Checklist" },
  { id: "faq", label: "FAQ" },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What the browser handles",
      items: [
        "Tab order that follows the order of your HTML",
        "Focus and keyboard support on native controls",
        <>A ring when it is needed, through <code>:focus-visible</code></>,
        <>Keeping focus off the page behind a <code>showModal()</code> dialog</>,
      ],
    },
    {
      kind: "todo",
      title: "Still your job",
      items: [
        "Moving focus to a neighbor before you delete a row",
        "Starting a new view at its heading",
        "Returning focus to the control that opened something",
        "One Tab stop for each composite widget",
        "Keeping sticky headers off the focused element",
      ],
    },
  ],
}

export default function FocusManagementGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route="/guides/focus-management" title={pageTitle} description={pageDescription} datePublished="2026-07-13" />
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
                    Focus Management
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero
            route="/guides/focus-management"
            badge="Implementation Guide"
            title="Focus Management: The Complete Accessibility Guide"
            glance={glance}
            demo
            checklistId="checklist"
          >
            Focus is the keyboard user&apos;s cursor. This guide covers every
            part of managing it well — <code>tabindex</code>,{" "}
            <code>:focus-visible</code>, moving focus programmatically, focus
            traps, restoration, roving <code>tabindex</code>, skip links, and
            route-change focus — with copy-ready code mapped to WCAG 2.2.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* What & why */}
            <GuideSection id="why">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Why Focus Management Matters
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  A sighted mouse user can look anywhere and click anything. A
                  person using a keyboard, a switch device, or a screen reader
                  mostly works through{" "}
                  <strong className="text-slate-900 dark:text-white">
                    the one element that currently has focus
                  </strong>
                  , because that is where their key presses go. Focus is their
                  cursor and their sense of place. When it moves
                  logically and stays visible, the interface is navigable. When it
                  jumps unexpectedly, disappears, or gets stuck, the interface
                  becomes unusable — no matter how good it looks.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Most focus bugs come from dynamic behavior that native HTML never
                  had to handle: a dialog opens and focus stays behind it, a single
                  page app changes route without resetting focus, a list item is
                  deleted and focus falls back to <code>&lt;body&gt;</code>, or a
                  designer removes the focus outline because it &ldquo;looks
                  cluttered.&rdquo; This guide works through each situation with a
                  concrete fix, and ties every technique back to the WCAG success
                  criteria it satisfies.
                </p>
              </div>
            </GuideSection>

            {/* Live demo */}
            <GuideSection id="live-demo" wide>
              <FocusManagementDemo />
            </GuideSection>

            {/* WCAG mapping */}
            <GuideSection id="wcag">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                The WCAG 2.2 Criteria Focus Management Covers
              </h2>
              <div tabIndex={0} role="region" aria-label="WCAG 2.2 success criteria that depend on correct focus management and what each requires" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    WCAG 2.2 success criteria that depend on correct focus
                    management and what each requires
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
                        What it requires
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-1-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.1.1 Keyboard
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">All functionality can be operated from a keyboard.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.1.2 No Keyboard Trap
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Focus can always leave a component using the keyboard alone.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-3" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.3 Focus Order
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Focus order preserves meaning and operability (logical sequence).</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.7 Focus Visible
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">People using a keyboard can see which element has focus.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-11" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.11 Focus Not Obscured (Min)
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">The focused element is not entirely hidden by other content.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/3-2-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          3.2.1 On Focus
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Moving focus to a component does not trigger an unexpected change of context.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-4 text-sm">
                WCAG 2.2 added{" "}
                <Link href="/wcag/2-4-11" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.11 Focus Not Obscured (Minimum)
                </Link>{" "}
                at AA — a common failure with sticky headers and cookie banners.
                For the full picture see the{" "}
                <Link href="/guides/wcag-2-2-aa-requirements" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 Level AA requirements
                </Link>{" "}
                and the interactive{" "}
                <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 checklist
                </Link>
                .
              </p>
            </GuideSection>

            {/* 1. Focus order & tabindex */}
            <GuideSection id="focus-order-tabindex">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <MoveRight className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                1. Focus Order &amp; the tabindex Attribute
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                The Tab order follows the DOM order by default. That is the single
                most important thing to get right: if your source order matches
                your visual reading order, focus order is correct for free. CSS
                that visually reorders content (<code>flex-direction</code>,{" "}
                <code>order</code>, <code>grid</code> placement) does{" "}
                <em>not</em> change focus order, so a mismatch between visual and
                DOM order is a classic way to fail{" "}
                <Link href="/wcag/2-4-3" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.3
                </Link>
                . The <code>tabindex</code> attribute takes three kinds of value:
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<!-- tabindex="0": add a CUSTOM element to the natural Tab order -->
<div role="button" tabindex="0" onkeydown="/* handle Enter/Space */">
  Custom control
</div>

<!-- tabindex="-1": focusable from script (or a click), not in the Tab sequence -->
<h1 tabindex="-1">Page title we move focus to on route change</h1>

<!-- tabindex="1+": AVOID. Overrides DOM order for the whole page. -->
<input tabindex="3">  <!-- fragile, surprising, hard to maintain -->`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Prefer native interactive elements — <code>&lt;button&gt;</code>,{" "}
                <code>&lt;a href&gt;</code>, <code>&lt;input&gt;</code>,{" "}
                <code>&lt;select&gt;</code> — which are focusable and keyboard
                operable without any <code>tabindex</code> at all. Only reach for{" "}
                <code>tabindex=&quot;0&quot;</code> when you have genuinely built a
                custom control, and add the matching keyboard handlers. See the{" "}
                <Link href="/guides/keyboard-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  keyboard accessibility guide
                </Link>{" "}
                for the full interaction model.
              </p>
            </GuideSection>

            {/* 2. Focus visible */}
            <GuideSection id="focus-visible">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Eye className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                2. Keep Focus Visible with :focus-visible
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                One of the most common focus bugs is{" "}
                <code>outline: none</code>. The ring used to appear on every
                mouse click, so people removed it, and it never came back for
                keyboard users. The fix is <code>:focus-visible</code>, which the
                browser applies only when a visible indicator is warranted:
                keyboard focus, and text fields however they are focused, but not
                a mouse click on a button. Browsers use it for their own default
                ring now, too.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`/* Never do this — hides focus from keyboard users everywhere */
:focus { outline: none; }

/* Do this: a strong ring for keyboard users, quiet when a button is clicked */
:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}

/* Only needed if other CSS puts an outline on plain :focus */
:focus:not(:focus-visible) { outline: none; }`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Make the indicator obvious: give it enough thickness and offset to
                read clearly, and make a custom ring at least as visible as the
                browser default it replaces. Any visible indicator meets{" "}
                <Link href="/wcag/2-4-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.7 Focus Visible
                </Link>
                ; a ring you style yourself also needs 3:1 against the colors next
                to it under{" "}
                <Link href="/wcag/1-4-11" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  1.4.11 Non-text Contrast
                </Link>
                . Check your indicator colors with the{" "}
                <Link href="/tools/contrast-checker" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  contrast checker
                </Link>
                .
              </p>
              <p className="mt-4 text-slate-700 dark:text-slate-300 leading-relaxed">
                For one focus style that keeps 3:1 on any solid background, try the{" "}
                <Link href="/recipes/two-tone-focus-ring" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  two-tone focus ring recipe
                </Link>
                , with a live lab and five places focus still fails.
              </p>
            </GuideSection>

            {/* 3. Moving focus programmatically */}
            <GuideSection id="moving-focus-programmatically">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <MousePointerClick className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                3. Moving Focus Programmatically
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                When the interface changes in a way the user did not directly
                trigger a focus for — new content appears, a step completes, a
                view swaps — you often need to move focus deliberately. Use{" "}
                <code>element.focus()</code>, and reach for{" "}
                <code>preventScroll</code> when you want to decide the scrolling
                yourself: left alone, browsers move an off-screen target to about
                the middle of the window.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`// Move focus to a heading or region after inserting content.
// The target needs tabindex="-1" so it can receive programmatic focus.
function focusTarget(el) {
  if (!el) return
  el.focus({ preventScroll: true })         // don't yank the viewport
  el.scrollIntoView({ block: "nearest" })   // then move only as far as needed
}

// Example: after loading a new panel of results
const heading = document.querySelector("#results-heading")
focusTarget(heading)`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Two rules keep this safe. First, only move focus in response to a
                user action or a change the user asked for. Moving focus out from
                under someone as they read is disorienting, and WCAG counts it as
                a change of context (the AAA criterion{" "}
                <Link href="/wcag/3-2-5" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  3.2.5 Change on Request
                </Link>{" "}
                is this rule). Second, never focus something the user cannot see. If you must
                announce a change without moving focus, use an{" "}
                <code>aria-live</code> region instead — covered in the{" "}
                <Link href="/reference/aria" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  ARIA reference
                </Link>
                .
              </p>
            </GuideSection>

            {/* 4. Focus traps */}
            <GuideSection id="focus-traps">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Focus className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                4. Focus Traps for Modal Dialogs
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                A modal takes over the screen, so while it is open, keyboard focus
                must stay inside it: Tab from the last control wraps to the first,
                Shift+Tab from the first wraps to the last, and the rest of the
                page is inert. This is the one place an intentional focus trap is
                correct. The native <code>&lt;dialog&gt;</code> element with{" "}
                <code>showModal()</code> does this for you, including
                Escape-to-close. One difference is expected: on its way round, Tab
                may stop at the browser&apos;s own toolbar. The{" "}
                <Link href="/guides/accessible-dialog" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  accessible dialog guide
                </Link>{" "}
                covers that element in full, including where initial focus
                belongs and what to do when the trigger no longer exists.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<button id="open-confirm">Delete project</button>

<dialog id="confirm" aria-labelledby="confirm-title">
  <h2 id="confirm-title">Delete this project?</h2>
  <p>This action cannot be undone.</p>
  <!-- method="dialog": either button closes it, and dialog.returnValue says which -->
  <form method="dialog">
    <button value="cancel">Cancel</button>
    <button value="delete">Delete</button>
  </form>
</dialog>

<script>
  const dialog = document.getElementById("confirm")
  const openButton = document.getElementById("open-confirm")
  // showModal() moves focus into the dialog, makes the page behind it inert
  // and enables Escape. Closing it puts focus back where it was.
  openButton.addEventListener("click", () => dialog.showModal())
</script>`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                If you build a custom overlay instead, you must add{" "}
                <code>role=&quot;dialog&quot;</code>,{" "}
                <code>aria-modal=&quot;true&quot;</code>, an accessible name, a
                focus trap, Escape-to-close, and focus restoration yourself. Keep
                the trap <em>escapable</em> — a trap with no keyboard exit fails{" "}
                <Link href="/wcag/2-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.1.2 No Keyboard Trap
                </Link>
                . React developers can see the ref-based version in the{" "}
                <Link href="/guides/react-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  React accessibility guide
                </Link>
                .
              </p>
            </GuideSection>

            {/* 5. Focus restoration */}
            <GuideSection id="focus-restoration">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Undo2 className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                5. Restore Focus When Things Close or Disappear
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Two situations demand that you put focus somewhere sensible.
                First, when a dialog, menu, or popover closes, focus must return
                to the control that opened it. Otherwise it falls to{" "}
                <code>&lt;body&gt;</code>: there is no ring, and where the next
                Tab goes is up to the browser. Chrome and Firefox usually carry on
                from where the element was, while Safari&apos;s engine may go back
                to the top of the page. Second, when you remove the currently focused element (deleting a
                list row, dismissing a card), move focus to a neighbor{" "}
                <em>before</em> the element leaves the DOM.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`// Pattern A: remember the opener, restore on close
let opener = null
function openMenu(trigger) {
  opener = trigger              // the button that opened the menu
  menu.hidden = false
  menu.querySelector("[role=menuitem]").focus()
}
function closeMenu() {
  menu.hidden = true
  opener?.focus()               // send focus back where it came from
}

// Pattern B: deleting the focused item: focus the next best thing first.
// Every row and the list container need tabindex="-1", or focus() does nothing.
function removeRow(row) {
  const next = row.nextElementSibling || row.previousElementSibling
  ;(next || row.closest("[data-list]")).focus()
  row.remove()
}`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                For deletions, the rows and the container that receives fallback
                focus all need <code>tabindex=&quot;-1&quot;</code>, because{" "}
                <code>focus()</code> does nothing on an element that cannot take
                focus. Ideally, a separate <code>aria-live</code> region announces
                what was removed. This
                keeps the focus order coherent (
                <Link href="/wcag/2-4-3" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.3
                </Link>
                ) and prevents the silent &ldquo;where did I go?&rdquo; moment
                that derails screen reader users.
              </p>
            </GuideSection>

            {/* 6. Roving tabindex */}
            <GuideSection id="roving-tabindex">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <KeyRound className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                6. Roving tabindex for Composite Widgets
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                <Link href="/guides/accessible-tabs" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  Tabs
                </Link>
                , toolbars,{" "}
                <Link href="/guides/accessible-menu" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  menus
                </Link>
                ,{" "}
                <Link href="/guides/accessible-tree-view" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  tree views
                </Link>
                ,{" "}
                <Link href="/guides/accessible-data-grid" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  data grids
                </Link>
                , and radio-style groups should be a{" "}
                <em>single</em> Tab stop — you Tab into the widget, then arrow keys
                move between its items, and Tab moves on to the next widget.
                Roving <code>tabindex</code> is the standard technique: exactly one
                item is <code>tabindex=&quot;0&quot;</code> at a time and the rest
                are <code>tabindex=&quot;-1&quot;</code>.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`// <div role="toolbar" aria-label="..."> with roving tabindex:
// only the active button is tabbable.
const toolbar = document.querySelector("[role=toolbar]")
const buttons = [...toolbar.querySelectorAll("button")]
const setActive = (active) =>
  buttons.forEach((b, i) => (b.tabIndex = i === active ? 0 : -1))
setActive(0)

toolbar.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return
  if (e.altKey || e.ctrlKey || e.metaKey) return   // browser shortcuts
  e.preventDefault()
  // Start from the focused button, so it is right after a mouse click too.
  const from = buttons.indexOf(document.activeElement)
  const step = e.key === "ArrowRight" ? 1 : -1
  const to = (from + step + buttons.length) % buttons.length
  setActive(to)                                    // one Tab stop...
  buttons[to].focus()                              // ...and DOM focus moves with it
})`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                The alternative, <code>aria-activedescendant</code>, keeps DOM
                focus on the container and points at a virtually-active child by
                id — better when focus must stay on a text input, as in a{" "}
                <Link href="/guides/accessible-combobox" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  combobox
                </Link>
                . Follow the exact key bindings in the{" "}
                <a
                  href="https://www.w3.org/WAI/ARIA/apg/patterns/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                >
                  ARIA Authoring Practices patterns
                </a>{" "}
                and confirm the roles and states in our{" "}
                <Link href="/reference/aria" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  ARIA roles &amp; attributes reference
                </Link>
                .
              </p>
            </GuideSection>

            {/* 7. Skip links & route change */}
            <GuideSection id="skip-links-route-change">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Route className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                7. Skip Links &amp; Focus on Navigation
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                A skip link lets keyboard users jump past a repeated header
                straight to the main content. It is the first focusable element on
                the page, visually hidden until focused, and it moves focus to a{" "}
                <code>&lt;main&gt;</code> target. In a single page app, you also
                need to move focus on route change, because swapping content
                client-side does not reset focus the way a full page load does.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`<!-- Skip link: first in the DOM, revealed on focus -->
<a href="#main" class="skip-link">Skip to main content</a>
...
<main id="main" tabindex="-1">…</main>

<style>
  .skip-link {
    position: absolute;
    left: -9999px;          /* off-screen until focused */
  }
  .skip-link:focus {
    left: 1rem; top: 1rem;  /* pull into view on focus */
    z-index: 1000;
  }
</style>`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                On client-side navigation, move focus to the new view&apos;s{" "}
                <code>&lt;h1&gt;</code> (with{" "}
                <code>tabindex=&quot;-1&quot;</code>) or its{" "}
                <code>&lt;main&gt;</code> region so keyboard and screen reader
                users are not stranded on a stale link. It keeps the focus order
                meaningful (
                <Link href="/wcag/2-4-3" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.3
                </Link>
                ); the framework-specific version is in the{" "}
                <Link href="/guides/react-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  React accessibility guide
                </Link>
                .
              </p>
            </GuideSection>

            {/* 8. Focus not obscured */}
            <GuideSection id="focus-not-obscured">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <EyeOff className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                8. Keep Focus Unobscured (WCAG 2.2)
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                New in WCAG 2.2,{" "}
                <Link href="/wcag/2-4-11" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.11 Focus Not Obscured (Minimum)
                </Link>{" "}
                requires that when an element receives focus, it is not{" "}
                <em>entirely</em> hidden by author-created content. The usual
                culprit is a sticky header or footer: you go back up the page with
                Shift+Tab, the browser scrolls each field only as far as the top
                of the window, and the header covers it, so you cannot see what
                you are typing into. Reserve space with{" "}
                <code>scroll-margin-top</code>.
              </p>
              <pre tabIndex={0} className="rounded-lg bg-slate-900 text-slate-100 text-sm p-4 overflow-x-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"><code>{`/* Sticky header 64px tall */
header { position: sticky; top: 0; height: 64px; }

/* When any element is scrolled to on focus, leave room for the header
   so it is never hidden underneath it. */
:target,
[tabindex],
a, button, input, select, textarea {
  scroll-margin-top: 80px;   /* header height + a little breathing room */
}

/* Or one rule for the whole page (W3C technique C43):
   html { scroll-padding-top: 80px; } */`}</code></pre>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Test it the way a user hits it: Tab down the whole page and
                Shift+Tab back up, and watch for any focused control that
                disappears behind fixed content. Cookie banners, chat widgets, and
                &ldquo;back to top&rdquo; buttons are frequent offenders. The
                stricter AAA version, 2.4.12 Focus Not Obscured (Enhanced), asks
                that no part of the focused element is hidden. 2.4.13 Focus
                Appearance, also AAA, sets a minimum size and contrast for the
                indicator itself.
              </p>
            </GuideSection>

            {/* Keyboard & SR cards */}
            <GuideSection>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2">
                      <KeyRound className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <CardTitle className="text-lg">Focus Order Rules</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-2">
                      <li>DOM order = reading order; don&apos;t reorder with CSS alone.</li>
                      <li>Never use a positive <code>tabindex</code>.</li>
                      <li>Use <code>tabindex=&quot;-1&quot;</code> for programmatic targets only.</li>
                      <li>One Tab stop per composite widget (roving <code>tabindex</code>).</li>
                      <li>Restore focus to the trigger when overlays close.</li>
                    </ul>
                    <p className="text-sm text-muted-foreground mt-3">
                      More in the{" "}
                      <Link href="/guides/keyboard-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                        keyboard accessibility guide
                      </Link>
                      .
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-start gap-3 pb-3">
                    <div className="rounded-lg bg-purple-100 dark:bg-purple-900/30 p-2">
                      <Eye className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                    </div>
                    <CardTitle className="text-lg">Focus Visibility Rules</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-2">
                      <li>Style <code>:focus-visible</code>; never bare <code>outline: none</code>.</li>
                      <li>Indicator contrast at least 3:1 against neighbors.</li>
                      <li>Keep focus out from under sticky headers (2.4.11).</li>
                      <li>Focus a visible target; announce silent changes with live regions.</li>
                      <li>Don&apos;t change context just because focus arrives (3.2.1).</li>
                    </ul>
                    <p className="text-sm text-muted-foreground mt-3">
                      Verify with the{" "}
                      <Link href="/guides/screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                        screen reader testing guide
                      </Link>
                      .
                    </p>
                  </CardContent>
                </Card>
              </div>
            </GuideSection>

            {/* Testing */}
            <GuideSection id="testing">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <Bug className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                How to Test Focus Management
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Automated scanners can only partially check focus. They flag
                positive <code>tabindex</code> and scrolling areas a keyboard
                cannot reach, but focus <em>order</em> and{" "}
                <em>restoration</em> need a human at the keyboard. Run this pass on
                every interactive view:
              </p>
              <ol className="space-y-3 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Tab through the whole page.</strong>{" "}
                  Focus should move in reading order, and the focused element
                  should always be clearly visible.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Open and close every overlay.</strong>{" "}
                  Focus enters the dialog, is trapped inside, and returns to the
                  trigger on close (Escape and the close button both).
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Operate composite widgets.</strong>{" "}
                  Tab reaches the widget once; arrow keys move within it; Tab moves
                  on.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Trigger dynamic changes.</strong>{" "}
                  Delete a row, load results, submit a form — confirm focus lands
                  somewhere sensible, not on <code>&lt;body&gt;</code>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Tab back up.</strong>{" "}
                  Going down the page and up again, no focused control hides behind a sticky header or banner.
                </li>
              </ol>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Layer in automated help: <code>axe-core</code> flags positive{" "}
                <code>tabindex</code>, though it has no rule for a missing focus
                ring, and you can assert focus in end-to-end tests (in Playwright,{" "}
                <code className="[overflow-wrap:anywhere]">await expect(page.locator(&quot;:focus&quot;)).toHaveText(...)</code>
                ). See{" "}
                <Link href="/guides/automated-vs-manual-accessibility-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  automated vs manual testing
                </Link>{" "}
                for where each fits, then scan a live page with the{" "}
                <Link href="/tools/url-accessibility-auditor" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  URL accessibility auditor
                </Link>
                , which also presses Tab through the page and looks for controls
                that show no focus indicator.
              </p>
            </GuideSection>

            {/* Anti-patterns */}
            <GuideSection id="mistakes">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Common Focus Mistakes &amp; How to Fix Them
              </h2>
              <div tabIndex={0} role="region" aria-label="Common focus management anti-patterns, why they fail, and the fix" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Common focus management anti-patterns, why they fail, and the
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
                Focus Management Checklist
              </h2>
              <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Logical order.</strong>{" "}
                  Tab order matches the visual reading order; no positive{" "}
                  <code>tabindex</code>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Always visible.</strong>{" "}
                  Every focusable element shows a clear{" "}
                  <code>:focus-visible</code> indicator with 3:1 contrast.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Overlays trap &amp; restore.</strong>{" "}
                  Modals move focus in, trap it, close on Escape, and return focus
                  to the trigger.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Widgets have one Tab stop.</strong>{" "}
                  Roving <code>tabindex</code> or{" "}
                  <code>aria-activedescendant</code> for tabs, menus, toolbars.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Navigation moves focus.</strong>{" "}
                  Skip link to <code>&lt;main&gt;</code>; route changes focus the
                  new heading.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Deletions relocate focus.</strong>{" "}
                  Removing the focused element moves focus to a neighbor first.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Nothing obscures focus.</strong>{" "}
                  Sticky headers and banners never hide the focused control (
                  <code>scroll-margin-top</code>).
                </li>
              </ol>
              <p className="text-muted-foreground leading-relaxed mt-6">
                Work through the full{" "}
                <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 checklist
                </Link>{" "}
                to see focus in the context of every other requirement.
              </p>
            </GuideSection>

            {/* CTA */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Find Focus Issues on Your Site
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  Scan any page with our free axe-core-powered auditor to catch
                  missing focus indicators, positive <code>tabindex</code>, and
                  unlabeled controls — then run the manual keyboard pass above.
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
            <RelatedContent excludeUrl="/guides/focus-management"
              content="focus management tabindex focus-visible focus trap focus order roving tabindex skip link programmatic focus focus restoration keyboard accessibility screen reader wcag 2.4.3 2.4.7 2.4.11 2.1.2 modal dialog"
              title="Related Guides & Tools"
              maxItems={6}
              showDescriptions={true}
            />
          </GuideAfter>
        </article>
      </div>
    </>
  )
}
