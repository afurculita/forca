import { create } from 'zustand'
import { normalizeProfileLook, type ProfileLook } from './profile-look'

const STORAGE_KEY = 'forca.browserProfiles.v1'

/** What Forca keeps about browser profiles, in this window's localStorage. */
export type ForcaProfileData = {
  /** Profile id -> its color, emoji and Forca name. */
  looks: Record<string, ProfileLook>
}

type ForcaProfileStore = ForcaProfileData & {
  setLook: (profileId: string, look: ProfileLook) => void
  forgetProfile: (profileId: string) => void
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
  return { looks }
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
  return { looks: state.looks }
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
    forgetProfile: (profileId) =>
      update((state) => {
        const looks = { ...state.looks }
        delete looks[profileId]
        return { looks }
      })
  }
})
