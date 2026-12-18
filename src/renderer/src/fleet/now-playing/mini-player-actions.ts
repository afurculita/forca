// Forca fork: the main window's half of the mini player (fleet/plans/media-player.md, step 4).
// It picks the page the mini player shows, puts a video into Chromium's picture-in-picture window,
// and runs what the mini player's buttons ask for. MiniPlayerLink sends the state over.
import { create } from 'zustand'
import { e2eConfig } from '@/app-shell/startup/e2e-config'
import type {
  MiniPlayerChapter,
  MiniPlayerCommand,
  MiniPlayerMode
} from '../../../../shared/fleet/mini-player/mini-player'
import { toVideoInfo } from '../../../../shared/fleet/video/video-guest-read'
import { VIDEO_INFO_SCRIPT } from '../../../../shared/fleet/video/video-guest-scripts'
import { videoIdFromUrl } from '../../../../shared/fleet/video/video-time'
import { useVideoSettings } from '../video/video-settings'
import { openVideo } from '../video/video-actions'
import { topNowPlaying, type NowPlayingEntry } from './now-playing-model'
import { MINI_EXTRAS_READ_SCRIPT, miniExtraCommandScript } from './now-playing-scripts'
import { useNowPlaying } from './now-playing-store'
import { controlNowPlaying, runInPage, setNowPlayingAlwaysRead } from './now-playing-watch'
import { openNowPlaying } from './now-playing-open'

export type MiniExtras = {
  captions: boolean | null
  quality: string | null
  qualities: string[]
  loop: boolean
}

const NO_EXTRAS: MiniExtras = { captions: null, quality: null, qualities: [], loop: false }

type MiniPlayerStore = {
  target: { pageId: string; mode: MiniPlayerMode } | null
  extras: MiniExtras
  chapters: MiniPlayerChapter[]
  /** The page's address the chapters were read for. */
  chaptersUrl: string | null
}

export const useMiniPlayer = create<MiniPlayerStore>(() => ({
  target: null,
  extras: NO_EXTRAS,
  chapters: [],
  chaptersUrl: null
}))

/** Wait for the page to show before opening the YouTube panel on it. */
const PANEL_DELAY_MS = 400

function entryOf(pageId: string): NowPlayingEntry | null {
  return useNowPlaying.getState().byPage[pageId] ?? null
}

function toExtras(raw: unknown): MiniExtras {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return NO_EXTRAS
  }
  const value: Record<string, unknown> = { ...raw }
  return {
    captions: typeof value.captions === 'boolean' ? value.captions : null,
    quality: typeof value.quality === 'string' && value.quality ? value.quality : null,
    qualities: Array.isArray(value.qualities)
      ? value.qualities.filter((level): level is string => typeof level === 'string').slice(0, 20)
      : [],
    loop: value.loop === true
  }
}

export async function refreshMiniExtras(pageId: string): Promise<void> {
  const extras = toExtras(await runInPage(pageId, MINI_EXTRAS_READ_SCRIPT, false))
  if (useMiniPlayer.getState().target?.pageId === pageId) {
    useMiniPlayer.setState({ extras })
  }
}

/** YouTube's chapters, read once per video. */
export async function loadMiniChapters(pageId: string, url: string): Promise<void> {
  useMiniPlayer.setState({ chaptersUrl: url, chapters: [] })
  if (!videoIdFromUrl(url)) {
    return
  }
  const info = toVideoInfo(await runInPage(pageId, VIDEO_INFO_SCRIPT, false))
  if (useMiniPlayer.getState().chaptersUrl === url) {
    useMiniPlayer.setState({ chapters: info?.chapters ?? [] })
  }
}

/** Shows the mini player for a page (default: what played last). False when nothing plays. */
export function openMiniPlayer(pageId?: string): boolean {
  const entry = pageId ? entryOf(pageId) : topNowPlaying(useNowPlaying.getState().byPage)
  if (!entry) {
    return false
  }
  const mode: MiniPlayerMode = entry.kind === 'video' ? 'video' : 'audio'
  useMiniPlayer.setState({ target: { pageId: entry.pageId, mode }, extras: NO_EXTRAS })
  // It shows over other apps, so it stays current while Forca's window is hidden.
  setNowPlayingAlwaysRead(entry.pageId)
  if (mode === 'video' && !entry.pip) {
    // The real video goes into Chromium's own window over all apps.
    void controlNowPlaying(entry.pageId, { type: 'pip' })
  }
  window.api.fleet?.miniPlayer.open(mode)
  void refreshMiniExtras(entry.pageId)
  return true
}

export function closeMiniPlayer(): boolean {
  if (!useMiniPlayer.getState().target) {
    return false
  }
  window.api.fleet?.miniPlayer.update(null)
  return true
}

/** ⌥⇧⌘P: open the mini player for what plays, or close it. */
export function toggleMiniPlayer(): boolean {
  return closeMiniPlayer() || openMiniPlayer()
}

/** The mini window closed: put the video back into its page. */
export function miniPlayerClosed(): void {
  const target = useMiniPlayer.getState().target
  useMiniPlayer.setState({ target: null, extras: NO_EXTRAS, chapters: [], chaptersUrl: null })
  setNowPlayingAlwaysRead(null)
  const entry = target ? entryOf(target.pageId) : null
  if (entry?.pip) {
    void controlNowPlaying(entry.pageId, { type: 'pip' })
  }
}

function setSkipSponsors(on: boolean): void {
  const settings = useVideoSettings.getState()
  if (on && !settings.segments) {
    settings.set({ segments: true })
  }
  settings.setSkip('sponsor', on)
}

export function skipsSponsors(): boolean {
  const settings = useVideoSettings.getState()
  return settings.segments && settings.skip.includes('sponsor')
}

/** Runs a mini player button on the page it shows. */
export async function runMiniCommand(command: MiniPlayerCommand): Promise<void> {
  const target = useMiniPlayer.getState().target
  const entry = target ? entryOf(target.pageId) : null
  if (!target || !entry) {
    return
  }
  switch (command.type) {
    case 'captions':
    case 'quality':
    case 'loop':
      await runInPage(entry.pageId, miniExtraCommandScript(command), true)
      await refreshMiniExtras(entry.pageId)
      break
    case 'skipSponsors':
      setSkipSponsors(command.on)
      break
    case 'goToPage':
      openNowPlaying(entry)
      break
    case 'openPanel': {
      openNowPlaying(entry)
      const videoId = videoIdFromUrl(entry.url)
      if (videoId) {
        setTimeout(() => openVideo(entry.pageId, videoId), PANEL_DELAY_MS)
      }
      break
    }
    case 'alwaysOnTop':
    case 'close':
      // Main handles these itself.
      break
    case 'play':
    case 'pause':
    case 'toggle':
    case 'next':
    case 'previous':
    case 'seekTo':
    case 'seekBy':
    case 'rate':
    case 'volume':
    case 'mute':
      await controlNowPlaying(entry.pageId, command)
  }
}

if (e2eConfig.exposeStore) {
  ;(window as unknown as Record<string, unknown>).__forcaMiniPlayer = {
    open: openMiniPlayer,
    close: closeMiniPlayer,
    store: useMiniPlayer
  }
}
