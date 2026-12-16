"use client"

import { useId, useState, type ReactNode } from "react"
import { CheckCircle2, CircleHelp, XCircle } from "lucide-react"
import { Input } from "@/components/ui/input"
import { GuideLab } from "@/components/guides/demo/guide-demo"
import { ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/how-to-write-alt-text: the red bicycle from the
 * guide's decision process, in four contexts. The picture and the choices never
 * change, so the only thing that can make an alt right or wrong is the page
 * around it. The alt is a real attribute on a real <img>.
 */

type ContextId = "product" | "link-only" | "link-text" | "mood"
type ChoiceId = "describe" | "destination" | "empty" | "file" | "own"
type Verdict = { fits: "yes" | "no" | "ask"; why: ReactNode }

const DESCRIBE = "Red step-through bicycle with a wicker basket and a tan saddle"
const DESTINATION = "Shop bikes"
const FILE = "red-bike-final-02.jpg"

const CONTEXTS: { id: ContextId; label: string; about: string; question: string }[] = [
  {
    id: "product",
    label: "Main photo on a product page",
    about: "Informative: the bike is the product.",
    question: "does it tell a shopper what they would see, without repeating the name and price?",
  },
  {
    id: "link-only",
    label: "The only thing inside a link",
    about: "Functional: the link goes to /bikes.",
    question: "does it say where the link goes?",
  },
  {
    id: "link-text",
    label: "Inside a link that has words",
    about: "Decorative: the words already say where it goes.",
    question: "does it add anything the words in the link do not say?",
  },
  {
    id: "mood",
    label: "Mood picture beside a notice",
    about: "Decorative: the notice is about opening hours.",
    question: "would a reader of this notice miss anything without it?",
  },
]

const CHOICES: { id: ChoiceId; label: ReactNode; alt: string }[] = [
  { id: "describe", label: <code>alt=&quot;{DESCRIBE}&quot;</code>, alt: DESCRIBE },
  { id: "destination", label: <code>alt=&quot;{DESTINATION}&quot;</code>, alt: DESTINATION },
  { id: "empty", label: <><code>alt=&quot;&quot;</code> (empty)</>, alt: "" },
  { id: "file", label: <code>alt=&quot;{FILE}&quot;</code>, alt: FILE },
  { id: "own", label: "Write your own", alt: "" },
]

const no = (why: ReactNode): Verdict => ({ fits: "no", why })
const yes = (why: ReactNode): Verdict => ({ fits: "yes", why })

const VERDICTS: Record<ContextId, Record<Exclude<ChoiceId, "own">, Verdict>> = {
  product: {
    describe: yes("It gives a shopper the details that the name and price leave out."),
    destination: no("Nothing here is a link, so this names a place the picture does not go to."),
    empty: no("The picture is the product. With an empty alt, someone who cannot see it is not told there is a picture at all."),
    file: no("A file name says nothing about the bike. This is what you get when alt is filled in automatically."),
  },
  "link-only": {
    describe: no("The alt is the link's name, and this one describes a bicycle. It does not say that the link opens the bikes page."),
    destination: yes("The alt is the link's name, so it says where the link goes."),
    empty: no("The link now has no name. Screen readers fall back to the address or the file name."),
    file: no("The link is now named after a file."),
  },
  "link-text": {
    describe: no("The words already name the link. The description only makes the name longer to listen to."),
    destination: no("The same words are in the link already, so they are heard twice."),
    empty: yes("The words name the link. The picture adds nothing to them, so it stays silent."),
    file: no("A file name is read out in front of perfectly good link text."),
  },
  mood: {
    describe: no("It is accurate, and it has nothing to do with opening hours. It interrupts the notice."),
    destination: no("It sounds like a link to the shop, in the middle of a notice about opening hours."),
    empty: yes("Nobody needs the picture to understand the notice, so it stays silent."),
    file: no("A file name interrupts the notice and tells the reader nothing."),
  },
}

/** The checks a script can make on text somebody typed, and no more than that. */
function judgeOwn(alt: string, context: (typeof CONTEXTS)[number]): Verdict {
  if (!alt) return VERDICTS[context.id].empty
  if (/\.(jpe?g|png|gif|svg|webp|avif)$/i.test(alt)) return VERDICTS[context.id].file
  if (/^(an? )?(image|picture|photo|graphic) of\b/i.test(alt)) {
    return no("Screen readers already announce that it is an image, so start with the content.")
  }
  if (/^(image|picture|photo|graphic|icon|untitled|alt text( here)?)$/i.test(alt)) {
    return no("This is placeholder text. It fills the attribute and tells the user nothing.")
  }
  if (context.id === "link-text" && alt.toLowerCase() === DESTINATION.toLowerCase()) return VERDICTS["link-text"].destination
  if (context.id === "link-text" || context.id === "mood") {
    return { fits: "ask", why: <>An empty alt is usually right here. Ask yourself: {context.question}</> }
  }
  return { fits: "ask", why: <>No obvious mistake, and that is all a tool can tell you. Ask yourself: {context.question}</> }
}

/** What axe-core's default rules report. Checked against real runs for every context. */
function scanReport(context: ContextId, alt: string) {
  if (context === "link-only" && !alt) return "Violation: link-name"
  if (context === "link-text" && alt.toLowerCase() === DESTINATION.toLowerCase()) {
    return "Best practice: image-redundant-alt"
  }
  return "Nothing"
}

function heard(context: ContextId, alt: string): { text: string; picture?: boolean }[] {
  const image = alt ? [{ text: `${alt}, image`, picture: true }] : []
  switch (context) {
    case "product":
      return [...image, { text: "Canal Town Bike" }, { text: "£420. Three speeds, sizes S\u00a0to\u00a0L." }]
    case "link-only":
      return [{ text: alt ? `${alt}, image, link` : "/bikes, link", picture: true }, { text: "Free delivery this week." }]
    case "link-text":
      return [{ text: alt ? `${alt}, image, Shop bikes, link` : "Shop bikes, link", picture: alt !== "" }, { text: "Free delivery this week." }]
    case "mood":
      return [{ text: "Winter opening hours" }, ...image, { text: "From 1 December we close at 4\u00a0pm." }]
  }
}

export function AltTextDemo() {
  const [contextId, setContextId] = useState<ContextId>("product")
  const [choice, setChoice] = useState<ChoiceId>("describe")
  const [own, setOwn] = useState("")
  const [broken, setBroken] = useState(false)
  const uid = useId()

  const context = CONTEXTS.find((c) => c.id === contextId) ?? CONTEXTS[0]
  const alt = choice === "own" ? own.trim() : (CHOICES.find((c) => c.id === choice)?.alt ?? "")
  const verdict = choice === "own" ? judgeOwn(alt, context) : VERDICTS[contextId][choice]
  const lines = heard(contextId, alt)
  const silent = !alt && contextId !== "link-only"

  return (
    <GuideLab
      id="try-it"
      title="Try It: One Picture, Four Contexts"
      intro={
        <p>
          This is the red bicycle from{" "}
          <a href="#decision-process" className={demoLink}>
            the decision process below
          </a>
          . The picture never changes. Choose an alt text that suits the product
          page, then leave it alone and move the picture to another context.
          Watch when the same words stop being right.
        </p>
      }
      notice={[
        <>
          <strong>The description is right once and wrong three times.</strong>{" "}
          It is accurate in all four places. The test is what the picture is
          there to do, not whether the words are true.
        </>,
        <>
          <strong>An empty alt is right in two contexts and a failure in the other two.</strong>{" "}
          On its own in a link, it leaves the link with no name.
        </>,
        <>
          <strong>Tick &ldquo;The picture does not load&rdquo;.</strong> The browser shows your alt text
          in its place, so a sighted person with a broken connection depends on
          it too. Safari shows it only when it fits on one line, so there the
          long description gives way to a bare broken-image icon.
        </>,
      ]}
      note={
        <>
          <strong>What an automated scan can tell you here:</strong> very
          little. Of the sixteen combinations above, axe-core reports two: the
          link with no name, and the words repeated inside a link. A file name
          passes, because the attribute is there. Announcements vary between
          screen readers, so treat the wording as typical rather than exact.
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-5 rounded-lg border border-slate-300 bg-white p-4 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 sm:p-5">
          <fieldset>
            <legend className="text-base font-semibold">1. Where the picture is</legend>
            <div className="mt-1">
              {CONTEXTS.map((c) => (
                <Option
                  key={c.id}
                  name={`${uid}-context`}
                  checked={c.id === contextId}
                  onChange={() => setContextId(c.id)}
                >
                  {c.label}
                </Option>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-base font-semibold">2. Its alt text</legend>
            <div className="mt-1">
              {CHOICES.map((c) => (
                <Option key={c.id} name={`${uid}-alt`} checked={c.id === choice} onChange={() => setChoice(c.id)}>
                  {c.label}
                </Option>
              ))}
            </div>
            <label htmlFor={`${uid}-own`} className="sr-only">
              Your own alt text
            </label>
            <Input
              id={`${uid}-own`}
              type="text"
              autoComplete="off"
              value={own}
              onChange={(e) => {
                setOwn(e.target.value)
                setChoice("own")
              }}
              className="mt-1 border-slate-500 bg-white dark:border-slate-400 dark:bg-slate-950"
            />
          </fieldset>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <ExamplePage label={context.about} className="flex min-h-[22rem] flex-1 flex-col">
            {/* Side by side only when the panel has room for the reader's text size. */}
            <div className="[container-type:inline-size]">
              <Scene context={contextId} picture={<Picture alt={alt} broken={broken} />} />
            </div>
            <label className="mt-auto flex min-h-10 w-fit cursor-pointer items-center gap-2.5 pt-4 text-sm">
              <input
                type="checkbox"
                checked={broken}
                onChange={(e) => setBroken(e.target.checked)}
                className={cn(demoFocus, "h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400")}
              />
              The picture does not load
            </label>
          </ExamplePage>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-h-[11.5rem] rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
              <h3 className="text-base font-semibold">What is typically heard</h3>
              <ol className="mt-2 space-y-1.5">
                {lines.map((line) => (
                  <li key={line.text} className="[overflow-wrap:anywhere]">
                    {line.picture ? <strong>&ldquo;{line.text}&rdquo;</strong> : <>&ldquo;{line.text}&rdquo;</>}
                  </li>
                ))}
              </ol>
              <p className="mt-2 text-muted-foreground">
                {silent ? "The picture is skipped." : "The picture is the part in bold."}
              </p>
            </div>
            <div className="rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100">
              <h3 className="text-base font-semibold">Does it fit here?</h3>
              <div role="status" className="mt-2">
                <VerdictLine fits={verdict.fits} />
                <p className="mt-1.5 leading-relaxed">{verdict.why}</p>
              </div>
              <p className="mt-2 text-muted-foreground">axe-core reports: {scanReport(contextId, alt)}</p>
            </div>
          </div>
        </div>
      </div>
    </GuideLab>
  )
}

function VerdictLine({ fits }: { fits: Verdict["fits"] }) {
  const { Icon, text, tone } = {
    yes: { Icon: CheckCircle2, text: "Yes", tone: "text-green-800 dark:text-green-300" },
    no: { Icon: XCircle, text: "No", tone: "text-red-800 dark:text-red-300" },
    ask: { Icon: CircleHelp, text: "Only you can say", tone: "text-blue-800 dark:text-blue-300" },
  }[fits]
  return (
    <p className={cn("flex items-center gap-2 font-semibold", tone)}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {text}
    </p>
  )
}

function Option({
  name,
  checked,
  onChange,
  children,
}: {
  name: string
  checked: boolean
  onChange: () => void
  children: ReactNode
}) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-2.5 py-1 text-sm">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className={cn(demoFocus, "h-4 w-4 shrink-0 accent-blue-700 dark:accent-blue-400")}
      />
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </label>
  )
}

/** The page around the picture. Links in the example go nowhere. */
function Scene({ context, picture }: { context: ContextId; picture: ReactNode }) {
  const link = (children: ReactNode, className?: string) => (
    <a
      href="#try-it"
      onClick={(event) => event.preventDefault()}
      className={cn(demoFocus, "block w-fit rounded-lg", className)}
    >
      {children}
    </a>
  )
  const text = "text-sm leading-relaxed text-muted-foreground"

  switch (context) {
    case "product":
      return (
        <div className="mt-3 grid gap-4 [@container(min-width:27rem)]:grid-cols-[272px_minmax(0,1fr)]">
          {picture}
          <div>
            <p className="text-lg font-semibold">Canal Town Bike</p>
            <p className={text}>£420. Three speeds, sizes S&nbsp;to&nbsp;L.</p>
          </div>
        </div>
      )
    case "link-only":
      return (
        <div className="mt-3">
          {link(picture)}
          <p className={cn(text, "mt-3")}>Free delivery this week.</p>
        </div>
      )
    case "link-text":
      return (
        <div className="mt-3">
          {link(
            <>
              {picture}
              <span className={cn(demoLink, "mt-2 block text-base")}>{DESTINATION}</span>
            </>,
          )}
          <p className={cn(text, "mt-1")}>Free delivery this week.</p>
        </div>
      )
    case "mood":
      return (
        <div className="mt-3 grid gap-4 [@container(min-width:27rem)]:grid-cols-[minmax(0,1fr)_272px] [@container(min-width:27rem)]:grid-rows-[auto_1fr] [@container(min-width:27rem)]:gap-y-1">
          <p className="text-lg font-semibold">Winter opening hours</p>
          <div className="[@container(min-width:27rem)]:row-span-2">{picture}</div>
          <p className={text}>From 1 December we close at 4&nbsp;pm.</p>
        </div>
      )
  }
}

const BICYCLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260">
<rect width="400" height="260" fill="#dfe9f1"/><rect y="206" width="400" height="54" fill="#c3cfd8"/>
<g fill="none" stroke="#33404d" stroke-linecap="round" stroke-linejoin="round">
<g stroke-width="6"><circle cx="112" cy="166" r="54"/><circle cx="290" cy="166" r="54"/></g>
<g stroke="#8a98a5" stroke-width="1.5"><path d="M58 166h108M112 112v108M74 128l76 76M150 128l-76 76M236 166h108M290 112v108M252 128l76 76M328 128l-76 76"/></g>
<path d="M150 72h34" stroke-width="5"/>
<g stroke="#c4161c" stroke-width="9"><path d="M112 166h72L164 84M112 166l58-58M184 166c20-34 50-66 78-92M172 120c32-8 62-26 86-48"/><path d="M258 62l32 104"/></g>
<path d="M258 62l-4-18c-10-2-22 0-30 8" stroke-width="5"/>
<circle cx="184" cy="166" r="13" fill="#f4f7f9" stroke-width="4"/><path d="M184 166l14 24M190 191h18" stroke-width="5"/>
</g>
<path d="M140 74c2-12 22-12 50-8 6 1 6 8 0 9-18 2-30 10-42 9-6 0-9-5-8-10z" fill="#c08a4e"/>
<path d="M272 52h66l-9 44h-48z" fill="#d9ab6c" stroke="#8a5f2b" stroke-width="3" stroke-linejoin="round"/>
<path d="M276 66h59M279 81h53M289 52l4 44M305 52v44M321 52l-4 44" fill="none" stroke="#8a5f2b" stroke-width="2"/>
</svg>`
const PICTURE_SRC = `data:image/svg+xml,${encodeURIComponent(BICYCLE)}`
const UNLOADABLE_SRC = "data:image/svg+xml,unloadable"

/** The box keeps its size, so nothing moves when the picture fails. */
function Picture({ alt, broken }: { alt: string; broken: boolean }) {
  return (
    <span className="block aspect-[400/260] w-full max-w-[272px] overflow-hidden rounded-lg border border-slate-300 bg-white text-sm text-slate-900 dark:border-slate-600">
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL, never optimised */}
      <img
        key={broken ? "broken" : "ok"}
        src={broken ? UNLOADABLE_SRC : PICTURE_SRC}
        alt={alt}
        width={400}
        height={260}
        className="block h-full w-full"
      />
    </span>
  )
}
