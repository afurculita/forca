// The host's one nightly reflect, started with the runtime and found again by `memory.reflect`.
import type { RuntimeStore } from '../runtime/construction/runtime-store-contract'
import type { CommitMessageAgentEnvironmentResolvers } from '../text-generation/execution/commit-message-agent-environment'
import { getRuntimeDesktopSurface } from '../runtime/construction/runtime-desktop-surface'
import { reflectGenerator } from './agent-memory-reflect-generate'
import { createReflectSchedule, type ReflectSchedule } from './agent-memory-reflect-schedule'
import { agentMemory, agentMemoryEnabled } from './agent-memory-runtime'

let schedule: ReflectSchedule | null = null

export function startAgentMemoryReflect(
  runtime: {
    getCommitMessageAgentEnvironmentResolvers: () =>
      | CommitMessageAgentEnvironmentResolvers
      | undefined
  },
  store: Pick<RuntimeStore, 'getSettings' | 'getRepos' | 'getAllWorktreeMeta'>
): ReflectSchedule {
  schedule ??= createReflectSchedule({
    memory: agentMemory,
    generate: reflectGenerator({
      getSettings: () => store.getSettings(),
      getResolvers: () => runtime.getCommitMessageAgentEnvironmentResolvers()
    }),
    enabled: () => agentMemoryEnabled(store),
    known: () => ({
      repos: store.getRepos(),
      worktreeIds: Object.keys(store.getAllWorktreeMeta())
    }),
    notify: (line) => {
      getRuntimeDesktopSurface().showNotification({ title: 'Shared memory', body: line })
    }
  })
  schedule.start()
  return schedule
}
