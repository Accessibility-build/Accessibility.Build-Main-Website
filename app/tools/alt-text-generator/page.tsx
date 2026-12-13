import type { Metadata } from "next"
import Link from "next/link"
import AltTextGenerator from "@/components/tools/alt-text-generator"
import { FileSearch, Link2, PenLine, Sparkles } from "lucide-react"
import { AccessibilityToolStructuredData, BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { RelatedContent } from "@/components/seo/related-content"

export const metadata: Metadata = {
  // Search Console, Nov 2026: "alt text generator" 17th, "ai alt text generator" 32nd, but
  // "alt text generator from url" 4th with an 11% click rate. Lead with both input routes.
  title: "AI Alt Text Generator: Upload an Image or Paste a URL",
  description:
    "Upload an image or paste its URL. Our AI decides whether it needs alt text, writes it for where the image appears, and adds a long description for charts.",
  keywords: "alt text generator, AI alt text, alt text from URL, decorative image alt, image description, accessibility, WCAG",
  openGraph: {
    title: "AI Alt Text Generator - Draft and Review Image Descriptions",
    description: "Alt text written for where the image appears: decides when no alt is needed, handles links and charts, in your language and style.",
    type: "website",
    url: "https://accessibility.build/tools/alt-text-generator",
    images: [
      {
        url: "https://accessibility.build/images/tools/alt-text-generator-og.png",
        width: 1200,
        height: 630,
        alt: "AI Alt Text Generator Tool Interface"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Alt Text Generator - Draft and Review Image Descriptions",
    description: "Alt text written for where the image appears, including when the right answer is alt=\"\".",
    images: ["https://accessibility.build/images/tools/alt-text-generator-twitter.png"]
  },
  alternates: {
    canonical: "/tools/alt-text-generator"
  }
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "AI Alt Text Generator", url: "https://accessibility.build/tools/alt-text-generator" }
]

const linkClass = "font-medium text-teal-700 underline underline-offset-2 hover:text-teal-900 dark:text-teal-300 dark:hover:text-teal-200"

const STEPS = [
  { icon: FileSearch, title: "Add the image", text: "Upload a JPG, PNG, GIF or WebP up to 20 MB, or paste the address of an image on the web. Files over 3 MB are resized in your browser before upload." },
  { icon: Link2, title: "Say where it appears", text: "Paste the text around it, its current alt, and whether it is the only thing inside a link or button. Context is what decides the right alt." },
  { icon: PenLine, title: "Get the decision and the text", text: "You get what the image does, whether it needs alt at all, the alt to use, and a long description for charts and diagrams." },
]

const CASES = [
  ["Informative photo", "A short phrase saying what matters here", "Volunteers planting trees along the canal towpath"],
  ["Only content of a link", "Where the link goes, not what the picture looks like", "Acme home page"],
  ["Decorative, or repeats nearby text", 'Nothing: alt="" so screen readers skip it', "A wave divider between sections"],
  ["Image of text", "The words that matter", "Summer sale: 30% off all lamps"],
  ["Chart or diagram", "The point it makes, plus a long description with the values", "Bar chart: sales doubled from 2023 to 2025"],
]

export default function AltTextGeneratorPage() {
  return (
    <>
      <AccessibilityToolStructuredData
        name="AI Alt Text Generator"
        description="Alt text written for where the image appears: decides whether alt is needed, handles links and charts, in your language and style"
        url="https://accessibility.build/tools/alt-text-generator"
        applicationCategory="DeveloperApplication"
        operatingSystem="Web Browser"
        offers={{
          price: "0",
          priceCurrency: "USD"
        }}
        accessibilityFeatures={["screenReaderSupport", "keyboardNavigation", "highContrastDisplay"]}
      />
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />

      <div className="bg-white pb-20 dark:bg-slate-950">
        <header className="border-b border-slate-200 bg-slate-50 pt-12 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="container-wide py-10 lg:py-14">
            <nav aria-label="Breadcrumb" className="mb-6">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/tools" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Tools
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-slate-900 dark:text-white">AI Alt Text Generator</li>
              </ol>
            </nav>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500 dark:text-slate-400">
              AI tool &middot; 1 credit per image &middot; free tries for guests
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Alt text written for where the image appears
            </h1>
            <p className="mt-6 max-w-[62ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
              Upload an image or paste its address, and tell us what surrounds it. A vision model decides what the
              image does there, whether it needs alt text at all, and what the alt should say, with a long description
              for charts and diagrams. Checking a whole page? Use the{" "}
              <Link href="/tools/alt-text-checker" className={linkClass}>
                Alt Text Checker
              </Link>
              , which runs the same review on every image.
            </p>
          </div>
        </header>

        <div className="container-wide">
          <div className="mx-auto max-w-6xl py-12">
            <AltTextGenerator />

            <section aria-labelledby="how-heading" className="mt-16">
              <h2 id="how-heading" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
                How it works
              </h2>
              <ol className="mt-6 grid gap-4 md:grid-cols-3">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white dark:bg-teal-400 dark:text-slate-950">
                        {index + 1}
                      </span>
                      <step.icon className="h-5 w-5 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{step.text}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="cases-heading" className="mt-16 max-w-[72ch]">
              <h2 id="cases-heading" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl">
                The same image can need different alt text
              </h2>
              <p className="mt-4 leading-7 text-slate-700 dark:text-slate-300">
                Alt text replaces the image for someone who cannot see it, so it depends on what the image is for. This is
                the decision the generator makes first.
              </p>
              <div tabIndex={0} role="region" aria-label="Kinds of image and what their alt text should say" className="relative mt-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800">
                <table className="w-full border-collapse text-sm">
                  <caption className="sr-only">Kinds of image, what their alt text should say, and an example</caption>
                  <thead>
                    <tr>
                      {["Image", "What the alt should say", "Example"].map((h) => (
                        <th key={h} scope="col" className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-slate-700 dark:text-slate-300">
                    {CASES.map(([kind, say, example]) => (
                      <tr key={kind} className="align-top">
                        <th scope="row" className="border-b border-slate-200 px-4 py-3 text-left font-medium text-slate-900 dark:border-slate-800 dark:text-white">{kind}</th>
                        <td className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">{say}</td>
                        <td className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">{example}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-6 flex items-start gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-300" aria-hidden="true" />
                <p>
                  The result is a draft from a model that sees the image and the context you give it. It cannot know facts
                  you do not supply, such as who an unnamed person is, so check it before you publish. For worked examples
                  of every kind of image, read{" "}
                  <Link href="/guides/how-to-write-alt-text" className={linkClass}>
                    how to write alt text
                  </Link>
                  .
                </p>
              </div>
            </section>

            <div className="mt-16">
              <RelatedContent excludeUrl="/tools/alt-text-generator" content="alt text image accessibility screen readers decorative images" title="Related tools and guides" maxItems={3} showDescriptions={true} />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
