// Forca fork: what the Focus page shows over time (fleet/plans/focus-tools.md, step 4): finished
// sessions, seconds per site per day, and tabs parked at a session's start. Kept on this Mac, in
// localStorage, one entry per session, day and parked tab so windows saving at once keep each other's.
import { create } from 'zustand'
import {
  FOCUS_KEEP_DAYS,
  focusLogEntryFor,
  lastFocusDays,
  parseFocusLogEntry,
  type FocusLogEntry
} from '../../../../shared/fleet/focus/focus-log'
import { focusDayKey } from '../../../../shared/fleet/focus/focus-sites'
import { isStoredRecord, type FocusSession } from '../../../../shared/fleet/focus/focus-session'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.focusLog.v1'

export type ParkedTab = { id: string; worktreeId: string; url: string; title: string; at: number }

type Saved = {
  sessions: Record<string, FocusLogEntry>
  /** Day ("2026-12-17") -> site -> seconds shown in the window in front. */
  siteTime: Record<string, Record<string, number>>
  parked: Record<string, ParkedTab>
  /** Counting time on sites; on unless turned off on the Time tab. */
  countTime: boolean
}

function parseSaved(value: unknown): Saved {
  const raw = isStoredRecord(value) ? value : {}
  const sessions: Record<string, FocusLogEntry> = {}
  for (const [id, entry] of Object.entries(isStoredRecord(raw.sessions) ? raw.sessions : {})) {
    const parsed = parseFocusLogEntry(entry)
    if (parsed && parsed.id === id) {
      sessions[id] = parsed
    }
  }
  const siteTime: Record<string, Record<string, number>> = {}
  for (const [day, sites] of Object.entries(isStoredRecord(raw.siteTime) ? raw.siteTime : {})) {
    const out: Record<string, number> = {}
    for (const [site, seconds] of Object.entries(isStoredRecord(sites) ? sites : {})) {
      if (typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0) {
        out[site] = seconds
      }
    }
    siteTime[day] = out
  }
  const parked: Record<string, ParkedTab> = {}
  for (const [id, tab] of Object.entries(isStoredRecord(raw.parked) ? raw.parked : {})) {
    if (
      isStoredRecord(tab) &&
      tab.id === id &&
      typeof tab.worktreeId === 'string' &&
      typeof tab.url === 'string' &&
      typeof tab.title === 'string' &&
      typeof tab.at === 'number'
    ) {
      parked[id] = { id, worktreeId: tab.worktreeId, url: tab.url, title: tab.title, at: tab.at }
    }
  }
  return { sessions, siteTime, parked, countTime: raw.countTime !== false }
}

type FocusLogState = Saved & {
  /** Keeps a session that ends or moves on now (too short ones are dropped). */
  logSession: (session: FocusSession, now: number) => void
  addSiteTime: (sites: readonly string[], seconds: number, now: number) => void
  park: (tabs: readonly ParkedTab[]) => void
  unpark: (ids: readonly string[]) => void
  setCountTime: (on: boolean) => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) =>
    path.length === 0 ||
    (path.length === 1 && ['sessions', 'siteTime', 'parked'].includes(path[0] ?? '')) ||
    (path.length === 2 && path[0] === 'siteTime')
})

function keepRecentDays<T>(byDay: Record<string, T>, now: number): Record<string, T> {
  const oldest = lastFocusDays(now, FOCUS_KEEP_DAYS)[0] ?? ''
  return Object.fromEntries(Object.entries(byDay).filter(([day]) => day >= oldest))
}

function keepRecentSessions(
  sessions: Record<string, FocusLogEntry>,
  now: number
): Record<string, FocusLogEntry> {
  const oldest = now - FOCUS_KEEP_DAYS * 24 * 3_600_000
  return Object.fromEntries(
    Object.entries(sessions).filter(([, entry]) => entry.startedAt >= oldest)
  )
}

export const useFocusLog = create<FocusLogState>((set, get) => ({
  ...shared.load(),
  logSession: (session, now) => {
    const entry = focusLogEntryFor(session, now)
    if (!entry) {
      return
    }
    set({ sessions: keepRecentSessions({ ...get().sessions, [entry.id]: entry }, now) })
    shared.save()
  },
  addSiteTime: (sites, seconds, now) => {
    if (!get().countTime || sites.length === 0 || seconds <= 0) {
      return
    }
    const day = focusDayKey(now)
    const today = { ...get().siteTime[day] }
    for (const site of sites) {
      today[site] = (today[site] ?? 0) + seconds
    }
    set({ siteTime: keepRecentDays({ ...get().siteTime, [day]: today }, now) })
    shared.save()
  },
  park: (tabs) => {
    set({ parked: { ...get().parked, ...Object.fromEntries(tabs.map((tab) => [tab.id, tab])) } })
    shared.save()
  },
  unpark: (ids) => {
    const parked = { ...get().parked }
    for (const id of ids) {
      delete parked[id]
    }
    set({ parked })
    shared.save()
  },
  setCountTime: (countTime) => {
    set({ countTime })
    shared.save()
  }
}))

shared.connect(
  () => {
    const { sessions, siteTime, parked, countTime } = useFocusLog.getState()
    return { sessions, siteTime, parked, countTime }
  },
  (value) => useFocusLog.setState(value)
)
