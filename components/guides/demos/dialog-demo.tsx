"use client"

import { useCallback, useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent, type SyntheticEvent } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"

/**
 * Live demo for /guides/accessible-dialog: the native <dialog> from the guide's
 * section 2, run on the page for real, against the div overlay most sites
 * still ship, run in a sandboxed frame.
 */
export function DialogDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Modal, Built Two Ways"
      intro={
        <>
          <p>
            Focus management is easier to feel than to read about. Here is the
            same &ldquo;Edit profile&rdquo; modal twice: once as the native{" "}
            <code>&lt;dialog&gt;</code> from{" "}
            <a href="#native-dialog" className={demoLink}>
              section 2 of this guide
            </a>
            , and once as a <code>&lt;div&gt;</code> overlay, the way many
            modals are still built. On screen they look alike. Try each one with
            the keyboard, and with a screen reader if you have one running.
          </p>
          <p>
            The log beside each example records where focus actually went, so
            you can compare the two even without a screen reader.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Edit profile</strong> and press <kbd>Enter</kbd>.
        </>,
        <>Note where focus lands.</>,
        <>
          Press <kbd>Tab</kbd> a few times. Can you reach anything behind the
          modal?
        </>,
        <>
          Press <kbd>Escape</kbd>.
        </>,
        <>
          Open it again, choose <strong>Save changes</strong>, and note where
          focus ends up afterwards.
        </>,
      ]}
      versions={[
        {
          id: "native",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>Native <code>&lt;dialog&gt;</code> opened with{" "}
              <code>showModal()</code>.</strong>{" "}
              This one runs on this page for real: while it is open, the rest of
              this guide is inert, exactly as it would be on your site.
            </>
          ),
          stage: <NativeDialogStage />,
          keyboard: [
            <>
              Focus lands on <strong>Display name</strong>, not on the close
              button, because that field has <code>autofocus</code>.
            </>,
            <>
              <kbd>Tab</kbd> only moves between the dialog&apos;s own controls.
              Past the last one, focus typically goes to the browser toolbar,
              which is correct: a modal must never block the browser itself.
            </>,
            <>
              <kbd>Escape</kbd>, Cancel and Save all close it, and focus returns
              to <strong>Edit profile</strong>, so you carry on where you left
              off.
            </>,
            <>
              <kbd>Enter</kbd> in either field saves. It presses the first submit
              button of the field&apos;s form, so Close and Cancel belong to a
              separate empty form.
            </>,
          ],
          screenReader: [
            <>
              Opening it typically announces &ldquo;Edit your profile,
              dialog&rdquo;, then the focused field, &ldquo;Display name, edit
              text&rdquo;.
            </>,
            <>
              Browse mode and the rotor cannot wander out to the page behind,
              because the browser removes it from the accessibility tree while
              the dialog is modal.
            </>,
            <>
              After saving, &ldquo;Profile updated&rdquo; is announced from a
              status message on the page, because the dialog that could have
              said it is gone.
            </>,
          ],
        },
        {
          id: "div-overlay",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>A <code>&lt;div&gt;</code> overlay, broken on purpose.</strong>{" "}
              It runs in a sandboxed frame with its own small page, so its
              overlay and lost focus stay inside the box. If you get stuck, use{" "}
              <strong>Reset the broken example</strong> under the frame.
            </>
          ),
          stage: <BrokenOverlayStage />,
          keyboard: [
            <>
              Focus stays on <strong>Edit profile</strong>, behind the overlay.
              The first <kbd>Tab</kbd> goes to <strong>Download your
              data</strong>, a link you cannot see, before it reaches the form.
            </>,
            <>
              <kbd>Escape</kbd> does nothing. The <span aria-hidden="true">×</span>{" "}
              close icon is a <code>&lt;span&gt;</code> with a click handler, so
              the keyboard cannot reach it at all.
            </>,
            <>
              Cancel and Save hide the overlay while focus is on them, so focus
              drops to the page itself instead of returning to{" "}
              <strong>Edit profile</strong>. You lose your place.
            </>,
          ],
          screenReader: [
            <>
              Nothing is announced when it opens. With no dialog role, no name
              and no focus move, a screen reader user may not know anything
              appeared.
            </>,
            <>
              The title is styled text, not a heading, so heading navigation
              skips it, and browse mode reads the whole page behind as if the
              overlay were not there.
            </>,
            <>Saving gives no confirmation. The overlay just disappears.</>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, open or closed. Every failure listed
              above is behaviour, which is why{" "}
              <a href="#testing" className={demoLink}>
                the testing section of this guide
              </a>{" "}
              starts with a keyboard rather than a scanner.
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: native <dialog> + showModal(), as in section 2 of the guide. */
/* ------------------------------------------------------------------------ */

function NativeDialogStage() {
  const log = useDemoLog()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const pronounsRef = useRef<HTMLInputElement>(null)
  const justOpened = useRef(false)
  const escaped = useRef(false)
  const savedScroll = useRef<{ overflow: string; gutter: string } | null>(null)
  const [profile, setProfile] = useState({ name: "Sam Rivera", pronouns: "they/them" })
  const [status, setStatus] = useState("")
  const titleId = useId()
  const cancelFormId = useId()
  const nameId = useId()
  const pronounsId = useId()

  // React handles autoFocus itself (it focuses on mount) and never writes the
  // attribute, but showModal() looks for the real autofocus attribute.
  useEffect(() => {
    nameRef.current?.setAttribute("autofocus", "")
  }, [])

  const unlockScroll = useCallback(() => {
    if (!savedScroll.current) return
    const style = document.documentElement.style
    style.overflow = savedScroll.current.overflow
    style.scrollbarGutter = savedScroll.current.gutter
    savedScroll.current = null
  }, [])

  // Leaving the page with the dialog open must not leave the page unscrollable.
  useEffect(() => unlockScroll, [unlockScroll])

  // While the dialog is open, focus can leave the page only for the browser itself.
  useEffect(() => {
    const onBlur = () => {
      if (dialogRef.current?.open) {
        log("Focus left the page for the browser toolbar (or another window). That is allowed: a modal never traps you in the browser.")
      }
    }
    window.addEventListener("blur", onBlur)
    return () => window.removeEventListener("blur", onBlur)
  }, [log])

  const open = () => {
    const dialog = dialogRef.current
    if (!dialog || dialog.open) return
    if (nameRef.current) nameRef.current.value = profile.name
    if (pronounsRef.current) pronounsRef.current.value = profile.pronouns
    dialog.returnValue = ""
    escaped.current = false
    setStatus("")

    // Scroll lock, as in the guide: inert stops focus and clicks, not the wheel.
    const style = document.documentElement.style
    // The close event arrives a moment after closing. Reopened before that, the
    // page is still locked, and "hidden" is not the value to go back to.
    savedScroll.current ??= { overflow: style.overflow, gutter: style.scrollbarGutter }
    style.scrollbarGutter = "stable"
    style.overflow = "hidden"

    log("showModal() put the dialog in the top layer and made the rest of this page inert.")
    // Safari does not focus a button when it is clicked, and the browser returns
    // focus to whatever had it before the dialog opened.
    triggerRef.current?.focus()
    justOpened.current = true
    dialog.showModal()
    justOpened.current = false
  }

  // Holding Enter on the trigger would open the dialog, then save it at once.
  const ignoreHeldEnter = (event: KeyboardEvent) => {
    if (event.key === "Enter" && event.repeat) event.preventDefault()
  }

  const onFocusIn = (event: FocusEvent<HTMLDialogElement>) => {
    const where = describeElement(event.target)
    log(
      justOpened.current
        ? `Focus moved into the dialog, onto the ${where}: it has autofocus, so the close button is skipped.`
        : `Focus moved to the ${where}, inside the dialog.`,
    )
  }

  const onCancel = () => {
    escaped.current = true
    log("Escape, or your device's back gesture: the browser fired the cancel event and closed the dialog.")
  }

  const onClose = (event: SyntheticEvent<HTMLDialogElement>) => {
    const dialog = event.currentTarget
    if (dialog.open) return // Reopened before this event arrived.
    unlockScroll()
    if (dialog.returnValue === "save") {
      const next = {
        name: nameRef.current?.value.trim() || profile.name,
        pronouns: pronounsRef.current?.value.trim() ?? profile.pronouns,
      }
      setProfile(next)
      setStatus("Profile updated.")
      log("Save changes closed the dialog through form method=\"dialog\", and the page's status message said “Profile updated.”")
    } else if (!escaped.current) {
      log("The dialog closed through form method=\"dialog\", with no script.")
    }
    // The browser restores focus during close(); report where it went.
    window.setTimeout(() => {
      const target = document.activeElement
      log(
        target === triggerRef.current
          ? "Focus returned to “Edit profile”, so the next Tab carries on from where you were."
          : `Focus is now on ${describeElement(target)}.`,
      )
    }, 0)
  }

  return (
    <ExamplePage>
      <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Your account</h3>
      <p className="text-sm text-muted-foreground">
        Signed in as {profile.name}
        {profile.pronouns ? ` (${profile.pronouns})` : ""}.
      </p>
      <Button ref={triggerRef} type="button" onClick={open} onKeyDown={ignoreHeldEnter} className="mt-4">
        Edit profile
      </Button>
      {/* Outside the dialog on purpose: it has to outlive it to announce the result. */}
      <p role="status" className="mt-3 min-h-5 text-sm font-medium text-green-800 dark:text-green-300">
        {status}
      </p>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={onCancel}
        onClose={onClose}
        onFocus={onFocusIn}
        onKeyDown={ignoreHeldEnter}
        className="w-[min(28rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-xl border border-slate-300 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 motion-safe:open:animate-in motion-safe:open:fade-in-0 motion-safe:open:zoom-in-95"
      >
        {/* Owns Close and Cancel. Enter in a text field presses the first submit
            button of its own form, and that has to be Save. */}
        <form id={cancelFormId} method="dialog" />
        <form method="dialog" className="p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl font-semibold">
              Edit your profile
            </h2>
            {/* First focusable element: where focus would land without autofocus. */}
            <button
              type="submit"
              form={cancelFormId}
              value="cancel"
              aria-label="Close"
              className="-mr-2 -mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:focus-visible:outline-blue-400"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <div className="mt-4 space-y-4">
            <div>
              <label htmlFor={nameId} className="block text-sm font-medium">
                Display name
              </label>
              <Input
                ref={nameRef}
                id={nameId}
                name="displayName"
                type="text"
                autoComplete="off"
                defaultValue={profile.name}
                className="mt-1 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor={pronounsId} className="block text-sm font-medium">
                Pronouns
              </label>
              <Input
                ref={pronounsRef}
                id={pronounsId}
                name="pronouns"
                type="text"
                autoComplete="off"
                defaultValue={profile.pronouns}
                className="mt-1 dark:bg-slate-950"
              />
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="submit" form={cancelFormId} value="cancel" variant="outline">
              Cancel
            </Button>
            <Button type="submit" value="save">
              Save changes
            </Button>
          </div>
        </form>
      </dialog>
    </ExamplePage>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the div overlay, inside a sandboxed frame.             */
/* ------------------------------------------------------------------------ */

// No landmarks and no h1: assistive technology and axe read a frame's
// landmarks and headings as part of the guide's, so a header or main in here
// would duplicate the guide's own, and an h1 would break its heading order.
// The frame already sits inside the guide's main, under its h2 "Try It".
const BROKEN_BODY = `
<div class="top">
  <span class="brand">Acme</span>
  <div class="links">
    <a href="#overview">Overview</a>
    <a href="#billing">Billing</a>
    <a href="#security">Security</a>
  </div>
</div>
<div class="page">
  <h3>Your account</h3>
  <p class="muted" id="signed-in">Signed in as Sam Rivera (they/them).</p>
  <p><button type="button" class="btn primary" id="open">Edit profile</button></p>
  <p><a href="#export">Download your data</a></p>

<!-- The common broken modal: a div on top of the page, nothing else. -->
<div class="overlay" id="overlay" hidden>
  <div class="modal" id="modal" data-demo-size>
    <div class="modal-head">
      <div class="title">Edit your profile</div>
      <span class="close" id="x">×</span>
    </div>
    <label for="b-name">Display name</label>
    <input id="b-name" type="text" value="Sam Rivera" autocomplete="off">
    <label for="b-pronouns">Pronouns</label>
    <input id="b-pronouns" type="text" value="they/them" autocomplete="off">
    <div class="actions">
      <button type="button" class="btn" id="cancel">Cancel</button>
      <button type="button" class="btn primary" id="save">Save changes</button>
    </div>
  </div>
</div>
</div>
`

const BROKEN_CSS = `
.overlay { position: fixed; inset: 0; display: grid; place-items: center; padding: 16px; background: var(--scrim); }
.modal { width: min(26rem, 100%); background: var(--bg); color: var(--text); border: 1px solid var(--control);
  border-radius: 12px; padding: 20px; box-shadow: 0 20px 40px rgb(0 0 0 / 0.3); }
.modal-head { display: flex; justify-content: space-between; align-items: start; gap: 12px; margin-bottom: 12px; }
.title { font-size: 18px; font-weight: 600; }
.close { font-size: 24px; line-height: 1; padding: 4px 8px; cursor: pointer; color: var(--muted); }
.actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 20px; }
`

const BROKEN_SCRIPT = `
(function () {
  var overlay = document.getElementById("overlay");
  var name = document.getElementById("b-name");
  var pronouns = document.getElementById("b-pronouns");
  var signedIn = document.getElementById("signed-in");

  document.getElementById("open").addEventListener("click", function () {
    overlay.hidden = false;
    demoResize();
    demoLog("The overlay appeared. Focus stayed on \\u201cEdit profile\\u201d behind it, and nothing was announced.");
  });

  document.addEventListener("focusin", function (event) {
    if (overlay.hidden) return;
    var behind = !overlay.contains(event.target);
    demoLog("Focus moved to the " + demoDescribe(event.target) + (behind ? ", hidden behind the overlay." : ", inside the modal."));
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !overlay.hidden) {
      demoLog("Escape: nothing happened. This modal does not listen for it.");
    }
  });

  window.addEventListener("blur", function () {
    if (!overlay.hidden) demoLog("Focus left this example altogether, with the overlay still open.");
  });

  function close(how) {
    overlay.hidden = true;
    demoResize();
    demoLog(how);
    setTimeout(function () {
      var now = document.activeElement;
      demoLog(now === document.getElementById("open")
        ? "Focus is back on \\u201cEdit profile\\u201d."
        : "Focus was not returned to \\u201cEdit profile\\u201d. It is on " + demoDescribe(now) + ", so keyboard and screen reader users lose their place.");
    }, 0);
  }

  document.getElementById("x").addEventListener("click", function () {
    close("The \\u00d7 closed the overlay, but only for mouse and touch users.");
  });
  document.getElementById("cancel").addEventListener("click", function () {
    close("Cancel hid the overlay.");
  });
  document.getElementById("save").addEventListener("click", function () {
    var who = name.value.trim() || "Sam Rivera";
    var their = pronouns.value.trim();
    signedIn.textContent = "Signed in as " + who + (their ? " (" + their + ")" : "") + ".";
    close("Save changes hid the overlay and updated the page silently: nothing was announced.");
  });
})();
`

function BrokenOverlayStage() {
  return (
    <BrokenExample title="Broken modal example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} />
  )
}
