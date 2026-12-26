import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { DashboardAgentRow } from '@/lib/agent-status/presentation/dashboard-agent-row'
import { detectLanguage } from '../../../../../shared/editor-language/editor-language-detect'
import { chatPaneKeySessionId } from '../../../../../shared/agent-session/view/chat-pane-address'
import {
  workspaceOwners,
  type ChatKey,
  type TabOwnersByWorkspace
} from '../../chat-rooms/tab-owner-model'
import { chatKeyForTab, closedTabSnapshot } from '../../chat-rooms/tab-owner-resolve'
import { useChatTabOwners } from '../../chat-rooms/tab-owner-store'
import { closeChipTab, relativeToWorkspace } from '../../chat-rooms/chat-chips-actions'
import { whenBrowserStripTab } from '../../chat-rooms/workspace-tabs'
import { tabLastSeen } from './left-open'
import type { TidyCandidate } from './tab-tidy'
import { isTasksTabEntry } from '../../trackers/tasks-tab/tasks-tab-fixed'

function withoutHash(url: string): string {
  const at = url.indexOf('#')
  return at === -1 ? url : url.slice(0, at)
}

/** Every tab of these workspaces that a clear could look at: all but chats themselves. */
export function tidyCandidates(
  state: AppState,
  worktreeIds: readonly string[],
  owners: TabOwnersByWorkspace,
  kept: Readonly<Record<string, true>>
): TidyCandidate[] {
  return worktreeIds.flatMap((worktreeId) => {
    const pages = state.browserTabsByWorktree[worktreeId] ?? []
    const links = workspaceOwners(owners, worktreeId).links
    const onScreen = new Set(
      worktreeId === state.activeWorktreeId
        ? (state.groupsByWorktree[worktreeId] ?? []).map((group) => group.activeTabId)
        : []
    )
    return (
      (state.unifiedTabsByWorktree[worktreeId] ?? [])
        .filter((tab) => tab.contentType !== 'agent-session' && tab.contentType !== 'room')
        // The workspace's Tasks tab is fixed (FOR-543).
        .filter((tab) => !isTasksTabEntry(pages, tab))
        .map((tab): TidyCandidate => {
          const page =
            tab.contentType === 'browser'
              ? pages.find((candidate) => candidate.id === tab.entityId)
              : undefined
          return {
            worktreeId,
            tabId: tab.id,
            contentType: tab.contentType,
            address: page
              ? withoutHash(page.url)
              : tab.contentType === 'browser'
                ? null
                : tab.entityId,
            lastSeen: tabLastSeen(tab),
            shown: onScreen.has(tab.id),
            kept:
              tab.isPinned === true ||
              (tab.contentType === 'browser' && kept[tab.entityId] === true),
            owner: links[tab.id]?.chat ?? null
          }
        })
    )
  })
}

/** The open chats still working or waiting on you: their tabs are in use. */
export function busyChatKeys(state: AppState, chats: readonly DashboardAgentRow[]): Set<ChatKey> {
  const busy = new Set<ChatKey>()
  for (const row of chats) {
    if (row.state !== 'working' && row.state !== 'waiting' && row.state !== 'blocked') {
      continue
    }
    const tabs = state.unifiedTabsByWorktree[row.tab.worktreeId] ?? []
    const sessionId = chatPaneKeySessionId(row.paneKey)
    const terminalId = row.paneKey.split(':')[0] ?? ''
    const chatTab = tabs.find((tab) =>
      sessionId !== null
        ? tab.contentType === 'agent-session' && tab.entityId === sessionId
        : tab.contentType === 'terminal' && (tab.entityId === terminalId || tab.id === terminalId)
    )
    const key = chatTab ? chatKeyForTab(chatTab) : null
    if (key) {
      busy.add(key)
    }
  }
  return busy
}

type Closed = ReturnType<typeof closedTabSnapshot> & {
  worktreeId: string
  owner: { chat: ChatKey; by: 'agent' | 'user' } | null
}

/** Opens closed pages and files again, back in their chats. Terminals cannot come back. */
function reopen(closed: readonly Closed[]): void {
  const state = useAppStore.getState()
  for (const tab of closed) {
    if (tab.kind === 'browser' && tab.url) {
      const created = state.createBrowserTab(tab.worktreeId, tab.url, {
        title: tab.title,
        activate: false
      })
      if (tab.owner) {
        const { chat, by } = tab.owner
        whenBrowserStripTab(tab.worktreeId, created.id, (tabId) =>
          useChatTabOwners.getState().link(tab.worktreeId, tabId, chat, by)
        )
      }
    } else if ((tab.kind === 'editor' || tab.kind === 'diff') && tab.path) {
      const relativePath = relativeToWorkspace(state, tab.worktreeId, tab.path)
      const language = detectLanguage(relativePath)
      if (tab.kind === 'diff') {
        state.openDiff(tab.worktreeId, tab.path, relativePath, language, false)
      } else {
        state.openFile({
          filePath: tab.path,
          relativePath,
          worktreeId: tab.worktreeId,
          language,
          mode: 'edit'
        })
      }
    }
  }
}

/** Closes the tabs and offers Undo, which opens the pages and files again. */
export function closeTabsWithUndo(tabs: readonly TidyCandidate[], message: string): void {
  if (tabs.length === 0) {
    return
  }
  const state = useAppStore.getState()
  const owners = useChatTabOwners.getState().byWorkspace
  const now = Date.now()
  const closed: Closed[] = []
  for (const candidate of tabs) {
    const tab = state.unifiedTabsByWorktree[candidate.worktreeId]?.find(
      (entry) => entry.id === candidate.tabId
    )
    if (!tab) {
      continue
    }
    const link = workspaceOwners(owners, candidate.worktreeId).links[tab.id]
    closed.push({
      ...closedTabSnapshot(state, tab, now),
      worktreeId: candidate.worktreeId,
      owner: link ? { chat: link.chat, by: link.by } : null
    })
    closeChipTab(candidate.worktreeId, tab.id)
  }
  toast(message, {
    duration: 10_000,
    action: { label: 'Undo', onClick: () => reopen(closed) }
  })
}
