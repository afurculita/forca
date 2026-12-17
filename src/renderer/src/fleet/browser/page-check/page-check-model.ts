import type { AgentMessageTarget } from '@/lib/agent-session/messaging/agent-message-target'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AgentStatusState } from '../../../../../shared/agent-status/contracts/agent-status-types'
import { chatPaneKeySessionId } from '../../../../../shared/agent-session/view/chat-pane-address'
import { isLocalPageUrl } from '../../../../../shared/fleet/local-pages'
import { parsePaneKey } from '../../../../../shared/workspace-layout/stable-pane-id'
import type { WorkspacePort } from '../../../../../shared/workspace/ports/workspace-ports'
import { findDevServerPort } from '../dev-badge/dev-badge-model'

// Forca fork (LOCAL-268): the pure parts of the page check after an agent's turn.

type StatusLike = {
  state: AgentStatusState
  interrupted?: boolean
  sessionBoundary?: boolean
}

/**
 * What a status change means for a pane's turn: it started working, it finished a turn, or it
 * stopped without finishing one (interrupted, or a new session). A pane seen for the first time
 * already done is no turn of ours.
 */
export function turnEdge(
  previous: AgentStatusState | undefined,
  entry: StatusLike
): 'start' | 'end' | 'cancel' | null {
  if (entry.state === 'working') {
    return previous === 'working' ? null : 'start'
  }
  if (entry.state !== 'done' || previous === undefined || previous === 'done') {
    return null
  }
  return entry.interrupted || entry.sessionBoundary ? 'cancel' : 'end'
}

/** Where a message for the agent in this pane goes: its chat, or its terminal. */
export function paneTarget(paneKey: string): AgentMessageTarget | null {
  const sessionId = chatPaneKeySessionId(paneKey)
  if (sessionId) {
    return { kind: 'structured-session', sessionId }
  }
  const parsed = parsePaneKey(paneKey)
  return parsed ? { kind: 'terminal', tabId: parsed.tabId, leafId: parsed.leafId } : null
}

type TabLike = { id: string; contentType?: string; entityId?: string | null }

/** This window's workspace whose tab holds this agent. Walks them all, so call it once per turn. */
export function paneWorktreeId(
  entry: { worktreeId?: string },
  target: AgentMessageTarget,
  tabsByWorktree: Readonly<Record<string, readonly TabLike[] | undefined>>
): string | null {
  if (entry.worktreeId) {
    return entry.worktreeId
  }
  for (const [worktreeId, tabs] of ownWorkspaceEntries(tabsByWorktree)) {
    const found = tabs?.some((tab) =>
      target.kind === 'structured-session'
        ? tab.contentType === 'agent-session' && tab.entityId === target.sessionId
        : tab.id === target.tabId || tab.entityId === target.tabId
    )
    if (found) {
      return worktreeId
    }
  }
  return null
}

export type PageToCheck = { browserPageId: string; url: string }

/**
 * The workspace's open local page whose server this workspace runs (as the dev badge finds it),
 * or null. Pages served by another workspace are left alone: this agent's edits are not theirs.
 */
export function localPageToCheck(
  browserTabs: readonly { id: string; url: string; activePageId?: string | null }[] | undefined,
  ports: readonly WorkspacePort[] | null | undefined,
  worktreeId: string
): PageToCheck | null {
  for (const tab of browserTabs ?? []) {
    if (!isLocalPageUrl(tab.url)) {
      continue
    }
    const port = findDevServerPort(tab.url, ports)
    if (port?.kind === 'workspace' && port.owner.worktreeId === worktreeId) {
      return { browserPageId: tab.activePageId ?? tab.id, url: tab.url }
    }
  }
  return null
}
