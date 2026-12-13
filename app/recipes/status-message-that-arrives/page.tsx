import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight } from "lucide-react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { PageByline } from "@/components/seo/page-byline"
import { FaqSection, type FaqItem } from "@/components/seo/faq-section"
import { CodeSample } from "@/components/recipes/code-sample"
import { clampDescription } from "@/lib/metadata"
import { cn } from "@/lib/utils"
import { getRecipe, recipeRoute } from "@/lib/recipes"
import { CartTrio } from "./cart-trio"
import { RapidFire } from "./rapid-fire"
import styles from "./announce.module.css"

const recipe = getRecipe("status-message-that-arrives")
const route = recipeRoute(recipe.slug)
const pageTitle = "The Announcement That Arrives: Status Messages"
const pageDescription =
  "\"Added to basket\" appears on screen, but screen readers may say nothing, or say it only once. Keep one live region in the page from the start and update it the right way. Try three versions side by side, tame rapid updates, and see where announcements still get lost."
const ogImage = `/api/og?title=${encodeURIComponent(pageTitle)}&section=Recipe`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "status messages",
    "wcag 4.1.3",
    "aria-live",
    "role status",
    "live region not announced",
    "screen reader announcement",
    "aria-live polite",
    "aria-atomic",
    "announce to screen reader react",
    "live region same message twice",
  ],
  alternates: { canonical: route },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: route,
    type: "article",
    siteName: "Accessibility.build",
    images: [{ url: ogImage, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: pageTitle,
    description: pageDescription,
    images: [{ url: ogImage, width: 1200, height: 630 }],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Accessibility Recipes", url: "https://accessibility.build/recipes" },
  { name: recipe.title, url: `https://accessibility.build${route}` },
]

const recipeHtml = `<!-- In the page from the very first render: empty, and never display: none -->
<div id="announcer" role="status" aria-atomic="true" class="visually-hidden"></div>`

const recipeJs = `let timer

/**
 * Say a short message to screen reader users without moving focus.
 * Clearing first usually makes even the same words count as new; the
 * wait lets the clear register, and means only the last of several
 * calls made within the wait is spoken.
 */
export function announce(message, wait = 150) {
  // Looked up on each call, so it works however early this script loads.
  const region = document.getElementById("announcer")
  if (!region) return
  clearTimeout(timer)
  region.textContent = ""
  timer = setTimeout(() => {
    region.textContent = message
  }, wait)
}

// announce("Added to basket. 3 items.")
// For a stepper or a search box, wait until typing settles:
// announce(\`Quantity \${qty}\`, 500)`

const hiddenCss = `/* Hidden on screen, still read by screen readers.
   Not display: none, visibility: hidden or aria-hidden: those silence it. */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);       /* older browsers */
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}`

const FAILS = [
  {
    title: "The region arrives with the message",
    body: "A live region is watched for changes. Insert it already holding its text and, to many screen readers, nothing changed. Put the empty region in the page first; W3C's test for role=\"status\" checks the role is there before the message occurs.",
  },
  {
    title: "The region is hidden the wrong way",
    body: "display: none, visibility: hidden and aria-hidden=\"true\" remove the region from what screen readers see, so it goes silent. Hide it with the visually-hidden pattern, or let the message show on screen.",
  },
  {
    title: "The same words twice",
    body: "Writing identical text again often produces no announcement: frameworks such as React skip the update, and browsers may not report unchanged text. Clear the region first, or include something that changes, such as the item count.",
  },
  {
    title: "Every keystroke announced",
    body: "Search results, steppers and character counters can update many times a second. Screen readers queue or drop the stream. Wait until input settles, then announce once.",
  },
  {
    title: "Interrupting with assertive",
    body: "role=\"alert\" and aria-live=\"assertive\" can interrupt whatever the person is hearing. W3C lists using them for messages that are not important and time-sensitive as a failure of 4.1.3. Keep them for errors that need attention now.",
  },
  {
    title: "Focus moves at the same moment",
    body: "Moving focus starts its own speech, which can talk over the message. If you move focus anyway, such as closing a dialog, put the news where focus lands, or announce after a short delay.",
  },
]

const faqs: FaqItem[] = [
  {
    question: "role=\"status\" or aria-live=\"polite\"?",
    answer:
      "role=\"status\" is a polite live region with aria-atomic set to true, so the whole message is read, not just the part that changed. W3C's technique ARIA22 recommends adding aria-atomic=\"true\" explicitly anyway, because some environments do not yet treat status as atomic by default.",
  },
  {
    question: "When should I use role=\"alert\" instead?",
    answer:
      "For errors and warnings that need attention straight away, such as a payment that failed. Alerts are assertive and can interrupt. Using them for routine news like \"Saved\" is listed by W3C as a failure of 4.1.3.",
  },
  {
    question: "Does the message have to be visible?",
    answer:
      "4.1.3 is about the message reaching assistive technology without taking focus. Showing it on screen as well helps everyone, and the visible message can be the live region itself, as in version C on this page.",
  },
  {
    question: "What if I move focus to the message instead?",
    answer:
      "Then 4.1.3 does not apply, because it covers messages that do not receive focus. Moving focus is right for some things, such as a dialog, but it pulls people away from where they were working, so use a live region for passing news.",
  },
  {
    question: "Why does it work in one screen reader and not another?",
    answer:
      "Screen readers and browsers handle live regions differently, especially for regions added late, repeated text and rapid updates. The recipe avoids the fragile cases, but test with at least NVDA or JAWS on Windows and VoiceOver on a Mac and an iPhone.",
  },
]

const sources = [
  { label: "W3C: Understanding 4.1.3 Status Messages", href: "https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html" },
  { label: "W3C: Technique ARIA22, using role=status to present status messages", href: "https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22" },
  { label: "W3C: Technique ARIA19, using role=alert or live regions to identify errors", href: "https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19" },
  { label: "W3C: Failure F103, status messages that cannot be programmatically determined", href: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F103" },
  { label: "W3C: WAI-ARIA 1.2, the status role", href: "https://www.w3.org/TR/wai-aria-1.2/#status" },
]

const more = [
  { href: "/wcag/4-1-3", label: "4.1.3 Status Messages", note: "The rule, what counts as a status message, and how to test it." },
  { href: "/tools/screen-reader-simulator", label: "Screen reader simulator", note: "Hear how a page reads, from headings to form labels." },
  { href: "/recipes/text-spacing-survivor", label: "Recipe No. 03: the text-spacing survivor", note: "Boxes that grow when readers widen the spacing." },
  { href: "/recipes/two-tone-focus-ring", label: "Recipe No. 01: the two-tone focus ring", note: "A focus style that shows on any background." },
]

const code = "rounded bg-slate-100 px-1 font-mono text-[0.9em] text-slate-900 dark:bg-slate-800 dark:text-slate-100"
const BARS = [10, 22, 36, 18, 44, 30, 56, 24, 40, 14, 48, 28, 60, 34, 20, 42, 16, 52, 26, 38, 12, 30, 46, 18]

function Channel({ number, id, title, children }: { number: string; id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="py-14">
      <div className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b-2 border-slate-900 pb-3 dark:border-lime-300/50">
        <span className="font-mono text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-lime-300">Channel {number}</span>
        <h2 id={id} className="scroll-mt-28 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {title}
        </h2>
      </div>
      {children}
    </section>
  )
}

export default function AnnouncementRecipe() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route={route} title={pageTitle} description={pageDescription} datePublished={recipe.publishedAt} section="Recipe" />

      <div className={cn(styles.page, "bg-white pt-12 dark:bg-slate-950")}>
        <article>
          <header className="bg-[#0b1020] text-white">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <nav aria-label="Breadcrumb" className="py-3">
                <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <li>
                    <Link href="/" className="underline underline-offset-2 hover:decoration-2">
                      Home
                    </Link>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li>
                    <Link href="/recipes" className="underline underline-offset-2 hover:decoration-2">
                      Accessibility Recipes
                    </Link>
                  </li>
                  <li aria-hidden="true">/</li>
                  <li aria-current="page" className="text-white">
                    {recipe.title}
                  </li>
                </ol>
              </nav>

              {/* grid-cols-1 and min-w-0 keep the single column at the width of the screen. The title is one
                  size smaller under 425px, because "announcement" at 48px is wider than a 320px screen. */}
              <div className="grid grid-cols-1 items-center gap-10 pb-14 pt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold uppercase tracking-widest text-lime-300">Accessibility Recipe No. 04</p>
                  <h1 className="mt-3 text-4xl font-black leading-[0.95] tracking-tight xs3:text-5xl sm:text-7xl">The announcement that arrives</h1>
                  <p className="mt-6 max-w-xl text-xl leading-relaxed text-slate-300">
                    &ldquo;Added to basket&rdquo; appears on screen, and screen reader users may hear nothing. One empty element, in the page from
                    the start, and a few lines of script make the message arrive, once each time.
                  </p>
                  <PageByline route={route} variant="hero" tone="inverse" className="mt-6" />
                </div>

                {/* A transcript: what the screen reader says after the press. */}
                <figure className="m-0 min-w-0">
                  <div className="rounded-2xl border border-slate-700 bg-slate-950 p-6">
                    <div className={cn(styles.wave, "flex h-16 items-center gap-1.5")} aria-hidden="true">
                      {BARS.map((h, i) => (
                        <span key={i} style={{ height: `${h}px`, opacity: i < 12 ? 0.35 : 1 }} />
                      ))}
                    </div>
                    <ol className="mt-5 space-y-2 font-mono text-sm">
                      <li className="text-slate-300">
                        <span className="mr-2 text-slate-400">you press</span> Add to basket
                      </li>
                      <li className="text-slate-300">
                        <span className="mr-2 text-slate-400">screen reader</span> &ldquo;Add to basket, button&rdquo;
                      </li>
                      <li className="text-lime-300">
                        <span className="mr-2 text-slate-400">screen reader</span> &ldquo;Added to basket. 3 items.&rdquo;
                      </li>
                    </ol>
                  </div>
                  <figcaption className="mt-3 text-center text-sm text-slate-300">The last line is the one this recipe is about.</figcaption>
                </figure>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <dl className="mt-12 grid grid-cols-1 overflow-hidden rounded-3xl border-2 border-slate-900 sm:grid-cols-2 lg:grid-cols-4 dark:border-lime-300/50">
              {[
                ["Serves", <>{recipe.serves}</>],
                ["Prep", <>{recipe.prep}</>],
                [
                  "Pairs with",
                  <>
                    {recipe.criteria.map((c) => (
                      <Link key={c.id} href={`/wcag/${c.id.replace(/\./g, "-")}`} className="underline underline-offset-2 hover:decoration-2">
                        {c.id} {c.name}
                      </Link>
                    ))}
                  </>,
                ],
                [
                  "Hear it with",
                  <>
                    <Link href="/tools/screen-reader-simulator" className="underline underline-offset-2 hover:decoration-2">
                      Screen reader simulator
                    </Link>
                  </>,
                ],
              ].map(([label, value], i) => (
                <div
                  key={i}
                  className="border-b-2 border-slate-200 p-5 last:border-b-0 sm:[&:nth-child(odd)]:border-r-2 lg:border-b-0 lg:border-r-2 lg:last:border-r-0 dark:border-slate-700"
                >
                  <dt className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">{label}</dt>
                  <dd className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>

            <Channel number="01" id="three-baskets" title="Three baskets, one message">
              <div className="mb-8 max-w-3xl space-y-4 text-lg leading-relaxed text-slate-700 dark:text-slate-300">
                <p>
                  All three buttons show &ldquo;Added to basket&rdquo; on screen. Only one is built to be heard every time. Press each
                  button two or three times and compare what a screen reader is likely to say. Turn on Speak aloud to hear it, silences included.
                </p>
              </div>
              <CartTrio />
            </Channel>

            <Channel number="02" id="rapid" title="When updates come too fast">
              <p className="mb-8 max-w-3xl text-lg leading-relaxed text-slate-700 dark:text-slate-300">
                A quantity stepper, a search box or a character counter can change many times a second. Press + five times quickly on each
                and watch the timeline: one keeps talking long after you stop.
              </p>
              <RapidFire />
            </Channel>

            <Channel number="03" id="recipe" title="The recipe">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <div className="min-w-0 space-y-8">
                  <div>
                    <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Ingredients</h3>
                    <ul className="mt-3 space-y-3 text-lg text-slate-800 dark:text-slate-200">
                      <li>
                        One empty <code className={code}>role=&quot;status&quot;</code> element, in the page from the first render.
                      </li>
                      <li>
                        <code className={code}>aria-atomic=&quot;true&quot;</code>, so the whole message is read.
                      </li>
                      <li>A function that finds the region, clears it, waits a moment, then writes the message.</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">Method</h3>
                    <ol className="mt-3 list-decimal space-y-3 pl-6 text-lg text-slate-800 marker:font-mono marker:font-bold dark:text-slate-200">
                      <li>Add the region once, near the end of the page, and keep it there.</li>
                      <li>Send every status message through one announce function.</li>
                      <li>Keep messages short: say what happened, and the one number that matters.</li>
                      <li>For fast inputs, pass a longer wait so only the settled value is spoken.</li>
                    </ol>
                  </div>
                </div>
                <div className="min-w-0 space-y-6">
                  <CodeSample code={recipeHtml} filename="announcer.html" />
                  <CodeSample code={recipeJs} filename="announce.js" />
                  <div className="rounded-2xl border border-slate-300 p-5 dark:border-slate-700">
                    <h3 className="font-bold text-slate-900 dark:text-white">Serving notes</h3>
                    <ul className="mt-3 space-y-3 text-slate-700 dark:text-slate-300">
                      <li>
                        In React, render the region in your root layout and expose <code className={code}>announce</code> through context.
                        Never render it conditionally, together with the message: whatever holds it must already be on the page before the
                        first message.
                      </li>
                      <li>A visible toast can be the region itself, as long as the toast container stays in the page when empty.</li>
                      <li>
                        Errors that need attention now belong in <code className={code}>role=&quot;alert&quot;</code>, not here.
                      </li>
                    </ul>
                  </div>
                  <CodeSample code={hiddenCss} filename="visually-hidden.css" />
                </div>
              </div>
            </Channel>

            <Channel number="04" id="fails" title="Where announcements still get lost">
              <ol className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {FAILS.map((f, i) => (
                  <li key={f.title} className="min-w-0 rounded-2xl border border-slate-300 p-5 dark:border-slate-700">
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-slate-600 dark:text-lime-300">Lost {String(i + 1).padStart(2, "0")}</p>
                    <h3 className="mt-1 text-lg font-black text-slate-900 dark:text-white">{f.title}</h3>
                    <p className="mt-2 text-slate-700 dark:text-slate-300">{f.body}</p>
                  </li>
                ))}
              </ol>
            </Channel>

            <Channel number="05" id="checklist" title="Test before you ship">
              <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  "List every message that appears without moving focus: saved, added, results found, uploading, errors.",
                  "Check each one is written into a region that was already in the page, not one created with it.",
                  "Trigger each message twice in a row and confirm it is heard both times.",
                  "Type quickly into search boxes and steppers: you should hear one announcement, not a stream.",
                  "Listen with NVDA or JAWS on Windows and VoiceOver on Mac and iPhone; they differ.",
                  "Make sure routine news is polite and only urgent errors interrupt.",
                ].map((item, i) => (
                  <li key={item} className="flex gap-4 rounded-2xl border border-slate-300 p-5 dark:border-slate-700">
                    <span aria-hidden="true" className="font-mono text-2xl font-bold text-slate-500 dark:text-slate-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-slate-800 dark:text-slate-200">{item}</span>
                  </li>
                ))}
              </ol>
            </Channel>

            <section aria-labelledby="questions" className="border-t-2 border-slate-900 py-14 dark:border-lime-300/50">
              <h2 id="questions" className="mb-6 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Questions
              </h2>
              <FaqSection faqs={faqs} title={null} />
            </section>

            <section aria-labelledby="more" className="border-t-2 border-slate-900 py-14 dark:border-lime-300/50">
              <h2 id="more" className="mb-6 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                More on screen readers
              </h2>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {more.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex h-full flex-col rounded-2xl border border-slate-300 p-5 no-underline hover:border-slate-900 dark:border-slate-700 dark:hover:border-white"
                    >
                      <span className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                        {item.label}
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="mt-1 text-sm text-slate-700 dark:text-slate-300">{item.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="sources" className="border-t-2 border-slate-900 py-14 dark:border-lime-300/50">
              <h2 id="sources" className="mb-6 text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Sources
              </h2>
              <ul className="space-y-2 text-slate-700 dark:text-slate-300">
                {sources.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} className="underline underline-offset-2 hover:decoration-2">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-10">
                <Link href="/recipes" className="font-semibold text-slate-900 underline underline-offset-2 hover:decoration-2 dark:text-white">
                  All Accessibility Recipes
                </Link>
              </p>
            </section>
          </div>
        </article>
      </div>
    </>
  )
}
