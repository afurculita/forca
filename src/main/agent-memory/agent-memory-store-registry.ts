// The runtime's store for the shared agent memory, registered when the runtime is built: the
// agent-hook server answers terminal agents' hooks before any chat has started, and has no store
// of its own. Kept free of other imports, so registering it pulls nothing else into the runtime.
import type { Bot } from '../../shared/bot-types'
import type { Repo } from '../../shared/repository/repo-types'

export type AgentMemoryStore = {
  getRepos: () => readonly Repo[]
  getBots?: () => readonly Bot[]
  getSettings: () => { experimentalSharedMemory?: boolean }
}

let registered: AgentMemoryStore | null = null

export function registerAgentMemoryStore(store: AgentMemoryStore | null): void {
  registered = store ?? registered
}

export function registeredAgentMemoryStore(): AgentMemoryStore | null {
  return registered
}
