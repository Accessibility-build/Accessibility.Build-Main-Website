// When a learner should hear from the course after buying it. Pure functions; lib/courses/reminders.ts
// reads the rows, records each reminder in the row's history and sends the email.

type History = Array<{ action?: string; detail?: string }>

const DAY = 24 * 60 * 60 * 1000

/** The "you can take the exam again" notice, once per round, for a wait that ended in the last two weeks. */
export function dueRetakeNotice(status: { round: number; passedAt: Date | string | null; cooldownUntil: Date | string | null; history: unknown }, now = new Date()) {
  if (status.passedAt || !status.cooldownUntil) return null
  const since = (now.getTime() - new Date(status.cooldownUntil).getTime()) / DAY
  if (since < 0 || since > 14) return null
  const key = `retake after round ${status.round}`
  return sent(status.history, key) ? null : { key }
}

function sent(history: unknown, key: string) {
  return Array.isArray(history) && (history as History).some((h) => h?.action === "notified" && h.detail === key)
}
