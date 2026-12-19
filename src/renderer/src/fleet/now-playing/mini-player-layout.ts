// Forca fork: tells main when a sidebar opens, closes or changes width while the mini player is
// open, so a player pinned to a sidebar keeps up (fleet/plans/media-player.md, FOR-466).
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { useMiniPlayer } from './mini-player-actions'

function layoutKey(): string {
  const state = useAppStore.getState()
  return [
    state.sidebarOpen,
    state.sidebarWidth,
    state.rightSidebarOpen,
    state.rightSidebarWidth
  ].join(':')
}

export function startMiniPlayerLayoutSignal(): () => void {
  let last = layoutKey()
  const keys = ['sidebarOpen', 'sidebarWidth', 'rightSidebarOpen', 'rightSidebarWidth'] as const
  return subscribeAppStoreKeys(keys, () => {
    const next = layoutKey()
    if (next === last) {
      return
    }
    last = next
    if (useMiniPlayer.getState().target) {
      window.api.fleet?.miniPlayer.layoutChanged()
    }
  })
}
