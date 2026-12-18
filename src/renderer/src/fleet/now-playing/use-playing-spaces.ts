// Forca fork: the spaces where something plays right now, for the dock's dot
// (fleet/plans/media-player.md, step 3).
import { useMemo } from 'react'
import { useSpaceCatalog } from '../spaces/space-data'
import { playingWorktreesKey } from './now-playing-model'
import { useNowPlaying } from './now-playing-store'

const NONE: ReadonlySet<string> = new Set()

export function usePlayingSpaces(): ReadonlySet<string> {
  // Why a string: the list changes every second (time), the set of workspaces rarely.
  const key = useNowPlaying((state) => playingWorktreesKey(state.byPage))
  const catalog = useSpaceCatalog()
  return useMemo(() => {
    if (!key) {
      return NONE
    }
    const spaces = new Set<string>()
    for (const worktreeId of key.split('\n')) {
      const space = catalog.spaceOf.get(worktreeId)
      if (space) {
        spaces.add(space)
      }
    }
    return spaces
  }, [key, catalog])
}
