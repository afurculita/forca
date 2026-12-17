// Forca fork: watches workspaces for work that should move their linked fleet tasks.
// Installed with Orca's store observers; the deciding code loads only once something changes.
import type { StoreObserverHost } from '@/store/store-observer-installers'
import { selectWorktreesByRepo } from '@/store/workspaces/catalog/workspace-record-fields'

const SETTLE_MS = 1500

export function installFleetAutoStatus(store: StoreObserverHost): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return
  }
  let timer: ReturnType<typeof setTimeout> | null = null
  let queue: Promise<void> = Promise.resolve()
  const run = (): void => {
    timer = null
    queue = queue
      .then(async () =>
        (await import('./fleet-auto-status-run')).runFleetAutoStatus(store.getState())
      )
      .catch((error: unknown) => console.warn('Forca: automatic task moves failed:', error))
  }
  store.subscribe((state, previous) => {
    if (
      timer === null &&
      (selectWorktreesByRepo(state) !== selectWorktreesByRepo(previous) ||
        state.hostedReviewCache !== previous.hostedReviewCache ||
        state.prCache !== previous.prCache)
    ) {
      timer = setTimeout(run, SETTLE_MS)
    }
  })
}
