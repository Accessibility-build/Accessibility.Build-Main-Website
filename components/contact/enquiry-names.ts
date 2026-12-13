import { pdfPricing, servicePricing } from "@/lib/service-pricing"
import type { EnquiryNames } from "@/components/contact/enquiry-context"

/**
 * Package and page-band names keyed by the slug the service pages put in their
 * /contact links. Built from lib/service-pricing so a renamed package never
 * needs a second edit here.
 *
 * Import this from server code only (the contact page and the contact API). The
 * page passes the small lookup down to the forms as a prop, so the full pricing
 * data never ships to the browser.
 */
export const enquiryNames: EnquiryNames = {
  packages: Object.fromEntries(
    Object.values(servicePricing).flatMap((config) => config.tiers.map((tier) => [tier.slug, tier.name] as const)),
  ),
  bands: Object.fromEntries(pdfPricing.tiers.map((tier) => [tier.slug, tier.name] as const)),
}
