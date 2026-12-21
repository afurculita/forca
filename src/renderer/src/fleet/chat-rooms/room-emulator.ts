// Forca fork: the room's "Mobile emulator" buttons and upstream's emulator buttons (fleet/SEAMS.md).
// A workspace has one emulator. None open: it opens in the asked room and part, like a new tab.
// One open: it is shown where it lives, never taken; from another room, a toast offers "Move it here".
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { openMobileEmulatorTab } from '@/lib/simulator/launch/open-mobile-emulator-tab'
import { getSimulatorTabForWorktree } from '@/lib/simulator/tabs/ensure-simulator-tab'
import { currentChatRoomView, selectChatRoomTab } from './chat-room-actions'
import { isChatRoomOn } from './chat-room-model'
import { inAskedRoom, roomAsk, unhideRoomTabs, type RoomAsk } from './chat-room-new-tab'
import { useChatRooms } from './chat-room-store'
import { emulatorHome, roomEmulatorPane } from './room-emulator-placement'
import { canMoveTabIntoChat, moveTabIntoChat } from './room-move'
import { isSharedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'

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
 * Shows an open emulator in the room it lives in (that room comes on screen). Asked from a room it
 * does not live in, a toast offers to move it there. False when it lives outside any room.
 */
function showEmulatorWhereItLives(worktreeId: string, tabId: string, ask: RoomAsk | null): boolean {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const askedTab = ask ? tabs.find((tab) => tab.id === ask.chatTabId) : undefined
  const asked = askedTab ? chatKeyForTab(askedTab) : null
  const owner = owners.links[tabId]?.chat ?? null
  const { home, offerMove } = emulatorHome({
    owner,
    ownerIsRoom: owner !== null && isChatRoomOn(useChatRooms.getState(), owner),
    shared: isSharedTab(owners, tabId),
    asked
  })
  if (ask && asked && offerMove && canMoveTabIntoChat(worktreeId, tabId, asked)) {
    offerToMoveHere(ask, asked, tabId)
  }
  const homeTab = home ? tabs.find((tab) => chatKeyForTab(tab) === home) : undefined
  if (!homeTab) {
    return false
  }
  unhideRoomTabs(worktreeId, homeTab.id)
  selectChatRoomTab(worktreeId, homeTab.id, tabId)
  return true
}

function offerToMoveHere(ask: RoomAsk, chat: ChatKey, tabId: string): void {
  toast.message(
    translate('fleet.chatRooms.emulatorElsewhere', 'The mobile emulator is already open elsewhere'),
    {
      id: 'room-emulator-move-here',
      action: {
        label: translate('fleet.chatRooms.moveHere', 'Move it here'),
        onClick: () =>
          inAskedRoom(ask, (pane) => moveTabIntoChat(ask.worktreeId, tabId, chat, pane))
      }
    }
  )
}
