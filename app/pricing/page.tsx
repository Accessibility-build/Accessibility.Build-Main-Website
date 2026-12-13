import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import type { Metadata } from "next"
import { Suspense } from "react"
import { ArrowRight, Coins, HelpCircle, Shield, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import Link from "next/link"
import { PricingTable } from "@/components/services/pricing-table"
import { pdfPricing, servicePricing } from "@/lib/service-pricing"
import { PricingAutoCheckout } from "@/components/billing/pricing-auto-checkout"
import { getCatalogPresentationPacks } from "@/lib/billing/catalog"
import { getUsdToInrQuote } from "@/lib/billing/fx"
import {
  getBillingCurrencyPolicyFromHeaders,
  sanitizeCheckoutCurrencyForPolicy,
} from "@/lib/billing/region"
import type { CheckoutCatalogKey } from "@/lib/billing/types"
import { TOOL_CREDITS, type ToolType } from "@/lib/credits"
import { courseProductList } from "@/lib/products"

export const metadata: Metadata = {
  title: "Pricing: One-Time Credit Packs | Accessibility.build",
  description:
    "Accessibility.build pricing: one-time credit packs for our self-serve testing tools, with no subscription. Audit services are priced separately, from $950.",
  // Generic "accessibility software pricing" searches belong to
  // /guides/accessibility-tool-pricing; this page is about our own packs.
  keywords: [
    "accessibility.build pricing",
    "accessibility.build credits",
    "one-time credit packs",
    "accessibility credits",
  ],
  openGraph: {
    title: "Credit Packages - Accessibility.build",
    description: "One-time credit packs with secure checkout by Dodo Payments and in-app billing management.",
    type: "website",
    url: "https://accessibility.build/pricing",
    images: [
      {
        url: "/api/og?title=Credit%20Packages&section=Pricing",
        width: 1200,
        height: 630,
        alt: "Credit Packages - One-Time Credit Packs",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Credit Packages - Accessibility.build",
    description: "One-time credit packs with no recurring subscriptions.",
    images: ["/api/og?title=Credit%20Packages&section=Pricing"],
  },
  alternates: {
    canonical: "https://accessibility.build/pricing",
  },
}

function formatCurrency(amountCents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
  }).format((amountCents || 0) / 100)
}

/**
 * Names and pages for the tools in TOOL_CREDITS (lib/credits.ts). The credit
 * cost is always read from that constant, never written here. A key with no
 * entry (accessibility_checker has no live tool) is left out of the table.
 */
const creditTools: Partial<Record<ToolType, { label: string; href: string; note?: string }>> = {
  url_accessibility_auditor: { label: "URL accessibility auditor", href: "/tools/url-accessibility-auditor" },
  alt_text_generator: { label: "Alt text generator", href: "/tools/alt-text-generator" },
  alt_text_checker: {
    label: "Alt text checker",
    href: "/tools/alt-text-checker",
    note: "Per batch of up to 8 images in the AI review. The rule checks alone are free.",
  },
  accessibility_audit_helper: { label: "Accessibility audit helper", href: "/tools/accessibility-audit-helper" },
  accessibility_code_generator: { label: "Accessibility code generator", href: "/tools/accessibility-code-generator" },
  mobile_accessibility_checker: { label: "Mobile accessibility checker", href: "/tools/mobile-accessibility-checker" },
  pdf_accessibility_checker: { label: "PDF accessibility checker", href: "/tools/pdf-accessibility-checker" },
  contrast_checker: { label: "Color contrast checker", href: "/tools/contrast-checker" },
  heading_analyzer: { label: "Heading analyzer", href: "/tools/heading-analyzer" },
  color_palette_generator: { label: "Color palette generator", href: "/tools/color-palette-generator" },
  overlay_detector: { label: "Overlay detector", href: "/tools/overlay-detector" },
  password_generator: { label: "Password generator", href: "/tools/password-generator" },
  json_formatter: { label: "JSON formatter", href: "/tools/json-formatter" },
}

const creditToolRows = (Object.keys(TOOL_CREDITS) as ToolType[]).flatMap((key) => {
  const tool = creditTools[key]
  return tool ? [{ key, cost: TOOL_CREDITS[key], ...tool }] : []
})
// Most expensive first, so the tool people buy credits for leads the table.
const paidTools = creditToolRows.filter((tool) => tool.cost > 0).sort((a, b) => b.cost - a.cost)
const freeTools = creditToolRows.filter((tool) => tool.cost === 0)

type PricingPageProps = {
  searchParams?: Promise<{ currency?: string }>
}

export default async function PricingPage({ searchParams }: PricingPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined
  const regionPolicy = await getBillingCurrencyPolicyFromHeaders()
  const selectedCurrency = sanitizeCheckoutCurrencyForPolicy(
    resolvedSearchParams?.currency,
    regionPolicy
  )
  const supportsInr = regionPolicy.allowInr
  const fxQuote = await getUsdToInrQuote()
  const catalog = getCatalogPresentationPacks({
    includeEnterprise: true,
    currency: selectedCurrency,
    usdToInrRate: fxQuote.usdToInr,
  })

  const individualPlans = [
    {
      name: "Free Starter",
      description: "Start with free credits and no payment required",
      features: [
        "100 free credits on signup",
        "Color contrast checker (unlimited use)",
        "Basic accessibility tools",
      ],
      cta: "Get Started Free",
      link: "/sign-up",
      priceLabel: selectedCurrency === "INR" ? "₹0" : "$0",
      popular: false,
    },
    ...catalog
      .filter((pack) => !pack.isTeamPlan && pack.key !== "enterprise_contact")
      .map((pack) => ({
        name: pack.name,
        description: pack.description,
        features: pack.features,
        cta: pack.ctaLabel,
        link: "/pricing",
        catalogKey: pack.key as CheckoutCatalogKey,
        popular: pack.isPopular,
        credits: pack.credits,
        amountCents: pack.amountCents,
        currency: pack.currency,
        valueLabel: pack.valueLabel,
        taxNote: pack.taxNote,
        checkoutCurrency: selectedCurrency,
      })),
  ]

  const teamPlans = catalog
    .filter((pack) => pack.isTeamPlan)
    .map((pack) => {
      const isEnterprise = pack.key === "enterprise_contact"

      return {
        name: pack.name,
        description: pack.description,
        features: pack.features,
        cta: isEnterprise ? "Get in touch" : pack.ctaLabel,
        link: isEnterprise ? "/contact?plan=enterprise" : "/pricing",
        catalogKey: isEnterprise ? undefined : (pack.key as CheckoutCatalogKey),
        popular: pack.isPopular,
        credits: pack.credits > 0 ? pack.credits : undefined,
        amountCents: isEnterprise ? undefined : pack.amountCents,
        currency: isEnterprise ? undefined : pack.currency,
        priceLabel: isEnterprise ? "Custom" : undefined,
        valueLabel: isEnterprise ? null : pack.valueLabel,
        taxNote: isEnterprise ? undefined : pack.taxNote,
        checkoutCurrency: selectedCurrency,
      }
    })

  const checkoutPacks = catalog.filter((pack) => pack.checkoutEnabled)
  // The smallest pack on sale, used to show what the credit costs add up to.
  const smallestPack = checkoutPacks.find((pack) => !pack.isTeamPlan && pack.credits > 0)

  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: "Pricing", url: "https://accessibility.build/pricing" }]} />
    <div className="bg-background">
      <div className="container-wide py-12 lg:py-16">
        <Suspense fallback={null}>
          <PricingAutoCheckout />
        </Suspense>

        {/* Header. Kept short so the plans are the first thing on the page. */}
        <header className="max-w-3xl">
          <p className="text-sm font-semibold uppercase text-primary">One-time credit packs</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight sm:text-5xl">Accessibility tool credits</h1>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">
            This page prices credits for the self-serve accessibility testing tools. One-time packs with secure
            checkout by Dodo Payments. No recurring subscriptions, no hidden fees, and credits never expire.
          </p>
          {/* One line of the disambiguation stays above the plans; the full block is further down. */}
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Audits are a separate service, priced from{" "}
            <strong className="text-foreground">${servicePricing.audits.tiers[0].price.toLocaleString("en-US")}</strong>.{" "}
            <a href="#audit-pricing" className="font-medium text-foreground underline underline-offset-4 hover:no-underline">
              See audit pricing
            </a>
            .
          </p>
        </header>

        {/* Plans */}
        <section aria-labelledby="plans-heading" className="mt-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 id="plans-heading" className="text-2xl font-semibold">Credit packs</h2>
            {supportsInr && (
              <div className="inline-flex items-center gap-1 rounded-full bg-muted p-1" role="group" aria-label="Currency">
                <Button asChild variant={selectedCurrency === "USD" ? "default" : "ghost"} size="sm" className="rounded-full px-5">
                  <Link href="/pricing?currency=USD" aria-current={selectedCurrency === "USD" ? "true" : undefined}>USD ($)</Link>
                </Button>
                <Button asChild variant={selectedCurrency === "INR" ? "default" : "ghost"} size="sm" className="rounded-full px-5">
                  <Link href="/pricing?currency=INR" aria-current={selectedCurrency === "INR" ? "true" : undefined}>INR (&#8377;)</Link>
                </Button>
              </div>
            )}
          </div>

          <Tabs defaultValue="individual" className="mt-6 w-full">
            <TabsList className="mb-10 grid h-12 w-full max-w-md grid-cols-2 rounded-full bg-muted/80 p-1.5">
              <TabsTrigger value="individual" className="flex items-center gap-2 rounded-full data-[state=active]:shadow-md">
                <Users className="h-4 w-4" aria-hidden="true" />
                Individual Packs
              </TabsTrigger>
              <TabsTrigger value="teams" className="flex items-center gap-2 rounded-full data-[state=active]:shadow-md">
                <Shield className="h-4 w-4" aria-hidden="true" />
                Team & Enterprise
              </TabsTrigger>
            </TabsList>

            <TabsContent value="individual">
              <h3 className="sr-only">Individual pricing plans</h3>
              <PricingTable tiers={individualPlans} />
            </TabsContent>

            <TabsContent value="teams">
              <h3 className="sr-only">Team and Enterprise pricing plans</h3>
              <PricingTable tiers={teamPlans} />
            </TabsContent>
          </Tabs>

          {/* emerald-950 on emerald-50 (and emerald-100 on the dark tint) instead
              of the old green-600 on green-50, which measured 3.15:1. */}
          <p className="mt-8 flex items-start gap-3 border-l-4 border-emerald-700 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950 dark:border-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-100">
            <Shield className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              <strong>One-time purchases only.</strong>{" "}
              {supportsInr
                ? "Buy credits in USD or INR. Manage history, receipts, and support in the Billing Center."
                : "Buy credits in USD. Manage history, receipts, and support in the Billing Center."}
            </span>
          </p>
        </section>

        {/*
          Disambiguation. This is the URL people and AI answer engines guess
          first for "accessibility.build pricing", but it prices tool credits
          rather than audit services, so an unqualified visitor (or a crawler
          sampling this page) would otherwise read $4.99 to $799 as the cost
          of an audit. Plain server-rendered markup and real links, so it is
          readable without JavaScript. It sits after the plans now, with one
          line of it kept in the header above them.
        */}
        <section id="audit-pricing" aria-labelledby="audit-pricing-heading" className="mt-14 scroll-mt-24 border-y py-8">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[0.75fr_1.25fr] lg:gap-10">
            <h2 id="audit-pricing-heading" className="min-w-0 text-2xl font-semibold">
              Looking for accessibility audit pricing?
            </h2>
            <div className="min-w-0">
              <p className="leading-7 text-muted-foreground">
                Audits are a separate professional service, not credits. Fixed-price WCAG 2.2 AA audits start at{" "}
                <strong className="text-foreground">
                  ${servicePricing.audits.tiers[0].price.toLocaleString("en-US")}
                </strong>{" "}
                ({servicePricing.audits.tiers[0].name}), with the {servicePricing.audits.tiers[1].name} at $
                {servicePricing.audits.tiers[1].price.toLocaleString("en-US")} and the{" "}
                {servicePricing.audits.tiers[2].name} at $
                {servicePricing.audits.tiers[2].price.toLocaleString("en-US")}. PDF accessibility remediation is
                billed per page instead, from{" "}
                <strong className="text-foreground">${pdfPricing.tiers[0].pricePerPage} per page</strong> for standard
                pages, ${pdfPricing.tiers[1].pricePerPage} for structured pages with tables or columns, and $
                {pdfPricing.tiers[2].pricePerPage} for complex pages with forms, charts, or scanned content.
              </p>
              <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
                {[
                  ["/services/accessibility-audits", "See audit packages and pricing"],
                  ["/services/pdf-remediation", "PDF remediation pricing"],
                  ["/guides/accessibility-audit-cost", "What an audit should cost"],
                  ["/guides/accessibility-tool-pricing", "Compare other tools' prices"],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="inline-flex min-h-6 items-center gap-1.5 text-foreground underline underline-offset-4 hover:no-underline">
                      {label}
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* What a credit buys. Every number comes from TOOL_CREDITS in lib/credits.ts
            and the pack sizes in lib/billing/catalog.ts; nothing is typed in here. */}
        <section aria-labelledby="credit-costs-heading" className="mt-14">
          <div className="max-w-3xl">
            <h2 id="credit-costs-heading" className="text-2xl font-semibold">What a credit buys</h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Each tool below takes a fixed number of credits each time you use it.
              {smallestPack
                ? ` The last column shows how many uses the ${smallestPack.name} (${smallestPack.credits.toLocaleString("en-US")} credits) covers if you spent it all on that one tool.`
                : ""}
            </p>
          </div>
          <div
            tabIndex={0}
            role="region"
            aria-label="Credits each tool takes per use"
            className="relative mt-6 overflow-x-auto border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
              <caption className="sr-only">Credits each tool takes per use</caption>
              <thead className="bg-muted/50">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Tool</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Credits per use</th>
                  {smallestPack && (
                    <th scope="col" className="px-5 py-3 font-semibold">Uses from the {smallestPack.name}</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y">
                {paidTools.map((tool) => (
                  <tr key={tool.key}>
                    <th scope="row" className="px-5 py-4 font-medium">
                      <Link href={tool.href} className="underline underline-offset-4 hover:no-underline">{tool.label}</Link>
                      {tool.note ? <span className="mt-1 block font-normal text-muted-foreground">{tool.note}</span> : null}
                    </th>
                    <td className="px-5 py-4 tabular-nums">
                      {tool.cost} {tool.cost === 1 ? "credit" : "credits"}
                    </td>
                    {smallestPack && (
                      <td className="px-5 py-4 tabular-nums">{Math.floor(smallestPack.credits / tool.cost).toLocaleString("en-US")}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {freeTools.length > 0 && (
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              <span className="font-semibold text-foreground">These take no credits:</span>{" "}
              {freeTools.map((tool, index) => (
                <span key={tool.key}>
                  <Link href={tool.href} className="text-foreground underline underline-offset-4 hover:no-underline">{tool.label}</Link>
                  {index < freeTools.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
          )}
        </section>

        {/* Credit Value Snapshot */}
        <section aria-labelledby="credit-value-heading" className="mt-14">
          <div className="max-w-3xl">
            <h2 id="credit-value-heading" className="flex items-center gap-3 text-2xl font-semibold">
              <Coins className="h-6 w-6 text-primary" aria-hidden="true" />
              Credit value snapshot
            </h2>
            <p className="mt-3 text-muted-foreground">Compare value across the credit pack tiers.</p>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {checkoutPacks.map((pack) => (
              <Card key={pack.key} className="min-w-0 rounded-lg border">
                <CardContent className="space-y-3 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-lg font-semibold">{pack.name}</p>
                    {pack.valueLabel && (
                      <Badge className="border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-200">
                        {pack.valueLabel}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-2xl font-bold">{formatCurrency(pack.amountCents, pack.currency)}</span>
                    <span className="text-sm text-muted-foreground">for {pack.credits.toLocaleString()} credits</span>
                  </div>
                  {pack.pricePerCreditCents !== null && (
                    <div className="flex items-center gap-2 border-t pt-2 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{pack.pricePerCreditCents.toFixed(2)}c</span>
                      <span>per credit</span>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">{pack.taxNote}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Also available: the courses. Templates are left out until the owner says they are ready. */}
        <section aria-labelledby="also-available-heading" className="mt-14 border-y py-8">
          <h2 id="also-available-heading" className="text-sm font-semibold uppercase text-primary">Also available</h2>
          <ul className="mt-4 grid grid-cols-1 gap-y-6">
            <li className="min-w-0">
              <Link href="/courses" className="inline-flex items-center gap-2 text-lg font-semibold underline underline-offset-4 hover:no-underline">
                Courses
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {courseProductList.map((course) => course.name).join(", ")}.
                {courseProductList.every((course) => course.inDevelopment) ? " In development." : ""}
              </p>
            </li>
          </ul>
        </section>

        {/* FAQ */}
        <section aria-labelledby="pricing-faq-heading" className="mx-auto mt-14 max-w-4xl">
          <div className="mb-8">
            <h2 id="pricing-faq-heading" className="flex items-center gap-3 text-2xl font-semibold">
              <HelpCircle className="h-6 w-6 text-primary" aria-hidden="true" />
              Frequently asked questions
            </h2>
            <p className="mt-3 text-muted-foreground">Everything you need to know about the credit system.</p>
          </div>
          <Card className="rounded-lg">
            <CardContent className="p-6 md:p-8">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="what-are-credits">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    What are credits and how do they work?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Credits are used for premium accessibility workflows such as AI-assisted analysis. Free tools like the
                    contrast checker stay available without credits.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="credits-expire">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    Do credits expire?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    No. Purchased credits do not expire, so you can use them at your own pace.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="refunds">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    Do you offer refunds?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Yes. Refund requests follow our published refund policy, and approved refunds are processed through
                    Dodo Payments, our merchant of record, to the original payment method.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="try-before-buy">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    Can I try before I buy?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Yes. New accounts start with 100 free credits so you can evaluate the platform before purchasing.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="payment-methods">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    Which payment methods are supported?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Checkout by Dodo Payments supports cards and region-available payment methods, and adds any sales tax or VAT. Payment history, receipts,
                    and billing support actions are available in your Billing Center.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="enterprise" className="border-b-0">
                  <AccordionTrigger className="text-left font-semibold hover:no-underline">
                    Do you offer enterprise procurement support?
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    Yes. Enterprise plans remain sales-led for custom procurement, invoicing, and contract requirements.
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </section>

        {/* CTA */}
        <section aria-labelledby="pricing-cta-heading" className="mx-auto mt-14 max-w-4xl border p-8 text-center md:p-12">
          <h2 id="pricing-cta-heading" className="text-3xl font-semibold">Ready to get started?</h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Start with 100 free credits, then purchase the one-time pack that matches your current workload.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
            <Button asChild size="lg" className="rounded-full px-8">
              <Link href="/sign-up">
                Get 100 Free Credits
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild className="rounded-full px-8">
              <Link href="/contact">Get in touch</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
    </>
  )
}
