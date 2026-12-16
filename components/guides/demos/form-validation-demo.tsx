"use client"

import { useId, useRef, useState, type FormEvent, type MouseEvent } from "react"
import { flushSync } from "react-dom"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-form-validation: what a failed submit does.
 * The form arrives with three mistakes already in it, so the first key press
 * gets straight to the part the guide is about: the summary and focus move of
 * section 3, against fields that only turn red.
 */
export function FormValidationDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Failed Submit, Built Two Ways"
      intro={
        <>
          <p>
            This form already has three mistakes in it, so you can go straight
            to the moment that matters: pressing <strong>Join</strong> and
            finding out what went wrong. One version uses the{" "}
            <a href="#error-summary" className={demoLink}>
              error summary from section 3
            </a>{" "}
            with a message on each field. The other turns the fields red and
            leaves it there.
          </p>
          <p>
            Both have a greyscale switch, because taking colour away is the
            quickest way to see what an error is really made of. Nothing you
            type leaves this page.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Join</strong> and press <kbd>Enter</kbd>.
        </>,
        <>Without looking at colour, how many problems are there?</>,
        <>
          Go to <strong>Date of birth</strong> and find out what is wrong with
          it.
        </>,
        <>
          Change it to <strong>27/03/1985</strong> and watch its error.
        </>,
        <>
          Turn on <strong>Show in greyscale</strong> and look for the fields
          that still need fixing.
        </>,
      ]}
      versions={[
        {
          id: "summary",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                An error summary that takes focus, plus <code>aria-invalid</code>{" "}
                and a tied message on each field.
              </strong>{" "}
              Both come from one list of errors, so they cannot disagree.
            </>
          ),
          stage: <SummaryStage />,
          keyboard: [
            <>
              After <kbd>Enter</kbd>, focus is on the summary. The next{" "}
              <kbd>Tab</kbd> reaches the first link in it, and{" "}
              <kbd>Enter</kbd> on a link takes you to that field.
            </>,
            <>
              The error on <strong>Date of birth</strong> clears on the
              keystroke that makes it valid. A field with no error is left
              alone while you type.
            </>,
            <>
              In greyscale nothing is lost: each failed field still has an icon,
              a thicker border and a sentence saying what to do.
            </>,
          ],
          screenReader: [
            <>
              Focus lands on the summary, so it is typically read from there:
              &ldquo;There is a problem&rdquo;, then the three links. It has no{" "}
              <code>role=&quot;alert&quot;</code>, so it is not announced a
              second time as a live region.
            </>,
            <>
              On a failed field you typically hear its label, that it is
              invalid, the hint, and then the error.
            </>,
            <>
              Once everything is right, &ldquo;You have joined&rdquo; is
              announced from a polite region that was on the page from the
              start.
            </>,
          ],
        },
        {
          id: "red-borders",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Red borders and nothing else, broken on purpose.</strong>{" "}
              It runs in a sandboxed frame. The labels are fine. It is only the
              failed submit that tells you nothing, which is how plenty of forms
              get this wrong.
            </>
          ),
          stage: <RedBordersStage />,
          keyboard: [
            <>
              Focus stays on <strong>Join</strong>, at the bottom of the form,
              and nothing tells you to go back up.
            </>,
            <>
              There is no reason to be found on <strong>Date of birth</strong>.
              The expected format is not written down anywhere, before or after
              the mistake.
            </>,
            <>
              Correcting it changes nothing: the border stays red until you
              press <strong>Join</strong> again. In greyscale, a red border is
              the same grey as every other border.
            </>,
          ],
          screenReader: [
            <>
              Nothing is announced after you press <strong>Join</strong>. It
              sounds exactly like a button that does not work.
            </>,
            <>
              Going back through the form does not help. Without{" "}
              <code>aria-invalid</code> or a message, each field sounds the way
              it did before.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, before or after the failed submit.
              Every field has a label and the colours pass. That the form never
              said what was wrong is something only{" "}
              <a href="#testing" className={demoLink}>
                submitting it broken
              </a>{" "}
              will show you.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: summary with a focus move, and a message tied to each field. */
/* ------------------------------------------------------------------------ */

type FieldKey = "name" | "email" | "dob"
type Errors = Partial<Record<FieldKey, string>>

function isRealDate(value: string) {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value.trim())
  if (!match) return false
  const [day, month, year] = match.slice(1).map(Number)
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

const FIELDS: {
  key: FieldKey
  label: string
  hint?: string
  type: string
  autoComplete: string
  start: string
  message: string
  valid: (value: string) => boolean
}[] = [
  {
    key: "name",
    label: "Full name",
    type: "text",
    autoComplete: "name",
    start: "",
    message: "Enter your full name",
    valid: (value) => value.trim() !== "",
  },
  {
    key: "email",
    label: "Email address",
    hint: "We’ll send your card number here.",
    type: "email",
    autoComplete: "email",
    start: "sam.rivera@",
    message: "Enter an email address in the format name@example.com",
    valid: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
  },
  {
    key: "dob",
    label: "Date of birth",
    hint: "Use DD/MM/YYYY.",
    type: "text",
    autoComplete: "bday",
    start: "27 March 85",
    message: "Enter a date as DD/MM/YYYY, for example 09/06/1985",
    valid: isRealDate,
  },
]

const START = Object.fromEntries(FIELDS.map((f) => [f.key, f.start])) as Record<FieldKey, string>

function SummaryStage() {
  const log = useDemoLog()
  const id = useId()
  const summaryRef = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState(START)
  const [errors, setErrors] = useState<Errors>({})
  // The fields the last submit complained about, so a fixed one keeps its line.
  const [listed, setListed] = useState<FieldKey[]>([])
  const [status, setStatus] = useState("")
  const [grey, setGrey] = useState(false)
  const inputId = (key: FieldKey) => `${id}-${key}`

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const failed = FIELDS.filter((f) => !f.valid(values[f.key]))
    // The summary has to be on the page before it can take focus.
    flushSync(() => {
      setErrors(Object.fromEntries(failed.map((f) => [f.key, f.message])))
      setListed(failed.map((f) => f.key))
      setStatus(failed.length ? "" : `You have joined. Your card number is on its way to ${values.email.trim()}.`)
    })
    if (!failed.length) {
      log(`Everything passed. The polite region announced it, and focus stayed on ${describeElement(document.activeElement)}. (Nothing was really sent.)`)
      return
    }
    summaryRef.current?.focus()
    const count = summaryRef.current?.querySelectorAll("li").length ?? 0
    log(
      document.activeElement === summaryRef.current
        ? `Submit failed. Focus moved to the error summary, which lists ${count} ${count === 1 ? "problem" : "problems"}.`
        : `Submit failed. Focus is on ${describeElement(document.activeElement)}.`,
    )
  }

  const onChange = (field: (typeof FIELDS)[number], value: string) => {
    setValues((prev) => ({ ...prev, [field.key]: value }))
    setStatus("")
    // Re-check only a field that is already in error, and only to clear it.
    if (errors[field.key] && field.valid(value)) {
      setErrors((prev) => ({ ...prev, [field.key]: undefined }))
      log(`“${field.label}” is valid now, so its message went and aria-invalid turned false on that keystroke.`)
    }
  }

  const onFieldFocus = (input: HTMLInputElement) => {
    const described = (input.getAttribute("aria-describedby") ?? "")
      .split(" ")
      .map((ref) => document.getElementById(ref)?.textContent?.trim())
      .filter(Boolean)
      .join(" ")
    log(
      `Focus on ${describeElement(input)}. ${input.getAttribute("aria-invalid") === "true" ? "Invalid." : "Not marked invalid."}${described ? ` Description: “${described}”` : ""}`,
    )
  }

  const goToField = (event: MouseEvent<HTMLAnchorElement>, key: FieldKey) => {
    event.preventDefault()
    document.getElementById(inputId(key))?.focus()
  }

  return (
    <ExamplePage>
      <div className={cn(grey && "grayscale")}>
        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Join the library</p>

        {listed.length > 0 ? (
          <div
            ref={summaryRef}
            tabIndex={-1}
            className="mt-3 max-w-xl rounded-lg border-2 border-red-700 p-4 focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-blue-600 dark:border-red-400 dark:focus:outline-blue-400"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">There is a problem</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {FIELDS.filter((f) => listed.includes(f.key)).map((f) => (
                <li key={f.key} className="grid min-h-6 items-center">
                  {errors[f.key] ? (
                    <a
                      href={`#${inputId(f.key)}`}
                      onClick={(event) => goToField(event, f.key)}
                      className={cn(
                        "justify-self-start rounded-sm font-medium text-red-700 underline underline-offset-2 hover:decoration-2 dark:text-red-300",
                        demoFocus,
                      )}
                    >
                      {errors[f.key]}
                    </a>
                  ) : (
                    <>
                      <span className="flex items-center gap-1.5 text-slate-700 [grid-area:1/1] dark:text-slate-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        Fixed: {f.label}
                      </span>
                      {/* Holds the old line's height, so the field you are typing in stays put. */}
                      <span className="invisible font-medium [grid-area:1/1]" aria-hidden="true">
                        {f.message}
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* novalidate: keep the constraints in the markup, write the messages ourselves. */}
        <form noValidate onSubmit={onSubmit} className="mt-4 max-w-xl space-y-3">
          {FIELDS.map((f) => {
            const error = errors[f.key]
            const hintId = f.hint ? `${inputId(f.key)}-hint` : undefined
            const errorId = error ? `${inputId(f.key)}-error` : undefined
            return (
              <div key={f.key}>
                <label htmlFor={inputId(f.key)} className="block text-sm font-medium">
                  {f.label}
                </label>
                {f.hint ? (
                  <p id={hintId} className="text-sm text-muted-foreground">
                    {f.hint}
                  </p>
                ) : null}
                <Input
                  id={inputId(f.key)}
                  name={f.key}
                  type={f.type}
                  autoComplete={f.autoComplete}
                  required
                  value={values[f.key]}
                  // Always explicit. Left off, the browser's own check shows through:
                  // Chrome reports a half-typed type="email" as invalid before any submit.
                  aria-invalid={Boolean(error)}
                  aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
                  onChange={(event) => onChange(f, event.target.value)}
                  onFocus={(event) => onFieldFocus(event.currentTarget)}
                  className={cn("mt-1 dark:bg-slate-950", error && "border-2 border-red-700 dark:border-red-400")}
                />
                {/* The line is always there, so an error does not push the form about. */}
                <div className="mt-1 min-h-5 text-sm">
                  {error ? (
                    <p id={errorId} className="flex items-start gap-1.5 font-medium text-red-700 dark:text-red-300">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {error}
                    </p>
                  ) : null}
                </div>
              </div>
            )
          })}
          <Button type="submit">Join</Button>
          <p aria-live="polite" className="min-h-10 text-sm font-medium text-green-800 [overflow-wrap:anywhere] dark:text-green-300">
            {status}
          </p>
        </form>
      </div>

      <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
        <input
          type="checkbox"
          checked={grey}
          onChange={(event) => setGrey(event.target.checked)}
          className={cn("h-5 w-5 accent-blue-700 dark:accent-blue-400", demoFocus)}
        />
        Show in greyscale
      </label>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: an error is a red border, and only a red border.       */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <div id="form">
    <h3>Join the library</h3>
    <label for="b-name">Full name</label>
    <input id="b-name" type="text" autocomplete="name">
    <label for="b-email">Email address</label>
    <input id="b-email" type="text" autocomplete="email" value="sam.rivera@">
    <label for="b-dob">Date of birth</label>
    <input id="b-dob" type="text" autocomplete="bday" value="27 March 85">
    <p class="actions"><button type="button" class="btn primary" id="join">Join</button></p>
    <p class="done" id="done"></p>
  </div>
  <label class="grey"><input type="checkbox" id="grey"> Show in greyscale</label>
</div>
`

// These reds turn into the same grey as --control under grayscale(1), as
// mid-tone error reds tend to, so the greyscale step is a fair test.
const BROKEN_CSS = `
#form { max-width: 36rem; }
#form input { margin-bottom: 20px; }
#form input.error { border-color: #ef4444; }
:root.dark #form input.error { border-color: #fa8a8a; }
.actions { margin: 0; }
.done { min-height: 22px; margin: 12px 0; font-size: 14px; font-weight: 600; }
.grey { display: inline-flex; align-items: center; gap: 8px; margin: 0; min-height: 40px; cursor: pointer; }
.grey input { width: 20px; height: 20px; margin: 0; }
`

const BROKEN_SCRIPT = `
(function () {
  var form = document.getElementById("form");
  var name = document.getElementById("b-name");
  var email = document.getElementById("b-email");
  var dob = document.getElementById("b-dob");
  var done = document.getElementById("done");
  var fields = [name, email, dob];

  function ok(field) {
    var value = field.value.trim();
    if (field === name) return value !== "";
    if (field === email) return /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value);
    var m = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/.exec(value);
    if (!m) return false;
    var date = new Date(+m[3], m[2] - 1, +m[1]);
    return date.getFullYear() === +m[3] && date.getMonth() === m[2] - 1 && date.getDate() === +m[1];
  }

  function submit() {
    fields.forEach(function (field) { field.classList.toggle("error", !ok(field)); });
    var red = form.querySelectorAll(".error").length;
    var said = form.querySelectorAll("[aria-invalid], [role=alert], [aria-live]").length;
    done.textContent = red ? "" : "Welcome to the library.";
    demoLog(red
      ? "Submit failed: " + red + (red === 1 ? " field" : " fields") + " turned red. Focus stayed on " + demoDescribe(document.activeElement) + ". Messages, live regions or aria-invalid on the form: " + said + "."
      : "Everything passed and \\u201cWelcome to the library.\\u201d appeared, with nothing to announce it.");
  }

  document.getElementById("join").addEventListener("click", submit);
  form.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && event.target.tagName === "INPUT") submit();
  });

  form.addEventListener("focusin", function (event) {
    var field = event.target;
    if (field.tagName !== "INPUT") return;
    demoLog("Focus on " + demoDescribe(field) + ". " + (field.getAttribute("aria-invalid") === "true" ? "Invalid." : "Not marked invalid.")
      + (field.getAttribute("aria-describedby") ? "" : " No description.")
      + (field.classList.contains("error") ? " Its border is red, and that is all." : ""));
  });

  // Report a stale error once per field, not on every keystroke.
  form.addEventListener("input", function (event) {
    var field = event.target;
    if (!field.classList.contains("error")) return;
    if (!ok(field)) { field.removeAttribute("data-told"); return; }
    if (field.hasAttribute("data-told")) return;
    field.setAttribute("data-told", "");
    demoLog("\\u201c" + field.labels[0].textContent + "\\u201d is valid now, but its border is still red. It stays red until you press Join again.");
  });

  document.getElementById("grey").addEventListener("change", function () {
    form.style.filter = this.checked ? "grayscale(1)" : "";
  });
})();
`

function RedBordersStage() {
  return (
    <BrokenExample
      title="Broken form errors example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={420}
    />
  )
}
