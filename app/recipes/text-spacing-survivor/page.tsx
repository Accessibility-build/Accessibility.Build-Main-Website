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
import { BOOKMARKLET_SOURCE } from "./bookmarklet"
import { BookmarkletInstall } from "./bookmarklet-install"
import { FailureCases } from "./failure-cases"
import { SpacingLab } from "./spacing-lab"
import styles from "./spacing.module.css"

const recipe = getRecipe("text-spacing-survivor")
const route = recipeRoute(recipe.slug)
const pageTitle = "The Text-Spacing Survivor: Boxes That Grow"
const pageDescription =
  "Readers who raise line, letter and word spacing break fixed-size boxes: text is clipped or covered, a WCAG 1.4.12 failure. Apply the spacing and watch a px-sized card lose its content, copy the fix, and see where it still falls short."
const ogImage = `/api/og?title=${encodeURIComponent(pageTitle)}&section=Recipe`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "text spacing",
    "wcag 1.4.12",
    "text spacing wcag",
    "text spacing bookmarklet",
    "line height 1.5 letter spacing 0.12",
    "clipped text accessibility",
    "f104 clipped content",
    "min-height instead of height",
    "em padding",
    "dyslexia text spacing",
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

const recipeCss = `/* The text-spacing survivor: let the text decide the size */
.card {
  min-height: 18.5rem;    /* was: height: 18.5rem; overflow: hidden; */
}
.button {
  min-height: 2.75rem;    /* was: height: 40px; width: 116px; */
  padding: 0.6em 1.2em;   /* em padding grows with the text */
}
.badge {
  padding: 0.2em 0.65em;  /* was: width and height in px */
}
.tabs {
  display: flex;
  flex-wrap: wrap;        /* labels can wrap instead of clipping */
}
.title {
  padding-right: 4.5em;   /* room for the badge, so the title wraps before it */
}`

const testCss = `/* WCAG 1.4.12's four values, as a reader's override applies them.
   Paste into your browser's dev tools, or use a text spacing bookmarklet. */
* {
  line-height: 1.5 !important;
  letter-spacing: 0.12em !important;
  word-spacing: 0.16em !important;
}
p {
  margin-bottom: 2em !important;
}`

const faqs: FaqItem[] = [
  {
    question: "Do I have to set my text to these spacing values?",
    answer:
      "No. W3C's Understanding document is explicit that content is not required to use these values. What 1.4.12 asks is that nothing is lost when a reader applies them: no clipped, cut-off or overlapping text, and no control that stops working.",
  },
  {
    question: "What are the four values?",
    answer:
      "Line height at least 1.5 times the font size, space after paragraphs at least 2 times the font size, letter spacing at least 0.12 times the font size, and word spacing at least 0.16 times the font size. All four are applied together, and no other style is changed.",
  },
  {
    question: "Does it apply to PDFs, canvas or images of text?",
    answer:
      "The criterion covers content built with markup languages such as HTML and CSS, so it does not currently apply to PDF, which is not built with markup. Text drawn in a canvas element is treated as an image of text, which is why the better fix there is to keep the text in HTML.",
  },
  {
    question: "What about languages that do not use word or letter spacing?",
    answer:
      "There is an exception: a language and script that does not use one of these properties only needs to support the properties it does use.",
  },
  {
    question: "How do I test a whole site?",
    answer:
      "Install the text spacing bookmarklet on this page, or paste the test stylesheet into your browser's developer tools, then look for clipped, cut-off or overlapping text. Our URL accessibility auditor runs this check on any public page and reports where content is lost.",
  },
]

const sources = [
  { label: "W3C: Understanding 1.4.12 Text Spacing", href: "https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html" },
  { label: "W3C: Technique C36, allowing for text spacing override", href: "https://www.w3.org/WAI/WCAG22/Techniques/css/C36" },
  { label: "W3C: Technique C35, allowing for text spacing without wrapping", href: "https://www.w3.org/WAI/WCAG22/Techniques/css/C35" },
  { label: "W3C: Failure F104, clipped or overlapped content when text spacing is adjusted", href: "https://www.w3.org/WAI/WCAG22/Techniques/failures/F104" },
]

const more = [
  { href: "/wcag/1-4-12", label: "1.4.12 Text Spacing", note: "The rule, its exception and how to test it." },
  { href: "/wcag/1-4-10", label: "1.4.10 Reflow", note: "The same habits that survive spacing survive a 320px screen." },
  { href: "/tools/url-accessibility-auditor", label: "URL accessibility auditor", note: "Runs a text spacing check on any public page." },
  { href: "/recipes/invisible-hit-area", label: "Recipe No. 02: the invisible hit area", note: "A 24px target without changing how the button looks." },
]

const code = "rounded bg-stone-100 px-1 font-mono text-[0.9em] text-stone-900 dark:bg-stone-800 dark:text-stone-100"
const paper = { backgroundColor: "#f5f0e6" }
const VALUES = [
  ["Line height", "1.5 ×", "the font size"],
  ["After paragraphs", "2 ×", "the font size"],
  ["Letter spacing", "0.12 ×", "the font size"],
  ["Word spacing", "0.16 ×", "the font size"],
]

function Proof({ number, id, title, children }: { number: string; id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="py-14">
      <div className="mb-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b-2 border-stone-900 pb-3 dark:border-stone-500">
        <span className="font-mono text-sm font-bold uppercase tracking-widest text-[#9d174d] dark:text-pink-300">Proof {number}</span>
        <h2 id={id} className="scroll-mt-28 text-3xl font-black tracking-tight text-stone-900 sm:text-4xl dark:text-white">
          {title}
        </h2>
      </div>
      {children}
    </section>
  )
}

export default function TextSpacingSurvivorRecipe() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route={route} title={pageTitle} description={pageDescription} datePublished={recipe.publishedAt} section="Recipe" />

      <div className={cn(styles.page, "bg-white pt-12 dark:bg-stone-950")}>
        <article>
          <header style={paper} className="border-b-2 border-stone-900 text-stone-900 dark:!bg-stone-900 dark:text-white">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
              <nav aria-label="Breadcrumb" className="py-3">
                <ol className="flex flex-wrap items-center gap-2 text-sm text-stone-700 dark:text-stone-300">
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
                  <li aria-current="page" className="text-stone-900 dark:text-white">
                    {recipe.title}
                  </li>
                </ol>
              </nav>

              {/* grid-cols-1 and min-w-0 keep the single column at the width of the screen. The title is one
                  size smaller under 375px, because "text-spacing" at 48px is wider than a 320px screen. */}
              <div className="grid grid-cols-1 items-center gap-10 pb-14 pt-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="font-mono text-sm font-semibold uppercase tracking-widest text-[#9d174d] dark:text-pink-300">Accessibility Recipe No. 03</p>
                  <h1 className="mt-3 text-4xl font-black leading-[0.95] tracking-tight xs2:text-5xl sm:text-7xl">
                    The text&#8209;spacing <span className="tracking-[0.12em] [word-spacing:0.16em]">survivor</span>
                  </h1>
                  <p className="mt-6 max-w-xl text-xl leading-relaxed text-stone-700 dark:text-stone-300">
                    Some readers widen the spacing of text so they can read it. Boxes sized in px then clip or cover their own words. A few
                    small CSS changes let the text decide the size instead.
                  </p>
                  <PageByline route={route} variant="hero" className="mt-6" />
                </div>

                {/* The proof sheet: the four values a reader may apply, with proofreader's marks. */}
                <figure className="m-0 min-w-0">
                  <div className="rounded-2xl border-2 border-stone-900 bg-white p-6 dark:border-stone-500 dark:bg-stone-950">
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">As set</p>
                    <p className="mt-1 text-lg leading-snug text-stone-900 dark:text-white">Readable text gives every letter room.</p>
                    <p className="mt-5 font-mono text-xs font-bold uppercase tracking-widest text-[#9d174d] dark:text-pink-300">As a reader may need it</p>
                    <p className="mt-1 text-lg leading-[1.5] tracking-[0.12em] text-stone-900 [word-spacing:0.16em] dark:text-white">
                      Readable text gives every letter room.
                    </p>
                    <dl className="mt-6 grid grid-cols-2 gap-3 border-t-2 border-dashed border-stone-300 pt-4 dark:border-stone-700">
                      {VALUES.map(([name, value, of]) => (
                        <div key={name}>
                          <dt className="text-xs font-semibold text-stone-600 dark:text-stone-400">{name}</dt>
                          <dd className="m-0 font-mono text-lg font-bold text-stone-900 dark:text-white">
                            {value} <span className="text-xs font-normal text-stone-600 dark:text-stone-400">{of}</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <figcaption className="mt-3 text-center text-sm text-stone-700 dark:text-stone-300">
                    The four values WCAG 1.4.12 says a page must survive, all applied at once.
                  </figcaption>
                </figure>
              </div>
            </div>
          </header>

          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <dl className="mt-12 grid grid-cols-1 overflow-hidden rounded-3xl border-2 border-stone-900 sm:grid-cols-2 lg:grid-cols-4 dark:border-stone-500">
              {[
                ["Serves", <>{recipe.serves}</>],
                ["Prep", <>{recipe.prep}</>],
                [
                  "Pairs with",
                  <>
                    {recipe.criteria.map((c, i) => (
                      <span key={c.id}>
                        {i > 0 && ", "}
                        <Link href={`/wcag/${c.id.replace(/\./g, "-")}`} className="underline underline-offset-2 hover:decoration-2">
                          {c.id} {c.name}
                        </Link>
                      </span>
                    ))}
                  </>,
                ],
                [
                  "Test with",
                  <>
                    <Link href="/tools/url-accessibility-auditor" className="underline underline-offset-2 hover:decoration-2">
                      URL accessibility auditor
                    </Link>
                  </>,
                ],
              ].map(([label, value], i) => (
                <div
                  key={i}
                  className="border-b-2 border-stone-200 p-5 last:border-b-0 sm:[&:nth-child(odd)]:border-r-2 lg:border-b-0 lg:border-r-2 lg:last:border-r-0 dark:border-stone-700"
                >
                  <dt className="font-mono text-xs font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">{label}</dt>
                  <dd className="mt-2 text-lg font-semibold leading-snug text-stone-900 dark:text-white">{value}</dd>
                </div>
              ))}
            </dl>

            <Proof number="01" id="break-it" title="Apply the spacing and watch it break">
              <div className="mb-8 max-w-3xl space-y-4 text-lg leading-relaxed text-stone-700 dark:text-stone-300">
                <p>
                  The same product tile, built twice. Both look identical until you apply WCAG&apos;s spacing. Then the version sized in px
                  starts to lose its words: the price falls out of the card, the tabs and button cut their labels short, and on wider
                  screens the title runs under the badge.
                </p>
                <p>
                  The checks underneath are measured live in your browser, at your own zoom and font size. Push past the minimum and the survivor
                  keeps going.
                </p>
              </div>
              <SpacingLab />
            </Proof>

            <Proof number="02" id="recipe" title="The recipe">
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                <div className="min-w-0 space-y-8">
                  <div>
                    <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">Ingredients</h3>
                    <ul className="mt-3 space-y-3 text-lg text-stone-800 dark:text-stone-200">
                      <li>
                        <code className={code}>min-height</code> where there was a <code className={code}>height</code>.
                      </li>
                      <li>
                        Padding in <code className={code}>em</code>, so space grows with the text.
                      </li>
                      <li>
                        No <code className={code}>overflow: hidden</code> on a fixed-size box that holds text.
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">Method</h3>
                    <ol className="mt-3 list-decimal space-y-3 pl-6 text-lg text-stone-800 marker:font-mono marker:font-bold dark:text-stone-200">
                      <li>Search your CSS for fixed heights and widths on anything that holds text.</li>
                      <li>Turn each into a minimum, and move padding to em.</li>
                      <li>Let rows of labels wrap rather than clip.</li>
                      <li>Give positioned labels their own room, so growing text cannot slide under them.</li>
                    </ol>
                  </div>
                </div>
                <div className="min-w-0 space-y-6">
                  <CodeSample code={recipeCss} filename="survivor.css" />
                  <div className="rounded-2xl border border-stone-300 p-5 dark:border-stone-700">
                    <h3 className="font-bold text-stone-900 dark:text-white">Serving notes</h3>
                    <ul className="mt-3 space-y-3 text-stone-700 dark:text-stone-300">
                      <li>You never have to ship these spacing values yourself. The page only has to survive them when a reader applies them.</li>
                      <li>
                        A <code className={code}>min-height</code> keeps the design you drew: cards in a row still line up until the text needs
                        more room.
                      </li>
                      <li>The same habits help with 200% text and narrow screens, so one fix pays for three criteria.</li>
                    </ul>
                  </div>
                  <CodeSample code={testCss} filename="text-spacing-test.css" />
                </div>
              </div>
            </Proof>

            <Proof number="03" id="text-spacing-bookmarklet" title="Test any page: the bookmarklet">
              <p className="mb-8 max-w-3xl text-lg leading-relaxed text-stone-700 dark:text-stone-300">
                The quickest way to find these problems on a real site. One click applies the same four values this page uses, on any page you
                visit, and a second click takes them off again.
              </p>
              <BookmarkletInstall />
              <details className="mt-8 rounded-2xl border border-stone-300 p-5 dark:border-stone-700">
                <summary className="cursor-pointer font-bold text-stone-900 dark:text-white">Read the source before you install it</summary>
                <div className="mt-4">
                  <CodeSample code={BOOKMARKLET_SOURCE} filename="text-spacing-bookmarklet.js" />
                </div>
              </details>
            </Proof>

            <Proof number="04" id="fails" title="Where it stops working">
              <p className="mb-8 max-w-3xl text-lg leading-relaxed text-stone-700 dark:text-stone-300">
                Flexible boxes fix most of it. These need their own care. Apply the spacing to see each one, measured live.
              </p>
              <FailureCases />
            </Proof>

            <Proof number="05" id="checklist" title="Test before you ship">
              <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  "Turn on the text spacing bookmarklet, or paste the test stylesheet into dev tools, and walk through every page template.",
                  "Look for text cut off at the bottom of cards, inside buttons and tabs, and at the edge of the screen.",
                  "Check that nothing positioned on top, such as badges, icons and close buttons, now covers text.",
                  "Open every menu, dialog and tooltip with the spacing on; they often have fixed sizes of their own.",
                  "Type into every field with the spacing on, including long entries.",
                  "Run the URL accessibility auditor on public pages, then confirm what it flags by eye.",
                ].map((item, i) => (
                  <li key={item} className="flex gap-4 rounded-2xl border border-stone-300 p-5 dark:border-stone-700">
                    <span aria-hidden="true" className="font-mono text-2xl font-bold text-stone-500 dark:text-stone-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-stone-800 dark:text-stone-200">{item}</span>
                  </li>
                ))}
              </ol>
            </Proof>

            <section aria-labelledby="questions" className="border-t-2 border-stone-900 py-14 dark:border-stone-500">
              <h2 id="questions" className="mb-6 text-3xl font-black tracking-tight text-stone-900 dark:text-white">
                Questions
              </h2>
              <FaqSection faqs={faqs} title={null} />
            </section>

            <section aria-labelledby="more" className="border-t-2 border-stone-900 py-14 dark:border-stone-500">
              <h2 id="more" className="mb-6 text-3xl font-black tracking-tight text-stone-900 dark:text-white">
                More on reading comfort
              </h2>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {more.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex h-full flex-col rounded-2xl border border-stone-300 p-5 no-underline hover:border-stone-900 dark:border-stone-700 dark:hover:border-white"
                    >
                      <span className="flex items-center gap-1 font-bold text-stone-900 dark:text-white">
                        {item.label}
                        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <span className="mt-1 text-sm text-stone-700 dark:text-stone-300">{item.note}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="sources" className="border-t-2 border-stone-900 py-14 dark:border-stone-500">
              <h2 id="sources" className="mb-6 text-3xl font-black tracking-tight text-stone-900 dark:text-white">
                Sources
              </h2>
              <ul className="space-y-2 text-stone-700 dark:text-stone-300">
                {sources.map((s) => (
                  <li key={s.href}>
                    <a href={s.href} className="underline underline-offset-2 hover:decoration-2">
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-10">
                <Link href="/recipes" className="font-semibold text-stone-900 underline underline-offset-2 hover:decoration-2 dark:text-white">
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
