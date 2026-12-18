// Forca fork: runs the "now playing" watcher for the whole app (fleet/plans/media-player.md,
// step 1). It draws nothing; the rail and the mini player read useNowPlaying.
import type React from 'react'
import { useEffect } from 'react'
import { startNowPlayingWatch } from './now-playing-watch'
import { MiniPlayerLink } from './MiniPlayerLink'

export function ForcaNowPlayingHost(): React.JSX.Element {
  useEffect(() => startNowPlayingWatch(), [])
  // The mini player over all apps reads and controls pages through this (step 4).
  return <MiniPlayerLink />
}
