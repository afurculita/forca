// Forca fork: times given to Local tasks by hand or from an import file (created, done, comment).

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/
const DATE_TIME =
  /^(\d{4})-(\d{2})-(\d{2})[T ]\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:?\d{2})?$/i
const ZONE = /(Z|[+-]\d{2}:?\d{2})$/i

/** Date rolls 2025-02-30 over to March; this says whether the day really exists. */
function realDay(year: string, month: string, day: string): boolean {
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
  return date.getUTCMonth() === Number(month) - 1 && date.getUTCDate() === Number(day)
}

/**
 * A day (`2025-03-14`, read as midnight UTC) or an ISO date and time, as a full ISO time in UTC.
 * A time with no zone is read as UTC too, so the result never depends on this machine's zone.
 * Null when the text is not one of those or not a real date.
 */
export function parseTaskTime(value: string): string | null {
  const text = value.trim()
  const parts = DAY.exec(text) ?? DATE_TIME.exec(text)
  if (!parts || !realDay(parts[1], parts[2], parts[3])) {
    return null
  }
  const iso = text.replace(' ', 'T')
  const time = new Date(DAY.test(text) || ZONE.test(iso) ? iso : `${iso}Z`)
  return Number.isNaN(time.getTime()) ? null : time.toISOString()
}

/** The later of two ISO times. */
export function laterTime(a: string, b: string): string {
  return a >= b ? a : b
}
