"use client"

import { useSyncExternalStore } from "react"

const never = () => () => {}

/** A date in the reader's own time zone. The server does not know it, so until the page is running it shows UTC. */
export function When({ at, day }: { at: string; /** The date alone. */ day?: boolean }) {
  const running = useSyncExternalStore(never, () => true, () => false)
  const text = new Date(at).toLocaleString("en-GB", { dateStyle: "medium", ...(day ? {} : { timeStyle: "short" as const }), ...(running ? {} : { timeZone: "UTC" }) })
  return <time dateTime={at}>{text}</time>
}
