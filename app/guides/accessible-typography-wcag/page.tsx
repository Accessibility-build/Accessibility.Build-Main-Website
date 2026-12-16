import type { Metadata } from "next"
import Link from "next/link"
import {
  ArticleStructuredData,
  BreadcrumbStructuredData,
  FAQStructuredData,
  HowToStructuredData,
} from "@/components/seo/structured-data"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle,
  Eye,
  FileCheck,
  Layers,
  Sparkles,
  Type as TypeIcon,
} from "lucide-react"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { TextSpacingDemo } from "@/components/guides/demos/text-spacing-demo"

export const metadata: Metadata = {
  title: "Accessible Typography Guide: WCAG 2.2 & Type Scale",
  description:
    clampDescription("A complete guide to building accessible typography systems: modular type scales, fluid clamp() sizing, WCAG 1.4.4 / 1.4.8 / 1.4.12 compliance, dyslexia and cognitive disability research, Flesch-Kincaid readability, and design-token exports."),
  keywords: [
    "accessible typography",
    "WCAG typography",
    "modular type scale",
    "fluid typography clamp",
    "WCAG 1.4.12 text spacing",
    "dyslexia friendly typography",
    "Atkinson Hyperlegible",
    "Lexend",
    "Flesch Kincaid readability",
    "accessible font size",
    "type scale generator",
    "design system typography",
    "typography accessibility guide",
  ],
  alternates: {
    canonical: "https://accessibility.build/guides/accessible-typography-wcag",
  },
  openGraph: {
    title: "Accessible Typography — the complete WCAG guide",
    description:
      "Modular type scales, WCAG 1.4.12 text spacing, dyslexia research, and design-token exports.",
    url: "https://accessibility.build/guides/accessible-typography-wcag",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "Accessible typography guide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Accessible Typography — the complete WCAG guide",
    description:
      "Modular type scales, WCAG 1.4.12 text spacing, dyslexia research, and design-token exports.",
  },
}

const workflow = [
  {
    name: "Set the body first",
    text: "Pick a base body size (typically 16px or 17px). Everything in the system derives from this. If the body is wrong, no amount of heading hierarchy will save you.",
  },
  {
    name: "Choose a modular ratio",
    text: "1.125 for calm product UI, 1.2 as a versatile default, 1.25 for confident hierarchy, 1.333 for marketing pages, 1.5 for editorial, 1.618 for display-driven sites. Stick to one ratio across the whole system.",
  },
  {
    name: "Wrap each stop in clamp() for fluid sizing",
    text: "Define a min size (computed at the smallest viewport) and a max size (computed at the largest). The clamp() function linearly interpolates between them with no media queries. Body usually stays constant; headings shrink at narrow widths to avoid awkward line breaks.",
  },
  {
    name: "Recommend line-height per role",
    text: "Body 1.5–1.65, lead 1.4, h6 1.35, h5 1.3, h4 1.25, h3 1.2, h2 1.15, h1 1.1, display 1.05. Smaller sizes need looser leading; larger sizes get tighter as letterforms gain visual mass.",
  },
  {
    name: "Pin line length between 45 and 80 characters",
    text: "Set body max-width to roughly 65ch. Anything narrower forces too many returns; anything wider makes the eye lose track of the next line. WCAG 1.4.8, a Level AAA criterion, asks for a way to keep blocks of text to 80 characters or fewer.",
  },
  {
    name: "Verify under the WCAG 1.4.12 override",
    text: "Apply line-height ≥ 1.5×, letter-spacing ≥ 0.12em, word-spacing ≥ 0.16em, paragraph-spacing ≥ 2× the font size. The page must still work, with nothing clipped, overlapped or out of reach. Problems here are easy to miss, because the page looks fine until someone changes the spacing.",
  },
  {
    name: "Grade contrast per role against the palette",
    text: "Body text against page background and surface, large text against same, muted text against background, code against surface. Pass WCAG 1.4.3 for the legal floor and target APCA Lc ≥ 75 for fluent reading.",
  },
  {
    name: "Run reading-level analysis on actual copy",
    text: "Aim for Flesch Reading Ease ≥ 60 and Flesch-Kincaid Grade Level ≤ 8 for general audiences. Long sentences and 3+ syllable words are the two biggest drivers of unreadable copy.",
  },
  {
    name: "Export tokens for every consumer",
    text: "Tailwind v4 @theme, Tailwind v3 config, CSS variables with utility classes, W3C DTCG composite typography tokens, Tokens Studio JSON for Figma, Swift UIFont, Compose TextStyle. Single source of truth, every platform.",
  },
]

const faqItems = [
  {
    question: "What's the minimum body font size for accessibility?",
    answer:
      "WCAG sets no minimum font size. It asks that text can be resized to 200% (1.4.4). 16px, the default in browsers, is a practical minimum for body text, and smaller text is harder to read for people with low vision. The Studio passes anything at or above 16px (after fluid clamp at the smallest viewport), warns between 14–16px, and fails below 14px. Compact data dashboards sometimes ship at 14px. That's defensible if the contrast and zoom support are otherwise excellent, but it's a stretch.",
  },
  {
    question: "What is the WCAG 1.4.12 text-spacing override test?",
    answer:
      "WCAG Success Criterion 1.4.12 (Text Spacing, level AA) requires that no content or functionality is lost when users apply text-spacing overrides, for example with a browser extension or bookmarklet. The required minimums: line-height ≥ 1.5× font size, letter-spacing ≥ 0.12em, word-spacing ≥ 0.16em, paragraph-spacing ≥ 2× font size. The Studio's override toggle simulates these forced values so you can spot clipped text, overlapping elements, and cramped components before users complain.",
  },
  {
    question: "Why does a modular scale matter for accessibility?",
    answer:
      "WCAG does not ask for one. A modular scale makes each size step mathematically related to the next (base × ratio^n), so sighted readers get heading sizes that are consistent and easy to tell apart, where an arbitrary mix such as 28px and 31px is hard to rank by eye. It does nothing for screen reader users, who rely on heading levels in the markup (1.3.1), so make sure the sizes and the h1 to h6 levels agree.",
  },
  {
    question: "Which fonts are most accessible?",
    answer:
      "No font is proven best for everyone. Atkinson Hyperlegible (Braille Institute, 2019) is designed to make similar letters easy to tell apart for low-vision readers. Lexend (Bonnie Shaver-Troup) uses wider shapes and spacing to support reading fluency; the trial its makers publish covers 20 third-grade students. Any clear typeface can work: check that I, l, 1, O and 0 are easy to tell apart. OpenDyslexic targets dyslexic readers with weighted letterforms, but studies have not found a consistent gain in reading speed or accuracy.",
  },
  {
    question: "What is fluid typography with clamp() and why use it?",
    answer:
      "Fluid typography wraps each size in CSS clamp(min, preferred, max) so the size interpolates linearly between a small and large viewport with no media queries. At 360px viewport you get the min size; at 1280px you get the max; everywhere in between is a smooth ramp. The math: clamp(min, intercept + slope × 100vw, max) where slope = (max−min)/(maxVw−minVw). Headings benefit most: shrinking h1 on small screens avoids ugly line breaks while keeping body text constant. Test with browser zoom, because the vw part does not grow when someone zooms, and text must still reach 200% (1.4.4).",
  },
  {
    question: "What is Flesch Reading Ease and how do I use it?",
    answer:
      "Flesch Reading Ease (Rudolf Flesch, 1948) scores text from average sentence length and average syllables per word. Most text lands between 0 and 100, and higher is easier. 60-70 is plain English (8th-9th grade). Marketing and product copy should aim for ≥ 60. Long-form content can go lower if the audience is technical. The Studio's analyzer pairs the score with Flesch-Kincaid Grade Level (US school grade equivalent) and flags long-sentence patterns.",
  },
  {
    question: "How do I handle typography accessibility for users with dyslexia?",
    answer:
      "The British Dyslexia Association's style guide recommends sans-serif type at 16 to 19px (some readers will want it larger), letter spacing of around 35% of the average letter width, line spacing of about 1.5, and left-aligned text. It names fonts such as Arial, Verdana and Open Sans, and advises against italics, underlining and continuous capitals. The Studio's “Dyslexia-friendly” preset is our own starting point along those lines: 18px type, looser spacing, lines of up to 60ch and Atkinson Hyperlegible.",
  },
  {
    question: "Can I pair this with a color palette?",
    answer:
      "Yes. Paste a palette's primary hex into the Studio (or share a URL between the Typography Studio and the Palette Studio) and the typography report grades each text role's contrast against the palette's derived background and surface tokens using both WCAG 2.2 ratios and APCA Lc. The two studios together produce a complete design-system-in-a-box.",
  },
  {
    question: "How do I export typography tokens?",
    answer:
      "Same story as colors. Use W3C DTCG composite typography tokens as your source of truth; transform to Tailwind v4 @theme blocks, v3 config, CSS variables with utility classes, Tokens Studio JSON for Figma, Swift UIFont extensions, and Jetpack Compose TextStyle objects. The Studio outputs all of these in one click.",
  },
]

export default function AccessibleTypographyGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Guides", url: "https://accessibility.build/guides" },
          {
            name: "Accessible Typography (WCAG 2.2 + 3)",
            url: "https://accessibility.build/guides/accessible-typography-wcag",
          },
        ]}
      />

      <ArticleStructuredData
        headline="Accessible Typography — the complete WCAG 2.2 + 3 guide"
        description="Modular type scales, fluid clamp() sizing, WCAG 1.4.4 / 1.4.8 / 1.4.12 compliance, dyslexia and cognitive disability research, Flesch-Kincaid readability scoring, and design-token exports."
        author={{ name: "Khushwant Parihar", url: "https://accessibility.build/about" }}
        publisher={{
          name: "Accessibility.build",
          logo: "https://accessibility.build/android-chrome-512x512.png",
        }}
        datePublished="2026-05-23"
        dateModified={getRouteDate("/guides/accessible-typography-wcag") ?? "2026-05-23"}
        image="https://accessibility.build/og-image.png"
        url="https://accessibility.build/guides/accessible-typography-wcag"
        wordCount={2700}
        keywords={[
          "accessible typography",
          "modular type scale",
          "WCAG 1.4.12 text spacing",
          "fluid typography clamp",
          "dyslexia typography",
          "Flesch-Kincaid",
        ]}
      />

      <HowToStructuredData
        name="How to Build an Accessible Typography System"
        description="A step-by-step workflow for designing typography that meets WCAG 2.2 + APCA, scales fluidly, and exports cleanly to every platform."
        totalTime="PT45M"
        tool={["Accessible Typography Studio", "Accessible Palette Studio", "Tokens Studio for Figma"]}
        steps={workflow}
      />

      <FAQStructuredData faqs={faqItems} />

      <div className="min-h-screen bg-background">
        <section className="border-b bg-gradient-to-br from-slate-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="container-wide py-16 md:py-24">
            <div className="max-w-4xl">
              <Badge variant="secondary" className="mb-5">
                WCAG 2.2 · APCA · Type systems
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-slate-950 dark:text-white md:text-6xl">
                Accessible typography, end to end
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-relaxed text-slate-700 dark:text-slate-300 md:text-xl">
                The complete blueprint for shipping a typography system that
                meets WCAG 2.2, supports dyslexia and low-vision users, reads
                comfortably under text-spacing overrides, and exports as design
                tokens to every platform you ship to.
              </p>
              <PageByline route="/guides/accessible-typography-wcag" variant="hero" />
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/tools/accessible-typography-studio">
                    Open the Typography Studio
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/guides/oklch-apca-color-systems">
                    Pair with OKLCH color guide
                  </Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                ~13 min read
              </p>
            </div>
          </div>
        </section>

        {/* Live demo */}
        <section id="live-demo" className="container-wide pt-14 md:pt-20">
          <TextSpacingDemo />
        </section>

        <section className="container-wide py-14 md:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-lg border bg-card p-5">
                <TypeIcon className="h-6 w-6 text-primary" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-semibold">Quick checklist</h2>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  {[
                    "Body 16px+, line-height ≥ 1.5",
                    "Line length 45–80 characters",
                    "Modular scale (one ratio)",
                    "Fluid clamp() sizing",
                    "Pass WCAG 1.4.12 override",
                    "Flesch ≥ 60 on real copy",
                  ].map((item) => (
                    <li key={item} className="flex gap-2">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border bg-card p-5">
                <AlertTriangle className="h-6 w-6 text-amber-600" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-semibold">Common mistake</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  Setting the heading scale first and forgetting that the body —
                  not the h1 — is the contract with the user. Body type is
                  what people <em>read</em>. A perfect display face with a
                  cramped body fails accessibility before the first heading
                  appears on screen.
                </p>
              </div>

              <div className="rounded-lg border bg-card p-5">
                <Sparkles className="h-6 w-6 text-sky-500" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-semibold">Companion tool</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  The{" "}
                  <Link
                    href="/tools/accessible-typography-studio"
                    className="font-semibold underline underline-offset-4"
                  >
                    Accessible Typography Studio
                  </Link>{" "}
                  follows the workflow in this guide and ships
                  ready-to-paste tokens for Tailwind, Figma, CSS, iOS, and
                  Android.
                </p>
              </div>
            </div>

            <article className="space-y-12">
              <section>
                <div className="flex items-center gap-3">
                  <Layers className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    Why typography accessibility is the hard problem
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Color contrast gets the most attention because contrast
                  checkers are everywhere. Typography accessibility is the
                  harder problem precisely because no single tool covers it.
                  WCAG spreads it across several Success Criteria, including
                  1.3.1 (info and relationships, Level A), 1.4.3 (contrast, AA),
                  1.4.4 (resize, AA), 1.4.12 (text spacing, AA) and 1.4.8
                  (visual presentation, AAA). It is easy to audit one or two of
                  them and ship.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Real typography accessibility is the sum of body size,
                  line-height, line length, letter-spacing, paragraph spacing,
                  font choice, heading hierarchy, and the contrast of every
                  text role against every background it can land on. Grade it
                  against WCAG 2.2, with APCA as a second check, test it with
                  the text-spacing values in 1.4.12, and deliver it as design
                  tokens so the choices survive past the PR that introduced
                  them.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <BookOpen className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    The modular scale and the ratios that matter
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  A modular scale is just <code>base × ratio^step</code>. Pick
                  a base (typically 16px for the body), pick a ratio (1.125 to
                  1.618), and every size in the system falls out of that one
                  equation. The Studio supports eight ratios: seven named after
                  musical intervals, from the minor second (1.067) to the
                  perfect fifth (1.5), plus the golden ratio (1.618) at the
                  dramatic end.
                </p>
                <div className="mt-6 overflow-hidden rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">Ratio</th>
                        <th className="px-3 py-2 text-left">Name</th>
                        <th className="px-3 py-2 text-left">Best for</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["1.067", "Minor second", "Dense SaaS dashboards"],
                        ["1.125", "Major second", "Calm product UI"],
                        ["1.2", "Minor third", "Versatile default"],
                        ["1.25", "Major third", "Confident hierarchy"],
                        ["1.333", "Perfect fourth", "Marketing landing pages"],
                        ["1.414", "Augmented fourth", "Dramatic display"],
                        ["1.5", "Perfect fifth", "Editorial long-form"],
                        ["1.618", "Golden ratio", "Display-driven sites"],
                      ].map(([ratio, name, role], i) => (
                        <tr key={ratio} className={i % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                          <td className="px-3 py-2 font-mono">{ratio}</td>
                          <td className="px-3 py-2">{name}</td>
                          <td className="px-3 py-2 text-muted-foreground">{role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Stick to one ratio across the whole system. Mixing ratios is
                  the design equivalent of switching key signatures mid-song —
                  it works in jazz but it doesn't work in a design system.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <FileCheck className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    Fluid sizing with clamp() — no media queries required
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Each font size wraps in <code>clamp(min, preferred, max)</code>{" "}
                  where <code>preferred</code> is a viewport-linear expression
                  like <code>1.5rem + 1.2vw</code>. Below the minimum viewport
                  the size locks to <code>min</code>; above the maximum it
                  locks to <code>max</code>; in between it interpolates
                  smoothly.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  The math, written out: <code>slope = (maxPx − minPx) / (maxVw − minVw)</code>
                  ; <code>intercept = minPx − slope × minVw</code>; the
                  resulting CSS is <code>clamp(minPx, intercept + slope × 100vw, maxPx)</code>.
                  No media queries, no breakpoint logic, just a smooth ramp
                  from 360px screens to 1280px screens. Write the minimum, the
                  intercept and the maximum in <code>rem</code>, so the sizes
                  follow the reader&rsquo;s browser font setting.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Zoom is the trap. The <code>vw</code> part does not grow when
                  someone zooms in, so a wide gap between minimum and maximum can
                  stop text from reaching the 200% that 1.4.4 asks for. Keeping
                  the maximum within{" "}
                  <a
                    href="https://oddbird.net/2025/08/26/type-visual"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    2.5 times the minimum
                  </a>{" "}
                  avoids it in browsers that zoom to 500%.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Body text usually stays constant: the readable size is the
                  readable size whether the viewport is small or large. Headings
                  benefit most from fluid sizing: an h1 that's 56px on desktop
                  can comfortably shrink to 32px on a 360px phone without
                  breaking the line at an awkward word.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <Eye className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    WCAG 1.4.12: the override test that is easy to skip
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  WCAG 2.1 introduced Success Criterion 1.4.12 (Text Spacing,
                  level AA) and WCAG 2.2 carried it forward. The requirement:
                  users must be able to apply text-spacing overrides without
                  losing content or functionality. Specifically:
                </p>
                <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-3 rounded-lg border p-3">
                    <code className="shrink-0 font-mono text-xs font-semibold text-primary">
                      line-height ≥ 1.5×
                    </code>
                    Line height at least 1.5 times the font size
                  </li>
                  <li className="flex gap-3 rounded-lg border p-3">
                    <code className="shrink-0 font-mono text-xs font-semibold text-primary">
                      letter-spacing ≥ 0.12em
                    </code>
                    Spacing following letters at least 0.12 times the font size
                  </li>
                  <li className="flex gap-3 rounded-lg border p-3">
                    <code className="shrink-0 font-mono text-xs font-semibold text-primary">
                      word-spacing ≥ 0.16em
                    </code>
                    Spacing following words at least 0.16 times the font size
                  </li>
                  <li className="flex gap-3 rounded-lg border p-3">
                    <code className="shrink-0 font-mono text-xs font-semibold text-primary">
                      paragraph-spacing ≥ 2×
                    </code>
                    Spacing following paragraphs at least 2 times the font size
                  </li>
                </ul>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Problems here are easy to miss, because nothing looks wrong
                  until someone changes the spacing. The usual cause is a fixed
                  size: a card with a set height, a button or label with a set
                  width, a header bar that cannot grow. The Studio's override
                  toggle applies these values so you catch it before users do.
                  They are a minimum, and some readers go further.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <BookOpen className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    Dyslexia, cognitive load, and the research that matters
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  The British Dyslexia Association style guide recommends
                  sans-serif type at 16 to 19px, line spacing of about 1.5,
                  letter spacing of around 35% of the average letter width, and
                  left-aligned text. W3C&rsquo;s{" "}
                  <a
                    href="https://www.w3.org/TR/coga-usable/"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    Making Content Usable for People with Cognitive and Learning
                    Disabilities
                  </a>{" "}
                  also asks for clear spacing between letters, words, lines and
                  paragraphs, and for letting people adjust it.
                  Typography is one lever; for the wider picture of plain
                  language, memory load, and the WCAG 2.2 cognitive criteria, see
                  the{" "}
                  <Link
                    href="/guides/cognitive-accessibility"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    cognitive accessibility &amp; plain language guide
                  </Link>
                  .
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Two typefaces deserve specific mention. Atkinson Hyperlegible,
                  designed for the Braille Institute in 2019, makes letterforms
                  as distinct as possible for low-vision readers: the zero has a
                  slash, the capital <code>I</code> has serifs, and the lowercase{" "}
                  <code>l</code> has a curved tail. Lexend, developed by
                  educational therapist Bonnie Shaver-Troup, uses wider shapes
                  and spacing to support reading fluency. The evidence is thin:{" "}
                  <a
                    href="https://www.lexend.com/"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    the trial its makers publish
                  </a>{" "}
                  compared it with Times New Roman in 20 third-grade students.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  OpenDyslexic targets dyslexic readers specifically with
                  weighted letterforms that anchor characters to the baseline.
                  The evidence for it is weak:{" "}
                  <a
                    href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5629233/"
                    className="font-medium text-primary underline underline-offset-4"
                  >
                    a study of students with dyslexia
                  </a>{" "}
                  found no improvement in reading rate or accuracy over Arial or
                  Times New Roman. If you use it, offer it as an option rather
                  than mandating it.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <FileCheck className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    Readability scoring and the words themselves
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Type design only goes so far. The words themselves matter.
                  Two metrics are worth tracking on every page of significant
                  body copy:
                </p>
                <ul className="mt-4 space-y-3 text-muted-foreground">
                  <li>
                    <strong>Flesch Reading Ease</strong> (Rudolf Flesch, 1948):
                    <code className="ml-1 font-mono text-xs">
                      206.835 − 1.015(words/sentences) − 84.6(syllables/words)
                    </code>
                    . Scores ≥ 60 are recommended for general audiences. 70+ is
                    &ldquo;fairly easy.&rdquo; Below 50 is rated difficult, at college
                    level.
                  </li>
                  <li>
                    <strong>Flesch-Kincaid Grade Level</strong> (1975):{" "}
                    <code className="font-mono text-xs">
                      0.39(words/sentences) + 11.8(syllables/words) − 15.59
                    </code>
                    . Returns the approximate US school grade required to read
                    the text. Aim for ≤ 8 in marketing copy, ≤ 10 in product
                    docs, ≤ 12 for technical writing.
                  </li>
                </ul>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Both are imperfect. They miss vocabulary specificity, they
                  reward short sentences regardless of quality, they don't
                  understand cohesion. But they catch the easy failures:
                  35-word sentences, paragraphs of 3+ syllable words, copy
                  written for executives and shipped to consumers.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold tracking-tight">
                  Step-by-step workflow
                </h2>
                <div className="mt-6 space-y-4">
                  {workflow.map((step, index) => (
                    <div key={step.name} className="rounded-lg border p-5">
                      <div className="flex items-start gap-4">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                          {index + 1}
                        </span>
                        <div>
                          <h3 className="font-semibold">{step.name}</h3>
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {step.text}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section id="faq">
                <h2 className="text-3xl font-bold tracking-tight">FAQ</h2>
                <div className="mt-6 space-y-5">
                  {faqItems.map((faq) => (
                    <div key={faq.question} className="rounded-lg border p-5">
                      <h3 className="font-semibold">{faq.question}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-sky-50/40 p-8 dark:to-sky-950/20">
                <h2 className="text-2xl font-bold tracking-tight">
                  Build your typography system in the Studio
                </h2>
                <p className="mt-3 text-muted-foreground">
                  Apply every step of this guide in one click: modular type
                  scale, fluid clamp() sizing, dyslexia / cognitive / low-vision
                  presets, WCAG 1.4.12 override testing, per-role contrast
                  grading, Flesch-Kincaid analyzer, and token exports for every
                  platform.
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <Link href="/tools/accessible-typography-studio">
                      Open Typography Studio
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/guides/oklch-apca-color-systems">
                      Read the color companion
                    </Link>
                  </Button>
                </div>
              </section>
            </article>
          </div>
        </section>
      </div>
    </>
  )
}
