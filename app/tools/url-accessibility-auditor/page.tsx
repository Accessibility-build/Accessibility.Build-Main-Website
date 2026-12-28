import type { Metadata } from "next"
import type { ReactNode } from "react"
import Link from "next/link"
import UrlAccessibilityAuditor from "@/components/tools/url-accessibility-auditor"
import { AccessibilityToolStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { FaqSection, type FaqItem } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"

// The audit runs as a server action on this page: page load, axe-core, the keyboard pass, reflow and
// text spacing take 30 to 60 seconds on most sites, and the scan stops itself at about 90.
export const maxDuration = 120

const description =
  "Audit a page against WCAG 2.2: axe-core plus a keyboard pass, 320 px reflow, text spacing, reduced motion and checks axe skips. Free daily scan."

export const metadata: Metadata = {
  title: "URL Accessibility Auditor: axe-core, Keyboard and Reflow",
  description,
  keywords: [
    "url accessibility audit",
    "website accessibility checker",
    "WCAG 2.2 checker",
    "axe-core scanner",
    "keyboard accessibility test",
    "focus visible checker",
    "reflow 320px test",
    "text spacing test",
    "accessibility report",
    "free accessibility scan",
  ],
  openGraph: {
    title: "URL Accessibility Auditor: more than an axe-core scan",
    description,
    type: "website",
    url: "https://accessibility.build/tools/url-accessibility-auditor",
    images: [
      {
        url: "https://accessibility.build/images/tools/url-auditor-og.png",
        width: 1200,
        height: 630,
        alt: "URL Accessibility Auditor report with score, findings and WCAG coverage map",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "URL Accessibility Auditor: more than an axe-core scan",
    description,
    images: ["https://accessibility.build/images/tools/url-auditor-twitter.png"],
  },
  alternates: {
    canonical: "/tools/url-accessibility-auditor",
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "URL Accessibility Auditor", url: "https://accessibility.build/tools/url-accessibility-auditor" }
]

// Rendered on the page AND emitted as FAQPage schema by <FaqSection>, from this
// one array, so the two can never drift apart.
const faqs: FaqItem[] = [
  {
    question: "How is this different from other axe-core scanners?",
    answer:
      "axe-core only reads the page as it loads. This auditor also uses the page the way people do: it presses Tab through it and compares screenshots at every stop to find controls with no visible focus, controls hidden behind sticky headers and keyboard traps; it narrows the window to 320 pixels to test reflow; it applies the WCAG 1.4.12 text spacing and looks for text that gets cut off; it turns on the reduced-motion preference and checks whether looping animations stop; and it looks for patterns axe-core passes, such as alt text that is a file name, clickable elements a keyboard cannot reach, placeholder-only labels and personal-data fields without autocomplete.",
  },
  {
    question: "What does the accessibility score mean?",
    answer:
      "It is a triage number, not a conformance measure. The scan starts at 100 and subtracts 10 for each critical failing rule, 5 for each serious, 2 for each moderate and 1 for each minor, with a floor of 0. Failing rules from axe-core and from our own checks both count; items marked needs review do not. A 100 means no automated check found a confirmed failure on that page load. It does not mean the page conforms to WCAG, because most success criteria need a person to judge them.",
  },
  {
    question: "What is the difference between a violation and needs review?",
    answer:
      "A violation is a confirmed failure, such as an image with no alt attribute or a control that shows no focus indicator. Needs review is something a check noticed but cannot decide: contrast over a background image, link text like \"read more\" that may get its meaning from the surrounding paragraph, or a video that may or may not contain speech. Review items are listed separately and are never counted in the score.",
  },
  {
    question: "Why does the result change between runs of the same URL?",
    answer:
      "Pages are not static. Cookie banners, rotating promotions, A/B tests, lazy-loaded sections and third-party embeds change what is in the page when the scan runs, and a pop-up that grabs focus can cut the keyboard pass short. Run the page two or three times and anchor on the findings that appear every time; treat the ones that come and go as leads to confirm by hand.",
  },
  {
    question: "Can it scan pages behind a login or a whole site?",
    answer:
      "No on both counts. The auditor loads one public URL in a fresh headless browser with no cookies, so anything behind authentication shows the login page instead. It scans only that page in its initial state. Use the Scope Checker to inventory a site, then audit a representative sample of URLs one at a time.",
  },
  {
    question: "How much does an audit cost?",
    answer:
      "One scan a day is free without an account: you get the score, every check and the three most severe findings, and can unlock the rest with a work email. Signed in, an audit costs five credits, new accounts start with 100, and completed audits are saved to your history so you can reopen them without paying again. Unlimited access accounts are not charged.",
  },
  {
    question: "Does it cover WCAG 2.2?",
    answer:
      "Yes, as far as automation can. axe-core's WCAG 2.2 rules cover 2.5.8 Target Size (Minimum), and the keyboard pass checks 2.4.11 Focus Not Obscured (Minimum) by looking at what covers each focused control. The report's coverage map shows every Level A and AA criterion and whether the scan could test it on your page. The other 2.2 additions, such as 3.2.6 Consistent Help, 3.3.7 Redundant Entry, 3.3.8 Accessible Authentication and 2.5.7 Dragging Movements, need a person, and appear in the manual testing plan when the page has the content they apply to.",
  },
]

const body = "max-w-3xl leading-relaxed text-slate-700 dark:text-slate-300"
const link = "text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"

/** One explainer section: the heading on the left, the text on the right, a hairline between sections. */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="grid gap-x-12 gap-y-5 py-12 lg:grid-cols-12">
      <h2 id={`${id}-heading`} className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        {title}
      </h2>
      <div className="space-y-6 lg:col-span-8">{children}</div>
    </section>
  )
}

/** A named item and its explanation, two to a row on wider screens. Numbered when the order matters. */
function Steps({ items, ordered = false }: { items: [string, ReactNode][]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul"
  return (
    <List role="list" className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
      {items.map(([name, text], index) => (
        <li key={name} className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="flex items-baseline gap-3 font-semibold text-slate-900 dark:text-white">
            {ordered ? <span className="text-sm font-normal tabular-nums text-slate-600 dark:text-slate-400" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span> : null}
            {name}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{text}</p>
        </li>
      ))}
    </List>
  )
}

export default function UrlAccessibilityAuditorPage() {
  return (
    <>
      <AccessibilityToolStructuredData
        name="URL Accessibility Auditor"
        description="Automated WCAG 2.2 page audit: axe-core plus a keyboard pass, reflow, text spacing, reduced motion and DOM checks, with a coverage map and manual testing plan."
        url="https://accessibility.build/tools/url-accessibility-auditor"
        applicationCategory="DeveloperApplication"
        operatingSystem="Web Browser"
        offers={{
          price: "0",
          priceCurrency: "USD"
        }}
        accessibilityFeatures={[
          "screenReaderSupport",
          "keyboardNavigation",
          "highContrastDisplay",
          "automatedTesting"
        ]}
      />
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <div className="min-h-screen">
        <UrlAccessibilityAuditor />

        <div className="container-wide pb-16">
          <div className="divide-y divide-slate-200 border-t border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            <Section id="what-it-does" title="What the URL Accessibility Auditor Does">
              <p className={body}>
                The auditor opens the URL you give it in headless Chrome on our
                server at a 1280 by 800 desktop size, scrolls it so lazy content
                loads, and then works through seven steps in an order where no
                step disturbs the one before it:
              </p>
              <Steps
                ordered
                items={[
                  ["axe-core", <>The open-source rules engine behind most automated checkers, with its WCAG 2.0, 2.1 and 2.2 A and AA rules, best practices, and five rules axe ships switched off (label in name, orientation lock, paragraphs styled as headings and two table checks).</>],
                  ["Page checks", <>Patterns axe-core passes: alt text that is a file name or the word &quot;image&quot;, elements that look clickable but cannot be reached by keyboard, ARIA roles on elements that cannot take focus, placeholder-only labels, required-field asterisks that the form never explains, personal-data fields without autocomplete, vague link text, video without captions, autoplaying video with no controls, tiny and justified text, and lists faked with paragraphs.</>],
                  ["Reduced motion", <>Looping animations are counted, the operating system&apos;s reduce-motion preference is switched on, and anything still moving is reported.</>],
                  ["Keyboard pass", <>The engine from our <Link href="/tools/focus-order-checker" className={link}>Focus Order Checker</Link> presses Tab up to 80 times. At every stop it compares screenshots with and without focus to judge whether focus is visible, checks whether a sticky header or banner covers the focused control, and detects keyboard traps.</>],
                  ["Text spacing", <>The line, letter, word and paragraph spacing from <Link href="/wcag/1-4-12" className={link}>1.4.12 Text Spacing</Link> is applied and containers that start cutting off text are listed.</>],
                  ["Reflow", <>The window is narrowed to 320 CSS pixels, the width <Link href="/wcag/1-4-10" className={link}>1.4.10 Reflow</Link> names, and the elements that make the page scroll sideways are listed, ignoring tables, code and media, which are exempt.</>],
                  ["Report", <>Findings are grouped by rule with every affected element, a coverage map marks each WCAG 2.2 A and AA criterion as failed, to review, tested or manual, and a testing plan lists the manual checks this page needs. A language model writes a short summary from the findings only.</>],
                ]}
              />
            </Section>

            <Section id="how-to-use" title="How to Use It">
              <Steps
                ordered
                items={[
                  ["Start without an account, or sign in", <>One scan a day is free and shows the score, every check and the three most severe findings. Signed in, audits cost five credits, show everything, and are saved to your account. New accounts start with 100 credits.</>],
                  ["Enter a public page address", <>example.com works as well as https://example.com/pricing. Pick the page you actually want to test; the scan does not follow links.</>],
                  ["Wait 30 to 60 seconds", <>The keyboard pass is the slow part. A page that takes more than 25 seconds to load fails rather than hanging, and steps that do not fit in the time are skipped and named in the report.</>],
                  ["Work the report", <>Start with critical and serious violations, copy each element&apos;s selector to find it in your code, then go through the needs-review tab and the manual testing plan. Download the findings as PDF, Excel or CSV, and re-run after fixing to confirm.</>],
                ]}
              />
            </Section>

            <Section id="limits" title="What It Cannot Check">
              <p className={body}>
                Driving the page catches more than reading it, but a machine
                still cannot judge most of WCAG. Plan around these limits:
              </p>
              <Steps
                items={[
                  ["Tab only, first state only", <>The keyboard pass presses Tab; it does not open menus, operate sliders or submit forms, so <Link href="/wcag/3-3-1" className={link}>3.3.1 Error Identification</Link> and how dialogs handle focus still need a person.</>],
                  ["Presence, not meaning", <>The scan can tell that alt text is a file name, but not whether a real description is accurate, and that a captions track exists, but not whether the captions match the speech.</>],
                  ["One page, no login", <>Cross-page criteria such as <Link href="/wcag/3-2-3" className={link}>3.2.3 Consistent Navigation</Link> and anything behind authentication are outside the scan.</>],
                  ["Embedded frames", <>Video players, maps and chat widgets in iframes from other sites are not inspected, and a pop-up that holds focus can end the keyboard pass early. The report says when that happened.</>],
                  ["Screen reader output", <>The heading outline and accessible names are shown, but what a screen reader actually announces depends on the reader and the browser. The <Link href="/tools/screen-reader-simulator" className={link}>Screen Reader Simulator</Link> gives a closer preview.</>],
                ]}
              />
              <p className={body}>
                A clean scan is the point where manual testing starts, not where
                it ends. The{" "}
                <Link href="/guides/automated-vs-manual-accessibility-testing" className={link}>automated versus manual testing guide</Link>{" "}
                explains what each method catches, and the{" "}
                <Link href="/guides/how-to-audit-website-accessibility" className={link}>step-by-step audit guide</Link>{" "}
                walks through the manual checks. If you would rather have it done for you, see{" "}
                <Link href="/guides/accessibility-audit-cost" className={link}>what a manual accessibility audit costs</Link>.
              </p>
            </Section>

            <Section id="reading-the-output" title="Reading the Output">
              <p className={body}>
                Impact levels come from axe-core for its rules and follow the
                same scale for ours: critical and serious findings usually block
                a task for someone, moderate findings make a task harder, and
                minor findings are polish. Each finding names its rule, the WCAG
                criteria it maps to, which engine found it, and up to fifteen of
                the affected elements with their selectors and HTML; the count
                covers every element. Fix the pattern, not just the instances
                listed.
              </p>
              <p className={body}>
                Use the score to compare the same page over time, not to compare
                different pages, which have different amounts of content to
                fail. The coverage map is the honest view: on a typical page,
                automated checks reach about two in five of the Level A and AA
                criteria, and the manual testing plan is there for the rest.
              </p>
            </Section>

            <Section id="faq" title="Frequently Asked Questions">
              <FaqSection faqs={faqs} title={null} />
            </Section>
          </div>

          <RelatedContent excludeUrl="/tools/url-accessibility-auditor"
            content="accessibility audit axe-core WCAG compliance testing automated analysis manual testing keyboard focus order screen reader scope checker"
            title="Related Tools & Resources"
            maxItems={3}
            showDescriptions={true}
          />
        </div>
      </div>
    </>
  )
}
