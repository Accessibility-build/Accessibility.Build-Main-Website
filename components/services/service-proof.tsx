import Image from "next/image"
import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowRight, CalendarDays } from "lucide-react"
import { company, founderCertifications } from "@/lib/company"

/**
 * Who does the work, and where to check it, shown above the pricing cards on
 * every service page.
 *
 * Everything here is read from lib/company.ts or restates what /methodology and
 * /about already say, so the block cannot drift from the published facts. A
 * credential shows an ID or a verify link only when company.ts holds one. Do
 * not add testimonials, client names, counts or guarantees to this component:
 * there are none to cite.
 */

const proofLinks = [
  {
    href: "/sample-audit-report",
    label: "Read a sample audit report",
    detail: "A fictional product, written up the way I write a real report.",
  },
  {
    href: "/methodology",
    label: "Read the methodology",
    detail: "How I scope, test, document and retest.",
  },
  {
    href: "/authors/khushwant-parihar",
    label: "See my profile and credentials",
    detail: "My background and the certifications I hold.",
  },
  {
    href: "/tools/url-accessibility-auditor",
    label: "Run the free scan first",
    detail: "An automated audit of one page. One free audit a day, no account needed.",
  },
]

interface ServiceProofProps {
  /** An extra paragraph for a market page, for example what the SEBI appointment form needs. */
  note?: ReactNode
}

export function ServiceProof({ note }: ServiceProofProps) {
  return (
    <section className="py-16" aria-labelledby="service-proof-heading">
      <div className="grid grid-cols-1 gap-10 border-y py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="min-w-0">
          <h2 id="service-proof-heading" className="text-sm font-semibold uppercase text-primary">
            Who does the work
          </h2>

          <div className="mt-5 flex items-start gap-5">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden border bg-muted">
              <Image
                src="/images/authors/khushwant-parihar.jpeg"
                alt=""
                fill
                sizes="80px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold">{company.legalOperator}</p>
              <p className="mt-1 text-muted-foreground">
                Founder and accessibility consultant,{" "}
                <span className="whitespace-nowrap">{company.brandName}</span>
              </p>
            </div>
          </div>

          <p className="mt-6 leading-7">
            I am the named practitioner responsible for the scope, the delivery and what the report says. If an
            engagement needs a specialist, I tell you during scoping.
          </p>
          {note ? <p className="mt-4 leading-7">{note}</p> : null}

          <h3 className="mt-8 text-sm font-semibold">Certifications</h3>
          <ul className="mt-3 space-y-4">
            {founderCertifications.map((credential) => (
              <li key={credential.name} className="border-l-2 border-primary pl-4">
                <p className="font-semibold">
                  {credential.name}
                  {credential.tag ? ` (${credential.tag})` : ""}
                </p>
                <p className="mt-1 text-sm leading-6 text-muted-foreground">
                  {credential.issuer}
                  {credential.issuerShort ? ` (${credential.issuerShort})` : ""}, {credential.issued}
                  {credential.credentialId ? `. Credential ID ${credential.credentialId}` : ""}
                  {credential.verifyUrl ? (
                    <>
                      .{" "}
                      <a
                        href={credential.verifyUrl}
                        className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
                      >
                        Verify this credential
                        <span className="sr-only"> ({credential.name})</span>
                      </a>
                    </>
                  ) : null}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold">Check before you choose a package</h3>
          <ul className="mt-3 divide-y border-y">
            {proofLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group flex items-start justify-between gap-4 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold underline-offset-4 group-hover:underline">{link.label}</span>
                    <span className="mt-1 block text-sm leading-6 text-muted-foreground">{link.detail}</span>
                  </span>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>

          {/* Shown only once company.bookingUrl is set in lib/company.ts. */}
          {company.bookingUrl ? (
            <a
              href={company.bookingUrl}
              className="mt-6 inline-flex min-h-11 items-center gap-2 border border-foreground px-4 py-2 text-sm font-semibold hover:bg-foreground hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Book a 20 minute call
            </a>
          ) : null}
        </div>
      </div>
    </section>
  )
}
