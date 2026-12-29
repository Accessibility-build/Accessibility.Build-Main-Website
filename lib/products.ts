// Paid downloadable templates. Single source for names, prices, licences and checkout links,
// read by /templates, both product pages, their Product JSON-LD and llms.txt.
//
// The product files themselves are NOT in this public repo (anyone could download them free);
// their sources and build scripts live in the owner's private ~/accessibility-build-products.
//
// Checkout: Dodo Payments (merchant of record) through /api/checkout. Each licence maps to a sellable
// key (lib/billing/sellables.ts). When Dodo is not configured the buy button falls back to buying by
// invoice through /contact, so the pages never show a dead button.

export interface ProductLicence {
  id: string
  name: string
  price: number
  /** What it will cost once the course is released. Only for a course in development; see earlyPriceNote. */
  releasePrice?: number
  who: string
}

export interface Product {
  slug: string
  route: string
  name: string
  tagline: string
  format: string
  version: string
  updated: string
  updatedIso: string
  licences: ProductLicence[]
  /** Shown as an "In development" tag until the product is released. */
  inDevelopment?: boolean
  /** One line on who the product is for, shown on the courses hub. */
  audience?: string
  /** Where the buyer goes after paying. Files that are the same for everyone are at /account/downloads, the default. */
  successPath?: string
}

export const products = {
  wcagWorkbook: {
    slug: "wcag-audit-workbook",
    route: "/templates/wcag-audit-workbook",
    name: "WCAG Audit Workbook",
    tagline:
      "An Excel and Google Sheets workbook for WCAG 2.2 and 2.1 audits: test steps for every criterion, a results grid, an issue log, a suggested conformance level per criterion, and draft ACR remarks.",
    format: "Excel (.xlsx), also works in Google Sheets and LibreOffice",
    version: "1.0",
    updated: "11 November 2026",
    updatedIso: "2026-11-11",
    licences: [
      {
        id: "individual",
        name: "Individual",
        price: 59,
        who: "One person, unlimited audits, including paid client work.",
      },
      {
        id: "team",
        name: "Team",
        price: 149,
        who: "Everyone in one organisation, unlimited audits.",
      },
    ],
  },
  titleIiKit: {
    slug: "title-ii-compliance-kit",
    route: "/templates/title-ii-compliance-kit",
    name: "ADA Title II Web Accessibility Compliance Kit",
    tagline:
      "12 Word templates and a planning workbook for state and local governments facing the DOJ web and mobile app rule: policy, accessibility statement, notice, grievance procedure, procurement clauses, vendor letters, request letters and the 35.204 statement.",
    format: "Word (.docx) and Excel (.xlsx)",
    version: "1.0",
    updated: "11 November 2026",
    updatedIso: "2026-11-11",
    licences: [
      {
        id: "entity",
        name: "Single government",
        price: 199,
        who: "One state or local government entity and its departments.",
      },
      {
        id: "consultant",
        name: "Consultant",
        price: 499,
        who: "Consultants and attorneys using the templates with any number of client governments.",
      },
    ],
  },
  cpaccCrashCourse: {
    slug: "cpacc-crash-course",
    route: "/courses/cpacc-crash-course",
    name: "CPACC Crash Course",
    audience: "For people preparing for the IAAP CPACC exam",
    tagline:
      "An independent online course for the IAAP CPACC exam: chapters mapped to every section of the Body of Knowledge, full 100-question practice exams under exam conditions, topic practice, flashcards, and what has changed since the Body of Knowledge was written. Use it on Accessibility.build, on any device.",
    format: "Online course on Accessibility.build",
    version: "1.2",
    updated: "29 December 2026",
    updatedIso: "2026-12-29",
    licences: [
      {
        id: "individual",
        name: "Individual",
        price: 49,
        who: "One person preparing for the exam.",
      },
      {
        id: "team",
        name: "Team",
        price: 249,
        who: "Up to 10 people in one organisation, for example a study group or an accessibility team.",
      },
    ],
  },
  wasCrashCourse: {
    slug: "was-crash-course",
    route: "/courses/was-crash-course",
    name: "WAS Crash Course",
    audience: "For people preparing for the IAAP WAS exam",
    tagline:
      "An independent online course for the IAAP WAS exam: chapters mapped to every section of the Body of Knowledge with code examples, every WCAG 2.2 success criterion, ARIA patterns, testing with assistive technologies, full 75-question practice exams under exam conditions, topic practice and flashcards. Use it on Accessibility.build, on any device.",
    format: "Online course on Accessibility.build",
    version: "1.2",
    updated: "29 December 2026",
    updatedIso: "2026-12-29",
    licences: [
      {
        id: "individual",
        name: "Individual",
        price: 99,
        who: "One person preparing for the exam.",
      },
      {
        id: "team",
        name: "Team",
        price: 499,
        who: "Up to 10 people in one organisation, for example a study group or an accessibility team.",
      },
    ],
  },
  accessibleDesignCourse: {
    slug: "accessible-design",
    route: "/courses/accessible-design",
    name: "Accessible Design for Designers",
    inDevelopment: true,
    audience: "For UI, UX, product and visual designers",
    tagline: "Learn the design decisions that let disabled people use what you make, and how to hand them to developers so they get built.",
    format: "Online course on Accessibility.build",
    version: "1.2",
    updated: "28 December 2026",
    updatedIso: "2026-12-28",
    licences: [
      {
        id: "individual",
        name: "Individual",
        price: 79,
        releasePrice: 149,
        who: "One designer.",
      },
      {
        id: "team",
        name: "Team",
        price: 399,
        releasePrice: 749,
        who: "Up to 10 people in one organisation, for example a design team or a design system team.",
      },
    ],
  },
  // Made for each buyer from their own colors (lib/brand-kit), so it has no stored files and no version to download.
  brandColorKit: {
    slug: "brand-color-kit",
    route: "/brand-color-kit",
    name: "Brand Color Kit",
    tagline: "A guide made from your brand colors. It shows which pairs are safe for text, buttons and charts, and comes with Figma and slide files.",
    format: "PDF guide, Figma variables and PowerPoint slides",
    version: "1.0",
    updated: "29 December 2026",
    updatedIso: "2026-12-29",
    successPath: "/account/brand-kit",
    licences: [
      {
        id: "one-brand",
        name: "One brand",
        price: 29,
        who: "One brand, for everyone who works on it.",
      },
    ],
  },
} satisfies Record<string, Product>

export const productList: Product[] = [products.wcagWorkbook, products.titleIiKit]
export const courseProductList: Product[] = [products.cpaccCrashCourse, products.wasCrashCourse, products.accessibleDesignCourse]

/** Sellable key used by checkout and the payment webhook for a licence of this product. */
export function sellableKeyFor(p: Product, licenceId: string) {
  return p.route.startsWith("/courses/") ? `course:${p.slug}:${licenceId}` : `template:${p.slug}:${licenceId}`
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString("en-US")}`
}

export function lowestLicence(p: Product): ProductLicence {
  return p.licences.reduce((lowest, l) => (l.price < lowest.price ? l : lowest))
}

export function lowestPrice(p: Product): number {
  return lowestLicence(p).price
}

/**
 * What a course in development says beside its price, or null. It is a promise, so at release `price` becomes
 * `releasePrice`. The release price is never shown crossed out: nobody has been charged it.
 */
export function earlyPriceNote(p: Product, l: ProductLicence): string | null {
  return p.inDevelopment && l.releasePrice ? `Early price. It goes up to ${formatUsd(l.releasePrice)} when the course is released.` : null
}

/** Product JSON-LD with one Offer per licence. No ratings or review counts: there are none yet. */
export function productJsonLd(p: Product, description: string) {
  const site = "https://accessibility.build"
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description,
    url: `${site}${p.route}`,
    image: `${site}/api/og?title=${encodeURIComponent(p.name)}&section=${p.route.startsWith("/courses") ? "Courses" : p.route.startsWith("/templates") ? "Templates" : "Color"}`,
    brand: { "@type": "Brand", name: "Accessibility.build" },
    offers: p.licences.map((l) => ({
      "@type": "Offer",
      name: `${l.name} licence`,
      price: l.price,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${site}${p.route}#buy`,
    })),
  }
}
