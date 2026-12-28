import type { ComponentProps } from "react"

/**
 * A button that can be unavailable for a moment without dropping keyboard focus. A native `disabled` on the
 * button someone just pressed sends their focus to the page body, the fault lesson 14 of the design course
 * describes, so this one stays focusable, says it is unavailable and ignores presses. A form should also
 * ignore a submit while it is `off`, because Enter in a field submits it too.
 */
export function SteadyButton({ off, onClick, type = "button", ...props }: Omit<ComponentProps<"button">, "disabled"> & { off: boolean }) {
  return <button {...props} type={type} aria-disabled={off || undefined} onClick={off ? (event) => event.preventDefault() : onClick} />
}
