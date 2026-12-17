// Forca fork: a refresh every few seconds while the window shows, for views that already load once
// on mount. A hidden window refreshes nothing; showing it again refreshes at once.
import { installWindowVisibilityInterval } from '@/lib/window-activity/window-visibility-interval'

export function installVisibleRefresh(refresh: () => void, intervalMs: number): () => void {
  // The caller's own load covers the first moment, so the run made at install is skipped.
  let installed = false
  const stop = installWindowVisibilityInterval({
    run: refresh,
    runOnVisible: () => {
      if (installed) {
        refresh()
      }
    },
    intervalMs
  })
  installed = true
  return stop
}
