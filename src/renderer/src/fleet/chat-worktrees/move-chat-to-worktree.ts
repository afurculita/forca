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

/** The chat's tab facts, or null when the tab is not a chat. */
export function chatTabFacts(
  tabId: string
): { sessionId: string; agent: string; worktreeId: string } | null {
  const found = findTabAndWorktree(useAppStore.getState().unifiedTabsByWorktree, tabId)
  const tab = found?.tab
  if (!found || tab?.contentType !== 'agent-session' || !tab.entityId || !tab.agentSessionAgent) {
    return null
  }
  return { sessionId: tab.entityId, agent: tab.agentSessionAgent, worktreeId: found.worktreeId }
}

/** Makes a child worktree, opens a new chat of the same agent there with this chat's draft, and
 *  closes this chat. Returns false when nothing moved (the worktree could not be made). */
export async function moveChatToOwnWorktree(tabId: string): Promise<boolean> {
  const facts = chatTabFacts(tabId)
  if (!facts || !isTuiAgent(facts.agent)) {
    return false
  }
  const childId = await createChatWorktree(facts.worktreeId)
  if (!childId) {
    return false
  }
  const fromScope = structuredAgentSessionDraftScopeKey(facts.sessionId)
  // The draft (text and images) follows once the new chat has its session id.
  whenNewChat(childId, (newSessionId) => {
    moveNativeChatComposerDraft(fromScope, structuredAgentSessionDraftScopeKey(newSessionId))
  })
  const result = launchAgentInNewTabWithOutcome({
    requestId: createNonSecureContextUuid(),
    agent: facts.agent,
    worktreeId: childId,
    requestedSurface: 'chat',
    beforeSurfaceOpen: () =>
      activateAndRevealWorktree(childId, {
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
