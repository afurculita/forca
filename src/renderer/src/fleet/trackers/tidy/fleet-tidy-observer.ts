// Forca fork: asks this host to tidy its tasks now and then: 2 minutes after the app opens (once
// open chats are known again), every 30 minutes, and soon after a task changes. Installed with
// Orca's store observers; the code that shows receipts loads on the first pass
// (fleet/plans/task-keys-features.md, phase 5).
import type { StoreObserverHost } from '@/store/store-observer-installers'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'

const FIRST_MS = 2 * 60_000
const EVERY_MS = 30 * 60_000
const AFTER_CHANGE_MS = 5_000

export function installFleetTidy(_store: StoreObserverHost): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  const run = (): void => {
    timer = null
    import('./fleet-tidy-run')
      .then((module) => module.runFleetTidy())
      .catch((error: unknown) => console.warn('Forca: tidying tasks failed:', error))
  }
  const soon = (): void => {
    if (timer !== null) {
      clearTimeout(timer)
    }
    timer = setTimeout(run, AFTER_CHANGE_MS)
  }
  setTimeout(() => {
    run()
    setInterval(run, EVERY_MS)
    onFleetTasksChanged(soon)
  }, FIRST_MS)
}
