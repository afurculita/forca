// The host's one shared agent memory, and how a chat or a command finds its scopes: always You,
// plus the project of the repo it works in.
import type { AgentSessionRecord } from '../../shared/agent-session/lifecycle/agent-session-record'
import type { Repo } from '../../shared/repository/repo-types'
import { CLAUDE_AUTO_MEMORY_OFF_ENV } from '../../shared/agent-memory/agent-memory-claude-env'
import { askedTopicIds } from '../../shared/agent-memory/agent-memory-topics'
import { createAgentMemoryFiles } from './agent-memory-files'
import { moveProjectMemoryIntoRepo } from './agent-memory-repo-memory'
import { type AgentMemoryTopicStore, createAgentMemoryTopicStore } from './agent-memory-topic-store'
import type { AgentMemoryStore } from './agent-memory-store-registry'
import { agentMemoryInstructions } from './agent-memory-instructions'
import { type AgentMemoryKnowledge, createAgentMemoryKnowledge } from './agent-memory-knowledge'
import {
  type AgentMemoryProjectKnowledge,
  createAgentMemoryProjectKnowledge
} from './agent-memory-project-knowledge'
import {
  type AgentMemoryPrivate,
  agentMemoryPrivateRoot,
  createAgentMemoryPrivate
} from './agent-memory-private'
import { type AgentMemoryRouted, createAgentMemoryRouted } from './agent-memory-routed'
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
let topics: AgentMemoryTopicStore | null = null
let privateStore: AgentMemoryPrivate | null = null
let routed: AgentMemoryRouted | null = null
let knowledge: AgentMemoryKnowledge | null = null
let projectKnowledge: AgentMemoryProjectKnowledge | null = null

/** Forca fork: each project's knowledge base in its repo, read only. */
export function agentMemoryProjectKnowledge(): AgentMemoryProjectKnowledge {
  projectKnowledge ??= createAgentMemoryProjectKnowledge({ files: createAgentMemoryFiles() })
  return projectKnowledge
}

/** Forca fork: the You topics, their names and which ones sessions read up front. */
export function agentMemoryTopics(): AgentMemoryTopicStore {
  topics ??= createAgentMemoryTopicStore({ files: createAgentMemoryFiles(), root: agentMemoryRoot })
  return topics
}

export function agentMemory(): AgentMemoryService {
  service ??= createAgentMemoryService({
    files: createAgentMemoryFiles(),
    root: agentMemoryRoot,
    askedTopics: async () => askedTopicIds(await agentMemoryTopics().list()),
    topics: agentMemoryTopics()
  })
  return service
}

/** Forca fork: health, money and family facts, kept on this machine only. */
export function agentMemoryPrivate(): AgentMemoryPrivate {
  privateStore ??= createAgentMemoryPrivate({
    files: createAgentMemoryFiles(),
    root: agentMemoryPrivateRoot
  })
  return privateStore
}

/** Forca fork: what agents and the person reach: the shared memory, and the private store. */
export function agentMemoryRouted(): AgentMemoryRouted {
  routed ??= createAgentMemoryRouted(
    agentMemory(),
    agentMemoryPrivate(),
    () => agentMemoryTopics().list(),
    agentMemoryProjectKnowledge()
  )
  return routed
}

/** Forca fork: the general knowledge base's notes, in the synced memory folder. */
export function agentMemoryKnowledge(): AgentMemoryKnowledge {
  knowledge ??= createAgentMemoryKnowledge({
    files: createAgentMemoryFiles(),
    root: agentMemoryRoot
  })
  return knowledge
}

export type { AgentMemoryStore }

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
function isBotChat(store: AgentMemoryStore, record: Pick<AgentSessionRecord, 'location'>): boolean {
  return (store.getBots?.() ?? []).some(
    (bot) => bot.folderWorkspaceId === record.location.workspaceId
  )
}

/** A bot reads its owner's You notes only: its home is no project, and it keeps its own memory. */
function chatScopes(
  store: AgentMemoryStore,
  record: Pick<AgentSessionRecord, 'location'>,
  launchDirectory: string | null
): AgentMemoryScope[] {
  return isBotChat(store, record)
    ? [youScope(agentMemoryRoot())]
    : agentMemoryScopes(store.getRepos(), {
        workspaceId: record.location.workspaceId,
        path: launchDirectory
      })
}

/** The memory section a chat's instructions end with, while the setting is on. A bot's is read-only. */
export async function agentMemorySessionInstructions(
  store: AgentMemoryStore,
  record: AgentSessionRecord,
  launchDirectory: string
): Promise<string | null> {
  if (!agentMemoryEnabled(store)) {
    return null
  }
  const bot = isBotChat(store, record)
  const scopes = chatScopes(store, record, launchDirectory)
  try {
    const shown = await agentMemoryRouted().show(scopes)
    rememberAgentMemoryGiven(record.sessionId, shown)
    return agentMemoryInstructions(shown, bot ? 'bot' : 'chat')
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

/** What a running chat has yet to hear about the shared memory, for its next turn. */
export async function agentMemoryTurnPlan(
  store: AgentMemoryStore,
  sessionId: string
): Promise<StructuredAgentSessionTurnContextPlan | null> {
  const record = getStructuredAgentSessionHost()?.deps.store.getConversation(sessionId)
  if (!record || !agentMemoryEnabled(store)) {
    return null
  }
  const scopes = chatScopes(store, record, record.launchDirectory ?? null)
  try {
    return agentMemoryTurnNotice(sessionId, await agentMemoryRouted().show(scopes))
  } catch (error) {
    console.warn('[agent-memory] Could not read the shared memory for a turn:', error)
    return null
  }
}

/** Forca fork: moves each project's memory from ~/.orca/memory into its repo on this machine;
 *  later runs find nothing left to move. How many projects moved comes back. */
export async function moveAgentMemoryIntoRepos(repos: readonly Repo[]): Promise<number> {
  const root = agentMemoryRoot()
  const files = createAgentMemoryFiles()
  let moved = 0
  for (const repo of repos) {
    const done = await moveProjectMemoryIntoRepo(files, projectScope(root, repo)).catch((error) => {
      console.warn(`[agent-memory] Could not move ${repo.path}'s memory into the repo:`, error)
      return false
    })
    moved += done ? 1 : 0
  }
  return moved
}
