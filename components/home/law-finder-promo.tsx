import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getLawsByRegion } from "@/lib/law-finder/catalog"
import { GROUP_LABELS, GROUP_ORDER, type Group } from "@/lib/law-finder/types"

// Home page section for the Accessibility Law Finder. Smaller than the auditor
// section above it: one question, one button, and the three answers the tool
// gives. The number of laws and the places covered are counted from the same
// catalog the tool reads, so nothing here goes stale when a law is added.

const GROUP_MEANING: Record<Group, string> = {
  likely: "The law's text, or its regulator's guidance, covers an organisation that gave your answers.",
  may: "An answer leaves a condition open, or courts decide how far the law reaches.",
  not: "An answer you gave puts you outside the scope the law states.",
}

// Never colour alone: each row carries its own label.
const GROUP_MARK: Record<Group, string> = {
  likely: "border-l-blue-700 dark:border-l-blue-300",
  may: "border-l-amber-600 dark:border-l-amber-300",
  not: "border-l-slate-500 dark:border-l-slate-400",
}

export function LawFinderPromo() {
  const regions = getLawsByRegion()
  const lawCount = regions.reduce((total, region) => total + region.laws.length, 0)

  return (
    <section className="container-wide py-16 lg:py-20" aria-labelledby="law-finder-heading">
      <div className="relative border">
        <span className="absolute -left-px -top-px h-8 w-8 border-l-2 border-t-2 border-primary" aria-hidden="true" />
        <span className="absolute -bottom-px -right-px h-8 w-8 border-b-2 border-r-2 border-a11y-teal" aria-hidden="true" />

        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="min-w-0 p-6 sm:p-8 lg:p-10">
            <p className="inline-flex items-center gap-2 text-sm font-semibold uppercase text-primary">
              <span className="h-2.5 w-2.5 bg-a11y-teal" aria-hidden="true" />
              Free tool · Accessibility Law Finder
            </p>
            <h2 id="law-finder-heading" className="mt-3 max-w-xl text-3xl font-semibold leading-tight sm:text-4xl">
              Which accessibility laws apply to you?
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
              Answer a few questions about where your organisation is, who it serves and what it offers. The finder sorts {lawCount} laws and
              rules into three groups and gives the reason for each one.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild className="w-fit">
                <Link href="/tools/accessibility-law-finder">
                  Find the laws that apply <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <p className="text-sm text-muted-foreground">No account. Nothing you enter leaves your browser.</p>
            </div>
            <p className="mt-7 max-w-xl border-t pt-5 text-sm leading-6 text-muted-foreground">
              <span className="font-semibold text-foreground">Covers: </span>
              {regions.map((region) => `${region.label} (${region.laws.length})`).join(", ")}. Guidance, not legal advice.
            </p>
          </div>

          <div className="min-w-0 border-t bg-muted/30 p-6 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
            <p className="font-mono text-xs font-semibold uppercase text-muted-foreground">Every law lands in one of three groups</p>
            <ul className="mt-5 list-none space-y-4 p-0">
              {GROUP_ORDER.map((group) => (
                <li key={group} className={`border border-l-4 bg-background p-4 ${GROUP_MARK[group]}`}>
                  <p className="font-semibold">{GROUP_LABELS[group]}</p>
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{GROUP_MEANING[group]}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
