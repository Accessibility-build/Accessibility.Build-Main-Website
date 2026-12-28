/**
 * Calls `measure` now and again whenever anything inside `root` changes size or finishes changing style.
 * Measuring once after a render is not enough: the site's reduced motion rule gives every element a 0.01 ms
 * transition, so for people who use that setting the first measurement still reads the old layout.
 */
export function watchLayout(root: HTMLElement, measure: () => void) {
  measure()
  const observer = new ResizeObserver(measure)
  observer.observe(root)
  for (const element of root.querySelectorAll("*")) observer.observe(element)
  root.addEventListener("transitionend", measure)
  return () => {
    observer.disconnect()
    root.removeEventListener("transitionend", measure)
  }
}
