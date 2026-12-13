// The host's one shared agent memory, and how a chat or a command finds its scopes: always You,
// plus the project of the repo it works in.
import type { AgentSessionRecord } from '../../shared/agent-session/lifecycle/agent-session-record'
import type { Bot } from '../../shared/bot-types'
import type { Repo } from '../../shared/repository/repo-types'
import { CLAUDE_AUTO_MEMORY_OFF_ENV } from '../../shared/agent-memory/agent-memory-claude-env'
import { createAgentMemoryFiles } from './agent-memory-files'
import { agentMemoryInstructions } from './agent-memory-instructions'
import {
  type AgentMemoryScope,
  agentMemoryRoot,
  projectScope,
  repoOfPath,
  repoOfWorkspace,
  youScope
} from './agent-memory-scopes'
import { type AgentMemoryService, createAgentMemoryService } from './agent-memory-service'
import { agentMemoryTurnNotice, rememberAgentMemoryGiven } from './agent-memory-turn-notice'
import type { StructuredAgentSessionTurnContextPlan } from '../native-chat/agent-session-wire/structured-agent-session-turn-context'
import { getStructuredAgentSessionHost } from '../native-chat/agent-session-wire/host/structured-agent-session-registry'

let service: AgentMemoryService | null = null

export function agentMemory(): AgentMemoryService {
  service ??= createAgentMemoryService({ files: createAgentMemoryFiles(), root: agentMemoryRoot })
  return service
}

export type AgentMemoryStore = {
  getRepos: () => readonly Repo[]
  getBots?: () => readonly Bot[]
  getSettings: () => { experimentalSharedMemory?: boolean }
}

export function agentMemoryEnabled(store: Pick<AgentMemoryStore, 'getSettings'>): boolean {
  return store.getSettings().experimentalSharedMemory === true
}

/** You, plus the project found from the workspace first and the folder second. */
export function agentMemoryScopes(
  repos: readonly Repo[],
  where: { workspaceId?: string | null; path?: string | null }
): AgentMemoryScope[] {
  const root = agentMemoryRoot()
  const repo = repoOfWorkspace(repos, where.workspaceId) ?? repoOfPath(repos, where.path)
  return repo ? [youScope(root), projectScope(root, repo)] : [youScope(root)]
}

// Bots keep their own memory in their home; theirs is the one they are told about.
function isBotChat(store: AgentMemoryStore, record: AgentSessionRecord): boolean {
  return (store.getBots?.() ?? []).some(
    (bot) => bot.folderWorkspaceId === record.location.workspaceId
  )
}

/** The memory section a non-bot chat's instructions end with, while the setting is on. */
export async function agentMemorySessionInstructions(
  store: AgentMemoryStore,
  record: AgentSessionRecord,
  launchDirectory: string
): Promise<string | null> {
  if (!agentMemoryEnabled(store) || isBotChat(store, record)) {
    return null
  }
  const scopes = agentMemoryScopes(store.getRepos(), {
    workspaceId: record.location.workspaceId,
    path: launchDirectory
  })
  try {
    const shown = await agentMemory().show(scopes)
    rememberAgentMemoryGiven(record.sessionId, shown)
    return agentMemoryInstructions(shown)
  } catch (error) {
    console.warn('[agent-memory] Could not read the shared memory for a chat:', error)
    return null
  }
}

/** Claude's own auto-memory goes quiet in chats that read the shared one. */
export function agentMemorySessionEnv(
  store: AgentMemoryStore,
  record: AgentSessionRecord
): Record<string, string> {
  return record.provider === 'claude' && agentMemoryEnabled(store) && !isBotChat(store, record)
    ? { [CLAUDE_AUTO_MEMORY_OFF_ENV]: '1' }
    : {}
}

/** Joins a chat's other instructions with the memory section. */
export function withAgentMemorySection(base: string | null, memory: string | null): string | null {
  return [base, memory].filter((part): part is string => Boolean(part)).join('\n\n') || null
}

/** What a running non-bot chat has yet to hear about the shared memory, for its next turn. */
export async function agentMemoryTurnPlan(
  store: AgentMemoryStore,
  sessionId: string
): Promise<StructuredAgentSessionTurnContextPlan | null> {
  const record = getStructuredAgentSessionHost()?.deps.store.getConversation(sessionId)
  if (!record || !agentMemoryEnabled(store)) {
    return null
  }
  const scopes = agentMemoryScopes(store.getRepos(), {
    workspaceId: record.location.workspaceId,
    path: record.launchDirectory ?? null
  })
  try {
    return agentMemoryTurnNotice(sessionId, await agentMemory().show(scopes))
  } catch (error) {
    console.warn('[agent-memory] Could not read the shared memory for a turn:', error)
    return null
  }
}
