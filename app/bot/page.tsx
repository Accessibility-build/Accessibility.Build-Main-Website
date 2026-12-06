import Link from "next/link"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { createMetadata } from "@/lib/metadata"
import { company } from "@/lib/company"
import { BOT_INFO_URL, BOT_NAME, BOT_TOKEN, BOT_USER_AGENT, KEY_DIRECTORY_PATH, SIGNATURE_AGENT, browserBotUserAgent } from "@/lib/bot/identity"

export const metadata = createMetadata({
  title: "AccessibilityBuildBot: Our Accessibility Checker's Crawler",
  path: "/bot",
  description:
    "What AccessibilityBuildBot is, when it visits a site, how to verify it with Web Bot Auth, and how to allow or block it in robots.txt.",
  keywords: ["AccessibilityBuildBot", "accessibility checker user agent", "Web Bot Auth", "robots.txt accessibility bot"],
})

const KEY_DIRECTORY_URL = `${SIGNATURE_AGENT}${KEY_DIRECTORY_PATH}`
const SAMPLE_BROWSER_UA = browserBotUserAgent("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36")

const tools = [
  { name: "URL accessibility auditor and free scan", href: "/tools/url-accessibility-auditor" },
  { name: "Website vision simulator", href: "/tools/website-vision-simulator" },
  { name: "Screen reader simulator", href: "/tools/screen-reader-simulator" },
  { name: "Focus order checker", href: "/tools/focus-order-checker" },
  { name: "Alt text checker and generator", href: "/tools/alt-text-checker" },
  { name: "Dark mode contrast checker", href: "/tools/dark-mode-contrast-checker" },
  { name: "Mobile accessibility checker", href: "/tools/mobile-accessibility-checker" },
  { name: "Overlay detector", href: "/tools/overlay-detector" },
  { name: "Readability checker", href: "/tools/readability-checker" },
  { name: "Heading structure analyzer", href: "/tools/heading-analyzer" },
  { name: "Accessibility statement checker", href: "/tools/accessibility-statement-checker" },
  { name: "Audit scope checker (crawls one site)", href: "/tools/scope-checker" },
]

function Code({ children }: { children: string }) {
  return (
    <pre className="mt-3 whitespace-pre-wrap break-all rounded-md border bg-muted/50 p-4 font-mono text-sm leading-6">
      <code>{children}</code>
    </pre>
  )
}

export default function BotPage() {
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: BOT_NAME, url: BOT_INFO_URL },
        ]}
      />
      <div className="bg-background">
        <section className="border-b bg-slate-950 text-white">
          <div className="container-wide py-16 lg:py-20">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase text-teal-300">For site owners</p>
              <h1 className="mt-3 text-[clamp(1.5rem,8vw,3rem)] font-semibold leading-tight">{BOT_NAME}</h1>
              <p className="mt-6 text-xl leading-8 text-slate-300">
                The fetcher behind the accessibility tools on <span className="whitespace-nowrap">Accessibility.build</span>. It loads a page only when a person asks one of our tools to check it.
              </p>
            </div>
          </div>
        </section>

        <div className="container-wide max-w-3xl space-y-14 py-14 lg:py-16">
          <section aria-labelledby="what-heading">
            <h2 id="what-heading" className="text-2xl font-semibold">What it does</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              When someone enters an address into one of our tools, {BOT_NAME} loads that page the way a browser does (the HTML, then its stylesheets, scripts, images and fonts), runs accessibility checks on it, and shows the result to that person. The tools that use it:
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {tools.map((tool) => (
                <li key={tool.href}>
                  <Link href={tool.href} className="underline underline-offset-4 hover:text-primary">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 leading-7 text-muted-foreground">
              It does not crawl the web on a schedule, follow links from one site to another, or build a search index. The one tool that visits more than the page it was given is the audit scope checker, which lists the pages of the single site it was asked about. We do not use the pages it fetches to train AI models. Some tools send part of a page, such as an image, to an AI provider to produce the result the person asked for; our <Link href="/privacy" className="underline underline-offset-4">privacy policy</Link> describes that.
            </p>
          </section>

          <section aria-labelledby="ua-heading">
            <h2 id="ua-heading" className="text-2xl font-semibold">How to recognise it</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Every request carries the token <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">{BOT_TOKEN}</code> in its user agent. Plain HTTP requests send:
            </p>
            <Code>{BOT_USER_AGENT}</Code>
            <p className="mt-4 leading-7 text-muted-foreground">
              Pages loaded in our headless browser keep the browser&apos;s own user agent, so your site can still pick the right layout, with the same token added. For example:
            </p>
            <Code>{SAMPLE_BROWSER_UA}</Code>
          </section>

          <section aria-labelledby="verify-heading">
            <h2 id="verify-heading" className="text-2xl font-semibold">How to verify it</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              A user agent can be copied, so every request is also signed with{" "}
              <a href="https://developers.cloudflare.com/bots/reference/bot-verification/web-bot-auth/" className="underline underline-offset-4" target="_blank" rel="noopener noreferrer">
                Web Bot Auth
              </a>{" "}
              (HTTP Message Signatures, RFC 9421, with an Ed25519 key). The tools run on serverless infrastructure, so there is no fixed IP range to allow; the signature is the reliable check. Each request has these headers:
            </p>
            <Code>{`Signature-Agent: "${SIGNATURE_AGENT}"
Signature-Input: sig1=("@authority" "signature-agent");created=...;expires=...;keyid="...";alg="ed25519";nonce="...";tag="web-bot-auth"
Signature: sig1=:...:`}</Code>
            <p className="mt-4 leading-7 text-muted-foreground">
              Signatures are valid for 60 seconds and cover the host being requested. The public key is published, signed, at{" "}
              <a href={KEY_DIRECTORY_URL} className="break-all underline underline-offset-4">{KEY_DIRECTORY_URL}</a>. Sites behind Cloudflare can verify it automatically once the bot is listed as verified.
            </p>
          </section>

          <section aria-labelledby="robots-heading">
            <h2 id="robots-heading" className="text-2xl font-semibold">robots.txt</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              {BOT_NAME} reads your robots.txt before it loads a page. To keep it out of your whole site:
            </p>
            <Code>{`User-agent: ${BOT_NAME}
Disallow: /`}</Code>
            <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-muted-foreground">
              <li>
                <strong className="text-foreground">A page a person asked us to check</strong> follows any group that names {BOT_NAME}. A general <code className="font-mono text-sm">User-agent: *</code> group does not stop it: a person asked for that one page, the way they would open it in their own browser. This is how other user-requested fetchers, such as Google&apos;s, treat robots.txt.
              </li>
              <li>
                <strong className="text-foreground">Pages the scope checker finds by itself</strong> follow the group that names {BOT_NAME}, or the <code className="font-mono text-sm">*</code> group if there is none, and its Crawl-delay (up to 10 seconds; a longer delay simply ends the crawl sooner).
              </li>
              <li>If your robots.txt is missing or cannot be read, we go ahead.</li>
            </ul>
          </section>

          <section aria-labelledby="rate-heading">
            <h2 id="rate-heading" className="text-2xl font-semibold">How much it asks of your server</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Most tools load one page, with its resources, per check. The scope checker requests one page at a time, never several at once, and stops after the page limit the person sets (at most 1,000) or about two minutes, whichever comes first. Every tool is rate limited per visitor.
            </p>
          </section>

          <section aria-labelledby="contact-heading" className="border-t pt-10">
            <h2 id="contact-heading" className="text-2xl font-semibold">Contact</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              If {BOT_NAME} is causing a problem for your site, email{" "}
              <a href={`mailto:${company.email}?subject=AccessibilityBuildBot`} className="underline underline-offset-4">{company.email}</a>{" "}
              with the subject &ldquo;AccessibilityBuildBot&rdquo; and, if you can, the times and URLs from your logs.
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
