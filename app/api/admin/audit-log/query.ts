/**
 * Date filters for the audit log. Pure, so scripts/admin/test-admin-users.mts tests it directly.
 *
 * The table stores UTC, and the screen and the CSV show UTC, so a day here is a UTC day.
 */

const DAY_MS = 24 * 60 * 60 * 1000

/** A calendar day written YYYY-MM-DD, as the start of that UTC day. Null when it is not a real date. */
export function parseAuditDay(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const day = new Date(`${value}T00:00:00.000Z`)
  // 2026-02-30 parses as 2 March; reading it back catches that.
  return Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value ? null : day
}

export type AuditDateRange =
  | { ok: true; from?: Date; before?: Date }
  | { ok: false; error: string }

/**
 * "from" and "to" are whole days and both are included, so the cut-off is the start of the day
 * after "to". Either can be left out.
 */
export function auditDateRange(fromParam: string | null, toParam: string | null): AuditDateRange {
  const from = parseAuditDay(fromParam)
  const to = parseAuditDay(toParam)

  if ((fromParam && !from) || (toParam && !to)) {
    return { ok: false, error: 'Dates must be real dates written as YYYY-MM-DD' }
  }
  if (from && to && from > to) {
    return { ok: false, error: 'The start date is after the end date' }
  }

  return {
    ok: true,
    from: from ?? undefined,
    before: to ? new Date(to.getTime() + DAY_MS) : undefined,
  }
}
