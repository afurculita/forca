import { e2eConfig } from '@/app-shell/startup/e2e-config'
import { followActiveWorkspace } from './space-actions'
import { registerSpaceSleep, sleepLeftSpaces } from './space-sleep'
import { useSpaces } from './spaces-store'

/** Starts spaces: follows the active workspace and sleeps tabs in spaces you left. */
export function registerFleetSpaces(): () => void {
  const unsubs = [followActiveWorkspace(), registerSpaceSleep()]
  if (import.meta.env.DEV || e2eConfig.exposeStore) {
    // E2E reads and drives spaces the way it does the app store (window.__store).
    Object.assign(window, { __forcaSpaces: { store: useSpaces, sleepNow: sleepLeftSpaces } })
  }
  return () => unsubs.forEach((unsub) => unsub())
}
