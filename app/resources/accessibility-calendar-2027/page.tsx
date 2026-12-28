import Link from "next/link"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { PageByline } from "@/components/seo/page-byline"
import { NextStep } from "@/components/next-step"
import { CalendarList } from "@/components/resources/accessibility-calendar/calendar-list"
import { createMetadata } from "@/lib/metadata"
import {
  CALENDAR_FEED_PATH,
  CALENDAR_FORMATS,
  CALENDAR_LAST_CHECKED_ISO,
  CALENDAR_LAST_CHECKED_ON,
  CALENDAR_REGIONS,
  CALENDAR_ROUTE,
  CALENDAR_TYPES,
  CALENDAR_YEAR,
  EN_301_549_WATCH,
  formatDateRange,
  getCalendarRows,
  getFeedRows,
  unannouncedEvents,
  type CalendarRow,
  type FeedType,
} from "@/lib/data/accessibility-events-2027"
import {
  DEADLINES_CALENDAR_PATH,
  DEADLINES_REVIEWED_ISO,
  DEADLINES_REVIEWED_ON,
  getCalendarDeadlines,
} from "@/lib/data/compliance-deadlines"

// Regenerate daily so an entry reads as passed the day after it ends, without
// a redeploy.
export const revalidate = 86400

const ROUTE = CALENDAR_ROUTE
const SITE = "https://accessibility.build"

const pageTitle = `Accessibility Calendar ${CALENDAR_YEAR}: Conferences, Days and Deadlines`
const pageDescription = `Accessibility conferences, awareness days and legal deadlines for ${CALENDAR_YEAR} in one list. Each entry says where its date comes from. With a calendar feed.`
const ogTitle = encodeURIComponent(pageTitle)

export const metadata = createMetadata({
  title: pageTitle,
  description: pageDescription,
  path: ROUTE,
  keywords: [
    "accessibility calendar 2027",
    "accessibility conferences 2027",
    "accessibility events 2027",
    "accessibility awareness days 2027",
    "global accessibility awareness day 2027",
    "csun conference 2027",
    "axe-con 2027",
    "accessibility deadlines 2027",
    "disability awareness days calendar",
    "accessibility calendar ics",
  ],
  image: `/api/og?title=${ogTitle}&section=Resources`,
  type: "article",
})

// ---------- data ----------

const rows = getCalendarRows()
const feedRows = getFeedRows()
const deadlineFeedCount = getCalendarDeadlines().length

const typeOptions = CALENDAR_TYPES.map((t) => ({
  slug: t.slug,
  label: t.label,
  count: rows.filter((r) => r.type === t.slug).length,
}))
const regionOptions = CALENDAR_REGIONS.map((r) => ({
  ...r,
  count: rows.filter((row) => row.region === r.slug).length,
})).filter((r) => r.count > 0)
const formatOptions = CALENDAR_FORMATS.map((f) => ({
  ...f,
  count: rows.filter((row) => row.format === f.slug).length,
})).filter((f) => f.count > 0)

const countOf = (type: CalendarRow["type"]) => rows.filter((r) => r.type === type).length
// Which kind of date each row has. Our own rows are counted apart from the rows
// imported from the deadlines calendar, so the two sets of figures on the page
// never read as one total.
const eventRows = feedRows.filter((r) => r.type !== "awareness")
const eventPrintedCount = eventRows.filter((r) => r.confidence === "verified").length
const observanceRows = feedRows.filter((r) => r.type === "awareness")
const observancePrintedCount = observanceRows.filter((r) => r.confidence === "verified").length
const observanceFixedCount = observanceRows.filter((r) => r.confidence === "fixed").length
const observanceComputedCount = observanceRows.filter((r) => r.confidence === "computed").length
const legalRows = rows.filter((r) => r.type === "legal")
const legalComputedCount = legalRows.filter((r) => r.confidence === "computed").length

/** A row by id. Throws at build time if the id is gone, so the FAQ cannot go stale silently. */
function need(id: string): CalendarRow {
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Error(`${ROUTE}: no calendar row "${id}"`)
  return row
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

const gaad = need("day-global-accessibility-awareness-day-2027")
const csun = need("conf-csun-at-conference-2027")
const axeCon = need("conf-axe-con-2027")

const feedTypes: { type: FeedType; label: string; count: number }[] = [
  { type: "conference", label: "Conferences and events", count: feedRows.filter((r) => r.type === "conference").length },
  { type: "awareness", label: "Awareness days and observances", count: feedRows.filter((r) => r.type === "awareness").length },
  { type: "standards", label: "Standards meetings", count: feedRows.filter((r) => r.type === "standards").length },
]

function calendarHref(params: string): string {
  return `${CALENDAR_FEED_PATH}${params ? `?${params}` : ""}`
}

function webcalHref(path: string): string {
  return `webcal://accessibility.build${path}`
}

const faqs = [
  {
    question: `When is Global Accessibility Awareness Day in ${CALENDAR_YEAR}?`,
    answer: `Global Accessibility Awareness Day is on ${formatDateRange(gaad.start, gaad.end)}. How the date is set: ${lowerFirst(gaad.rule ?? "")} We read this on the GAAD Foundation's site on ${gaad.verifiedOnLabel}.`,
  },
  {
    question: `When is the CSUN Assistive Technology Conference in ${CALENDAR_YEAR}?`,
    answer: `The ${csun.name} runs from ${formatDateRange(csun.start, csun.end)} at the ${csun.place}. That is what the organiser, ${csun.byValue}, showed on its conference page on ${csun.verifiedOnLabel}. ${csun.note ?? ""}`.trim(),
  },
  {
    question: `When is axe-con ${CALENDAR_YEAR}, and what does it cost?`,
    answer: `${axeCon.name} runs from ${formatDateRange(axeCon.start, axeCon.end)}. Format: ${axeCon.formatLabel}. Cost: ${axeCon.cost ?? "not stated on the organiser's page."} The organiser is ${axeCon.byValue}, and we read its page on ${axeCon.verifiedOnLabel}.`,
  },
  {
    question: "What kinds of date are in this calendar?",
    answer: `Three kinds, and every entry says which. A printed date is one the organiser or designating body has itself published for ${CALENDAR_YEAR}: ${eventPrintedCount} of the ${eventRows.length} conferences and meetings, and ${observancePrintedCount} of the ${observanceRows.length} awareness days. A fixed day is a day of the year that body states without a year, such as 3 December: ${observanceFixedCount} awareness days. A computed date is one we worked out from what that body states, such as the last Sunday in May, because its page did not print the ${CALENDAR_YEAR} date when we checked: ${observanceComputedCount} awareness days, each showing how it was worked out. Legal deadlines are counted apart. They keep the wording of our deadlines calendar, where ${legalComputedCount} of the ${legalRows.length} legal deadlines shown here for ${CALENDAR_YEAR} are computed from a cycle the law states.`,
  },
  {
    question: "Why is an event listed without a date, or missing?",
    answer: `A conference or meeting gets a date here only when its organiser has published the ${CALENDAR_YEAR} date. If the organiser has not, the event sits in the list of dates not announced yet, with what the organiser's site showed about the latest edition and no guess. An awareness day gets a date when its designating body prints the ${CALENDAR_YEAR} date, states a fixed day of the year, or states something we can compute the date from, and the entry says which. An event is missing if it is outside the scope described on this page, if we could not reach its organiser's site, or if we have not come across it. You can suggest one through the contact page.`,
  },
  {
    question: "How do I add these dates to my calendar?",
    answer: `Use the subscribe link to add the conferences, awareness days and standards meetings as a feed your calendar app refreshes, or the download link to import a fixed copy. You can also take one type only, or a single entry. The files are standard iCalendar (.ics) with all-day events on the organiser's local dates, and no reminders. In a subscribed calendar, a changed date replaces the old one when your app next refreshes, because each event keeps the same identifier and carries a revision number. If you import a downloaded file a second time, what happens to the events you already have depends on your calendar app. Legal deadlines are in a separate feed from our deadlines calendar, so people who subscribe to both do not see each deadline twice.`,
  },
]

const sourceMap = new Map<string, string[]>()
function addSource(url: string, label: string) {
  const labels = sourceMap.get(url) ?? []
  if (!labels.includes(label)) labels.push(label)
  sourceMap.set(url, labels)
}
for (const row of rows) addSource(row.sourceUrl, row.sourceLabel)
for (const item of unannouncedEvents) addSource(item.url, item.name)
const sources = Array.from(sourceMap.entries()).map(([href, labels]) => ({ href, label: labels.join("; ") }))

const linkClass =
  "text-blue-700 dark:text-blue-400 underline underline-offset-2 hover:decoration-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"

const h2Class = "text-2xl md:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white mb-5"
const proseClass = "text-slate-600 dark:text-slate-400 leading-relaxed"

export default function AccessibilityCalendarPage() {
  const today = new Date().toISOString().slice(0, 10)
  const aheadCount = rows.filter((r) => r.end >= today).length

  return (
    <div className="min-h-screen pt-12 bg-white dark:bg-slate-950">
      <BreadcrumbStructuredData
        breadcrumbs={[
          { name: "Home", url: SITE },
          { name: "Resources", url: `${SITE}/resources` },
          { name: `Accessibility Calendar ${CALENDAR_YEAR}`, url: `${SITE}${ROUTE}` },
        ]}
      />

      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <ol className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
            <li>
              <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/resources" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                Resources
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <span className="font-medium text-slate-900 dark:text-white" aria-current="page">
                Accessibility Calendar {CALENDAR_YEAR}
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* Header */}
      <header>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8 md:pt-14 md:pb-10">
          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Accessibility Calendar {CALENDAR_YEAR}
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            Conferences, awareness days, standards meetings and legal deadlines in date order. Each date
            is one the organiser or designating body has published for {CALENDAR_YEAR}, a fixed day of the
            year that body states, or a date worked out from what it states, and each entry says which.
            Legal deadlines and the standards dates tracked with them come from our deadlines calendar.
          </p>
          <PageByline route={ROUTE} className="mt-4" />
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Last checked <time dateTime={CALENDAR_LAST_CHECKED_ISO}>{CALENDAR_LAST_CHECKED_ON}</time>.{" "}
            {rows.length} dated entries, {aheadCount} still ahead. {unannouncedEvents.length} more events and
            observances have no announced {CALENDAR_YEAR} date yet.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href={webcalHref(CALENDAR_FEED_PATH)}
              className="inline-flex min-h-11 items-center rounded-full bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-300 dark:focus-visible:ring-offset-slate-950"
            >
              Subscribe to the calendar
            </a>
            <a
              href={calendarHref("")}
              className="inline-flex min-h-11 items-center rounded-full border border-slate-400 px-5 text-sm font-semibold text-slate-900 hover:border-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:border-slate-600 dark:text-white dark:hover:border-white dark:focus-visible:ring-offset-slate-950"
            >
              Download .ics file
            </a>
            <a href="#method-heading" className={linkClass}>
              How the dates are checked
            </a>
          </div>
        </div>
      </header>

      {/* The calendar */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <CalendarList
          rows={rows}
          year={CALENDAR_YEAR}
          today={today}
          types={typeOptions}
          regions={regionOptions}
          formats={formatOptions}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="max-w-3xl space-y-16">
          {/* Calendar files */}
          <section aria-labelledby="calendar-files" className="scroll-mt-24">
            <h2 id="calendar-files" className={`${h2Class} scroll-mt-24`}>
              Add the Dates to Your Calendar
            </h2>
            <p className={`${proseClass} mb-4`}>
              Subscribing adds a calendar your app refreshes on its own, so a changed or new date
              reaches you after each check. Downloading imports a fixed copy. The files hold all-day
              events on the organiser&apos;s local dates, each with a link to its source, and no
              reminders. If your calendar app does not open subscribe links, copy the download address
              and paste it into the app&apos;s option to add a calendar from a URL.
            </p>
            <p className={`${proseClass} mb-6`}>
              Legal deadlines keep their own feed, from the deadlines calendar, so that people who
              subscribe to both do not see each deadline twice. That feed holds every deadline that
              was not marked as passed at that calendar&apos;s last review, in any year. So it is not
              limited to {CALENDAR_YEAR}, and it can include a few dates that have gone by since.
            </p>
            <div
              tabIndex={0}
              role="region"
              aria-label="Calendar files by type"
              className="relative overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Calendar files by type</caption>
                <thead className="bg-slate-50 dark:bg-slate-900">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold text-slate-900 dark:text-white">Calendar</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-slate-900 dark:text-white">Entries</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-slate-900 dark:text-white">Subscribe</th>
                    <th scope="col" className="px-4 py-3 font-semibold text-slate-900 dark:text-white">Download</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  <tr>
                    <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      Conferences, awareness days and standards meetings
                    </th>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{feedRows.length}</td>
                    <td className="px-4 py-3">
                      <a href={webcalHref(CALENDAR_FEED_PATH)} className={linkClass}>
                        Subscribe<span className="sr-only"> to conferences, awareness days and standards meetings</span>
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <a href={calendarHref("")} className={linkClass}>
                        Download .ics<span className="sr-only"> for conferences, awareness days and standards meetings</span>
                      </a>
                    </td>
                  </tr>
                  {feedTypes.map((f) => (
                    <tr key={f.type}>
                      <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white">{f.label}</th>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{f.count}</td>
                      <td className="px-4 py-3">
                        <a href={webcalHref(calendarHref(`type=${f.type}`))} className={linkClass}>
                          Subscribe<span className="sr-only"> to {f.label.toLowerCase()}</span>
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <a href={calendarHref(`type=${f.type}`)} className={linkClass}>
                          Download .ics<span className="sr-only"> for {f.label.toLowerCase()}</span>
                        </a>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                      Legal deadlines, all years (separate feed)
                    </th>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{deadlineFeedCount}</td>
                    <td className="px-4 py-3">
                      <a href={webcalHref(DEADLINES_CALENDAR_PATH)} className={linkClass}>
                        Subscribe<span className="sr-only"> to legal deadlines</span>
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <a href={DEADLINES_CALENDAR_PATH} className={linkClass}>
                        Download .ics<span className="sr-only"> for legal deadlines</span>
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* What this is */}
          <section aria-labelledby="method-heading" className="scroll-mt-24">
            <h2 id="method-heading" className={h2Class}>
              What This Is and How the Dates Are Checked
            </h2>
            <p className={`${proseClass} mb-6`}>
              One calendar for people who work in accessibility: {countOf("conference")} conferences and
              events, {countOf("awareness")} awareness days and observances, {countOf("legal")} legal
              deadlines and {countOf("standards")} standards dates that fall in {CALENDAR_YEAR}. A wrong
              date sends people to the wrong day, so every entry says where its date came from and when
              we read it.
            </p>
            <dl className="space-y-5">
              <div>
                <dt className="font-semibold text-slate-900 dark:text-white">Conferences and events</dt>
                <dd className={`${proseClass} mt-1`}>
                  Each date is the {CALENDAR_YEAR} date the organiser has published, read on the
                  organiser&apos;s own website, or on the organiser&apos;s own listing on a ticketing
                  site, on the day shown in the entry. Where the source is such a listing or a news
                  release, the entry says so. Event listings by others, news posts and other calendars
                  were used only to find the organiser&apos;s page. Where one of them disagreed with
                  the organiser, the organiser&apos;s page is what you see here. Cost, format and
                  registration or submission dates appear only where the organiser states them in
                  words. An entry with no format line is one whose organiser does not say how the event
                  is held, even where it names a venue.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 dark:text-white">Awareness days and observances</dt>
                <dd className={`${proseClass} mt-1`}>
                  Each one is traced to the body that designates or runs it, such as a United Nations
                  resolution or the organisation that founded the day, and each entry says which of
                  three kinds of date it has. {observancePrintedCount} of the {observanceRows.length}{" "}
                  have the {CALENDAR_YEAR} date printed on that body&apos;s own page.{" "}
                  {observanceFixedCount} are a fixed day of the year, which the body states without a
                  year. {observanceComputedCount} are computed by us from what the body states, such as
                  the last Sunday in May, and each shows how. Observances we could not trace to an
                  owning body are left out, and so are anniversaries that no body marks.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 dark:text-white">Legal deadlines</dt>
                <dd className={`${proseClass} mt-1`}>
                  These are the {CALENDAR_YEAR} entries of our{" "}
                  <Link href="/compliance/deadlines" className={linkClass}>
                    accessibility compliance deadlines calendar
                  </Link>
                  , shown unchanged with the same status wording and court challenge flags. That
                  calendar was last reviewed on{" "}
                  <time dateTime={DEADLINES_REVIEWED_ISO}>{DEADLINES_REVIEWED_ON}</time>, which is the
                  date these entries carry, not the date at the top of this page.{" "}
                  {legalComputedCount} of the {legalRows.length} are dates that calendar computed from
                  a cycle the law states, and each says so. They are general information, not legal
                  advice.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 dark:text-white">Standards dates</dt>
                <dd className={`${proseClass} mt-1`}>
                  Only dates a standards body states itself. A standards date that comes from the
                  deadlines calendar carries that calendar&apos;s review date. We do not predict when a
                  standard or an annual report will be published from the dates of earlier years.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-slate-900 dark:text-white">Passed dates and time zones</dt>
                <dd className={`${proseClass} mt-1`}>
                  An entry reads &ldquo;Passed&rdquo; once its last day is over. The page works that
                  out in UTC and is rebuilt about once a day, so the label can appear up to a day late.
                  Dates are the organiser&apos;s local dates. For an online event, check the
                  organiser&apos;s page for session times in your time zone. Organisers move dates, so
                  confirm on their page before you book travel.
                </dd>
              </div>
            </dl>
          </section>

          {/* Not announced */}
          <section aria-labelledby="not-announced-heading" className="scroll-mt-24">
            <h2 id="not-announced-heading" className={h2Class}>
              Dates Not Announced Yet
            </h2>
            <p className={`${proseClass} mb-6`}>
              The organisers of these {unannouncedEvents.length} events and observances had not
              published {CALENDAR_YEAR} dates on their own sites when we checked on{" "}
              <time dateTime={CALENDAR_LAST_CHECKED_ISO}>{CALENDAR_LAST_CHECKED_ON}</time>. Each entry
              says what the organiser&apos;s site showed about the latest edition, so you know roughly
              when to look again. It is not a forecast of the {CALENDAR_YEAR} date. An event moves into
              the calendar once its organiser publishes one.
            </p>
            <ul className="grid gap-4 sm:grid-cols-2">
              {unannouncedEvents.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900"
                >
                  <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                    <a href={item.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {item.name}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </h3>
                  <dl className="text-sm leading-relaxed">
                    <dt className="sr-only">Organiser</dt>
                    <dd className="text-slate-700 dark:text-slate-300">{item.organiser}</dd>
                    <dt className="mt-2 font-semibold text-slate-900 dark:text-white">Latest edition</dt>
                    <dd className="text-slate-600 dark:text-slate-400">{item.lastHeld}</dd>
                    <dt className="mt-2 font-semibold text-slate-900 dark:text-white">{CALENDAR_YEAR}</dt>
                    <dd className="text-slate-600 dark:text-slate-400">{item.status}</dd>
                  </dl>
                </li>
              ))}
            </ul>

            <h3 className="text-xl font-semibold text-slate-900 dark:text-white mt-10 mb-3">
              Standards to watch
            </h3>
            <ul className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-5">
              <li>
                <strong className="text-slate-900 dark:text-white">{EN_301_549_WATCH.name}.</strong>{" "}
                {EN_301_549_WATCH.sentence}{" "}
                <Link href={EN_301_549_WATCH.href} className={linkClass}>
                  EN 301 549 V4.1.1, clause by clause
                </Link>
                .
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">WCAG 3.</strong> W3C says WCAG 3 is
                not expected to be a completed W3C standard for a few more years, and gives no date.
                Its page of current accessibility work showed no {CALENDAR_YEAR} dates when we checked
                on <time dateTime={CALENDAR_LAST_CHECKED_ISO}>{CALENDAR_LAST_CHECKED_ON}</time>. Sources:{" "}
                <a
                  href="https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  W3C, WCAG 3 Introduction<span className="sr-only"> (opens in a new tab)</span>
                </a>{" "}
                and{" "}
                <a
                  href="https://www.w3.org/WAI/update/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={linkClass}
                >
                  W3C, What We&apos;re Working On<span className="sr-only"> (opens in a new tab)</span>
                </a>
                .
              </li>
            </ul>
          </section>

          {/* Suggest an event */}
          <section aria-labelledby="suggest-heading" className="scroll-mt-24">
            <h2 id="suggest-heading" className={h2Class}>
              Suggest an Event or a Correction
            </h2>
            <p className={proseClass}>
              If an accessibility conference or observance is missing, or a date here has changed,{" "}
              <Link href="/contact" className={linkClass}>
                tell us through the contact page
              </Link>{" "}
              and include a link to the organiser&apos;s page that shows the date. We add an event once
              its organiser&apos;s own site confirms it, and we fix a wrong date as soon as we can
              confirm the right one. What is in scope: an organisation&apos;s main conference,
              convention or trade fair about accessibility, assistive technology, or disability
              inclusion and rights. Left out on purpose: regional shows that an organiser runs beside
              its main event, consumer expos held next to a listed conference, leadership, board and
              chapter meetings, webinars, and general design or development conferences, even when
              they have accessibility talks.
            </p>
          </section>

          {/* FAQ */}
          <FaqSection faqs={faqs} title="Frequently Asked Questions" as="h2" className="scroll-mt-24" />

          {/* Sources */}
          <section aria-labelledby="sources-heading">
            <h2 id="sources-heading" className="text-2xl font-bold text-slate-900 dark:text-white mb-4">
              Sources
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              The conferences, awareness days and standards meetings in our own data were read on the
              pages below on <time dateTime={CALENDAR_LAST_CHECKED_ISO}>{CALENDAR_LAST_CHECKED_ON}</time>.
              The entries imported from the deadlines calendar, which are the legal deadlines and any
              standards-body date among them, use the sources cited there, reviewed on{" "}
              <time dateTime={DEADLINES_REVIEWED_ISO}>{DEADLINES_REVIEWED_ON}</time>.
            </p>
            <ol className="space-y-2 text-sm text-slate-600 dark:text-slate-400 list-decimal pl-5">
              {sources.map((s) => (
                <li key={s.href}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
                    {s.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>

          {/* Disclaimer */}
          <section aria-label="Disclaimer">
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2">
                Dates Can Change
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                We are not the organiser of any event listed here and do not sell tickets to them. An
                organiser can move, shorten or cancel an event after we check, so confirm the date on
                the organiser&apos;s own page. The legal deadlines are general information and not
                legal advice. For advice about your situation, consult a lawyer qualified in the
                relevant jurisdiction.
              </p>
            </div>
          </section>

          <NextStep
            source="resources_accessibility_calendar"
            link={{
              label: "Accessibility compliance deadlines calendar",
              href: "/compliance/deadlines",
              description:
                "Every dated legal deadline we track, with its status, its primary source and its own calendar feed.",
            }}
          />
        </div>
      </div>

      {/* Related Content */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
        <RelatedContent
          excludeUrl={ROUTE}
          content="accessibility calendar 2027 conferences awareness days compliance deadlines Global Accessibility Awareness Day ADA Title II European Accessibility Act EN 301 549 WCAG"
          title="Related Resources"
          maxItems={3}
        />
      </section>
    </div>
  )
}
