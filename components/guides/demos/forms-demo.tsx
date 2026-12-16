"use client"

import { useId, useRef, useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-forms: one short sign-up form with labels,
 * tied hints, a real group and autofill tokens, against the same form with
 * placeholders doing the labels' job. Recovering from errors has its own guide
 * and its own demo, so this one stops at the browser's built-in check.
 */
export function FormsDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Form, Built Two Ways"
      intro={
        <>
          <p>
            Here is one sign-up form twice. The first has labels, tied hints, a
            real group and autofill tokens, built the way this guide describes
            from{" "}
            <a href="#labels" className={demoLink}>
              section 1 onwards
            </a>
            . The second uses placeholders as labels, which looks tidy until
            somebody fills it in.
          </p>
          <p>
            The log reads each field&apos;s real markup as you reach it: its
            name, its hint, whether it is required, and what it tells the
            browser about autofill. Nothing you type leaves this page.
          </p>
        </>
      }
      steps={[
        <>
          Tab to the first field, leave it empty and press <kbd>Enter</kbd>.
        </>,
        <>
          Tab through the fields and read the log at each stop.
        </>,
        <>
          Stop at <strong>Yes</strong> and <strong>No</strong>. Does the log
          know what the question is?
        </>,
        <>
          Choose <strong>Fill in sample answers</strong>, then find the
          emergency contact&apos;s number.
        </>,
        <>
          With a mouse or a finger, click the word <strong>Yes</strong> itself.
        </>,
      ]}
      versions={[
        {
          id: "labels",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                Visible <code>&lt;label&gt;</code>s, hints tied with{" "}
                <code>aria-describedby</code>, and a <code>&lt;fieldset&gt;</code>{" "}
                for the question.
              </strong>{" "}
              It is plain HTML. The only ARIA is the link between a field and
              its hint, and a status message that says the form was sent.
            </>
          ),
          stage: <LabelledFormStage />,
          keyboard: [
            <>
              <kbd>Enter</kbd> in a text field submits the form. The browser
              stops it, says which field it needs and puts focus there, because
              that field has <code>required</code>.
            </>,
            <>
              The two radio buttons are one Tab stop. Arrow keys move between
              them.
            </>,
            <>
              Filled in, the form can still be checked: every answer sits under
              its own label. The words are click targets too, so{" "}
              <strong>Yes</strong> selects the option.
            </>,
          ],
          screenReader: [
            <>
              Each field typically gives its label, that it is required, and
              then its hint: &ldquo;Email address (required), edit text,
              required, We send your confirmation here.&rdquo;
            </>,
            <>
              The radio buttons typically come with their question: &ldquo;Do
              you need step-free access? Yes, radio button, 1 of 2.&rdquo;
            </>,
            <>
              &ldquo;Request sent&rdquo; is announced from a status message, so
              a successful submit is not silent.
            </>,
          ],
          note: (
            <>
              <strong>One field has autofill turned off on purpose.</strong>{" "}
              <code>autocomplete</code> tokens describe the person filling in
              the form. An emergency contact is somebody else, so offering your
              own number there would be wrong. What to do when an answer fails your
              own rules is covered in the{" "}
              <a href="/guides/accessible-form-validation" className={demoLink}>
                form validation guide
              </a>
              , which has its own demo.
            </>
          ),
        },
        {
          id: "placeholders",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Placeholders as labels, broken on purpose.</strong> It
              runs in a sandboxed frame. There is no <code>&lt;label&gt;</code>,
              no <code>&lt;fieldset&gt;</code> and no{" "}
              <code>&lt;form&gt;</code>, only inputs that look right while they
              are empty.
            </>
          ),
          stage: <PlaceholderFormStage />,
          keyboard: [
            <>
              <kbd>Enter</kbd> in a field does nothing. Without a{" "}
              <code>&lt;form&gt;</code> there is nothing for it to submit, so
              you have to find the button.
            </>,
            <>
              Once the form is filled in, every field name has gone. You are
              left with two phone numbers and nothing to say whose is whose. The
              asterisks went with the names.
            </>,
            <>
              Pointer users lose out as well: clicking the word{" "}
              <strong>Yes</strong> does nothing, because only the small circle
              is connected to anything.
            </>,
          ],
          screenReader: [
            <>
              Browsers fall back to the placeholder for the field&apos;s name,
              so you will often hear &ldquo;Full name*&rdquo;. Support is
              uneven, and nothing says the field is required beyond an
              unexplained star.
            </>,
            <>
              The radio buttons are &ldquo;Yes&rdquo; and &ldquo;No&rdquo;. Yes
              to what? The question is loose text above them.
            </>,
            <>
              The email hint comes after the field and is not tied to it, so
              you typically meet it once you have moved on, if at all.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version. Its label rule accepts a placeholder
              as a name, so a field with no name at all would be caught and this
              one is not. Fill the form in and look at it: that is the test.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: labels, tied hints, fieldset and legend, autofill tokens.    */
/* ------------------------------------------------------------------------ */

type Answers = { name: string; email: string; phone: string; emergency: string; access: string }

const EMPTY: Answers = { name: "", email: "", phone: "", emergency: "", access: "" }
const SAMPLE: Answers = {
  name: "Sam Rivera",
  email: "sam.rivera@example.com",
  phone: "202-555-0142",
  emergency: "202-555-0187",
  access: "no",
}

const tidy = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim()

/** What the field's markup says about it, read from the DOM rather than from this file. */
function reportField(field: HTMLInputElement) {
  const name = tidy(field.labels?.[0]?.textContent)
  if (field.type === "radio") {
    const question = tidy(field.closest("fieldset")?.querySelector("legend")?.textContent)
    return `“${name}” radio button, in the group “${question}”.`
  }
  const hintId = field.getAttribute("aria-describedby")
  const hint = hintId ? tidy(document.getElementById(hintId)?.textContent) : ""
  const token = field.getAttribute("autocomplete")
  return [
    `Text field. Name: “${name}”, from its label.`,
    hint ? `Hint: “${hint}”` : "No hint.",
    field.required ? "Required: yes." : "Required: no.",
    token && token !== "off" ? `Autofill: ${token}.` : "Autofill: off.",
  ].join(" ")
}

function LabelledFormStage() {
  const log = useDemoLog()
  const id = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const reportPending = useRef(false)
  const [answers, setAnswers] = useState<Answers>(EMPTY)
  const [status, setStatus] = useState("")

  const set = (key: keyof Answers) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target
    setAnswers((prev) => ({ ...prev, [key]: value }))
    setStatus("")
  }

  const onFocus = (event: FocusEvent<HTMLFormElement>) => {
    const target: Element = event.target
    if (target instanceof HTMLInputElement) log(reportField(target))
  }

  // Fires once per failing field; report once, after the browser has moved focus.
  const onInvalid = () => {
    if (reportPending.current) return
    reportPending.current = true
    window.setTimeout(() => {
      reportPending.current = false
      log(`The browser held the form and put focus on ${describeElement(document.activeElement)}, with its own message beside the field.`)
    }, 0)
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // Clear first, so sending twice is announced twice.
    setStatus("")
    window.setTimeout(() => setStatus(`Request sent. We will email ${answers.email}.`), 50)
    log("The form was complete, so it went through. The status message announced it. (Nothing was really sent.)")
  }

  const fillIn = () => {
    setAnswers(SAMPLE)
    setStatus("")
    window.setTimeout(() => {
      const fields = [...(formRef.current?.querySelectorAll<HTMLInputElement>("input:not([type=radio])") ?? [])]
      const named = fields.filter((field) => field.labels?.[0]?.offsetParent).length
      log(`Sample answers filled in. Field names still on screen: ${named} of ${fields.length}.`)
    }, 0)
  }

  const label = "block text-sm font-medium"
  const hint = "mt-0.5 text-sm text-muted-foreground"
  const input = "mt-1 dark:bg-slate-950"

  return (
    <ExamplePage>
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Saturday kayak taster</p>
      <p className="text-sm text-muted-foreground">Two hours on the lake, kit included.</p>

      <form ref={formRef} onSubmit={onSubmit} onFocus={onFocus} className="mt-4 max-w-xl space-y-4">
        <div>
          <label htmlFor={`${id}-name`} className={label}>
            Full name (required)
          </label>
          <Input
            id={`${id}-name`}
            name="name"
            type="text"
            autoComplete="name"
            required
            value={answers.name}
            onChange={set("name")}
            onInvalid={onInvalid}
            className={input}
          />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={label}>
            Email address (required)
          </label>
          <p id={`${id}-email-hint`} className={hint}>
            We send your confirmation here.
          </p>
          <Input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby={`${id}-email-hint`}
            value={answers.email}
            onChange={set("email")}
            onInvalid={onInvalid}
            className={input}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-phone`} className={label}>
              Your phone
            </label>
            <p id={`${id}-phone-hint`} className={hint}>
              In case the time changes.
            </p>
            <Input
              id={`${id}-phone`}
              name="phone"
              type="tel"
              autoComplete="tel"
              aria-describedby={`${id}-phone-hint`}
              value={answers.phone}
              onChange={set("phone")}
              className={input}
            />
          </div>
          <div>
            <label htmlFor={`${id}-emergency`} className={label}>
              Emergency contact phone
            </label>
            <p id={`${id}-emergency-hint`} className={hint}>
              Somebody else we can call.
            </p>
            {/* Not the user's own details, so no autofill token (WCAG 1.3.5 covers the user's own). */}
            <Input
              id={`${id}-emergency`}
              name="emergency"
              type="tel"
              autoComplete="off"
              aria-describedby={`${id}-emergency-hint`}
              value={answers.emergency}
              onChange={set("emergency")}
              className={input}
            />
          </div>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Do you need step-free access?</legend>
          <div className="mt-1 flex gap-2">
            {["yes", "no"].map((value) => (
              <label key={value} className="inline-flex min-h-10 cursor-pointer items-center gap-2 pr-4 text-sm">
                <input
                  type="radio"
                  name="access"
                  value={value}
                  checked={answers.access === value}
                  onChange={set("access")}
                  className={`h-5 w-5 accent-blue-700 dark:accent-blue-400 ${demoFocus}`}
                />
                {value === "yes" ? "Yes" : "No"}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Request my place</Button>
          <Button type="button" variant="outline" onClick={fillIn}>
            Fill in sample answers
          </Button>
        </div>
        <p role="status" className="min-h-5 text-sm font-medium text-green-800 [overflow-wrap:anywhere] dark:text-green-300">
          {status}
        </p>
      </form>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: placeholder as label, loose hint, ungrouped radios.    */
/* ------------------------------------------------------------------------ */

// The radios carry aria-label so each has a name: a nameless control is a
// failure a scan does catch, and this frame is about the ones it cannot.
const BROKEN_BODY = `
<div class="page">
  <h3>Saturday kayak taster</h3>
  <p class="muted">Two hours on the lake, kit included.</p>
  <div class="fields">
    <input id="name" type="text" placeholder="Full name*">
    <div>
      <input id="email" type="text" placeholder="Email address*">
      <p class="hint">We send your confirmation here.</p>
    </div>
    <div class="pair">
      <input id="phone" type="text" placeholder="Your phone">
      <input id="emergency" type="text" placeholder="Emergency contact phone">
    </div>
    <div>
      <p class="question">Do you need step-free access?</p>
      <div class="options">
        <span><input type="radio" name="access" value="yes" aria-label="Yes"> <span class="word">Yes</span></span>
        <span><input type="radio" name="access" value="no" aria-label="No" id="access-no"> <span class="word">No</span></span>
      </div>
    </div>
    <div class="actions">
      <button type="button" class="btn primary" id="send">Request my place</button>
      <button type="button" class="btn" id="fill">Fill in sample answers</button>
    </div>
    <p class="message" id="message"></p>
  </div>
</div>
`

const BROKEN_CSS = `
.fields { display: grid; gap: 16px; max-width: 36rem; }
.fields p { margin: 0; }
.fields input[type="text"] { margin-top: 0; }
::placeholder { color: var(--muted); opacity: 1; }
.hint { font-size: 13px; color: var(--muted); padding-top: 4px; }
.pair { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(min(13rem, 100%), 1fr)); }
.question { font-size: 14px; font-weight: 600; }
.options { display: flex; gap: 24px; padding-top: 8px; }
.options > span { display: inline-flex; align-items: center; gap: 10px; min-height: 28px; }
.options input { width: 16px; height: 16px; margin: 0; }
.word { cursor: default; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.message { min-height: 22px; font-size: 14px; font-weight: 600; }
`

const BROKEN_SCRIPT = `
(function () {
  var fields = Array.prototype.slice.call(document.querySelectorAll('input[type="text"]'));
  var message = document.getElementById("message");

  function report(field) {
    if (field.type === "radio") {
      var group = field.closest("fieldset, [role=radiogroup], [role=group]");
      return "\\u201c" + field.getAttribute("aria-label") + "\\u201d radio button, " + (group ? "in a group." : "in no group. Nothing says what the question is.");
    }
    var hasLabel = field.labels && field.labels.length > 0;
    return "Text field. Name: \\u201c" + field.placeholder + "\\u201d, " + (hasLabel ? "from its label." : "borrowed from the placeholder: it has no label.")
      + (field.getAttribute("aria-describedby") ? " Has a hint." : " No hint tied to it.")
      + " Required: " + (field.required || field.getAttribute("aria-required") === "true" ? "yes." : "not stated.")
      + " Autofill: " + (field.getAttribute("autocomplete") || "not stated") + ".";
  }

  document.addEventListener("focusin", function (event) {
    if (event.target.tagName === "INPUT") demoLog(report(event.target));
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && event.target.tagName === "INPUT" && !event.target.form) {
      demoLog("Enter did nothing: these fields are not in a form, so there is nothing to submit.");
    }
  });

  // Only useful for the log: the words are not labels, so a click on one is lost.
  document.addEventListener("click", function (event) {
    if (!event.target.classList.contains("word")) return;
    var radio = event.target.parentNode.querySelector("input");
    demoLog("Clicking the word \\u201c" + event.target.textContent + "\\u201d: the option is " + (radio.checked ? "selected." : "still not selected. The word is not a label."));
  });

  document.getElementById("fill").addEventListener("click", function () {
    var sample = { name: "Sam Rivera", email: "sam.rivera@example.com", phone: "202-555-0142", emergency: "202-555-0187" };
    fields.forEach(function (field) { field.value = sample[field.id]; });
    document.getElementById("access-no").checked = true;
    message.textContent = "";
    var named = fields.filter(function (field) { return field.matches(":placeholder-shown"); }).length;
    demoLog("Sample answers filled in. Field names still on screen: " + named + " of " + fields.length + ".");
  });

  document.getElementById("send").addEventListener("click", function () {
    var missing = fields.slice(0, 2).some(function (field) { return !field.value.trim(); });
    message.textContent = missing ? "Please complete all required fields." : "Request sent.";
    demoLog("The page now says \\u201c" + message.textContent + "\\u201d in plain text that nothing announces. Focus stayed on " + demoDescribe(document.activeElement) + ".");
  });
})();
`

function PlaceholderFormStage() {
  return (
    <BrokenExample
      title="Broken sign-up form example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={430}
    />
  )
}
