import type { Metadata } from "next"
import Link from "next/link"
import type { ReactNode } from "react"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { PageByline } from "@/components/seo/page-byline"
import { RelatedContent } from "@/components/seo/related-content"
import { FaqSection } from "@/components/seo/faq-section"
import { DatasetDownloads } from "@/components/research/dataset-downloads"
import { NextStep } from "@/components/next-step"
import { clampDescription } from "@/lib/metadata"
import {
  BROWSER_NAME,
  OUTCOME_LABEL,
  OUTCOME_ORDER,
  checksByPattern,
  data,
  findings,
  formatDay,
  formatStamp,
  libraries,
  libraryById,
  numberWord,
  patternById,
  tally,
  testedTargets,
} from "@/components/research/component-benchmark/data"
import {
  BENCH_CSS,
  BasisTag,
  LibrarySummary,
  OutcomeBadge,
  PatternNotes,
  PatternTable,
  SimpleTable,
  card,
  linkCls,
} from "@/components/research/component-benchmark/parts"

// Original measurement. The first documentation demo of six widgets in eight React
// component libraries, tested with real key presses in Chromium, Firefox and WebKit.
// Every figure and every outcome on this page is read from
// lib/data/component-library-accessibility-2026.json, which is written by
// scripts/research/component-library-benchmark/aggregate.mjs. There is no score and
// no ranking: libraries are always listed alphabetically.

const ROUTE = "/research/component-library-accessibility-2026"
// Publication date. The test date is separate and comes from the dataset (data.measuredOn).
const PUBLISHED = "2026-12-28"
const pageTitle = "React Component Libraries: Keyboard and ARIA Checks"
const nLibraries = numberWord(libraries.length)
const nBrowsers = numberWord(data.tools.browsers.length)
const nPatterns = numberWord(data.patterns.length)
const patternNames = data.patterns.map((p) => p.name.toLowerCase().replace(/^modal /, "").replace(/ button$/, ""))
const patternList = `${patternNames.slice(0, -1).join(", ")} and ${patternNames[patternNames.length - 1]}`
const pageDescription = `The first documentation demo of ${nPatterns} widgets in ${nLibraries} React component libraries, tested with real key presses in ${nBrowsers} browsers. ${patternList.charAt(0).toUpperCase()}${patternList.slice(1)}, checked against WCAG-linked expectations and WAI-ARIA Authoring Practices guidance, with no score and no ranking.`

export const metadata: Metadata = {
  title: pageTitle,
  description: clampDescription(pageDescription),
  keywords: [
    "react component library accessibility",
    "accessible react components",
    "radix accessibility",
    "base ui accessibility",
    "react aria components",
    "mui accessibility",
    "mantine accessibility",
    "chakra ui accessibility",
    "ark ui accessibility",
    "headless ui accessibility",
    "aria authoring practices keyboard",
    "keyboard accessibility testing",
  ],
  alternates: { canonical: ROUTE },
  openGraph: {
    title: `Keyboard and ARIA checks on the documentation demos of ${nLibraries} React component libraries`,
    description: pageDescription,
    url: ROUTE,
    type: "article",
    siteName: "Accessibility.build",
    images: [
      {
        url: `/api/og?title=${encodeURIComponent("React Component Libraries: Keyboard and ARIA Checks")}&section=Research`,
        width: 1200,
        height: 630,
        alt: "Keyboard and ARIA checks on React component library documentation demos",
      },
    ],
  },
}

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Research", url: "https://accessibility.build/research" },
  { name: "Component library checks", url: `https://accessibility.build${ROUTE}` },
]

const all = tally()
const wcagTally = tally(testedTargets, (c) => c.basis === "WCAG")
const apgTally = tally(testedTargets, (c) => c.basis === "APG")
const wcagChecks = data.checks.filter((c) => c.basis === "WCAG")
const apgChecks = data.checks.filter((c) => c.basis === "APG")
const notComponent = data.targets.filter((t) => t.status === "no such component")
const notTestable = data.targets.filter((t) => t.status === "could not test")
const testedDay = formatDay(data.testedBetween.from)
const sameDay = data.testedBetween.from.slice(0, 10) === data.testedBetween.to.slice(0, 10)
const testedWhen = sameDay ? testedDay : `${testedDay} and ${formatDay(data.testedBetween.to)}`
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const outcomeSentence = (t: ReturnType<typeof tally>) =>
  OUTCOME_ORDER.filter((o) => t.counts[o] > 0)
    .map((o) => `${t.counts[o]} ${OUTCOME_LABEL[o].toLowerCase()}`)
    .join(", ")
const libraryNames = libraries.map((l) => l.name)
const nameList = `${libraryNames.slice(0, -1).join(", ")} and ${libraryNames[libraryNames.length - 1]}`
const axeRows = testedTargets.flatMap((t) => t.axe.violations.map((v) => ({ t, v })))
const contrastRows = testedTargets.flatMap((t) => t.axe.colourContrast.map((v) => ({ t, v })))
const browserLine = data.tools.browsers.map((b) => `${b.name} ${b.version}`).join(", ")

function SectionHead({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-300">{eyebrow}</p>
      <h2 id={id} className="mt-2 scroll-mt-24 font-serif text-3xl font-semibold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-4xl">
        {title}
      </h2>
      {children ? <div className="mt-4 space-y-4 text-lg leading-8 text-slate-600 dark:text-slate-300">{children}</div> : null}
    </div>
  )
}

function Strong({ children }: { children: ReactNode }) {
  return <strong className="font-semibold text-slate-900 dark:text-white">{children}</strong>
}

const FAQS = [
  {
    question: "What did this study test, and what can it not tell you?",
    answer: `It tested one documentation demo per component: the first example of the ${patternList} on each library's own documentation site, on ${testedWhen} (UTC), against a written list of ${data.checks.length} keyboard and ARIA checks in ${nBrowsers} browsers. It cannot tell you which library is more accessible, and it gives no score or ranking: a result depends on which demo came first on the page, and an application's result depends on how its own code uses the component. Use the tables to see specific behaviours, then test your own build.`,
  },
  {
    question: "Does a demo that passes every check here conform to WCAG?",
    answer: `No. The checks cover keyboard operation and ARIA roles, states and properties for ${nPatterns} widgets. Of the ${data.checks.length} checks, ${wcagChecks.length} are tied to a WCAG 2.2 Level A success criterion and ${apgChecks.length} come from the WAI-ARIA Authoring Practices Guide, which is guidance and not a requirement. No screen reader, zoom, reflow, pointer or contrast evaluation was done, and WCAG conformance is a claim about whole pages, which only the application's own code can meet.`,
  },
  {
    question: "What is the difference between a WCAG-linked check and an APG check?",
    answer: `A check is tagged WCAG when it is tied to a WCAG 2.2 Level A success criterion: for example, whether a dialog can be opened with the keyboard at all is tied to 2.1.1 Keyboard. A failed check records what the demo did. Whether an application then fails the criterion depends on whether the same information or function is available another way. A check is tagged APG when it comes from the keyboard interaction or the roles, states and properties that the W3C's Authoring Practices Guide describes for the pattern, such as Escape closing a dialog and focus returning to the button that opened it. The APG calls itself an informative resource. It says its patterns "describe ranges of possibilities and options" and that its examples are "intended to be illustrative, not prescriptive". A component can differ from it and still be accessible.`,
  },
  {
    question: "What does documented deviation mean?",
    answer: "It is used only for APG checks. It means the demo did not do what the APG pattern describes and the library's own documentation states that default, and the result links to that documentation. Because the APG is guidance, a library may choose and document another design. A WCAG-tagged check that is not met is never recorded this way: it stays a fail, with the documentation linked, because documenting a default does not change what a keyboard user of the demo gets. A fail records what happened and says nothing about whether the behaviour is intended.",
  },
  {
    question: "How can a maintainer ask for a correction?",
    answer: "Send the library, the component and the check through the contact page, with the version you tested. Each result has a key log and a saved copy of the demo's HTML behind it, so a disputed result can be rerun and compared. Corrections are dated and listed under the corrections policy, and the dataset is updated with them.",
  },
]

export default function ComponentLibraryStudyPage() {
  return (
    <>
      <style>{BENCH_CSS}</style>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema
        route={ROUTE}
        title={pageTitle}
        description={pageDescription}
        datePublished={PUBLISHED}
        section="Research"
        author={{ name: "The Accessibility.build team", url: "https://accessibility.build/about", type: "Organization" }}
      />

      <article className="clb bg-white pb-24 dark:bg-slate-950">
        <header className="border-b border-slate-200 bg-slate-50 pt-12 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="container-wide grid items-center gap-12 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-14">
            <div>
              <nav aria-label="Breadcrumb" className="mb-6">
                <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                  <li><Link href="/" className="inline-flex min-h-6 items-center hover:text-teal-700 dark:hover:text-teal-300">Home</Link></li>
                  <li aria-hidden="true">/</li>
                  <li><Link href="/research" className="inline-flex min-h-6 items-center hover:text-teal-700 dark:hover:text-teal-300">Research</Link></li>
                  <li aria-hidden="true">/</li>
                  <li className="text-slate-900 dark:text-white" aria-current="page">Component library checks</li>
                </ol>
              </nav>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-teal-700 dark:text-teal-300">
                Research &middot; Original measurement &middot; Tested {testedWhen} (UTC)
              </p>
              <h1 className="mt-3 font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                How the documentation demos of {nLibraries} React component libraries handle the keyboard
              </h1>
              <p className="mt-6 max-w-[60ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
                We took the first example of the {patternList} on each library&apos;s own documentation site, the
                code a developer copies, and pressed real keys in {nBrowsers} browsers. Each check is tied either to a WCAG 2.2 Level A success criterion or to the WAI-ARIA
                Authoring Practices Guide, which is guidance. The result is a set of observations, with no score and no ranking.
              </p>
              <div className="mt-8">
                <PageByline route={ROUTE} reviewer={{ name: "The Accessibility.build team", href: "/about", credential: "" }} />
              </div>
            </div>

            <div className={`${card} mx-auto w-full max-w-xl lg:mx-0 lg:justify-self-end`}>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">What was tested</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5">
                {[
                  { v: libraries.length, k: "libraries, listed alphabetically" },
                  { v: data.patterns.length, k: "widget patterns" },
                  { v: testedTargets.length, k: "documentation demos tested" },
                  { v: data.checks.length, k: `checks: ${wcagChecks.length} WCAG-linked, ${apgChecks.length} from the APG` },
                  { v: data.tools.browsers.length, k: "browsers for every check" },
                  { v: all.total, k: "single results (one check in one browser)" },
                ].map((s) => (
                  <div key={s.k} className="flex flex-col-reverse justify-end">
                    <dt className="mt-1 text-sm leading-5 text-slate-600 dark:text-slate-400">{s.k}</dt>
                    <dd className="font-mono text-3xl font-semibold tabular-nums text-slate-900 dark:text-white">{s.v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                {browserLine}. Library versions and test times are in the{" "}
                <a href="#versions-heading" className={linkCls}>versions table</a>.
              </p>
            </div>
          </div>
        </header>

        <div className="container-wide">
          {/* What this is and is not */}
          <section aria-labelledby="scope-heading" className="pt-16">
            <SectionHead id="scope-heading" eyebrow="Read this first" title="What these results are, and what they are not" />
            <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">One demo per component, on dated versions.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  Each result describes the first example on one documentation page as it was served on {testedWhen}{" "}
                  (UTC). On the Ark UI pages that is the first example shown with its code, because the preview at the
                  top of each page has no code to copy. A demo is the library plus the example code and styling its
                  documentation wraps around it. Other examples on the same page, and other settings of the same
                  component, were not tested.
                </p>
              </li>
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">Not a conformance claim about any library.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  A component library cannot conform to WCAG on its own: pages conform, and an application&apos;s own
                  code decides the outcome. A demo that passes every check here can be used in a way that fails, and a
                  behaviour recorded here may be changeable in application code.
                </p>
              </li>
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">Two kinds of check, labelled on every row.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  {count(wcagChecks.length, "check is", "checks are")} tagged WCAG: each is tied to a WCAG 2.2 Level A
                  success criterion. Whether an application fails that criterion depends on whether the same
                  information or function is available another way. {count(apgChecks.length, "is", "are")} tagged
                  APG: they come from the WAI-ARIA Authoring Practices Guide, which is guidance and not a requirement.
                  A component can differ from the APG and still be accessible.
                </p>
              </li>
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">No score and no ranking.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  As our{" "}
                  <Link href="/research/accessibility-testing-tools-benchmark" className={linkCls}>testing tools benchmark</Link>{" "}
                  argues, a score is not a measurement. The checks differ in weight and the demos differ in content,
                  so adding results up per library would mean nothing. Libraries are listed alphabetically throughout.
                </p>
              </li>
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">Results can change with any release.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  A new version of a library, or an edit to a documentation example, can change any row. The versions
                  and the time of each test are recorded, and the script is published so the run can be repeated.
                </p>
              </li>
              <li className={card}>
                <h3 className="text-lg font-semibold leading-snug text-slate-900 dark:text-white">Maintainers can ask for a correction.</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  If a result is wrong or out of date, tell us through the{" "}
                  <Link href="/contact" className={linkCls}>contact page</Link>. We rerun the check, and corrections are
                  dated and published as the{" "}
                  <Link href="/corrections-policy" className={linkCls}>corrections policy</Link> describes.
                </p>
              </li>
            </ul>
          </section>

          {/* Overall */}
          <section aria-labelledby="overall-heading" className="pt-20">
            <SectionHead id="overall-heading" eyebrow="All results" title={`${all.total} single results from ${testedTargets.length} demos`}>
              <p>
                A single result is one check on one demo in one browser. Counted that way: {outcomeSentence(all)}.
                These totals describe the whole set. They are not broken down by library, because the demos are not
                alike and a count per library would read as a score.
              </p>
            </SectionHead>
            <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <SimpleTable
                caption="Single results by outcome, for WCAG-linked checks and for APG checks"
                head={["Outcome", "WCAG-linked checks", "APG checks", "All checks"]}
                rows={[
                  ...OUTCOME_ORDER.map((o) => ({
                    key: o,
                    cells: [<OutcomeBadge key="o" outcome={o} />, wcagTally.counts[o], apgTally.counts[o], all.counts[o]],
                  })),
                  { key: "total", cells: ["Total", wcagTally.total, apgTally.total, all.total] },
                ]}
              />
              <div className={card}>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">What each outcome means</h3>
                <dl className="mt-4 space-y-3 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {OUTCOME_ORDER.map((o) => (
                    <div key={o}>
                      <dt><OutcomeBadge outcome={o} /></dt>
                      <dd className="mt-1">{data.outcomes[o]}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
            {notComponent.length + notTestable.length > 0 ? (
              <p className="mt-6 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
                {count(notComponent.length, "library and pattern pair has", "library and pattern pairs have")} no such
                component, which is recorded as a fact and not as a failure
                {notTestable.length > 0 ? `, and ${count(notTestable.length, "demo", "demos")} could not be tested reliably` : ""}.
                The reasons are given under each pattern below.
              </p>
            ) : null}
          </section>

          {/* Per pattern */}
          {data.patterns.map((p) => {
            const checks = checksByPattern(p.id)
            const optional = data.optionalKeysNotTested.find((o) => o.pattern === p.id)
            return (
              <section key={p.id} aria-labelledby={`${p.id}-heading`} className="pt-20">
                <SectionHead id={`${p.id}-heading`} eyebrow="By pattern" title={p.name}>
                  <p>
                    Expectations come from the{" "}
                    <a href={p.apg} className={linkCls}>{p.apgName}</a>
                    {p.alsoFrom ? (
                      <>
                        , from the <a href={p.alsoFrom.url} className={linkCls}>{p.alsoFrom.name}</a> for{" "}
                        {p.alsoFrom.for},
                      </>
                    ) : null}{" "}
                    and, where a row is tagged WCAG, from the success criterion named in the tag.
                  </p>
                </SectionHead>
                <details className="mt-6 max-w-4xl rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
                  <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">
                    The {checks.length} {p.name.toLowerCase()} checks, as written before testing
                  </summary>
                  <ol className="mt-4 list-decimal space-y-3 pl-5 leading-6 text-slate-700 dark:text-slate-300">
                    {checks.map((c) => (
                      <li key={c.id}>
                        <span className="font-medium text-slate-900 dark:text-white">{c.label}.</span> {c.expectation}{" "}
                        <BasisTag check={c} />
                        {c.note ? <span className="mt-0.5 block text-slate-600 dark:text-slate-400">{c.note}</span> : null}
                        {c.references ? (
                          <span className="mt-0.5 block text-slate-600 dark:text-slate-400">
                            Sources:{" "}
                            {c.references.map((r, i) => (
                              <span key={r.url}>
                                {i > 0 ? ", " : ""}
                                <a href={r.url} className={linkCls}>{r.label}</a>
                              </span>
                            ))}
                            .
                          </span>
                        ) : null}
                        {c.related ? (
                          <span className="mt-0.5 block text-slate-600 dark:text-slate-400">
                            Related: <a href={c.related.url} className={linkCls}>WCAG {c.related.sc} {c.related.name}</a>. {c.related.note}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                  {optional ? (
                    <p className="mt-4 leading-6 text-slate-600 dark:text-slate-400">
                      Not tested, because the APG marks them optional: {optional.keys}.
                    </p>
                  ) : null}
                </details>
                <div className="mt-6">
                  <PatternTable pattern={p.id} />
                </div>
                <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">What was observed where a result was not a pass</h3>
                <PatternNotes pattern={p.id} />
              </section>
            )
          })}

          {/* Per library */}
          <section aria-labelledby="libraries-heading" className="pt-20">
            <SectionHead id="libraries-heading" eyebrow="By library" title="What was observed in each library's demos">
              <p>
                In alphabetical order. Each entry links the documentation pages that were tested and repeats the
                observations from the tables above, so a maintainer can read one library in one place.
              </p>
            </SectionHead>
            <ul className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {libraries.map((l) => (
                <LibrarySummary key={l.id} library={l} />
              ))}
            </ul>
          </section>

          {/* axe-core */}
          <section aria-labelledby="axe-heading" className="pt-20">
            <SectionHead id="axe-heading" eyebrow="Automated scan" title="axe-core on each demo, recorded separately">
              <p>
                axe-core {data.tools.axeCore} ran on each demo&apos;s container and its open popup only, with the WCAG
                2.0, 2.1 and 2.2 A and AA rules. Some of the elements it reported are written in the
                documentation&apos;s example and some are rendered by the library. The note under each element says
                which. These findings are kept apart from the keyboard checks.
              </p>
            </SectionHead>
            <div className="mt-10">
              {axeRows.length > 0 ? (
                <SimpleTable
                  caption="axe-core violations in the demo container or its open popup, colour contrast excluded"
                  head={["Library", "Demo", "Rule", "Where", "Elements", "Browsers", "Example element"]}
                  rows={axeRows.map(({ t, v }) => ({
                    key: t.library + t.pattern + v.rule + v.where,
                    cells: [
                      libraryById.get(t.library)!.name,
                      <a key="d" href={t.url} className={linkCls}>{t.component}</a>,
                      <code key="r" className="font-mono text-xs">{v.rule}</code>,
                      v.where === "popup" ? "Open popup" : "Demo container",
                      v.elements,
                      v.browsers.map((b) => BROWSER_NAME[b]).join(", "),
                      <span key="e" className="block max-w-[24rem]">
                        <code className="block font-mono text-xs [overflow-wrap:anywhere]">{v.example}</code>
                        {v.note ? <span className="mt-1 block text-xs leading-5 text-slate-600 dark:text-slate-400">{v.note}</span> : null}
                      </span>,
                    ],
                  }))}
                />
              ) : (
                <p className="text-sm leading-6 text-slate-700 dark:text-slate-300">axe-core reported no violations other than colour contrast.</p>
              )}
            </div>
            <p className="mt-6 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-400">
              <Strong>Colour contrast is listed and not counted.</Strong>{" "}
              {contrastRows.length > 0 ? (
                <>
                  axe-core reported contrast below 4.5:1 in {count(contrastRows.length, "demo region", "demo regions")}{" "}
                  ({[...new Set(contrastRows.map(({ t }) => `${libraryById.get(t.library)!.name} ${patternById.get(t.pattern)!.name.toLowerCase()}`))].join(", ")}).
                  Contrast depends on the theme an application uses, whether that is the library&apos;s default
                  colours or the documentation&apos;s own, so these findings are in the dataset and are not counted.
                </>
              ) : (
                <>axe-core reported no contrast failures in the demo regions.</>
              )}
            </p>
          </section>

          {/* Versions */}
          <section aria-labelledby="versions-heading" className="pt-20">
            <SectionHead id="versions-heading" eyebrow="Versions" title="Which versions, and when">
              <p>
                The npm version is the registry&apos;s latest on the test date. A documentation site can run a different
                build, so the version it displays is recorded exactly as shown:{" "}
                {numberWord(libraries.filter((l) => l.docsVersionShown).length)} of the {nLibraries} sites show one
                and {numberWord(libraries.filter((l) => !l.docsVersionShown).length)} do not. All times are UTC.
              </p>
            </SectionHead>
            <div className="mt-10 grid gap-6">
              <SimpleTable
                caption="Libraries tested, npm package, latest npm version on the test date and the version shown in the documentation"
                head={["Library", "npm package", "Latest on npm", "Checked", "Shown in the documentation", "Demos tested"]}
                rows={libraries.map((l) => ({
                  key: l.id,
                  cells: [
                    <a key="n" href={l.docs} className={linkCls}>{l.name}</a>,
                    <code key="p" className="font-mono text-xs">{l.npm}</code>,
                    l.npmLatest,
                    formatStamp(l.npmLatestCheckedAt),
                    l.docsVersionShown ?? "Not shown",
                    testedTargets.filter((t) => t.library === l.id).length,
                  ],
                }))}
              />
              <SimpleTable
                caption="Browsers used, with versions"
                head={["Browser", "Version", "Build", "Note"]}
                rows={data.tools.browsers.map((b) => ({ key: b.id, cells: [b.name, b.version, b.engine, b.note] }))}
              />
              <details className="rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
                <summary className="cursor-pointer font-semibold text-slate-900 dark:text-white">
                  Every demo tested: page, selector and time of test
                </summary>
                <div className="mt-4">
                  <SimpleTable
                    caption="Every demo tested, with the documentation page, the selector used to find the demo and the time of the Chromium test"
                    head={["Library", "Pattern", "Component and page", "Demo", "Selector", "Tested (Chromium run)"]}
                    rows={testedTargets.map((t) => ({
                      key: t.library + t.pattern,
                      cells: [
                        libraryById.get(t.library)!.name,
                        patternById.get(t.pattern)!.name,
                        <a key="u" href={t.url} className={linkCls}>{t.component}</a>,
                        <>{t.demo}{t.testedDocument ? <> (<a href={t.testedDocument} className={linkCls}>example document</a>)</> : null}</>,
                        <code key="s" className="block max-w-[20rem] font-mono text-xs [overflow-wrap:anywhere]">{t.selectors.scope}{t.selectors.trigger ? ` → ${t.selectors.trigger}` : ""}</code>,
                        formatStamp(t.testedAt.chromium),
                      ],
                    }))}
                  />
                </div>
              </details>
            </div>
          </section>

          {/* Method */}
          <section aria-labelledby="method-heading" className="grid grid-cols-1 gap-10 pt-20 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
            <div>
              <SectionHead id="method-heading" eyebrow="Method" title="How the demos were tested" />
              <div className="mt-6 space-y-4 leading-7 text-slate-700 dark:text-slate-300">
                <p>
                  <Strong>Targets.</Strong> The libraries are {nameList}. For each, the target is the first example of
                  the component on its official documentation site. The Ark UI pages open with a preview that has no
                  code to copy, so there the first example shown with its code was used. A library with no such
                  component is recorded as that, not as a failure.
                </p>
                <p>
                  <Strong>Where the component has another name.</Strong> Not every library has a component named after
                  the pattern. These are the ones tested in its place, and why:
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  {testedTargets.filter((t) => t.choice).map((t) => (
                    <li key={t.library + t.pattern}>
                      <Strong>{libraryById.get(t.library)!.name} {t.component}</Strong> for the{" "}
                      {patternById.get(t.pattern)!.name.toLowerCase()}. {t.choice}
                    </li>
                  ))}
                </ul>
                <p>
                  <Strong>Expectations first.</Strong> The {data.checks.length} checks were written down before
                  testing, each with its basis and source. Keyboard interactions and roles were taken from the text of
                  the APG pattern pages. Keys the APG marks optional, or asks for only in some designs, were left out.
                  A check is tagged WCAG where it is tied to a Level A success criterion: operating the widget with a
                  keyboard at all (2.1.1), being able to leave it (2.1.2), and exposing a state that the user changes
                  (4.1.2). {data.basis.WCAG.split(". ").slice(1).join(". ")}
                </p>
                <p>
                  <Strong>Real key presses.</Strong> A script drove {browserLine} with Playwright {data.tools.playwright}{" "}
                  on {data.tools.operatingSystem}, at {data.tools.viewport}. Every key a check is about was a real key
                  press. No synthetic key events were used. State was read from the page after the widget settled:
                  roles, ARIA attributes, the focused element and the inert attribute.
                </p>
                <p>
                  <Strong>What the script did to the page besides pressing keys.</Strong>
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  {data.preparation.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p>
                  The failed checks were also re-checked separately, with a second script that reached each trigger
                  with a real Tab press, in Chromium and Firefox. The results were the same.
                </p>
                <p>
                  <Strong>The Tab key in WebKit.</Strong> On a Mac, Safari&apos;s Tab key skips links, and skips buttons
                  too unless keyboard navigation is turned on in the system settings. Option+Tab is the key that also
                  reaches them. Playwright&apos;s WebKit build behaved the same way on a test page of ours: a plain Tab
                  moved only between text fields. The script therefore sent Option+Tab in WebKit wherever it sent Tab
                  elsewhere, so that a browser setting is not reported as a library result.
                </p>
                <p>
                  <Strong>Confirming anything that was not a pass.</Strong> The main pass was {data.runs.main} runs (one
                  demo in one browser each). Every run with a result other than a pass was repeated three more times,{" "}
                  {data.runs.confirmation} runs in all. If the four runs disagreed, the result is published as inconsistent. If they agreed, the
                  saved evidence (key log, the demo&apos;s HTML, an ARIA snapshot and a screenshot) was read to decide
                  whether the behaviour belonged to the demo&apos;s code, to the documentation page around it, or to
                  our selector. Only the first kind is published as a fail. For an APG check, where the library&apos;s
                  documentation states the default that was observed, the result is published as a documented deviation
                  with the link. A WCAG-tagged check that is not met stays a fail even when the default is documented,
                  because documenting it does not change what a keyboard user of the demo gets.
                </p>
                <p>
                  <Strong>Loads that were not a test.</Strong> If a demo answered neither the keyboard nor a mouse click,
                  the page had not become interactive, so that load was discarded and the page loaded again.{" "}
                  {data.runs.discardedLoadsNote}
                </p>
                <p>
                  <Strong>One version of the scripts.</Strong> Every published result, the main pass and the
                  confirmation runs alike, comes from one version of the scripts. Each run record carries a hash of
                  the code that produced it ({data.tools.codeHash}), and the dataset is not written unless every record
                  matches the files in the repository. An earlier pass on the same day was made before the checks were
                  revised after an independent review. It is not used here.
                </p>
                <p>
                  <Strong>Politeness.</Strong> One page at a time per site, at least four seconds between loads, each
                  browser&apos;s own user agent, robots.txt honoured, and cookie notices declined.
                </p>
              </div>
            </div>
            <div className="space-y-6 lg:pt-12">
              <div className={card}>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Run it yourself</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  The runner, the targets and the check modules are in the site&apos;s repository under{" "}
                  <code className="font-mono text-xs">scripts/research/component-library-benchmark</code>. With Node{" "}
                  {data.tools.node.replace(/^v/, "").split(".")[0]} and the Playwright browsers installed:
                </p>
                <pre tabIndex={0} className="mt-4 overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-6 text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500">
                  <code>{`node scripts/research/component-library-benchmark/run.mjs --label=main
node scripts/research/component-library-benchmark/run.mjs --confirm-from=main
node scripts/research/component-library-benchmark/aggregate.mjs`}</code>
                </pre>
                <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  The first command tests every demo in the {nBrowsers} browsers and prints the browser versions it
                  used. The second reruns, three times, every result that was not a pass. The third writes the dataset,
                  and stops if a result has not been reviewed.
                </p>
                <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-300">
                  <Strong>Your browsers will differ.</Strong>{" "}
                  {data.tools.browsers.map((b) => (
                    <span key={b.id}>
                      {b.sameAsPlaywrightBundle
                        ? `${b.name} ${b.version} is the build Playwright ${data.tools.playwright} installs. `
                        : `Playwright ${data.tools.playwright} installs ${b.name} ${b.playwrightBundledVersion}, but this run used ${b.name} ${b.version}, a newer build that was in the local cache, so a fresh install will not reproduce the same ${b.name}. `}
                    </span>
                  ))}
                  None of the {nBrowsers} is a release build of Chrome, Firefox or Safari.
                </p>
              </div>
            </div>
          </section>

          {/* Limitations */}
          <section aria-labelledby="limits-heading" className="pt-20">
            <SectionHead id="limits-heading" eyebrow="Limitations" title="What this study cannot tell you" />
            <ul className="mt-8 max-w-4xl list-disc space-y-3 pl-5 leading-7 text-slate-700 dark:text-slate-300">
              {data.limitations.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
            {data.corrections.length > 0 ? (
              <div className="mt-8 max-w-4xl">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Corrections</h3>
                <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
                  {data.corrections.map((c) => (
                    <li key={c.date + c.text}><Strong>{formatDay(c.date)}:</Strong> {c.text}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>

          <div className="pt-12">
            <DatasetDownloads
              dataset="component-library-accessibility-2026"
              name="Keyboard and ARIA checks on React component library documentation demos"
              description={`Outcome of ${data.checks.length} keyboard and ARIA checks on the first documentation demo of the ${patternList} in ${libraries.length} React component libraries, in ${data.tools.browsers.map((b) => b.name).join(", ")}, with the expectations, their sources, versions and test times.`}
              pageUrl={`https://accessibility.build${ROUTE}`}
              datePublished={PUBLISHED}
              dateModified={PUBLISHED}
              temporalCoverage={data.measuredOn}
              attribution="Accessibility.build measurement; expectations from W3C WCAG 2.2 and the WAI-ARIA Authoring Practices Guide"
              keywords={["React", "component library", "keyboard accessibility", "WAI-ARIA Authoring Practices", "WCAG 2.2"]}
              tables={[
                { key: "results", label: "Every result (check, library, browser)" },
                { key: "targets", label: "Demos tested, versions and times" },
                { key: "checks", label: "Expectations and their sources" },
                { key: "axe", label: "axe-core findings on the demos" },
              ]}
            />
          </div>

          <NextStep
            source="research_component_library_checks"
            className="mt-12 max-w-4xl"
            heading="Check a page you built with these components"
            body="A component that behaves well in its documentation can still be assembled into a page that does not. The free scan runs axe-core plus keyboard, reflow and text-spacing checks on a live page. It is a first pass: test the widgets with a keyboard and a screen reader as well."
            link={{
              label: "Pattern guides with live demos",
              href: "/guides",
              description: "Dialog, menu, combobox, tabs, accordion and tooltip, each built right and broken on purpose, with the keys to press.",
            }}
          />

          <div className="grid grid-cols-1 gap-12 pt-20 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
            <section aria-labelledby="sources-heading">
              <h2 id="sources-heading" className="font-serif text-2xl font-semibold text-slate-900 dark:text-white">Sources</h2>
              {[...new Set(data.sources.map((s) => s.group))].map((g) => (
                <div key={g} className="mt-5">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{g}</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {data.sources.filter((s) => s.group === g).map((s) => (
                      <li key={s.url}><a href={s.url} className={linkCls}>{s.label}</a></li>
                    ))}
                  </ul>
                </div>
              ))}
              <p className="mt-5 text-sm leading-6 text-slate-600 dark:text-slate-400">
                The documentation page for every demo is linked from the versions section above. {findings.length > 0 ? "Each documented deviation links to the library's own explanation." : ""}
              </p>
            </section>
            <div>
              <FaqSection faqs={FAQS} />
            </div>
          </div>

          <div className="pt-16">
            <RelatedContent
              content="React component library accessibility keyboard ARIA dialog menu combobox tabs accordion tooltip authoring practices"
              title="Related reading"
              maxItems={4}
              showDescriptions
              excludeUrl={ROUTE}
            />
          </div>
        </div>
      </article>
    </>
  )
}
