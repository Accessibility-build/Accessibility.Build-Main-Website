"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { useTheme } from "next-themes"
import { cn } from "@/lib/utils"

/**
 * Runs a deliberately broken example inside a sandboxed iframe, so its failures
 * stay in the box:
 * - its own small document, so a fixed overlay covers the frame and not the
 *   guide, stray focus lands on the frame's page and not the guide's, and its
 *   headings and landmarks stay out of the guide's outline;
 * - sandbox="allow-scripts" without allow-same-origin gives it an opaque
 *   origin: it cannot reach the guide's DOM, cookies or storage, submit forms,
 *   open popups or navigate the page.
 * Its markup is still kept free of static axe violations, because scanners
 * such as @axe-core/puppeteer analyse iframes too. The failures it shows are
 * behavioural, which is also the lesson: a scan cannot see them.
 *
 * Inside the frame a script can call demoLog(text) to add to the demo's log,
 * demoDescribe(el) for an element's name and role in words, and demoResize()
 * after showing or hiding something. Elements marked
 * data-demo-size count towards the frame's height even when position: fixed.
 */

const MESSAGE_SOURCE = "guide-demo-frame"

const BASE_CSS = `
:root {
  color-scheme: light;
  --bg: #ffffff; --surface: #f8fafc; --text: #0f172a; --muted: #475569;
  --line: #cbd5e1; --control: #64748b; --accent: #1d4ed8; --accent-text: #ffffff;
  --focus: #2563eb; --scrim: rgb(15 23 42 / 0.6);
}
:root.dark {
  color-scheme: dark;
  --bg: #0f172a; --surface: #1e293b; --text: #f1f5f9; --muted: #cbd5e1;
  --line: #334155; --control: #94a3b8; --accent: #93c5fd; --accent-text: #0f172a;
  --focus: #60a5fa; --scrim: rgb(2 6 23 / 0.75);
}
*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; }
body {
  background: var(--bg); color: var(--text);
  font: 15px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
a { color: var(--accent); text-underline-offset: 2px; }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
[hidden] { display: none !important; }
/* flow-root keeps the children's margins inside, so the measured height is the real one. */
#demo-root { display: flow-root; }
/* A small shared kit, so each broken example only styles what is special about it. */
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px;
  padding: 12px 20px; border-bottom: 1px solid var(--line); background: var(--surface); }
.brand { font-weight: 700; }
.top .links { display: flex; gap: 16px; flex-wrap: wrap; }
.page { padding: 20px; }
h3 { font-size: 20px; line-height: 1.3; margin: 0 0 4px; }
h4 { font-size: 16px; line-height: 1.4; margin: 16px 0 4px; }
.muted { color: var(--muted); margin: 0 0 16px; }
.btn { font: inherit; font-weight: 600; min-height: 40px; padding: 8px 16px; border-radius: 6px; cursor: pointer;
  border: 1px solid var(--control); background: var(--bg); color: var(--text); }
.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
label { display: block; font-size: 14px; font-weight: 600; margin-top: 12px; }
input:not([type="checkbox"], [type="radio"], [type="range"]), select, textarea { display: block; width: 100%; font: inherit;
  margin-top: 4px; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--control); background: var(--bg); color: var(--text); }
`

const BRIDGE_SCRIPT = `
(function () {
  function post(message) {
    message.source = "${MESSAGE_SOURCE}";
    parent.postMessage(message, "*");
  }
  window.demoLog = function (text) { post({ type: "log", text: String(text) }); };
  window.demoDescribe = function (el) {
    if (!el || el === document.body || el === document.documentElement) return "nothing (the page itself)";
    var label = el.getAttribute("aria-label") || (el.labels && el.labels.length ? el.labels[0].textContent : el.innerText || el.textContent) || "";
    var roles = { A: "link", BUTTON: "button", SELECT: "select", TEXTAREA: "text field" };
    var types = { checkbox: "checkbox", radio: "radio button", range: "slider" };
    var role = el.getAttribute("role") || (el.tagName === "INPUT" ? types[el.type] || "text field" : roles[el.tagName] || el.tagName.toLowerCase());
    label = label.replace(/\\s+/g, " ").trim();
    return label ? "\\u201c" + label + "\\u201d " + role : role;
  };
  var root = document.getElementById("demo-root");
  window.demoResize = function () {
    var height = root.getBoundingClientRect().height;
    var sized = document.querySelectorAll("[data-demo-size]");
    for (var i = 0; i < sized.length; i++) {
      if (sized[i].offsetParent !== null || getComputedStyle(sized[i]).position === "fixed") {
        height = Math.max(height, sized[i].offsetHeight + 48);
      }
    }
    post({ type: "height", height: Math.ceil(height) });
  };
  if ("ResizeObserver" in window) new ResizeObserver(window.demoResize).observe(root);
  window.addEventListener("load", window.demoResize);
  // Links in an example go nowhere: keep them from reloading the frame.
  document.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest('a[href^="#"]');
    if (link) event.preventDefault();
  });
  window.demoResize();
})();
`

interface IsolatedDemoFrameProps {
  /** Accessible name of the iframe. Say that it is an example. */
  title: string
  /** Markup for the frame's <body>. */
  body: string
  css?: string
  /** Runs after the body; demoLog() and demoResize() are available. */
  script?: string
  minHeight?: number
  onLog?: (text: string) => void
  className?: string
}

function buildDocument(opts: { title: string; body: string; css: string; script: string; dark: boolean }) {
  return `<!doctype html>
<html lang="en"${opts.dark ? ' class="dark"' : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${opts.title}</title>
<style>${BASE_CSS}${opts.css}</style>
</head>
<body>
<div id="demo-root">
${opts.body}
</div>
<script>${BRIDGE_SCRIPT}</script>
<script>${opts.script}</script>
</body>
</html>`
}

// The theme is only known in the browser, so the frame renders on the client
// only: false during server rendering and hydration, true afterwards.
const subscribeToNothing = () => () => {}

export function IsolatedDemoFrame({
  title,
  body,
  css = "",
  script = "",
  minHeight = 280,
  onLog,
  className,
}: IsolatedDemoFrameProps) {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const onLogRef = useRef(onLog)
  const [height, setHeight] = useState(minHeight)
  const mounted = useSyncExternalStore(subscribeToNothing, () => true, () => false)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    onLogRef.current = onLog
  }, [onLog])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frameRef.current || event.source !== frameRef.current.contentWindow) return
      const data = event.data as { source?: string; type?: string; height?: unknown; text?: unknown } | null
      if (!data || data.source !== MESSAGE_SOURCE) return
      if (data.type === "height" && typeof data.height === "number" && Number.isFinite(data.height)) {
        setHeight(Math.min(Math.max(minHeight, data.height), 1600))
      } else if (data.type === "log" && typeof data.text === "string") {
        onLogRef.current?.(data.text.slice(0, 240))
      }
    }
    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [minHeight])

  // The border sits on a wrapper, not the iframe, so the height the frame
  // reports is exactly its viewport (a bordered iframe lost 2px to the border
  // and showed a scrollbar at 320px).
  const wrapperClass = cn(
    "overflow-hidden rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900",
    className,
  )

  return (
    <div className={wrapperClass}>
      {mounted ? (
        <iframe
          ref={frameRef}
          title={title}
          sandbox="allow-scripts"
          srcDoc={buildDocument({ title, body, css, script, dark: resolvedTheme === "dark" })}
          className="block w-full"
          style={{ height }}
        />
      ) : (
        <div style={{ height: minHeight }} aria-hidden="true" />
      )}
    </div>
  )
}
