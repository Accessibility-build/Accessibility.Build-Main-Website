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
import { Check, Code, FileText, Wrench, RefreshCw, MessageSquare } from "lucide-react"

const pageDescription =
  "Fixed-price accessibility remediation from $1,250, with scoped code fixes, engineering guidance, assistive technology validation, and handoff."

export const metadata: Metadata = {
  title: "Remediation Support | Accessibility.build",
  description: pageDescription,
  keywords: ["accessibility remediation services", "WCAG remediation cost", "accessibility code fixes", "audit remediation"],
  alternates: { canonical: "/services/remediation-support" },
  openGraph: {
    type: "website",
    title: "Remediation Support",
    description: pageDescription,
    url: "/services/remediation-support",
    images: [
      {
        url: "/api/og?title=Remediation%20Support&section=Services",
        width: 1200,
        height: 630,
        alt: "Remediation Support",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Remediation Support",
    description: pageDescription,
    images: ["/api/og?title=Remediation%20Support&section=Services"],
  },
}

const remediationProcess = [
  {
    title: "Issue Assessment",
    description: "I review your audit results or run a quick assessment to understand the issues.",
    icon: FileText,
  },
  {
    title: "Remediation Planning",
    description: "I draw up a prioritized plan so the highest-impact issues are addressed first.",
    icon: Code,
  },
  {
    title: "Implementation",
    description: "I implement the fixes, or provide detailed guidance for your team to implement them.",
    icon: Wrench,
  },
  {
    title: "Validation Testing",
    description: "I verify that the implemented fixes resolve the accessibility issues, by hand and with assistive technology.",
    icon: RefreshCw,
  },
  {
    title: "Knowledge Transfer",
    description: "I document what changed and why, so your team can avoid the same issues in future work.",
    icon: MessageSquare,
  },
]

const faqs = [
  {
    question: "Do I need an audit before remediation services?",
    answer:
      "While an audit provides a comprehensive list of issues to address, it's not strictly required. I can run a quick assessment to identify key issues if you haven't had a formal audit. For complex sites or applications, I recommend starting with an audit for the most thorough results.",
  },
  {
    question: "How quickly can you fix accessibility issues?",
    answer:
      "Guided Remediation takes 1-2 weeks, an Implementation Sprint takes 2-4 weeks, and Release Remediation takes 4-8 weeks. The exact included findings are confirmed before kickoff so delivery and acceptance criteria remain clear.",
  },
  {
    question: "Will remediation affect our site's design or functionality?",
    answer:
      "The goal is to maintain your design intent and functionality while making it accessible. In most cases, accessibility improvements are invisible to most users. When visual changes are necessary, I work closely with you so they align with your brand and user experience goals.",
  },
  {
    question: "Can you work with our development team?",
    answer:
      "Yes. I work directly with in-house development teams: guidance, code examples, and implementation review, or I can handle the implementation entirely, depending on your preference and team capacity.",
  },
  {
    question: "What types of issues can you remediate?",
    answer:
      "All types of accessibility issues, including keyboard navigation, screen reader compatibility, color contrast, form accessibility, dynamic content, and multimedia accessibility. I work in HTML, CSS, JavaScript, React, Angular, Vue, and other common frameworks.",
  },
  {
    question: "How do you ensure the fixes actually work?",
    answer:
      "I validate every fix after implementation, using automated tools and manual testing with assistive technologies, to confirm the remediation resolves the issue without introducing new problems.",
  },
]

export default function RemediationSupportPage() {
  return (
    <div className="container-wide py-12">
      <ServiceStructuredData
        name="Remediation Support"
        description={pageDescription}
        serviceType="Accessibility Remediation"
        url="https://accessibility.build/services/remediation-support"
        areaServed={["Worldwide"]}
        offers={toStructuredOffers(servicePricing.remediation)}
        serviceOutput="Implemented or guided accessibility fixes with validation evidence and engineering handoff"
      />
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Services", url: "https://accessibility.build/services" },
          { name: "Remediation Support", url: "https://accessibility.build/services/remediation-support" },
        ]}
      />
      <ServiceHero
        title="Remediation Support"
        description="Hands-on help fixing accessibility issues in your digital products, from code-level fixes to content remediation."
        cta="Get Support"
        ctaLink="/contact?service=remediation"
        icon={Code}
        gradientFrom="rgba(168, 85, 247, 0.8)"
        gradientTo="rgba(124, 58, 237, 0.8)"
        startingPrice={servicePricing.remediation.tiers[0].price}
        delivery={servicePricing.remediation.tiers[0].timeline}
      />

      <section className="py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl font-bold mb-6">Who Needs Remediation Support?</h2>
            <div className="space-y-4">
              <p className="text-lg">
                Remediation support is for organizations that have identified accessibility issues and need help
                fixing them. It is particularly valuable for:
              </p>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Organizations with audit results</strong> that need help implementing fixes
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Development teams</strong> lacking accessibility expertise or bandwidth
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Organizations facing legal requirements</strong> to quickly address accessibility issues
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Companies with legacy systems</strong> that need accessibility improvements
                  </span>
                </li>
                <li className="flex items-start">
                  <Check className="h-5 w-5 text-primary mr-2 mt-1 flex-shrink-0" />
                  <span>
                    <strong>Teams seeking knowledge transfer</strong> to prevent future accessibility issues
                  </span>
                </li>
              </ul>
            </div>
          </div>
          <div className="bg-muted/30 p-8 rounded-2xl border border-border">
            <h3 className="text-2xl font-bold mb-4">Benefits of My Remediation Support</h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Code className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Accountable Implementation</h4>
                  <p className="text-muted-foreground">
                    Fixes are implemented or reviewed by Khushwant Parihar (CPACC, DHS Trusted Tester), the same
                    person who audits and verifies them.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Efficient Resolution</h4>
                  <p className="text-muted-foreground">
                    Address issues quickly without diverting your team from other priorities.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <Wrench className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Knowledge Transfer</h4>
                  <p className="text-muted-foreground">
                    Learn best practices to prevent similar issues in future development.
                  </p>
                </div>
              </li>
              <li className="flex items-start">
                <div className="bg-primary/10 p-2 rounded-full mr-4 mt-1">
                  <RefreshCw className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold">Validated Solutions</h4>
                  <p className="text-muted-foreground">
                    Ensure fixes actually work through thorough testing and validation.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="py-16 bg-muted/30 rounded-3xl px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold mb-4">My Remediation Process</h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            Every engagement follows the same structured process, from assessment to validated fixes.
          </p>
        </div>
        <ProcessSteps steps={remediationProcess} />
      </section>

      <ServiceProof />

      <ServicePricing pricing={servicePricing.remediation} />

      <FAQSection faqs={faqs} />

      <section className="py-16">
        <div className="bg-primary/5 rounded-3xl p-8 md:p-12 border border-primary/20 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Fix Accessibility Issues?</h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto mb-8">
            Send over your audit findings or a link to the product, and I will confirm scope and a fixed price before
            work begins.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="rounded-full">
              <Link href="/contact?service=remediation">Get Support</Link>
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
