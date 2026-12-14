import { e2eConfig } from '@/app-shell/startup/e2e-config'
import type { HistorySwipeUpdate } from '../../../../shared/history-swipe/history-swipe-gesture'
import { colorNewProjects, followActiveWorkspace, stepFleetSpace } from './space-actions'
import { registerSpaceSleep, sleepLeftSpaces } from './space-sleep'
import { useSpaces } from './spaces-store'

/** What a swipe over the sidebar does: slide while it moves, change space when it lands. */
export function onSpaceSwipe(update: HistorySwipeUpdate): void {
  const spaces = useSpaces.getState()
  if (update.kind === 'progress') {
    spaces.setSwipe({ direction: update.direction === 'back' ? -1 : 1, progress: update.progress })
    return
  }
  spaces.setSwipe(null)
  // Fingers moving right ("back") bring the space on the left, as pages do.
  if (update.kind === 'commit' && spaces.on) {
    stepFleetSpace(update.direction === 'back' ? -1 : 1)
  }
}

/** Starts spaces: follows the active workspace, sleeps tabs, and hears sidebar swipes. */
export function registerFleetSpaces(): () => void {
  const unsubs = [
    followActiveWorkspace(),
    colorNewProjects(),
    registerSpaceSleep(),
    window.api.fleet?.spaces.onSwipe(onSpaceSwipe) ?? (() => {})
  ]
  if (import.meta.env.DEV || e2eConfig.exposeStore) {
    // E2E reads and drives spaces the way it does the app store (window.__store).
    Object.assign(window, {
      __forcaSpaces: { store: useSpaces, sleepNow: sleepLeftSpaces, swipe: onSpaceSwipe }
    })
  }
  return () => unsubs.forEach((unsub) => unsub())
}
