// Forca fork: a chat's room as tab counts by kind, plus the ids its processes go by. The hover
// card (RoomStats) and the sidebar row's glance (RoomRowGlance) both read it.
import { useMemo } from 'react'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { chatPaneKeySessionId } from '../../../../shared/agent-session/view/chat-pane-address'
import { useChatTabForPane } from '../chat-rooms/ChatRoomTree'
import { roomTabSection, type RoomTabSection } from '../chat-rooms/chat-room-model'
import { chatKeyForTab } from '../chat-rooms/tab-owner-resolve'
import { useChatOpenTabIds } from '../chat-rooms/tab-owner-store'

export type RoomTabCounts = Record<RoomTabSection, number>

export type RoomTabs = {
  counts: RoomTabCounts
  tabIds: ReadonlySet<string>
  agentSessionIds: ReadonlySet<string>
  /** The room's pages, by their browser tab ids. */
  pageIds: readonly string[]
}

/** The room's tabs by kind, and the ids its processes go by. */
export function useRoomTabs(agent: DashboardAgentRow): RoomTabs {
  const worktreeId = agent.tab.worktreeId
  const chatTab = useChatTabForPane(worktreeId, agent.paneKey)
  const chat = chatTab ? chatKeyForTab(chatTab) : null
  const ownedIds = useChatOpenTabIds(worktreeId, chat)
  const tabs = useAppStoreKey('unifiedTabsByWorktree', (all) => all[worktreeId])
  return useMemo(() => {
    const counts: RoomTabCounts = { pages: 0, terminals: 0, changes: 0, files: 0 }
    // The chat's own terminal (a CLI chat) counts too; its pane key names the terminal.
    const tabIds = new Set<string>([agent.tab.id])
    const sessionId = chatPaneKeySessionId(agent.paneKey)
    const agentSessionIds = new Set<string>(sessionId ? [sessionId] : [])
    const pageIds: string[] = []
    if (chatTab) {
      tabIds.add(chatTab.id).add(chatTab.entityId)
      if (chatTab.contentType === 'agent-session') {
        agentSessionIds.add(chatTab.entityId)
      }
    }
    for (const id of ownedIds) {
      const tab = tabs?.find((entry) => entry.id === id)
      if (!tab) {
        continue
      }
      const section = roomTabSection(tab.contentType)
      if (section) {
        counts[section] += 1
      }
      if (tab.contentType === 'browser') {
        pageIds.push(tab.entityId)
      }
      if (tab.contentType === 'terminal') {
        tabIds.add(tab.id).add(tab.entityId)
      } else if (tab.contentType === 'agent-session') {
        agentSessionIds.add(tab.entityId)
      }
    }
    return { counts, tabIds, agentSessionIds, pageIds }
  }, [agent.tab.id, agent.paneKey, chatTab, ownedIds, tabs])
}
