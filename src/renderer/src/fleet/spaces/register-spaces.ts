import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { followActiveWorkspace } from './space-actions'
import { useSpaces } from './spaces-store'

/** Starts spaces: follows the active workspace. */
export function registerFleetSpaces(): () => void {
  const unsubs = [followActiveWorkspace()]
  if (import.meta.env.DEV || e2eConfig.exposeStore) {
    // E2E reads and drives spaces the way it does the app store (window.__store).
    Object.assign(window, { __forcaSpaces: { store: useSpaces } })
  }
  return () => unsubs.forEach((unsub) => unsub())
}
