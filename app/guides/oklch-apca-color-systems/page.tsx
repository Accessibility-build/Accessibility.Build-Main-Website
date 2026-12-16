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
  CheckCircle,
  Code2,
  Eye,
  FileCheck,
  Layers,
  Palette,
  Sparkles,
  TrendingUp,
} from "lucide-react"
import { getRouteDate } from "@/lib/site-routes"
import { PageByline } from "@/components/seo/page-byline"
import { clampDescription } from "@/lib/metadata"
import { OklchRampDemo } from "@/components/guides/demos/oklch-ramp-demo"
import { getWcagVersionRows, WCAG_VERSION_SUMMARY_SENTENCE } from "@/lib/data/wcag-version-by-law"

// Ontario's AODA, read from the shared table of which WCAG version each law names.
const aodaVersion = getWcagVersionRows(["canada-aoda"])[0].version

export const metadata: Metadata = {
  title: "OKLCH + APCA Color Systems for Accessible Design Systems",
  description:
    clampDescription("A complete guide to building WCAG 2.2 + APCA-aware color systems in OKLCH. Why perceptual lightness matters, how APCA differs from WCAG ratios, how to design 11-stop scales that hold up under color-blindness, and how to export tokens to Tailwind, Figma, iOS, and Android."),
  keywords: [
    "OKLCH color system",
    "APCA color contrast",
    "WCAG 3 color",
    "11 stop color scale",
    "perceptual color space",
    "design tokens",
    "color blindness simulation",
    "Tailwind OKLCH",
    "Figma color tokens",
    "accessible color system",
    "color system design guide",
    "Inclusive Colors alternative",
  ],
  alternates: {
    canonical: "https://accessibility.build/guides/oklch-apca-color-systems",
  },
  openGraph: {
    title: "OKLCH + APCA Color Systems for Accessible Design Systems",
    description:
      "Why OKLCH beats HSL, how APCA improves on WCAG 2.2, and how to ship a token-ready 11-stop palette in any platform.",
    url: "https://accessibility.build/guides/oklch-apca-color-systems",
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: "https://accessibility.build/og-image.png",
        width: 1200,
        height: 630,
        alt: "OKLCH + APCA color systems guide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OKLCH + APCA Color Systems for Accessible Design Systems",
    description:
      "Why OKLCH beats HSL, how APCA improves on WCAG 2.2, and how to ship a token-ready 11-stop palette.",
  },
}

const workflow = [
  {
    name: "Pick a base color in OKLCH, not HSL",
    text: "Convert your brand hex to OKLCH. Note the L (lightness), C (chroma), and H (hue). OKLCH lightness is designed to track how light a color looks, so two colors at L=0.6 look about equally light whatever their hue.",
  },
  {
    name: "Generate 11 stops with a curved lightness ramp",
    text: "Target L values along a curve, with small steps at the light end and larger ones after that: roughly 0.985, 0.965, 0.925, 0.870, 0.780, 0.680, 0.585, 0.500, 0.420, 0.340, 0.230 for stops 50 through 950. Chroma peaks around the middle stops and tapers at extremes.",
  },
  {
    name: "Gamut-map each stop to displayable sRGB",
    text: "OKLCH can describe colors outside the sRGB gamut. Use chroma clamping to bring each generated stop back into a renderable color while preserving lightness and hue.",
  },
  {
    name: "Derive semantic tokens from scales",
    text: "Map primary-700 to the rest state of buttons with white labels, primary-800 to hover, primary-100 to soft surfaces. White on primary-600 misses 4.5:1 at most hues, so use 600 as a fill only when you have checked its label. Define background, foreground, border, focus, success, warning, danger, and info as token references, never raw hex.",
  },
  {
    name: "Grade every pairing with both WCAG and APCA",
    text: "Body text on background, button text on button, focus ring on adjacent surface, disabled state, alert filled, alert tinted. Pass WCAG 2.2 first, and check APCA Lc as a second opinion.",
  },
  {
    name: "Verify under color-vision deficiency",
    text: "Run the palette through protanopia, deuteranopia, tritanopia, and grayscale simulations. Watch especially for success/danger collapse, the classic red-green failure.",
  },
  {
    name: "Export tokens to every consumer",
    text: "Ship the same source of truth as Tailwind theme, CSS variables, W3C DTCG JSON, Tokens Studio JSON for Figma, Swift UIColor, and Compose Color. Token references, not copied hex strings, keep all platforms in sync.",
  },
]

const faqItems = [
  {
    question: "Why OKLCH instead of HSL?",
    answer:
      "HSL is mathematically convenient but not perceptually uniform: two HSL colors with the same L value can look dramatically different in lightness. OKLCH (Björn Ottosson, 2020) is a perceptual color space derived from OKLab. The same step of an OKLCH scale looks about equally light at every hue; the same step in HSL is bright in yellow and dark in blue.",
  },
  {
    question: "What is APCA and how does it differ from WCAG 2.2?",
    answer:
      "APCA (Accessible Perceptual Contrast Algorithm) is a contrast model that was put forward for WCAG 3. It is not part of any standard: the 10 September 2026 WCAG 3 Working Draft leaves its contrast measure to be determined and does not name APCA. APCA computes Lc, a signed value typically between -108 and +106 that reflects polarity (dark text on light or light text on dark), and its guidance sets different Lc targets by font size and weight. WCAG 2.2 uses a luminance ratio (4.5:1 for body text) that ignores polarity, so pairs that score 4.7:1 can still read poorly in dark mode. That is the problem APCA tries to address. For legal conformance, keep meeting WCAG 2.2.",
  },
  {
    question: "Should I ship APCA today?",
    answer:
      `Use APCA as a secondary check, not a primary contractual baseline. We know of no law that names APCA. ${WCAG_VERSION_SUMMARY_SENTENCE} Ontario's AODA names ${aodaVersion}. The text contrast ratio in success criterion 1.4.3 has been the same since WCAG 2.0, so a palette that meets it meets the text contrast floor under each of those versions. APCA's Bronze Simple levels (Lc 75 for body text, Lc 60 for other content text, Lc 45 for large headlines) are a useful second check, especially for dark mode, but they are not part of any standard.`,
  },
  {
    question: "Why 11 stops? Why not 10 or 12?",
    answer:
      "Eleven stops (50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950) match the names Tailwind and shadcn/ui use, so the output drops into those ecosystems without renaming. Radix Colors is different: it has 12 steps, numbered 1 to 12. The extra 50 and 950 stops give you a near-white tint and an inky deep stop without forcing you to choose between them.",
  },
  {
    question: "How do I handle dark mode without inverting?",
    answer:
      "Don't invert. Use lighter stops (400–500) for primary surfaces in dark mode, with the darkest stop (950) for the text on them. White or stop 50 on a 400 or 500 fill is too faint for normal text. Each role (primary, secondary, accent, success, warning, danger, info) needs its own light-mode and dark-mode pair. Both should pass WCAG independently, with APCA as a second check. Inverting a light palette gives you pairs nobody has tested.",
  },
  {
    question: "What about color-vision deficiency?",
    answer:
      "Around 8% of men and 0.5% of women have some form of color-vision deficiency. The most common is deuteranomaly (green cones that respond differently); deuteranopia, where they are missing, is its full-strength form. Test your palette under all three dichromacies using Machado et al. (2009) matrices: protanopia, deuteranopia, and tritanopia. The classic failure is success (green) collapsing into danger (red) under deutan or protan. Pair color with iconography, text, or shape to satisfy WCAG 1.4.1 (Use of Color).",
  },
  {
    question: "How do I export tokens once and use them everywhere?",
    answer:
      "Start with W3C Design Tokens Community Group JSON (DTCG) as your source of truth. From there, transform into platform-specific formats: Tailwind config (or v4 @theme block), CSS variables, Tokens Studio JSON for Figma, Swift UIColor extension, Kotlin Color object for Compose. Build the transform into your design-system release pipeline so every consumer gets the same color from a single edit.",
  },
  {
    question: "Where does this end up under WCAG 3?",
    answer:
      "Still undecided, and the September 2026 Working Draft is unusually blunt about it. Its two text contrast requirements carry a literal placeholder, \"contrast measure to be determined\", and an editor's note stating that the contrast algorithm used in WCAG 3 is yet to be determined. The draft does not name APCA. It does assume the eventual algorithm will include a size or weight factor, where WCAG 2.2 has a single split between normal and large text. The safe strategy: pass WCAG 2.2 today, design with OKLCH so you can re-grade cheaply, and version your design tokens so a future threshold change is an edit rather than a rebuild.",
  },
]

export default function OklchApcaColorSystemsGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Guides", url: "https://accessibility.build/guides" },
          {
            name: "OKLCH + APCA Color Systems",
            url: "https://accessibility.build/guides/oklch-apca-color-systems",
          },
        ]}
      />

      <ArticleStructuredData
        headline="OKLCH + APCA Color Systems for Accessible Design Systems"
        description="A complete guide to building WCAG 2.2 + APCA-aware color systems in OKLCH. Why perceptual lightness matters, how APCA differs from WCAG ratios, how to design 11-stop scales, and how to export tokens to Tailwind, Figma, iOS, and Android."
        author={{ name: "Khushwant Parihar", url: "https://accessibility.build/about" }}
        publisher={{
          name: "Accessibility.build",
          logo: "https://accessibility.build/android-chrome-512x512.png",
        }}
        datePublished="2026-05-23"
        dateModified={getRouteDate("/guides/oklch-apca-color-systems") ?? "2026-05-23"}
        image="https://accessibility.build/og-image.png"
        url="https://accessibility.build/guides/oklch-apca-color-systems"
        wordCount={2600}
        keywords={["OKLCH", "APCA", "design tokens", "accessible colors", "WCAG 3"]}
      />

      <HowToStructuredData
        name="How to Build an OKLCH + APCA Color System"
        description="A step-by-step workflow for building an accessible color system with OKLCH scales, APCA grading, and design-token exports."
        totalTime="PT45M"
        tool={["Accessible Palette Studio", "Contrast Checker", "Tokens Studio for Figma"]}
        steps={workflow}
      />

      <FAQStructuredData faqs={faqItems} />

      <div className="min-h-screen bg-background">
        {/* Hero */}
        <section className="border-b bg-gradient-to-br from-slate-50 via-white to-fuchsia-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
          <div className="container-wide py-16 md:py-24">
            <div className="max-w-4xl">
              <Badge variant="secondary" className="mb-5">
                Design system color · WCAG 2.2 · APCA
              </Badge>
              <h1 className="text-4xl font-bold tracking-tight text-slate-950 dark:text-white md:text-6xl">
                OKLCH + APCA color systems, end to end
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-relaxed text-slate-700 dark:text-slate-300 md:text-xl">
                The complete blueprint for shipping a color system that's
                perceptually consistent, meets WCAG 2.2, is checked against APCA,
                survives color-vision deficiency, and exports to every platform
                you ship to.
              </p>
              <PageByline route="/guides/oklch-apca-color-systems" variant="hero" />
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/tools/accessible-palette-studio">
                    Open the Palette Studio
                    <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/tools/accessible-typography-studio">
                    Pair with Typography Studio
                  </Link>
                </Button>
              </div>
              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                ~12 min read
              </p>
            </div>
          </div>
        </section>

        {/* Live demo */}
        <section id="live-demo" className="container-wide pt-14 md:pt-20">
          <OklchRampDemo />
        </section>

        <section className="container-wide py-14 md:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            <div className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div className="rounded-lg border bg-card p-5">
                <Palette className="h-6 w-6 text-primary" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-semibold">Quick checklist</h2>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  {[
                    "Generate scales in OKLCH, not HSL",
                    "11 stops per family (50 → 950)",
                    "Grade with WCAG 2.2 + APCA",
                    "Test protan / deutan / tritan",
                    "Export DTCG → all platforms",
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
                  Generating scales by linearly stepping HSL lightness. The
                  result <em>looks</em> right in a row of swatches but produces
                  uneven jumps when applied to real UI — yellows feel too bright,
                  blues feel too dark, and the 500 stops across families don't
                  feel like they belong together.
                </p>
              </div>

              <div className="rounded-lg border bg-card p-5">
                <Sparkles className="h-6 w-6 text-fuchsia-500" aria-hidden="true" />
                <h2 className="mt-3 text-xl font-semibold">Companion tool</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  The{" "}
                  <Link
                    href="/tools/accessible-palette-studio"
                    className="font-semibold underline underline-offset-4"
                  >
                    Accessible Palette Studio
                  </Link>{" "}
                  follows this workflow, grades the pairings, and exports the
                  resulting tokens to your stack of choice. It starts light-mode
                  buttons at stop 600 and picks a dark or white label, so check
                  the button rows in its report.
                </p>
              </div>
            </div>

            <article className="space-y-12">
              <section>
                <div className="flex items-center gap-3">
                  <Layers className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    OKLCH solves what HSL never could
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  HSL has long been the workhorse of color manipulation on the
                  web. It's mathematically simple (a hue angle, a saturation
                  percentage, a lightness percentage), and it powers the{" "}
                  <code>lighten()</code> functions in Sass and Less. It has one
                  flaw that is easy to miss: HSL lightness is not perceptually
                  uniform.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Plot HSL <code>hsl(60, 80%, 50%)</code> (yellow) next to{" "}
                  <code>hsl(240, 80%, 50%)</code> (blue) at the same lightness
                  value. They look nothing alike in brightness: the yellow glares while
                  the blue retreats into the page. A palette generated by
                  stepping HSL lightness inherits that problem in its middle
                  stops. Tailwind v4 publishes its default palette in OKLCH,
                  though the reason it gives is the wider gamut, which allows
                  more vivid colors than sRGB.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  OKLCH (Björn Ottosson, 2020) is a transform of OKLab into
                  cylindrical lightness-chroma-hue coordinates. Crucially, its
                  lightness channel is built to predict perceived lightness: two
                  OKLCH colors with the same L value <em>look</em> about equally
                  light whatever their hue. The 500 stops across primary, secondary,
                  accent, success, warning, danger, and info all feel like they
                  belong on the same step of the same staircase.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <TrendingUp className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    The 11-stop perceptual scale
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Eleven stops (50, 100, 200, 300, 400, 500, 600, 700, 800, 900,
                  950) is a common convention. It matches Tailwind and shadcn/ui
                  (Radix Colors uses 12 steps, numbered 1 to 12). Each stop
                  targets a specific OKLCH L value drawn from a
                  perceptually-curved ramp. The contrast notes hold for every
                  hue at the demo&rsquo;s starting chroma:
                </p>
                <div className="mt-6 overflow-hidden rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">Stop</th>
                        <th className="px-3 py-2 text-right">OKLCH L</th>
                        <th className="px-3 py-2 text-left">Typical role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["50", "0.985", "Subtle tint backgrounds, hover wash"],
                        ["100", "0.965", "Soft surfaces, tag fills"],
                        ["200", "0.925", "Disabled fills, divider tints"],
                        ["300", "0.870", "Decorative borders (under 3:1 on white, so not input borders)"],
                        ["400", "0.780", "Icons, text and button fills in dark mode (too light for text on white)"],
                        ["500", "0.680", "Mid-tone brand anchor, fills with dark text"],
                        ["600", "0.585", "Large text, icons and input borders on white (3:1); white labels miss 4.5:1 at most hues"],
                        ["700", "0.500", "Default primary button with a white label, links (light mode)"],
                        ["800", "0.420", "Hover state for primary buttons"],
                        ["900", "0.340", "Active / pressed states, dark foreground text"],
                        ["950", "0.230", "Dark mode background, text on 400 and 500 fills"],
                      ].map(([stop, l, role], i) => (
                        <tr key={stop} className={i % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                          <td className="px-3 py-2 font-mono">{stop}</td>
                          <td className="px-3 py-2 text-right font-mono">{l}</td>
                          <td className="px-3 py-2 text-muted-foreground">{role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Chroma follows a separate curve. It peaks around the middle
                  stops (400–500) where saturation reads strongest, and tapers
                  toward the extremes so 50 doesn't blow out and 950 doesn't
                  feel muddy. Every generated stop is then gamut-mapped into
                  displayable sRGB so the browser actually renders the color
                  the math produced.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <FileCheck className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    APCA vs WCAG 2.2 — what to grade against
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  The WCAG 2 contrast ratio is the legal baseline. Success
                  criterion 1.4.3 has been at Level AA since WCAG 2.0, so it
                  applies whichever 2.x version a law names (
                  <Link href="/compliance" className="underline underline-offset-2 hover:decoration-2">
                    the version differs by law
                  </Link>
                  ). Body text needs 4.5:1 and large text needs 3:1. Non-text
                  UI components need 3:1 under 1.4.11, which arrived in WCAG
                  2.1. The model is the same for dark text on
                  light backgrounds as it is for light text on dark: a single
                  symmetric luminance ratio.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  That symmetry is one of APCA's main objections: light text on
                  dark and dark text on light can be perceived differently at
                  the same ratio. APCA computes Lc, a signed value
                  approximately between −108 and +106, that respects polarity.
                  Negative Lc means light text on dark; positive means dark on
                  light. The absolute value gets checked against thresholds. The
                  last column is what WCAG 2.2 asks for in the same use. It is
                  not a conversion:{" "}
                  <Link href="/guides/apca-vs-wcag-contrast" className="underline underline-offset-2 hover:decoration-2">
                    there is no fixed one
                  </Link>
                  .
                </p>
                <div className="mt-6 overflow-hidden rounded-lg border">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 text-left">Use case</th>
                        <th className="px-3 py-2 text-right">APCA Lc minimum</th>
                        <th className="px-3 py-2 text-right">WCAG 2.2 minimum</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Body text", "75", "4.5 : 1"],
                        ["Body text (preferred)", "90", "7 : 1 (AAA)"],
                        ["Other content text, such as labels (24px+ or 16px bold)", "60", "4.5\u00a0:\u00a01, or 3\u00a0:\u00a01 if large"],
                        ["Large headlines (36px+ or 24px bold)", "45", "3 : 1"],
                        ["Outline or detailed icons", "45", "3 : 1"],
                        ["Placeholder text", "30", "4.5 : 1"],
                        ["Disabled text", "30", "no minimum"],
                      ].map(([role, apca, wcag], i) => (
                        <tr key={role} className={i % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                          <td className="px-3 py-2">{role}</td>
                          <td className="px-3 py-2 text-right font-mono">{apca}</td>
                          <td className="px-3 py-2 text-right font-mono text-muted-foreground">{wcag}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Source for the Lc values:{" "}
                  <a href="https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell" className="underline underline-offset-2 hover:decoration-2">
                    APCA in a Nutshell
                  </a>
                  . Our recommendation: pass WCAG 2.2 first, and use APCA as a
                  second check. The Studio
                  displays both side-by-side so any pairing that's marginal in
                  one model gets flagged.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <Eye className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    Color-vision deficiency — the collapse you can't see
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Approximately 8% of men and 0.5% of women have some form of
                  color-vision deficiency. The three dichromacies, protanopia
                  (no red cones), deuteranopia (no green cones), and tritanopia
                  (no blue cones), collapse hue differences that look obvious
                  to typical vision. Success-green and danger-red are the
                  textbook example: in deuteranopia, both reduce to muddy
                  brown-yellow tones that are nearly indistinguishable.
                </p>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  The fix is twofold. First, never rely on color alone to convey
                  information (WCAG 1.4.1). Pair the color with an icon, text
                  label, or shape. Second, run your semantic colors through the
                  Machado, Oliveira &amp; Fernandes (2009) transforms and check
                  that the pairs that need to be distinguishable still are,
                  computed as ΔE-OK perceptual distance. The Palette Studio runs
                  this check automatically and surfaces a warning when any
                  semantic pair collapses below the distinguishability threshold.
                </p>
              </section>

              <section>
                <div className="flex items-center gap-3">
                  <Code2 className="h-6 w-6 text-primary" aria-hidden="true" />
                  <h2 className="text-3xl font-bold tracking-tight">
                    One source of truth, every platform
                  </h2>
                </div>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Design tokens exist to keep the same color flowing through
                  Figma, Tailwind, vanilla CSS, iOS, and Android. The W3C Design
                  Tokens Community Group (DTCG) format, which reached its first
                  stable version in October 2025, is built for that source of
                  truth. From DTCG JSON you can transform to:
                </p>
                <ul className="mt-4 space-y-2 text-muted-foreground">
                  {[
                    ["Tailwind v4", "@theme block with --color-* custom properties"],
                    ["Tailwind v3", "tailwind.config.ts with theme.extend.colors"],
                    ["Vanilla CSS", ":root variables plus [data-theme=\"dark\"] override"],
                    ["Tokens Studio", "Figma plugin import for design parity"],
                    ["Swift", "UIColor extension for UIKit / SwiftUI"],
                    ["Kotlin Compose", "Color object for Android Jetpack"],
                  ].map(([format, desc]) => (
                    <li key={format} className="flex gap-3 rounded-lg border p-3 text-sm">
                      <code className="shrink-0 font-mono text-xs font-semibold uppercase tracking-wide text-primary">
                        {format}
                      </code>
                      <span>{desc}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 leading-relaxed text-muted-foreground">
                  Build the transforms into your design-system release pipeline.
                  When a color shifts, every consumer updates from the same
                  commit. The Studio's export panel produces all of the above in
                  one click.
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

              <section className="rounded-2xl border bg-gradient-to-br from-primary/5 via-background to-fuchsia-50/40 p-8 dark:to-fuchsia-950/20">
                <h2 className="text-2xl font-bold tracking-tight">
                  Build your color system in the Studio
                </h2>
                <p className="mt-3 text-muted-foreground">
                  Put this workflow into practice: OKLCH 11-stop
                  scales, WCAG + APCA grading, color-blindness simulation,
                  state-aware report, and token exports to every platform.
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <Button asChild size="lg">
                    <Link href="/tools/accessible-palette-studio">
                      Open Palette Studio
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline">
                    <Link href="/guides/accessible-typography-wcag">
                      Read the typography companion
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
