import Link from "next/link"
import { ArrowRight, ExternalLink } from "lucide-react"
import { MONITORING_PATH, WHY, eventText, reportPath, type PageDetail } from "@/lib/monitoring/view"
import { cn } from "@/lib/utils"
import { PageControls, PageSettings } from "./page-controls"
import { Figure, Screen, Trail } from "./parts"
import { ScoreChart } from "./score-chart"
import { focus, inlineLink, muted, plural, quietButton, strip } from "./styles"
import { When } from "./when"

const IMPACT = {
  critical: { label: "Critical", dot: "bg-red-600" },
  serious: { label: "Serious", dot: "bg-orange-500" },
  moderate: { label: "Moderate", dot: "bg-amber-400" },
  minor: { label: "Minor", dot: "bg-sky-500" },
}
/** Problems listed before "in the full report". */
const PROBLEMS_SHOWN = 8

/** /dashboard/monitoring/<id>: everything about one monitored page. */
export function PageDetailView({ detail }: { detail: PageDetail }) {
  const { page, audits, events, problems, milder, next } = detail
  const moved = page.score !== null && page.scoreBefore !== null && page.score !== page.scoreBefore
  const latest = audits[0]

  return (
    <Screen>
      <Trail items={[{ label: "Page monitoring", href: MONITORING_PATH }]} />
      <h1 className="break-words text-3xl font-semibold tracking-tight text-slate-950 dark:text-white">{page.name}</h1>
      <a href={page.url} target="_blank" rel="noopener noreferrer" className={cn(inlineLink, "mt-2 inline-flex max-w-full items-center gap-1.5 break-all text-sm")}>
        {page.url}
        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>

      <PageControls detail={detail} />

      <dl className={cn(strip, "mt-4 bg-white dark:bg-slate-950")}>
        <Figure label="Score" words={page.score === null} note={moved ? `Was ${page.scoreBefore} in the audit before` : page.scoreBefore !== null ? "Same as the audit before" : undefined}>
          {page.score === null ? "None yet" : <>{page.score}<span className="text-base font-normal text-slate-600 dark:text-slate-400"> of 100</span></>}
        </Figure>
        <Figure label="Critical and serious problems" words={!page.lastAuditId} note={page.lastAuditId ? `${page.critical} critical, ${page.serious} serious` : undefined}>{page.lastAuditId ? page.critical + page.serious : "None yet"}</Figure>
        <Figure label="Last check" words>{page.lastCheckedAt ? <When at={page.lastCheckedAt} /> : "None yet"}</Figure>
        <Figure label="Next full audit" words note={page.status === "paused" ? undefined : next.kind === "by" ? "Sooner if the page changes" : next.kind === "from" ? "The page has changed" : undefined}>
          {page.status === "paused" ? "Paused" : next.kind === "soon" ? "Within about 15 minutes" : <>{next.kind === "by" ? "By " : ""}<When at={next.at} day /></>}
        </Figure>
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0 space-y-12">
          <section aria-labelledby="problems-title">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <h2 id="problems-title" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">Critical and serious problems</h2>
              {latest && (
                <Link href={reportPath(page.id, latest.auditId)} className={quietButton}>
                  Open the full report
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
            {!latest ? (
              <p className={cn(muted, "mt-3")}>They are listed here after the first audit.</p>
            ) : problems.length === 0 ? (
              <p className="mt-3 max-w-2xl leading-relaxed text-slate-700 dark:text-slate-300">None found in the latest audit. Automated checks cover part of WCAG, so test by hand too.</p>
            ) : (
              <ul role="list" className="mt-4 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {problems.slice(0, PROBLEMS_SHOWN).map((problem) => (
                  <li key={problem.ruleId} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3">
                    <p className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-2 gap-y-1 break-words font-medium leading-relaxed text-slate-950 dark:text-white">
                      {problem.title}
                      {problem.isNew && <span className="rounded-full border border-blue-300 bg-blue-50 px-2 text-xs font-semibold leading-5 text-blue-900 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-200">New</span>}
                    </p>
                    <p className="flex items-center gap-x-3 text-sm text-slate-600 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5"><span className={cn("h-2 w-2 shrink-0 rounded-full", IMPACT[problem.impact].dot)} aria-hidden="true" />{IMPACT[problem.impact].label}</span>
                      <span>{plural(problem.nodeCount, "element")}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
            {latest && (problems.length > PROBLEMS_SHOWN || milder > 0) && (
              <p className={cn(muted, "mt-3")}>
                {[problems.length > PROBLEMS_SHOWN ? `${problems.length - PROBLEMS_SHOWN} more like these` : "", milder > 0 ? `${milder} moderate or minor` : ""].filter(Boolean).join(" and ")} in the full report.
              </p>
            )}
          </section>

          <section aria-labelledby="audits-title">
            <h2 id="audits-title" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">Score over time</h2>
            {audits.length === 0 ? (
              <p className={cn(muted, "mt-2")}>The first audit starts the record.</p>
            ) : (
              <>
                {audits.length > 1 ? <div className="mt-1"><ScoreChart audits={audits} /></div> : <p className={cn(muted, "mt-1")}>One audit so far. The chart starts with the second.</p>}
                <div role="region" aria-label="Audits of this page" tabIndex={0} className={cn("relative mt-6 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800", focus)}>
                  <table className="w-full min-w-[38rem] text-left text-sm">
                    <caption className="sr-only">Audits of this page, newest first</caption>
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Audit</th>
                        <th scope="col" className="px-4 py-3 font-semibold">Why</th>
                        <th scope="col" className="px-4 py-3 text-right font-semibold">Score</th>
                        <th scope="col" className="px-4 py-3 text-right font-semibold">Critical and serious</th>
                        <th scope="col" className="px-4 py-3 text-right font-semibold">New</th>
                        <th scope="col" className="px-4 py-3 text-right font-semibold">No longer found</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {audits.map((audit) => (
                        <tr key={audit.auditId} className="text-slate-700 dark:text-slate-300">
                          <th scope="row" className="whitespace-nowrap px-4 py-1 font-medium">
                            <Link href={reportPath(page.id, audit.auditId)} className={cn(inlineLink, "inline-flex min-h-11 items-center")}><When at={audit.at} /></Link>
                          </th>
                          <td className="px-4 py-2">{WHY[audit.why]}</td>
                          <td className="px-4 py-2 text-right font-semibold tabular-nums text-slate-950 dark:text-white">{audit.score}</td>
                          <td className="px-4 py-2 text-right tabular-nums">{audit.critical + audit.serious}</td>
                          <td className="px-4 py-2 text-right tabular-nums">{audit.added ?? <NotApplicable />}</td>
                          <td className="px-4 py-2 text-right tabular-nums">{audit.gone ?? <NotApplicable />}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>

        <div className="min-w-0 space-y-10 lg:border-l lg:border-slate-200 lg:pl-8 dark:lg:border-slate-800">
          <PageSettings detail={detail} />
          <section aria-labelledby="log-title">
            <h2 id="log-title" className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">Activity</h2>
            {events.length === 0 ? (
              <p className={cn(muted, "mt-2")}>Nothing yet. Days with no change are not listed.</p>
            ) : (
              <ul role="list" className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
                {events.map((event) => (
                  <li key={event.id} className="py-3 text-sm leading-relaxed">
                    <p className="break-words text-slate-800 dark:text-slate-200">{eventText(event)}</p>
                    <p className="text-slate-600 dark:text-slate-400"><When at={event.at} /></p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Screen>
  )
}

/** The first audit has nothing before it to compare with. */
function NotApplicable() {
  return <><span aria-hidden="true">-</span><span className="sr-only">Not applicable</span></>
}
