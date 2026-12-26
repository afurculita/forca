// Forca fork (FOR-423): forca:// URLs for places inside workspaces: chats, bots, workspaces and
// terminals. Open tabs are activated the way Cmd-J activates them; a closed chat reopens the way
// AI Vault's history opens one (it finds the chat by session id and shows it, starting nothing).
import { useAppStore } from '@/store/index'
import { ownWorkspaceEntries } from '@/lib/workspace/ownership/own-workspace-entries'
import type { AppState } from '@/store/types'
import { activateAndRevealWorktreeWithOutcome } from '@/lib/workspace/activation/worktree-activation'
import { activateWorkspaceTabPaletteResult } from '@/lib/workspace/search/tabs/workspace-tab-palette-activation'
import { activateAiVaultStructuredSession } from '@/lib/agent-session/open/activate-ai-vault-structured-session'
import { targetBotLinkItem } from '@/lib/agent-session/open/bot-link-item-target'
import type { BotDeepLink } from '../../../../shared/bot-deep-link'
import type { Tab, TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { gone, goneQuietly, OPENED, type NavigateOutcome } from './forca-url-outcome'
import { showRoomTab } from '../chat-rooms/room-show'

type PlaceTabType = Extract<TabContentType, 'agent-session' | 'terminal'>
type FoundTab = { worktreeId: string; tab: Tab; contentType: PlaceTabType }

export function findTab(
  state: Pick<AppState, 'unifiedTabsByWorktree'>,
  contentType: PlaceTabType,
  id: string
): FoundTab | null {
  for (const [worktreeId, tabs] of ownWorkspaceEntries(state.unifiedTabsByWorktree)) {
    const tab = tabs.find(
      (candidate) =>
        candidate.contentType === contentType && (candidate.entityId === id || candidate.id === id)
    )
    if (tab) {
      return { worktreeId, tab, contentType }
    }
  }
  return null
}

export function activateFound({ worktreeId, tab, contentType }: FoundTab): boolean {
  // A room's tab shows in its room (rooms-simplify.md rule 7).
  if (showRoomTab(worktreeId, tab.id)) {
    return true
  }
  const result = activateWorkspaceTabPaletteResult({
    contentType,
    entityId: tab.entityId,
    groupId: tab.groupId,
    tabId: tab.id,
    worktreeId
  })
  // Blocked: the workspace refused to open and said why.
  return result.status !== 'failed'
}

export async function openChatUrl(
  sessionId: string,
  itemId: string | null
): Promise<NavigateOutcome> {
  // The chat scrolls to the item once it shows, as a bot link's item does.
  targetBotLinkItem(sessionId, itemId ?? undefined)
  const state = useAppStore.getState()
  const open = findTab(state, 'agent-session', sessionId)
  if (open && activateFound(open)) {
    return OPENED
  }
  // The workspace id only seeds old runtimes that cannot look a session up; current ones find the
  // chat's own workspace from its session id.
  const reopened = await activateAiVaultStructuredSession({
    structuredSession: { sessionId, workspaceId: state.activeWorktreeId ?? '' }
  })
  // A failed reopen already showed why ("This chat is gone", "can't reach the host", …).
  return reopened ? OPENED : goneQuietly('chat')
}

/**
 * A bot link, read in the renderer. Main resolves a pasted `orca://bot/…` link's conversation
 * against its own store; here a conversation link with a session opens that chat, and one without
 * opens the bot's Home with the conversation, as main does when it has no chat for it.
 */
export async function openBotUrl(link: BotDeepLink): Promise<NavigateOutcome> {
  if (link.conversation && link.sessionId && link.botItem === undefined) {
    return openChatUrl(link.sessionId, link.itemId ?? null)
  }
  // Links arrive rarely; the opener stays out of the boot graph until one does.
  const { openBotLink } = await import('@/app-shell/ipc-events/bot-deep-link-open')
  if (link.botItem !== undefined) {
    openBotLink({ kind: 'bot-item', botId: link.botId, botItem: link.botItem })
  } else {
    openBotLink({
      kind: 'home',
      botId: link.botId,
      ...(link.conversation ? { conversation: link.conversation } : {})
    })
  }
  return OPENED
}

export function openWorkspaceUrl(workspaceId: string): NavigateOutcome {
  const outcome = activateAndRevealWorktreeWithOutcome(workspaceId)
  if ('opened' in outcome) {
    return OPENED
  }
  return outcome.refused.failureNotified ? goneQuietly('workspace') : gone('workspace')
}

export function openTerminalUrl(terminalId: string): NavigateOutcome {
  const open = findTab(useAppStore.getState(), 'terminal', terminalId)
  return open && activateFound(open) ? OPENED : gone('terminal')
}
