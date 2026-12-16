import type { Metadata } from "next"
import Link from "next/link"
import {
  BreadcrumbStructuredData,
  FAQStructuredData,
} from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"
import { Button } from "@/components/ui/button"
import { ArrowRight, ShieldCheck, ListChecks } from "lucide-react"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { clampDescription } from "@/lib/metadata"
import { BreadcrumbsDemo } from "@/components/guides/demos/breadcrumbs-demo"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

const pageTitle = "Accessible Breadcrumb Navigation: A Complete Guide"
const pageDescription =
  "A breadcrumb trail shows where the current page sits in a site's hierarchy, and it answers to two audiences at once: screen reader users through ARIA, and search engines through BreadcrumbList structured data. This guide covers the semantic markup (a named nav landmark wrapping an ordered list), marking the current page with aria-current, hiding the separators from assistive technology, keeping the visible trail and the structured data in sync, and truncating long trails on mobile without breaking either. Copy-ready HTML and JSON-LD mapped to WCAG 2.2."

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "accessible breadcrumbs",
    "breadcrumb accessibility",
    "aria breadcrumb",
    "breadcrumb navigation accessibility",
    "aria-current page",
    "aria-current breadcrumb",
    "breadcrumb aria-label",
    "accessible breadcrumb navigation",
    "breadcrumb separators accessibility",
    "breadcrumblist schema",
    "breadcrumb structured data",
    "breadcrumb ol vs ul",
    "breadcrumb wcag",
    "wcag 2.4.8 location",
    "breadcrumb screen reader",
    "accessible breadcrumb html",
    "breadcrumb current page",
    "responsive breadcrumbs accessibility",
    "breadcrumb truncation accessibility",
    "nav aria-label breadcrumb",
  ],
  alternates: {
    canonical: "/guides/accessible-breadcrumbs",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/guides/accessible-breadcrumbs",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Guide`,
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
      `/api/og?title=${encodeURIComponent(pageTitle)}&section=Guide`,
    ],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Guides", url: "https://accessibility.build/guides" },
  {
    name: "Accessible Breadcrumbs",
    url: "https://accessibility.build/guides/accessible-breadcrumbs",
  },
]

const faqs = [
  {
    question: "Should a breadcrumb use an ordered list or an unordered list?",
    answer:
      "An ordered list. The whole point of a breadcrumb is that the items run in a meaningful sequence, from the site root down to the current page, and ol is the element for a list whose order matters. Do not expect a screen reader user to hear a difference, though: browsers expose ol and ul with the same list role, and once CSS removes the numbers both are announced as a list with a number of items. Some very well-known examples, including the ones in W3C technique G65, use a ul, and nobody is locked out by that. Wrap the list in a nav element with an accessible name, and put one li per crumb, which is the part that gives people the item count.",
  },
  {
    question: "Do I need aria-label on the breadcrumb nav?",
    answer:
      "Yes, if the page has more than one navigation region, which almost every page does. A nav element exposes the navigation landmark, and two unnamed navigation landmarks both announce simply as navigation, so a screen reader user browsing the landmarks list cannot tell the breadcrumb apart from the main menu. Give it aria-label=\"Breadcrumb\", and it becomes Breadcrumb navigation in the landmarks list. Do not write aria-label=\"Breadcrumb navigation\", because the role already contributes the word navigation and the user would hear it twice. The single word Breadcrumb is the conventional and correct name.",
  },
  {
    question: "Should the last breadcrumb be a link?",
    answer:
      "It can be either a link to the current page or plain text, and both are accepted. What matters is that the current page is marked with aria-current=\"page\" so assistive technology announces it as the current location, and that it is not a link to a different page. The WAI-ARIA Authoring Practices example uses a link to the current page carrying aria-current=\"page\"; many teams instead render the last crumb as a plain span with aria-current=\"page\", which avoids a link that navigates to the page you are already on. Choose one, keep it consistent, and never let bold text or color be the only thing that marks the current crumb.",
  },
  {
    question: "What is aria-current=\"page\" and where does it go?",
    answer:
      "aria-current is a state that marks the one item in a set that represents the user's current position, and the value page is the variant for the page within a navigation trail. In a breadcrumb it goes on the last crumb only, the one that names the page you are on. A screen reader announces that item as current page, which is how a non-visual user knows where the trail ends. Put it on exactly one crumb; putting aria-current on every crumb, or using it on more than one, defeats the purpose. The value should be page for breadcrumbs, not the generic aria-current=\"true\", because page is more precise, although true is still valid.",
  },
  {
    question: "How do I make breadcrumb separators accessible?",
    answer:
      "Treat the separators as decoration, because that is what they are. A slash, chevron, or arrow between crumbs conveys nothing that the list structure does not already convey, so it must not be read aloud. The cleanest technique is to draw the separator with CSS, using a ::before or ::after pseudo-element on each list item, as long as you do not draw it as plain text. Browsers pass text in the content property on to screen readers, so content: \"/\" is read aloud like any other slash. Draw the line with a border on an empty box, as the WAI-ARIA Authoring Practices example does, or give the text an empty alternative with content: \"/\" / \"\". If the separator has to live in the markup, for example an inline SVG icon, give it aria-hidden=\"true\" so screen readers skip it. Never place the separator inside the link text, and never leave a bare slash as real text, or many users will hear Home slash Products slash Shoes.",
  },
  {
    question: "Are breadcrumbs required by WCAG?",
    answer:
      "No single criterion says every page must have a breadcrumb. Breadcrumbs are a technique, not a requirement. They are the standard way to satisfy 2.4.8 Location, which is a AAA criterion about helping users understand where they are within a set of pages, and W3C lists them as a technique for that criterion only. Do not count on one for 2.4.5 Multiple Ways at AA: a breadcrumb leads up to parent pages, it does not help someone find a page the way site search or a sitemap does. So while you are not obligated to use breadcrumbs, when you do, the markup has to meet the A and AA criteria that apply to any navigation: correct structure and a programmatic current page under 1.3.1, names and states under 4.1.2, clear link text under 2.4.4, no reliance on color under 1.4.1, and a visible focus indicator under 2.4.7.",
  },
  {
    question: "Do breadcrumbs need structured data, and does it help SEO?",
    answer:
      "Structured data is separate from accessibility and serves a different consumer. The ARIA markup is read by screen readers; the BreadcrumbList JSON-LD is read by search engines, and it helps Google show a breadcrumb trail instead of a raw URL in desktop search results. Since January 2025, mobile results have shown only the domain. Adding it is optional but worthwhile for discoverability. The rule that connects the two is that the structured data must describe the same trail the user can see on the page. Google's structured data guidelines say not to mark up content that readers of the page cannot see, so a BreadcrumbList that lists pages the breadcrumb does not show, or names them differently, is both a structured-data violation and a signal that your two representations have drifted apart. Generate the visible list and the JSON-LD from one source so they cannot disagree.",
  },
  {
    question: "How should breadcrumbs behave on a small screen?",
    answer:
      "Long trails have to fit narrow viewports without breaking the trail or the layout. The safe pattern is to collapse the middle of the trail but keep every crumb one press away, showing the root, an expandable control, and the last one or two crumbs, so it reads as Home, ellipsis, Current. The collapse control must be a real button with an accessible name such as Show full path, not a bare ellipsis that does nothing, and activating it should reveal the hidden crumbs. Do not solve the space problem by deleting the middle crumbs with no way to bring them back, and do not shorten the structured data to match: it should still describe the full trail. Also make sure the row can wrap or scroll rather than forcing horizontal page scrolling, which would fail 1.4.10 Reflow.",
  },
]

const antiPatterns = [
  {
    bad: "The separator is real text, so a screen reader reads \"Home slash Products slash Shoes\".",
    why: "The slash, chevron, or arrow is decoration that conveys nothing the list already conveys, and reading it aloud clutters every crumb. It is noise rather than a WCAG failure. The same happens with a slash typed into the CSS content property.",
    fix: "Draw separators with a border on an empty ::before or ::after, or write content: \"/\" / \"\" so the text has an empty alternative. If they must be in the markup, add aria-hidden=\"true\".",
  },
  {
    bad: "The breadcrumb nav has no accessible name.",
    why: "It announces only as \"navigation,\" identical to the main menu and any other nav, so a screen reader user cannot pick it out of the landmarks list (weakens 1.3.1).",
    fix: "Add aria-label=\"Breadcrumb\" to the nav, without the word navigation in the label since the role already supplies it.",
  },
  {
    bad: "The current page is unmarked, or is a link to a different page.",
    why: "Nothing tells a screen reader user which crumb is the page they are on, so the trail has no endpoint and the location cue is lost (weakens 1.3.1).",
    fix: "Mark the last crumb with aria-current=\"page\", and make it plain text or a link to the current page, never a link elsewhere.",
  },
  {
    bad: "The crumbs are divs and spans with no list.",
    why: "The trail has no programmatic structure and no item count, so assistive technology cannot present it as a list or say how many steps it has (can fail 1.3.1).",
    fix: "Use an ordered list: a nav wrapping an ol, with one li per crumb, so the sequence is exposed.",
  },
  {
    bad: "The current crumb is distinguished only by bold text or a color.",
    why: "A screen reader gets nothing at all (fails 1.3.1), and if color is the only visual cue, anyone who cannot perceive it gets nothing either (fails 1.4.1).",
    fix: "Convey the current page with aria-current=\"page\" plus a visible non-color cue, not styling alone.",
  },
  {
    bad: "The BreadcrumbList structured data lists a different trail than the one on screen.",
    why: "Google's guidelines say not to mark up content that readers cannot see, so a mismatch is a structured-data violation and a sign the two representations have drifted.",
    fix: "Generate the visible list and the JSON-LD from a single array of crumbs so they cannot disagree.",
  },
  {
    bad: "On mobile the middle crumbs are deleted to save space.",
    why: "Nobody can get them back, because an ellipsis with no control leaves nothing to expand, and if the JSON-LD is built from the shortened list it loses them too.",
    fix: "Collapse the middle behind a real button with a name like \"Show full path,\" keep the structured data complete, or let the row wrap.",
  },
]

const tocEntries: GuideTocEntry[] = [
  { id: "the-core-idea", label: "Why breadcrumbs matter" },
  { id: "try-it", label: "Try it: live demo" },
  { id: "wcag", label: "WCAG 2.2 criteria" },
  { id: "minimum-viable-breadcrumb", label: "1. The minimum breadcrumb" },
  { id: "separators", label: "2. Separators are decoration" },
  { id: "aria-current", label: "3. Marking the current page" },
  { id: "structured-data", label: "4. BreadcrumbList data" },
  { id: "truncation-responsive", label: "5. Long trails on small screens" },
  { id: "how-sr-users-experience-it", label: "6. What it sounds like" },
  { id: "testing", label: "How to test" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "checklist", label: "Checklist" },
  { id: "faq", label: "FAQ" },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What a good breadcrumb gives people",
      items: [
        "Where this page sits in the site, the same on every visit",
        "A named landmark they can jump straight to",
        "A list, so they know how many steps there are",
        <>&ldquo;Current page&rdquo; at the end of the trail</>,
      ],
    },
    {
      kind: "todo",
      title: "Still your job",
      items: [
        "Keeping the separators out of what is read aloud",
        <><code>aria-current=&quot;page&quot;</code> on the last crumb, and only there</>,
        <>Keeping the <code>BreadcrumbList</code> data the same as the visible trail</>,
        "Collapsing long trails behind a real button",
      ],
    },
  ],
}

export default function AccessibleBreadcrumbsGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route="/guides/accessible-breadcrumbs" title={pageTitle} description={pageDescription} datePublished="2026-08-17" />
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
                  <span
                    aria-current="page"
                    className="text-slate-900 dark:text-white font-medium"
                  >
                    Accessible Breadcrumbs
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero
            route="/guides/accessible-breadcrumbs"
            badge="Implementation Guide"
            title="Accessible Breadcrumb Navigation"
            glance={glance}
            demo
            checklistId="checklist"
          >
            A breadcrumb trail is one of the most-copied patterns on the web,
            and almost every version gets it nearly right before tripping on a
            small set of specific mistakes. It also answers to two audiences at
            once: screen reader users, through ARIA, and search engines, through
            structured data. This guide covers the semantic markup, marking the
            current page with <code>aria-current</code>, hiding the separators
            from assistive technology, keeping the visible trail and the
            <code> BreadcrumbList</code> data in sync, and shrinking long trails
            on mobile without breaking either. Copy-ready HTML and JSON-LD
            mapped to WCAG 2.2.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* The core idea */}
            <GuideSection id="the-core-idea">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Why a Breadcrumb Is an Accessibility Feature
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  A breadcrumb answers one question: where am I in this site? It
                  shows the path from the home page down through the hierarchy to
                  the page you are on, so a visitor who arrived from a search
                  result, deep inside a large site, can see the structure above
                  them and climb back up a level with a single click. That sense of
                  place is easy to take for granted when you can see the whole page
                  at once, and it is exactly what a screen reader user, moving
                  through content one element at a time, does not get for free.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  It is worth being precise about what a breadcrumb is, because the
                  name invites a misreading. A breadcrumb is a <em>location</em>{" "}
                  trail, not a <em>history</em>{" "}trail. It reflects the page&rsquo;s
                  fixed position in the site structure, the same on every visit, not
                  the sequence of pages this particular user happened to click
                  through to get here. The browser back button already handles
                  history. A breadcrumb is also not a progress indicator for a
                  multi-step form or checkout; that is a separate pattern with its
                  own markup. Keeping the trail to a genuine hierarchy is what makes
                  it predictable, and predictability is half of accessibility.
                </p>
                <div className="not-prose rounded-lg border border-teal-200 dark:border-teal-900/50 bg-teal-50 dark:bg-teal-950/20 p-5 my-6">
                  <p className="text-sm font-semibold text-teal-900 dark:text-teal-200 mb-2">
                    The idea that ties this guide together
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    A breadcrumb has to satisfy two separate contracts with two
                    different readers. The first is with assistive technology, and
                    it is written in ARIA: a named navigation landmark wrapping an
                    ordered list, with the current page marked by{" "}
                    <code>aria-current</code>. The second is with search engines,
                    and it is written as <code>BreadcrumbList</code> structured data,
                    which is what turns a raw URL into a breadcrumb trail in the
                    search result. These are independent. You can nail one and fail
                    the other, and because they are maintained in different places
                    they quietly drift apart. A good breadcrumb keeps both correct
                    and keeps them describing the same trail.
                  </p>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Breadcrumbs earn their place on sites with real depth: a store
                  with categories and subcategories, documentation with nested
                  topics, a knowledge base. On a flat site with a handful of
                  top-level pages they add clutter without adding orientation, so
                  this is a pattern to use where the hierarchy is deep enough to get
                  lost in. Where they do belong, they are a small, cheap addition
                  that helps everyone, and getting the markup right is mostly a
                  matter of a few semantic choices, which the rest of this guide
                  walks through.
                </p>
              </div>
            </GuideSection>

            {/* Live demo */}
            <GuideSection id="live-demo" wide>
              <BreadcrumbsDemo />
            </GuideSection>

            {/* WCAG mapping */}
            <GuideSection id="wcag">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                How Breadcrumbs Map to WCAG 2.2
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                The highlighted row,{" "}
                <Link href="/wcag/2-4-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  2.4.8 Location
                </Link>
                , is the criterion breadcrumbs were invented to satisfy: helping a
                user understand where the current page sits within the site. It is a
                AAA enhancement, so it is optional, but the rest of the table is not.
                Once you choose to build a breadcrumb, it has to meet the A and AA
                criteria that apply to any piece of navigation, from correct
                structure to a visible focus ring.
              </p>
              <div tabIndex={0} role="region" aria-label="WCAG 2.2 success criteria that apply to breadcrumb navigation, their conformance level, and how each one applies" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    WCAG 2.2 success criteria that apply to breadcrumb navigation,
                    their conformance level, and how each one applies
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
                        How it applies to breadcrumbs
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    <tr className="bg-blue-50/60 dark:bg-blue-950/20">
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.8 Location
                        </Link>
                      </th>
                      <td className="px-4 py-3">AAA</td>
                      <td className="px-4 py-3">A breadcrumb is the standard technique for showing where the current page sits in the site hierarchy, which is exactly what this criterion asks for.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-3-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.3.1 Info and Relationships
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">The trail is an ordered list inside a named navigation region, and which crumb is current is exposed in the markup, not just implied by styling.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/4-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          4.1.2 Name, Role, Value
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Each crumb that is a link needs a name and a role, and a collapse button needs its expanded or collapsed state. Real links and buttons with text give you this.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.4 Link Purpose (In Context)
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Each crumb&rsquo;s link text names the level it leads to, so the destination is clear from the link and its place in the trail.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-5" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.5 Multiple Ways
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">A breadcrumb leads up to parent pages, so it is not a substitute for the routes W3C lists here, such as site search, a sitemap, or a table of contents. Provide those as well.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-4-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.4.1 Use of Color
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">The current crumb must not be distinguished from the links by color alone. Give it a visible non-color cue, such as weight or a missing underline, as well as aria-current.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.7 Focus Visible
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Every crumb that is a link takes keyboard focus and shows a clearly visible focus indicator as the user tabs across the trail.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-4 text-sm">
                Each criterion links to its full reference and interactive demo. The
                complete{" "}
                <Link
                  href="/wcag"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                >
                  WCAG 2.2 criteria
                </Link>{" "}
                are one click away.
              </p>
            </GuideSection>

            {/* 1. Minimum viable breadcrumb */}
            <GuideSection id="minimum-viable-breadcrumb">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                1. The Minimum Viable Accessible Breadcrumb
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Almost all of a breadcrumb&rsquo;s accessibility comes from four
                  markup decisions, and none of them needs JavaScript. Wrap the
                  trail in a <code>&lt;nav&gt;</code> with an accessible name. Put
                  the crumbs in an <em>ordered</em> list, because their sequence
                  from root to current page is meaningful. Make every ancestor crumb
                  a link. Mark the final crumb, the current page, with{" "}
                  <code>aria-current=&quot;page&quot;</code>. Here is the whole
                  pattern:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>
    <li><a href="/shoes/">Shoes</a></li>
    <li><a href="/shoes/running/">Running</a></li>
    <li>
      <a href="/shoes/running/trailblazer/" aria-current="page">
        Trailblazer 3
      </a>
    </li>
  </ol>
</nav>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Each decision is doing real work. The{" "}
                  <code>&lt;nav aria-label=&quot;Breadcrumb&quot;&gt;</code> exposes
                  a{" "}
                  <Link href="/guides/landmarks-page-structure" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    navigation landmark
                  </Link>{" "}
                  with a distinct name, so a screen reader user can find and skip to
                  the breadcrumb, and can tell it apart from the main menu, which is
                  also a navigation landmark. Write the label as{" "}
                  <code>Breadcrumb</code>, not <code>Breadcrumb navigation</code>:
                  the role already contributes the word navigation, so the longer
                  label is announced as &ldquo;Breadcrumb navigation, navigation.&rdquo;
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The <code>&lt;ol&gt;</code>{" "}is deliberate. A breadcrumb is an
                  ordered sequence, home first and current page last, and the ordered
                  list is the element that says so. What a screen reader user
                  gets from it is the item count, &ldquo;list, four items&rdquo;,
                  and a way to move crumb by crumb. An unordered list gives them the
                  same, because browsers expose both with the same list role, and
                  W3C&rsquo;s own{" "}
                  <a href="https://www.w3.org/WAI/WCAG22/Techniques/general/G65" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    technique G65
                  </a>{" "}
                  uses one, but <code>&lt;ol&gt;</code> is the honest choice for
                  content whose order is the point.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Everything except the last crumb is a link that climbs one level
                  of the hierarchy. The last crumb names the current page and carries{" "}
                  <code>aria-current=&quot;page&quot;</code>, which section three
                  covers in full. That single attribute is what tells a non-visual
                  user which crumb is the end of the trail, and it is easy to
                  leave out, because the trail looks the same without it.
                </p>
              </div>
            </GuideSection>

            {/* 2. Separators */}
            <GuideSection id="separators">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                2. The Separators Are Decoration, Not Content
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The breadcrumb bug that is easiest to hear is not a missing
                  attribute; it is the little slash, chevron, or arrow between the
                  crumbs. Those separators are purely visual. They tell a sighted
                  user where one crumb ends and the next begins, but the list
                  structure already conveys that to assistive technology, so the
                  separator conveys nothing new. When it is real text in the markup,
                  many screen readers dutifully read it, depending on the character
                  and the punctuation setting, and the trail comes out as
                  &ldquo;Home, slash, Shoes, slash, Running, slash, Trailblazer 3.&rdquo;
                  The fix is to make sure the separator never reaches the
                  accessibility tree.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Best: draw it with CSS
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The cleanest approach keeps the separator out of the DOM entirely,
                  by generating it with a CSS pseudo-element. One trap: text in the{" "}
                  <code>content</code> property is not silent. Browsers expose it to
                  assistive technology like any other text, so a plain{" "}
                  <code>content: &quot;/&quot;</code> is read aloud just as a typed
                  slash is. Draw the line as a border on an empty box instead, which
                  is what the WAI-ARIA Authoring Practices example does, and there is
                  nothing to read:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<nav aria-label="Breadcrumb">
  <ol class="breadcrumb">
    <li><a href="/">Home</a></li>
    <li><a href="/shoes/">Shoes</a></li>
    <li><span aria-current="page">Running</span></li>
  </ol>
</nav>

<style>
  .breadcrumb { display: flex; flex-wrap: wrap; list-style: none; }
  /* An empty box before each crumb except the first, with its right
     border tilted into a slash. There is no text for anyone to hear. */
  .breadcrumb li + li::before {
    content: "";
    display: inline-block;
    height: 0.8em;
    margin: 0 0.5rem;
    border-right: 0.1em solid #64748b;   /* decorative only */
    transform: rotate(15deg);
  }
</style>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  If you want a typed character, give it an empty text alternative
                  after a second slash: <code>{`content: "/" / "";`}</code>. That
                  works in Chrome, in Firefox from version 128, and in Safari from
                  version 17.4. Older versions drop the whole declaration, so they show
                  no separator unless you put a plain{" "}
                  <code>{`content: "/";`}</code> before it, and that one is read aloud.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Acceptable: hide it with aria-hidden
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Sometimes the separator has to be in the markup, for example a
                  designed chevron delivered as an inline SVG. In that case, hide it
                  from assistive technology with{" "}
                  <code>aria-hidden=&quot;true&quot;</code>. You will often see{" "}
                  <code>focusable=&quot;false&quot;</code> on the SVG as well. That was
                  for Internet Explorer and the first version of Edge, which made every
                  inline SVG a stray tab stop; current browsers do not need it:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<ol class="breadcrumb">
  <li><a href="/">Home</a></li>
  <li aria-hidden="true">
    <svg width="16" height="16"> ... </svg>
  </li>
  <li><a href="/shoes/">Shoes</a></li>
</ol>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Two rules apply whichever technique you use. Never put the
                  separator <em>inside</em> the link, or it becomes part of the link
                  text and, worse, part of the clickable target. And never let the
                  separator be the <em>only</em> thing that keeps the crumbs apart.
                  With a list in the markup the crumbs are already separate items, so
                  hiding the separator from assistive technology loses nothing.
                </p>
              </div>
            </GuideSection>

            {/* 3. aria-current */}
            <GuideSection id="aria-current">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                3. Marking the Current Page with aria-current
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  <code>aria-current</code>{" "}is a state that marks the single item in
                  a set that represents the user&rsquo;s current position. In a
                  breadcrumb it belongs on exactly one crumb, the last one, the page
                  you are on. A screen reader announces that crumb as &ldquo;current
                  page,&rdquo; which is how a non-visual user knows the trail has
                  reached its end. Leave it off and the last crumb is just another
                  item; put it on more than one crumb and it stops meaning anything.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Use the value <code>page</code>, not the generic{" "}
                  <code>true</code>. Both are valid, but <code>aria-current</code>{" "}
                  has several token values for different kinds of set, and{" "}
                  <code>page</code>{" "}is the one that means &ldquo;the current page in
                  a set of pages,&rdquo; which is precisely a breadcrumb:
                </p>
                <div tabIndex={0} role="region" aria-label="The token values of aria-current and what each one is for" className="not-prose overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 my-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <table className="w-full text-sm text-left">
                    <caption className="sr-only">
                      The token values of aria-current and what each one is for
                    </caption>
                    <thead className="bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Value</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Use it for</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                      <tr>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top"><code>page</code></th>
                        <td className="px-4 py-3 align-top">The current page within a set of pages. This is the breadcrumb value, and also how a{" "}
                          <Link href="/guides/accessible-pagination" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                            pagination control
                          </Link>{" "}
                          and the active link in a site menu mark the current page.</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top"><code>step</code></th>
                        <td className="px-4 py-3 align-top">The current step in a multi-step process, such as a checkout progress indicator. Not a breadcrumb.</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top"><code>location</code></th>
                        <td className="px-4 py-3 align-top">The current location in a visual flow such as a diagram or map, where page does not fit.</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top"><code>true</code></th>
                        <td className="px-4 py-3 align-top">The current item when none of the specific tokens fits. Valid in a breadcrumb, but page is more precise.</td>
                      </tr>
                      <tr>
                        <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white align-top"><code>date</code>, <code>time</code></th>
                        <td className="px-4 py-3 align-top">The current date or time within a calendar or scheduler.</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Link or plain text?
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The current crumb can be a link to the current page or plain text,
                  and both are accepted. The{" "}
                  <Link href="/guides/using-aria" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    WAI-ARIA Authoring Practices
                  </Link>{" "}
                  example renders it as a link carrying{" "}
                  <code>aria-current=&quot;page&quot;</code>, which keeps every crumb
                  visually and behaviorally consistent. Many teams instead render the
                  last crumb as a plain <code>&lt;span&gt;</code> with{" "}
                  <code>aria-current=&quot;page&quot;</code>, on the reasoning that a
                  link to the page you are already on does nothing useful. Either is
                  fine; the two things that are not fine are leaving the current page
                  unmarked, and making it a link to some <em>other</em> page. (The
                  Authoring Practices call <code>aria-current</code> optional when the
                  last crumb is not a link. Keep it anyway: it costs nothing and says
                  plainly where the trail ends.) What matters is the state, not the
                  element.
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<!-- As a link (APG example) -->
<li><a href="/shoes/running/" aria-current="page">Running</a></li>

<!-- As plain text (also correct) -->
<li><span aria-current="page">Running</span></li>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  One caution: do not let styling be the <em>only</em> signal that a
                  crumb is current. Bold text says nothing to a screen reader, which
                  needs <code>aria-current</code>, and a color on its own also fails{" "}
                  <Link href="/wcag/1-4-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    1.4.1 Use of Color
                  </Link>{" "}
                  for anyone who cannot tell the hues apart. Many designs also style the current
                  crumb with <code>aria-current</code> as the CSS hook, for example{" "}
                  <code>{`[aria-current="page"] { font-weight: 600; }`}</code>, which
                  keeps the visual and the programmatic cue from ever disagreeing.
                </p>
              </div>
            </GuideSection>

            {/* 4. Structured data */}
            <GuideSection id="structured-data">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                4. The Second Contract: BreadcrumbList Structured Data
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The ARIA markup makes the breadcrumb work for people using
                  assistive technology. It does nothing for search engines, which
                  read a separate representation: <code>BreadcrumbList</code>{" "}
                  structured data. This is the markup that helps Google replace the
                  bare URL in a desktop search result with a readable trail like{" "}
                  <em>Home &rsaquo; Shoes &rsaquo; Running</em> (
                  <a href="https://developers.google.com/search/blog/2025/01/simplifying-breadcrumbs" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    mobile results have shown only the domain since January 2025
                  </a>
                  ), and it is worth adding on any site where breadcrumbs matter for
                  discoverability.
                  The recommended format is JSON-LD, a script block that describes
                  the trail as data, kept separate from the visible HTML:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "Home",    "item": "https://example.com/" },
    { "@type": "ListItem", "position": 2, "name": "Shoes",   "item": "https://example.com/shoes/" },
    { "@type": "ListItem", "position": 3, "name": "Running", "item": "https://example.com/shoes/running/" }
  ]
}
</script>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Each <code>ListItem</code> has a <code>position</code> counting
                  from one, a <code>name</code> that matches the crumb text, and an{" "}
                  <code>item</code> URL. The last item can omit its{" "}
                  <code>item</code> URL to signal the current page, though including
                  it is also accepted. This is exactly the shape the{" "}
                  <code>BreadcrumbStructuredData</code> component on this site emits
                  on pages with a breadcrumb, including this one, which you can confirm
                  by viewing source.
                </p>
                <div className="not-prose rounded-lg border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/20 p-5 my-6">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200 mb-2">
                    The rule that connects the two contracts
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    The structured data must describe the same trail the user can
                    see. Google&rsquo;s structured data guidelines say not to mark up
                    content that readers of the page cannot see, so a{" "}
                    <code>BreadcrumbList</code> that
                    lists pages the on-screen breadcrumb does not show, or names them
                    differently, is a structured-data violation as well as a sign the
                    two representations have drifted. The failure mode is mundane:
                    someone updates the visible labels, or reorders the hierarchy, and
                    forgets the JSON-LD, so the accessible trail and the SEO trail
                    slowly diverge. The reliable defense is to generate both from one
                    source.
                  </p>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  In a component-based codebase that source is usually a single array
                  of crumbs that feeds both the rendered list and the JSON-LD, so
                  they cannot disagree by construction:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`// One array of crumbs is the single source of truth.
const crumbs = [
  { name: "Home",    url: "/" },
  { name: "Shoes",   url: "/shoes/" },
  { name: "Running", url: "/shoes/running/" },
]

// The visible list and the BreadcrumbList JSON-LD both read from it,
// so the accessible trail and the SEO trail always match.
<nav aria-label="Breadcrumb">
  <ol>
    {crumbs.map((crumb, i) => {
      const isLast = i === crumbs.length - 1
      return (
        <li key={crumb.url}>
          {isLast
            ? <span aria-current="page">{crumb.name}</span>
            : <a href={crumb.url}>{crumb.name}</a>}
        </li>
      )
    })}
  </ol>
</nav>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  You may also see breadcrumbs marked up inline with microdata or
                  RDFa attributes woven into the HTML. That still works, but JSON-LD
                  is the format Google recommends and the easiest to keep correct,
                  precisely because it lives in one place rather than being scattered
                  across the markup. Whichever you choose, the accessible HTML and
                  the structured data are two different jobs: the ARIA is for the
                  screen reader, the <code>BreadcrumbList</code> is for the crawler,
                  and neither one substitutes for the other.
                </p>
              </div>
            </GuideSection>

            {/* 5. Truncation / responsive */}
            <GuideSection id="truncation-responsive">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                5. Long Trails: Truncation and Responsive Breadcrumbs
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  A five-level trail does not fit a narrow phone screen, and the
                  usual answer is to collapse the middle, showing the root, an
                  ellipsis, and the last crumb or two, so it reads as{" "}
                  <em>Home &rsaquo; &hellip; &rsaquo; Trailblazer 3</em>. Done
                  carelessly, this quietly breaks both contracts at once, so it is
                  worth doing deliberately.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The rule is simple: collapse the trail, but keep every crumb one
                  press away. If you solve the space problem by deleting the middle
                  crumbs, nobody can get them back, and if the{" "}
                  <code>BreadcrumbList</code> data is built from the same shortened
                  list, a search crawler loses the middle of the hierarchy too.
                  Instead, hide the middle crumbs with the <code>hidden</code>{" "}
                  attribute and reveal them with a control:
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<nav aria-label="Breadcrumb">
  <ol>
    <li><a href="/">Home</a></li>

    <!-- A real button, not a bare ellipsis, reveals the hidden crumbs -->
    <li>
      <button type="button" aria-expanded="false" aria-controls="crumb-rest">
        <span aria-hidden="true">&hellip;</span>
        <span class="sr-only">Show full path</span>
      </button>
    </li>

    <!-- Hidden from everyone, screen readers included, until the button's
         script removes "hidden" and sets aria-expanded="true" -->
    <li id="crumb-rest" hidden><a href="/shoes/">Shoes</a></li>
    <li><a href="/shoes/running/">Running</a></li>
    <li><span aria-current="page">Trailblazer 3</span></li>
  </ol>
</nav>`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The collapse control has to be a real <code>&lt;button&gt;</code>{" "}
                  with an accessible name, here provided by an{" "}
                  <code>.sr-only</code> label because the visible glyph is only an
                  ellipsis. It carries <code>aria-expanded</code> so its state is
                  announced, and activating it reveals the hidden crumbs. That
                  behavior is a small disclosure widget; the{" "}
                  <Link href="/guides/accessible-accordion" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    accordion and disclosure guide
                  </Link>{" "}
                  covers the pattern in depth. A simpler alternative that avoids the
                  button entirely is to let the row wrap onto two lines, or to make
                  the breadcrumb a horizontally scrollable strip, keeping every crumb
                  visible and reachable.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Whatever the approach, the breadcrumb must not force the page to
                  scroll horizontally at 320 pixels wide, which would fail{" "}
                  <Link href="/wcag/1-4-10" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    1.4.10 Reflow
                  </Link>
                  , which keeps content usable when zoomed. Wrapping and a self-scrolling
                  strip both satisfy that; a trail that pushes the whole layout wider
                  than the viewport does not.
                </p>
              </div>
            </GuideSection>

            {/* 6. How SR users experience it */}
            <GuideSection id="how-sr-users-experience-it">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                6. What a Breadcrumb Sounds Like to a Screen Reader User
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  It helps to know what all of this markup adds up to at the other
                  end. A screen reader user rarely reads a page top to bottom; they
                  move by landmark and by list. Because the breadcrumb is a named
                  navigation landmark, it shows up in the landmarks list as
                  &ldquo;Breadcrumb navigation,&rdquo; and the user can jump straight
                  to it, exactly as covered in the{" "}
                  <Link href="/guides/landmarks-page-structure" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    landmarks and page structure guide
                  </Link>
                  .
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Inside it, a well-built trail is typically announced as a list with a
                  known number of items, and each item reads as its link text with no
                  separator noise: &ldquo;Home, link. Shoes, link. Running, link.
                  Trailblazer 3, current page.&rdquo; That last phrase, current page,
                  is the payoff of <code>aria-current</code>, and it is the difference
                  between a user knowing they have reached the end of the trail and
                  wondering whether there is another crumb coming. Compare that to a
                  broken trail, where the same content might read as &ldquo;Home,
                  slash, Shoes, slash, Running, slash, Trailblazer 3&rdquo; with no
                  list, no current-page cue, and a slash after every word. The markup
                  choices in this guide are what separate the two.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The commands differ by screen reader:{" "}
                  <Link href="/guides/nvda-screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    NVDA
                  </Link>{" "}
                  and{" "}
                  <Link href="/guides/jaws-screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    JAWS
                  </Link>{" "}
                  reach the breadcrumb through the landmark and list navigation keys,
                  while{" "}
                  <Link href="/guides/voiceover-screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    VoiceOver
                  </Link>{" "}
                  uses the rotor. In every case the experience depends on the same few
                  attributes being present, which is why testing with a real screen
                  reader, covered next, is the check that matters.
                </p>
              </div>
            </GuideSection>

            {/* 7. Testing */}
            <GuideSection id="testing">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                7. Testing a Breadcrumb
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-2 mb-3">
                  Keyboard
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Tab across the trail. Every ancestor crumb should take focus in
                  order, show a clearly visible focus indicator, and activate with
                  Enter. If the current crumb is plain text it is correctly skipped;
                  if it is a link, it takes focus like the others. If you built a
                  collapse control, it should be reachable by Tab, operable with
                  Enter or Space, and it should reveal the hidden crumbs when
                  activated.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Screen reader
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  This is the test that catches the real bugs. Open the landmarks
                  list and confirm the breadcrumb appears with its name, distinct
                  from the main navigation. Move into it and listen: you should hear
                  a list and its item count, each crumb as its link text, the current page
                  announced as &ldquo;current page,&rdquo; and crucially{" "}
                  <em>no separators read aloud</em>. If you hear &ldquo;slash&rdquo;
                  between crumbs, your separators are not hidden. A plain slash in the
                  CSS <code>content</code> property is a likely cause. If you never hear
                  &ldquo;current page,&rdquo; the <code>aria-current</code> is missing.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Structured data
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Validate the <code>BreadcrumbList</code>{" "}JSON-LD with Google&rsquo;s
                  Rich Results Test or the Schema.org validator, and then do the check
                  no tool performs for you: read the structured data next to the
                  visible trail and confirm they list the same pages, in the same
                  order, with the same names.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  What tools catch, and what they do not
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Automated checkers such as{" "}
                  <Link href="/guides/axe-vs-wave" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    axe and WAVE
                  </Link>{" "}
                  will flag mechanical faults, such as two navigation landmarks with
                  nothing to tell them apart (axe), and the Rich Results Test will flag malformed
                  structured data. What none of them can judge is whether the trail is{" "}
                  <em>right</em>: whether it reflects the true hierarchy, whether the
                  current page is the one actually marked, whether the separators are
                  meaningfully hidden, or whether the visible trail and the JSON-LD
                  agree. As the{" "}
                  <Link href="/guides/automated-vs-manual-accessibility-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    automated versus manual testing guide
                  </Link>{" "}
                  puts it, the machine gets you to valid markup and a person decides
                  whether it is correct. For where this fits in a full review, see the{" "}
                  <Link href="/guides/how-to-audit-website-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    accessibility audit guide
                  </Link>
                  .
                </p>
              </div>
            </GuideSection>

            {/* Anti-patterns */}
            <GuideSection id="mistakes">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Common Breadcrumb Mistakes &amp; How to Fix Them
              </h2>
              <p className="text-muted-foreground leading-relaxed mb-6">
                These are the errors that turn up most in real breadcrumb audits.
                Most come back to two habits: treating the separators as content
                instead of decoration, and letting the visible trail, the ARIA, and
                the structured data fall out of sync.
              </p>
              <div tabIndex={0} role="region" aria-label="Common breadcrumb anti-patterns, why each one fails, and the fix" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Common breadcrumb anti-patterns, why each one fails, and the fix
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
                The Accessible Breadcrumb Checklist
              </h2>
              <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Wrapped in a named landmark.</strong>{" "}
                  The trail sits inside{" "}
                  <code>&lt;nav aria-label=&quot;Breadcrumb&quot;&gt;</code>, so it is
                  a distinct navigation landmark, without the word navigation in the label.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">An ordered list.</strong>{" "}
                  The crumbs are an <code>&lt;ol&gt;</code> with one{" "}
                  <code>&lt;li&gt;</code> each, because the sequence from root to
                  current page is meaningful.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Ancestors are links.</strong>{" "}
                  Every crumb except the current page is a link that climbs one level
                  of the hierarchy, with clear text.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">The current page is marked.</strong>{" "}
                  The last crumb carries <code>aria-current=&quot;page&quot;</code>,
                  and it is either plain text or a link to the current page, never a
                  link elsewhere.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Separators are decorative.</strong>{" "}
                  The slash or chevron is a CSS border, CSS text with an empty
                  alternative, or markup hidden with{" "}
                  <code>aria-hidden=&quot;true&quot;</code>, and is never read aloud
                  or placed inside a link.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Not color alone.</strong>{" "}
                  The current crumb is conveyed by <code>aria-current</code> plus a
                  non-color cue, not by weight or hue on its own.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Focus is visible.</strong>{" "}
                  Each crumb link takes keyboard focus in order and shows a clearly
                  visible focus indicator.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Structured data matches.</strong>{" "}
                  The <code>BreadcrumbList</code> JSON-LD lists the same pages, in the
                  same order, with the same names as the visible trail.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Long trails collapse safely.</strong>{" "}
                  On small screens the middle crumbs collapse behind a real button that
                  brings them back, and the row never forces horizontal page scrolling.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Verified with a screen reader.</strong>{" "}
                  The Breadcrumb landmark announces a list, each crumb, and the current
                  page, with no separator noise.
                </li>
              </ol>
            </GuideSection>

            {/* CTA */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Breadcrumbs Are One Part of a Page&rsquo;s Structure
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  A breadcrumb is a named navigation landmark, so it sits inside the
                  wider system of landmarks and headings that a screen reader user
                  navigates by. See how the whole structure fits together, and the
                  criterion breadcrumbs exist to satisfy.
                </p>
                <div className="flex flex-wrap gap-3 md:col-start-2 md:row-span-2 md:row-start-1 md:flex-col md:items-stretch">
                  <Button asChild size="lg" className="gap-2">
                    <Link href="/guides/landmarks-page-structure">
                      Landmarks &amp; Page Structure Guide
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="gap-2">
                    <Link href="/wcag/2-4-8">
                      WCAG 2.4.8 Location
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
            <RelatedContent excludeUrl="/guides/accessible-breadcrumbs"
              content="accessible breadcrumbs breadcrumb accessibility aria breadcrumb breadcrumb navigation accessibility aria-current page aria-current breadcrumb breadcrumb aria-label accessible breadcrumb navigation breadcrumb separators accessibility breadcrumblist schema breadcrumb structured data breadcrumb ol vs ul breadcrumb wcag wcag 2.4.8 location breadcrumb screen reader accessible breadcrumb html breadcrumb current page responsive breadcrumbs accessibility breadcrumb truncation nav aria-label breadcrumb navigation landmark ordered list current page aria-current structured data json-ld schema.org breadcrumblist landmarks page structure info and relationships 1.3.1 2.4.8 2.4.5 2.4.4 4.1.2 1.4.1 2.4.7"
            />
          </GuideAfter>
        </article>
      </div>
    </>
  )
}
