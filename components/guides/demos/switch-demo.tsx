"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, ExamplePage, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/accessible-switch: the native checkbox with
 * role="switch" from section 2 of the guide, against the <div> toggle from its
 * opening section, run in a sandboxed frame.
 */
export function SwitchDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Switch, Built Two Ways"
      intro={
        <>
          <p>
            An inbox with two settings, <strong>Compact view</strong> and{" "}
            <strong>Show archived</strong>. Both take effect the moment you flip
            them, which is what makes them switches and not checkboxes. The
            first version is the native checkbox with{" "}
            <code>role=&quot;switch&quot;</code> from{" "}
            <a href="#native-path" className={demoLink}>
              section 2
            </a>
            . The second is a <code>&lt;div&gt;</code> that slides.
          </p>
          <p>
            They are drawn the same way on purpose. The log beside each example
            records where focus went and what state the control is really in.
          </p>
        </>
      }
      steps={[
        <>
          Press <kbd>Tab</kbd>. Does focus stop on <strong>Compact view</strong>?
        </>,
        <>
          Press <kbd>Space</kbd> and watch the messages below.
        </>,
        <>
          Click the words <strong>Show archived</strong>, not the toggle beside
          them.
        </>,
        <>
          Press <kbd>Tab</kbd> until you reach <strong>Mark all as read</strong>.
          How many settings did you pass?
        </>,
      ]}
      versions={[
        {
          id: "native-switch",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                <code>&lt;input type=&quot;checkbox&quot; role=&quot;switch&quot;&gt;</code>{" "}
                inside its <code>&lt;label&gt;</code>.
              </strong>{" "}
              The track and thumb are drawn with CSS from the real checked state,
              so the picture can never disagree with the control.
            </>
          ),
          stage: <NativeSwitchStage />,
          keyboard: [
            <>
              Each switch is one Tab stop with its own focus ring.
            </>,
            <>
              <kbd>Space</kbd> toggles it, the messages change at once, and
              focus stays where it was.
            </>,
            <>
              <kbd>Enter</kbd> does nothing. That is how a checkbox behaves, and
              it is expected here too.
            </>,
          ],
          screenReader: [
            <>
              You typically hear &ldquo;Compact view, switch, off&rdquo;, and
              &ldquo;on&rdquo; after you press <kbd>Space</kbd>. Some
              combinations still say &ldquo;checkbox&rdquo; or
              &ldquo;checked&rdquo;.
            </>,
            <>
              The name never changes. The printed word <strong>On</strong> or{" "}
              <strong>Off</strong> is <code>aria-hidden</code>, so the state is
              not read twice.
            </>,
          ],
          note: (
            <>
              <strong>Without colour:</strong> the thumb changes side and the word
              beside it changes, so the state survives greyscale.{" "}
              <strong>With a mouse or a finger:</strong> the whole label is the
              target, which makes it far larger than the toggle itself.
            </>
          ),
        },
        {
          id: "div-toggle",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>A <code>&lt;div&gt;</code> that slides, broken on purpose.</strong>{" "}
              A click handler flips a class. It looks finished, and it works for
              anyone who clicks exactly on the toggle. It runs in a sandboxed
              frame, and <strong>Reset the broken example</strong> starts it
              again.
            </>
          ),
          stage: <BrokenSwitchStage />,
          keyboard: [
            <>
              <kbd>Tab</kbd> goes straight to <strong>Mark all as read</strong>.
              Neither setting can be reached, let alone changed.
            </>,
            <>
              There is nothing to press <kbd>Space</kbd> on. If you do press it,
              you mark every message as read.
            </>,
          ],
          screenReader: [
            <>
              You hear &ldquo;Compact view&rdquo; and &ldquo;Off&rdquo; as two
              pieces of plain text. No switch is announced, so nothing tells you
              that you could turn it on.
            </>,
            <>
              The toggles themselves are empty <code>&lt;div&gt;</code>s, so they are
              typically not mentioned. At most you hear &ldquo;clickable&rdquo;, with no
              name and no state.
            </>,
          ],
          note: (
            <>
              <strong>With a mouse or a finger:</strong> clicking the words does
              nothing, because no label connects them to the toggle.{" "}
              <strong>What an automated scan says:</strong> axe-core reports no
              violations. It checks the controls it can find, and to a scanner these
              toggles are not controls. The{" "}
              <a href="#testing" className={demoLink}>
                testing section
              </a>{" "}
              starts with <kbd>Tab</kbd> for that reason.
            </>
          ),
        },
      ]}
    />
  )
}

const MESSAGES = [
  { title: "Quarterly report", unread: true, archived: false },
  { title: "Team lunch on Friday", unread: false, archived: false },
  { title: "Access review", unread: true, archived: false },
  { title: "Old invoices", unread: false, archived: true },
]

/* ------------------------------------------------------------------------ */
/* Built right: a native checkbox with role="switch", as in section 2.       */
/* ------------------------------------------------------------------------ */

function NativeSwitchStage() {
  const log = useDemoLog()
  const [compact, setCompact] = useState(false)
  const [archived, setArchived] = useState(false)
  const [allRead, setAllRead] = useState(false)

  return (
    // Tall enough for every row, so nothing below the example moves.
    <ExamplePage className="min-h-[25rem]">
      <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-white">Inbox</p>
      <div className="mt-1 flex flex-col items-start">
        <Switch label="Compact view" on={compact} onChange={setCompact} effects={["The rows moved apart again.", "The rows moved closer together."]} />
        <Switch label="Show archived" on={archived} onChange={setArchived} effects={["The archived message left the list.", "The archived message joined the list."]} />
      </div>
      <Button
        type="button"
        variant="outline"
        className="mt-2 border-slate-500 dark:border-slate-400"
        onFocus={(event) => log(`Focus moved to the ${describeElement(event.target)}.`)}
        onClick={() => {
          setAllRead(true)
          log("Every message is marked as read.")
        }}
      >
        Mark all as read
      </Button>
      <ul className="mt-3 divide-y divide-slate-300 border-y border-slate-300 text-sm dark:divide-slate-700 dark:border-slate-700">
        {MESSAGES.filter((message) => archived || !message.archived).map((message) => {
          const unread = message.unread && !allRead
          return (
            <li key={message.title} className={cn("flex justify-between gap-3", compact ? "py-0.5" : "py-2")}>
              <span className={cn(unread && "font-semibold")}>{message.title}</span>
              <span className="text-muted-foreground">{message.archived ? "Archived" : unread ? "Unread" : "Read"}</span>
            </li>
          )
        })}
      </ul>
    </ExamplePage>
  )
}

function Switch({
  label,
  on,
  onChange,
  effects,
}: {
  label: string
  on: boolean
  onChange: (on: boolean) => void
  /** What changes in place: turned off, turned on. */
  effects: [string, string]
}) {
  const log = useDemoLog()
  return (
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
      {/* Hidden from view but still the real control: never display: none. It lies
          over the track, so touch exploration finds it where it is drawn. */}
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(event) => {
          const input = event.currentTarget
          onChange(input.checked)
          window.setTimeout(() => {
            const focus = document.activeElement === input ? " Focus stayed on the switch." : ""
            log(`“${label}” is ${input.checked ? "on" : "off"} (checked is ${input.checked}). ${effects[Number(input.checked)]}${focus}`)
          }, 0)
        }}
        onFocus={(event) => {
          // A click reports its own result; this line is for keyboard focus.
          if (event.target.matches(":focus-visible")) {
            log(`Focus moved to the “${label}” switch. It is ${event.target.checked ? "on" : "off"}.`)
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return
          log(`Enter: “${label}” is still ${event.currentTarget.checked ? "on" : "off"}. A checkbox toggles with Space.`)
        }}
        className="peer absolute left-0 top-1/2 m-0 h-6 w-11 -translate-y-1/2 cursor-pointer opacity-0"
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full border border-slate-600 bg-slate-500 motion-safe:transition-colors dark:border-slate-300 dark:bg-slate-600",
          "peer-checked:border-blue-800 peer-checked:bg-blue-700 dark:peer-checked:border-blue-200 dark:peer-checked:bg-blue-600",
          "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 dark:peer-focus-visible:outline-blue-400",
          // The thumb. It has a border so it survives forced colors mode.
          "after:absolute after:left-0.5 after:top-0.5 after:h-[1.125rem] after:w-[1.125rem] after:rounded-full after:border after:border-slate-700 after:bg-white after:content-[''] motion-safe:after:transition-transform peer-checked:after:translate-x-5",
        )}
      />
      {label}
      <span aria-hidden="true" className="w-7 text-muted-foreground">
        {on ? "On" : "Off"}
      </span>
    </label>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: the div toggle, inside a sandboxed frame.              */
/* ------------------------------------------------------------------------ */

const BROKEN_BODY = `
<div class="page">
  <h3>Inbox</h3>
  <div class="setting"><div class="toggle" data-sets="compact"><div class="knob"></div></div>
    <span class="words">Compact view</span> <span class="state">Off</span></div>
  <div class="setting"><div class="toggle" data-sets="archived"><div class="knob"></div></div>
    <span class="words">Show archived</span> <span class="state">Off</span></div>
  <button type="button" class="btn" id="read">Mark all as read</button>
  <ul class="list" id="list">
    ${MESSAGES.map(
      (message) =>
        `<li class="${message.unread ? "unread" : ""}${message.archived ? "old" : ""}"><span>${message.title}</span><span class="kind">${message.archived ? "Archived" : message.unread ? "Unread" : "Read"}</span></li>`,
    ).join("\n    ")}
  </ul>
</div>
`

const BROKEN_CSS = `
.page { min-height: 400px; }
.setting { display: flex; align-items: center; gap: 12px; min-height: 44px; font-size: 14px; font-weight: 500; }
.toggle { position: relative; width: 44px; height: 24px; flex: none; border: 1px solid var(--control); border-radius: 12px;
  background: #64748b; cursor: pointer; }
.knob { position: absolute; left: 2px; top: 2px; width: 18px; height: 18px; border: 1px solid #334155; border-radius: 50%;
  background: #ffffff; }
.toggle.on { background: #2563eb; }
.toggle.on .knob { transform: translateX(20px); }
.state { color: var(--muted); }
.btn { margin-top: 8px; font-size: 14px; }
.list { list-style: none; margin: 12px 0 0; padding: 0; border-bottom: 1px solid var(--line); font-size: 14px; }
.list li { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-top: 1px solid var(--line); }
.list.compact li { padding: 2px 0; }
.list .old { display: none; }
.list.archived .old { display: flex; }
.unread span:first-child { font-weight: 600; }
.kind { color: var(--muted); }
@media (prefers-reduced-motion: no-preference) { .knob { transition: transform 150ms; } }
`

const BROKEN_SCRIPT = `
(function () {
  var list = document.getElementById("list");

  document.querySelectorAll(".toggle").forEach(function (toggle) {
    var words = toggle.parentNode.querySelector(".words");
    toggle.addEventListener("click", function () {
      var on = toggle.classList.toggle("on");
      list.classList.toggle(toggle.dataset.sets, on);
      toggle.parentNode.querySelector(".state").textContent = on ? "On" : "Off";
      demoLog("A click on the toggle turned \\u201c" + words.textContent + "\\u201d " + (on ? "on" : "off") + ". It has no role and no state, so nothing is announced.");
    });
  });

  // Logged from the document, so the words themselves carry no click handler
  // that a screen reader might report.
  document.addEventListener("click", function (event) {
    var words = event.target.closest(".words");
    if (!words) return;
    var on = words.parentNode.querySelector(".toggle").classList.contains("on");
    demoLog("A click on the words \\u201c" + words.textContent + "\\u201d did nothing. They are not connected to the toggle, which is still " + (on ? "on" : "off") + ".");
  });

  var button = document.getElementById("read");
  button.addEventListener("focus", function () {
    demoLog("Focus moved to the " + demoDescribe(document.activeElement) + ". It passed both toggles without stopping.");
  });
  button.addEventListener("click", function () {
    document.querySelectorAll(".unread").forEach(function (row) {
      row.className = "";
      row.querySelector(".kind").textContent = "Read";
    });
    demoLog("Every message is marked as read. Both settings are unchanged.");
  });
})();
`

function BrokenSwitchStage() {
  return <BrokenExample title="Broken switch example" body={BROKEN_BODY} css={BROKEN_CSS} script={BROKEN_SCRIPT} minHeight={400} />
}
