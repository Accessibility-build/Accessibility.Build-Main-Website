"use client"

// Site search: a dialog with a combobox over every public page.
//
// The page list is not in this file or in any bundle. It is a static JSON file
// (app/search-index.json/route.ts, built from the assistant's page list and the tool catalogue)
// fetched the first time search opens, then ranked in the browser by lib/search/rank.ts.
//
// Built on the cmdk primitives in components/ui/command.tsx, which give the input the combobox
// role, the results the listbox role and each result the option role, with the active option
// tracked by aria-activedescendant while focus stays in the input. Filtering is turned off
// (shouldFilter={false}) because the ranking is ours.
//
// The header loads this file with next/dynamic, so none of it is in the page shell.

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { ArrowRight, Loader2, X } from "lucide-react"
import { Dialog, DialogClose, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog"
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { groupHits, prepareEntries, rankEntries, type PreparedEntry } from "@/lib/search/rank"
import { SEARCH_INDEX_URL, type SearchIndex } from "@/lib/search/types"
import { cn } from "@/lib/utils"

/** Shown before anything is typed, so the arrow keys have somewhere to go straight away. */
const POPULAR_PAGES = [
  { path: "/tools/url-accessibility-auditor", title: "URL Accessibility Auditor", description: "Scan a public page for accessibility problems" },
  { path: "/tools/contrast-checker", title: "Color Contrast Checker", description: "Check two colors against WCAG contrast ratios" },
  { path: "/checklists/wcag-2-2", title: "WCAG 2.2 Checklist", description: "Interactive checklist with PDF and Excel export" },
  { path: "/guides", title: "Implementation guides", description: "Practical how-to guides and references" },
  { path: "/wcag", title: "WCAG success criteria", description: "A guide to each WCAG 2.2 criterion" },
  { path: "/services", title: "Accessibility services", description: "Audits, remediation support and training" },
  { path: "/contact", title: "Contact", description: "Ask about an audit or a tool" },
]

/** Every one of these returned results from the index on 13 December 2026. Check any you add. */
const SUGGESTED_SEARCHES = ["WCAG 2.2 checklist", "Contrast checker", "Accessible forms", "Alt text", "Screen reader testing", "European Accessibility Act"]

const BROWSE_LINKS = [
  { href: "/tools", label: "all tools" },
  { href: "/guides", label: "guides" },
  { href: "/wcag", label: "WCAG criteria" },
  { href: "/sitemap-page", label: "the site map" },
]

// One fetch for the whole visit, shared by every dialog instance. A failed fetch is forgotten
// so the next open tries again.
let indexRequest: Promise<PreparedEntry[]> | null = null

function loadIndex(): Promise<PreparedEntry[]> {
  indexRequest ??= fetch(SEARCH_INDEX_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Search index returned ${response.status}`)
      return response.json() as Promise<SearchIndex>
    })
    .then((index) => prepareEntries(index.entries))
    .catch((error) => {
      indexRequest = null
      throw error
    })
  return indexRequest
}

interface SearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /**
   * The control focus goes back to when search closes: after Escape, the close button, a click
   * outside, or choosing a result. Without it Radix restores whatever had focus before, which
   * is <body> when search was opened with the keyboard shortcut or, in Safari, with a click.
   */
  returnFocusRef?: RefObject<HTMLElement | null>
  /**
   * A control that outlives page changes (the header's Search button). Focus goes here after a
   * result is chosen, because the page the search was opened from is about to be replaced, and
   * whenever the other candidates have left the page.
   */
  fallbackFocusRef?: RefObject<HTMLElement | null>
}

// cmdk renders data-disabled="false" on every option, and the shared CommandItem styles
// data-[disabled] by presence, which would fade every result to half strength and switch off
// the pointer. These put both back until that primitive checks the value.
const RESULT_CLASS =
  "group cursor-pointer items-start gap-3 rounded-md px-3 py-2.5 data-[disabled]:pointer-events-auto data-[disabled]:opacity-100"

const LINK_CLASS =
  "font-medium text-blue-700 underline underline-offset-2 hover:decoration-2 dark:text-blue-300"

/**
 * cmdk listens on the whole command for Enter (open the active result) and for the arrow, Home
 * and End keys (move through the results), and cancels their default action. That is right
 * while focus is in the search field. On a button or link inside the dialog it would mean Enter
 * opened a search result instead of pressing the button, so those keys stop here. Tab and
 * Escape pass through to the dialog's focus trap and close handling.
 */
const COMMAND_KEYS = new Set(["Enter", "ArrowUp", "ArrowDown", "Home", "End"])
function keepKeysFromCommand(event: KeyboardEvent) {
  if (COMMAND_KEYS.has(event.key)) event.stopPropagation()
}

function ResultText({ title, description }: { title: string; description?: string }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-medium leading-5">{title}</span>
        {description ? (
          <span className="mt-0.5 block truncate text-xs leading-5 text-muted-foreground">{description}</span>
        ) : null}
      </span>
      <ArrowRight
        className="mt-0.5 h-4 w-4 shrink-0 opacity-0 group-data-[selected=true]:opacity-100"
        aria-hidden="true"
      />
    </>
  )
}

export function SearchDialog({ open, onOpenChange, returnFocusRef, fallbackFocusRef }: SearchDialogProps) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const choseResultRef = useRef(false)
  const [query, setQuery] = useState("")
  const [entries, setEntries] = useState<PreparedEntry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [announcement, setAnnouncement] = useState("")
  // State, not a ref: the dialog's content mounts a render after `open` turns true (it is in a
  // portal), and the effect below has to run when the list actually exists.
  const [listElement, setListElement] = useState<HTMLDivElement | null>(null)

  // Fetch the index the first time search opens, and again after "Try again".
  useEffect(() => {
    if (!open || entries) return
    let cancelled = false
    loadIndex().then(
      (prepared) => {
        if (cancelled) return
        setEntries(prepared)
        setFailed(false)
      },
      () => {
        if (!cancelled) setFailed(true)
      },
    )
    return () => {
      cancelled = true
    }
  }, [open, entries, attempt])

  // cmdk marks the active result with aria-selected straight away, but the id it hands the search
  // field as aria-activedescendant is read a moment too early: after typing it is missing or still
  // names the previous result, and only an arrow key corrects it. A screen reader would then not
  // hear which result Enter is about to open. This keeps the field (and the list) pointing at
  // whichever option is marked selected, whatever changed it.
  useEffect(() => {
    if (!listElement || typeof MutationObserver === "undefined") return
    const input = listElement.closest("[cmdk-root]")?.querySelector("[cmdk-input]")
    const sync = () => {
      const activeId = listElement.querySelector('[cmdk-item][aria-selected="true"]')?.id || null
      for (const element of [input, listElement]) {
        if (!element) continue
        if (activeId) {
          if (element.getAttribute("aria-activedescendant") !== activeId) element.setAttribute("aria-activedescendant", activeId)
        } else if (element.hasAttribute("aria-activedescendant")) {
          element.removeAttribute("aria-activedescendant")
        }
      }
    }
    const observer = new MutationObserver(sync)
    observer.observe(listElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["aria-selected", "aria-activedescendant"],
    })
    if (input) observer.observe(input, { attributes: true, attributeFilter: ["aria-activedescendant"] })
    sync()
    return () => observer.disconnect()
  }, [listElement])

  const trimmed = query.trim()
  const results = useMemo(
    () => (entries && trimmed ? groupHits(rankEntries(entries, trimmed)) : null),
    [entries, trimmed],
  )
  const loading = Boolean(trimmed) && !entries && !failed
  const noResults = results !== null && results.total === 0

  // The count is a status message (WCAG 4.1.3). It follows the typing after a pause, so a
  // screen reader announces the count for the finished word, not one for every letter.
  let statusText = ""
  if (trimmed) {
    if (failed) statusText = "Search could not load."
    else if (!results) statusText = "Loading search."
    else if (results.total === 0) statusText = `No results for ${trimmed}.`
    else if (results.shown < results.total) statusText = `Showing the top ${results.shown} of ${results.total} results.`
    else statusText = `${results.total} ${results.total === 1 ? "result" : "results"}.`
  }
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnouncement(statusText), 400)
    return () => window.clearTimeout(timer)
  }, [statusText])

  const go = useCallback(
    (path: string) => {
      choseResultRef.current = true
      onOpenChange(false)
      router.push(path)
    },
    [onOpenChange, router],
  )

  const applySuggestion = (suggestion: string) => {
    setQuery(suggestion)
    inputRef.current?.focus()
  }

  const suggestions = (
    <div
      role="group"
      aria-label="Suggested searches"
      onKeyDown={keepKeysFromCommand}
      className="flex flex-wrap items-center gap-2"
    >
      {SUGGESTED_SEARCHES.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => applySuggestion(suggestion)}
          className="inline-flex min-h-8 items-center rounded-full border border-input bg-background px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent"
        >
          {suggestion}
        </button>
      ))}
    </div>
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        {/* Radix makes this a modal dialog: focus moves to the search field and is kept inside,
            the page behind is hidden from assistive technology, and Escape closes it. */}
        <DialogPrimitive.Content
          onOpenAutoFocus={() => {
            // Still the element that had focus before the dialog took it.
            const active = document.activeElement
            openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null
          }}
          onCloseAutoFocus={(event) => {
            // Runs once the dialog has left the page, so the next open starts empty.
            setQuery("")
            // Radix only knows where to send focus when the dialog has its own trigger. This one
            // is opened from several places, so send it back by hand: to the control named by
            // the caller, or failing that to whatever had focus before. After a result is chosen
            // the page is changing, so the control that survives the change comes first.
            const fallback = fallbackFocusRef?.current
            const candidates = choseResultRef.current
              ? [fallback, returnFocusRef?.current, openerRef.current]
              : [returnFocusRef?.current, openerRef.current, fallback]
            choseResultRef.current = false
            const target = candidates.find((element) => element?.isConnected)
            if (target) {
              event.preventDefault()
              target.focus()
            }
          }}
          // Centred with auto margins, not a transform: the fade animation sets its own transform
          // and would start the dialog half its width off centre. Never taller than the window:
          // the results list is the part that gives way and scrolls.
          className="fixed inset-x-0 top-3 z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-2xl flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl duration-150 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 sm:top-[10vh] sm:max-h-[calc(90dvh-1.5rem)]"
        >
          <DialogTitle className="sr-only">Search the site</DialogTitle>
          <DialogDescription className="sr-only">
            Type to search tools, guides, WCAG criteria, research and services. Use the up and down arrow keys to move
            through the results and Enter to open one.
          </DialogDescription>

          <Command
            data-site-search=""
            label="Search the site"
            shouldFilter={false}
            // cmdk's Ctrl+N, J, K and P shortcuts would take those keys from the browser.
            vimBindings={false}
            className="h-auto min-h-0 rounded-none"
          >
            <div className="relative">
              <CommandInput
                ref={inputRef}
                value={query}
                onValueChange={setQuery}
                placeholder="Search tools, guides and WCAG criteria"
                enterKeyHint="go"
                // 16px text, so iOS does not zoom the page when the field takes focus. The ring is
                // inset because the dialog clips anything drawn outside the field.
                className={cn(
                  "h-14 rounded-md px-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-700 dark:focus-visible:ring-teal-300",
                  query ? "pr-28" : "pr-12",
                )}
              />
              <div
                onKeyDown={keepKeysFromCommand}
                className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1"
              >
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("")
                      inputRef.current?.focus()
                    }}
                    aria-label="Clear search"
                    className="inline-flex h-8 items-center rounded-md px-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    Clear
                  </button>
                ) : null}
                <DialogClose
                  aria-label="Close search"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogClose>
              </div>
            </div>

            {!trimmed ? (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
                <p className="text-xs font-medium text-muted-foreground" aria-hidden="true">
                  Try
                </p>
                {suggestions}
              </div>
            ) : null}

            {/* Always in the page, even when empty: the search field's aria-controls points at it. */}
            <CommandList
              ref={setListElement}
              label={trimmed ? "Search results" : "Popular pages"}
              className="max-h-[min(60dvh,26rem)] scroll-py-2"
            >
              {!trimmed ? (
                <CommandGroup heading="Popular pages">
                  {POPULAR_PAGES.map((page) => (
                    <CommandItem key={page.path} value={page.path} onSelect={() => go(page.path)} className={RESULT_CLASS}>
                      <ResultText title={page.title} description={page.description} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : null}

              {results?.groups.map((group) => (
                <CommandGroup key={group.section} heading={group.section}>
                  {group.hits.map(({ entry }) => (
                    <CommandItem key={entry.p} value={entry.p} onSelect={() => go(entry.p)} className={RESULT_CLASS}>
                      <ResultText title={entry.t} description={entry.d} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
            </CommandList>

            {loading ? (
              <p className="flex items-center gap-2 px-4 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Loading search
              </p>
            ) : null}

            {trimmed && failed ? (
              <div onKeyDown={keepKeysFromCommand} className="px-4 py-6 text-sm">
                <p className="font-medium">Search could not load.</p>
                <p className="mt-1 text-muted-foreground">Check your connection, then try again.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFailed(false)
                    setAttempt((count) => count + 1)
                  }}
                  className="mt-3 inline-flex min-h-9 items-center rounded-md border border-input bg-background px-3 text-sm font-medium transition-colors hover:bg-accent"
                >
                  Try again
                </button>
              </div>
            ) : null}

            {noResults ? (
              <div onKeyDown={keepKeysFromCommand} className="space-y-4 px-4 py-6 text-sm">
                <div>
                  <p className="font-medium">No pages match &ldquo;{trimmed}&rdquo;</p>
                  <p className="mt-1 text-muted-foreground">
                    Check the spelling, or use fewer or broader words: &ldquo;contrast&rdquo; finds more than
                    &ldquo;contrast ratio calculator&rdquo;. A criterion number such as 1.4.3 works too.
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground" aria-hidden="true">
                    Try one of these
                  </p>
                  {suggestions}
                </div>
                <p className="text-muted-foreground">
                  Or browse{" "}
                  {BROWSE_LINKS.map((link, index) => (
                    <span key={link.href}>
                      <Link href={link.href} prefetch={false} onClick={() => onOpenChange(false)} className={LINK_CLASS}>
                        {link.label}
                      </Link>
                      {index < BROWSE_LINKS.length - 2 ? ", " : index === BROWSE_LINKS.length - 2 ? " or " : ". "}
                    </span>
                  ))}
                  Still stuck?{" "}
                  <Link href="/contact" prefetch={false} onClick={() => onOpenChange(false)} className={LINK_CLASS}>
                    Ask us
                  </Link>
                  .
                </p>
              </div>
            ) : null}

            <div className="flex min-h-10 items-center justify-between gap-3 border-t px-4 py-2 text-xs text-muted-foreground">
              <p role="status" className="min-w-0">
                {announcement}
              </p>
              {/* For sighted keyboard users; the dialog's description says the same to screen readers. */}
              <p className="hidden shrink-0 items-center gap-3 sm:flex" aria-hidden="true">
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-input bg-muted px-1.5 py-0.5 font-sans">↑</kbd>
                  <kbd className="rounded border border-input bg-muted px-1.5 py-0.5 font-sans">↓</kbd>
                  move
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-input bg-muted px-1.5 py-0.5 font-sans">Enter</kbd>
                  open
                </span>
                <span className="flex items-center gap-1">
                  <kbd className="rounded border border-input bg-muted px-1.5 py-0.5 font-sans">Esc</kbd>
                  close
                </span>
              </p>
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}
