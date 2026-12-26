import { e2eConfig } from '@/app-shell/startup/e2e-config'
import type { HistorySwipeUpdate } from '../../../../shared/history-swipe/history-swipe-gesture'
import { colorNewProjects, followActiveWorkspace, stepFleetSpace } from './space-actions'
import { registerSpaceSleep, sleepLeftSpaces } from './space-sleep'
import { useSpaces } from './spaces-store'
import { useAppStore } from '@/store/index'
import { subscribeAppStoreKeys } from '@/store/use-app-store-keys'
import { landOutsideLink } from '../link-routing/land-link'
import { checkArcOnce } from '../link-routing/arc-offer'
import { fileUnsortedOnNewRules } from '../link-routing/unsorted-file'
import { ensurePersonalSpace } from './personal-space'
import { useSpaceRecords } from './space-records-store'
import { takeForcaUrls } from '../forca-url/take-forca-urls'
import { setSettingsTabOpener, setTasksTabOpener } from '../forca-url/page-tab/settings-tab-port'
import { opensTasksTab } from '../trackers/tasks-tab/open-tasks-tab'
import { registerTasksTabKeeper } from '../trackers/tasks-tab/tasks-tab-fixed'
import { openSettingsTab } from '../forca-url/page-tab/settings-tab'
import { setPlaceHistoryStepper } from '../forca-url/history/place-history-port'
import { canStepPlaces, registerPlaceHistory, stepPlaces } from '../forca-url/history/place-history'
import { publishTrayDigest } from '../tray/tray-digest-publish'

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

/**
 * Takes links from other apps. The router decides where each goes, the link window included
 * (Settings › Links, fleet/plans/link-routing.md), so main always hands them to this window.
 */
function takeOutsideLinks(): () => void {
  const api = window.api.fleet?.spaces
  if (!api) {
    return () => {}
  }
  void api.setLinkHandler('space')
  const stopLinks = api.onOpenLink((url, sender) => void landOutsideLink(url, sender))
  // Link routing round two, step 7: Unsorted links file themselves when a new rule fits, and
  // Arc's routes are looked for once.
  const stopFiling = fileUnsortedOnNewRules()
  void checkArcOnce()
  return () => {
    stopLinks()
    stopFiling()
  }
}

/** First run (no projects yet, spaces mode on): Forca makes the Personal space. */
function personalOnFirstRun(): () => void {
  const check = (state: ReturnType<typeof useAppStore.getState>): boolean => {
    if (!state.workspaceSessionReady) {
      return false
    }
    const firstRun =
      state.repos.length === 0 && Object.keys(useSpaceRecords.getState().records).length === 0
    if (firstRun && useSpaces.getState().on) {
      void ensurePersonalSpace()
    }
    return true
  }
  if (check(useAppStore.getState())) {
    return () => {}
  }
  const stop = subscribeAppStoreKeys(['workspaceSessionReady', 'repos'], () => {
    if (check(useAppStore.getState())) {
      stop()
    }
  })
  return stop
}

/** Starts spaces: follows the active workspace, sleeps tabs, and hears sidebar swipes and links. */
export function registerFleetSpaces(): () => void {
  const unsubs = [
    followActiveWorkspace(),
    colorNewProjects(),
    registerSpaceSleep(),
    takeOutsideLinks(),
    // forca:// links from other apps and `orca go` (fleet/plans/forca-urls.md, FOR-424).
    takeForcaUrls(),
    // Settings opens as one tab in the workspace on screen (FOR-429).
    setSettingsTabOpener(openSettingsTab),
    // Forca's own tasks open in the workspace's fixed Tasks tab (FOR-543).
    setTasksTabOpener(opensTasksTab),
    registerTasksTabKeeper(),
    setPlaceHistoryStepper({ step: stepPlaces, canStep: canStepPlaces }),
    registerPlaceHistory(),
    // The menu bar menu's "Needs you" list and its clicks.
    publishTrayDigest(),
    personalOnFirstRun(),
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
