import type { KeybindingActionId } from '../../../shared/keybindings/types'
import { toggleAgentDriveOverview } from './agent-drive/AgentDriveOverview'
import { toggleFleetChatRoomTree } from './chat-rooms/chat-room-actions'
import { openQuickChat } from './chat-rooms/quick-chat/quick-chat-launch'
import { toggleRoomBottomPane } from './chat-rooms/room-bottom-pane'
import { stepFleetRoomHistory, toggleFleetRoomView } from './chat-rooms/room-key-actions'
import { toggleFleetRoomMap } from './chat-rooms/room-map-actions'
import { goToFleetSpace } from './spaces/space-actions'
import {
  evenOutActiveSplits,
  focusSplitOnSide,
  moveTabToSplitOnSide,
  toggleSplitZoom
} from './splits/split-actions'
import { toggleTabChat } from './tab-chat/tab-chat-actions'
import { toggleReadingMode } from './reading/reading-actions'
import { toggleVideoMode } from './video/video-actions'
import { toggleFocusPopover } from './focus/focus-actions'
import { toggleMiniPlayer } from './now-playing/mini-player-actions'
import { openDevPanelOnScreen } from './browser/dev-pill/dev-commands'
import { toggleCommandBoxWide } from './command-box/command-box-wide'

/**
 * Forca fork: the fork's workspace shortcuts, in one place so upstream's keydown handler keeps a
 * single seam line. True when one matched and acted; the caller then prevents the default.
 */
export function handleFleetWorkspaceShortcut(
  matchShortcut: (actionId: KeybindingActionId) => boolean
): boolean {
  return (
    // ⌘J in the open command box pops it out wide, and back (fleet/plans/command-box.md).
    ((matchShortcut('fleet.roomBottomPane') || matchShortcut('worktree.palette')) &&
      toggleCommandBoxWide()) ||
    // The tab tree of the chat room on screen.
    (matchShortcut('chatRoom.toggleTree') && toggleFleetChatRoomTree()) ||
    // Every page agents drive.
    (matchShortcut('fleet.agentPages') && toggleAgentDriveOverview()) ||
    // The spaces tree's filter box, or the All spaces sheet.
    (matchShortcut('fleet.goToSpace') && goToFleetSpace()) ||
    // The quick prompt for a new chat, over the chat on screen.
    (matchShortcut('fleet.quickChat') && openQuickChat()) ||
    // Split keys: zoom, even sizes, focus and move a tab by direction.
    (matchShortcut('fleet.split.zoom') && toggleSplitZoom()) ||
    (matchShortcut('fleet.split.evenOut') && evenOutActiveSplits()) ||
    (matchShortcut('fleet.split.focusLeft') && focusSplitOnSide('left')) ||
    (matchShortcut('fleet.split.focusRight') && focusSplitOnSide('right')) ||
    (matchShortcut('fleet.split.focusUp') && focusSplitOnSide('up')) ||
    (matchShortcut('fleet.split.focusDown') && focusSplitOnSide('down')) ||
    (matchShortcut('fleet.split.moveTabLeft') && moveTabToSplitOnSide('left')) ||
    (matchShortcut('fleet.split.moveTabRight') && moveTabToSplitOnSide('right')) ||
    (matchShortcut('fleet.split.moveTabUp') && moveTabToSplitOnSide('up')) ||
    (matchShortcut('fleet.split.moveTabDown') && moveTabToSplitOnSide('down')) ||
    // The floating chat over the tab on screen.
    (matchShortcut('fleet.tabChat') && toggleTabChat()) ||
    // The video panel of the video on screen, else the reading view of the page on screen.
    (matchShortcut('fleet.readingMode') && (toggleVideoMode() || toggleReadingMode())) ||
    // The dev panel of the local page on screen.
    (matchShortcut('fleet.devPanel') && openDevPanelOnScreen()) ||
    // The Focus popover in the title bar.
    (matchShortcut('fleet.focus') && toggleFocusPopover()) ||
    // The mini player over all apps, for what plays.
    (matchShortcut('fleet.miniPlayer') && toggleMiniPlayer()) ||
    // The bottom pane of the room on screen.
    (matchShortcut('fleet.roomBottomPane') && toggleRoomBottomPane()) ||
    // Back and forward through the room's views, and hide or show its view.
    (matchShortcut('fleet.room.back') && stepFleetRoomHistory(-1)) ||
    (matchShortcut('fleet.room.forward') && stepFleetRoomHistory(1)) ||
    (matchShortcut('fleet.room.toggleView') && toggleFleetRoomView()) ||
    (matchShortcut('fleet.room.map') && toggleFleetRoomMap())
  )
}
