import { ipcRenderer } from 'electron'
import {
  FLEET_SPACE_SWIPE_CHANNELS,
  pathIsOverSpaceSidebar,
  type FleetSpaceSwipeOver
} from '../../shared/fleet/spaces/space-swipe'

let reportedGesture: number | null = null

/**
 * Hook in history-swipe-wheel.ts: tells main, once per gesture and before its first wheel sample,
 * whether the swipe began over the spaces sidebar. IPC keeps the order, so main knows in time.
 */
export function noteFleetSpaceSwipe(gestureId: number, path: readonly EventTarget[]): void {
  if (reportedGesture === gestureId) {
    return
  }
  reportedGesture = gestureId
  const message: FleetSpaceSwipeOver = { gestureId, over: pathIsOverSpaceSidebar(path) }
  ipcRenderer.send(FLEET_SPACE_SWIPE_CHANNELS.over, message)
}
