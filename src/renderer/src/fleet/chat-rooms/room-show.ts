import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { translate } from '@/i18n/i18n'
import { activateAndRevealWorkspace } from '@/lib/workspace/activation/worktree-activation'
import { liveTabTitle } from './chat-chips-model'
import { arrangeChatRoom, currentChatRoomView, moveTabsToGroup } from './chat-room-actions'
import { inAskedRoom, unhideRoomTabs, type RoomAsk } from './chat-room-new-tab'
import { useChatRooms } from './chat-room-store'
import { isChatTab } from './room-move-model'
import { isRoomSidePane, roomRightPanes } from './room-right-panes'
import { canMoveTabIntoChat, moveTabIntoChat } from './room-move'
import { shareTabWithAllRooms } from './shared-tab-actions'
import { cuedPanes, cueSplitPartForRow } from './split-part-cue'
import { isSharedTab, roomOfOwnedTab, workspaceOwners, type ChatKey } from './tab-owner-model'
import { chatKeyForTab } from './tab-owner-resolve'
import { useChatTabOwners } from './tab-owner-store'
import { findTab } from './workspace-tabs'
import { freshToast } from './fresh-toast'
import { dropStartBoxAsk } from '../start-box/start-box-ask'
import { ownerHasRoom } from './room-placement-model'

// Forca fork (fleet/plans/rooms-simplify.md, rule 7, step 4): one way to show a tab. Clicking a tab
// anywhere shows it where it lives: a room's tab brings its room, a Tabs tab shows alone. Sidebar
// rows, tab keys, room history, links, the Start box, the ⌘J palette, notification clicks and the
// emulator buttons all call showTab (or its room half, showRoomTab).

function chatTabIdOf(worktreeId: string, chat: ChatKey): string | null {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  return tabs.find((tab) => chatKeyForTab(tab) === chat)?.id ?? null
}

/**
 * The chat tab of the room a tab lives in: the room that owns it, or for a Shared tab the room on
 * screen. Null for a chat itself, a Tabs tab (no owner), or a tab of a chat that is not a room.
 */
export function roomOfTab(worktreeId: string, tabId: string): string | null {
  const tab = findTab(useAppStore.getState(), worktreeId, tabId)
  // Not chatKeyForTab: it gives every terminal a key, and a room's own terminal is not a chat.
  if (!tab || isChatTab(tab, useChatRooms.getState())) {
    return null
  }
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  // A Tabs tab has no room: no need to work out the room on screen.
  if (!owners.links[tabId] && !isSharedTab(owners, tabId)) {
    return null
  }
  // The same test new tabs use (placeNewTab): a native chat counts as a room before it is saved as one.
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const room = roomOfOwnedTab(
    owners,
    tabId,
    (chat) => ownerHasRoom(tabs, useChatRooms.getState(), chat),
    currentChatRoomView(worktreeId)?.chat ?? null
  )
  return room ? chatTabIdOf(worktreeId, room) : null
}

/**
 * Brings the room of `chatTabId` on screen with its tabs shown, and selects `tabId` in its part.
 * Remembered as that part's last tab.
 */
function showInRoom(worktreeId: string, chatTabId: string, tabId: string): void {
  unhideRoomTabs(worktreeId, chatTabId)
  const state = useAppStore.getState()
  const chatTab = findTab(state, worktreeId, chatTabId)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  if (!chat) {
    return
  }
  const view = currentChatRoomView(worktreeId)
  const groupId = findTab(state, worktreeId, tabId)?.groupId
  const parts = view ? roomRightPanes(state.layoutByWorktree[worktreeId], view) : []
  // A tab already in one of the room's parts is selected where it is.
  if (view?.chatTabId === chatTabId && groupId && parts.includes(groupId)) {
    state.activateTab(tabId, { worktreeId })
    return
  }
  // The room comes on screen (or gathers its tabs), then shows this tab, its part's last one.
  const part =
    groupId && parts.includes(groupId) ? groupId : useChatRooms.getState().panes[worktreeId]?.right
  useChatRooms
    .getState()
    .setLastTab(chat, tabId, (id) => findTab(state, worktreeId, id)?.groupId === part)
  arrangeChatRoom(worktreeId, chatTabId, { select: tabId })
}

/**
 * Shows a tab that lives in a room (its own, or a Shared one) in that room. False, doing nothing,
 * for any other tab: callers then show it their own way.
 */
export function showRoomTab(worktreeId: string, tabId: string): boolean {
  const room = roomOfTab(worktreeId, tabId)
  if (!room) {
    return false
  }
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  // A room in the split on screen: the split stays and the room's card gets the cue.
  cueSplitPartForRow(worktreeId, tabId)
  showInRoom(worktreeId, room, tabId)
  return true
}

function showRoomTabOf(worktreeId: string, contentType: TabContentType, entityId: string): boolean {
  const tabs = useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []
  const tab = tabs.find((entry) => entry.contentType === contentType && entry.entityId === entityId)
  return tab ? showRoomTab(worktreeId, tab.id) : false
}

/** showRoomTab for a web page tab, by its browser tab id (the browser's own reveal paths). */
export function showRoomPage(worktreeId: string, browserTabId: string): boolean {
  return showRoomTabOf(worktreeId, 'browser', browserTabId)
}

/** showRoomTab for a terminal tab, by its terminal id (notification clicks). */
export function showRoomTerminal(worktreeId: string, terminalId: string): boolean {
  return showRoomTabOf(worktreeId, 'terminal', terminalId)
}

type OpenTabResult =
  | { worktreeId: string; tabId: string }
  | { worktreeId: string; workspaceId: string }

/**
 * Seam for the Start box's open-tab results (TabBarCreateEntry.tsx): a room's tab (or page, by its
 * browser tab id) shows in its room, and the result says so. Any other goes to upstream's `show`.
 */
export function showRoomTabResult<R extends OpenTabResult, O>(
  result: R,
  show: (result: R) => O
): O | { status: 'activated'; focus: null } {
  // An open tab makes no new one: the box's pick must not claim the next new tab.
  dropStartBoxAsk()
  const shown =
    'tabId' in result
      ? showRoomTab(result.worktreeId, result.tabId)
      : showRoomPage(result.worktreeId, result.workspaceId)
  return shown ? { status: 'activated', focus: null } : show(result)
}

/**
 * Shows a tab where it lives. A room's tab brings its room; a Tabs tab (or a chat) shows alone; a
 * part of the split on screen keeps the split and takes focus. False when the tab is gone.
 */
export function showTab(worktreeId: string, tabId: string): boolean {
  const tab = findTab(useAppStore.getState(), worktreeId, tabId)
  if (!tab) {
    return false
  }
  if (showRoomTab(worktreeId, tabId)) {
    return true
  }
  if (useAppStore.getState().activeWorktreeId !== worktreeId) {
    activateAndRevealWorkspace(worktreeId)
  }
  const inSplit = cuedPanes(worktreeId, tabId).length > 0
  cueSplitPartForRow(worktreeId, tabId)
  useAppStore.getState().activateTab(tabId, { worktreeId })
  if (inSplit) {
    useAppStore.getState().focusGroup(worktreeId, tab.groupId)
  }
  return true
}

/** The name of the room a tab lives in, as its chat's tab shows it. */
function roomNameOf(worktreeId: string, tabId: string): string {
  const owner = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId).links[tabId]
  const chatTabId = owner ? chatTabIdOf(worktreeId, owner.chat) : null
  const state = useAppStore.getState()
  const chatTab = chatTabId ? findTab(state, worktreeId, chatTabId) : undefined
  return chatTab
    ? liveTabTitle(chatTab, state.browserTabsByWorktree[worktreeId])
    : translate('fleet.chatRooms.show.otherRoom', 'another room')
}

/**
 * Rule 7: asked from a room (`ask`) for a tab that lives in another room, in a way that would put
 * it beside this chat. Nothing is refused silently: a toast says where it lives and offers "Move it
 * here" (into the asked room and part) and "Share with all rooms".
 */
export function offerTabHere(ask: RoomAsk, tabId: string): void {
  const { worktreeId } = ask
  const askedTab = findTab(useAppStore.getState(), worktreeId, ask.chatTabId)
  const asked = askedTab ? chatKeyForTab(askedTab) : null
  if (!asked) {
    return
  }
  const move = canMoveTabIntoChat(worktreeId, tabId, asked)
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  const inTabs = !owners.links[tabId] && !isSharedTab(owners, tabId)
  const title = inTabs
    ? translate('fleet.chatRooms.show.livesInTabs', 'This lives in Tabs')
    : translate('fleet.chatRooms.show.livesIn', 'This lives in {{room}}', {
        room: roomNameOf(worktreeId, tabId)
      })
  freshToast('lives-elsewhere', () =>
    toast.message(title, {
      ...(move
        ? {
            action: {
              label: translate('fleet.chatRooms.moveHere', 'Move it here'),
              onClick: () =>
                inAskedRoom(ask, (pane) => moveTabIntoChat(worktreeId, tabId, asked, pane))
            }
          }
        : {}),
      cancel: {
        label: translate('fleet.chatRooms.show.share', 'Share with all rooms'),
        onClick: () => {
          shareTabWithAllRooms(worktreeId, tabId)
          showTab(worktreeId, tabId)
        }
      }
    })
  )
}

/**
 * A chat's row clicked while the chat sits hidden on a room's right side, where it could never
 * show: it moves to the room's chat pane (through main, as a drag does), then `done` runs. False,
 * without calling `done`, when it is not there.
 */
export function bringChatOutOfRoomSide(
  worktreeId: string,
  tabId: string,
  done: () => void = () => {}
): boolean {
  const state = useAppStore.getState()
  const tab = findTab(state, worktreeId, tabId)
  const panes = useChatRooms.getState().panes[worktreeId]
  if (
    !tab ||
    !panes ||
    // Native chats only: a terminal on a room's right side is one of its views.
    tab.contentType !== 'agent-session' ||
    !isRoomSidePane(state.layoutByWorktree[worktreeId], panes, tab.groupId)
  ) {
    return false
  }
  moveTabsToGroup(worktreeId, [{ tabId: tab.id, groupId: panes.left }], () => {
    useAppStore.getState().activateTab(tab.id, { worktreeId })
    done()
  })
  return true
}
