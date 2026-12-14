// Forca fork: profiles saved before the fork list no 'fleet' source, so Asana, Local and Custom
// stay hidden in Tasks. Show them once; if the user hides them later, leave that choice alone.
import type { StoreObserverHost } from '@/store/store-observer-installers'
import type { AppState } from '@/store/types'
import { TASK_PROVIDERS } from '../../../../../shared/work-items/task-providers'

const SHOWN_KEY = 'forca.fleetTasks.shownInTasks'

function showOnce(state: AppState): boolean {
  const visible = state.settings?.visibleTaskProviders
  if (!visible) {
    return false
  }
  localStorage.setItem(SHOWN_KEY, '1')
  if (!visible.includes('fleet')) {
    void state.updateSettings({
      visibleTaskProviders: TASK_PROVIDERS.filter(
        (provider) => provider === 'fleet' || visible.includes(provider)
      )
    })
  }
  return true
}

export function installFleetShowTrackersOnce(store: StoreObserverHost): void {
  if (typeof localStorage === 'undefined' || localStorage.getItem(SHOWN_KEY)) {
    return
  }
  if (showOnce(store.getState())) {
    return
  }
  const stop = store.subscribe((state) => {
    if (showOnce(state)) {
      stop()
    }
  })
}
