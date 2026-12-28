// European Accessibility Act: the products and services the law finder asks
// about, taken from Article 2 of Directive (EU) 2019/882.
//
// This file FOLLOWS THE DIRECTIVE, not the EAA Scope Checker
// (components/tools/eaa-scope-checker.tsx). The two differ on purpose:
// - Products (Article 2(1)) are covered when they are placed on the EU market,
//   whoever buys them. Only services (Article 2(2)) are tied to consumers. The
//   checker asks one consumer question for both.
// - Article 2(1) lists five kinds of product. The checker offers two of them,
//   so a maker of e-readers or of audiovisual or communications equipment has
//   to pick a service there.
// - A microenterprise is one with fewer than 10 people and an annual turnover
//   OR an annual balance sheet total of no more than EUR 2 million
//   (Article 3(23)). The checker's label names turnover only.
// The service ids and labels below are the checker's, so answers mean the same
// thing in both tools where they overlap.
//
// No em or en dashes in any string.

export const EAA_CATEGORIES = [
  /* Products, Article 2(1). Covered whoever buys them. */
  {
    id: "hardware",
    kind: "product",
    article: "2(1)(a)",
    label: "Consumer computers and their operating systems",
    detail: "General purpose computer hardware for consumers, such as desktops, notebooks, smartphones and tablets, and the operating systems for them",
  },
  {
    id: "terminals",
    kind: "product",
    article: "2(1)(b)",
    label: "Self-service terminals",
    detail: "Payment terminals, ATMs, ticketing machines, check-in machines and interactive information terminals",
  },
  {
    id: "comms-equipment",
    kind: "product",
    article: "2(1)(c)",
    label: "Consumer equipment used for electronic communications services",
    detail: "Consumer terminal equipment with interactive computing capability, including set-up equipment such as a router or a modem",
  },
  {
    id: "avms-equipment",
    kind: "product",
    article: "2(1)(d)",
    label: "Consumer equipment used to access audiovisual media services",
    detail: "Consumer terminal equipment whose main purpose is to give access to audiovisual media services",
  },
  {
    id: "ereaders",
    kind: "product",
    article: "2(1)(e)",
    label: "E-readers",
    detail: "Dedicated devices, with their software, for reading e-book files",
  },

  /* Services, Article 2(2). Covered when provided to consumers. */
  {
    id: "ecommerce",
    kind: "service",
    article: "2(2)(f)",
    label: "E-commerce: we sell products or services to consumers online",
    detail: "Online shops, booking flows, paid subscriptions sold to consumers",
  },
  {
    id: "banking",
    kind: "service",
    article: "2(2)(d)",
    label: "Consumer banking or payment services",
    detail: "Current accounts, credit, payment services offered to consumers",
  },
  {
    id: "ebooks",
    kind: "service",
    article: "2(2)(e)",
    label: "E-books or e-reading software",
    detail: "Publishing or distributing e-books, or the software to read them",
  },
  {
    id: "transport",
    kind: "service",
    article: "2(2)(c)",
    label: "Passenger transport websites, apps, or e-ticketing",
    detail: "Air, bus, rail, or waterborne passenger services and their digital channels",
  },
  {
    id: "telecoms",
    kind: "service",
    article: "2(2)(a)",
    label: "Electronic communications services",
    detail: "Telephony, messaging, or internet access services",
  },
  {
    id: "avms",
    kind: "service",
    article: "2(2)(b)",
    label: "Access to audiovisual media services",
    detail: "Streaming platforms, video-on-demand interfaces, programme guides",
  },
] as const

export type EaaCategoryId = (typeof EAA_CATEGORIES)[number]["id"]

export type EaaMicroAnswer = "yes" | "no" | "unsure"

export const EAA_PRODUCTS = EAA_CATEGORIES.filter((category) => category.kind === "product")
export const EAA_SERVICES = EAA_CATEGORIES.filter((category) => category.kind === "service")

const PRODUCT_IDS: readonly string[] = EAA_PRODUCTS.map((category) => category.id)

export function isEaaProduct(id: EaaCategoryId): boolean {
  return PRODUCT_IDS.includes(id)
}

/** Splits the ticked categories into products and services. */
export function splitEaaCategories(ids: readonly EaaCategoryId[]): { products: EaaCategoryId[]; services: EaaCategoryId[] } {
  return {
    products: ids.filter((id) => isEaaProduct(id)),
    services: ids.filter((id) => !isEaaProduct(id)),
  }
}
