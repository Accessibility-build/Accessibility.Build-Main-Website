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
import { TargetSizeDemo } from "@/components/guides/demos/target-size-demo"
import { GuideAfter, GuideBody, GuideHero, GuideSection, guideContainer, type GuideGlance, type GuideTocEntry } from "@/components/guides/guide-page"
import { cn } from "@/lib/utils"

const pageTitle = "Mobile Accessibility Guide"
const pageDescription =
  "Build accessible mobile apps and mobile web: touch target sizing, pointer gestures and cancellation, orientation and text scaling, native iOS accessibility (UIKit and SwiftUI), native Android accessibility (View and Jetpack Compose), mobile web, VoiceOver and TalkBack testing — mapped to WCAG 2.2 AA and WCAG2ICT."

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "mobile accessibility",
    "mobile app accessibility",
    "ios accessibility",
    "android accessibility",
    "accessible mobile app",
    "swiftui accessibility",
    "uikit accessibility",
    "jetpack compose accessibility",
    "android view accessibility",
    "touch target size",
    "mobile wcag",
    "wcag2ict",
    "voiceover accessibility",
    "talkback accessibility",
    "dynamic type accessibility",
    "pointer gestures wcag",
    "mobile web accessibility",
    "accessible touch targets",
    "screen reader mobile testing",
    "wcag mobile",
  ],
  alternates: {
    canonical: "/guides/mobile-accessibility",
  },
  openGraph: {
    title: pageTitle,
    description: pageDescription,
    url: "/guides/mobile-accessibility",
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
      {
        url: `/api/og?title=${encodeURIComponent(pageTitle)}&section=Guide`,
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
    name: "Mobile Accessibility Guide",
    url: "https://accessibility.build/guides/mobile-accessibility",
  },
]

const faqs = [
  {
    question: "What is mobile accessibility?",
    answer:
      "Mobile accessibility is the practice of designing and building mobile experiences (native iOS apps, native Android apps, and websites viewed on phones and tablets) so that people who use screen readers, switch access, magnification, large text, voice control, or one hand can complete every task. It shares the same user needs as desktop web accessibility but exposes them through different technology: on the web the browser gives you accessibility semantics for free from HTML, while in a native app there is no HTML. Standard native controls bring their own semantics, but for custom views and icon-only buttons you set the name, role, value, and state yourself through the platform accessibility API. Mobile also makes some failures far more common than on desktop: targets too small to tap, gestures that cannot be performed one-handed, screens locked to one orientation, and text that will not grow when the user turns up the system font size.",
  },
  {
    question: "Does WCAG apply to mobile apps?",
    answer:
      "Yes, in practice. The Web Content Accessibility Guidelines were written for web content, but the W3C publishes WCAG2ICT, a Group Note that explains how to apply the WCAG success criteria to non-web documents and software, including native mobile apps. Most criteria apply as written or with small word changes, such as reading \"software\" for \"web page.\" Regulators reach mobile apps too, but the version differs: the ADA Title II rule for state and local government names WCAG 2.1 Level AA for web content and mobile apps, Section 508 names WCAG 2.0 Level AA, and the European Accessibility Act is measured in practice through EN 301 549. On top of WCAG you follow the platform guidance, Apple's Human Interface Guidelines and Google's Material Design accessibility guidance, which recommend larger, mobile-specific sizes for touch targets.",
  },
  {
    question: "What is the minimum touch target size on mobile?",
    answer:
      "There are two numbers and they answer different questions. WCAG 2.2 Success Criterion 2.5.8 Target Size (Minimum) sets a Level AA floor of 24 by 24 CSS pixels. It has five exceptions: enough spacing, an equivalent control on the same page that is big enough, inline targets in a sentence, targets the browser sizes by default, and targets whose size is essential. The platform guidelines aim higher and are the size you should actually build to. Apple's Human Interface Guidelines say a button generally needs a hit region of at least 44 by 44 points (the smallest iOS control size they list is 28 by 28), and Google recommends 48 by 48 density-independent pixels for Android. Treat 24px as the floor and 44pt / 48dp as the ergonomic target for anything a person taps with a finger. You can keep an icon visually small while extending its hit area with padding, a TouchDelegate on Android, or a larger frame with .contentShape(Rectangle()) in SwiftUI.",
  },
  {
    question: "How do I make a native iOS app accessible?",
    answer:
      "Turn on VoiceOver (Settings, Accessibility, VoiceOver, or triple-click the side button if VoiceOver is set as your Accessibility Shortcut) and swipe through your screens the way a blind user would. Then fix what you hear. In UIKit, give each meaningful element an accessibilityLabel (the name), the right accessibilityTraits (the role, for example .button or .header), and an accessibilityValue where relevant; mark decorative views isAccessibilityElement = false; and announce asynchronous changes with UIAccessibility.post(notification:argument:). In SwiftUI, controls with a text label come labeled, so you mostly add .accessibilityLabel, .accessibilityHint, .accessibilityValue, .accessibilityAddTraits, group related views with .accessibilityElement(children:), and hide decoration with .accessibilityHidden(true). Make every text style respect Dynamic Type so labels grow with the user's font-size setting, keep tappable areas at least 44 by 44 points, and support both orientations unless one is genuinely essential.",
  },
  {
    question: "How do I make a native Android app accessible?",
    answer:
      "Turn on TalkBack (Settings, Accessibility, TalkBack, or the volume-key shortcut if you have turned it on) and explore by touch. In the View system, give image-only controls a contentDescription, associate visible labels with inputs using android:labelFor, mark decoration importantForAccessibility=\"no\", size touch targets to at least 48dp, use sp units for text so it scales, and mark text that updates with android:accessibilityLiveRegion=\"polite\" (announceForAccessibility() has been deprecated since Android 16). In Jetpack Compose, set contentDescription on Icon and Image (null marks them decorative), merge related nodes with Modifier.semantics(mergeDescendants = true), expose role and state through the semantics block, and use LiveRegionMode for content that updates. Clickable Compose Material components already reserve a 48dp minimum touch target. Verify with the Accessibility Scanner app and an automated Espresso accessibility check, but always finish with a manual TalkBack pass.",
  },
  {
    question: "Which WCAG success criteria are specific to mobile?",
    answer:
      "None applies only to mobile, but a cluster matters most on touch and small screens: 2.5.1 Pointer Gestures (do not require multipoint or path-based gestures like pinch or swipe without a simple alternative), 2.5.7 Dragging Movements (anything done by dragging also works with single taps), 2.5.2 Pointer Cancellation (act on the up-event, not the down-event, so a user can slide off to abort), 2.5.4 Motion Actuation (anything triggered by shaking or tilting the device needs a UI alternative and a way to turn it off), 2.5.8 Target Size (Minimum) and the stricter 2.5.5 Target Size (Enhanced) at Level AAA, 1.3.4 Orientation (do not lock to portrait or landscape unless essential), 1.4.10 Reflow (content works at a 320px-wide viewport with no two-dimensional scrolling), and 1.4.4 Resize Text (text scales to 200% without loss). Getting this cluster right is most of what separates a mobile-ready product from a desktop site squeezed onto a phone.",
  },
  {
    question: "Is testing on a real device necessary, or are emulators enough?",
    answer:
      "Emulators and automated scanners are a useful first pass, but they cannot reproduce the real experience. VoiceOver and TalkBack gesture models, focus order under a real screen reader, the feel of a 44pt target under a thumb, and how the layout behaves at the largest Dynamic Type or font-scale setting all need a physical device. The reliable workflow is: run an automated audit (Xcode's Accessibility Inspector, Android's Accessibility Scanner, or axe DevTools and Lighthouse for mobile web) to catch missing names and contrast issues, then do a manual pass on a real phone with the screen reader on, the font size cranked up, and the device rotated. Automated tools find only part of what is wrong; the manual pass finds the rest.",
  },
  {
    question: "How is mobile web accessibility different from native app accessibility?",
    answer:
      "The underlying WCAG requirements are the same, but the mechanics differ. On mobile web you build accessible HTML (real buttons and links, labeled form fields, headings, and ARIA only where HTML falls short) and the browser plus the screen reader (VoiceOver in Safari, TalkBack in Chrome) turn that into the accessibility tree automatically. Your mobile-web-specific work is mostly the viewport: never set user-scalable=no or maximum-scale=1 (it blocks pinch-zoom and fails 1.4.4), make sure layouts reflow at 320px, give touch targets a real CSS hit area, and use :focus-visible so keyboard and switch users see focus without it flashing on every tap. In a native app there is no browser doing that translation. Standard controls describe themselves, and you fill in the rest with UIAccessibility / SwiftUI modifiers on iOS or contentDescription / Compose semantics on Android.",
  },
]

const antiPatterns = [
  {
    bad: 'user-scalable="no" or maximum-scale=1 in the viewport meta tag.',
    why: "Blocks pinch-zoom in browsers that obey it, so low-vision users cannot enlarge the page (WCAG 1.4.4). Safari on iOS has ignored it since iOS 10; Chrome on Android has not.",
    fix: 'Use content="width=device-width, initial-scale=1" and let users zoom.',
  },
  {
    bad: "Icon-only button with no label (no accessibilityLabel / contentDescription / aria-label).",
    why: 'The screen reader announces "button" with no purpose (WCAG 4.1.2, 1.1.1).',
    fix: "Give every icon control a text name; mark purely decorative images as hidden.",
  },
  {
    bad: "Tap targets smaller than 44pt / 48dp packed together with no spacing.",
    why: "Users with tremor or large fingers hit the wrong control. Below 24px without enough spacing it also fails WCAG 2.5.8.",
    fix: "Extend the hit area with padding or a TouchDelegate, and leave space between neighbors.",
  },
  {
    bad: "Swipe, pinch, or drag as the only way to complete an action.",
    why: "Many people with motor disabilities cannot perform path-based or multipoint gestures (2.5.1) or drag (2.5.7), and a screen reader takes over the swipes.",
    fix: "Add a single-tap button alternative (arrows, a menu, a stepper) beside the gesture.",
  },
  {
    bad: "Firing the action on touch-down, or a shake gesture with no alternative.",
    why: "No way to slide off and abort (2.5.2); motion actuation excludes users who cannot move the device (2.5.4).",
    fix: "Act on the up-event, provide undo, and give motion features a UI control and an off switch.",
  },
  {
    bad: "Locking the app to portrait and hardcoding font sizes in px/pt.",
    why: "Breaks users mounted in landscape (1.3.4) and ignores the OS text-size setting (1.4.4).",
    fix: "Support both orientations; use Dynamic Type / sp units so text scales.",
  },
]

const tocEntries: GuideTocEntry[] = [
  { id: "why-mobile-is-different", label: "Why mobile is different" },
  { id: "try-it", label: "Try it: live demo" },
  { id: "wcag", label: "WCAG 2.2 criteria" },
  { id: "touch-targets", label: "1. Touch target size" },
  { id: "gestures", label: "2. Gestures and motion" },
  { id: "orientation-reflow-text-scaling", label: "3. Orientation and text scaling" },
  { id: "native-ios", label: "4. Native iOS" },
  { id: "native-android", label: "5. Native Android" },
  { id: "mobile-web", label: "6. Mobile web" },
  { id: "screen-readers-on-mobile", label: "7. VoiceOver and TalkBack" },
  { id: "testing", label: "How to test" },
  { id: "mistakes", label: "Common mistakes" },
  { id: "checklist", label: "Checklist" },
  { id: "faq", label: "FAQ" },
]

const glance: GuideGlance = {
  groups: [
    {
      kind: "done",
      title: "What a good mobile build gives people",
      items: [
        "Targets a thumb can hit: 44pt on iOS, 48dp on Android",
        "A single tap for anything a swipe, pinch or drag can do",
        "Text that grows with the phone's own font size setting",
        "A layout that works in portrait and in landscape",
      ],
    },
    {
      kind: "todo",
      title: "Still your job",
      items: [
        "A name, role and state on every native control",
        "Extending the hit area around small icons",
        "Leaving pinch-zoom on in the viewport tag",
        "Testing on a real phone with the screen reader on",
      ],
    },
  ],
}

export default function MobileAccessibilityGuidePage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema route="/guides/mobile-accessibility" title={pageTitle} description={pageDescription} datePublished="2026-08-05" />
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
                    Mobile Accessibility
                  </span>
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <article>
          <GuideHero
            route="/guides/mobile-accessibility"
            badge="Implementation Guide"
            title={<>Mobile Accessibility: iOS, Android &amp; Mobile Web</>}
            glance={glance}
            demo
            checklistId="checklist"
          >
            Mobile accessibility is not desktop accessibility on a small
            screen, and it is not just &ldquo;turn on a screen
            reader.&rdquo; It is three surfaces (native iOS, native
            Android, and mobile web) that share one set of user needs
            through three different APIs, plus a cluster of WCAG criteria
            that matter most on touch and small screens. This guide covers
            touch targets, gestures, orientation and text scaling, native
            iOS and Android code, mobile web, and a real-device testing
            workflow, mapped to WCAG 2.2 AA.
          </GuideHero>

          <GuideBody toc={tocEntries}>
            {/* Why mobile is different */}
            <GuideSection id="why-mobile-is-different">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Why Mobile Accessibility Is Different
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  The user needs are identical everywhere: a blind person using a
                  screen reader, someone who enlarges text, a person who taps
                  with a knuckle or a switch, a user with a tremor. What changes
                  on mobile is <strong className="text-slate-900 dark:text-white">how</strong>{" "}
                  you satisfy those needs. On the web, the browser turns your
                  HTML into an accessibility tree automatically &mdash; a real{" "}
                  <code>&lt;button&gt;</code> is announced as a button because
                  the platform already knows what a button is. In a native app{" "}
                  <strong className="text-slate-900 dark:text-white">
                    there is no HTML and no browser doing that translation
                  </strong>
                  . Standard controls bring their own semantics, but for custom
                  views and icon-only buttons the name, role, value, and state are
                  yours to set through the platform accessibility API. Miss them,
                  and VoiceOver or TalkBack has nothing useful to read.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Mobile also adds a whole cluster of failure modes that barely
                  exist on desktop, because the input is a finger on a small
                  screen you can rotate and that has a system-wide text-size
                  setting:
                </p>
                <ul className="text-muted-foreground leading-relaxed mb-4 list-disc pl-6 space-y-1">
                  <li>
                    <strong className="text-slate-900 dark:text-white">Touch targets</strong>{" "}
                    too small to hit reliably (
                    <Link href="/wcag/2-5-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      2.5.8
                    </Link>
                    ).
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Gestures</strong>{" "}
                    (swipe, pinch, drag) that a screen reader user
                    or a one-handed user cannot perform (
                    <Link href="/wcag/2-5-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      2.5.1
                    </Link>
                    ,{" "}
                    <Link href="/wcag/2-5-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      2.5.7
                    </Link>
                    ,{" "}
                    <Link href="/wcag/2-5-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      2.5.2
                    </Link>
                    ).
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Orientation</strong>{" "}
                    locked to portrait, breaking anyone whose phone is mounted in
                    landscape (
                    <Link href="/wcag/1-3-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      1.3.4
                    </Link>
                    ).
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Text scaling</strong>{" "}
                    that ignores Dynamic Type or the Android font-size setting (
                    <Link href="/wcag/1-4-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      1.4.4
                    </Link>
                    ), and layouts that will not reflow (
                    <Link href="/wcag/1-4-10" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      1.4.10
                    </Link>
                    ).
                  </li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  One more thing that trips teams up: WCAG was written for web
                  content, so people assume it does not cover their native app.
                  It does. The W3C publishes{" "}
                  <strong className="text-slate-900 dark:text-white">WCAG2ICT</strong>
                  , a Group Note that explains how to read each success criterion
                  for non-web software. Most apply as written, or with small word
                  changes such as &ldquo;software&rdquo; for &ldquo;web
                  page.&rdquo; The ADA, the{" "}
                  <Link href="/compliance/eaa" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    European Accessibility Act
                  </Link>
                  , and{" "}
                  <Link href="/compliance/section-508" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    Section 508
                  </Link>{" "}
                  all reach mobile apps, though{" "}
                  <Link href="/compliance" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    the WCAG version each one uses
                  </Link>{" "}
                  differs: the ADA rule for state and local government names 2.1 AA
                  and Section 508 names 2.0 AA. Building to 2.2 AA covers both. This
                  guide is the build layer; for how to
                  scope an audit of a native app, see our companion coverage of
                  WCAG-EM and WCAG2ICT.
                </p>
              </div>
            </GuideSection>

            {/* Live demo */}
            <GuideSection id="live-demo" wide>
              <TargetSizeDemo />
            </GuideSection>

            {/* WCAG mapping */}
            <GuideSection id="wcag">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-3">
                <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                The WCAG 2.2 Criteria That Matter Most on Mobile
              </h2>
              <div tabIndex={0} role="region" aria-label="WCAG 2.2 success criteria that matter most on mobile apps and mobile web, their conformance level, and what each requires" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    WCAG 2.2 success criteria that matter most on mobile apps and
                    mobile web, their conformance level, and what each requires on
                    mobile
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
                        What it requires on mobile
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-muted-foreground">
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-1" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.1 Pointer Gestures
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Never require multipoint or path-based gestures unless essential; give a single-tap alternative.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.7 Dragging Movements
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Anything done by dragging, such as reordering a list, also works without dragging.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.2 Pointer Cancellation
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Trigger on the up-event, not touch-down, so a user can slide off to abort, or provide an undo.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.4 Motion Actuation
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Shake/tilt features need a UI control and a way to disable motion.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-3-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.3.4 Orientation
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Support portrait and landscape unless one is essential.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-4-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.4.4 Resize Text
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Text scales to 200% (Dynamic Type / sp units) with no loss of content.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-4-10" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.4.10 Reflow
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Content works at a 320px-wide viewport with no two-dimensional scrolling.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-5-8" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.5.8 Target Size (Minimum)
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Targets at least 24&times;24 CSS px (aim for 44pt / 48dp); or enough spacing.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/1-4-12" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          1.4.12 Text Spacing
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">No clipping when line height and letter/word spacing increase.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/2-4-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          2.4.7 Focus Visible
                        </Link>
                      </th>
                      <td className="px-4 py-3">AA</td>
                      <td className="px-4 py-3">Keyboard and switch users see a clear focus indicator on every control.</td>
                    </tr>
                    <tr>
                      <th scope="row" className="px-4 py-3 font-medium">
                        <Link href="/wcag/4-1-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                          4.1.2 Name, Role, Value
                        </Link>
                      </th>
                      <td className="px-4 py-3">A</td>
                      <td className="px-4 py-3">Every control exposes a name, role, and state via the platform API.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-4 text-sm">
                For the full list, see the{" "}
                <Link
                  href="/guides/wcag-2-2-aa-requirements"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                >
                  WCAG 2.2 Level AA requirements
                </Link>{" "}
                and the interactive{" "}
                <Link
                  href="/checklists/wcag-2-2"
                  className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2"
                >
                  WCAG 2.2 checklist
                </Link>
                .
              </p>
            </GuideSection>

            {/* 1. Touch targets */}
            <GuideSection id="touch-targets">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                1. Touch Target Size &amp; Spacing
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  A target too small to hit is one of the first things to check on
                  mobile. Two standards apply, and they answer
                  different questions:
                </p>
                <ul className="text-muted-foreground leading-relaxed mb-4 list-disc pl-6 space-y-1">
                  <li>
                    <strong className="text-slate-900 dark:text-white">WCAG 2.5.8 Target Size (Minimum), AA:</strong>{" "}
                    the conformance floor, new in WCAG 2.2 (laws that name
                    WCAG 2.1 or 2.0 do not include it; see{" "}
                    <Link href="/compliance" className="underline underline-offset-2 hover:decoration-2">
                      which version each law names
                    </Link>
                    ). It asks for 24&times;24 CSS pixels, with
                    exceptions for targets that have{" "}
                    <strong className="text-slate-900 dark:text-white">enough spacing</strong>{" "}
                    around them, targets with a big enough equivalent on the same
                    page, inline links inside a sentence, controls left at the
                    browser&apos;s own size, and cases where the size is essential.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Platform guidance</strong>
                    , the size to actually build to:{" "}
                    <strong className="text-slate-900 dark:text-white">44&times;44 pt</strong>{" "}
                    (the hit region Apple&apos;s Human Interface Guidelines ask for) and{" "}
                    <strong className="text-slate-900 dark:text-white">48&times;48 dp</strong>{" "}
                    (Google&apos;s recommendation for Android).
                  </li>
                </ul>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Treat 24px as the floor and 44pt / 48dp as your ergonomic target. Crucially, the{" "}
                  <em>tappable area</em> is what counts, not the visible glyph:
                  you can keep a 16px icon and still meet the target by extending
                  the hit region with padding.
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`/* Mobile web: small icon, real hit area */
.icon-button {
  min-width: 44px;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  On Android, wrap a small control in a{" "}
                  <code>TouchDelegate</code> or set{" "}
                  <code>android:minWidth</code>/<code>minHeight</code> to{" "}
                  <code>48dp</code>. In SwiftUI, put{" "}
                  <code>.frame(minWidth: 44, minHeight: 44)</code> and{" "}
                  <code>.contentShape(Rectangle())</code>{" "}on the button&apos;s
                  label. When a target is smaller than 24px, the spacing exception
                  in 2.5.8 only helps if a 24px circle centered on it touches no
                  other target, and no other undersized target&apos;s circle.
                  Crowded toolbars are the usual offender.
                </p>
              </div>
            </GuideSection>

            {/* 2. Gestures */}
            <GuideSection id="gestures">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                2. Gestures, Pointer Cancellation &amp; Motion
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Gestures are where mobile UX and accessibility collide. A blind
                  user&apos;s swipes belong to VoiceOver or TalkBack, not to your
                  view; a user with a tremor or one working hand cannot trace a
                  shape or pinch. Three criteria govern this:
                </p>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  <strong className="text-slate-900 dark:text-white">
                    2.5.1 Pointer Gestures (A).
                  </strong>{" "}
                  If something needs a{" "}
                  <strong className="text-slate-900 dark:text-white">
                    path-based
                  </strong>{" "}
                  gesture, where the direction of the movement matters (swipe to
                  delete, flick a carousel), or a{" "}
                  <strong className="text-slate-900 dark:text-white">
                    multipoint
                  </strong>{" "}
                  gesture (two-finger pinch to zoom), you must provide a way to do the same with
                  one pointer and no path, unless the gesture is essential. Offer a
                  delete button as well as the swipe, arrow controls on the
                  carousel, and zoom buttons beside the pinch. The gesture is a shortcut, never the only door.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  <strong className="text-slate-900 dark:text-white">
                    2.5.2 Pointer Cancellation (A).
                  </strong>{" "}
                  Do not complete an action on the{" "}
                  <strong className="text-slate-900 dark:text-white">down-event</strong>.
                  Fire on the up-event so a user who presses the wrong control can
                  slide a finger away and release harmlessly, and provide an undo
                  where you can. A button that acts the instant a finger lands
                  gives no way to bail out. Native buttons and HTML{" "}
                  <code>click</code> already do the right thing, and so does React
                  Native&apos;s <code>onPress</code>. Custom <code>touchstart</code>,{" "}
                  <code>pointerdown</code> and <code>onPressIn</code> handlers are
                  where this breaks.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  <strong className="text-slate-900 dark:text-white">
                    2.5.4 Motion Actuation (A).
                  </strong>{" "}
                  If shaking to undo or tilting to scroll drives a
                  feature, offer a normal on-screen control that does the same
                  thing, and let users turn the motion trigger off. Someone whose
                  phone is mounted to a wheelchair cannot shake it, and involuntary
                  movement can fire it by accident. See{" "}
                  <Link href="/wcag/2-5-4" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    2.5.4 Motion Actuation
                  </Link>{" "}
                  for the full requirement.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Dragging is a separate case, because only the start and end points
                  matter and not the path. WCAG 2.2 added{" "}
                  <Link href="/wcag/2-5-7" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    2.5.7 Dragging Movements
                  </Link>{" "}
                  (AA) for it: anything you accomplish by dragging, such as
                  reordering a list, must also be doable with a single pointer and
                  no drag, for example with Move up and Move down buttons. Our{" "}
                  <Link href="/guides/accessible-slider" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    accessible slider guide
                  </Link>{" "}
                  works through a canonical drag control end to end.
                </p>
              </div>
            </GuideSection>

            {/* 3. Orientation, reflow, text scaling */}
            <GuideSection id="orientation-reflow-text-scaling">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                3. Orientation, Reflow &amp; Text Scaling
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  <strong className="text-slate-900 dark:text-white">
                    Orientation (1.3.4, AA).
                  </strong>{" "}
                  Do not lock the screen to portrait or landscape. Many users
                  mount their phone in a fixed orientation on a wheelchair or a
                  stand, or simply prefer one way; locking excludes them unless a
                  specific orientation is truly essential (a piano app, a
                  cheque-scanning camera). On iOS this means not restricting{" "}
                  <code>supportedInterfaceOrientations</code> without cause; on
                  Android, avoid a hardcoded{" "}
                  <code>android:screenOrientation</code>.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  <strong className="text-slate-900 dark:text-white">
                    Reflow (1.4.10, AA).
                  </strong>{" "}
                  Content must work at a viewport 320 CSS pixels wide (equivalent
                  to a 1280px page zoomed to 400%) without the user having to
                  scroll in two directions to read a line. On mobile web that
                  means responsive layout and no fixed-width containers; in native
                  apps it means letting content wrap and grow when text gets
                  bigger, using Auto Layout / constraints rather than fixed
                  frames.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  <strong className="text-slate-900 dark:text-white">
                    Text scaling (1.4.4, AA).
                  </strong>{" "}
                  This one is easy to miss, because on the web
                  &ldquo;resize text&rdquo; means browser zoom, but on a phone it
                  means the{" "}
                  <strong className="text-slate-900 dark:text-white">
                    system-wide font-size setting
                  </strong>
                  : iOS Dynamic Type, which takes 17pt body text up to 53pt, and
                  Android font scale, which goes to 200% from Android 14. Hardcoded
                  point or pixel sizes ignore it entirely. Use the platform text
                  styles so type grows with the setting, and test your layouts at
                  the largest size, where reflow, clipping, and truncation problems
                  surface. On
                  mobile web, honoring this means{" "}
                  <strong className="text-slate-900 dark:text-white">
                    never
                  </strong>{" "}
                  setting <code>user-scalable=no</code> or{" "}
                  <code>maximum-scale=1</code> in the viewport tag (covered in
                  section 6).
                </p>
              </div>
            </GuideSection>

            {/* 4. Native iOS */}
            <GuideSection id="native-ios">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                4. Native iOS Accessibility (UIKit &amp; SwiftUI)
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  iOS exposes your UI to VoiceOver, Voice Control, and Switch
                  Control through the <code>UIAccessibility</code>{" "}API. The
                  properties that map onto WCAG&apos;s Name, Role, Value are{" "}
                  <code>accessibilityLabel</code> (name),{" "}
                  <code>accessibilityTraits</code> (role),{" "}
                  <code>accessibilityValue</code> (value), and the state carried
                  in the traits. Standard controls come wired up; custom views and
                  icon-only buttons are where you do the work.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  UIKit
                </h3>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`// An icon-only button with no visible text
let favoriteButton = UIButton(type: .system)
favoriteButton.setImage(UIImage(named: "heart"), for: .normal)

// UIButton already has the .button trait (the role). It still needs a name:
favoriteButton.accessibilityLabel = "Favorite"                 // name
favoriteButton.accessibilityHint  = "Adds this article to your favorites"  // optional

// A custom view acting as a button needs all of it:
customView.isAccessibilityElement = true
customView.accessibilityLabel = "Favorite"
customView.accessibilityTraits = .button

// Announce an async change VoiceOver would otherwise miss:
UIAccessibility.post(notification: .announcement,
                     argument: "Added to favorites")

// Decorative image: take it out of the accessibility tree
decorImageView.isAccessibilityElement = false

// Text must respect the user's Dynamic Type setting:
titleLabel.font = UIFont.preferredFont(forTextStyle: .headline)
titleLabel.adjustsFontForContentSizeCategory = true`}</code></pre>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  SwiftUI
                </h3>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  SwiftUI generates accessibility from your view tree, so controls
                  with a text label are named for free. You add modifiers to name
                  icon-only controls, group related views into a single swipe
                  stop, and hide decoration. System text styles scale with Dynamic
                  Type automatically.
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`Button(action: toggleFavorite) {
        Image(systemName: "heart")
        .frame(minWidth: 44, minHeight: 44)   // a full-size hit area
        .contentShape(Rectangle())
}
.accessibilityLabel("Favorite")          // name; the .isButton trait is automatic
.accessibilityHint("Adds this article to your favorites")

// Collapse a rating row into ONE element with one clear label.
// (.combine can also read out the symbol's built-in name.)
HStack {
    Image(systemName: "star.fill")
    Text("4.8")
    Text("(120 reviews)")
}
.accessibilityElement(children: .ignore)
.accessibilityLabel("Rated 4.8 out of 5, 120 reviews")

// Hide a purely decorative image:
Image("hero-pattern").accessibilityHidden(true)

// System text styles scale with Dynamic Type automatically:
Text("Order summary").font(.headline)`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Add a role trait when a custom view acts like a control:{" "}
                  <code>.accessibilityAddTraits(.isButton)</code>,{" "}
                  <code>.isHeader</code>, or <code>.isSelected</code>. For values
                  that change, keep <code>accessibilityValue</code>{" "}in sync so a
                  slider announces &ldquo;50 percent,&rdquo; not just its label.
                  When you scale custom dimensions with the font size, use{" "}
                  <code>@ScaledMetric</code> so padding and icons grow alongside
                  the text.
                </p>
              </div>
            </GuideSection>

            {/* 5. Native Android */}
            <GuideSection id="native-android">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                5. Native Android Accessibility (View &amp; Jetpack Compose)
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Android surfaces your UI to TalkBack, Switch Access, and Voice
                  Access through the accessibility node tree. In the classic View
                  system you annotate views with XML attributes and delegates; in
                  Jetpack Compose you describe semantics declaratively.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  View system
                </h3>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<!-- Icon-only control: give it a name and a 48dp target -->
<ImageButton
    android:id="@+id/favorite"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:src="@drawable/ic_heart"
    android:contentDescription="@string/favorite"
    android:minWidth="48dp"
    android:minHeight="48dp" />

<!-- Associate a visible label with its input -->
<TextView
    android:id="@+id/emailLabel"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:text="@string/email"
    android:labelFor="@+id/email" />
<EditText
    android:id="@+id/email"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:inputType="textEmailAddress"
    android:textSize="16sp" />   <!-- sp, not dp, so text scales -->

<!-- Decorative image: keep it out of the tree -->
<ImageView
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:src="@drawable/pattern"
    android:importantForAccessibility="no" />

<!-- A live region: TalkBack announces the text when it changes -->
<TextView
    android:id="@+id/status"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:accessibilityLiveRegion="polite" />`}</code></pre>
                </div>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`// Announce an async change to TalkBack by updating the live region
findViewById<TextView>(R.id.status).text =
    getString(R.string.added_to_favorites)

// Avoid announceForAccessibility(): deprecated since Android 16 (API 36)`}</code></pre>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Jetpack Compose
                </h3>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`// Icon-only button: label it; Material reserves a 48dp touch target
IconButton(onClick = ::toggleFavorite) {
    Icon(
        imageVector = Icons.Default.Favorite,
        contentDescription = "Favorite"   // null would mark it decorative
    )
}

// Merge a rating row into one node; TalkBack reads the texts together:
Row(
    modifier = Modifier.semantics(mergeDescendants = true) {}
) {
    Icon(Icons.Default.Star, contentDescription = null)
    Text("4.8")
    Text("(120 reviews)")
}

// A live region announces its own updates, no manual event needed:
Text(
    text = statusMessage,
    modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite }
)

// Text in sp scales with the OS font-size setting:
Text("Order summary", fontSize = 16.sp)`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Expose role and state through the semantics block (
                  <code>role = Role.Button</code>,{" "}
                  <code>stateDescription</code>, <code>selected</code>,{" "}
                  <code>toggleableState</code>) and use{" "}
                  <code>Modifier.clearAndSetSemantics</code>{" "}when you need to
                  replace a subtree&apos;s auto-generated description with a single
                  clean one. TalkBack, like VoiceOver, moves focus by swipe, so
                  reading order follows the semantics tree; check it matches the
                  visual order.
                </p>
              </div>
            </GuideSection>

            {/* 6. Mobile web */}
            <GuideSection id="mobile-web">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                6. Mobile Web Accessibility
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  On mobile web the accessibility tree is built for you: write
                  semantic HTML &mdash; real <code>&lt;button&gt;</code> and{" "}
                  <code>&lt;a href&gt;</code>, labeled inputs, headings, and{" "}
                  <Link href="/reference/aria" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    ARIA
                  </Link>{" "}
                  only where HTML falls short &mdash; and Safari with VoiceOver or
                  Chrome with TalkBack turns it into something a screen reader can
                  navigate. Everything in our{" "}
                  <Link href="/guides/keyboard-accessibility" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    keyboard accessibility
                  </Link>{" "}
                  and{" "}
                  <Link href="/guides/accessible-forms" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    accessible forms
                  </Link>{" "}
                  guides applies. The mobile-web-specific work is smaller and
                  concentrated:
                </p>
                <p className="text-muted-foreground leading-relaxed mb-2">
                  <strong className="text-slate-900 dark:text-white">
                    Check the viewport tag first.
                  </strong>{" "}
                  Disabling zoom to stop your layout from &ldquo;breaking&rdquo;
                  is an accessibility failure, because low-vision users rely on
                  pinch-zoom. Safari on iOS has ignored these settings since iOS
                  10, so a test on an iPhone will not show the problem. Chrome on
                  Android obeys them unless the user turns on Force enable zoom.
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`<!-- Correct: users can pinch-zoom -->
<meta name="viewport" content="width=device-width, initial-scale=1" />

<!-- Wrong: blocks zoom, fails WCAG 1.4.4 -->
<meta name="viewport"
      content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Beyond the viewport: give touch targets a real CSS hit area
                  (section 1); make layouts reflow at 320px so nothing needs
                  horizontal scrolling; and show focus with{" "}
                  <code>:focus-visible</code> so keyboard and switch users get a
                  clear indicator without it flashing on every tap.
                </p>
                <div tabIndex={0} className="not-prose rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-x-auto my-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  <pre className="p-4 text-sm text-slate-100"><code>{`.icon-button:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}`}</code></pre>
                </div>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Finally, watch <strong className="text-slate-900 dark:text-white">hover-only content</strong>{" "}
                  : there is no hover on touch, so tooltips and menus that
                  only appear on <code>:hover</code> are unreachable. Make them
                  open on tap/focus and stay dismissible, per{" "}
                  <Link href="/wcag/1-4-13" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                    1.4.13 Content on Hover or Focus
                  </Link>
                  . React Native and Flutter each have their own accessibility
                  APIs that mirror the native ones above (
                  <code>accessibilityLabel</code>/<code>accessibilityRole</code>{" "}
                  in React Native, <code>Semantics</code> widgets in Flutter);
                  the same Name/Role/Value discipline carries over.
                </p>
              </div>
            </GuideSection>

            {/* 7. Screen readers on mobile */}
            <GuideSection id="screen-readers-on-mobile">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                7. Screen Readers on Mobile: VoiceOver &amp; TalkBack
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Mobile screen readers work differently from desktop ones. There
                  is usually no mouse or keyboard. The user{" "}
                  <strong className="text-slate-900 dark:text-white">
                    explores by touch
                  </strong>{" "}
                  (drag a finger to hear whatever is under it) or{" "}
                  <strong className="text-slate-900 dark:text-white">
                    swipes linearly
                  </strong>{" "}
                  (flick right to the next element, left to the previous), and{" "}
                  <strong className="text-slate-900 dark:text-white">
                    double-taps anywhere
                  </strong>{" "}
                  to activate whatever is focused. Because the screen reader owns
                  single-finger swipes, any swipe gesture your UI needs must have
                  a button alternative. That is one more reason to meet 2.5.1, which
                  exists first for people who cannot make precise gestures.
                </p>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Both screen readers offer a rotor-style control for jumping by
                  headings, links, or form controls, which is exactly why
                  semantic structure matters: without real headings and labels
                  there is nothing to jump between. Test on both platforms, since
                  they expose different bugs.
                </p>
                <div className="grid gap-4 sm:grid-cols-2 not-prose my-4">
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-5 bg-white dark:bg-slate-950">
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                      VoiceOver (iOS)
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Enable with Settings &rarr; Accessibility &rarr; VoiceOver,
                      or triple-click the side button once VoiceOver is set as the
                      Accessibility Shortcut. Swipe to move, double-tap
                      to activate, use the Rotor (two-finger rotate) to change
                      navigation mode. Our{" "}
                      <Link href="/guides/voiceover-screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                        VoiceOver testing guide
                      </Link>{" "}
                      has the full gesture set for iOS and macOS.
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-5 bg-white dark:bg-slate-950">
                    <h3 className="font-semibold text-slate-900 dark:text-white mb-2">
                      TalkBack (Android)
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Enable with Settings &rarr; Accessibility &rarr; TalkBack,
                      or hold both volume keys if that shortcut is on. Swipe to move, double-tap to
                      activate, swipe up-then-down (or a three-finger swipe) to
                      change reading controls. Our{" "}
                      <Link href="/guides/talkback-screen-reader-testing" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                        TalkBack testing guide
                      </Link>{" "}
                      covers the gestures and the mobile-only criteria it exposes.
                    </p>
                  </div>
                </div>
              </div>
            </GuideSection>

            {/* 8. Testing */}
            <GuideSection id="testing">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                8. Testing Mobile Accessibility
              </h2>
              <div className="prose prose-slate dark:prose-invert max-w-none prose-code:before:content-none prose-code:after:content-none">
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Use a two-layer workflow: automated tools to catch the
                  mechanical failures fast, then a manual pass on a real device
                  for everything a tool cannot judge. Automated checks find
                  only part of what is wrong (our{" "}
                  <Link href="/research/accessibility-testing-tools-benchmark">
                    testing tools benchmark
                  </Link>{" "}
                  measures how much four web checkers found on one test page);
                  the manual pass finds the rest.
                </p>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Automated
                </h3>
                <ul className="text-muted-foreground leading-relaxed mb-4 list-disc pl-6 space-y-1">
                  <li>
                    <strong className="text-slate-900 dark:text-white">iOS:</strong>{" "}
                    Xcode&apos;s <strong className="text-slate-900 dark:text-white">Accessibility Inspector</strong>{" "}
                    (audit a running app for missing labels, small targets, and
                    contrast) and <code>XCTest</code> accessibility audits.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Android:</strong>{" "}
                    the <strong className="text-slate-900 dark:text-white">Accessibility Scanner</strong>{" "}
                    app and the Espresso <code>AccessibilityChecks</code>{" "}
                    integration in instrumented tests.
                  </li>
                  <li>
                    <strong className="text-slate-900 dark:text-white">Mobile web:</strong>{" "}
                    axe DevTools and Lighthouse against a mobile viewport &mdash;
                    or scan a live URL with our{" "}
                    <Link href="/tools/mobile-accessibility-checker" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                      mobile accessibility checker
                    </Link>
                    .
                  </li>
                </ul>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-6 mb-3">
                  Manual, on a real phone
                </h3>
                <ol className="text-muted-foreground leading-relaxed mb-4 list-decimal pl-6 space-y-1">
                  <li>
                    Turn on the screen reader (VoiceOver / TalkBack) and complete
                    each key task by swiping only &mdash; every control should
                    announce a clear name and role.
                  </li>
                  <li>
                    Crank the system font size to its maximum and confirm nothing
                    clips, truncates, or overlaps; scroll still reaches
                    everything.
                  </li>
                  <li>
                    Rotate the device &mdash; the layout should adapt, not lock or
                    break.
                  </li>
                  <li>
                    Try every gesture-driven action with a single tap; check for a
                    button alternative.
                  </li>
                  <li>
                    Tap near the edges of small controls to feel whether the hit
                    area is really 44pt / 48dp.
                  </li>
                </ol>
                <p className="text-muted-foreground leading-relaxed mb-4">
                  Emulators help for a first look, but the gesture feel, real
                  screen-reader focus order, and target ergonomics only show up on
                  hardware.
                </p>
              </div>
            </GuideSection>

            {/* Anti-patterns */}
            <GuideSection id="mistakes">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
                Common Mobile Mistakes &amp; How to Fix Them
              </h2>
              <div tabIndex={0} role="region" aria-label="Common mobile accessibility anti-patterns, why they fail, and the fix" className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                <table className="w-full text-sm text-left">
                  <caption className="sr-only">
                    Common mobile accessibility anti-patterns, why they fail, and
                    the fix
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
                          <code>{row.bad}</code>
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
                Mobile Accessibility Checklist
              </h2>
              <ol className="space-y-4 text-muted-foreground leading-relaxed list-decimal pl-6">
                <li>
                  <strong className="text-slate-900 dark:text-white">Names on everything.</strong>{" "}
                  Every control has a name via{" "}
                  <code>accessibilityLabel</code> /{" "}
                  <code>contentDescription</code> / <code>aria-label</code> or a
                  visible label; decorative images are hidden.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Roles &amp; state.</strong>{" "}
                  Buttons, headers, and selected/checked states are exposed
                  through traits, semantics, or ARIA &mdash; not conveyed by
                  visuals alone.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Touch targets.</strong>{" "}
                  At least 24&times;24 CSS px (WCAG floor); build to 44pt (iOS) /
                  48dp (Android) with real spacing.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Gestures.</strong>{" "}
                  No path-based gesture, multipoint gesture or drag is the only way to
                  do something; each has a single-tap alternative (2.5.1, 2.5.7).
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Cancellation &amp; motion.</strong>{" "}
                  Actions fire on the up-event, with a way to abort or undo; shake/tilt features have
                  a UI control and an off switch.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Orientation &amp; reflow.</strong>{" "}
                  Both orientations supported; content reflows at 320px with no
                  two-dimensional scrolling.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Text scaling.</strong>{" "}
                  Type uses Dynamic Type / sp units; on web the viewport allows
                  zoom (no <code>user-scalable=no</code>). Tested at the largest
                  size.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Focus &amp; reading order.</strong>{" "}
                  Screen-reader order matches visual order; keyboard/switch focus
                  is visible.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Announcements.</strong>{" "}
                  Async changes announce via{" "}
                  <code>UIAccessibility.post</code> on iOS, a live region on Android,
                  and <code>aria-live</code> on the web.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-white">Real-device pass.</strong>{" "}
                  Verified with VoiceOver <em>and</em> TalkBack plus the
                  Accessibility Inspector / Scanner, not just an emulator.
                </li>
              </ol>
              <p className="text-muted-foreground leading-relaxed mt-6">
                Scan a live mobile page with our{" "}
                <Link href="/tools/mobile-accessibility-checker" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  mobile accessibility checker
                </Link>{" "}
                and work through the full{" "}
                <Link href="/checklists/wcag-2-2" className="text-blue-600 dark:text-blue-400 underline underline-offset-2 hover:decoration-2">
                  WCAG 2.2 checklist
                </Link>
                .
              </p>
            </GuideSection>

            {/* CTA */}
            <GuideSection id="scan" wide>
              <div className="rounded-xl border-2 border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/20 p-6 sm:p-8 md:grid md:grid-cols-[minmax(0,1fr)_fit-content(45%)] md:items-center md:gap-x-10">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3 md:col-start-1">
                  Check Your Mobile Experience in Seconds
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6 max-w-2xl md:col-start-1 md:mb-0">
                  Run any live page through our free mobile accessibility checker
                  to flag touch-target, viewport, and responsive-layout problems
                  &mdash; then work through the native and manual checks above.
                </p>
                <div className="flex flex-wrap gap-3 md:col-start-2 md:row-span-2 md:row-start-1 md:flex-col md:items-stretch">
                  <Button asChild size="lg" className="gap-2">
                    <Link href="/tools/mobile-accessibility-checker">
                      Check a Page Now
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="gap-2">
                    <Link href="/guides/wcag-2-2-aa-requirements">
                      WCAG 2.2 AA Requirements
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
              content="mobile accessibility ios android mobile web native app touch target size 44pt 48dp pointer gestures 2.5.1 pointer cancellation 2.5.2 motion actuation 2.5.4 orientation 1.3.4 reflow 1.4.10 resize text 1.4.4 dynamic type font scale voiceover talkback swiftui uikit accessibilitylabel jetpack compose semantics contentdescription wcag2ict screen reader keyboard focus name role value 4.1.2 wcag 2.2 aa"
              title="Related Guides & Tools"
              maxItems={6}
              showDescriptions={true}
              excludeUrl="/guides/mobile-accessibility"
            />
          </GuideAfter>
        </article>
      </div>
    </>
  )
}
