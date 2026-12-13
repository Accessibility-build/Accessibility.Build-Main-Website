// Saved and recently used tools, kept in this browser's localStorage.
//
// One copy of the storage code for the tools hub (app/tools/ToolsClientPage.tsx) and the bar on
// every tool page (components/tools/tool-suite-bar.tsx). Both listen with
// subscribeToToolPreferences so a change made in one shows in the other, in this tab and in
// other open tabs. Browser only: call these from effects and event handlers, never during render.

export const TOOL_FAVORITES_KEY = "accessibility-build-tool-favorites"
export const TOOL_RECENTS_KEY = "accessibility-build-tool-recents"
/** Fired on window after the saved list changes in this tab. */
export const TOOL_PREFERENCES_EVENT = "tool-preferences-change"

const MAX_RECENT_TOOLS = 6

function readStoredList(key: string): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(key) || "[]")
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []
  } catch {
    return []
  }
}

function writeStoredList(key: string, list: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Storage can be full or blocked (private browsing). The list still works for this page view.
  }
}

export function readFavoriteTools(): string[] {
  return readStoredList(TOOL_FAVORITES_KEY)
}

export function readRecentTools(): string[] {
  return readStoredList(TOOL_RECENTS_KEY)
}

/** Saves the tool, or removes it if it is already saved. Returns the new list. */
export function toggleFavoriteTool(slug: string): { favorites: string[]; saved: boolean } {
  const current = readFavoriteTools()
  const saved = !current.includes(slug)
  const favorites = saved ? [...current, slug] : current.filter((item) => item !== slug)
  writeStoredList(TOOL_FAVORITES_KEY, favorites)
  window.dispatchEvent(new Event(TOOL_PREFERENCES_EVENT))
  return { favorites, saved }
}

/** Moves the tool to the front of the recently used list. */
export function recordRecentTool(slug: string): string[] {
  const recents = [slug, ...readRecentTools().filter((item) => item !== slug)].slice(0, MAX_RECENT_TOOLS)
  writeStoredList(TOOL_RECENTS_KEY, recents)
  return recents
}

/**
 * Calls `listener` once on the next frame (so the first read happens after hydration) and again
 * whenever the lists change in this tab or another one. Returns the cleanup function.
 */
export function subscribeToToolPreferences(listener: () => void): () => void {
  const frame = window.requestAnimationFrame(listener)
  window.addEventListener("storage", listener)
  window.addEventListener(TOOL_PREFERENCES_EVENT, listener)
  return () => {
    window.cancelAnimationFrame(frame)
    window.removeEventListener("storage", listener)
    window.removeEventListener(TOOL_PREFERENCES_EVENT, listener)
  }
}
