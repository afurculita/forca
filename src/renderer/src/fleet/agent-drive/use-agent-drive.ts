import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import { useAppStore } from '@/store/index'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import type { AppState } from '@/store/types'
import { getAgentLabel } from '@/lib/agent-catalog/agent-catalog'
import { translate } from '@/i18n/i18n'
import type { AgentStatusState } from '../../../../shared/agent-status/contracts/agent-status-types'
import type { TerminalAgent } from '../../../../shared/agent-status/identity/terminal-agent'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { tabAgentPaneKey } from '../chat-rooms/chat-room-status'
import { useAgentDrive } from './agent-drive-store'
import { agentDriveState, type AgentDriveState, type PageDrive } from './agent-drive-model'

export type AgentDrive = {
  pageId: string
  state: AgentDriveState
  agent: TerminalAgent | null
  /** "Claude", "Codex", or "Agent" when the chat isn't known. */
  name: string
  action: string | null
  steps: string[]
  worktreeId: string | null
  /** The chat's own tab, to go back to it. */
  chatTabId: string | null
}

/** The tab showing a native chat, by its session id. */
export function findChatTab(
  state: Pick<AppState, 'unifiedTabsByWorktree'>,
  worktreeId: string | null,
  agentSessionId: string | null
): Tab | null {
  if (!agentSessionId) {
    return null
  }
  const match = (tab: Tab): boolean =>
    tab.contentType === 'agent-session' && tab.entityId === agentSessionId
  const local = worktreeId ? state.unifiedTabsByWorktree[worktreeId]?.find(match) : undefined
  if (local) {
    return local
  }
  for (const [, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const found = tabs.find(match)
    if (found) {
      return found
    }
  }
  return null
}

type ChatFacts = {
  status: AgentStatusState | null
  agent: string | null
  chatTabId: string | null
}

const NO_FACTS: ChatFacts = { status: null, agent: null, chatTabId: null }

type ChatFactState = Pick<AppState, 'unifiedTabsByWorktree' | 'agentStatusByPaneKey'>

function readChatFacts(state: ChatFactState, page: PageDrive | undefined): ChatFacts {
  const tab = page ? findChatTab(state, page.worktreeId, page.agentSessionId) : null
  if (!tab) {
    return NO_FACTS
  }
  const key = tabAgentPaneKey(state.agentStatusByPaneKey, tab)
  const entry = key ? state.agentStatusByPaneKey.get(key) : undefined
  return {
    status: entry?.state ?? null,
    agent: entry?.agentType ?? null,
    chatTabId: tab.id
  }
}

/** The page an agent drives among these, preferring one it drives right now. */
function pickPage(
  pages: Record<string, PageDrive>,
  pageIds: readonly string[]
): PageDrive | undefined {
  let found: PageDrive | undefined
  for (const id of pageIds) {
    const page = pages[id]
    if (page && (!found || (page.active && !found.active) || page.held)) {
      found = page
    }
  }
  return found
}

function knownAgent(agent: string | null): TerminalAgent | null {
  return isTuiAgent(agent) ? agent : null
}

export function agentDisplayName(agent: string | null): string {
  const known = knownAgent(agent)
  return known ? getAgentLabel(known) : translate('fleet.agentDrive.agent', 'Agent')
}

/** Builds what a tab or page shows; null when no agent drives it now. */
export function buildAgentDrive(
  page: PageDrive | undefined,
  facts: ChatFacts,
  now: number
): AgentDrive | null {
  const state = agentDriveState(page, facts.status, now)
  if (!page || !state) {
    return null
  }
  return {
    pageId: page.pageId,
    state,
    agent: knownAgent(facts.agent),
    name: agentDisplayName(facts.agent),
    action: page.action,
    steps: page.steps,
    worktreeId: page.worktreeId,
    chatTabId: facts.chatTabId
  }
}

/**
 * Forca fork: what an agent is doing on any of these pages (a browser tab's pages, or one page).
 * Null when no agent drives them and none just finished.
 */
export function useFleetAgentDrive(pageIds: readonly string[]): AgentDrive | null {
  const page = useAgentDrive((store) => pickPage(store.pages, pageIds))
  // The store's clock, so a "done" label that runs out re-renders.
  const now = useAgentDrive((store) => store.now)
  const status = useAppStoreFields(
    ['unifiedTabsByWorktree', 'agentStatusByPaneKey'],
    (state) => readChatFacts(state, page).status
  )
  const agent = useAppStoreFields(
    ['unifiedTabsByWorktree', 'agentStatusByPaneKey'],
    (state) => readChatFacts(state, page).agent
  )
  const chatTabId = useAppStoreFields(
    ['unifiedTabsByWorktree', 'agentStatusByPaneKey'],
    (state) => readChatFacts(state, page).chatTabId
  )
  return buildAgentDrive(page, { status, agent, chatTabId }, now)
}

/** Every page an agent drives or drove, newest first, for the overview. */
export function useAgentDrivePages(): PageDrive[] {
  const pages = useAgentDrive((store) => store.pages)
  return Object.values(pages).sort((a, b) => b.lastActedAt - a.lastActedAt)
}

export function readChatFactsNow(page: PageDrive): ChatFacts {
  return readChatFacts(useAppStore.getState(), page)
}
