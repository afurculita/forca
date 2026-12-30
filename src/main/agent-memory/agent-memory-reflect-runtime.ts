// The host's one nightly reflect, started with the runtime and found again by `memory.reflect`.
import type { RuntimeStore } from '../runtime/construction/runtime-store-contract'
import type { CommitMessageAgentEnvironmentResolvers } from '../text-generation/execution/commit-message-agent-environment'
import { getRuntimeDesktopSurface } from '../runtime/construction/runtime-desktop-surface'
import { reflectGenerator } from './agent-memory-reflect-generate'
import { createReflectSchedule, type ReflectSchedule } from './agent-memory-reflect-schedule'
import { agentMemory, agentMemoryEnabled, moveAgentMemoryIntoRepos } from './agent-memory-runtime'
import { agentMemoryRoot, youScope } from './agent-memory-scopes'
import { agentMemoryReflectsHere, startAgentMemorySync } from './agent-memory-sync-runtime'
import { startMemoryLayers } from '../fleet/memory-layers/memory-layers-runtime'

let schedule: ReflectSchedule | null = null

export function startAgentMemoryReflect(
  runtime: {
    parts: {
      host: {
        accounts: {
          getCommitMessageAgentEnvironment: () => CommitMessageAgentEnvironmentResolvers | undefined
        }
      }
    }
  },
  store: Pick<RuntimeStore, 'getSettings' | 'getRepos' | 'getAllWorktreeMeta'>
): ReflectSchedule {
  schedule ??= createReflectSchedule({
    memory: agentMemory,
    generate: reflectGenerator({
      getSettings: () => store.getSettings(),
      getResolvers: () => runtime.parts.host.accounts.getCommitMessageAgentEnvironment()
    }),
    enabled: () => agentMemoryEnabled(store),
    reflectsHere: agentMemoryReflectsHere,
    known: () => ({
      repos: store.getRepos(),
      worktreeIds: Object.keys(store.getAllWorktreeMeta())
    }),
    notify: (line) => {
      getRuntimeDesktopSurface().showNotification({ title: 'Shared memory', body: line })
    }
  })
  schedule.start()
  // Forca fork: facts saved before topics existed are filed once; later starts find none left.
  if (agentMemoryEnabled(store)) {
    // Forca fork: each project's memory moves into its repo (docs/knowledge/MEMORY.md).
    void moveAgentMemoryIntoRepos(store.getRepos()).catch(() => undefined)
    void agentMemory()
      .sortTopics(youScope(agentMemoryRoot()), { source: 'Orca topic sort', sessionId: null })
      .catch(() => undefined)
  }
  // The git sync of the same folder starts with it; it waits until the person sets a remote.
  startAgentMemorySync(() => agentMemoryEnabled(store))
  // Forca fork: connected memory layers mirror after changes and learn once a day.
  startMemoryLayers(() => agentMemoryEnabled(store))
  return schedule
}
