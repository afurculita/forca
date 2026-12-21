// Forca fork: the room's "Mobile emulator" buttons and upstream's emulator buttons (fleet/SEAMS.md).
// A workspace has one emulator. Where it goes is placeNewTab's rule (room-placement-model.ts): none
// open, it opens in the asked room and part, like a new tab; one open, it is shown where it lives
// (showTab), never taken; from another room, a toast offers "Move it here".
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { openMobileEmulatorTab } from '@/lib/simulator/launch/open-mobile-emulator-tab'
import { getSimulatorTabForWorktree } from '@/lib/simulator/tabs/ensure-simulator-tab'
import { currentChatRoomView } from './chat-room-actions'
import { inAskedRoom, roomAsk, type RoomAsk } from './chat-room-new-tab'
import type { Placement } from './room-placement-model'
import { declareNewTab, fitsKind, placeNow } from './room-placement'
import { offerTabHere, showRoomTab } from './room-show'
import { chatKeyForTab } from './tab-owner-resolve'
import { findTab } from './workspace-tabs'

/** "Mobile emulator" in a room's "+" menus. */
export function openRoomEmulator(ask: RoomAsk): void {
  const { worktreeId } = ask
  const existing = getSimulatorTabForWorktree(worktreeId)?.id ?? null
  if (existing) {
    const askedTab = findTab(useAppStore.getState(), worktreeId, ask.chatTabId)
    const chat = askedTab ? chatKeyForTab(askedTab) : null
    const placement = chat
      ? placeNow(
          worktreeId,
          { from: 'room-plus', chat, pane: ask.pane, kind: 'simulator' },
          existing
        )
      : null
    if (!showWhereItLives(worktreeId, existing, placement?.offerMove ? ask : null)) {
      useAppStore.getState().activateTab(existing, { worktreeId })
    }
    return
  }
  inAskedRoom(ask, (pane, view) => {
    const release = declareNewTab(
      worktreeId,
      { from: 'room-plus', chat: view.chat, pane, kind: 'simulator' },
      fitsKind('simulator')
    )
    void openMobileEmulatorTab(worktreeId, {
      placement: 'activeGroup',
      targetGroupId: pane
    }).catch((error: unknown) => {
      release()
      toast.error(
        error instanceof Error
          ? error.message
          : translate('fleet.chatRooms.newEmulatorFailed', 'Could not open the mobile emulator')
      )
    })
  })
}

/**
 * Upstream's emulator buttons (a pane's "+" menu, an empty pane), asked from pane `from`, with an
 * emulator already open: the same rule as a room's button. False when none is open or it lives
 * outside any room; upstream then shows it where it is.
 */
export function showOpenEmulator(worktreeId: string, from: string): boolean {
  const existing = getSimulatorTabForWorktree(worktreeId)?.id ?? null
  if (!existing) {
    return false
  }
  const placement: Placement = placeNow(
    worktreeId,
    { from: 'app-button', pane: from, kind: 'simulator' },
    existing
  )
  const view = currentChatRoomView(worktreeId)
  const ask = placement.offerMove && view && placement.pane ? roomAsk(view, placement.pane) : null
  return showWhereItLives(worktreeId, existing, ask)
}

/** Shows an open emulator where it lives; `offerFrom`: the room asking offers "Move it here". */
function showWhereItLives(worktreeId: string, tabId: string, offerFrom: RoomAsk | null): boolean {
  if (offerFrom) {
    offerTabHere(offerFrom, tabId)
  }
  return showRoomTab(worktreeId, tabId)
}
