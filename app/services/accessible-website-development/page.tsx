import Link from "next/link"
import type { Metadata } from "next"
import { ServiceHero } from "@/components/services/service-hero"
import { ProcessSteps } from "@/components/services/process-steps"
import { FAQSection } from "@/components/services/faq-section"
import { ServicePricing } from "@/components/services/service-pricing"
import { ServiceProof } from "@/components/services/service-proof"
import { ServiceStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { Button } from "@/components/ui/button"
import { servicePricing, toStructuredOffers } from "@/lib/service-pricing"
import { WCAG_VERSION_SUMMARY_SENTENCE } from "@/lib/data/wcag-version-by-law"
import {
  Check,
  X,
  LayoutTemplate,
  PenTool,
  Code,
  Keyboard,
  Rocket,
  MousePointerClick,
  ListFilter,
  CalendarCheck,
  BarChart3,
  FormInput,
  PanelsTopLeft,
} from "lucide-react"

const pricing = servicePricing.websiteDevelopment
const path = "/services/accessible-website-development"

const pageDescription =
  "Interactive websites and web apps designed, built and tested to WCAG 2.2 AA from day one, from $4,500. Keyboard, screen reader and mobile tested before launch."

export const metadata: Metadata = {
  title: "Accessible Website Development | Accessibility.build",
  description: pageDescription,
  keywords: [
    "accessible website development",
    "accessible web design agency",
    "build accessible website",
    "wcag compliant website development",
    "accessible web app development",
    "ada compliant website design",
  ],
  alternates: { canonical: path },
  openGraph: {
    type: "website",
    title: "Accessible Website Development",
    description: pageDescription,
    url: path,
    images: [
      {
        url: "/api/og?title=Accessible%20Website%20Development&section=Services",
        width: 1200,
        height: 630,
        alt: "Accessible Website Development",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Accessible Website Development",
    description: pageDescription,
    images: ["/api/og?title=Accessible%20Website%20Development&section=Services"],
  },
}

const buildProcess = [
  {
    title: "Scope and Plan",
    description:
      "We agree the pages, features and audiences, and write accessibility into the acceptance criteria for each one.",
    icon: LayoutTemplate,
  },
  {
    title: "Accessible Design",
    description:
      "Designs are checked for contrast, focus states, target sizes, reading order and error states before any code is written.",
    icon: PenTool,
  },
  {
    title: "Build",
    description:
      "Semantic HTML first, ARIA only where it is needed, with keyboard, focus and announcement behaviour specified for every component.",
    icon: Code,
  },
  {
    title: "Test with Assistive Technology",
    description:
      "Every template and feature is tested by hand with a keyboard, screen readers, zoom, reflow and text spacing, plus automated checks.",
    icon: Keyboard,
  },
  {
    title: "Launch and Hand Over",
    description:
      "You get the site, an accessibility statement, component documentation and training so it stays accessible as content changes.",
    icon: Rocket,
  },
]

const interactiveFeatures = [
  {
    icon: ListFilter,
    title: "Search, filters and sorting",
    detail: "Result counts announced politely, filters that work by keyboard, and focus that never gets lost after an update.",
  },
  {
    icon: FormInput,
    title: "Multi-step forms",
    detail: "Visible labels, errors linked to their fields, a clear summary, and no time limits that lock people out.",
  },
  {
    icon: CalendarCheck,
    title: "Booking and date pickers",
    detail: "Dates you can type or choose, grids that follow the ARIA pattern, and confirmations that screen readers hear.",
  },
  {
    icon: PanelsTopLeft,
    title: "Menus, dialogs and tabs",
    detail: "Focus moves into a dialog and back out again, Escape closes it, and menus work with arrow keys as expected.",
  },
  {
    icon: BarChart3,
    title: "Charts and dashboards",
    detail: "A data table or text summary behind every chart, colour that is never the only signal, and keyboard-reachable tooltips.",
  },
  {
    icon: MousePointerClick,
    title: "Animation and drag and drop",
    detail: "Motion that respects reduced-motion settings, and a single-pointer or keyboard alternative for every drag.",
  },
]

const comparison = [
  {
    usual: "Accessibility is checked after launch, and fixes compete with new features for time.",
    ours: "Accessibility is an acceptance criterion for every page and feature before it ships.",
  },
  {
    usual: "Custom components are copied from a library and assumed to be accessible.",
    ours: "Every component is tested with a keyboard and at least two screen readers.",
  },
  {
    usual: "An automated scan score is treated as proof of compliance.",
    ours: "Automated checks run in the pipeline, and a person tests every template by hand.",
  },
  {
    usual: "Overlay widgets are added to cover the gaps.",
    ours: "No overlays. The code itself is accessible, so nothing needs covering.",
  },
]

const faqs = [
  {
    question: "Is an accessible website more expensive to build?",
    answer:
      "Building it in from the start costs far less than fixing it later. Most of the work is choosing the right HTML, writing clear content and testing properly, which a good build should include anyway. Retrofitting the same site after launch usually means redesigning components and re-testing everything.",
  },
  {
    question: "Can an accessible website still be interactive and modern?",
    answer:
      "Yes. Animation, custom components, dashboards and rich interactions can all be accessible. The difference is that each one is designed with keyboard, screen reader and reduced-motion behaviour from the start, rather than leaving those users with a broken experience.",
  },
  {
    question: "Which standard do you build to?",
    answer:
      `WCAG 2.2 Level AA, the current W3C Recommendation. Content that conforms to 2.2 also conforms to 2.1 and 2.0, which matters because the laws name different versions. ${WCAG_VERSION_SUMMARY_SENTENCE} We can also build to the specific standard your market or contract names.`,
  },
  {
    question: "Will the site be guaranteed compliant forever?",
    answer:
      "The site is tested to WCAG 2.2 AA at launch, and we document what was tested. Accessibility can change as new content, pages and third-party tools are added, so we train your editors and offer an optional monthly care plan to keep it that way.",
  },
  {
    question: "Which technologies do you build with?",
    answer:
      "Usually React and Next.js with a headless CMS, or WordPress when your team already uses it. The choice is agreed at scoping based on who will maintain the site after launch.",
  },
  {
    question: "Can you rebuild our existing site?",
    answer:
      "Yes. We can start from an audit of your current site so the rebuild fixes known problems, keeps the content and URLs that matter for search, and does not repeat the same issues in the new design.",
  },
]

export default function AccessibleWebsiteDevelopmentPage() {
  return (
    <div className="container-wide py-12">
      <ServiceStructuredData
        name="Accessible Website Development"
        description={pageDescription}
        serviceType="Accessible Web Development"
        url={`https://accessibility.build${path}`}
        areaServed={["Worldwide"]}
        offers={toStructuredOffers(pricing)}
        serviceOutput="A website or web application designed, built and tested to WCAG 2.2 AA, with an accessibility statement and handover documentation"
      />
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Services", url: "https://accessibility.build/services" },
          { name: "Accessible Website Development", url: `https://accessibility.build${path}` },
        ]}
      />
      <ServiceHero
        title="Accessible Website Development"
        description="Fully interactive websites and web apps, designed, built and tested so they work for everyone: keyboard users, screen reader users, people who zoom, and people on any device."
        cta="Plan Your Build"
        ctaLink="/contact?service=website-development"
        icon={LayoutTemplate}
        gradientFrom="rgba(37, 99, 235, 0.8)"
        gradientTo="rgba(14, 165, 233, 0.8)"
        startingPrice={pricing.tiers[0].price}
        delivery={pricing.tiers[0].timeline}
      />

      <section className="py-16">
        <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
          <div>
            <h2 className="mb-6 text-3xl font-bold">Built Accessible, Not Fixed Later</h2>
            <div className="space-y-4">
              <p className="text-lg">
                Most websites are built first and checked for accessibility afterwards, when every problem is expensive
                to fix. We design and code with accessibility from the first wireframe, then test with the assistive
                technology your visitors actually use. This service suits:
              </p>
              <ul className="space-y-3">
                {[
                  ["Organisations replacing an old site", "that want the new one to meet WCAG 2.2 AA at launch"],
                  ["Start-ups and product teams", "launching a web app that must pass enterprise or public-sector procurement"],
                  ["Public bodies and education", "with legal deadlines under ADA Title II, the EAA or AODA"],
                  ["Businesses after an audit or complaint", "where a rebuild is cheaper than patching the current site"],
                ].map(([who, why]) => (
                  <li key={who} className="flex items-start">
                    <Check className="mr-2 mt-1 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <strong>{who}</strong> {why}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="rounded-2xl border border-border bg-muted/30 p-8">
            <h3 className="mb-4 text-2xl font-bold">The Difference in Practice</h3>
            <ul className="space-y-5">
              {comparison.map((row) => (
                <li key={row.ours} className="space-y-2">
                  <p className="flex items-start text-muted-foreground">
                    <X className="mr-2 mt-1 h-4 w-4 flex-shrink-0" aria-hidden="true" />
                    <span>
                      <span className="sr-only">Usual approach: </span>
                      {row.usual}
                    </span>
                  </p>
                  <p className="flex items-start font-medium">
                    <Check className="mr-2 mt-1 h-4 w-4 flex-shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="sr-only">Our approach: </span>
                      {row.ours}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16" aria-labelledby="interactive-features">
        <div className="mb-12 text-center">
          <h2 id="interactive-features" className="mb-4 text-3xl font-bold">
            Interactive Features, Done Properly
          </h2>
          <p className="mx-auto max-w-3xl text-lg text-muted-foreground">
            Interactive components are where most accessibility failures live. These are the ones we build most often,
            and what &ldquo;accessible&rdquo; means for each.
          </p>
        </div>
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {interactiveFeatures.map((feature) => (
            <li key={feature.title} className="rounded-2xl border border-border bg-background p-6">
              <div className="mb-4 inline-flex rounded-full bg-primary/10 p-2">
                <feature.icon className="h-5 w-5 text-primary" aria-hidden="true" />
              </div>
              <h3 className="mb-2 text-lg font-semibold">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.detail}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center text-muted-foreground">
          See the approach working in the{" "}
          <Link href="/recipes" className="font-medium text-primary underline underline-offset-4">
            Accessibility Recipes
          </Link>
          , live interactive components you can test with your own keyboard and screen reader.
        </p>
      </section>

      <section className="rounded-3xl bg-muted/30 px-8 py-16">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold">How a Build Works</h2>
          <p className="mx-auto max-w-3xl text-lg text-muted-foreground">
            Accessibility is checked at every stage, so nothing reaches launch untested.
          </p>
        </div>
        <ProcessSteps steps={buildProcess} />
      </section>

      <ServiceProof />

      <ServicePricing pricing={pricing} />

      <FAQSection faqs={faqs} />

      <section className="py-16">
        <div className="rounded-3xl border border-primary/20 bg-primary/5 p-8 text-center md:p-12">
          <h2 className="mb-4 text-3xl font-bold">Ready to Build Something Everyone Can Use?</h2>
          <p className="mx-auto mb-8 max-w-3xl text-lg text-muted-foreground">
            Tell us what the site needs to do and who it is for. We will reply with a scope, a fixed price and a
            timeline before any work begins.
          </p>
          <div className="flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/contact?service=website-development">Plan Your Build</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <Link href="/services">Explore Other Services</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
