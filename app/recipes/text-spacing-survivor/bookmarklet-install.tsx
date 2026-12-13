"use client"

import { useEffect, useId, useRef, useState } from "react"
import { ArrowUp, Bookmark, Check, Copy, GripVertical, MousePointerClick } from "lucide-react"
import { cn } from "@/lib/utils"
import { BOOKMARKLET_HREF } from "./bookmarklet"

/**
 * The draggable bookmarklet plus a keyboard and touch route (copy, then edit a bookmark), since
 * dragging is not an option for everyone.
 */
export function BookmarkletInstall() {
  const linkRef = useRef<HTMLAnchorElement>(null)
  const [copied, setCopied] = useState(false)
  const [dragging, setDragging] = useState(false)
  const howId = useId()

  // React refuses to render javascript: URLs, so the bookmark address is set once the page has loaded.
  useEffect(() => {
    linkRef.current?.setAttribute("href", BOOKMARKLET_HREF)
  }, [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BOOKMARKLET_HREF)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="min-w-0 self-start rounded-3xl border-2 border-stone-900 bg-[#f5f0e6] p-5 sm:p-6 dark:border-stone-500 dark:bg-stone-900">
        {/* A drawing of a browser, so it is plain where the button goes. Decorative: the steps say the same in words. */}
        <div aria-hidden="true" className="overflow-hidden rounded-2xl border-2 border-stone-900 bg-white dark:border-stone-500 dark:bg-stone-950">
          <div className="flex items-center gap-2 border-b border-stone-300 px-3 py-2 dark:border-stone-700">
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
            <span className="h-2.5 w-2.5 rounded-full bg-stone-300 dark:bg-stone-600" />
            <span className="ml-2 flex-1 truncate rounded-full bg-stone-100 px-3 py-1 font-mono text-xs text-stone-600 dark:bg-stone-800 dark:text-stone-400">
              any-website.com
            </span>
          </div>
          <div className="flex items-center gap-2 bg-stone-50 px-3 py-2 dark:bg-stone-900">
            <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">Bookmarks bar</span>
            <span className="rounded-md bg-white px-2 py-0.5 text-xs text-stone-700 ring-1 ring-stone-200 dark:bg-stone-800 dark:text-stone-300 dark:ring-stone-700">Mail</span>
            <span
              className={cn(
                "ml-auto inline-flex items-center gap-1.5 rounded-md border-2 border-dashed px-2.5 py-1 text-xs font-bold",
                dragging
                  ? "border-[#9d174d] bg-pink-50 text-[#9d174d] dark:border-pink-300 dark:bg-pink-950 dark:text-pink-200"
                  : "border-stone-400 text-stone-600 dark:border-stone-500 dark:text-stone-300",
              )}
            >
              <Bookmark className="h-3.5 w-3.5" />
              {dragging ? "Let go here" : "Drop it here"}
            </span>
          </div>
          {/* A hint of a web page under the bar. */}
          <div className="space-y-2 px-4 py-4">
            <span className="block h-3 w-1/2 rounded bg-stone-200 dark:bg-stone-800" />
            <span className="block h-2 w-11/12 rounded bg-stone-100 dark:bg-stone-800/60" />
            <span className="block h-2 w-4/5 rounded bg-stone-100 dark:bg-stone-800/60" />
          </div>
        </div>

        {/* The arrow from the button up to the bar. */}
        <div aria-hidden="true" className="flex justify-end pr-10 pt-1 text-[#9d174d] dark:text-pink-300">
          <div className="flex flex-col items-center">
            <ArrowUp className="h-8 w-8" strokeWidth={2.5} />
            <span className="font-mono text-xs font-bold uppercase tracking-widest">Drag up</span>
          </div>
        </div>

        <div className="mt-1 flex justify-end">
          <div className="relative">
            <span aria-hidden="true" className="absolute -top-3 left-4 rounded-full bg-stone-900 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white dark:bg-white dark:text-stone-900">
              Drag me
            </span>
            <a
              ref={linkRef}
              href="#text-spacing-bookmarklet"
              aria-describedby={howId}
              onClick={(e) => {
                // Before the page has loaded, the link is only a placeholder.
                if (e.currentTarget.getAttribute("href")?.startsWith("#")) e.preventDefault()
              }}
              onDragStart={() => setDragging(true)}
              onDragEnd={() => setDragging(false)}
              className="inline-flex min-h-14 cursor-grab items-center gap-2 rounded-2xl border-2 border-stone-900 bg-[#9d174d] py-2 pl-2 pr-6 text-xl font-black text-white no-underline shadow-[5px_5px_0_#1c1917] transition-transform hover:-translate-y-0.5 active:cursor-grabbing dark:border-white dark:shadow-[5px_5px_0_#fafaf9] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <GripVertical aria-hidden="true" className="h-6 w-6 opacity-80" />
              <Bookmark aria-hidden="true" className="h-5 w-5" />
              Text spacing
            </a>
          </div>
        </div>

        <ol id={howId} className="mt-6 space-y-2 text-stone-800 dark:text-stone-200">
          <li className="flex gap-3">
            <GripVertical aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none text-[#9d174d] dark:text-pink-300" />
            <span>
              <strong>Drag</strong>{" "}the pink Text spacing button up into your browser&apos;s bookmarks bar and let go.
            </span>
          </li>
          <li className="flex gap-3">
            <MousePointerClick aria-hidden="true" className="mt-0.5 h-5 w-5 flex-none text-[#9d174d] dark:text-pink-300" />
            <span>
              <strong>Click</strong>{" "}the new bookmark on any page to apply WCAG&apos;s spacing, and again to turn it off. Click the button
              here to try it on this page.
            </span>
          </li>
        </ol>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t-2 border-dashed border-stone-300 pt-5 dark:border-stone-700">
          <span className="text-sm text-stone-700 dark:text-stone-300">Can&apos;t drag?</span>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-stone-900 bg-white px-4 font-bold text-stone-900 hover:bg-stone-100 dark:border-stone-400 dark:bg-stone-950 dark:text-white dark:hover:bg-stone-800"
          >
            {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
            {copied ? "Copied" : "Copy the bookmarklet"}
          </button>
          <p role="status" className="text-sm text-stone-700 dark:text-stone-300">
            {copied ? "Copied. Now paste it as a bookmark's address." : ""}
          </p>
        </div>
      </div>

      <div className="min-w-0 space-y-6">
        <div>
          <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">On a computer</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-6 text-stone-800 marker:font-mono marker:font-bold dark:text-stone-200">
            <li>
              Show the bookmarks bar: <kbd className={kbd}>Ctrl</kbd> + <kbd className={kbd}>Shift</kbd> + <kbd className={kbd}>B</kbd>, or{" "}
              <kbd className={kbd}>⌘</kbd> + <kbd className={kbd}>Shift</kbd> + <kbd className={kbd}>B</kbd> on a Mac.
            </li>
            <li>Drag the Text spacing button onto the bar.</li>
            <li>Open any page and click the bookmark. Click it again to switch back.</li>
          </ol>
        </div>
        <div>
          <h3 className="font-mono text-sm font-bold uppercase tracking-widest text-stone-600 dark:text-stone-400">Without dragging, or on a phone</h3>
          <ol className="mt-3 list-decimal space-y-2 pl-6 text-stone-800 marker:font-mono marker:font-bold dark:text-stone-200">
            <li>Press Copy the bookmarklet.</li>
            <li>Bookmark this page, then edit the bookmark.</li>
            <li>Name it Text spacing and replace its address with what you copied.</li>
            <li>
              To use it, open your bookmarks on the page you want to test. In Chrome on Android, type <span className="font-semibold">Text spacing</span> in
              the address bar and choose the bookmark.
            </li>
          </ol>
        </div>
        <div className="rounded-2xl border border-stone-300 p-5 text-stone-700 dark:border-stone-700 dark:text-stone-300">
          <h3 className="font-bold text-stone-900 dark:text-white">What it does, and does not</h3>
          <ul className={cn("mt-3 list-disc space-y-2 pl-5")}>
            <li>Applies the four values together and changes nothing else, as WCAG&apos;s test requires.</li>
            <li>Reaches open shadow DOM and same-origin iframes, and works on sites with a strict content security policy.</li>
            <li>Cannot reach iframes from other sites. Inside closed shadow roots it only changes text that inherits its spacing, so paragraph spacing and the component&apos;s own styles stay as they are. Components that appear after you click need another click.</li>
            <li>Runs only in your browser and sends nothing anywhere.</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

const kbd = "rounded border border-stone-400 bg-white px-1.5 py-0.5 font-mono text-xs text-stone-900 dark:border-stone-600 dark:bg-stone-800 dark:text-white"
