"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AlertCircle, CheckCircle2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-notifications: three messages that differ in
 * the guide's two questions (can it wait, must the user act on it), sent
 * through the two permanent regions of section 2, against one toast function
 * that treats them all the same.
 */
export function NotificationsDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Toasts, Built Two Ways"
      intro={
        <>
          <p>
            Three buttons, three kinds of message: a confirmation that can come
            and go, an action you may want to undo, and an error you have to
            read. The first version answers the two questions at the top of this
            guide for each one. The second sends all three through the same
            three-second toast.
          </p>
          <p>
            You cannot see an announcement, so the log watches the live regions
            themselves and adds a line only when the text inside one really
            changes.
          </p>
        </>
      }
      steps={[
        <>
          Tab to <strong>Save draft</strong> and press <kbd>Enter</kbd>. Press it
          again straight away.
        </>,
        <>
          Press <strong>Archive note</strong>, then Tab to <strong>Undo</strong>.
          Stop there and read the toast before you use it.
        </>,
        <>
          Press <strong>Publish</strong>, look away for ten seconds, then say
          what went wrong.
        </>,
        <>
          Press <kbd>Escape</kbd>.
        </>,
      ]}
      versions={[
        {
          id: "regions",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                Two live regions that are always on the page, one polite and one
                assertive.
              </strong>{" "}
              The toasts you see are separate from the announcements, and only
              the confirmation has a timer.
            </>
          ),
          stage: <LiveRegionStage />,
          keyboard: [
            <>
              Focus never moves when a toast appears. You stay on the button you
              pressed.
            </>,
            <>
              <strong>Undo</strong> waits for as long as you need. Using it puts
              focus back on <strong>Archive note</strong>.
            </>,
            <>
              &ldquo;Draft saved&rdquo; leaves after six seconds, but the clock stops
              while focus or the pointer is on it, and the line under the title still
              says the draft is saved.
            </>,
            <>
              <kbd>Escape</kbd> dismisses the newest toast, and each one has a
              real close button.
            </>,
          ],
          screenReader: [
            <>
              &ldquo;Success: Draft saved&rdquo; is announced politely, so it
              typically waits until the screen reader has finished its sentence. The
              second press is typically announced too, because the region is cleared
              before the same text goes in again.
            </>,
            <>
              The publishing error goes to the assertive region, so it typically
              interrupts. It is the only message here that does.
            </>,
            <>
              Every announcement starts with the word Success or Error, so the
              meaning does not depend on green or red.
            </>,
          ],
        },
        {
          id: "silent-toast",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>One toast function for everything, broken on purpose.</strong>{" "}
              It runs in a sandboxed frame: a <code>&lt;div&gt;</code> added to
              the corner and removed three seconds later, whatever it says.
            </>
          ),
          stage: <SilentToastStage />,
          keyboard: [
            <>
              <strong>Undo</strong> goes after three seconds even if you are on
              it. When that happens, focus drops to the page itself.
            </>,
            <>
              The reason publishing failed goes too, and nothing on the page
              says it ever happened.
            </>,
            <>
              The <span aria-hidden="true">×</span> is a{" "}
              <code>&lt;span&gt;</code> with a click handler, so the keyboard
              cannot reach it, and <kbd>Escape</kbd> does nothing.
            </>,
          ],
          screenReader: [
            <>
              Silence, all three times. The page has no live region, so there is
              nothing to announce the toasts.
            </>,
            <>
              Somebody who does go looking has three seconds to find the toast at
              the very end of the page.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> axe-core reports no
              violations for this version, with or without toasts on screen.
              Adding <code>role=&quot;status&quot;</code> to each toast as it is
              created is not a dependable fix either, because the region and its
              text then arrive together. That is the bug in{" "}
              <a href="#the-live-region-must-exist" className={demoLink}>
                section 1
              </a>
              .
            </>
          ),
        },
      ]}
    />
  )
}

/* ------------------------------------------------------------------------ */
/* Built right: permanent regions, a timer only where nothing can be lost.   */
/* ------------------------------------------------------------------------ */

type Kind = "saved" | "archived" | "failed"
type Toast = { key: number; kind: Kind }

const CONFIRMATION_MS = 6000

const MESSAGES: Record<Kind, { tone: "Success" | "Error"; text: string; timed: boolean }> = {
  saved: { tone: "Success", text: "Draft saved.", timed: true },
  archived: { tone: "Success", text: "Note archived.", timed: false },
  failed: { tone: "Error", text: "Not published. The connection dropped, so try again.", timed: false },
}

const pending = new WeakMap<HTMLElement, { timer: number; message: string }>()

/**
 * Clear, then set after a short pause, so the same message twice is still a
 * change. The next animation frame is too soon: it runs before the browser has
 * rendered the empty region.
 */
function announce(region: HTMLElement | null, message: string) {
  if (!region) return
  window.clearTimeout(pending.get(region)?.timer)
  region.textContent = ""
  const timer = window.setTimeout(() => {
    pending.delete(region)
    region.textContent = message
  }, 100)
  pending.set(region, { timer, message })
}

/** Take a dismissed message out of its region, or stop it if it is still waiting. */
function retract(region: HTMLElement | null, text: string) {
  if (!region) return
  const waiting = pending.get(region)
  if (waiting?.message.endsWith(text)) {
    window.clearTimeout(waiting.timer)
    pending.delete(region)
  }
  if (region.textContent?.endsWith(text)) region.textContent = ""
}

function LiveRegionStage() {
  const log = useDemoLog()
  const politeRef = useRef<HTMLDivElement>(null)
  const assertiveRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const nextKey = useRef(0)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [archived, setArchived] = useState(false)
  const [saved, setSaved] = useState(false)

  // Report what the regions really contain, the moment it changes.
  useEffect(() => {
    const watch = (region: HTMLElement | null, name: string) => {
      const observer = new MutationObserver(() => {
        const text = region?.textContent
        if (text) log(`${name} region changed to “${text}” Focus is on ${describeElement(document.activeElement)}.`)
      })
      if (region) observer.observe(region, { childList: true, characterData: true, subtree: true })
      return observer
    }
    const observers = [watch(politeRef.current, "Polite"), watch(assertiveRef.current, "Assertive")]
    return () => observers.forEach((observer) => observer.disconnect())
  }, [log])

  const notify = (kind: Kind) => {
    const { tone, text } = MESSAGES[kind]
    nextKey.current += 1
    const toast = { key: nextKey.current, kind }
    // One toast per kind, so the stack never holds more than three.
    setToasts((prev) => [...prev.filter((t) => t.kind !== kind), toast])
    announce(tone === "Error" ? assertiveRef.current : politeRef.current, `${tone}: ${text}`)
  }

  const dismiss = useCallback(
    (toast: Toast, how: string) => {
      const stage = stageRef.current
      const card = stage?.querySelector(`[data-toast="${toast.key}"]`)
      // Focus goes back to the control that raised the toast before it leaves.
      if (card?.contains(document.activeElement)) stage?.querySelector<HTMLElement>(`[data-raises="${toast.kind}"]`)?.focus()
      setToasts((prev) => prev.filter((t) => t.key !== toast.key))
      // The hidden copy goes too, or browse mode would still find the old message.
      for (const region of [politeRef.current, assertiveRef.current]) retract(region, MESSAGES[toast.kind].text)
      log(`${how} “${MESSAGES[toast.kind].text}” Focus is on ${describeElement(document.activeElement)}.`)
    },
    [log],
  )

  const undo = (toast: Toast) => {
    setArchived(false)
    dismiss(toast, "Undo took back")
    announce(politeRef.current, "Success: Note moved back.")
  }

  // On the document: after a click in Safari, focus is not on the button, so
  // the key would never reach the example.
  const newest = toasts.at(-1)
  useEffect(() => {
    if (!newest) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) dismiss(newest, "Escape dismissed")
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [newest, dismiss])

  return (
    <ExamplePage>
      <div ref={stageRef}>
        <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Meeting notes</p>
        <p className="text-sm text-muted-foreground">
          {archived ? "Draft in your archive" : "Draft in your notes"}
          {saved ? ", saved." : "."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            data-raises="saved"
            type="button"
            onClick={() => {
              setSaved(true)
              notify("saved")
            }}
          >
            Save draft
          </Button>
          <Button
            data-raises="archived"
            type="button"
            variant="outline"
            onClick={() => {
              setArchived(true)
              notify("archived")
            }}
          >
            Archive note
          </Button>
          <Button data-raises="failed" type="button" variant="outline" onClick={() => notify("failed")}>
            Publish
          </Button>
        </div>

        {/* On the page from the first render, and empty until something happens. */}
        <div ref={politeRef} role="status" className="sr-only" />
        <div ref={assertiveRef} role="alert" className="sr-only" />

        {/* Room for all three, so a toast never moves or covers anything. */}
        <div
          role="group"
          aria-label="Notifications"
          className="ml-auto mt-4 flex min-h-[20rem] min-[480px]:min-h-[15rem] max-w-sm flex-col justify-end gap-2"
        >
          {toasts.length === 0 ? <p className="text-right text-sm text-muted-foreground">Toasts appear here.</p> : null}
          {toasts.map((toast) => (
            <ToastCard key={toast.key} toast={toast} onDismiss={dismiss} onUndo={undo} />
          ))}
        </div>
      </div>
    </ExamplePage>
  )
}

function ToastCard({
  toast,
  onDismiss,
  onUndo,
}: {
  toast: Toast
  onDismiss: (toast: Toast, how: string) => void
  onUndo: (toast: Toast) => void
}) {
  const log = useDemoLog()
  const timer = useRef<number | undefined>(undefined)
  const held = useRef({ pointer: false, focus: false })
  const { tone, text, timed } = MESSAGES[toast.kind]
  const error = tone === "Error"

  const start = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onDismiss(toast, "Six seconds passed with nobody on it, so this one left:"), CONFIRMATION_MS)
  }, [onDismiss, toast])

  useEffect(() => {
    if (timed) start()
    return () => window.clearTimeout(timer.current)
  }, [timed, start])

  const hold = (by: "pointer" | "focus", on: boolean) => {
    if (!timed || held.current[by] === on) return
    held.current[by] = on
    if (on) {
      window.clearTimeout(timer.current)
      log(`Timer stopped on “${text}” because ${by === "focus" ? "focus is" : "the pointer is"} on it.`)
    } else if (!held.current.pointer && !held.current.focus) {
      start()
    }
  }

  return (
    <div
      data-toast={toast.key}
      onMouseEnter={() => hold("pointer", true)}
      onMouseLeave={() => hold("pointer", false)}
      onFocus={() => hold("focus", true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) hold("focus", false)
      }}
      className={cn(
        "flex items-center gap-3 rounded-lg border-l-4 px-3 py-2 text-sm shadow-md motion-safe:animate-in motion-safe:fade-in-0",
        error
          ? "border-red-600 bg-red-50 text-red-950 dark:border-red-400 dark:bg-red-950 dark:text-red-50"
          : "border-green-600 bg-green-50 text-green-950 dark:border-green-400 dark:bg-green-950 dark:text-green-50",
      )}
    >
      {error ? <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 basis-32">
          <strong>{tone}:</strong> {text}
        </p>
        {toast.kind === "archived" ? (
          <button
            type="button"
            onClick={() => onUndo(toast)}
            className={cn("min-h-9 rounded-md border border-current px-3 font-semibold hover:underline", demoFocus)}
          >
            Undo
          </button>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast, "The close button dismissed")}
        className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md hover:bg-black/10 dark:hover:bg-white/10", demoFocus)}
      >
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: one silent, three-second toast for every message.      */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page" id="page">
  <h3>Meeting notes</h3>
  <p class="muted" id="state">Draft in your notes.</p>
  <div class="actions">
    <button type="button" class="btn primary" id="save">Save draft</button>
    <button type="button" class="btn" id="archive">Archive note</button>
    <button type="button" class="btn" id="publish">Publish</button>
  </div>
</div>
<div id="stack"></div>
`

const BROKEN_CSS = `
#page { min-height: 380px; }
@media (max-width: 400px) { #page { min-height: 460px; } }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
#stack { position: fixed; right: 20px; bottom: 20px; left: 20px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.toast { display: flex; align-items: center; gap: 12px; width: min(24rem, 100%); padding: 8px 12px; border-radius: 8px;
  font-size: 14px; color: #ffffff; background: #166534; box-shadow: 0 8px 20px rgb(0 0 0 / 0.25); }
.toast.bad { background: #991b1b; }
.toast .text { flex: 1; min-width: 0; }
.toast button { font: inherit; font-weight: 600; min-height: 32px; padding: 4px 12px; border-radius: 6px; cursor: pointer;
  color: #ffffff; background: transparent; border: 1px solid #ffffff; }
.toast :focus-visible { outline-color: #ffffff; }
.x { font-size: 20px; line-height: 1; padding: 4px 8px; cursor: pointer; }
`

const BROKEN_SCRIPT = `
(function () {
  var stack = document.getElementById("stack");
  var state = document.getElementById("state");

  function toast(text, bad, undo) {
    var regions = document.querySelectorAll("[aria-live], [role=status], [role=alert], [role=log], output").length;
    var el = document.createElement("div");
    el.className = bad ? "toast bad" : "toast";
    el.innerHTML = '<span class="text">' + text + "</span>" + (undo ? '<button type="button">Undo</button>' : "") + '<span class="x">\\u00d7</span>';
    stack.appendChild(el);
    demoLog("\\u201c" + text + "\\u201d appeared. Live regions on this page: " + regions + ", so nothing announced it.");

    var timer = setTimeout(function () {
      var hadFocus = el.contains(document.activeElement);
      el.remove();
      demoLog("Three seconds were up and \\u201c" + text + "\\u201d was removed"
        + (hadFocus ? ", with focus inside it. Focus is now on " + demoDescribe(document.activeElement) + "." : "."));
    }, 3000);

    function close() { clearTimeout(timer); el.remove(); }
    el.querySelector(".x").addEventListener("click", function () {
      close();
      demoLog("The \\u00d7 closed the toast, but only for mouse and touch users.");
    });
    if (undo) el.querySelector("button").addEventListener("click", function () {
      undo();
      close();
      demoLog("You reached Undo in time. The toast was removed with focus inside it, so focus is on " + demoDescribe(document.activeElement) + ".");
    });
  }

  document.getElementById("save").addEventListener("click", function () { toast("Draft saved."); });
  document.getElementById("archive").addEventListener("click", function () {
    state.textContent = "Draft in your archive.";
    toast("Note archived.", false, function () { state.textContent = "Draft in your notes."; });
  });
  document.getElementById("publish").addEventListener("click", function () {
    toast("Not published. The connection dropped, so try again.", true);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") demoLog("Escape did nothing. Toasts on screen: " + stack.children.length + ".");
  });
  stack.addEventListener("focusin", function (event) {
    demoLog("Focus moved to " + demoDescribe(event.target) + ". The clock is still running.");
  });
})();
`

function SilentToastStage() {
  return (
    <BrokenExample
      title="Broken toast example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={380}
    />
  )
}
