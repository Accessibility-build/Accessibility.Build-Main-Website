// Opening the site search from anywhere on a page.
//
// The dialog lives in the header (components/header.tsx), which listens for this event. A
// button elsewhere, such as the one on the 404 page, calls openSiteSearch with itself as the
// trigger, so focus comes back to that button when search closes.

export const SEARCH_OPEN_EVENT = "site-search:open"

export interface SearchOpenDetail {
  /** The control that opened search. Focus returns here on close. */
  trigger?: HTMLElement | null
}

/**
 * Asks the header to open search. Returns false when nothing was listening (a layout without
 * the site header), so the caller can open a dialog of its own.
 */
export function openSiteSearch(trigger?: HTMLElement | null): boolean {
  const event = new CustomEvent<SearchOpenDetail>(SEARCH_OPEN_EVENT, { detail: { trigger }, cancelable: true })
  // A listener that takes the request calls preventDefault, which makes dispatchEvent return false.
  return !window.dispatchEvent(event)
}
