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
import { Check, Palette, Eye, Layout, Layers, FileText } from "lucide-react"

const pageDescription =
  "Fixed-price accessible design reviews from $650 for product flows, responsive states, interaction patterns, and design systems before development."

export const metadata: Metadata = {
  title: "Accessible Design Reviews | Accessibility.build",
  description: pageDescription,
  keywords: ["accessible design review", "accessibility design audit", "Figma accessibility review", "design system accessibility"],
  alternates: { canonical: "/services/design-reviews" },
  openGraph: {
    type: "website",
    title: "Accessible Design Reviews",
    description: pageDescription,
    url: "/services/design-reviews",
    images: [
      {
        url: "/api/og?title=Accessible%20Design%20Reviews&section=Services",
        width: 1200,
        height: 630,
        alt: "Accessible Design Reviews",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Accessible Design Reviews",
    description: pageDescription,
    images: ["/api/og?title=Accessible%20Design%20Reviews&section=Services"],
  },
}

const reviewProcess = [
  {
    title: "Design Collection",
    description: "I gather your designs, wireframes, or prototypes for review.",
    icon: Layout,
  },
  {
    title: "Accessibility Evaluation",
    description: "I analyze the designs against WCAG criteria and accessibility best practices.",
    icon: Eye,
  },
  {
    title: "Pattern Analysis",
    description: "I identify recurring patterns and systemic accessibility considerations.",
    icon: Layers,
  },
  {
    title: "Detailed Reporting",
    description: "I provide detailed feedback with specific recommendations.",
    icon: FileText,
  },
  {
    title: "Collaborative Review",
    description: "I walk through the findings with your team and answer questions about implementation.",
    icon: Palette,
  },
]

const faqs = [
  {
    question: "At what stage should we request a design review?",
    answer:
      "The earlier, the better. I recommend a review during the wireframing or early design phase, when changes are easier and cheaper to make. I can review designs at any stage, though, including finished designs before development begins.",
  },
  {
    question: "What design formats do you accept for review?",
    answer:
      "Most common design formats work, including Figma, Sketch, Adobe XD, InVision, or even PDFs and images. Formats that let me inspect elements and measurements are preferred, but I can adapt to your workflow.",
  },
  {
    question: "How long does a design review take?",
    answer:
      "The Feature Review takes 3-5 business days, the Product Flow Review takes 1-2 weeks, and the Design System Review takes 2-3 weeks. Expedited delivery shortens the agreed window by approximately one-third for a 25% surcharge.",
  },
  {
    question: "Will you provide specific solutions or just identify problems?",
    answer:
      "Both. For each accessibility issue identified, I include specific recommendations for how to address it while maintaining your design intent, often with examples or alternative approaches.",
  },
  {
    question: "Do you review mobile app designs?",
    answer:
      "Yes. I review designs for all platforms, including mobile apps (iOS and Android), web applications, desktop software, and kiosks, applying both WCAG principles and platform-specific accessibility guidelines.",
  },
  {
    question: "How do design reviews differ from accessibility audits?",
    answer:
      "Design reviews focus on pre-implementation designs and patterns, helping you prevent accessibility issues before development. Audits evaluate existing, implemented products to identify issues that need remediation. Design reviews are preventative, while audits are evaluative.",
  },
]

export default function DesignReviewsPage() {
  return (
    <div className="container-wide py-12">
      <ServiceStructuredData
        name="Accessible Design Reviews"
        description={pageDescription}
        serviceType="Accessible Design Review"
        url="https://accessibility.build/services/design-reviews"
        areaServed={["Worldwide"]}
        offers={toStructuredOffers(servicePricing.designReviews)}
        serviceOutput="Annotated design accessibility findings, prioritized recommendations, and implementation-ready pattern guidance"
      />
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Services", url: "https://accessibility.build/services" },
          { name: "Accessible Design Reviews", url: "https://accessibility.build/services/design-reviews" },
        ]}
      />
      <ServiceHero
        title="Accessible Design Reviews"
        description="Evaluation of your designs against WCAG before development, so accessibility issues are caught while they are still cheap to fix."
        cta="Request Review"
        ctaLink="/contact?service=design-review"
        icon={Palette}
        gradientFrom="rgba(59, 130, 246, 0.8)"
        gradientTo="rgba(79, 70, 229, 0.8)"
        startingPrice={servicePricing.designReviews.tiers[0].price}
        delivery={servicePricing.designReviews.tiers[0].timeline}
      />

      <section className="py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-6">Who Needs Design Reviews?</h2>
            <div className="space-y-4">
              <p className="text-lg">
                My accessible design review services are ideal for organizations that want to build accessibility in from
                the earliest stages of product development. They're particularly valuable for:
              </p>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Design teams</strong> creating new products or features
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Organizations developing design systems</strong> that need to be accessible
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Product teams</strong> wanting to prevent accessibility issues before development
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Companies rebranding or redesigning</strong> existing products
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Organizations with accessibility requirements</strong> needing expert guidance
                  </span>
                </li>
              </ul>
            </div>
          </div>
          <div className="bg-muted/30 p-8 rounded-2xl border border-border">
            <h3 className="text-2xl font-bold mb-4">Benefits of Design Reviews</h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Palette className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Prevent Issues Early</h4>
                  <p className="text-muted-foreground">
                    Identify and address accessibility issues before development, saving time and resources.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Eye className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Maintain Design Intent</h4>
                  <p className="text-muted-foreground">
                    Get recommendations that preserve your visual design while ensuring accessibility.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Layout className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Build Accessible Patterns</h4>
                  <p className="text-muted-foreground">
                    Develop reusable, accessible design patterns for consistent implementation.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Layers className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Enhance Design Knowledge</h4>
                  <p className="text-muted-foreground">
                    Learn accessibility principles that improve your team's design capabilities.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/30 rounded-3xl px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">My Design Review Process</h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Every review follows the same structured process, from design collection to a collaborative walkthrough.
          </p>
        </div>
        <ProcessSteps steps={reviewProcess} />
      </section>

      <ServiceProof />

      <ServicePricing pricing={servicePricing.designReviews} />

      <FAQSection faqs={faqs} />

      <section className="py-16">
        <div className="bg-primary/5 rounded-3xl p-8 md:p-12 border border-primary/20 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Make Accessibility Part of Your Design Process?</h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto mb-8">
            Share the designs or the flow you want reviewed, and I will confirm scope and a fixed price before work
            begins.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/contact?service=design-review">Request Review</Link>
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
