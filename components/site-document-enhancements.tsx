"use client"

import { useEffect } from "react"
import { usePathname } from "next/navigation"
import { isFocusedWorkspacePath } from "@/lib/site-layout"

const SCRIPT_ID = "site-document-enhancements"

// What the viewer script looks at, taken from its own scan(): links, embeds, objects and frames
// whose address ends in .pdf (the only format it handles), plus the three attributes it treats
// as "this is a PDF": data-docaccessible-url, type="application/pdf" and download="something.pdf".
// Its fourth hint, link text that merely mentions "PDF", is left out on purpose: it matches
// ordinary pages (anything linking to the PDF checker), which would load the script nearly
// everywhere again. A PDF served from an address without the extension can opt in with
// data-docaccessible-url.
const VIEWER_CANDIDATES = "a[href], embed[src], object[data], iframe[src], [data-docaccessible-url]"
const SOURCE_ATTRIBUTE: Record<string, string> = { A: "href", EMBED: "src", IFRAME: "src", OBJECT: "data" }

function isPdfAddress(raw: string | null): boolean {
  if (!raw || !/pdf/i.test(raw)) return false
  try {
    const url = new URL(raw, window.location.href)
    return /^https?:$/.test(url.protocol) && decodeURIComponent(url.pathname).toLowerCase().endsWith(".pdf")
  } catch {
    return false
  }
}

/** Does the page hold at least one document the viewer script would pick up? */
export function hasDocumentLinks(root: ParentNode = document): boolean {
  const candidates = root.querySelectorAll(VIEWER_CANDIDATES)
  for (let index = 0; index < candidates.length; index += 1) {
    const element = candidates[index]
    if (element.hasAttribute("data-docaccessible-ignore")) continue
    if (element.hasAttribute("data-docaccessible-url")) return true
    if (element.getAttribute("type")?.toLowerCase().split(";")[0] === "application/pdf") return true
    if (/\.pdf$/i.test(element.getAttribute("download") ?? "")) return true
    const attribute = SOURCE_ATTRIBUTE[element.tagName]
    if (attribute && isPdfAddress(element.getAttribute(attribute))) return true
  }
  return false
}

/**
 * Calls `found` once, the first time the page holds a document for the viewer, then stops.
 * Looks when the browser is idle, and again after the page changes (content that streams in or
 * is rendered later), never more than one look at a time. Returns a function that stops it.
 */
function watchForDocuments(found: () => void): () => void {
  const idle = typeof window.requestIdleCallback === "function"
  let handle: number | null = null
  const observer = new window.MutationObserver(schedule)

  function stop() {
    if (handle !== null) {
      if (idle) window.cancelIdleCallback(handle)
      else window.clearTimeout(handle)
      handle = null
    }
    observer.disconnect()
  }
  function look() {
    handle = null
    if (!hasDocumentLinks()) return
    stop()
    found()
  }
  function schedule() {
    if (handle !== null) return
    // Safari has no requestIdleCallback; a short wait keeps the look off the loading path there.
    handle = idle ? window.requestIdleCallback(look, { timeout: 2000 }) : window.setTimeout(look, 200)
  }

  schedule()
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["href", "src", "data", "type", "download", "data-docaccessible-url"],
  })
  return stop
}

function injectViewer() {
  if (document.getElementById(SCRIPT_ID) || isFocusedWorkspacePath(window.location.pathname)) return
  const script = document.createElement("script")
  script.id = SCRIPT_ID
  script.async = true
  script.src = "https://docaccessible.com/site/v1.js"
  script.dataset.siteKey = "site_pk_peMrEUBgXgeHh-6UXiSc2AQehswRWGUR"
  document.body.appendChild(script)
}

/** Entering a focused workspace starts a document without third-party site observers. */
export function focusedEntryUrl(event: MouseEvent, currentUrl: string): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return null
  try {
    const current = new URL(currentUrl)
    const target = new URL(anchor.href, current)
    return target.origin === current.origin && !isFocusedWorkspacePath(current.pathname) && isFocusedWorkspacePath(target.pathname) ? target.href : null
  } catch { return null }
}

/**
 * The document viewer has no teardown API; keep it out of account and course workspaces.
 *
 * It is loaded only on pages that hold a document for it. On every other page it used to cost
 * three requests, two workers and a `/api/site-events` call that stayed open, which also kept
 * the page from ever reaching network idle. Once loaded it stays for the rest of the document,
 * as before, and watches later pages itself.
 */
export function SiteDocumentEnhancements() {
  const pathname = usePathname()

  useEffect(() => {
    const enterWorkspace = (event: MouseEvent) => {
      const target = focusedEntryUrl(event, window.location.href)
      if (!target) return
      event.preventDefault()
      event.stopImmediatePropagation()
      window.location.assign(target)
    }
    document.addEventListener("click", enterWorkspace, true)
    return () => document.removeEventListener("click", enterWorkspace, true)
  }, [])

  useEffect(() => {
    const existing = document.getElementById(SCRIPT_ID)
    if (isFocusedWorkspacePath(pathname)) {
      // Also cover programmatic navigation into the workspace. Removing the old
      // script node cannot disconnect its MutationObserver or injected dialogs.
      if (existing) window.location.reload()
      return
    }
    // Widgets under /embed/ are iframed into other people's sites; the viewer has no place there.
    if (!pathname || existing || pathname.startsWith("/embed/")) return
    // Stopped on the next navigation, so a look still waiting cannot follow the visitor into a
    // workspace; this effect then starts a fresh watch for the new page.
    return watchForDocuments(injectViewer)
  }, [pathname])

  return null
}
