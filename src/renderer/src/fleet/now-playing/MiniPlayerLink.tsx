// Forca fork: sends the mini player what it shows, and runs what it asks for
// (fleet/plans/media-player.md, step 4). Draws nothing.
import { useEffect } from 'react'
import { useSpaceCatalog, useSpaceList } from '../spaces/space-data'
import type { MiniPlayerState } from '../../../../shared/fleet/mini-player/mini-player'
import { videoIdFromUrl } from '../../../../shared/fleet/video/video-time'
import { useVideoSettings } from '../video/video-settings'
import {
  closeMiniPlayer,
  loadMiniChapters,
  miniPlayerClosed,
  runMiniCommand,
  skipsSponsors,
  useMiniPlayer
} from './mini-player-actions'
import { useNowPlaying } from './now-playing-store'

function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function MiniPlayerLink(): null {
  const target = useMiniPlayer((state) => state.target)
  const extras = useMiniPlayer((state) => state.extras)
  const chapters = useMiniPlayer((state) => state.chapters)
  const chaptersUrl = useMiniPlayer((state) => state.chaptersUrl)
  const entry = useNowPlaying((state) => (target ? (state.byPage[target.pageId] ?? null) : null))
  const sponsors = useVideoSettings((state) => state.segments && state.skip.includes('sponsor'))
  const catalog = useSpaceCatalog()
  const spaces = useSpaceList()

  useEffect(() => {
    const offRun = window.api.fleet?.miniPlayer.onRun((command) => void runMiniCommand(command))
    const offClosed = window.api.fleet?.miniPlayer.onClosed(miniPlayerClosed)
    return () => {
      offRun?.()
      offClosed?.()
    }
  }, [])

  // The page closed, or stopped showing any media: the mini player goes too.
  const gone = target !== null && entry === null
  useEffect(() => {
    if (gone) {
      closeMiniPlayer()
    }
  }, [gone])

  // The video window was closed (its × or "back to tab"): close the controls with it.
  const pip = entry?.pip ?? false
  const videoMode = target?.mode === 'video'
  useEffect(() => {
    if (!videoMode || !pip) {
      return
    }
    return () => {
      const now = useMiniPlayer.getState().target
      const still = now ? useNowPlaying.getState().byPage[now.pageId] : undefined
      if (now?.mode === 'video' && still && !still.pip) {
        closeMiniPlayer()
      }
    }
  }, [videoMode, pip])

  const url = entry?.url ?? null
  useEffect(() => {
    if (target && url && url !== chaptersUrl) {
      void loadMiniChapters(target.pageId, url)
    }
  }, [target, url, chaptersUrl])

  useEffect(() => {
    if (!target || !entry) {
      return
    }
    const spaceId = catalog.spaceOf.get(entry.worktreeId)
    const youtube = videoIdFromUrl(entry.url) !== null
    const state: MiniPlayerState = {
      mode: target.mode,
      pageId: entry.pageId,
      title: entry.title,
      artist: entry.artist,
      artwork: entry.artwork,
      faviconUrl: entry.faviconUrl,
      site: siteOf(entry.url),
      space: spaces.find((space) => space.id === spaceId)?.name ?? '',
      paused: entry.paused,
      ended: entry.ended,
      time: entry.time,
      duration: entry.duration,
      rate: entry.rate,
      volume: entry.volume,
      muted: entry.muted,
      hasNext: entry.actions.includes('nexttrack') || youtube,
      chapters,
      captions: extras.captions,
      quality: extras.quality,
      qualities: extras.qualities,
      loop: extras.loop,
      skipSponsors: youtube ? skipsSponsors() : null,
      alwaysOnTop: true
    }
    window.api.fleet?.miniPlayer.update(state)
  }, [target, entry, extras, chapters, sponsors, catalog, spaces])

  return null
}
