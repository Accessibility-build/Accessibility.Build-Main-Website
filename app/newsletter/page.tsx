import Link from "next/link"
import { NewsletterSignup } from "@/components/newsletter-signup"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { company } from "@/lib/company"
import { createMetadata } from "@/lib/metadata"

export const metadata = createMetadata({
  title: "Accessibility Newsletter: Research, WCAG and Law Updates",
  path: "/newsletter",
  description:
    "An occasional email from Khushwant Parihar when there is new accessibility research, a WCAG or law change, or a new tool. Double opt-in. Every email has an unsubscribe link.",
  keywords: ["accessibility newsletter", "WCAG updates email", "accessibility research updates", "web accessibility news"],
})

const linkClass = "underline underline-offset-4 hover:text-primary"

export default function NewsletterPage() {
  return (
    <>
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: "https://accessibility.build" },
          { name: "Newsletter", url: "https://accessibility.build/newsletter" },
        ]}
      />
      <div className="bg-background">
        <section className="border-b bg-slate-950 text-white">
          <div className="container-wide py-16 lg:py-20">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase text-teal-300">Newsletter</p>
              {/* The brand name never breaks across lines, so the heading scales with the viewport instead. */}
              <h1 className="mt-3 text-[clamp(1.5rem,7.5vw,3rem)] font-semibold leading-tight">
                The <span className="whitespace-nowrap">Accessibility.build</span> Brief
              </h1>
              <p className="mt-6 text-xl leading-8 text-slate-300">
                An email from me, {company.legalOperator}, when I have published something worth your time. It is sent
                occasionally and has no fixed schedule.
              </p>
            </div>
          </div>
        </section>

        <div className="container-wide max-w-3xl space-y-14 py-14 lg:py-16">
          <section aria-labelledby="subscribe-heading" className="rounded-lg border bg-card p-6 sm:p-8">
            <h2 id="subscribe-heading" className="text-2xl font-semibold">
              Subscribe
            </h2>
            <p className="mt-3 leading-7 text-muted-foreground">
              Enter your email address. I will send one email with a link to confirm it, and you are on the list only
              after you confirm.
            </p>
            <NewsletterSignup
              source="other"
              compact={true}
              placeholder="Email address"
              inputLabel="Email address for the newsletter"
              buttonText="Subscribe"
              className="mt-5 max-w-xl [&_input]:h-11 [&_button]:h-11"
            />
          </section>

          <section aria-labelledby="what-heading">
            <h2 id="what-heading" className="text-2xl font-semibold">
              What I send
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              I write when there is something new on the site that is worth an email. That is one of three things:
            </p>
            <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-muted-foreground">
              <li>
                <strong className="text-foreground">Original research.</strong> A new study or dataset in the{" "}
                <Link href="/research" className={linkClass}>
                  research section
                </Link>
                , such as the review of{" "}
                <Link href="/research/government-pdf-accessibility-2026" className={linkClass}>
                  US government PDFs
                </Link>{" "}
                or the test of{" "}
                <Link href="/research/wcag-2-2-eu-retail-2026" className={linkClass}>
                  European online shops against WCAG 2.2
                </Link>
                .
              </li>
              <li>
                <strong className="text-foreground">Changes to standards and law.</strong> What changed and what it
                means for your work, on subjects the site already follows, such as the{" "}
                <Link href="/wcag-3" className={linkClass}>
                  WCAG 3.0 drafts
                </Link>{" "}
                and the{" "}
                <Link href="/research/european-accessibility-act" className={linkClass}>
                  European Accessibility Act
                </Link>
                .
              </li>
              <li>
                <strong className="text-foreground">New tools and guides.</strong> A new{" "}
                <Link href="/tools" className={linkClass}>
                  accessibility tool
                </Link>
                , an{" "}
                <Link href="/guides" className={linkClass}>
                  implementation guide
                </Link>
                , a{" "}
                <Link href="/recipes" className={linkClass}>
                  recipe
                </Link>{" "}
                or an article on the{" "}
                <Link href="/blog" className={linkClass}>
                  blog
                </Link>
                .
              </li>
            </ul>
            <p className="mt-4 leading-7 text-muted-foreground">
              An email may also tell you about a service, course or template I sell. There is no fixed schedule, so
              some months you will hear nothing.
            </p>
          </section>

          <section aria-labelledby="confirm-heading">
            <h2 id="confirm-heading" className="text-2xl font-semibold">
              How signing up works
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              The list uses double opt-in, so nobody can add your address without you.
            </p>
            <ol className="mt-4 list-decimal space-y-2 pl-6 leading-7 text-muted-foreground">
              <li>You enter your address in the form on this page, in the footer or on the blog.</li>
              <li>I send one email to that address with a confirmation link. The link works for seven days.</li>
              <li>
                The link opens a page with a button. You are subscribed when you press it. If you ignore the email,
                you are not added to the list.
              </li>
            </ol>
            <p className="mt-4 leading-7 text-muted-foreground">
              If the same address is entered again before it is confirmed, it gets at most one confirmation email a
              day.
            </p>
          </section>

          <section aria-labelledby="leave-heading">
            <h2 id="leave-heading" className="text-2xl font-semibold">
              How to unsubscribe
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Every email I send to this list has an unsubscribe link in its footer. It opens a page with one button.
              Press it and that address gets no more newsletter issues or announcements. If your mail app shows its own
              unsubscribe button, that works too.
            </p>
            <p className="mt-4 leading-7 text-muted-foreground">
              Unsubscribing does not stop receipts or course access emails for things you buy, because those are not
              marketing. You can subscribe again here at any time.
            </p>
          </section>

          <section aria-labelledby="data-heading">
            <h2 id="data-heading" className="text-2xl font-semibold">
              What I store
            </h2>
            <p className="mt-4 leading-7 text-muted-foreground">
              Your email address, when and where on the site you signed up, and the IP address and browser user agent
              of that request, which is how I tell real sign-ups from bots. The{" "}
              <Link href="/privacy" className={linkClass}>
                privacy policy
              </Link>{" "}
              has the details. Questions go to{" "}
              <a href={`mailto:${company.privacyEmail}`} className={linkClass}>
                {company.privacyEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </>
  )
}
