import { useAppStore } from '@/store/index'
import type { AppState } from '@/store/types'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { bringAgentOpenedPageIntoRoom } from '../agent-drive/agent-drive-room-rule'
import { tabAgentState } from '../chat-rooms/chat-room-status'
import type { ChatKey } from '../chat-rooms/tab-owner-model'
import { whenBrowserStripTab } from '../chat-rooms/tab-owner-inherit'
import { chatKeyForTab } from '../chat-rooms/tab-owner-resolve'
import { sendToTabRoomAgent } from '../tab-chat/hand-to-agent'
import { startRoomAgentFor } from '../tab-chat/tab-chat-actions'
import { actionPrompt, type LinkAction } from './link-actions'

/**
 * Forca fork (fleet/plans/link-routing.md, step 5): a review comment or a failed run lands in the
 * room of the chat that made the pull request, and its chip button hands the link to that chat.
 * An error link's button starts a new chat that owns the page.
 */

function agentChat(state: AppState, tab: Tab): ChatKey | null {
  if (tab.contentType === 'agent-session') {
    return chatKeyForTab(tab)
  }
  return tab.contentType === 'terminal' && tabAgentState(state.agentStatusByPaneKey, tab) !== null
    ? chatKeyForTab(tab)
    : null
}

/**
 * The chat that made a workspace's pull request: the tab that printed its link (newest first),
 * if it is still open. Else the workspace's only agent chat, as in a chat's own worktree.
 */
export function pullRequestChat(
  state: AppState,
  worktreeId: string,
  number: number | null
): ChatKey | null {
  const worktree = state.getKnownWorktreeById(worktreeId)
  const tabs = state.unifiedTabsByWorktree[worktreeId] ?? []
  const prNumber = number ?? worktree?.linkedPR ?? null
  const item = worktree?.linkedItems?.find(
    (linked) => linked.provider === 'github' && linked.type === 'pr' && linked.number === prNumber
  )
  for (const origin of (item?.origins ?? []).toReversed()) {
    const tab = tabs.find((candidate) => candidate.id === origin.tabId)
    const chat = tab ? agentChat(state, tab) : null
    if (chat) {
      return chat
    }
  }
  const chats = tabs.map((tab) => agentChat(state, tab)).filter((chat) => chat !== null)
  return chats.length === 1 ? (chats[0] ?? null) : null
}

/** Puts a page the link just opened into the pull request chat's room, once its tab is there. */
export function placeInPullRequestRoom(
  worktreeId: string,
  browserTabId: string,
  action: LinkAction
): void {
  if (action.kind === 'error') {
    return
  }
  const chat = pullRequestChat(useAppStore.getState(), worktreeId, action.number)
  if (chat) {
    whenBrowserStripTab(worktreeId, browserTabId, (tabId) =>
      bringAgentOpenedPageIntoRoom(worktreeId, tabId, chat)
    )
  }
}

/**
 * The chip button. A review comment or a failed run goes to the chat that owns the page (the pull
 * request's chat), or to a new room agent when none does; an error always starts a new chat.
 */
export async function runLinkAction(
  action: LinkAction,
  url: string,
  worktreeId: string,
  pageTabId: string
): Promise<void> {
  const tab = (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).find(
    (candidate) => candidate.id === pageTabId
  )
  if (!tab) {
    return
  }
  const prompt = actionPrompt(action, url)
  if (action.kind === 'error') {
    startRoomAgentFor(tab, prompt)
    return
  }
  await sendToTabRoomAgent(tab, prompt)
}

/** The strip tab of a browser page, for the chip button, once it exists. */
export function stripTabOf(worktreeId: string, browserTabId: string): string | null {
  return (
    (useAppStore.getState().unifiedTabsByWorktree[worktreeId] ?? []).find(
      (entry) => entry.contentType === 'browser' && entry.entityId === browserTabId
    )?.id ?? null
  )
}
