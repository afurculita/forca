// Small time parsers shared by the transcript formats.

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
]

/** "1:02:03", "2:03" or "00:02:03.500" / "00:02:03,500" to ms. Null when it is not a time. */
export function parseClockToMs(text: string): number | null {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/.exec(text.trim())
  if (!match) {
    return null
  }
  const [, h, m, s, frac] = match
  const ms = frac ? Number(frac.padEnd(3, '0')) : 0
  return ((Number(h ?? 0) * 60 + Number(m)) * 60 + Number(s)) * 1000 + ms
}

/** "1h 17m 38s", "37m 34s" or "45s" to ms. */
export function parseDurationToMs(text: string): number | null {
  const match = /^\s*(?:(\d+)h)?\s*(?:(\d+)m)?\s*(?:(\d+)s)?\s*$/.exec(text)
  if (!match || (!match[1] && !match[2] && !match[3])) {
    return null
  }
  return ((Number(match[1] ?? 0) * 60 + Number(match[2] ?? 0)) * 60 + Number(match[3] ?? 0)) * 1000
}

/** "December 15, 2026 7:04:36 PM" (local time) to an ISO string. */
export function parseLongLocalDate(text: string): string | null {
  const match =
    /^\s*([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\s*$/i.exec(
      text
    )
  if (!match) {
    return null
  }
  const month = MONTHS.indexOf(match[1].toLowerCase())
  if (month === -1) {
    return null
  }
  let hour = Number(match[4])
  const meridiem = match[7]?.toUpperCase()
  if (meridiem === 'PM' && hour < 12) {
    hour += 12
  } else if (meridiem === 'AM' && hour === 12) {
    hour = 0
  }
  const date = new Date(
    Number(match[3]),
    month,
    Number(match[2]),
    hour,
    Number(match[5]),
    Number(match[6] ?? 0)
  )
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}
