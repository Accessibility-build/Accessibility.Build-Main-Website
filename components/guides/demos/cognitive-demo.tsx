"use client"

import { useEffect, useId, useRef, useState, type ClipboardEvent, type FormEvent } from "react"
import { flushSync } from "react-dom"
import { ArrowLeft, Copy, MessageSquareText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuideDemo, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/cognitive-accessibility, section 3: a one-time code as
 * a single field that takes a paste, against six boxes that block it. The
 * message with the code replaces the form, as switching apps does on a phone,
 * so the version without paste really does have to be carried in the head.
 * The log never repeats what was pasted: it may be anything on a clipboard.
 */
export function CognitiveDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Sign-In Code, Asked For Two Ways"
      intro={
        <>
          <p>
            A memory test is easier to recognize once you have taken one. Both of
            these sign-in pages send you a six-digit code in a message. Opening
            the message hides the page, just as switching apps does on a phone.
            One page lets you bring the code back with you. The other expects you
            to remember it.
          </p>
          <p>
            There is no time limit in either version, and no real message is sent.
          </p>
        </>
      }
      steps={[
        <>
          Choose <strong>Open your messages</strong>, then{" "}
          <strong>Copy code</strong>.
        </>,
        <>
          Choose <strong>Back to sign in</strong> and paste the code with{" "}
          <kbd>Ctrl</kbd>+<kbd>V</kbd>, or <kbd>Cmd</kbd>+<kbd>V</kbd> on a Mac.
        </>,
        <>
          If it will not paste, type it from memory. Then choose{" "}
          <strong>Sign in</strong>.
        </>,
        <>
          Now enter a wrong code on purpose, and note what is left on the screen
          to help you.
        </>,
      ]}
      versions={[
        {
          id: "one-field",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>One text field that takes a paste.</strong> It uses the
              markup from{" "}
              <a href="#reducing-memory-load" className="font-medium underline underline-offset-2 hover:decoration-2">
                section 3 of this guide
              </a>
              : <code>inputmode=&quot;numeric&quot;</code> and{" "}
              <code>autocomplete=&quot;one-time-code&quot;</code>, with a visible
              label and nothing that blocks paste.
            </>
          ),
          stage: <OneFieldStage />,
          keyboard: [
            <>
              One paste fills the field, space and all. <kbd>Enter</kbd> signs
              you in.
            </>,
            <>
              Typing works too. The page ignores spaces, so{" "}
              <strong>482913</strong> and <strong>482 913</strong> are both
              accepted.
            </>,
            <>
              After a wrong code, what you entered is still there and focus is
              back in the field, so you can fix one digit.
            </>,
          ],
          screenReader: [
            <>
              There is one thing to find: typically &ldquo;Six-digit code, edit
              text&rdquo;, followed by the hint.
            </>,
            <>
              After a wrong code, focus returns to the field and the error is
              typically read with it, because <code>aria-describedby</code>{" "}
              points to it. If you pressed <kbd>Enter</kbd> in the field, focus
              never left, so an alert says the error instead.
            </>,
            <>
              <code>one-time-code</code> lets a phone offer the code from a text
              message, so some people never have to handle it at all.
            </>,
          ],
        },
        {
          id: "six-boxes",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>Six boxes with paste blocked, broken on purpose.</strong>{" "}
              Each box takes one digit and jumps to the next, and a script
              cancels every paste &ldquo;for your security&rdquo;. It runs in a
              sandboxed frame.
            </>
          ),
          stage: <SixBoxesStage />,
          keyboard: [
            <>
              Pasting does nothing except show a message. You have to hold six
              digits in your head while you change screens.
            </>,
            <>
              Focus jumps on after every digit. <kbd>Backspace</kbd> in an empty
              box does nothing, so fixing a slip means finding your way back with{" "}
              <kbd>Shift</kbd>+<kbd>Tab</kbd>.
            </>,
            <>
              A wrong code empties all six boxes, and &ldquo;Invalid input, error
              422&rdquo; does not say what to do next.
            </>,
          ],
          screenReader: [
            <>
              There are six fields to work through, from &ldquo;Digit 1 of
              6&rdquo; on. Each jump announces the next box, which can talk over
              the digit just typed.
            </>,
            <>
              The error is not announced. It is plain text with no status role,
              and focus stays where it was.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version. Every box has a name, and no scanner
              tries to paste. With paste blocked, copying the code across is a
              transcription task, which{" "}
              <a href="#wcag" className={demoLink}>
                3.3.8 Accessible Authentication
              </a>{" "}
              counts as a cognitive function test. The boxes alone are not the
              failure: six boxes that accept a pasted or autofilled code can
              pass.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: one field, as in section 3 of the guide.                     */
/* ------------------------------------------------------------------------ */

const CODE = "482 913"
const digitsOf = (value: string) => value.replace(/\D/g, "")
const count = (digits: string) => `${digits.length} ${digits.length === 1 ? "digit" : "digits"}`

function OneFieldStage() {
  const log = useDemoLog()
  const uid = useId()
  const fieldRef = useRef<HTMLInputElement>(null)
  const messageRef = useRef<HTMLParagraphElement>(null)
  const codeRef = useRef<HTMLElement>(null)
  const [view, setView] = useState<"form" | "messages">("form")
  const [value, setValue] = useState("")
  const [error, setError] = useState("")
  const [status, setStatus] = useState("")
  const [spoken, setSpoken] = useState("")
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Empty first, so the same error is announced again, and cleared afterwards,
  // so nobody reading through the page meets it twice.
  const announce = (message: string) => {
    window.clearTimeout(timer.current)
    setSpoken("")
    timer.current = window.setTimeout(() => {
      setSpoken(message)
      timer.current = window.setTimeout(() => setSpoken(""), 4000)
    }, 100)
  }

  const openMessages = () => {
    flushSync(() => {
      setView("messages")
      setStatus("")
    })
    messageRef.current?.focus()
    log("The message opened and the sign-in page went out of sight.")
  }

  const back = () => {
    flushSync(() => {
      setView("form")
      setStatus("")
    })
    fieldRef.current?.focus()
    log("Back on the sign-in page, with focus in the code field. The code is no longer on screen.")
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CODE)
      setStatus("Code copied.")
      log("The code was copied, so there is nothing to memorize.")
    } catch {
      // Clipboard access can be refused. Select the code so one shortcut finishes the job.
      if (codeRef.current) window.getSelection()?.selectAllChildren(codeRef.current)
      setStatus("The browser blocked copying. The code is selected, so press Ctrl C or Cmd C.")
      log("The browser blocked the copy button, so the code was selected instead.")
    }
  }

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const field = event.currentTarget
    window.setTimeout(() => {
      log(`Paste went through. The field now holds ${count(digitsOf(field.value))}, all in one go.`)
    }, 0)
  }

  const signIn = (event: FormEvent) => {
    event.preventDefault()
    const digits = digitsOf(value)
    if (digits === digitsOf(CODE)) {
      setError("")
      setStatus("Code accepted. You are signed in.")
      log(`Accepted.${digits.length < value.trim().length ? " The space in the code was ignored." : ""}`)
      return
    }
        const message = digits
      ? "That code does not match. Open your messages to check it, then try again."
      : "Enter the six-digit code from your message."
    // Enter in the field submits without moving focus, so focusing it again
    // would announce nothing. The alert covers that case, and only that case.
    const stayed = document.activeElement === fieldRef.current
    flushSync(() => {
      setStatus("")
      setError(message)
    })
    fieldRef.current?.focus()
    if (stayed) announce(message)
    log(
      `Not accepted. ${digits ? `The field kept your ${count(digits)}` : "The field was empty"}, the error says what to do, and focus is ${
        document.activeElement !== fieldRef.current ? "elsewhere" : stayed ? "still in the field" : "back in the field"
      }.`,
    )
  }

  return (
    <ExamplePage label={view === "form" ? "Example page" : "Example messages"} className="relative min-h-[21rem]">
      {view === "form" ? (
        <form onSubmit={signIn} noValidate>
          <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Enter your code</p>
          <p className="text-sm text-muted-foreground">We sent a six-digit code to your phone.</p>
          <Button type="button" variant="outline" onClick={openMessages} className="mt-3 border-slate-500 dark:border-slate-400">
            <MessageSquareText aria-hidden="true" />
            Open your messages
          </Button>
          <label htmlFor={`${uid}-code`} className="mt-4 block text-sm font-medium">
            Six-digit code
          </label>
          <p id={`${uid}-hint`} className="text-sm text-muted-foreground">
            You can paste it. Spaces are fine.
          </p>
          <Input
            ref={fieldRef}
            id={`${uid}-code`}
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onPaste={onPaste}
            aria-describedby={error ? `${uid}-error ${uid}-hint` : `${uid}-hint`}
            aria-invalid={error ? true : undefined}
            className={cn(
              "mt-1 max-w-[14rem] text-base tracking-widest dark:bg-slate-950",
              error ? "border-2 border-red-700 dark:border-red-400" : "border-slate-500 dark:border-slate-400",
            )}
          />
          <p id={`${uid}-error`} className="mt-1 min-h-10 text-sm font-medium text-red-800 dark:text-red-300 sm:min-h-5">
            {error}
          </p>
          <Button type="submit" className="mt-2">
            Sign in
          </Button>
        </form>
      ) : (
        <div>
          <p ref={messageRef} tabIndex={-1} className={cn(demoFocus, "mt-1 w-fit rounded-sm text-lg font-semibold text-slate-900 dark:text-white")}>
            Messages
          </p>
          <p className="mt-3 max-w-sm rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm leading-relaxed dark:border-slate-700 dark:bg-slate-900">
            Acme: your sign-in code is{" "}
            <strong ref={codeRef} className="whitespace-nowrap text-base">
              {CODE}
            </strong>
            . Do not share it with anyone.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="button" onClick={copy}>
              <Copy aria-hidden="true" />
              Copy code
            </Button>
            <Button type="button" variant="outline" onClick={back} className="border-slate-500 dark:border-slate-400">
              <ArrowLeft aria-hidden="true" />
              Back to sign in
            </Button>
          </div>
        </div>
      )}
            <p role="status" className="mt-3 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>
      <p role="alert" className="sr-only">
        {spoken}
      </p>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: six boxes, paste blocked, inside a sandboxed frame.    */
/* ------------------------------------------------------------------------ */

const BOXES = [1, 2, 3, 4, 5, 6]
  .map((n) => `<input class="box" type="text" inputmode="numeric" maxlength="1" autocomplete="off" aria-label="Digit ${n} of 6">`)
  .join("\n      ")

const BROKEN_BODY = `
<div class="page">
  <div id="form">
    <h3>Enter your code</h3>
    <p class="muted">We sent a six-digit code to your phone.</p>
    <button type="button" class="btn" id="open">Open your messages</button>
    <p class="caption">Six-digit code</p>
    <div class="boxes" id="boxes">
      ${BOXES}
    </div>
    <p class="error" id="error"></p>
    <button type="button" class="btn primary" id="signin">Sign in</button>
  </div>
  <div id="messages" hidden>
    <h3 id="messages-title" tabindex="-1">Messages</h3>
    <p class="message">Acme: your sign-in code is <strong id="code">607 351</strong>. Do not share it with anyone.</p>
    <div class="row">
      <button type="button" class="btn primary" id="copy">Copy code</button>
      <button type="button" class="btn" id="back">Back to sign in</button>
    </div>
  </div>
</div>
`

const BROKEN_CSS = `
.page { min-height: 336px; }
.caption { margin: 16px 0 4px; font-size: 14px; font-weight: 600; }
.boxes { display: flex; gap: 8px; max-width: 320px; }
.boxes input.box:not([type="range"]) { flex: 1 1 0; min-width: 0; width: 0; height: 44px; margin: 0; padding: 0; text-align: center; font-size: 18px; }
.error { min-height: 21px; margin: 6px 0 12px; font-size: 14px; }
.message { max-width: 384px; margin: 12px 0 16px; padding: 12px 16px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 14px; }
.message strong { font-size: 16px; white-space: nowrap; }
.row { display: flex; flex-wrap: wrap; gap: 12px; }
h3[tabindex] { width: fit-content; }
`

const BROKEN_SCRIPT = `
(function () {
  var form = document.getElementById("form");
  var messages = document.getElementById("messages");
  var error = document.getElementById("error");
  var code = document.getElementById("code");
  var boxes = Array.prototype.slice.call(document.querySelectorAll(".box"));

  function entered() { return boxes.map(function (box) { return box.value; }).join(""); }
  function show(inMessages) { form.hidden = inMessages; messages.hidden = !inMessages; demoResize(); }

  document.getElementById("open").addEventListener("click", function () {
    show(true);
    document.getElementById("messages-title").focus();
    demoLog("The message opened and the sign-in page went out of sight.");
  });
  document.getElementById("back").addEventListener("click", function () {
    show(false);
    boxes[0].focus();
    demoLog("Back on the sign-in page, with focus in box 1. The code is no longer on screen.");
  });
  document.getElementById("copy").addEventListener("click", function () {
    getSelection().selectAllChildren(code);
    var copied = document.execCommand("copy");
    demoLog(copied ? "The code was copied. Now see whether the page will take it." : "The code is selected. Press Ctrl C or Cmd C to copy it.");
  });

  boxes.forEach(function (box, i) {
    /* The line the guide warns about. */
    box.addEventListener("paste", function (event) {
      event.preventDefault();
      error.textContent = "Pasting is turned off for your security.";
      demoLog("Paste blocked: the page canceled it. The boxes hold " + entered().length + " digits, so the code has to come from memory.");
    });
    box.addEventListener("input", function () {
      box.value = box.value.replace(/\\D/g, "");
      if (box.value && boxes[i + 1]) {
        boxes[i + 1].focus();
        demoLog("Digit " + (i + 1) + " typed. Focus jumped to box " + (boxes.indexOf(document.activeElement) + 1) + " by itself.");
      }
    });
    box.addEventListener("keydown", function (event) {
      if (event.key === "Backspace" && !box.value && i > 0) {
        demoLog("Backspace in box " + (i + 1) + ", which is empty: nothing happened, and focus did not move back.");
      }
      if (event.key === "Enter") signIn();
    });
  });

  /* Not a form element: this frame's sandbox blocks form submission, event and all. */
  document.getElementById("signin").addEventListener("click", signIn);
  function signIn() {
    var count = entered().length;
    if (entered() === code.textContent.replace(/\\D/g, "")) {
      error.textContent = "Signed in.";
      demoLog("Accepted. All " + count + " digits were typed by hand.");
      return;
    }
    boxes.forEach(function (box) { box.value = ""; });
    error.textContent = "Invalid input, error 422.";
    demoLog("Not accepted. The page threw away your " + count + (count === 1 ? " digit" : " digits") +
      ", and the error was not announced. Focus is on " + demoDescribe(document.activeElement) + ".");
  }
})();
`

function SixBoxesStage() {
  return (
    <BrokenExample
      title="Broken sign-in code example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={336}
    />
  )
}
