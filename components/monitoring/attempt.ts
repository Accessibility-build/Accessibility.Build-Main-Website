import type { MonitorReply } from "@/lib/monitoring/view"

const OFFLINE = { ok: false as const, error: "We could not reach the server. Check your connection and try again." }

/** Runs a server action, turning a dropped connection into a message instead of an error page. */
export const attempt = <T,>(action: Promise<MonitorReply<T>>): Promise<MonitorReply<T>> => action.catch(() => OFFLINE)
