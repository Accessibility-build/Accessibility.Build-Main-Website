"use client"

import { useRef, type FocusEvent, type MouseEvent } from "react"
import { GuideDemo, describeElement, useDemoLog } from "@/components/guides/demo/guide-demo"
import { BrokenExample, demoFocus, demoLink } from "@/components/guides/demo/demo-kit"
import { cn } from "@/lib/utils"

/**
 * Live demo for /guides/skip-links: a native fragment link to a focusable
 * target, run on this page with no script, against a skip link whose
 * smooth-scroll handler cancels the browser's own jump, so the view moves and
 * focus does not.
 *
 * The broken one is the scripted version on purpose. In current Chrome, Firefox
 * and Safari a plain fragment link moves the starting point for the next Tab even
 * when its target has no tabindex (section 3 of the guide), so leaving tabindex
 * out would not fail in front of a reader. Cancelling the jump fails everywhere.
 */
export function SkipLinksDemo() {
  return (
    <GuideDemo
      id="try-it"
      title="Try It: The Same Skip Link, Built Two Ways"
      intro={
        <>
          <p>
            A small site with a menu of {menu.length} links above the content.
            Both versions start with a skip link, both reveal it on focus, and
            both bring the content into view when you use it. Only one of them
            takes you with it.
          </p>
          <p>
            The log counts your <kbd>Tab</kbd> presses, so you can see what the
            skip link saves. Keep your hands off the mouse for this one.
          </p>
        </>
      }
      steps={[
        <>
          <kbd>Tab</kbd> into the example. The first thing you reach should be{" "}
          <strong>Skip to main content</strong>.
        </>,
        <>
          Press <kbd>Enter</kbd> and watch the view move to the trail report.
        </>,
        <>
          Press <kbd>Tab</kbd> once more. Are you in the report, or back in the
          menu?
        </>,
        <>
          If you are back in the menu, keep pressing <kbd>Tab</kbd> until you
          reach <strong>Read the full report</strong>, and check the count in the
          log.
        </>,
      ]}
      versions={[
        {
          id: "focusable-target",
          kind: "accessible",
          label: "Built right",
          summary: (
            <>
              <strong>
                A plain link to a target with{" "}
                <code>tabindex=&quot;-1&quot;</code>.
              </strong>{" "}
              There is no script behind it. It runs on this page for real, so the
              guide itself scrolls and the browser moves your focus.
            </>
          ),
          stage: <WorkingSkipStage />,
          keyboard: [
            <>
              The first <kbd>Tab</kbd> into the example brings the skip link into
              view, in front of the logo and the menu.
            </>,
            <>
              <kbd>Enter</kbd> moves focus onto the report&apos;s heading, which can
              take it because of <code>tabindex=&quot;-1&quot;</code>, so you can
              see where you landed. The next <kbd>Tab</kbd> lands on <strong>Read the full report</strong>:{" "}
              {WITH_SKIP} Tab presses instead of {WITHOUT_SKIP}.
            </>,
            <>
              The target has <code>scroll-margin-top</code>, so the sticky bar at
              the top of this site does not cover it.
            </>,
          ],
          screenReader: [
            <>
              Because focus lands on the heading, using the link typically
              announces &ldquo;Ridge Loop reopens after the storm, heading&rdquo;,
              which confirms where you are.
            </>,
            <>
              Many screen reader users will not need it. They can jump by heading
              or by landmark, as{" "}
              <a href="#landmarks" className={demoLink}>
                section 4
              </a>{" "}
              explains. The skip link is mainly for people who can see the page and
              use a keyboard.
            </>,
          ],
          note: (
            <>
              <strong>This site has one too.</strong> Open any page here and press{" "}
              <kbd>Tab</kbd> once. The first stop is &ldquo;Skip to main
              content&rdquo;.
            </>
          ),
        },
        {
          id: "only-scrolls",
          kind: "broken",
          label: "Broken on purpose",
          summary: (
            <>
              <strong>
                A skip link that only scrolls, broken on purpose.
              </strong>{" "}
              A smooth-scroll script cancels the link&apos;s own jump and animates
              the view instead. It runs in a sandboxed frame with its own small
              page.
            </>
          ),
          stage: <ScrollOnlyStage />,
          keyboard: [
            <>
              The skip link appears on the first <kbd>Tab</kbd>, so everything
              looks right so far.
            </>,
            <>
              <kbd>Enter</kbd> scrolls to the report, but focus stays on the skip
              link, which has just scrolled out of sight.
            </>,
            <>
              The next <kbd>Tab</kbd> goes to the logo at the top, and the view
              jumps back up with it. You still have the whole menu to get through.
            </>,
          ],
          screenReader: [
            <>
              Nothing is announced after <kbd>Enter</kbd>, because focus did not
              move. Scrolling on its own tells a screen reader nothing.
            </>,
            <>
              Reading on from there typically continues with the menu, not the
              report.
            </>,
          ],
          note: (
            <>
              <strong>What an automated scan says:</strong> nothing. axe-core has a
              rule called <code>skip-link</code>, and this link passes it, because
              the rule checks that the target exists, not that focus gets there. The
              other classic failure, hiding the link with{" "}
              <code>display: none</code>, is quieter still: no <kbd>Tab</kbd> press
              ever reaches it.{" "}
              <a href="#the-css" className={demoLink}>
                Section 2
              </a>{" "}
              has the CSS that avoids it.
            </>
          ),
        },
      ]}
    />
  )
}

const menu = [
  "Trails", "Maps", "Conditions", "Guided walks", "Volunteer",
  "Events", "Shop", "News", "About", "Contact",
]

// Skip link, then the report's own link. Without it: skip link, logo, menu, report.
const WITH_SKIP = 2
const WITHOUT_SKIP = 1 + 1 + menu.length + 1

/* ------------------------------------------------------------------------ */
/* Built right: an ordinary fragment link and a focusable target.            */
/* ------------------------------------------------------------------------ */

// Fixed rather than from useId(), because following the link puts it in the
// address bar. There is only ever one of these on the page.
const TARGET_ID = "demo-main-content"

const stay = (event: MouseEvent) => event.preventDefault()

// Neither of these is part of the pattern. A real skip link is at the top of its
// page; this one is wherever the reader has scrolled to, so bring the box it
// belongs to along. And this site scrolls smoothly: in Firefox on a small or
// zoomed window that is still under way when the site's own focus guard measures
// the target, and the two together overshoot. Jump at once while the link is in use.
const onSkipFocus = (event: FocusEvent<HTMLAnchorElement>) => {
  event.currentTarget.parentElement?.scrollIntoView({ block: "nearest", behavior: "instant" })
  document.documentElement.style.scrollBehavior = "auto"
}
const onSkipBlur = () => document.documentElement.style.removeProperty("scroll-behavior")

function WorkingSkipStage() {
  const log = useDemoLog()
  const presses = useRef(0)
  const skipped = useRef(false)

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target
    const fromOutside = !event.currentTarget.contains(event.relatedTarget)
    if (fromOutside) {
      presses.current = 0
      skipped.current = false
    }
    if (target.id === TARGET_ID) {
      skipped.current = true
      log("The link moved focus onto the report's heading, with no script.")
      return
    }
    // Only keyboard arrivals are Tab presses; a mouse click is not.
    if (!target.matches(":focus-visible")) return
    presses.current += 1
    log(`Tab press ${presses.current}: focus is on the ${describeElement(target)}.`)
    if (target.hasAttribute("data-goal") && !fromOutside) {
      log(
        skipped.current
          ? `You reached the report in ${presses.current} Tab presses. Without the skip link it takes ${WITHOUT_SKIP}.`
          : `You reached the report in ${presses.current} Tab presses. With the skip link it takes ${WITH_SKIP}.`,
      )
      skipped.current = false
    }
  }

  const link = cn(demoLink, demoFocus, "inline-flex min-h-6 items-center rounded-sm")

  return (
    <div
      onFocus={onFocus}
      className="relative scroll-mb-24 scroll-mt-32 rounded-lg border border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
    >
      {/* First focusable element in the example. Hidden by clipping, never with
          display: none, so Tab can still reach it. It is clipped in place
          because this example sits halfway down a long page: a link parked
          above the box would count as already on screen, and could appear below
          the fold. */}
      <a
        href={`#${TARGET_ID}`}
        onFocus={onSkipFocus}
        onBlur={onSkipBlur}
        className={cn(
          "absolute left-3 top-2 z-10 rounded-md bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white [clip-path:inset(50%)] focus:[clip-path:none]",
          "focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-blue-700 dark:bg-blue-300 dark:text-slate-950 dark:focus-visible:outline-blue-300",
        )}
      >
        Skip to main content
      </a>
      <div className="rounded-t-lg border-b border-slate-300 bg-slate-50 px-5 py-4 dark:border-slate-700 dark:bg-slate-900">
        <a href="#try-it" onClick={stay} className={cn(link, "font-bold text-slate-900 no-underline dark:text-white")}>
          Fernhill Trails
        </a>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {menu.map((name) => (
            <li key={name}>
              <a href="#try-it" onClick={stay} className={link}>
                {name}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden="true" className="h-16 bg-gradient-to-r from-emerald-800 via-teal-700 to-sky-800" />
      <div className="p-5">
        {/* Section 3 of the guide: the heading is the more robust target, and
            scroll-margin-top keeps it clear of the site's sticky bar. */}
        <h3 id={TARGET_ID} tabIndex={-1} className="w-fit scroll-mt-[min(20rem,40vh)] rounded-sm text-lg font-semibold focus:outline focus:outline-2 focus:outline-offset-4 focus:outline-blue-600 dark:focus:outline-blue-400">
          Ridge Loop reopens after the storm
        </h3>
        <p className="mt-2 text-sm text-muted-foreground">
          Volunteers cleared the last fallen trees this week. The lower bridge is
          still closed, so follow the marked detour.
        </p>
        <p className="mt-3 text-sm">
          <a href="#try-it" onClick={stay} data-goal="" className={link}>
            Read the full report
          </a>
        </p>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------------ */
/* Broken on purpose: a smooth-scroll script instead of the browser's jump.  */
/* ------------------------------------------------------------------------ */

// The frame grows to fit its content, so the example gets a window of its own
// that can scroll, the way a real page would. Firefox makes any scrolling box a
// Tab stop; tabindex="-1" takes it out again, so the skip link comes first.
const BROKEN_BODY = `
<div class="window" id="window" tabindex="-1">
  <a class="skip" id="skip" href="#content">Skip to main content</a>
  <div class="site">
    <a class="logo" href="#home">Fernhill Trails</a>
    <ul class="menu">
${menu.map((name) => `      <li><a href="#${name.toLowerCase().replace(" ", "-")}">${name}</a></li>`).join("\n")}
    </ul>
  </div>
  <div class="photo" aria-hidden="true"></div>
  <div class="content" id="content">
    <h3>Ridge Loop reopens after the storm</h3>
    <p>Volunteers cleared the last fallen trees this week. The lower bridge is still closed, so follow the marked detour.</p>
    <p><a href="#report" id="goal">Read the full report</a></p>
  </div>
</div>
`

const BROKEN_CSS = `
.window { position: relative; height: 320px; overflow-y: auto; overflow-x: hidden; }
.skip { position: absolute; left: 12px; top: 8px; z-index: 1; clip-path: inset(50%); padding: 10px 16px; border-radius: 6px;
  background: var(--accent); color: var(--accent-text); font-size: 14px; font-weight: 600; }
.skip:focus { clip-path: none; }
.site { padding: 16px 20px; border-bottom: 1px solid var(--line); background: var(--surface); }
.logo { color: var(--text); font-weight: 700; text-decoration: none; }
.menu { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 12px 0 0; padding: 0; list-style: none; font-size: 14px; }
.menu a, .logo, #goal { display: inline-block; min-height: 24px; }
.photo { height: 180px; background: linear-gradient(90deg, #065f46, #0f766e, #075985); }
.content { min-height: 320px; padding: 20px; font-size: 14px; }
.content p { margin: 8px 0 0; }
`

const BROKEN_SCRIPT = `
(function () {
  var view = document.getElementById("window");
  var skip = document.getElementById("skip");
  var content = document.getElementById("content");
  var presses = 0;

  // The bug: the link's own jump is cancelled, and only the view moves.
  skip.addEventListener("click", function (event) {
    event.preventDefault();
    var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    view.scrollTo({ top: content.offsetTop, behavior: calm ? "auto" : "smooth" });
    setTimeout(function () {
      demoLog("The view scrolled to the report, but focus is still on the " + demoDescribe(document.activeElement) + ", now out of sight.");
    }, 0);
  });

  document.addEventListener("focusin", function (event) {
    if (!event.relatedTarget) presses = 0;
    if (!event.target.matches(":focus-visible")) return;
    presses += 1;
    demoLog("Tab press " + presses + ": focus is on the " + demoDescribe(event.target) + ".");
    if (event.target.id === "goal" && event.relatedTarget) {
      demoLog("You reached the report in " + presses + " Tab presses. The skip link saved you none.");
    }
  });
})();
`

function ScrollOnlyStage() {
  return (
    <BrokenExample
      title="Broken skip link example"
      body={BROKEN_BODY}
      css={BROKEN_CSS}
      script={BROKEN_SCRIPT}
      minHeight={320}
    />
  )
}
