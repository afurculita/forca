// Forca fork: "now playing" settings (fleet/plans/media-player.md, decided 2026-12-18). Starting a
// video pauses the other video that plays (on by default). Kept in localStorage like the video
// settings; Settings › Video shows the switch.
import { create } from 'zustand'
import { e2eConfig } from '@/app-shell/startup/e2e-config'

const KEY = 'forca.nowPlaying.settings.v1'

export type NowPlayingSettings = {
  pauseOtherVideo: boolean
}

export const DEFAULT_NOW_PLAYING_SETTINGS: NowPlayingSettings = { pauseOtherVideo: true }

export function toNowPlayingSettings(raw: unknown): NowPlayingSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_NOW_PLAYING_SETTINGS
  }
  const value: Record<string, unknown> = { ...raw }
  return {
    pauseOtherVideo:
      typeof value.pauseOtherVideo === 'boolean'
        ? value.pauseOtherVideo
        : DEFAULT_NOW_PLAYING_SETTINGS.pauseOtherVideo
  }
}

function read(): NowPlayingSettings {
  try {
    const raw = window.localStorage.getItem(KEY)
    return toNowPlayingSettings(raw ? JSON.parse(raw) : null)
  } catch {
    return DEFAULT_NOW_PLAYING_SETTINGS
  }
}

type NowPlayingSettingsState = NowPlayingSettings & {
  set: (change: Partial<NowPlayingSettings>) => void
}

export const useNowPlayingSettings = create<NowPlayingSettingsState>((set, get) => ({
  ...read(),
  set: (change) => {
    set(change)
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ pauseOtherVideo: get().pauseOtherVideo }))
    } catch {
      // A full or blocked storage keeps the choice for this run only.
    }
  }
}))

if (e2eConfig.exposeStore && typeof window !== 'undefined') {
  Reflect.set(window, '__forcaNowPlayingSettings', useNowPlayingSettings)
}
