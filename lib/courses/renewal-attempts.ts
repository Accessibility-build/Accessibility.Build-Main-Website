/** One thing that changed how many attempts at the update exam a learner has. */
export interface RenewalEvent {
  at: string
  kind: "granted" | "used" | "refunded"
  /** The order it belongs to; attempts granted by support have none. */
  order?: string
  attempts?: number
  /** Set on a used attempt that marked the certificate. One payment gives one mark, so it ends the rest of that payment. */
  passed?: boolean
}

/**
 * What is left of every payment. The oldest attempts are used first, so refunding a payment that was used up takes
 * nothing away from one made later, and refunding the same order twice takes nothing more.
 */
function remaining(events: RenewalEvent[]) {
  const grants: Array<{ order?: string; left: number }> = []
  /** Used before its own purchase was written down, because the two clocks differ a little: taken from the next one. */
  const owed: boolean[] = []
  for (const event of [...events].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (event.kind === "granted") {
      const grant = { order: event.order, left: event.attempts ?? 0 }
      while (owed.length && grant.left > 0) grant.left = owed.shift() ? 0 : grant.left - 1
      grants.push(grant)
    }
    else if (event.kind === "refunded") { for (const grant of grants) if (grant.order === event.order) grant.left = 0 }
    else {
      const oldest = grants.find((grant) => grant.left > 0)
      if (oldest) oldest.left = event.passed ? 0 : oldest.left - 1
      else owed.push(Boolean(event.passed))
    }
  }
  return grants
}

const sum = (grants: Array<{ left: number }>) => grants.reduce((total, grant) => total + grant.left, 0)

/** How many attempts of one order are still unused. */
export function unusedAttempts(events: RenewalEvent[], order: string) {
  return sum(remaining(events).filter((grant) => grant.order === order))
}

/**
 * How many of the `left` attempts stay after a pass, given the events with that attempt marked as passed. Only the
 * payment it came from ends: a second payment keeps its attempts, for the next mark. Attempts whose origin is
 * not on record end too.
 */
export function attemptsAfterPass(events: RenewalEvent[], left: number) {
  return Math.min(left, sum(remaining(events)))
}
