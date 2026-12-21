// Forca fork: the room's "Mobile emulator" buttons and upstream's emulator buttons (fleet/SEAMS.md).
// A workspace has one emulator. None open: it opens in the asked room and part, like a new tab.
// One open: it is shown where it lives (showTab), never taken; from another room, a toast offers
// "Move it here".
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { openMobileEmulatorTab } from '@/lib/simulator/launch/open-mobile-emulator-tab'
import { getSimulatorTabForWorktree } from '@/lib/simulator/tabs/ensure-simulator-tab'
import { currentChatRoomView } from './chat-room-actions'
import { inAskedRoom, roomAsk, type RoomAsk } from './chat-room-new-tab'
import { offersMoveHere, roomEmulatorPane } from './room-emulator-placement'
import { offerTabHere, showRoomTab } from './room-show'
import { isSharedTab, workspaceOwners } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'

/** "Mobile emulator" in a room's "+" menus and empty side. */
export function openRoomEmulator(ask: RoomAsk): void {
  const existing = getSimulatorTabForWorktree(ask.worktreeId)
  if (existing) {
    if (!showEmulatorWhereItLives(ask.worktreeId, existing.id, ask)) {
      useAppStore.getState().activateTab(existing.id, { worktreeId: ask.worktreeId })
    }
    return
  }
  inAskedRoom(ask, (pane) => {
    void openMobileEmulatorTab(ask.worktreeId, {
      placement: 'activeGroup',
      targetGroupId: pane
    }).catch((error: unknown) => {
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
  const existing = getSimulatorTabForWorktree(worktreeId)
  if (!existing) {
    return false
  }
  const view = currentChatRoomView(worktreeId)
  const pane = view ? roomEmulatorPane(worktreeId, from) : null
  return showEmulatorWhereItLives(
    worktreeId,
    existing.id,
    view && pane ? roomAsk(view, pane) : null
  )
}

/**
 * Shows an open emulator where it lives (showTab: its room comes on screen). Asked from a room it
 * does not live in, a toast offers to move it there. False when it lives outside any room.
 */
function showEmulatorWhereItLives(worktreeId: string, tabId: string, ask: RoomAsk | null): boolean {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const askedTab = ask ? findTab(useAppStore.getState(), worktreeId, ask.chatTabId) : undefined
  const asked = askedTab ? chatKeyForTab(askedTab) : null
  const owner = owners.links[tabId]?.chat ?? null
  if (ask && offersMoveHere({ owner, shared: isSharedTab(owners, tabId), asked })) {
    offerTabHere(ask, tabId)
  }
  return showRoomTab(worktreeId, tabId)
}
