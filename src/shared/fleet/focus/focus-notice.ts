// Forca fork: the system notice when a focus session's time ends while Forca is in the background
// (fleet/plans/focus-tools.md). Every window asks; main shows it once per session.
import { isStoredRecord } from './focus-session'

export const FLEET_FOCUS_CHANNELS = {
  notifyEnded: 'fleet:focus:notify-ended',
  /** The sites blocked right now; main stops their pages from loading. */
  setBlockedSites: 'fleet:focus:set-blocked-sites'
} as const

export type FocusEndedNotice = {
  /** One notice per key: the session id and the phase that began. */
  key: string
  title: string
  body: string
}

export type FleetFocusApi = {
  /** True when main showed it; false when Forca is in front, it was shown already, or notices are unsupported. */
  notifyEnded: (notice: FocusEndedNotice) => Promise<boolean>
  setBlockedSites: (sites: readonly string[]) => Promise<void>
}

/** A late timer (a sleeping Mac) should not announce a break that ended long ago. */
export const FOCUS_NOTICE_LATE_MS = 2 * 60_000

export function parseFocusEndedNotice(value: unknown): FocusEndedNotice | null {
  if (!isStoredRecord(value)) {
    return null
  }
  const { key, title, body } = value
  if (typeof key !== 'string' || typeof title !== 'string' || typeof body !== 'string') {
    return null
  }
  return { key: key.slice(0, 200), title: title.slice(0, 200), body: body.slice(0, 500) }
}
