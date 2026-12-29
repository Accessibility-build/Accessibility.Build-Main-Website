import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { KitMaker } from "@/components/brand-kit/kit-maker"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { isDodoConfigured } from "@/lib/billing/dodo"
import { isBillingEnabled } from "@/lib/billing/provider"
import { MAX_COLORS } from "@/lib/brand-kit/input"
import { BRAND_KIT_REFUND_DAYS } from "@/lib/brand-kit/product"
import { company } from "@/lib/company"
import { clampDescription } from "@/lib/metadata"
import { formatUsd, lowestLicence, productJsonLd, products, sellableKeyFor } from "@/lib/products"

const product = products.brandColorKit
const ROUTE = product.route
const licence = lowestLicence(product)
const price = formatUsd(licence.price)
const SAMPLE = "/downloads/brand-color-kit-sample.pdf"

const pageTitle = "Brand Color Kit: Accessible Color Guide for Your Brand"
const pageDescription = `Enter your brand colors and get a PDF guide to the pairs that pass WCAG contrast for text, buttons and charts, plus Figma and slide files. ${price}, one payment.`
const image = `/api/og?title=${encodeURIComponent(product.name)}&section=Color`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: ["accessible brand colors", "brand color guide", "accessible color palette for brand", "brand color contrast", "wcag brand colors", "color accessibility guidelines", "accessible chart colors"],
  alternates: { canonical: ROUTE },
  openGraph: { title: pageTitle, description: pageDescription, url: ROUTE, type: "website", images: [{ url: image, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: pageTitle, description: pageDescription, images: [{ url: image, width: 1200, height: 630 }] },
}

const files = [
  { name: "PDF guide", body: "Every pair of your colors, measured and labeled. It covers text, buttons, links, forms, status messages and charts, in light and dark mode, and how your colors look to people with color blindness." },
  { name: "Figma variables", body: "One file for light mode and one for dark, with the same names in both. Importing them needs a paid Figma plan." },
  { name: "Slide templates", body: "A light and a dark PowerPoint file with your colors set as the theme, and a chart you can edit." },
]

const pages = [
  { src: "/images/brand-color-kit/pairs.webp", caption: "Every pair, with its ratio and what it is safe for", alt: "Sample page titled Every pair at a glance. A grid shows each text color on each background, with the contrast ratio and a label: Text, Large or Decor." },
  { src: "/images/brand-color-kit/buttons.webp", caption: "Colors for buttons, links and forms", alt: "Sample page titled Buttons, links and forms. A small form in the brand colors sits beside a table of color codes with the lowest contrast ratio of each." },
  { src: "/images/brand-color-kit/charts.webp", caption: "Six chart colors for light and dark mode", alt: "Sample page titled Charts. Two bar charts, one on white and one on a dark page, each with six colors and their codes." },
]

const faqs = [
  { question: "Will you change my brand colors?", answer: "No. Your colors stay exactly as you enter them. When one is too light or too dark for text, the guide gives you the closest shade that passes, to use for text only." },
  { question: "How many colors can I add?", answer: `Between one and ${MAX_COLORS}. If you do not include white or a dark text color, the kit adds them, because most designs need both.` },
  { question: "Can I change a color later?", answer: "Yes. Sign in with the email address you paid with, change the color and download a new copy. There is no extra charge." },
  { question: "Do I need Figma?", answer: "No. The PDF guide has every color code, so you can use the kit without Figma. To import the variable files you need a Figma plan with variable modes, which the free Starter plan does not have." },
  { question: "Can I use it for more than one brand?", answer: "One kit is for one brand, and everyone who works on that brand can use it. For another brand, please buy another kit." },
  { question: "Can I get a refund?", answer: `Yes. If the files do not work as described on this page, you can have a full refund within ${BRAND_KIT_REFUND_DAYS} days of purchase. Email ${company.billingEmail} and tell us what went wrong.` },
  { question: "Does this make my website accessible?", answer: "It covers color, which is one part of accessibility. Headings, keyboard use, text alternatives and more also matter. The kit is not a certificate or legal advice." },
  { question: "How is contrast measured?", answer: "With the WCAG 2.2 formula. Text needs at least 4.5:1, or 3:1 when it is large. Icons, form field borders and focus outlines need at least 3:1. Ratios are never rounded up." },
]

export default function BrandColorKitPage() {
  const h2 = "text-2xl font-bold text-slate-900 dark:text-white"
  const link = "font-medium text-blue-700 underline underline-offset-2 dark:text-blue-400"
  return (
    <div className="min-h-screen bg-white pt-12 dark:bg-slate-950">
      <BreadcrumbStructuredData breadcrumbs={[{ name: "Home", url: "https://accessibility.build" }, { name: product.name, url: `https://accessibility.build${ROUTE}` }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd(product, pageDescription)) }} />
      <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 md:pt-14 lg:px-8">
        <header className="max-w-3xl">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white md:text-5xl">{product.name}</h1>
          <p className="mt-4 text-lg text-slate-700 dark:text-slate-300 md:text-xl">
            Find out which of your brand colors people can read together. Then get a guide, Figma variables and slides made from them.
          </p>
        </header>

        <div className="mt-12">
          <KitMaker item={sellableKeyFor(product, licence.id)} price={price} checkoutOn={isBillingEnabled() && isDodoConfigured()} />
        </div>

        <section aria-labelledby="kit-files" className="mt-20">
          <h2 id="kit-files" className={h2}>What you download</h2>
          <dl className="mt-6 grid gap-8 md:grid-cols-3">
            {files.map((f) => (
              <div key={f.name} className="border-t-2 border-slate-900 pt-4 dark:border-white">
                <dt className="text-lg font-semibold text-slate-900 dark:text-white">{f.name}</dt>
                <dd className="mt-2 text-slate-700 dark:text-slate-300">{f.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="kit-sample" className="mt-20">
          <h2 id="kit-sample" className={h2}>See a finished guide</h2>
          <p className="mt-3 text-slate-700 dark:text-slate-300">
            We made this one for an invented brand, Harbor &amp; Pine. <a href={SAMPLE} className={link}>Open the full sample guide (PDF, 15 pages)</a>
          </p>
          <ul className="mt-6 grid gap-6 md:grid-cols-3" role="list">
            {pages.map((p) => (
              <li key={p.src}>
                <figure>
                  <Image src={p.src} alt={p.alt} width={1287} height={909} sizes="(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw" className="h-auto w-full rounded-lg border border-slate-300 dark:border-slate-700" />
                  <figcaption className="mt-2 text-sm text-slate-700 dark:text-slate-300">{p.caption}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        <FaqSection faqs={faqs} title="Questions" className="mt-20 max-w-4xl" />

        <p className="mt-10 max-w-4xl text-slate-700 dark:text-slate-300">
          Only need to check one pair or build a palette? The <Link href="/tools/contrast-checker" className={link}>contrast checker</Link> and the <Link href="/tools/color-palette-generator" className={link}>palette generator</Link> are free.
        </p>

        <div className="mt-20">
          <RelatedContent excludeUrl={ROUTE} content="color contrast palette brand color blindness dark mode chart colors" title="More on color" />
        </div>
      </div>
    </div>
  )
}
