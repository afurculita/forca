import { create } from 'zustand'
import { normalizeProfileLook, type ProfileLook } from './profile-look'

const STORAGE_KEY = 'forca.browserProfiles.v1'

/** What Forca keeps about browser profiles, in this window's localStorage. */
export type ForcaProfileData = {
  /** Profile id -> its color, emoji and Forca name. */
  looks: Record<string, ProfileLook>
  /** Worktree id -> the profile picked for that workspace ('default' for Default). */
  workspacePicks: Record<string, string>
  /** Worktree id -> name of its picked profile that was deleted, until the note is dismissed. */
  deletedPickNotes: Record<string, string>
  /** Profiles Forca made by itself whose "what should it start with" banner was answered. */
  askedProfiles: Record<string, string>
  /** What the last new profile started with; the dialog preselects it. */
  lastStart: ProfileStart
}

export type ProfileStart = 'empty' | 'copy' | 'import'

type ForcaProfileStore = ForcaProfileData & {
  markAsked: (profileId: string) => void
  setLastStart: (start: ProfileStart) => void
  setLook: (profileId: string, look: ProfileLook) => void
  /** Drops a deleted profile's look, and the picks on it, leaving a note on each workspace. */
  forgetProfile: (profileId: string, name: string) => void
  /** Null goes back to the project default. */
  setWorkspacePick: (worktreeId: string, profileId: string | null) => void
  /** A removed workspace leaves nothing behind. */
  forgetWorkspace: (worktreeId: string) => void
  dismissNote: (worktreeId: string) => void
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : {}
}

/** Reads saved data, dropping anything malformed so a bad write never breaks the browser. */
export function parseForcaProfileData(raw: unknown): ForcaProfileData {
  const record = asRecord(raw)
  const looks: Record<string, ProfileLook> = {}
  for (const [profileId, value] of Object.entries(asRecord(record.looks))) {
    const look = normalizeProfileLook(value)
    if (look) {
      looks[profileId] = look
    }
  }
  return {
    looks,
    workspacePicks: stringRecord(record.workspacePicks),
    deletedPickNotes: stringRecord(record.deletedPickNotes),
    askedProfiles: stringRecord(record.askedProfiles),
    lastStart:
      record.lastStart === 'empty' || record.lastStart === 'import' ? record.lastStart : 'copy'
  }
}

function stringRecord(value: unknown): Record<string, string> {
  return Object.fromEntries(
    Object.entries(asRecord(value)).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1].length > 0
    )
  )
}

function without(record: Record<string, string>, key: string): Record<string, string> {
  const next = { ...record }
  delete next[key]
  return next
}

function load(): ForcaProfileData {
  try {
    return parseForcaProfileData(
      JSON.parse(globalThis.localStorage?.getItem(STORAGE_KEY) ?? 'null')
    )
  } catch {
    return parseForcaProfileData(null)
  }
}

function save(data: ForcaProfileData): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Storage can be full or blocked; the choice still holds for this session.
  }
}

function pick(state: ForcaProfileData): ForcaProfileData {
  return {
    looks: state.looks,
    workspacePicks: state.workspacePicks,
    deletedPickNotes: state.deletedPickNotes,
    askedProfiles: state.askedProfiles,
    lastStart: state.lastStart
  }
}

export const useForcaProfiles = create<ForcaProfileStore>((set) => {
  const update = (change: (state: ForcaProfileData) => Partial<ForcaProfileData>): void =>
    set((state) => {
      const next = { ...pick(state), ...change(state) }
      save(next)
      return next
    })
  return {
    ...load(),
    setLook: (profileId, look) =>
      update((state) => {
        const normalized = normalizeProfileLook(look)
        return normalized ? { looks: { ...state.looks, [profileId]: normalized } } : {}
      }),
    forgetProfile: (profileId, name) =>
      update((state) => {
        const looks = { ...state.looks }
        delete looks[profileId]
        const workspacePicks: Record<string, string> = {}
        const deletedPickNotes = { ...state.deletedPickNotes }
        for (const [worktreeId, picked] of Object.entries(state.workspacePicks)) {
          if (picked === profileId) {
            deletedPickNotes[worktreeId] = name
          } else {
            workspacePicks[worktreeId] = picked
          }
        }
        return { looks, workspacePicks, deletedPickNotes }
      }),
    setWorkspacePick: (worktreeId, profileId) =>
      update((state) => ({
        workspacePicks: profileId
          ? { ...state.workspacePicks, [worktreeId]: profileId }
          : without(state.workspacePicks, worktreeId),
        deletedPickNotes: without(state.deletedPickNotes, worktreeId)
      })),
    forgetWorkspace: (worktreeId) =>
      update((state) =>
        worktreeId in state.workspacePicks || worktreeId in state.deletedPickNotes
          ? {
              workspacePicks: without(state.workspacePicks, worktreeId),
              deletedPickNotes: without(state.deletedPickNotes, worktreeId)
            }
          : {}
      ),
    markAsked: (profileId) =>
      update((state) => ({ askedProfiles: { ...state.askedProfiles, [profileId]: 'asked' } })),
    setLastStart: (lastStart) => update(() => ({ lastStart })),
    dismissNote: (worktreeId) =>
      update((state) => ({ deletedPickNotes: without(state.deletedPickNotes, worktreeId) }))
  }
})
