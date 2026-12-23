import Link from "next/link"
import { ArrowRight, Plus } from "lucide-react"
import { costSentence, monthOfCredits, monthSentence } from "@/lib/monitoring/rules"
import { NEW_MONITOR_PATH, byAttention, eventText, monitorPath, standing, stateOf, type MonitoredPage, type MonitoringHome } from "@/lib/monitoring/view"
import { cn } from "@/lib/utils"
import { Figure, Screen, StateBadge } from "./parts"
import { card, focus, inlineLink, muted, plural, primaryButton, strip } from "./styles"
import { When } from "./when"

/** /dashboard/monitoring: every page this account monitors, the ones that need its owner first. */
export function MonitoringHomeView({ home }: { home: MonitoringHome }) {
  const { pages, activity } = home
  const full = pages.length >= home.max
  const waiting = pages.filter((page) => stateOf(page) === "needs_you").length
  const audited = pages.filter((page) => page.lastAuditId)
  const month = monthOfCredits(pages.filter((page) => page.status === "active").map((page) => page.cadence), home.prices)
  const problems = audited.reduce((sum, page) => sum + page.critical + page.serious, 0)

  return (
    <Screen>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950 dark:text-white sm:text-4xl">Page monitoring</h1>
          <p className="mt-3 max-w-3xl leading-relaxed text-slate-600 dark:text-slate-400">We check your pages every day and email you when a new critical or serious problem appears.</p>
        </div>
        {pages.length > 0 && !full && (
          <Link href={NEW_MONITOR_PATH} className={primaryButton}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Monitor a page
          </Link>
        )}
      </div>

      {pages.length === 0 ? (
        <FirstPage home={home} />
      ) : (
        <>
          <dl className={cn(strip, "mt-8")}>
            <Figure label="Pages" note={full ? "Remove one to add another" : undefined}>
              {pages.length} <span className="text-base font-normal text-slate-600 dark:text-slate-400">of {home.max}</span>
            </Figure>
            <Figure label="Need you">{waiting}</Figure>
            <Figure label="Critical and serious problems" words={!audited.length} note={audited.length ? "In the latest audits" : undefined}>{audited.length ? problems.toLocaleString("en") : "None yet"}</Figure>
            <Figure label="Credits" note={<>{month.least > 0 && `Your pages use about ${month.least.toLocaleString("en")} to ${month.most.toLocaleString("en")} a month. `}<Link href="/pricing" className={inlineLink}>Add credits</Link></>}>{home.credits.toLocaleString("en")}</Figure>
          </dl>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
            <section aria-labelledby="pages-title" className="min-w-0">
              <h2 id="pages-title" className="text-xl font-semibold tracking-tight text-slate-950 dark:text-white">Your pages</h2>
              <ul role="list" className="mt-4 space-y-4">
                {byAttention(pages).map((page) => <PageRow key={page.id} page={page} />)}
              </ul>
            </section>

            <div className="min-w-0 lg:border-l lg:border-slate-200 lg:pl-8 dark:lg:border-slate-800">
              <section aria-labelledby="activity-title">
                <h2 id="activity-title" className="text-lg font-semibold tracking-tight text-slate-950 dark:text-white">Latest activity</h2>
                {activity.length === 0 ? (
                  <p className={cn(muted, "mt-2")}>Checks and audits will be listed here.</p>
                ) : (
                  <ul role="list" className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
                    {activity.map((event) => {
                      const page = pages.find((row) => row.id === event.monitorId)
                      return (
                        <li key={event.id} className="py-3 text-sm leading-relaxed">
                          {page && <Link href={monitorPath(page.id)} className={cn("break-words font-semibold text-slate-950 underline-offset-4 hover:text-blue-700 hover:underline dark:text-white dark:hover:text-blue-300", focus, "rounded-sm")}>{page.name}</Link>}
                          <p className="break-words text-slate-700 dark:text-slate-300">{eventText(event)}</p>
                          <p className="text-slate-600 dark:text-slate-400"><When at={event.at} /></p>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </Screen>
  )
}

function PageRow({ page }: { page: MonitoredPage }) {
  const moved = page.score !== null && page.scoreBefore !== null && page.score !== page.scoreBefore
  return (
    <li className={cn(card, "grid gap-x-8 gap-y-5 md:grid-cols-[minmax(0,1fr)_auto]")}>
      <div className="min-w-0">
        <h3 className="text-base font-semibold leading-snug">
          <Link href={monitorPath(page.id)} className={cn("break-words rounded-sm text-slate-950 underline-offset-4 hover:text-blue-700 hover:underline dark:text-white dark:hover:text-blue-300", focus)}>{page.name}</Link>
        </h3>
        <p className={cn(muted, "mt-1 break-all")}>{page.url}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <StateBadge page={page} />
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{standing(page)}</p>
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-[5rem_7rem_7rem]">
        <Small label="Score" note={moved ? `was ${page.scoreBefore}` : undefined}>{page.score ?? "None yet"}</Small>
        <Small label="Problems" note={page.lastAuditId ? "critical or serious" : undefined}>{page.lastAuditId ? page.critical + page.serious : "None yet"}</Small>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">Last check</dt>
          <dd className="mt-1 text-sm font-medium leading-snug text-slate-950 dark:text-white">{page.lastCheckedAt ? <When at={page.lastCheckedAt} /> : "None yet"}</dd>
        </div>
      </dl>
    </li>
  )
}

function Small({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  const word = typeof children === "string"
  return (
    <div>
      <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</dt>
      <dd className={cn("mt-1 font-semibold text-slate-950 dark:text-white", word ? "text-sm leading-snug" : "text-xl leading-tight")}>{children}</dd>
      {note && <dd className="text-xs text-slate-600 dark:text-slate-400">{note}</dd>}
    </div>
  )
}

const STEPS = [
  { title: "Choose a page", text: "Any public page, such as your home page or checkout." },
  { title: "Say how often", text: "Full audits run when the page changes, once a week or once a day at most." },
  { title: "We take it from there", text: "A light check every day, and an email only when a new critical or serious problem is found twice." },
]

/** What someone sees before they monitor anything. */
function FirstPage({ home }: { home: MonitoringHome }) {
  return (
    <section aria-labelledby="first-title" className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900/50 sm:p-10">
      <h2 id="first-title" className="text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">Monitor your first page</h2>
      <ol role="list" className="mt-8 grid gap-8 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-sm font-semibold tabular-nums text-slate-950 dark:border-slate-700 dark:bg-slate-950 dark:text-white">{index + 1}</span>
            <h3 className="mt-4 font-semibold text-slate-950 dark:text-white">{step.title}</h3>
            <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
        <p className={cn(muted, "max-w-3xl")}>{costSentence(null, home.prices)} {monthSentence("weekly", home.prices)} You have {plural(home.credits, "credit")}.</p>
        <Link href={NEW_MONITOR_PATH} className={cn(primaryButton, "mt-5")}>
          Monitor a page
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
