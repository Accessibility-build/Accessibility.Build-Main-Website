import Link from "next/link"

type CriterionLink = {
  href: string
  label: string
  note: string
}

/**
 * A short list of the WCAG success criteria a tool or guide checks, linked to
 * their criterion pages, with an optional pointer to the matching service.
 * Search Console (Dec 2026) showed many criterion pages crawled but not
 * indexed; links from the most-visited pages tell search engines they matter.
 */
export function CriteriaLinks({
  id,
  title,
  intro,
  items,
  service,
}: {
  id: string
  title: string
  intro: string
  items: CriterionLink[]
  service?: { href: string; label: string; text: string }
}) {
  return (
    <section aria-labelledby={id} className="mt-16 rounded-lg border bg-background/80 p-6 md:p-8">
      <h2 id={id} className="text-2xl font-bold tracking-tight">
        {title}
      </h2>
      <p className="mt-3 max-w-3xl text-muted-foreground">{intro}</p>
      <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.href} className="rounded-lg border p-4">
            <Link
              href={item.href}
              className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {item.label}
            </Link>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.note}</p>
          </li>
        ))}
      </ul>
      {service ? (
        <p className="mt-6 text-sm text-muted-foreground">
          {service.text}{" "}
          <Link
            href={service.href}
            className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            {service.label}
          </Link>
        </p>
      ) : null}
    </section>
  )
}
