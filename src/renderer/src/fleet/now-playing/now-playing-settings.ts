// Forca fork: "now playing" settings (fleet/plans/media-player.md, decided 2026-12-18 and
// 2026-12-19). Starting a video pauses the other video that plays, and leaving something that plays
// opens the mini player (both on by default). Kept in localStorage like the video settings;
// Settings › Video shows the switches.
import { create } from 'zustand'
import { e2eConfig } from '@/app-shell/startup/e2e-config'

const KEY = 'forca.nowPlaying.settings.v1'

export type NowPlayingSettings = {
  pauseOtherVideo: boolean
  openWhenLeaving: boolean
}

export const DEFAULT_NOW_PLAYING_SETTINGS: NowPlayingSettings = {
  pauseOtherVideo: true,
  openWhenLeaving: true
}

function flag(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

export function toNowPlayingSettings(raw: unknown): NowPlayingSettings {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return DEFAULT_NOW_PLAYING_SETTINGS
  }
  const value: Record<string, unknown> = { ...raw }
  return {
    pauseOtherVideo: flag(value.pauseOtherVideo, DEFAULT_NOW_PLAYING_SETTINGS.pauseOtherVideo),
    openWhenLeaving: flag(value.openWhenLeaving, DEFAULT_NOW_PLAYING_SETTINGS.openWhenLeaving)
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
      const { pauseOtherVideo, openWhenLeaving } = get()
      window.localStorage.setItem(KEY, JSON.stringify({ pauseOtherVideo, openWhenLeaving }))
    } catch {
      // A full or blocked storage keeps the choice for this run only.
    }
  }
}))

if (e2eConfig.exposeStore && typeof window !== 'undefined') {
  Reflect.set(window, '__forcaNowPlayingSettings', useNowPlayingSettings)
}
