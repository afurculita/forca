import type { FleetLiveBuildState, FleetLiveStamp } from '../../../../shared/fleet/live-build'

/** Forca fork: what a newer live build asks of this window (fleet/live.sh --build). */
export type LiveUpdate = 'reload' | 'restart' | null

/** How long without a key, click or scroll before an update applies by itself. */
export const LIVE_IDLE_MS = 30_000

/**
 * `loaded` is the build this window drew with. New main code needs the app restarted; new screen
 * or preload code needs only this window reloaded.
 */
export function liveUpdateFor(
  state: FleetLiveBuildState,
  loaded: Pick<FleetLiveStamp, 'preload' | 'renderer'> | null
): LiveUpdate {
  const { latest, mainLoaded } = state
  if (!latest || !loaded) {
    return null
  }
  if (mainLoaded !== null && latest.main !== mainLoaded) {
    return 'restart'
  }
  return latest.renderer !== loaded.renderer || latest.preload !== loaded.preload ? 'reload' : null
}

/** Whether an update may apply now: nobody has typed, clicked or scrolled for a while. */
export function isIdleEnough(now: number, lastActivity: number, somethingOpen: boolean): boolean {
  return !somethingOpen && now - lastActivity >= LIVE_IDLE_MS
}
