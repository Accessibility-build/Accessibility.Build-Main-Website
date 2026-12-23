import Link from "next/link"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { createMetadata } from "@/lib/metadata"
import { company } from "@/lib/company"
import { SIGNATURE_NOTE, allowGuides } from "@/lib/bot/allow"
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
                The fetcher behind the accessibility tools on <span className="whitespace-nowrap">Accessibility.build</span>. It loads a page when a person asks one of our tools to check it, or once a day when someone has asked us to keep watching that page.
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
              It does not crawl the web, follow links from one site to another, or build a search index. The one tool that visits more than the page it was given is the audit scope checker, which lists the pages of the single site it was asked about. We do not use the pages it fetches to train AI models. Some tools send part of a page, such as an image, to an AI provider to produce the result the person asked for; our <Link href="/privacy" className="underline underline-offset-4">privacy policy</Link> describes that.
            </p>
            <h3 className="mt-6 text-lg font-semibold">Repeat visits, when a page is being monitored</h3>
            <p className="mt-2 leading-7 text-muted-foreground">
              Someone with an account can ask us to monitor a page. We then request that page once a day, and load it in our browser to check it when it has changed, and at least once a month. We do not ask them to prove that the site is theirs, so on these visits your robots.txt decides: we read it before each daily visit and follow it in full, including rules for all bots. If it tells us to stay away, we stop at once. If your site refuses us in another way, we try twice more and then stop. So if you see {BOT_NAME} come back every day and do not want it to, add the lines under <a href="#robots" className="underline underline-offset-4">robots.txt</a>.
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

          <section id="verify" aria-labelledby="verify-heading" className="scroll-mt-24">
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

          <section id="robots" aria-labelledby="robots-heading" className="scroll-mt-24">
            <h2 id="robots-heading" className="text-2xl font-semibold">robots.txt</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              {BOT_NAME} reads your robots.txt before it loads a page. To keep it out of your whole site:
            </p>
            <Code>{`User-agent: ${BOT_NAME}
Disallow: /`}</Code>
            <ul className="mt-4 list-disc space-y-2 pl-6 leading-7 text-muted-foreground">
              <li>
                <strong className="text-foreground">A page a person asked us to check now</strong> follows any group that names {BOT_NAME}. A general <code className="font-mono text-sm">User-agent: *</code> group does not stop it: a person asked for that one page, the way they would open it in their own browser. This is how other user-requested fetchers, such as Google&apos;s, treat robots.txt.
              </li>
              <li>
                <strong className="text-foreground">A page we return to because it is being monitored</strong> follows the group that names {BOT_NAME}, or the <code className="font-mono text-sm">*</code> group if there is none.
              </li>
              <li>
                <strong className="text-foreground">Pages the scope checker finds by itself</strong> follow the group that names {BOT_NAME}, or the <code className="font-mono text-sm">*</code> group if there is none, and its Crawl-delay (up to 10 seconds; a longer delay simply ends the crawl sooner).
              </li>
              <li>If your robots.txt is missing or cannot be read, we go ahead.</li>
            </ul>
          </section>

          <section id="allow" aria-labelledby="allow-heading" className="scroll-mt-24">
            <h2 id="allow-heading" className="text-2xl font-semibold">How to let it in</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              If you want one of our tools or page monitoring to work on your site and something is keeping {BOT_NAME} out, change whichever of these is doing it.
            </p>
            {[...allowGuides("robots"), ...allowGuides("firewall")].map((guide) => (
              <div key={guide.title}>
                <h3 className="mt-8 text-lg font-semibold">{guide.title}</h3>
                <ol className="mt-3 list-decimal space-y-3 pl-6 leading-7 text-muted-foreground">
                  {guide.steps.map((step) => (
                    <li key={step.text}>
                      {step.text}
                      {step.copy && <Code>{step.copy.value}</Code>}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
            <p className="mt-6 leading-7 text-muted-foreground">{SIGNATURE_NOTE} See <a href="#verify" className="underline underline-offset-4">how to verify it</a>.</p>
          </section>

          <section aria-labelledby="rate-heading">
            <h2 id="rate-heading" className="text-2xl font-semibold">How much it asks of your server</h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Most tools load one page, with its resources, per check. The scope checker requests one page at a time, never several at once, and stops after the page limit the person sets (at most 1,000) or about two minutes, whichever comes first. A monitored page gets one plain request a day, after one for robots.txt, plus a full load at most once a day when it changes (once more if we need to confirm a new problem). The person monitoring it can also ask for a check between those. If a check fails, we try again after six hours, and stop after the third failure in a row. Every tool is rate limited per visitor.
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
