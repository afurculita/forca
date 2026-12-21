import { declareNewTab, settleDeclared } from '../chat-rooms/room-placement'
import type { PlaceIntent } from '../chat-rooms/room-placement-model'
import { closedBoxAskUntil } from './start-box-pick'

// Forca fork (fleet/plans/rooms-simplify.md step 5): a Start box pick asks where its new tab goes
// (room-placement.ts). The ask must not outlive the box and claim a later new tab (a ⌘T, a "+").

/** A pick in the sidebar Start box: where the tab it starts goes. */
export function declareStartBoxTab(
  worktreeId: string,
  intent: Extract<PlaceIntent, { from: 'start-box' }>
): void {
  declareNewTab(worktreeId, intent, () => true, { slot: 'start-box' })
}

/** The box closed: its pick's tab, if any, is on its way, so the ask waits only a moment more. */
export function settleStartBoxAsk(): void {
  settleDeclared('start-box', closedBoxAskUntil(Date.now()))
}

/** The pick showed a tab that was already open: no new tab comes, so its ask goes now. */
export function dropStartBoxAsk(): void {
  settleDeclared('start-box', 'drop')
}
