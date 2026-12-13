"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { usePathname } from "next/navigation"
import { Loader2, MessageCircle } from "lucide-react"
import { toast } from "sonner"
import { capture } from "@/lib/analytics/capture"
import { isFocusedWorkspacePath } from "@/lib/site-layout"
import { ASSISTANT_NAME, ASSISTANT_OPEN_EVENT, HIDDEN_ROUTE_PREFIXES, matchesPrefix } from "@/lib/assistant/config"
import { readStored, track, type Announcement } from "./curb-session"

// Curb on every page: the floating "Ask Curb" button, the status region and the focus handling
// around opening and closing. The panel itself (the conversation, the markdown renderer and the
// contact form, about 50 KB of source) is fetched the first time a visitor opens Curb, because
// very few visits ever do.
const loadPanel = () => import("./curb-assistant")
const CurbPanel = dynamic(() => import("./curb-assistant").then((module) => module.CurbPanel), { ssr: false })

/**
 * True once a visitor has opened Curb in this page session. The launcher is unmounted in the
 * course and account workspaces; when it comes back it renders the panel straight away (closed),
 * so the chat, the announcements and a half-filled contact form behave as they did before the
 * panel was loaded on demand.
 */
let panelLoaded = false

function preloadPanel() {
  void loadPanel().catch(() => undefined)
}

export function CurbLauncher() {
  const pathname = usePathname() ?? "/"
  const [open, setOpen] = useState(false)
  // Whether the panel is rendered at all. Once it is, it stays (hidden while closed).
  const [panelWanted, setPanelWanted] = useState(panelLoaded)
  // Whether the panel has reached the page. Until then the launcher stays put and keeps focus.
  const [panelReady, setPanelReady] = useState(false)
  // Read from the stored chat on first open; the "opened" event needs it before the panel loads.
  const [conversationId, setConversationId] = useState("")
  const [announcement, setAnnouncement] = useState<Announcement>({ body: "" })

  const panelId = useId()
  const launcherRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)
  const returnFocusRef = useRef(false)

  const hidden = matchesPrefix(pathname, HIDDEN_ROUTE_PREFIXES) || isFocusedWorkspacePath(pathname)
  // Asked for, but the panel's code is still on its way.
  const loading = open && !panelReady

  const requestOpen = useCallback(
    (from: "launcher" | "event") => {
      if (hidden || open) return
      // Whatever had focus when Curb was asked for gets focus back when it closes: the "Ask Curb"
      // skip link at the top of the page, not the launcher at the very end of it.
      const active = document.activeElement
      openerRef.current = from === "event" && active instanceof HTMLElement && active !== document.body ? active : null

      let id = conversationId
      if (!id) {
        id = readStored().conversationId
        setConversationId(id)
      }
      setOpen(true)
      if (from === "launcher") {
        capture("assistant_opened", { path: pathname })
        track({ type: "opened", conversationId: id, path: pathname })
      } else {
        track({ type: "opened", conversationId: id, path: window.location.pathname, detail: "skip link" })
      }

      if (panelWanted) return
      loadPanel().then(
        () => {
          panelLoaded = true
          setPanelWanted(true)
        },
        () => {
          // Offline or a dropped connection. Stay closed so the same button tries again.
          setOpen(false)
          toast.error(`${ASSISTANT_NAME} could not load. Check your connection and try again.`)
        },
      )
    },
    [hidden, open, conversationId, pathname, panelWanted],
  )

  // The "Ask Curb" skip link at the top of every page opens the panel without tabbing through
  // the whole page to the floating button.
  useEffect(() => {
    const onOpen = () => requestOpen("event")
    window.addEventListener(ASSISTANT_OPEN_EVENT, onOpen)
    return () => window.removeEventListener(ASSISTANT_OPEN_EVENT, onOpen)
  }, [requestOpen])

  // While the panel loads: say so if it is slow (a fast load moves focus into the panel, which
  // says enough), and let Escape call it off.
  useEffect(() => {
    if (!loading) return
    const slow = window.setTimeout(() => setAnnouncement({ body: `Opening ${ASSISTANT_NAME}.` }), 800)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !event.isComposing) setOpen(false)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => {
      window.clearTimeout(slow)
      document.removeEventListener("keydown", onKeyDown)
    }
  }, [loading])

  const close = useCallback((restoreFocus: boolean) => {
    returnFocusRef.current = restoreFocus
    setOpen(false)
  }, [])

  const panelIsReady = useCallback(() => setPanelReady(true), [])

  // When the panel closes from inside (its Close button, or Escape with focus in it), focus goes
  // back to the control that opened it, or to the launcher if that control has left the page.
  useEffect(() => {
    if (open) return
    const opener = openerRef.current
    openerRef.current = null
    if (!returnFocusRef.current) return
    returnFocusRef.current = false
    requestAnimationFrame(() => (opener?.isConnected ? opener : launcherRef.current)?.focus())
  }, [open])

  if (hidden && !panelWanted) return null

  const offset = "var(--consent-banner-height, 0px)"

  return (
    <div data-assistant="" hidden={hidden || undefined}>
      {!hidden && (
        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {announcement.prefix ? `${announcement.prefix} ` : ""}
          <span lang={announcement.lang}>{announcement.body}</span>
        </div>
      )}

      {!hidden && !(open && panelReady) && (
        <button
          ref={launcherRef}
          type="button"
          data-curb-launcher=""
          data-floating-control=""
          aria-expanded={false}
          aria-controls={panelReady ? panelId : undefined}
          aria-busy={loading || undefined}
          onClick={() => requestOpen("launcher")}
          onPointerEnter={preloadPanel}
          onFocus={preloadPanel}
          style={{ bottom: `calc(1rem + ${offset})` }}
          className="fixed right-4 z-40 inline-flex min-h-11 items-center gap-2 rounded-full border border-transparent bg-primary px-3 py-2.5 text-sm font-semibold sm:px-4 text-primary-foreground shadow-lg shadow-primary/25 transition-colors hover:bg-blue-700 dark:hover:bg-blue-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {loading ? (
            <Loader2 aria-hidden="true" className="h-5 w-5 motion-safe:animate-spin sm:h-4 sm:w-4" />
          ) : (
            <MessageCircle aria-hidden="true" className="h-5 w-5 sm:h-4 sm:w-4" />
          )}
          <span className="sr-only sm:not-sr-only">Ask {ASSISTANT_NAME}</span>
        </button>
      )}

      {panelWanted && (
        <CurbPanel
          panelId={panelId}
          open={open}
          hidden={hidden}
          conversationId={conversationId}
          onNewConversation={setConversationId}
          onClose={close}
          onReady={panelIsReady}
          announce={setAnnouncement}
        />
      )}
    </div>
  )
}
