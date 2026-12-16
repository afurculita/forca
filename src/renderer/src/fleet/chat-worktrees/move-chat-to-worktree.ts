// Forca fork: move an empty chat into its own worktree, keeping its draft
// (fleet/plans/chat-worktrees.md, phase 2).
import { useAppStore } from '@/store'
import { findTabAndWorktree } from '@/store/slices/tabs/tab-group-state'
import { activateAndRevealWorktree } from '@/lib/workspace/activation/worktree-activation'
import { launchAgentInNewTabWithOutcome } from '@/lib/agent-session/launch/new-tab/launch-agent-in-new-tab'
import { structuredAgentSessionDraftScopeKey } from '@/components/native-chat/drafts/native-chat-draft-scope'
import { moveNativeChatComposerDraft } from '@/components/native-chat/drafts/native-chat-composer-draft-move'
import { isTuiAgent } from '../../../../shared/agent-launch/catalog/tui-agent-config'
import { createNonSecureContextUuid } from '../../../../shared/identifiers/non-secure-context-uuid'
import { createChatWorktree } from './chat-worktree-launch'
import { whenNewChat } from './when-new-chat'
import { mergeParentOf } from './merge-into-parent-action'
import { removeIfUnused } from './remove-unused-chat-worktree'

/** The chat's tab facts, or null when the tab is not a chat. */
type ChatTabFacts = { sessionId: string; agent: string; worktreeId: string }

export function chatTabFacts(tabId: string): ChatTabFacts | null {
  const found = findTabAndWorktree(useAppStore.getState().unifiedTabsByWorktree, tabId)
  const tab = found?.tab
  if (!found || tab?.contentType !== 'agent-session' || !tab.entityId || !tab.agentSessionAgent) {
    return null
  }
  return { sessionId: tab.entityId, agent: tab.agentSessionAgent, worktreeId: found.worktreeId }
}

/** Opens a new chat of the same agent in `targetId` with this chat's draft, and closes this chat. */
function moveChatInto(tabId: string, facts: ChatTabFacts, targetId: string): boolean {
  if (!isTuiAgent(facts.agent)) {
    return false
  }
  const fromScope = structuredAgentSessionDraftScopeKey(facts.sessionId)
  // The draft (text and images) follows once the new chat has its session id.
  whenNewChat(targetId, (newSessionId) => {
    moveNativeChatComposerDraft(fromScope, structuredAgentSessionDraftScopeKey(newSessionId))
  })
  const result = launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent: facts.agent,
    worktreeId: targetId,
    requestedSurface: 'chat',
    beforeSurfaceOpen: () =>
      activateAndRevealWorktree(targetId, {
        sidebarRevealBehavior: 'auto',
        providesInitialSurface: true
      }) !== false
  })
  if (!result || 'refused' in result) {
    return false
  }
  useAppStore.getState().closeUnifiedTab(tabId, {
    recordInteraction: false,
    preserveWorktreeSelection: true
  })
  return true
}

/** Makes a child worktree and moves this chat into it. False when nothing moved. */
export async function moveChatToOwnWorktree(tabId: string): Promise<boolean> {
  const facts = chatTabFacts(tabId)
  if (!facts || !isTuiAgent(facts.agent)) {
    return false
  }
  const childId = await createChatWorktree(facts.worktreeId)
  return childId ? moveChatInto(tabId, facts, childId) : false
}

/** Moves this chat back into the workspace its worktree came from, then removes the worktree if
 *  nothing was done in it. False when nothing moved. */
export async function moveChatBackToParent(tabId: string): Promise<boolean> {
  const facts = chatTabFacts(tabId)
  const parent = facts ? mergeParentOf(useAppStore.getState(), facts.worktreeId) : null
  if (!facts || !parent || !moveChatInto(tabId, facts, parent.parentId)) {
    return false
  }
  await removeIfUnused(facts.worktreeId, parent)
  return true
}
