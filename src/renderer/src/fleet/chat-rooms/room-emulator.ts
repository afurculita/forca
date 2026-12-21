// Forca fork: "+" → "Mobile emulator" in a room's menus (room-emulator-placement.ts has the rules).
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import { openMobileEmulatorTab } from '@/lib/simulator/launch/open-mobile-emulator-tab'
import { getSimulatorTabForWorktree } from '@/lib/simulator/tabs/ensure-simulator-tab'
import { currentChatRoomView } from './chat-room-actions'
import { useChatRooms } from './chat-room-store'
import { bringEmulatorIntoRoom } from './room-emulator-placement'

/**
 * "+" → "Mobile emulator" in a room: opens it in `pane` (a right-side part; the main right pane by
 * default). A workspace has one emulator, so one open elsewhere moves into the room instead.
 */
export function openRoomEmulator(worktreeId: string, pane?: string): void {
  const view = currentChatRoomView(worktreeId)
  if (!view) {
    return
  }
  useChatRooms.getState().setAllTabsFor(null)
  const existing = getSimulatorTabForWorktree(worktreeId)
  if (existing) {
    if (!bringEmulatorIntoRoom(worktreeId, existing.id)) {
      useAppStore.getState().activateTab(existing.id, { worktreeId })
    }
    return
  }
  void openMobileEmulatorTab(worktreeId, {
    placement: 'activeGroup',
    targetGroupId: pane ?? view.right
  }).catch((error: unknown) => {
    toast.error(
      error instanceof Error
        ? error.message
        : translate('fleet.chatRooms.newEmulatorFailed', 'Could not open the mobile emulator')
    )
  })
}
