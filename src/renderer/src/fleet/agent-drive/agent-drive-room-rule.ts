import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import type { BrowserAgentActivityEvent } from '../../../../shared/browser/automation/browser-agent-activity-contract'
import { arrangeChatRoom, currentChatRoomView } from '../chat-rooms/chat-room-actions'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { isChatRoomOn } from '../chat-rooms/chat-room-model'
import { chatKeyForTab, findBrowserPageTab } from '../chat-rooms/tab-owner-resolve'
import { getChatTabOwner, useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { isSharedTab, workspaceOwners } from '../chat-rooms/tab-owner-model'
import { findTab, whenTabsLand } from '../chat-rooms/workspace-tabs'
import type { ChatKey } from '../chat-rooms/tab-owner-model'
import { arrangeNow, roomClaim } from './agent-drive-room-model'
import { agentDisplayName, findChatTab, readChatFactsNow } from './use-agent-drive'
import { useAgentDrive } from './agent-drive-store'

// Forca fork: design 8. A page an agent opens or drives lives in that chat's room, chat on the left
// and the page on the right (fleet/plans/agent-driven-tabs.md).

/** Pages already pulled in this session, so a person who drags one out again keeps it out. */
const claimed = new Set<string>()

function isTabOnScreen(worktreeId: string, tabId: string): boolean {
  const state = useAppStore.getState()
  if (state.activeWorktreeId !== worktreeId) {
    return false
  }
  const tab = findTab(state, worktreeId, tabId)
  const group = tab
    ? state.groupsByWorktree[worktreeId]?.find((entry) => entry.id === tab.groupId)
    : undefined
  return group?.activeTabId === tabId
}

function roomShowsAnotherView(worktreeId: string, right: string, pageTabId: string): boolean {
  const shown = useAppStore
    .getState()
    .groupsByWorktree[worktreeId]?.find((group) => group.id === right)?.activeTabId
  return Boolean(shown) && shown !== pageTabId
}

/** Shows the page on the room's right once the layout has moved it there. */
function showPageInRoom(worktreeId: string, chat: ChatKey, pageTabId: string): void {
  whenTabsLand(
    (state) => {
      const right = useChatRooms.getState().panes[worktreeId]?.right
      return right !== undefined && findTab(state, worktreeId, pageTabId)?.groupId === right
    },
    () => {
      if (currentChatRoomView(worktreeId)?.chat === chat) {
        useAppStore.getState().activateTab(pageTabId, { worktreeId, recordFocus: false })
      }
    }
  )
}

/**
 * Makes the chat a room with the page in it. Lays the room out now when the person is looking at
 * the page or the chat; otherwise it lays out when they open the chat.
 */
function joinChatRoom(
  worktreeId: string,
  pageTabId: string,
  chat: ChatKey,
  chatTabId: string
): { pageOnScreen: boolean; chatOnScreen: boolean } {
  const pageOnScreen = isTabOnScreen(worktreeId, pageTabId)
  const room = currentChatRoomView(worktreeId)
  const chatOnScreen = isTabOnScreen(worktreeId, chatTabId) || room?.chat === chat
  // A room already showing a view keeps it: the page waits in the tree with its new dot
  // (fleet/plans/room-tree.md, step 5). An empty room shows the page.
  const keepShown =
    !pageOnScreen && room?.chat === chat && roomShowsAnotherView(worktreeId, room.right, pageTabId)
  useChatTabOwners.getState().link(worktreeId, pageTabId, chat, 'agent')
  useChatRooms.getState().setOn(chat, true)
  if (arrangeNow({ pageOnScreen, chatOnScreen })) {
    arrangeChatRoom(worktreeId, chatTabId, { show: false })
    if (!keepShown) {
      showPageInRoom(worktreeId, chat, pageTabId)
    }
  }
  return { pageOnScreen, chatOnScreen }
}

/**
 * A page an agent just opened (`orca tab create`) goes straight into its chat's room. The chat
 * must be in the page's workspace, since a room only shows its own workspace's tabs.
 */
export function bringAgentOpenedPageIntoRoom(
  worktreeId: string,
  pageTabId: string,
  chat: ChatKey
): void {
  const owners = workspaceOwners(useChatTabOwners.getState().byWorkspace, worktreeId)
  if (isSharedTab(owners, pageTabId)) {
    return
  }
  const chatTab = useAppStore
    .getState()
    .unifiedTabsByWorktree[worktreeId]?.find((tab) => chatKeyForTab(tab) === chat)
  if (!chatTab) {
    return
  }
  // The drive rule that follows has nothing left to do, and a page dragged out later stays out.
  claimed.add(`${pageTabId}\0${chat}`)
  joinChatRoom(worktreeId, pageTabId, chat, chatTab.id)
}

export function applyAgentDriveRoomRule(event: BrowserAgentActivityEvent): void {
  if (!event.active || !event.agentSessionId) {
    return
  }
  const state = useAppStore.getState()
  const found = findBrowserPageTab(state, event.browserPageId)
  if (!found) {
    return
  }
  const chat: ChatKey = `session:${event.agentSessionId}`
  const key = `${found.tab.id}\0${chat}`
  if (claimed.has(key)) {
    return
  }
  const chatTab = findChatTab(state, found.worktreeId, event.agentSessionId)
  const claim = roomClaim({
    owner: getChatTabOwner(found.worktreeId, found.tab.id),
    shared: isSharedTab(
      workspaceOwners(useChatTabOwners.getState().byWorkspace, found.worktreeId),
      found.tab.id
    ),
    chat,
    roomOn: isChatRoomOn(useChatRooms.getState(), chat),
    pageWorktreeId: found.worktreeId,
    chatWorktreeId: chatTab?.worktreeId ?? null
  })
  claimed.add(key)
  if (claim === 'none' || !chatTab) {
    return
  }
  const { pageOnScreen, chatOnScreen } = joinChatRoom(
    found.worktreeId,
    found.tab.id,
    chat,
    chatTab.id
  )
  if (pageOnScreen && !chatOnScreen) {
    const page = useAgentDrive.getState().pages[event.browserPageId]
    const name = agentDisplayName(page ? readChatFactsNow(page).agent : null)
    toast(
      translate(
        'fleet.agentDrive.room.moved',
        '{{name}} is using this page, so it moved next to the chat.',
        { name }
      )
    )
  }
}
