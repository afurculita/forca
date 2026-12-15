import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import type { BrowserAgentActivityEvent } from '../../../../shared/browser/automation/browser-agent-activity-contract'
import { arrangeChatRoom, currentChatRoomView } from '../chat-rooms/chat-room-actions'
import { useChatRooms } from '../chat-rooms/chat-room-store'
import { findBrowserPageTab } from '../chat-rooms/tab-owner-resolve'
import { getChatTabOwner, useChatTabOwners } from '../chat-rooms/tab-owner-store'
import { isSharedTab, workspaceOwners } from '../chat-rooms/tab-owner-model'
import { findTab, whenTabsLand } from '../chat-rooms/workspace-tabs'
import type { ChatKey } from '../chat-rooms/tab-owner-model'
import { arrangeNow, roomClaim } from './agent-drive-room-model'
import { agentDisplayName, findChatTab, readChatFactsNow } from './use-agent-drive'
import { useAgentDrive } from './agent-drive-store'

// Forca fork: design 8. A page an agent drives lives in that chat's room, chat on the left and the
// page on the right (fleet/plans/agent-driven-tabs.md).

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
  const owner = getChatTabOwner(found.worktreeId, found.tab.id)
  const claim = roomClaim({
    owner,
    shared: isSharedTab(
      workspaceOwners(useChatTabOwners.getState().byWorkspace, found.worktreeId),
      found.tab.id
    ),
    chat,
    pageWorktreeId: found.worktreeId,
    chatWorktreeId: chatTab?.worktreeId ?? null
  })
  claimed.add(key)
  if (claim === 'none' || !chatTab) {
    return
  }
  const pageOnScreen = isTabOnScreen(found.worktreeId, found.tab.id)
  const roomOnScreen = currentChatRoomView(found.worktreeId)?.chat === chat
  useChatTabOwners.getState().link(found.worktreeId, found.tab.id, chat, 'agent')
  useChatRooms.getState().setOn(chat, true)
  if (!arrangeNow({ pageOnScreen, roomOnScreen })) {
    return
  }
  arrangeChatRoom(found.worktreeId, chatTab.id)
  showPageInRoom(found.worktreeId, chat, found.tab.id)
  if (pageOnScreen && !roomOnScreen) {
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
