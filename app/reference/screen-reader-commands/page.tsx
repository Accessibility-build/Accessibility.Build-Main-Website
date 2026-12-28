import type { Metadata } from "next"
import Link from "next/link"
import { BreadcrumbStructuredData } from "@/components/seo/structured-data"
import { GuideArticleSchema } from "@/components/seo/guide-article-schema"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { NextStep } from "@/components/next-step"
import { createMetadata } from "@/lib/metadata"
import { cn } from "@/lib/utils"
import { getToolBySlug, getToolHref } from "@/lib/tool-catalog"
import { Keys, Rich, ScreenReaderCommandsClient } from "./client-page"
import {
  SCREEN_READER_COMMANDS_CHECKED_LABEL,
  SCREEN_READER_COMMANDS_CHECKED_ON,
  cellStatusLabels,
  commandCount,
  commandRowCount,
  getCommandRow,
  keysToText,
  notCovered,
  plainText,
  screenReaders,
  vendorDocuments,
  type CommandLine,
  type ScreenReaderId,
  type VendorDocumentId,
} from "@/lib/data/screen-reader-commands"

// A reference, not a tutorial: the same tasks in six screen readers, each
// command read from the vendor's own documentation on the date printed on the
// page. All commands, versions and counts come from
// lib/data/screen-reader-commands.ts; nothing is typed again here.

const ROUTE = "/reference/screen-reader-commands"
const pageTitle = "Screen Reader Commands: NVDA, JAWS, VoiceOver, TalkBack"
const readerCount = screenReaders.length
const readerNames = screenReaders.map((reader) => reader.name)
const readerList = `${readerNames.slice(0, -1).join(", ")} and ${readerNames[readerNames.length - 1]}`
// The first sentence is what search results show (the meta tag is clamped at a sentence end).
const pageDescription = `${commandRowCount} everyday tasks in NVDA, JAWS, Narrator, VoiceOver and TalkBack, side by side, each command read from the vendor's own documentation. Covers ${readerList}. Checked on ${SCREEN_READER_COMMANDS_CHECKED_LABEL}.`

export const metadata: Metadata = createMetadata({
  title: pageTitle,
  description: pageDescription,
  path: ROUTE,
  type: "article",
  image: `/api/og?title=${encodeURIComponent("Screen Reader Commands, Side by Side")}&section=Reference`,
  keywords: [
    "screen reader commands",
    "screen reader keyboard shortcuts",
    "NVDA keyboard shortcuts",
    "JAWS keyboard shortcuts",
    "Narrator keyboard shortcuts",
    "VoiceOver commands",
    "VoiceOver gestures",
    "TalkBack gestures",
    "screen reader cheat sheet",
    "NVDA vs JAWS commands",
  ],
})

// The site has no /reference index page (it returns 404), so the structured
// breadcrumb names only pages that exist. The visible trail still shows
// "Reference" as plain text.
const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Screen reader commands", url: `https://accessibility.build${ROUTE}` },
]

// The site's own testing guide for each screen reader.
const testingGuides: Record<ScreenReaderId, { href: string; label: string }> = {
  nvda: { href: "/guides/nvda-screen-reader-testing", label: "NVDA testing guide" },
  jaws: { href: "/guides/jaws-screen-reader-testing", label: "JAWS testing guide" },
  narrator: { href: "/guides/screen-reader-testing", label: "Screen reader testing guide" },
  "voiceover-mac": { href: "/guides/voiceover-screen-reader-testing", label: "VoiceOver testing guide" },
  "voiceover-ios": { href: "/guides/voiceover-screen-reader-testing", label: "VoiceOver testing guide" },
  talkback: { href: "/guides/talkback-screen-reader-testing", label: "TalkBack testing guide" },
}

// ---------------------------------------------------------------------------
// FAQ answers are built from the data, so they cannot disagree with the table.
// ---------------------------------------------------------------------------

function lineWords(line: CommandLine, layout: "desktop" | "laptop" = "desktop"): string {
  const notation = line.keys ?? (layout === "laptop" ? line.laptop : line.desktop)
  const body = notation ? keysToText(notation) : plainText(line.gesture ?? line.steps ?? "")
  return line.when ? `${body} (${line.when})` : body
}

const headingRow = getCommandRow("heading")
const headingAnswer = screenReaders
  .map((reader) => `${reader.name}: ${lineWords(headingRow.cells[reader.id].lines[0])}.`)
  .join(" ")

const modifierAnswer = screenReaders
  .map((reader) => {
    const scope = reader.id === "voiceover-ios" ? " on iPhone and iPad" : reader.id === "voiceover-mac" ? " on a Mac" : ""
    return `${reader.modifier.label}${scope}${reader.id === "jaws" ? " in JAWS" : ""}: ${plainText(reader.modifier.explanation)}`
  })
  .join(" ")

const readLineRow = getCommandRow("read-line")
const nvdaLine = readLineRow.cells.nvda.lines[0]
const jawsLine = readLineRow.cells.jaws.lines[0]
const turnOnRow = getCommandRow("turn-on")
const talkbackKeyboardOn = turnOnRow.cells.talkback.lines.find((line) => line.keys)
const pauseRow = getCommandRow("pause-speech")
const menuRow = getCommandRow("open-menu")

const faqs = [
  {
    question: "Which command moves to the next heading in each screen reader?",
    answer: `${headingAnswer} With the single letter keys, add Shift to move to the previous heading.`,
  },
  {
    question: "What do NVDA, Narrator, VO and TalkBack mean when they appear in a command?",
    answer: `They are modifier keys that you hold while you press the rest of the command. ${modifierAnswer}`,
  },
  {
    question: "Why does a command from this table do nothing when I press it?",
    answer: `The usual reason is the mode. Single letter keys such as H work in NVDA's browse mode, while the JAWS Virtual Cursor is active, with Narrator's scan mode on, in TalkBack's Browse mode with a keyboard, and with single-key Quick Nav on an iPhone or iPad keyboard. VoiceOver on a Mac has single-key Quick Nav too, but Apple's Mac guide names only b and 1 as examples of its keys. In a text field the same keys type letters. The second reason is the keyboard layout: NVDA and JAWS each document a desktop layout and a laptop layout, and NVDA starts in the desktop layout. The third is that the key or gesture has been changed, which each vendor documents a way to do. The last is the version: this page was checked on ${SCREEN_READER_COMMANDS_CHECKED_LABEL} against the versions listed under each screen reader.`,
  },
  {
    question: "What is the difference between the desktop and laptop layouts?",
    answer: `NVDA and JAWS each publish two sets of keys. NVDA's desktop layout leans on the numeric keypad with Num Lock off, and NV Access suggests the laptop layout when a keyboard cannot provide one. Freedom Scientific's tables put Insert in the desktop column and Caps Lock in the laptop column. For example, reading the current line is ${lineWords(nvdaLine, "desktop")} in NVDA's desktop layout and ${lineWords(nvdaLine, "laptop")} in its laptop layout, and ${lineWords(jawsLine, "desktop")} or ${lineWords(jawsLine, "laptop")} in JAWS. Use the layout switch above the table to show one layout or both.`,
  },
  {
    question: "Do TalkBack gestures depend on the Android or TalkBack version?",
    answer: `Yes. Google's gesture tables are split into TalkBack 9.1 and up, and 8.2 and lower. Multi-finger gestures, such as the ${lineWords(pauseRow.cells.talkback.lines[0]).replace(/ \(.*\)$/, "")} that pauses speech and the ${lineWords(menuRow.cells.talkback.lines[0]).replace(/ \(.*\)$/, "")} that opens the TalkBack menu, need a device that supports them. Google names updated Android R, Pixel 3 and other manufacturers' devices such as Samsung Galaxy. With an external keyboard, the Enhanced keymap is on by default the first time TalkBack 16.2 or later is turned on${talkbackKeyboardOn?.keys ? `, and Google says the ${keysToText(talkbackKeyboardOn.keys)} shortcut for turning TalkBack on or off needs the latest version of Android 16` : ""}.`,
  },
  {
    question: "Where do these commands come from?",
    answer: `Every command was read in the vendor's own documentation on ${SCREEN_READER_COMMANDS_CHECKED_LABEL}: the NVDA User Guide and Commands Quick Reference, Freedom Scientific's JAWS web pages (its Help System download was not read), Microsoft's Narrator guide, Apple's VoiceOver guides for Mac, iPhone and iPad, and Google's Android Accessibility Help. Nothing is taken from third-party cheat sheets. Where a vendor documents no command for a task, the cell says so and gives the nearest documented way when there is one.`,
  },
]

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

const linkClass =
  "font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"
const h2Class = "text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
const proseClass = "mt-3 max-w-[70ch] leading-7 text-slate-700 dark:text-slate-300"

function DocumentLink({ id }: { id: VendorDocumentId }) {
  const document = vendorDocuments[id]
  return (
    <a href={document.url} className={linkClass}>
      {document.title}
    </a>
  )
}

const documentsByReader = screenReaders.map((reader) => ({
  reader,
  documents: (Object.keys(vendorDocuments) as VendorDocumentId[]).filter(
    (id) => vendorDocuments[id].screenReader === reader.id,
  ),
}))

const simulator = getToolBySlug("screen-reader-simulator")

export default function ScreenReaderCommandsPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <GuideArticleSchema
        route={ROUTE}
        title={pageTitle}
        description={pageDescription}
        datePublished={SCREEN_READER_COMMANDS_CHECKED_ON}
        section="Reference"
        author={{ name: "The Accessibility.build team", url: "https://accessibility.build/about", type: "Organization" }}
      />

      <div className="min-h-screen bg-white pb-20 pt-12 dark:bg-slate-950 print:pb-0 print:pt-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="border-b border-slate-200 dark:border-slate-800 print:hidden">
          <div className="container-wide py-3">
            <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href="/" className="underline-offset-2 hover:text-blue-700 hover:underline dark:hover:text-blue-300">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>Reference</li>
              <li aria-hidden="true">/</li>
              <li>
                <span className="font-medium text-slate-900 dark:text-white" aria-current="page">
                  Screen reader commands
                </span>
              </li>
            </ol>
          </div>
        </nav>

        {/* Hero */}
        <header className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40 print:border-0 print:bg-white">
          <div className="container-wide py-10 lg:py-12 print:py-2">
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400 print:hidden">
              Reference &middot; {readerCount} screen readers
            </p>
            <h1 className="mt-3 max-w-4xl text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl print:mt-0 print:text-xl">
              Screen reader commands, side by side
            </h1>
            <p className="mt-4 max-w-[68ch] text-lg leading-8 text-slate-700 dark:text-slate-300 print:hidden">
              The same {commandRowCount} tasks in {readerList}. Search by task or by key, show only the screen
              readers you use, or put two next to each other to translate from the one you know to the one you are
              learning.
            </p>
            <p className="mt-4 text-sm font-semibold text-slate-900 dark:text-white print:mt-1 print:text-xs">
              Checked against vendor documentation on{" "}
              <time dateTime={SCREEN_READER_COMMANDS_CHECKED_ON}>{SCREEN_READER_COMMANDS_CHECKED_LABEL}</time>.
            </p>
            <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 text-sm text-slate-700 dark:text-slate-300 print:hidden">
              <div className="flex flex-col-reverse">
                <dt>Tasks compared</dt>
                <dd className="text-2xl font-bold text-slate-900 dark:text-white">{commandRowCount}</dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt>Commands and gestures listed</dt>
                <dd className="text-2xl font-bold text-slate-900 dark:text-white">{commandCount}</dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt>Screen readers</dt>
                <dd className="text-2xl font-bold text-slate-900 dark:text-white">{readerCount}</dd>
              </div>
            </dl>
          </div>
        </header>

        <div className="container-wide">
          {/* How to read the notation */}
          <section aria-labelledby="notation-heading" className="pt-12 print:pt-3">
            <h2 id="notation-heading" className={cn(h2Class, "print:text-sm")}>
              How to read the notation
            </h2>
            <div className="mt-3 max-w-[70ch] space-y-3 leading-7 text-slate-700 dark:text-slate-300 print:text-[10px] print:leading-normal">
              <p>
                Each key sits in its own box. A plus sign means press the keys together, so{" "}
                <Keys notation="Ctrl+Alt+N" /> is three keys held at once. The word &ldquo;then&rdquo; means press one
                step, release, and press the next, as in <Keys notation="Insert+Space > H" />. The word
                &ldquo;or&rdquo; separates two ways of doing the same thing. A range such as <Keys notation="1~6" />{" "}
                means any one key in that range.
              </p>
              <p>
                Gestures are written in words. The smaller text under a command names the mode, setting or device
                it depends on, such as browse mode or an external keyboard.
              </p>
              <p className="print:hidden">
                A cell marked &ldquo;{cellStatusLabels["no-direct-equivalent"]}&rdquo; means the vendor documents no
                command for that task, and shows the nearest documented way. &ldquo;
                {cellStatusLabels["not-listed"]}&rdquo; means the document we checked lists nothing for it.
                &ldquo;{cellStatusLabels["not-applicable"]}&rdquo; means the task does not exist on that platform.
              </p>
            </div>

            <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white print:mt-2 print:text-xs">
              The modifier keys
            </h3>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2 print:mt-1 print:grid-cols-2 print:gap-y-1 print:text-[9px]">
              {screenReaders.map((reader) => (
                <div key={reader.id}>
                  <dt className="font-semibold text-slate-900 dark:text-white">
                    <span className="mr-2 inline-block rounded border border-slate-500 bg-slate-50 px-1.5 py-0.5 font-mono text-[0.8125rem] font-normal leading-tight text-slate-900 dark:border-slate-400 dark:bg-slate-800 dark:text-slate-100 print:px-1 print:py-0 print:text-[9px]">
                      {reader.modifier.label}
                    </span>
                    {reader.name}
                  </dt>
                  <dd className="mt-1 text-sm leading-6 text-slate-700 dark:text-slate-300 print:mt-0 print:text-[9px] print:leading-normal">
                    <Rich text={reader.modifier.explanation} />{" "}
                    <span className="print:hidden">
                      Source: <DocumentLink id={reader.modifier.source} />.
                    </span>
                  </dd>
                </div>
              ))}
            </dl>

            <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white print:hidden">
              Desktop and laptop layouts
            </h3>
            <p className={cn(proseClass, "print:hidden")}>
              NVDA and JAWS each document two sets of keys, one for a keyboard with a numeric keypad and one for a
              laptop. NVDA starts in the desktop layout. The finder shows the desktop keys until you switch, and the
              switch changes only the cells where the vendor gives two layouts. Narrator has a Standard and a Legacy
              layout, and this page lists the Standard one.
            </p>
          </section>

          {/* The finder */}
          <section aria-labelledby="finder-heading" className="pt-12 print:pt-3">
            <h2 id="finder-heading" className={cn(h2Class, "print:hidden")}>
              Find a command
            </h2>
            <p className={cn(proseClass, "mb-6 print:hidden")}>
              The whole table is on the page. The controls only hide rows and columns, and your choices are kept in
              the address so you can bookmark or share a view.
            </p>
            <ScreenReaderCommandsClient />
          </section>

          {/* Notes per screen reader */}
          <section aria-labelledby="notes-heading" className="pt-14 print:hidden">
            <h2 id="notes-heading" className={h2Class}>
              Notes on each screen reader
            </h2>
            <p className={proseClass}>
              The version each column was checked against, the documents it came from, and what to know before you
              rely on it. To learn a screen reader from the start, use the testing guide linked under each one.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {screenReaders.map((reader) => (
                <div
                  key={reader.id}
                  className="rounded-xl border border-slate-300 bg-white p-5 dark:border-slate-700 dark:bg-slate-900"
                >
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{reader.name}</h3>
                  <dl className="mt-3 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    <div>
                      <dt className="inline font-semibold text-slate-900 dark:text-white">Version checked: </dt>
                      <dd className="inline">
                        {reader.versionChecked}. {reader.versionNote}
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-900 dark:text-white">Platform: </dt>
                      <dd className="inline">
                        {reader.platform}, from {reader.vendor}.
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-900 dark:text-white">Documents read: </dt>
                      <dd className="inline">
                        {reader.primaryDocuments.slice(0, 3).map((id, index) => (
                          <span key={id}>
                            {index > 0 ? ", " : null}
                            <DocumentLink id={id} />
                          </span>
                        ))}
                        {reader.primaryDocuments.length > 3 ? (
                          <>
                            {" "}
                            and others listed under{" "}
                            <a href={`#sources-${reader.id}`} className={linkClass}>
                              sources for {reader.shortName}
                            </a>
                          </>
                        ) : null}
                        .
                      </dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-slate-900 dark:text-white">Checked on: </dt>
                      <dd className="inline">
                        <time dateTime={SCREEN_READER_COMMANDS_CHECKED_ON}>{SCREEN_READER_COMMANDS_CHECKED_LABEL}</time>.
                      </dd>
                    </div>
                  </dl>
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {reader.notes.map((note) => (
                      <li key={note}>
                        <Rich text={note} />
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-sm">
                    <Link href={testingGuides[reader.id].href} className={linkClass}>
                      {testingGuides[reader.id].label}
                    </Link>
                  </p>
                </div>
              ))}
            </div>
            <p className={proseClass}>
              Comparing the two most used desktop screen readers? See{" "}
              <Link href="/guides/nvda-vs-jaws" className={linkClass}>
                NVDA vs JAWS
              </Link>
              .
            </p>
          </section>

          {/* What this page does not cover */}
          <section aria-labelledby="not-covered-heading" className="pt-14 print:hidden">
            <h2 id="not-covered-heading" className={h2Class}>
              What this page does not cover
            </h2>
            <ul className="mt-3 max-w-[70ch] list-disc space-y-1.5 pl-5 leading-7 text-slate-700 dark:text-slate-300">
              {notCovered.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className={proseClass}>
              Vendors change commands between releases. If a command here differs from the vendor&rsquo;s current
              documentation, our{" "}
              <Link href="/corrections-policy" className={linkClass}>
                corrections policy
              </Link>{" "}
              explains how to tell us and how fixes are recorded.
            </p>
          </section>

          {/* Sources */}
          <section aria-labelledby="sources-heading" className="pt-14 print:hidden">
            <h2 id="sources-heading" className={h2Class}>
              Sources
            </h2>
            <p className={proseClass}>
              Every document below is the vendor&rsquo;s own and was opened on{" "}
              <time dateTime={SCREEN_READER_COMMANDS_CHECKED_ON}>{SCREEN_READER_COMMANDS_CHECKED_LABEL}</time>. Tick
              &ldquo;Name the source document in each cell&rdquo; in the finder to see which one each command came
              from.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-8 lg:grid-cols-2">
              {documentsByReader.map(({ reader, documents }) => (
                <div key={reader.id}>
                  <h3 id={`sources-${reader.id}`} className="text-lg font-semibold text-slate-900 dark:text-white">
                    {reader.name}
                  </h3>
                  <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
                    {documents.map((id) => (
                      <li key={id}>
                        <DocumentLink id={id} />. {vendorDocuments[id].publisher}. Describes:{" "}
                        {vendorDocuments[id].describes}.
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* Next step */}
          <NextStep
            source="reference_screen_reader_commands"
            className="mt-16 max-w-4xl print:hidden"
            heading="Check a page before you open a screen reader"
            body="Paste the address of a live page to see which WCAG failures an automated scan finds on it. A scan cannot tell you how a page sounds, so use the commands above to test the rest by hand."
            link={
              simulator
                ? { label: simulator.title, href: getToolHref(simulator), description: simulator.description }
                : undefined
            }
          />

          {/* FAQ */}
          <div className="mt-16 max-w-3xl print:hidden">
            <FaqSection faqs={faqs} />
          </div>

          {/* Related */}
          <div className="mt-16 print:hidden">
            <RelatedContent
              excludeUrl={ROUTE}
              content="screen reader testing NVDA JAWS VoiceOver TalkBack Narrator keyboard commands gestures"
              title="Related reading"
              maxItems={4}
              showDescriptions
            />
          </div>
        </div>
      </div>
    </>
  )
}
