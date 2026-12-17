// Forca fork: the focus session and the agent notices it holds (fleet/plans/focus-tools.md). Kept
// in localStorage, one entry per held notice, so every window shows the same session and windows
// holding notices at once keep each other's.
import { create } from 'zustand'
import {
  FOCUS_MOOD_PRESETS,
  FOCUS_MOODS,
  isFocusMood,
  isFocusSound,
  isStoredRecord,
  newFocusSession,
  parseFocusHeldNotice,
  parseFocusSession,
  type FocusHeldNotice,
  type FocusMood,
  type FocusSession,
  type FocusSound
} from '../../../../shared/fleet/focus/focus-session'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { useFocusLog } from './focus-log-store'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

const STORAGE_KEY = 'forca.focus.v1'
/** A long session with busy agents should not grow the stored value without end. */
const MAX_HELD = 50

type Saved = {
  session: FocusSession | null
  /** Notice id (the agent's pane key when it has one) -> the notice. */
  held: Record<string, FocusHeldNotice>
  /** What the start panel offers next time. */
  lastMood: FocusMood
  lastMinutes: number
  /** The sound each mood last played (step 5); off until picked. */
  soundByMood: Partial<Record<FocusMood, FocusSound>>
  /** 0 to 1. */
  volume: number
}

export const FOCUS_DEFAULT_VOLUME = 0.5

function parseSaved(value: unknown): Saved {
  const raw = isStoredRecord(value) ? value : {}
  const held: Record<string, FocusHeldNotice> = {}
  if (isStoredRecord(raw.held)) {
    for (const [key, entry] of Object.entries(raw.held)) {
      const notice = parseFocusHeldNotice(entry)
      if (notice) {
        held[key] = notice
      }
    }
  }
  const lastMood = isFocusMood(raw.lastMood) ? raw.lastMood : 'deep'
  const soundByMood: Partial<Record<FocusMood, FocusSound>> = {}
  const sounds = isStoredRecord(raw.soundByMood) ? raw.soundByMood : {}
  for (const mood of FOCUS_MOODS) {
    const sound = sounds[mood]
    if (isFocusSound(sound)) {
      soundByMood[mood] = sound
    }
  }
  const volume =
    typeof raw.volume === 'number' && raw.volume >= 0 && raw.volume <= 1
      ? raw.volume
      : FOCUS_DEFAULT_VOLUME
  return {
    soundByMood,
    volume,
    session: parseFocusSession(raw.session),
    held,
    lastMood,
    lastMinutes:
      typeof raw.lastMinutes === 'number' ? raw.lastMinutes : FOCUS_MOOD_PRESETS[lastMood].minutes
  }
}

export type FocusStartInput = {
  mood: FocusMood
  minutes: number
  task: string
  quietAgents: boolean
  blockSites: boolean
  locked: boolean
  /** Off when not given. */
  sound?: FocusSound
}

export type FocusPopoverView = 'main' | 'sites' | 'calm'
export type FocusPageTab = 'now' | 'rules' | 'time'

type FocusState = Saved & {
  /** This window's Focus popover, and which of its pages shows. */
  popoverOpen: boolean
  popoverView: FocusPopoverView
  /** The Focus page, open on this tab; null when closed. */
  pageTab: FocusPageTab | null
  /** This window closed the break card; the pill still shows the break. */
  cardHiddenFor: string | null
  /** Opens or closes the popover; closing goes back to its main page. */
  setPopoverOpen: (open: boolean) => void
  setPopoverView: (view: FocusPopoverView) => void
  start: (input: FocusStartInput) => void
  /** Another session like the one that just ended. */
  startNext: () => void
  end: () => void
  setQuietAgents: (quiet: boolean) => void
  /** Changes the running session's sound, and remembers it for the mood. */
  setSound: (sound: FocusSound) => void
  setVolume: (volume: number) => void
  hold: (notice: FocusHeldNotice) => void
  hideCard: () => void
}

const shared = createSharedLocalJson({
  key: STORAGE_KEY,
  parse: parseSaved,
  split: (path) => path.length === 0 || (path.length === 1 && path[0] === 'held')
})

export const useFocus = create<FocusState>((set, get) => ({
  ...shared.load(),
  popoverOpen: false,
  popoverView: 'main',
  pageTab: null,
  cardHiddenFor: null,
  setPopoverOpen: (popoverOpen) =>
    set(popoverOpen ? { popoverOpen } : { popoverOpen, popoverView: 'main' }),
  setPopoverView: (popoverView) => set({ popoverView }),
  start: (input) => {
    const now = Date.now()
    const previous = get().session
    if (previous) {
      useFocusLog.getState().logSession(previous, now)
    }
    const session = newFocusSession({
      ...input,
      id: createNonSecureContextUuid(),
      now
    })
    set({
      session,
      held: {},
      lastMood: session.mood,
      lastMinutes: session.minutes,
      soundByMood: { ...get().soundByMood, [session.mood]: session.sound },
      popoverOpen: false,
      popoverView: 'main',
      cardHiddenFor: null
    })
    shared.save()
  },
  startNext: () => {
    const { session } = get()
    if (!session) {
      return
    }
    get().start({
      mood: session.mood,
      minutes: session.minutes,
      task: session.task,
      quietAgents: session.quietAgents,
      blockSites: session.blockSites,
      locked: session.locked,
      sound: session.sound
    })
  },
  end: () => {
    const { session } = get()
    if (session) {
      // Ending early keeps the real length.
      useFocusLog.getState().logSession(session, Date.now())
    }
    set({ session: null, held: {}, popoverOpen: false, popoverView: 'main', cardHiddenFor: null })
    shared.save()
  },
  setQuietAgents: (quietAgents) => {
    const { session } = get()
    if (!session) {
      return
    }
    set({ session: { ...session, quietAgents } })
    shared.save()
  },
  setSound: (sound) => {
    const { session, soundByMood } = get()
    if (!session) {
      return
    }
    set({ session: { ...session, sound }, soundByMood: { ...soundByMood, [session.mood]: sound } })
    shared.save()
  },
  setVolume: (volume) => {
    set({ volume: Math.min(1, Math.max(0, volume)) })
    shared.save()
  },
  hold: (notice) => {
    const held = { ...get().held, [notice.id]: notice }
    const ids = Object.keys(held)
    if (ids.length > MAX_HELD) {
      for (const id of ids
        .sort((a, b) => held[a].at - held[b].at)
        .slice(0, ids.length - MAX_HELD)) {
        delete held[id]
      }
    }
    set({ held })
    shared.save()
  },
  hideCard: () => set({ cardHiddenFor: get().session?.id ?? null })
}))

shared.connect(
  () => {
    const { session, held, lastMood, lastMinutes, soundByMood, volume } = useFocus.getState()
    return { session, held, lastMood, lastMinutes, soundByMood, volume }
  },
  (value) => useFocus.setState(value)
)

/** The held notices, oldest first. */
/** Questions first (an agent is waiting on you), then the rest, oldest first. */
export function heldNoticesInOrder(held: Record<string, FocusHeldNotice>): FocusHeldNotice[] {
  const rank = (notice: FocusHeldNotice): number => (notice.kind === 'question' ? 0 : 1)
  return Object.values(held).sort((a, b) => rank(a) - rank(b) || a.at - b.at)
}

/** How many held notices are an agent asking you something. */
export function heldQuestionCount(held: Record<string, FocusHeldNotice>): number {
  return Object.values(held).filter((notice) => notice.kind === 'question').length
}
