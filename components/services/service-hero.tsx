import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, ChevronLeft } from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { formatServicePrice, type ServiceCurrency } from "@/lib/service-pricing"

interface ServiceHeroProps {
  title: string
  description: string
  cta: string
  ctaLink: string
  icon: LucideIcon
  gradientFrom: string
  gradientTo: string
  startingPrice: number
  delivery: string
  /**
   * Overrides for services that are not sold as fixed-price packages. PDF
   * remediation is billed per page, where "Packages from $3" would misdescribe
   * the offer. Both default to the fixed-package wording.
   */
  priceLabel?: string
  priceSuffix?: string
  /** Market packages are priced in local currency; defaults to USD. */
  currency?: ServiceCurrency
  /** Where the "Back to" link points; market pages sit under a compliance hub. */
  backLink?: { href: string; label: string }
}

export function ServiceHero({
  title,
  description,
  cta,
  ctaLink,
  icon: Icon,
  gradientFrom,
  gradientTo,
  startingPrice,
  delivery,
  priceLabel = "Packages from",
  priceSuffix,
  currency = "USD",
  backLink = { href: "/services", label: "Back to All Services" },
}: ServiceHeroProps) {
  return (
    <section className="relative mb-16 overflow-hidden rounded-lg border border-border/50 bg-muted/30">
      <div className="absolute inset-0 z-0 opacity-10 bg-grid-pattern-light dark:bg-grid-pattern-dark"></div>
      <div
        className="absolute top-0 left-0 right-0 h-32"
        style={{
          background: `linear-gradient(to right, ${gradientFrom}, ${gradientTo})`,
          opacity: 0.2,
        }}
      ></div>

      <div className="relative z-10 px-6 py-16 md:py-24 md:px-12">
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto">
          {/* text-foreground, not text-muted-foreground: the muted grey measured
              4.15 to 4.40:1 on the tinted band behind this link. The hover state
              keeps the same colour and adds an underline, so it cannot drop
              below 4.5:1 either. */}
          <Link
            href={backLink.href}
            className="mb-6 inline-flex items-center rounded-sm py-1 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <ChevronLeft className="h-4 w-4 mr-1" aria-hidden="true" />
            {backLink.label}
          </Link>

          <div
            className="p-4 rounded-full mb-6 shadow-lg text-white"
            style={{
              background: `linear-gradient(to right, ${gradientFrom}, ${gradientTo})`,
            }}
          >
            <Icon className="h-8 w-8" />
          </div>

          <h1 className="text-4xl md:text-5xl font-bold mb-6">{title}</h1>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl">{description}</p>

          <dl className="mb-8 grid w-full max-w-lg grid-cols-2 border-y text-left">
            <div className="border-r px-4 py-4">
              <dt className="text-sm text-muted-foreground">{priceLabel}</dt>
              <dd className="mt-1 text-2xl font-bold">
                {formatServicePrice(startingPrice, currency)}
                {priceSuffix ? (
                  <span className="ml-1 text-sm font-normal text-muted-foreground">{priceSuffix}</span>
                ) : null}
              </dd>
            </div>
            <div className="px-4 py-4">
              <dt className="text-sm text-muted-foreground">Initial delivery</dt>
              <dd className="mt-1 font-semibold">{delivery}</dd>
            </div>
          </dl>

          <Button asChild size="lg" className="rounded-full">
            <Link href={ctaLink}>
              {cta}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
