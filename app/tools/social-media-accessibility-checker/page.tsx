import Link from "next/link"
import SocialPostChecker from "@/components/tools/social-post-checker/social-post-checker"
import { NextStep } from "@/components/next-step"
import { FaqSection } from "@/components/seo/faq-section"
import { RelatedContent } from "@/components/seo/related-content"
import { BreadcrumbStructuredData, ToolStructuredData } from "@/components/seo/structured-data"
import { createMetadata } from "@/lib/metadata"
import { THRESHOLDS as READABILITY } from "@/lib/readability/analyse"
import { LOWER_SECONDARY_GRADE } from "@/lib/readability/formulas"
import { THRESHOLDS } from "@/lib/social-post/analyse"
import { THREE_PIECE_FIX_LETTERS, TWO_PIECE_FIX_LETTERS, UNKNOWN_CHUNK_LETTERS } from "@/lib/social-post/hashtags"
import { CONFIDENT_LETTERS, MARKED_LETTERS, MIN_RUN, STACKED_MARKS, TURNED_LETTERS } from "@/lib/social-post/lookalikes"
import { PLATFORMS_WITHOUT_A_STATED_LIMIT, PLATFORM_DESCRIPTION_LIMITS } from "@/lib/social-post/platform-limits"
import { READ_ON, SOURCES, SOURCE_KIND_LABEL, SOURCE_ORDER, type SourceId } from "@/lib/social-post/sources"
import { wcagRefs } from "@/lib/social-post/wcag-refs"
import { DATES, EXCEPTIONS, TITLE_II_REVIEWED_ON, TITLE_II_ROUTE } from "@/lib/title-ii/data"

const ROUTE = "/tools/social-media-accessibility-checker"
const pageTitle = "Social Media Accessibility Checker for Posts and Alt Text"
const pageDescription =
  "Check a social media post's hashtags, emoji, fancy text, capitals, links and alt text against W3C, government and platform guidance. Every finding quotes your text and cites its source, and a preview shows roughly how a screen reader reads the post. Free, and nothing leaves your browser."

export const metadata = createMetadata({
  title: pageTitle,
  path: ROUTE,
  description: pageDescription,
  keywords: [
    "social media accessibility checker",
    "accessible social media posts",
    "hashtag accessibility camel case",
    "emoji screen reader",
    "alt text character limit",
    "fancy text accessibility",
    "Unicode bold text screen reader",
    "social media alt text checker",
    "ADA Title II social media",
    "accessible hashtags",
  ],
  image: `/api/og?title=${encodeURIComponent("Social Media Accessibility Checker")}&section=Free tool`,
})

const breadcrumbs = [
  { name: "Home", url: "https://accessibility.build" },
  { name: "Tools", url: "https://accessibility.build/tools" },
  { name: "Social Media Accessibility Checker", url: `https://accessibility.build${ROUTE}` },
]

const LINK = "font-medium text-teal-800 underline underline-offset-2 hover:decoration-2 dark:text-teal-300"
const H2 = "font-serif text-2xl font-semibold text-slate-900 dark:text-white sm:text-3xl"
const PROSE = "mt-4 space-y-4 leading-7 text-slate-700 dark:text-slate-300"
const TH =
  "border-b border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400"
const TD = "border-b border-slate-200 px-4 py-3 dark:border-slate-800"
const ROW_TH = "border-b border-slate-200 px-4 py-3 text-left font-medium text-slate-900 dark:border-slate-800 dark:text-white"
const TABLE_WRAP =
  "mt-6 overflow-x-auto rounded-lg border border-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-slate-800"

const refs = wcagRefs()
/** "1.2.2 Captions (Prerecorded)", with the title read from the criteria data. */
const sc = (number: string) => `${number} ${refs[number]?.title ?? ""}`.trim()
const cite = (...ids: SourceId[]) => ids.map((id) => SOURCES[id].short).join("; ")

// The Title II exception as the site's Title II page states it (28 CFR 35.201(e)).
const socialException = EXCEPTIONS.find((exception) => exception.cite === "35.201(e)")

interface RuleRow {
  what: string
  when: string
  level: string
  basis: string
}

/** "(optional)" marks guidance the UK Government Communication Service lists under "May do". */
const GCS_OPTIONAL = `${SOURCES.gcs.short} (optional)`
const OUR_READING = "Check (our reading)"

const RULE_GROUPS: { group: string; rows: RuleRow[] }[] = [
  {
    group: "Hashtags",
    rows: [
      {
        what: "Several words in one case",
        when: "A hashtag written in one case that our word lists split into common English words. A tag that is itself a known word, name, place or brand is left alone.",
        level: `Fix for three or more words in a tag of ${THREE_PIECE_FIX_LETTERS} letters or more, or two words in a tag of ${TWO_PIECE_FIX_LETTERS} letters or more. Check, with a suggested spelling, for shorter tags. Check, with no suggestion, when our lists know only part of a tag, or none of a tag of ${UNKNOWN_CHUNK_LETTERS} letters or more.`,
        basis: `${cite("s508", "ausm")}; ${GCS_OPTIONAL}`,
      },
      { what: "Too many hashtags", when: `More than ${THRESHOLDS.maxHashtags} in the post.`, level: "Check", basis: `${cite("ausm")}; ${GCS_OPTIONAL}` },
      { what: "Hashtag before the end", when: "A hashtag with ordinary words after it.", level: "Check", basis: GCS_OPTIONAL },
    ],
  },
  {
    group: "Emoji",
    rows: [
      {
        what: "Emoji in a row",
        when: "Two or more emoji with nothing but spaces between them.",
        level: `Check for two. Fix for ${THRESHOLDS.emojiRunFix} or more in the post.`,
        basis: `${cite("s508")}; ${GCS_OPTIONAL}`,
      },
      { what: "Too many emoji", when: `More than ${THRESHOLDS.maxEmoji} in the post.`, level: "Check", basis: `${GCS_OPTIONAL}; ${cite("s508")}` },
      { what: "The same emoji again", when: "One emoji used in more than one place.", level: "Check", basis: `${GCS_OPTIONAL}; ${cite("s508")}` },
      {
        what: "Emoji as bullet points",
        when: "Two or more lines that start with an emoji and go on with words.",
        level: "Check",
        basis: `${GCS_OPTIONAL}; ${cite("s508")}`,
      },
      {
        what: "Emoji in the middle of the text",
        when: "An emoji with words before and after it on the same line.",
        level: "Check",
        basis: `${GCS_OPTIONAL}; ${cite("s508", "ausm")}`,
      },
      { what: "Emoji at the start", when: "The post, or a line, begins with an emoji.", level: OUR_READING, basis: cite("s508") },
      {
        what: "Emoticons",
        when: "Faces made of punctuation, such as a colon followed by a bracket, and faces built from symbols inside brackets.",
        level: "Fix. Check for those that can also be ordinary text, and for faces built from symbols.",
        basis: cite("h86", "wcag22", "ausm"),
      },
    ],
  },
  {
    group: "Letters and symbols",
    rows: [
      {
        what: "Look-alike letters (fancy text)",
        when: `${MIN_RUN} or more characters in a row from Unicode's mathematical alphabets, circled and squared letters, fullwidth forms, small capitals or raised and lowered letters. Also single styled letters with spaces between them, and styled letters mixed into ordinary words.`,
        level: `Fix for ${CONFIDENT_LETTERS} or more that spell English words, with no mathematical signs on the line. Check otherwise.`,
        basis: cite("f71", "unicodeSymbols", "ucd", "s508", "nvda"),
      },
      {
        what: "Letters from different alphabets in one word",
        when: "A word that mixes Latin, Greek or Cyrillic letters which Unicode lists as look-alikes of one another.",
        level: "Check",
        basis: cite("f71", "uts39"),
      },
      {
        what: "Upside-down text",
        when: `${TURNED_LETTERS} or more "turned" letters across two or more words, outside phonetic transcription.`,
        level: "Check",
        basis: cite("f71", "ucd", "s508"),
      },
      {
        what: "Accent marks, strikethrough and underline made of marks",
        when: `${STACKED_MARKS} or more combining marks on one letter, two or more on each of ${MARKED_LETTERS} letters, or the same line-drawing mark on ${MARKED_LETTERS} or more letters of a word.`,
        level: OUR_READING,
        basis: cite("unicodeLatin", "ucd", "s508"),
      },
      {
        what: "Capital letters",
        when: `${THRESHOLDS.capsRunCheck} or more words in a row in capitals. Abbreviations, Roman numerals and one-letter words are not counted, and a comma ends the run.`,
        level: "Check",
        basis: cite("lowVision", "gcs", "govukStyle"),
      },
      {
        what: "Letters spaced out",
        when: `${THRESHOLDS.spacedLetters} or more single letters with one space between each.`,
        level: "Check",
        basis: cite("f32"),
      },
      {
        what: "Pictures made of characters",
        when: "Two or more lines in a row made mostly of symbols, or lines of box-drawing or braille characters. Lines of code brackets are left alone.",
        level: `Fix for ${THRESHOLDS.artFixLines} lines and ${THRESHOLDS.artFixSymbols} symbols or more. Check for less, and for box-drawing and braille characters.`,
        basis: cite("wcag22", "f72", "h86"),
      },
      {
        what: "Rows of repeated symbols",
        when: `One symbol, or two taking turns, ${THRESHOLDS.separatorRun} or more times in a row. Full stops, exclamation marks and question marks are left alone.`,
        level: OUR_READING,
        basis: cite("nvda", "wcag22"),
      },
    ],
  },
  {
    group: "Links",
    rows: [
      { what: "Long web address", when: `An address of more than ${THRESHOLDS.longUrlCharacters} characters.`, level: OUR_READING, basis: cite("gcs") },
      {
        what: "Shortened link",
        when: "An address from a general link shortener such as bit.ly or tinyurl, with or without https in front.",
        level: "Check",
        basis: cite("gcs"),
      },
    ],
  },
  {
    group: "Image description",
    rows: [
      { what: "No description", when: "You tick image or GIF and the description box is empty.", level: "Fix", basis: cite("wcag22", "s508", "gcs") },
      {
        what: "Not a description",
        when: 'The description is a file name, a web address, a stand-in such as "n/a", or a word like "image".',
        level: 'Fix. Check for a short label such as "team photo".',
        basis: cite("f30"),
      },
      { what: 'Starts with "image of"', when: 'The description opens with "image of", "picture of" or similar.', level: "Check", basis: cite("waiImageTips", "gcs", "xWrite") },
      { what: "Repeats the post", when: "The description says the same thing as the post text.", level: "Check", basis: cite("s508", "xWrite") },
      {
        what: "In capitals",
        when: `${Math.round(THRESHOLDS.descriptionCapsShare * 100)}% or more of the description's letters are capitals.`,
        level: "Check",
        basis: cite("xWrite"),
      },
      { what: "Hashtag or web address inside", when: "The description contains a hashtag or a link.", level: "Check", basis: cite("gcs", "xWrite") },
      { what: "Longer than a platform states", when: "It is over a limit a platform states. See the table below.", level: "Check", basis: cite("xWrite", "pinterest", "linkedinApi") },
      {
        what: "Emoji and look-alike letters",
        when: "The emoji, look-alike letter and combining mark checks above, run on the description.",
        level: "Fix for words in look-alike letters. Check for the rest: the emoji guidance is written about post text.",
        basis: cite("f71", "s508", "gcs"),
      },
      { what: "Words in the image", when: "You tick image. A reminder: the tool cannot see it.", level: "Check", basis: cite("gcs", "xWrite", "ausm", "wcag22") },
    ],
  },
  {
    group: "Video and GIF (reminders when you tick them)",
    rows: [
      { what: "Captions", when: `WCAG ${sc("1.2.2")}.`, level: "Check", basis: cite("wcag22", "s508", "gcs") },
      { what: "Audio description", when: `WCAG ${sc("1.2.3")} and ${sc("1.2.5")}.`, level: "Check", basis: cite("wcag22", "s508", "gcs") },
      { what: "Flashing", when: `WCAG ${sc("2.3.1")}.`, level: "Check", basis: cite("wcag22", "gcs", "s508") },
      { what: "Movement that cannot be stopped", when: `For a GIF: WCAG ${sc("2.2.2")}.`, level: "Check", basis: cite("s508", "wcag22") },
    ],
  },
  {
    group: "Reading",
    rows: [
      {
        what: "Long sentence",
        when: `A sentence of more than ${READABILITY.longSentenceWords} words. A line break ends a sentence, and hashtags after the last sentence are not counted.`,
        level: "Check",
        basis: cite("s508", "gcs"),
      },
      {
        what: "Reading level",
        when: `Only for posts in English of ${READABILITY.minWordsForScores} words or more, when the average grade is above ${LOWER_SECONDARY_GRADE}. WCAG ${sc("3.1.5")}.`,
        level: "Check",
        basis: cite("wcag22", "s508"),
      },
    ],
  },
]

const xLimit = PLATFORM_DESCRIPTION_LIMITS.find((limit) => limit.platform === "X")
const pinterestLimit = PLATFORM_DESCRIPTION_LIMITS.find((limit) => limit.platform === "Pinterest")
const linkedinLimit = PLATFORM_DESCRIPTION_LIMITS.find((limit) => limit.platform === "LinkedIn")
const count = (value: number | undefined) => (value ?? 0).toLocaleString("en-GB")

const FAQS = [
  {
    question: "Is my post sent anywhere?",
    answer:
      "No. The check runs in your browser. When you press Check post, the page downloads three data files (emoji names, Unicode character names, and lists of English words, names and places) and does the work on your device. The text you paste is not sent to our server, stored or logged.",
  },
  {
    question: "Why capitalise each word in a hashtag?",
    answer:
      "Section508.gov, the US government's accessibility site, says a screen reader may treat a multiword hashtag as one word and read it that way, which can come out confusing or unintelligible, so each word should start with a capital: #FourthOfJuly. The Australian Government Style Manual gives the same instruction and calls it camel case. The UK Government Communication Service lists it as an optional practice, under the names Title Case and Pascal Case.",
  },
  {
    question: "Do screen readers read emoji out loud?",
    answer:
      "Often, but it depends on the software and its settings. Section508.gov says screen readers describe each emoji individually. In NVDA it is a setting: the user guide for NVDA 2026.3.3 says to turn the option on if you want NVDA to speak emoji descriptions from the Unicode Consortium's CLDR data, and that you may wish to turn it off if your speech synthesiser speaks emoji descriptions itself. This tool shows the CLDR English short name for each emoji, which Unicode describes as a name that can be used for text-to-speech. Your audience may hear different words, or none.",
  },
  {
    question: "Is bold or italic text from a font generator accessible?",
    answer:
      "It is not bold text. It is a string of separate Unicode characters, such as those in the Mathematical Alphanumeric Symbols block, and the Unicode Standard says characters from that block should not be used to style non-mathematical text. W3C lists look-alike characters used in place of the real ones, with no text alternative, as a failure of WCAG 1.1.1. Some software copes: NVDA's user guide for version 2026.3.3 says its Unicode normalization setting, on by default, speaks a bold h as the letter h. That is one screen reader in one version. Ordinary letters avoid the question.",
  },
  {
    question: "How long can alt text be on each platform?",
    answer: `As of ${READ_ON}: X's Help Center states a limit of ${count(xLimit?.characters)} characters, and Pinterest Help states ${count(pinterestLimit?.characters)}. LinkedIn's developer documentation gives ${count(linkedinLimit?.characters)} characters for the altText field of its MultiImage API and recommends fewer than 120. The help pages of Facebook, Instagram, Threads and LinkedIn's own app give no number, so this tool does not check against one for them. This tool counts Unicode code points, so an emoji built from several joined characters counts as several, and a platform may count differently.`,
  },
  {
    question: "Does a social media post have to meet WCAG?",
    answer:
      "It depends on who you are and which law applies to you. For US state and local governments, the ADA Title II web rule excepts only social media posts made before the entity's compliance date (28 CFR 35.201(e)), so later posts are covered. For US federal agencies, Section508.gov says Section 508 covers content they post to social media. This tool applies published guidance and does not tell you what the law requires of you.",
  },
  {
    question: "Does it work in languages other than English?",
    answer:
      `Partly. The emoji, look-alike character, capital letter, link and image description checks work on any text, and posts in scripts without capital letters are not flagged for capitals. The hashtag word lists, the emoji names and the reading level are English only. A hashtag in a script other than Latin is left alone. When our lists know none of a one-case hashtag in Latin letters, it is left alone if it is shorter than ${UNKNOWN_CHUNK_LETTERS} letters, and raised as a question, with no suggested spelling, if it is ${UNKNOWN_CHUNK_LETTERS} letters or more. No reading level is given when most of a post's words are not English.`,
  },
]

export default function SocialMediaAccessibilityCheckerPage() {
  return (
    <>
      <BreadcrumbStructuredData breadcrumbs={breadcrumbs} />
      <ToolStructuredData
        name="Social Media Accessibility Checker"
        description={pageDescription}
        url={`https://accessibility.build${ROUTE}`}
        applicationCategory="UtilitiesApplication"
        operatingSystem="Any"
        featureList={[
          "Checks hashtags, emoji, look-alike Unicode text, capitals, links and image descriptions in a pasted post",
          "Every finding quotes the text that triggered it and links to its source",
          "Shows each emoji's Unicode CLDR English short name and an approximate reading preview",
          "Reminders for captions, audio description and flashing mapped to WCAG success criteria",
          "Runs in the browser: the post is not sent to a server",
        ]}
      />

      <div className="bg-white pb-20 dark:bg-slate-950">
        <header className="border-b border-slate-200 bg-slate-50 pt-12 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="container-wide py-10 lg:py-14">
            <nav aria-label="Breadcrumb" className="mb-6">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link href="/" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link href="/tools" className="hover:text-teal-700 dark:hover:text-teal-300">
                    Tools
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li className="text-slate-900 dark:text-white">Social Media Accessibility Checker</li>
              </ol>
            </nav>
            <p className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-600 dark:text-slate-400">
              Free tool &middot; Runs in your browser
            </p>
            <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-[1.1] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Is your social media post accessible?
            </h1>
            <p className="mt-6 max-w-[62ch] text-lg leading-8 text-slate-700 dark:text-slate-300">
              Paste a post before you publish it. The checker reads the hashtags, emoji, styled text, capitals, links
              and image description, and tells you what to fix and what to check, quoting the exact text and the
              guidance behind each point. It also shows roughly how a screen reader reads the post, with every emoji
              replaced by its Unicode CLDR English short name.
            </p>
          </div>
        </header>

        <div className="container-wide">
          <div className="mx-auto max-w-6xl py-12">
            <SocialPostChecker wcag={refs} />

            <section aria-labelledby="checks-heading" className="mt-16">
              <h2 id="checks-heading" className={H2}>
                What this checks
              </h2>
              <div className={`${PROSE} max-w-[68ch]`}>
                <p>
                  A finding is marked <strong>Fix</strong> when published guidance says to avoid or change something
                  and the tool is confident it has found it. Everything else is marked <strong>Check</strong>: the
                  tool cannot be sure what it found, the answer depends on what you meant, the guidance lists the
                  practice as optional, or the point is our own reading of the guidance. &ldquo;Our reading&rdquo;
                  in the table means the source does not name this exact case and we have applied it.
                </p>
                <p>
                  The {SOURCES.gcs.short} sorts its standards into what you must do, what you should do and what you
                  may do, which it calls optional. Everything it says about hashtags and emoji is in the optional
                  group. The table marks those entries &ldquo;(optional)&rdquo;, and each finding that relies on
                  them says the guidance lists the practice as optional.
                </p>
                <p>
                  Two numbers in the table come from the guidance: no more than {THRESHOLDS.maxHashtags} hashtags (
                  {SOURCES.ausm.short}; the {SOURCES.gcs.short} says 1 to 2) and no more than {THRESHOLDS.maxEmoji}{" "}
                  emoji ({SOURCES.gcs.short}). Every other number in the table is this tool&apos;s own cut-off for
                  when to speak up. No source gives it.
                </p>
              </div>
              <div tabIndex={0} role="region" aria-label="Every check, when it is raised, how it is marked and the guidance it comes from" className={TABLE_WRAP}>
                <table className="w-full min-w-[44rem] border-collapse text-sm">
                  <caption className="sr-only">Every check, when it is raised, how it is marked and the guidance it comes from</caption>
                  <thead>
                    <tr>
                      {["Check", "When it is raised", "Marked as", "Based on"].map((heading) => (
                        <th key={heading} scope="col" className={TH}>
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  {RULE_GROUPS.map(({ group, rows }) => (
                    <tbody key={group} className="text-slate-700 dark:text-slate-300">
                      <tr>
                        <th scope="rowgroup" colSpan={4} className="border-b border-slate-200 bg-slate-100 px-4 py-2 text-left text-sm font-semibold text-slate-900 dark:border-slate-800 dark:bg-slate-800 dark:text-white">
                          {group}
                        </th>
                      </tr>
                      {rows.map((row) => (
                        <tr key={row.what} className="align-top">
                          <th scope="row" className={ROW_TH}>
                            {row.what}
                          </th>
                          <td className={TD}>{row.when}</td>
                          <td className={TD}>{row.level}</td>
                          <td className={TD}>{row.basis}</td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
            </section>

            <section aria-labelledby="limits-heading" className="mt-12 max-w-[68ch]">
              <h2 id="limits-heading" className={H2}>
                What it cannot check
              </h2>
              <ul className="mt-4 list-disc space-y-3 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                <li>
                  It cannot see your image. It checks the words of a description, not whether they describe the
                  picture. For images already on a web page, the{" "}
                  <Link href="/tools/alt-text-checker" className={LINK}>
                    Alt Text Checker
                  </Link>{" "}
                  can review them.
                </li>
                <li>
                  It cannot see your video or GIF. Captions, audio description, flashing and movement are reminders,
                  each tied to its WCAG criterion.
                </li>
                <li>
                  It cannot see colours. Text placed on an image or a coloured background needs enough contrast: the{" "}
                  <Link href="/tools/text-over-image-contrast-checker" className={LINK}>
                    Text Over Image Contrast Checker
                  </Link>{" "}
                  measures that.
                </li>
                <li>
                  It does not know what each platform adds around your post, such as link cards, polls, stickers or
                  automatic alt text.
                </li>
                <li>
                  It cannot hear your post. The reading preview is built from Unicode CLDR English short names. It is
                  not a recording of any screen reader, and it does not replace listening to your post with one.
                </li>
                <li>
                  The hashtag check knows English words, names and places, not every word. It suggests a spelling
                  only when a tag splits into common words and is not itself a word, name, place or brand it knows.
                  When it is unsure it asks whether the tag is several words and suggests nothing. It can still miss
                  a multiword tag, and it never changes anything unless you tick the box.
                </li>
                <li>
                  It reads other languages only in part. Hashtags in scripts other than Latin are left alone. When
                  our lists know none of a one-case tag in Latin letters, it is left alone if it is shorter than{" "}
                  {UNKNOWN_CHUNK_LETTERS} letters, and raised as a question with no suggested spelling if it is{" "}
                  {UNKNOWN_CHUNK_LETTERS} letters or more. No reading level is given when most of the words are not
                  English.
                </li>
                <li>
                  It cannot tell every use of a character from every other. Mathematics, phonetic transcription,
                  code, real braille and accents that belong to a language are meant to be left alone or raised only
                  as a question. Fullwidth letters are left alone when the post has at least as many Chinese,
                  Japanese or Korean characters as fullwidth letters, and raised as a question otherwise.
                </li>
                <li>
                  It does not know how a platform counts characters. Lengths here are counts of Unicode code points,
                  so an emoji built from several joined characters counts as several.
                </li>
              </ul>
              <p className="mt-4 text-sm leading-6 text-slate-600 dark:text-slate-400">
                Two things you might expect are not flagged, because we found no authoritative guidance that calls
                them a barrier: mentions of other accounts, and strings of exclamation or question marks.
              </p>
            </section>

            <section aria-labelledby="preview-heading" className="mt-12 max-w-[68ch]">
              <h2 id="preview-heading" className={H2}>
                About the reading preview
              </h2>
              <div className={PROSE}>
                <p>
                  The preview replaces each emoji, and each symbol that Unicode CLDR names, with its English short
                  name from CLDR, the data set Unicode describes as giving names that can be used for text-to-speech.
                  These are not the characters&apos; formal Unicode names. Look-alike letters are shown as the
                  ordinary letters they stand in for, with a note, because software differs on whether it reads them
                  as letters.
                </p>
                <p>
                  Everything else is shown exactly as you wrote it. A hashtag is not split into words and a row of
                  symbols is not turned into a count, because no source we use says a screen reader does either. Where
                  a hashtag we question is written in one case, a note says it may be read as one run of letters,
                  which is the problem Section508.gov describes.
                </p>
                <p>
                  What a real listener hears depends on their screen reader, voice and settings. The user guide for
                  NVDA 2026.3.3 is a good illustration. Speaking emoji descriptions from the Unicode CLDR data is an
                  option in NVDA, and the guide says you may wish to turn it off if your speech synthesiser speaks
                  emoji descriptions itself. NVDA has a punctuation and symbol level that sets how much punctuation
                  is spoken as words. And it has a Unicode normalization setting, on by default, that speaks a bold
                  &ldquo;𝐡&rdquo; as &ldquo;h&rdquo;. Other screen readers make their own choices, and people
                  change these settings. The site&apos;s{" "}
                  <Link href="/tools/screen-reader-simulator" className={LINK}>
                    screen reader preview for web pages
                  </Link>{" "}
                  takes the same approach: plain wording that imitates no one product.
                </p>
              </div>
            </section>

            <section aria-labelledby="who-heading" className="mt-12 max-w-[68ch]">
              <h2 id="who-heading" className={H2}>
                Who has to do this
              </h2>
              <div className={PROSE}>
                <p>
                  In the United States, the ADA Title II web rule sets accessibility requirements for the web content
                  of state and local governments. It has a short list of exceptions, and the one for social media
                  covers only the past.
                </p>
                {socialException && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {socialException.title} (28 CFR {socialException.cite})
                    </p>
                    <p className="mt-2">
                      {socialException.text} {socialException.catch}
                    </p>
                  </div>
                )}
                <p>
                  The compliance date is {DATES.large.label} ({DATES.large.cite}) or {DATES.small.label} (
                  {DATES.small.cite}), depending on the entity&apos;s population and whether it is a special district
                  government. The{" "}
                  <Link href={TITLE_II_ROUTE} className={LINK}>
                    ADA Title II guide
                  </Link>{" "}
                  works out which date is yours and lists the other exceptions. Its facts were last reviewed on{" "}
                  {TITLE_II_REVIEWED_ON}, and we read paragraph (e) again in the{" "}
                  <a href={SOURCES.ecfr35201.url} className={LINK}>
                    eCFR
                  </a>{" "}
                  on {READ_ON}.
                </p>
                <p>
                  US federal agencies come under a different law. Section508.gov says Section 508 covers the content
                  that agencies and departments upload or post to social media.
                </p>
                <p>
                  Whether your own posts must meet a standard depends on the law that applies to you. This page
                  explains published guidance. It is not legal advice.
                </p>
              </div>
            </section>

            <section aria-labelledby="platform-limits-heading" className="mt-12">
              <h2 id="platform-limits-heading" className={H2}>
                Image description limits the platforms state
              </h2>
              <p className="mt-4 max-w-[68ch] leading-7 text-slate-700 dark:text-slate-300">
                A platform is listed only where its own help centre or developer documentation gives a number. Each
                was read on {READ_ON}. This tool counts Unicode code points, so an emoji built from several joined
                characters counts as several. None of these pages says how the platform counts, so its count may
                differ from ours.
              </p>
              <div tabIndex={0} role="region" aria-label="Image description length limits stated by each platform" className={`${TABLE_WRAP} max-w-4xl`}>
                <table className="w-full min-w-[36rem] border-collapse text-sm">
                  <caption className="sr-only">Image description length limits stated by each platform</caption>
                  <thead>
                    <tr>
                      {["Platform", "Limit", "Where it says so"].map((heading) => (
                        <th key={heading} scope="col" className={TH}>
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="text-slate-700 dark:text-slate-300">
                    {PLATFORM_DESCRIPTION_LIMITS.map((limit) => (
                      <tr key={limit.platform} className="align-top">
                        <th scope="row" className={ROW_TH}>
                          {limit.platform}
                          {limit.scope && <span className="block font-normal text-slate-600 dark:text-slate-400">For {limit.scope}</span>}
                        </th>
                        <td className={`${TD} whitespace-nowrap`}>{limit.characters.toLocaleString("en-GB")} characters</td>
                        <td className={TD}>
                          <a href={SOURCES[limit.source].url} className={LINK}>
                            {SOURCES[limit.source].short}: {SOURCES[limit.source].title}
                          </a>
                          <span className="mt-1 block text-slate-600 dark:text-slate-400">&ldquo;{limit.statedAs}&rdquo;</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <h3 className="mt-8 text-lg font-semibold text-slate-900 dark:text-white">Platforms with no limit listed</h3>
              <ul className="mt-3 max-w-[68ch] list-disc space-y-2 pl-6 leading-7 text-slate-700 dark:text-slate-300">
                {PLATFORMS_WITHOUT_A_STATED_LIMIT.map((item) => (
                  <li key={item.platform}>
                    <span className="font-medium text-slate-900 dark:text-white">{item.platform}.</span> {item.reason}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="sources-heading" className="mt-12 max-w-[72ch]">
              <h2 id="sources-heading" className={H2}>
                Sources
              </h2>
              <p className="mt-4 leading-7 text-slate-700 dark:text-slate-300">
                These are the sources the findings cite, and the data the tool is built from. Where a finding goes
                beyond its source, by choosing a number or by applying guidance to a case the source does not
                name, the finding says so. All were read on {READ_ON}. Government guidance and platform help pages
                change, so check the page itself before you rely on a detail.
              </p>
              <ul className="mt-5 list-none space-y-4 p-0">
                {SOURCE_ORDER.map((id) => {
                  const source = SOURCES[id]
                  return (
                    <li key={id} className="leading-7 text-slate-700 dark:text-slate-300">
                      <a href={source.url} className={LINK}>
                        {source.title}
                      </a>
                      <span className="block text-sm leading-6 text-slate-600 dark:text-slate-400">
                        {source.publisher}. {source.version}. {SOURCE_KIND_LABEL[source.kind]}.
                      </span>
                    </li>
                  )
                })}
              </ul>
            </section>

            <div className="mt-14 max-w-[68ch]">
              <FaqSection faqs={FAQS} />
            </div>

            <NextStep
              source="tool_social_post_checker"
              className="mt-14 max-w-4xl"
              heading="Check the page your post links to"
              body="A post is often the way in to a web page. Paste the address of the page you are linking to and see which WCAG failures an automated scan finds on it. Automated checks cover only part of WCAG, so read a clean result as a starting point."
              link={{
                label: "Alt Text Checker",
                href: "/tools/alt-text-checker",
                description: "Checks the alt text of every image on a web page with the same rules this tool runs on your description.",
              }}
            />

            <div className="mt-14">
              <RelatedContent
                excludeUrl={ROUTE}
                content="social media accessibility alt text image description emoji hashtags captions screen reader plain language ADA Title II Section 508 WCAG 1.1.1"
                title="Related reading"
                maxItems={4}
                showDescriptions
              />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
