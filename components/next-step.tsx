import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { SiteScanHandoff } from "@/components/tools/site-scan-handoff"
import { cn } from "@/lib/utils"

/**
 * The step a reader can take when a reference page, guide or study ends.
 *
 * Always the free single-page scan first (the handoff form keeps the address in
 * sessionStorage, so no crawlable query strings are created), then at most two
 * contextual links: the tool that does what the page is about, and one service
 * or product named specifically with its real price. Never a bare "contact us".
 *
 * Server component. With no props it renders the scan field alone. A page about
 * something a web page scan cannot check (PDF files, say) passes scan={false}
 * and gets the heading, body and links without the field.
 */

export interface NextStepLink {
  /** Visible link text. Name the destination, and its real price when it has one. */
  label: string
  href: string
  /** One line on what the reader gets there. */
  description: string
}

interface NextStepProps {
  /** Where the strip sits, for analytics: "wcag_criterion", "guide" and so on. */
  source?: string
  heading?: string
  body?: string
  /** Heading level, so the strip fits the outline of the page it is placed in. */
  headingLevel?: "h2" | "h3"
  /** One contextual link, or a tool and a service together. Entries after the second are dropped. */
  link?: NextStepLink | NextStepLink[]
  /** False leaves the scan field out, for pages whose subject is not a web page. Needs a link. */
  scan?: boolean
  className?: string
}

const DEFAULT_HEADING = "Check a page of your own"
const DEFAULT_BODY =
  "Paste the address of a live page to see which WCAG failures an automated scan finds on it. Automated checks cover only part of WCAG, so read a clean result as a starting point and test the rest by hand."

function NextStepLinkCard({ link }: { link: NextStepLink }) {
  return (
    <>
      <Link
        href={link.href}
        className="group inline-flex min-h-6 items-center gap-2 rounded-sm font-semibold text-foreground underline decoration-2 underline-offset-4 hover:decoration-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {link.label}
        <ArrowRight
          className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          aria-hidden="true"
        />
      </Link>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{link.description}</p>
    </>
  )
}

export function NextStep({
  source = "next_step",
  heading,
  body,
  headingLevel = "h2",
  link,
  scan = true,
  className,
}: NextStepProps) {
  const links = (Array.isArray(link) ? link : link ? [link] : []).slice(0, 2)
  const cardClass = "rounded-xl border border-border bg-background p-5"
  const Heading = headingLevel

  // Nothing to offer: no field and no link.
  if (!scan && links.length === 0) return null

  return (
    <div className={cn("not-prose", className)} data-next-step={source}>
      {scan ? (
        <SiteScanHandoff
          source={source}
          heading={heading ?? DEFAULT_HEADING}
          body={body ?? DEFAULT_BODY}
          headingLevel={headingLevel}
        />
      ) : (
        <div>
          <Heading className="text-2xl font-bold tracking-tight text-foreground">{heading ?? "Next step"}</Heading>
          {body ? <p className="mt-2 max-w-3xl leading-relaxed text-muted-foreground">{body}</p> : null}
        </div>
      )}
      {links.length === 1 ? (
        <div className={cn("mt-3", cardClass)}>
          <NextStepLinkCard link={links[0]} />
        </div>
      ) : null}
      {links.length > 1 ? (
        <ul className="mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
          {links.map((item) => (
            <li key={item.href} className={cardClass}>
              <NextStepLinkCard link={item} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
