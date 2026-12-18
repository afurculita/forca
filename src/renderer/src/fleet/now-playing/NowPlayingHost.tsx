// Forca fork: runs the "now playing" watcher for the whole app (fleet/plans/media-player.md,
// step 1). It draws nothing; the rail and the mini player read useNowPlaying.
import { useEffect } from 'react'
import { startNowPlayingWatch } from './now-playing-watch'

export function ForcaNowPlayingHost(): null {
  useEffect(() => startNowPlayingWatch(), [])
  return null
}
