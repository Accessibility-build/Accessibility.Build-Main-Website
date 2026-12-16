import type { ReactNode } from "react"
import { ArrowRight, CheckCircle2, CircleDot } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { PageByline } from "@/components/seo/page-byline"
import { GuideToc, type GuideTocEntry } from "@/components/guides/guide-toc"
import { cn } from "@/lib/utils"

/**
 * Layout shared by the long-form guides: a hero with an "At a glance" card, then
 * a sticky "On this page" rail beside the content.
 *
 * One container matches the site header's width, so the hero, rail and content
 * line up with it. Text keeps a readable measure (max-w-3xl, about 80
 * characters); tables, code, card grids and live demos use the full column.
 */

export type { GuideTocEntry }

export const guideContainer = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[90rem]"

export interface GuideGlance {
  /** "done": what you get or what good looks like. "todo": what is still the reader's job. */
  groups: { kind: "done" | "todo"; title: ReactNode; items: ReactNode[] }[]
}

type BylineProps = Omit<Parameters<typeof PageByline>[0], "route" | "variant" | "align">

interface GuideHeroProps {
  route: string
  badge: ReactNode
  title: ReactNode
  /** The lead: one paragraph of inline text. */
  children: ReactNode
  glance?: GuideGlance
  /** Set when the guide has a live demo at #try-it. */
  demo?: boolean
  /** Id of the guide's checklist section, when it has one. */
  checklistId?: string
  byline?: BylineProps
  /** "div" when the lead brings its own <p> elements. */
  leadAs?: "p" | "div"
}

export function GuideHero({
  route,
  badge,
  title,
  children,
  glance,
  demo,
  checklistId,
  byline,
  leadAs: Lead = "p",
}: GuideHeroProps) {
  return (
    <header className={cn(guideContainer, "pb-12 pt-10 lg:pt-14")}>
      <div
        className={cn(
          glance &&
            "grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_27rem] xl:gap-16",
        )}
      >
        <div>
          <Badge variant="secondary" className="mb-4 px-3 py-1 text-sm">
            {badge}
          </Badge>
          <h1 className="max-w-3xl text-balance text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl lg:text-5xl">
            {title}
          </h1>
          <Lead className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground [&_a]:font-medium [&_a]:text-blue-700 [&_a]:underline [&_a]:underline-offset-4 dark:[&_a]:text-blue-300">
            {children}
          </Lead>
          {demo || checklistId ? (
            <div className="mt-6 flex flex-wrap gap-3">
              {demo ? (
                <Button asChild size="lg" className="gap-2">
                  <a href="#try-it">
                    Try the live demo
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              ) : null}
              {checklistId ? (
                <Button asChild size="lg" variant="outline">
                  <a href={`#${checklistId}`}>Jump to the checklist</a>
                </Button>
              ) : null}
            </div>
          ) : null}
          <PageByline route={route} variant="hero" align="start" {...byline} />
        </div>

        {glance ? (
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-900">
            <h2 className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              At a glance
            </h2>
            {glance.groups.map((group, i) => {
              const Icon = group.kind === "done" ? CheckCircle2 : CircleDot
              return (
                <div
                  key={i}
                  className={cn(i === 0 ? "mt-4" : "mt-5 border-t border-slate-200 pt-5 dark:border-slate-700")}
                >
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{group.title}</h3>
                  <ul className="mt-2 space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300 [&_a]:font-medium [&_a]:text-blue-700 [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-blue-300">
                    {group.items.map((item, j) => (
                      <li key={j} className="flex gap-2">
                        <Icon
                          className={cn(
                            "mt-0.5 h-4 w-4 shrink-0",
                            group.kind === "done"
                              ? "text-green-700 dark:text-green-400"
                              : "text-blue-700 dark:text-blue-400",
                          )}
                          aria-hidden="true"
                        />
                        {/* One flex item, so text and inline code flow together. */}
                        <span className="min-w-0">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        ) : null}
      </div>
    </header>
  )
}

/** The rail and the guide's sections. */
export function GuideBody({ toc, children }: { toc: GuideTocEntry[]; children: ReactNode }) {
  return (
    <div className={guideContainer}>
      <div className="border-t border-slate-200 pb-8 pt-12 dark:border-slate-800 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 xl:grid-cols-[15rem_minmax(0,1fr)] xl:gap-16">
        <GuideToc entries={toc} />
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  )
}

// Text blocks and callouts keep the reading measure; everything else may go wide.
const readable = [
  "[&>:is(p,ul,ol,dl)]:max-w-3xl",
  "[&>div:has(>p)]:max-w-3xl",
  "[&_.prose>:is(p,ul,ol,dl,h3,h4,blockquote)]:max-w-3xl",
  "[&_.prose>div:has(>p)]:max-w-3xl",
].join(" ")

// Long button labels would push the page sideways on a phone or with large text, so let them wrap.
const wrapButtons =
  "[&_a.whitespace-nowrap]:h-auto [&_a.whitespace-nowrap]:min-h-11 [&_a.whitespace-nowrap]:whitespace-normal [&_a.whitespace-nowrap]:py-2"

export function GuideSection({
  id,
  wide = false,
  children,
}: {
  id?: string
  /** For a section that lays out its own columns, such as a live demo or the closing call to action. */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-slate-200 py-12 first:border-t-0 first:pt-0 dark:border-slate-800"
    >
      <div className={wide ? wrapButtons : readable}>{children}</div>
    </section>
  )
}

/** Below the guide body: related links, lined up with the same container. */
export function GuideAfter({ children }: { children: ReactNode }) {
  return <section className={cn(guideContainer, "pb-16")}>{children}</section>
}
