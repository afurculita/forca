// Forca fork: runs the "now playing" watcher for the whole app (fleet/plans/media-player.md,
// step 1). It draws nothing; the rail and the mini player read useNowPlaying.
import type React from 'react'
import { useEffect } from 'react'
import { startNowPlayingWatch } from './now-playing-watch'
import { startMiniPlayerAuto } from './mini-player-auto'
import { startMiniPlayerLayoutSignal } from './mini-player-layout'
import { MiniPlayerLink } from './MiniPlayerLink'

export function ForcaNowPlayingHost(): React.JSX.Element {
  useEffect(() => startNowPlayingWatch(), [])
  // Leaving something that plays opens the mini player; coming back closes it (a setting).
  useEffect(() => startMiniPlayerAuto(), [])
  // A mini player pinned to a sidebar follows the sidebar's width.
  useEffect(() => startMiniPlayerLayoutSignal(), [])
  // The mini player over all apps reads and controls pages through this (step 4).
  return <MiniPlayerLink />
}
