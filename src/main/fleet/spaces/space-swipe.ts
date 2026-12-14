import type { HistorySwipeUpdate } from '../../../shared/history-swipe/history-swipe-gesture'
import {
  FLEET_SPACE_SWIPE_CHANNELS,
  readFleetSpaceSwipeOver
} from '../../../shared/fleet/spaces/space-swipe'

type IpcListener = (event: { senderFrame: unknown }, channel: string, ...args: unknown[]) => void

/** The window's web contents, as far as the swipe needs it. */
type SwipeHost = {
  readonly mainFrame: unknown
  on: (event: 'ipc-message', listener: IpcListener) => unknown
  off: (event: 'ipc-message', listener: IpcListener) => unknown
  once: (event: 'destroyed', listener: () => void) => unknown
  send: (channel: string, ...args: unknown[]) => void
  isDestroyed: () => boolean
}

export type FleetSpaceSwipe = {
  /** A swipe over the spaces sidebar can always move; elsewhere `fallback` decides. */
  canNavigate: (fallback: () => boolean) => boolean
  /** Sends a sidebar swipe to the space switcher; anything else goes to `fallback` (back/forward). */
  route: (update: HistorySwipeUpdate, fallback: () => void) => void
}

/**
 * Forca fork, hooked in main-window-swipe-navigation.ts: the window's preload says whether each
 * two-finger swipe began over the spaces sidebar (space-swipe-wheel.ts). Those swipes change
 * space; every other swipe still goes back and forward through workspace history.
 */
export function installFleetSpaceSwipe(host: SwipeHost): FleetSpaceSwipe {
  let overSidebar = false
  const onMessage: IpcListener = (event, channel, ...args) => {
    if (channel !== FLEET_SPACE_SWIPE_CHANNELS.over || event.senderFrame !== host.mainFrame) {
      return
    }
    overSidebar = readFleetSpaceSwipeOver(args[0])?.over === true
  }
  host.on('ipc-message', onMessage)
  host.once('destroyed', () => host.off('ipc-message', onMessage))
  return {
    canNavigate: (fallback) => overSidebar || fallback(),
    route: (update, fallback) => {
      if (!overSidebar) {
        fallback()
        return
      }
      if (update.kind !== 'progress') {
        overSidebar = false
      }
      if (!host.isDestroyed()) {
        host.send(FLEET_SPACE_SWIPE_CHANNELS.swipe, update)
      }
    }
  }
}
