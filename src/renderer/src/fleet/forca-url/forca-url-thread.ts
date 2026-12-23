// Forca fork (FOR-523, fleet/plans/more-urls.md phase 4): a terminal agent's thread link,
// `forca://thread/<workspace>/<agent>/<agent session id>`. It shows the agent's pane while it runs,
// else resumes the conversation the way the Threads list reopens a closed thread. A chat thread's
// link is its chat's.
import { toast } from 'sonner'
import { useAppStore } from '@/store/index'
import { translate } from '@/i18n/i18n'
import type { SavedThread } from '@/components/sidebar/threads/thread-record'
import type { AgentPaneThread } from '@/components/activity/threads/activity-thread-types'
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import type { ForcaTarget } from '../../../../shared/fleet/forca-url/forca-url-types'
import { getWorktreeExecutionHostId } from '../../../../shared/execution-host/execution-host'
import { isAiVaultAgent } from '../../../../shared/ai-vault/contracts/ai-vault-types'
import { parsePaneKey } from '../../../../shared/workspace-layout/stable-pane-id'
import { chatLink } from './copy-link/tab-link'
import { activateFound, findTab } from './forca-url-places'
import { goneQuietly, OPENED, type NavigateOutcome } from './forca-url-outcome'

type ThreadTarget = Extract<ForcaTarget, { kind: 'thread' }>

/** A thread's link; a running agent's session id counts before its saved row has it. */
export function threadLink(
  saved: Pick<SavedThread, 'chat' | 'provider' | 'agent' | 'workspace'> | undefined,
  live?: Pick<AgentPaneThread, 'currentAgentEntry' | 'paneEntry'>
): string | null {
  if (!saved) {
    return null
  }
  if (saved.chat) {
    return chatLink(saved.chat)
  }
  const provider =
    saved.provider ??
    live?.currentAgentEntry?.providerSession?.id ??
    live?.paneEntry?.providerSession?.id ??
    null
  return provider && isAiVaultAgent(saved.agent)
    ? formatForcaUrl({
        kind: 'thread',
        workspaceId: saved.workspace,
        agent: saved.agent,
        agentSessionId: provider
      })
    : null
}

function openLivePane(target: ThreadTarget): boolean {
  const state = useAppStore.getState()
  for (const entry of state.agentStatusByPaneKey.values()) {
    if (entry.providerSession?.id !== target.agentSessionId) {
      continue
    }
    const tabId = parsePaneKey(entry.paneKey)?.tabId
    const found = tabId ? findTab(state, 'terminal', tabId) : null
    if (found && found.worktreeId === target.workspaceId) {
      return activateFound(found)
    }
  }
  return false
}

export async function openThreadUrl(target: ThreadTarget): Promise<NavigateOutcome> {
  if (openLivePane(target)) {
    return OPENED
  }
  const state = useAppStore.getState()
  const worktree = state.getKnownWorktreeById(target.workspaceId)
  if (!worktree) {
    toast.error(translate('fleet.forcaUrl.threadNotHere', 'This thread is not on this machine'))
    return goneQuietly('thread')
  }
  const repo = state.repos.find((entry) => entry.id === worktree.repoId)
  const host = getWorktreeExecutionHostId(worktree, repo)
  const row: SavedThread = {
    key: JSON.stringify([
      host,
      target.workspaceId,
      'terminal',
      target.agent,
      target.agentSessionId
    ]),
    host,
    workspace: target.workspaceId,
    agent: target.agent,
    title: '',
    at: Date.now(),
    chat: null,
    provider: target.agentSessionId,
    pane: ''
  }
  try {
    // Loaded on use, as the Threads list loads it: resuming is rare.
    const { reopenThread } = await import('@/components/sidebar/threads/reopen-thread')
    const controller = new AbortController()
    // The person asked for this thread, so an older one is searched for without asking.
    await reopenThread(
      row,
      () => false,
      controller.signal,
      () => Promise.resolve(true)
    )
    return OPENED
  } catch (error) {
    toast.error(
      error instanceof Error
        ? error.message
        : translate('fleet.forcaUrl.threadGone', 'This thread is gone')
    )
    return goneQuietly('thread')
  }
}
