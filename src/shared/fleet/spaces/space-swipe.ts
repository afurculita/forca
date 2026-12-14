import type { HistorySwipeUpdate } from '../../history-swipe/history-swipe-gesture'
import type { FleetSpaceFoldersApi } from './space-folders-ipc'

/** Forca fork: a two-finger swipe over the spaces sidebar changes space instead of going back. */
export const FLEET_SPACE_SWIPE_CHANNELS = {
  /** Preload to main: whether this gesture began over the spaces sidebar. */
  over: 'fleet:spaces:swipeOver',
  /** Main to the window: the swipe's progress, commit or cancel. */
  swipe: 'fleet:spaces:swipe'
} as const

/** The element that marks the spaces sidebar; a swipe that starts inside it changes space. */
export const FLEET_SPACE_SWIPE_ATTR = 'data-forca-space-swipe'

export type FleetSpaceSwipeOver = { gestureId: number; over: boolean }

export type FleetSpacesApi = FleetSpaceFoldersApi & {
  onSwipe: (listener: (update: HistorySwipeUpdate) => void) => () => void
}

export function readFleetSpaceSwipeOver(value: unknown): FleetSpaceSwipeOver | null {
  if (typeof value !== 'object' || value === null) {
    return null
  }
  const gestureId = 'gestureId' in value ? value.gestureId : undefined
  const over = 'over' in value ? value.over : undefined
  return typeof gestureId === 'number' &&
    Number.isSafeInteger(gestureId) &&
    typeof over === 'boolean'
    ? { gestureId, over }
    : null
}

/** True when the wheel event's path runs through the spaces sidebar. */
export function pathIsOverSpaceSidebar(path: readonly EventTarget[]): boolean {
  return path.some(
    (target) =>
      typeof Element !== 'undefined' &&
      target instanceof Element &&
      target.hasAttribute(FLEET_SPACE_SWIPE_ATTR)
  )
}
