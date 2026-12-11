import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { Check, ArrowRight, FileText, Users, Code, Palette, TestTube, ClipboardCheck, FileStack, LayoutTemplate } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { IconShell } from "@/components/ui/icon-shell"
import { ServiceStructuredData } from "@/components/seo/structured-data"
import { formatServicePrice, pdfPricing, servicePricing, serviceStartingPrices } from "@/lib/service-pricing"
import { clampDescription } from "@/lib/metadata"

const pageDescription =
  "Fixed-price accessibility audits, accessible website builds, remediation, design reviews, training, disabled user testing, and compliance documentation with published scope and delivery."

export const metadata = {
  title: "Accessibility Services | Accessibility.build",
  description: clampDescription(pageDescription),
  keywords: [
    "accessibility services pricing",
    "WCAG consulting",
    "accessibility audit services",
    "accessibility remediation",
    "VPAT services",
  ],
  alternates: { canonical: "/services" },
  openGraph: {
    type: "website",
    title: "Accessibility Services",
    description: pageDescription,
    url: "/services",
    images: [
      {
        url: "/api/og?title=Accessibility%20Services&section=Services",
        width: 1200,
        height: 630,
        alt: "Accessibility Services",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Accessibility Services",
    description: pageDescription,
    images: ["/api/og?title=Accessibility%20Services&section=Services"],
  },
}

const regulationPackages = [
  {
    market: "India",
    title: "SEBI IAAP Accessibility Audit",
    summary: "For brokers, AMCs, RTAs and advisers, with usability testing by persons with disabilities.",
    href: "/services/sebi-accessibility-audit",
    pricing: servicePricing.sebiAudit,
  },
  {
    market: "European Union",
    title: "EAA Audit for Shopify Stores",
    summary: "Theme, apps and content tested against EN 301 549, with an accessibility statement.",
    href: "/services/eaa-shopify-audit",
    pricing: servicePricing.eaaShopify,
  },
  {
    market: "Ontario, Canada",
    title: "AODA Website Compliance",
    summary: "WCAG 2.0 AA audit plus the evidence behind your 2026 compliance report.",
    href: "/services/aoda-compliance",
    pricing: servicePricing.aoda,
  },
]

const services = [
  {
    title: "Accessibility Audits",
    description: "Comprehensive evaluation of your website or application",
    startingPrice: serviceStartingPrices.audits,
    delivery: "7-10 business days",
    icon: FileText,
    color: "from-blue-500 to-indigo-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/30",
    borderColor: "border-blue-200 dark:border-blue-800",
    features: [
      "WCAG 2.2 compliance assessment",
      "Detailed issue reporting",
      "Prioritized remediation plan",
      "Executive summary for stakeholders",
    ],
    cta: "Discuss Scope",
    link: "/contact?service=audit",
    detailLink: "/services/accessibility-audits",
  },
  {
    title: "Accessible Website Development",
    description: "Interactive websites and web apps built accessible from day one",
    startingPrice: serviceStartingPrices.websiteDevelopment,
    delivery: servicePricing.websiteDevelopment.tiers[0].timeline,
    icon: LayoutTemplate,
    color: "from-blue-600 to-sky-500",
    bgColor: "bg-sky-50 dark:bg-sky-950/30",
    borderColor: "border-sky-200 dark:border-sky-800",
    features: [
      "Accessible design before any code",
      "Custom interactive components that work by keyboard",
      "Screen reader and mobile testing before launch",
      "Accessibility statement and team handover",
    ],
    cta: "Plan Your Build",
    link: "/contact?service=website-development",
    detailLink: "/services/accessible-website-development",
  },
  {
    title: "Accessibility Training",
    description: "Empower your team with accessibility knowledge",
    startingPrice: serviceStartingPrices.training,
    delivery: "90-minute session",
    icon: Users,
    color: "from-emerald-500 to-teal-600",
    bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
    borderColor: "border-emerald-200 dark:border-emerald-800",
    features: [
      "Customized workshops",
      "Role-specific training (design, development, content)",
      "Hands-on exercises",
      "Ongoing support and resources",
    ],
    cta: "Discuss Training",
    link: "/contact?service=training",
    detailLink: "/services/accessibility-training",
  },
  {
    title: "Remediation Support",
    description: "Hands-on help fixing accessibility issues",
    startingPrice: serviceStartingPrices.remediation,
    delivery: "1-2 weeks",
    icon: Code,
    color: "from-amber-500 to-orange-600",
    bgColor: "bg-amber-50 dark:bg-amber-950/30",
    borderColor: "border-amber-200 dark:border-amber-800",
    features: ["Code-level fixes", "Design pattern recommendations", "Content remediation", "Validation testing"],
    cta: "Discuss Remediation",
    link: "/contact?service=remediation",
    detailLink: "/services/remediation-support",
  },
  {
    // Billed per page rather than per project, so this entry overrides the
    // card's default "Packages from" wording.
    title: "PDF Accessibility Remediation",
    description: "Tagged, PDF/UA-conformant documents priced per page",
    startingPrice: pdfPricing.tiers[0].pricePerPage,
    priceLabel: "From",
    priceSuffix: "per page",
    delivery: pdfPricing.tiers[0].turnaround,
    icon: FileStack,
    color: "from-red-500 to-orange-600",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-200 dark:border-red-800",
    features: [
      "Full tag tree and reading order",
      "Table headers, forms, and figure descriptions",
      "OCR for scanned pages",
      "PDF/UA and WCAG 2.2 AA conformance check",
    ],
    cta: "Send Documents",
    link: "/contact?service=pdf-remediation",
    detailLink: "/services/pdf-remediation",
  },
  {
    title: "Accessible Design Reviews",
    description: "Ensure accessibility from the start",
    startingPrice: serviceStartingPrices.designReviews,
    delivery: "3-5 business days",
    icon: Palette,
    color: "from-purple-500 to-violet-600",
    bgColor: "bg-purple-50 dark:bg-purple-950/30",
    borderColor: "border-purple-200 dark:border-purple-800",
    features: [
      "Design system evaluation",
      "Wireframe and mockup reviews",
      "Color contrast analysis",
      "Interaction pattern recommendations",
    ],
    cta: "Discuss a Review",
    link: "/contact?service=design-review",
    detailLink: "/services/design-reviews",
  },
  {
    title: "User Testing",
    description: "Real-world validation with diverse users",
    startingPrice: serviceStartingPrices.userTesting,
    delivery: "2-3 weeks",
    icon: TestTube,
    color: "from-rose-500 to-pink-600",
    bgColor: "bg-rose-50 dark:bg-rose-950/30",
    borderColor: "border-rose-200 dark:border-rose-800",
    features: [
      "Testing with assistive technology users",
      "Diverse participant recruitment",
      "Detailed findings report",
      "Actionable recommendations",
    ],
    cta: "Discuss Testing",
    link: "/contact?service=user-testing",
    detailLink: "/services/user-testing",
  },
  {
    title: "Compliance Documentation",
    description: "Support for legal and regulatory requirements",
    startingPrice: serviceStartingPrices.documentation,
    delivery: "5 business days",
    icon: ClipboardCheck,
    color: "from-cyan-500 to-sky-600",
    bgColor: "bg-cyan-50 dark:bg-cyan-950/30",
    borderColor: "border-cyan-200 dark:border-cyan-800",
    features: ["Accessibility statements", "VPAT creation", "Conformance documentation", "Remediation roadmaps"],
    cta: "Discuss Documentation",
    link: "/contact?service=documentation",
    detailLink: "/services/compliance-documentation",
  },
]

export default function ServicesPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Services Hub", url: "https://accessibility.build/services" }]} />
    <div className="container-wide py-12 px-4 sm:px-6">
      <ServiceStructuredData
        name="Accessibility Services"
        description={pageDescription}
        serviceType="Digital Accessibility Consulting"
        url="https://accessibility.build/services"
        areaServed={["Worldwide"]}
        /*
          Every starting price visible on this page was absent from the
          structured data, so machines had no confirmation of what is sold at
          what price. Derived from the same `services` array the cards render, so
          the schema cannot drift from the visible copy. The unit is appended to
          the description for per-page services, since a bare price of 3 would
          otherwise read as the cost of the whole engagement.
        */
        offers={services.map((service) => ({
          name: service.title,
          description: service.priceSuffix
            ? `${service.description}. Priced ${service.priceSuffix}, from $${service.startingPrice} ${service.priceSuffix}.`
            : service.description,
          price: service.startingPrice,
          priceFrom: true,
          ...(service.priceSuffix ? { unitText: service.priceSuffix.replace(/^per\s+/, "") } : {}),
          priceCurrency: "USD",
          availability: "https://schema.org/InStock",
        }))}
        serviceOutput="Scoped accessibility audit, remediation, design review, training, user research, or compliance documentation engagement"
      />
      <div className="max-w-3xl mx-auto text-center mb-16">
        <p className="mb-3 text-sm font-semibold uppercase text-primary">Founder-led professional services</p>
        <h1 className="text-4xl font-bold mb-4">Accessibility services with defined scope</h1>
        <p className="text-xl text-muted-foreground">
          Fixed-scope services with published prices, delivery windows, and concrete deliverables for every engagement.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full">
            <Link href="/contact">Scope a project</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/services/accessibility-audits">See audit packages</Link>
          </Button>
        </div>
      </div>

      <section className="mb-16 grid gap-6 border-y py-8 md:grid-cols-4" aria-label="Service evidence">
        {[
          { label: "Named practitioner", value: "Khushwant Parihar", href: "/authors/khushwant-parihar" },
          { label: "Delivery process", value: "Published methodology", href: "/methodology" },
          { label: "Report quality", value: "Inspect a sample", href: "/sample-audit-report" },
          { label: "Buyer review", value: "Procurement centre", href: "/procurement" },
        ].map((item) => (
          <Link key={item.href} href={item.href} className="border-t pt-4 md:border-t-0 md:border-l md:pl-5 first:md:border-l-0 first:md:pl-0">
            <p className="text-sm text-muted-foreground">{item.label}</p>
            <p className="mt-1 font-semibold text-primary">{item.value}</p>
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
        {services.map((service, index) => {
          const IconComponent = service.icon
          return (
            <div
              key={index}
              className={cn(
                "group relative overflow-hidden rounded-lg border bg-background shadow-sm transition-shadow duration-200 hover:shadow-md",
                service.borderColor,
              )}
            >
              <div className={cn("h-24 relative", service.bgColor)}>
                <div className="absolute inset-0 opacity-20 bg-grid-pattern-light dark:bg-grid-pattern-dark" />
                <div className="absolute -bottom-10 right-8">
                  <IconShell
                    icon={IconComponent}
                    size="xl"
                    tone="hero"
                    className={cn("rounded-full", `bg-gradient-to-br ${service.color}`)}
                  />
                </div>
              </div>

              <div className="p-6 pt-12 relative">
                <h2 className="mb-2 text-2xl font-bold">{service.title}</h2>
                <p className="text-muted-foreground">{service.description}</p>
                <div className="my-5 grid grid-cols-2 gap-4 border-y py-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">{service.priceLabel ?? "Packages from"}</p>
                    <p className="mt-1 text-xl font-bold">
                      {new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: "USD",
                        maximumFractionDigits: 0,
                      }).format(service.startingPrice)}
                      {service.priceSuffix ? (
                        <span className="ml-1 text-sm font-normal text-muted-foreground">
                          {service.priceSuffix}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Initial delivery</p>
                    <p className="mt-1 font-semibold">{service.delivery}</p>
                  </div>
                </div>

                <ul className="space-y-2 mb-6">
                  {service.features.map((feature, i) => (
                    <li key={i} className="flex items-start">
                      <Check className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-col sm:flex-row gap-3">
                  <Button asChild className="rounded-full flex-1">
                    <Link href={service.detailLink} className="flex items-center justify-center">
                      View Packages
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>

                  <Button asChild variant="outline" className="rounded-full flex-1">
                    <Link
                      href={service.link}
                      className="flex items-center justify-center"
                      aria-label={`${service.cta} for ${service.title}`}
                    >
                      {service.cta}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <section className="mb-16" aria-labelledby="regulation-packages-heading">
        <h2 id="regulation-packages-heading" className="text-2xl font-bold mb-2">
          Packages for a specific regulation
        </h2>
        <p className="text-muted-foreground mb-6 max-w-3xl">
          Audits scoped to what one regulator asks for, priced in that market&apos;s currency.
        </p>
        <ul className="grid gap-4 md:grid-cols-3">
          {regulationPackages.map((item) => (
            <li key={item.href} className="rounded-lg border bg-background p-6 shadow-sm">
              <p className="text-sm font-semibold text-primary">{item.market}</p>
              <h3 className="mt-1 text-lg font-bold">
                <Link href={item.href} className="hover:underline underline-offset-2">
                  {item.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.summary}</p>
              <p className="mt-4 text-sm">
                From <strong>{formatServicePrice(item.pricing.tiers[0].price, item.pricing.currency)}</strong>
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mx-auto max-w-4xl rounded-lg border border-primary/20 bg-primary/5 p-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold mb-2">Need More Than a Standard Package?</h2>
          <p className="text-muted-foreground">
            Send me the pages, flows, participants, or deliverables you need. I will price additional scope from the
            published units on each service page and confirm the project total before kickoff.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button asChild size="lg" variant="default" className="rounded-full">
            <Link href="/contact">Get in touch</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="rounded-full">
            <Link href="/about">Learn About Our Approach</Link>
          </Button>
        </div>
      </div>
    </div>
    </>
  )
}
