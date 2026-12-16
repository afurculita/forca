// Settings → Memory's calls to this computer's shared agent memory. They come from the person's
// own window, so Orca lets them keep inbox facts and undo changes.
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type {
  AgentMemoryHistoryRowView,
  AgentMemoryOverview,
  AgentMemorySyncStatus
} from '../../../../../shared/agent-memory/agent-memory-overview-types'

const LOCAL = { kind: 'local' } as const

export const memorySettingsRpc = {
  overview: (workspaceId?: string) =>
    callRuntimeRpc<AgentMemoryOverview>(
      LOCAL,
      'memory.overview',
      workspaceId ? { workspaceId } : {}
    ),
  history: async () =>
    (await callRuntimeRpc<{ rows: AgentMemoryHistoryRowView[] }>(LOCAL, 'memory.history', {})).rows,
  undo: (id: string) => callRuntimeRpc(LOCAL, 'memory.undo', { id }),
  add: (scopeKey: string, fact: string) => callRuntimeRpc(LOCAL, 'memory.add', { scopeKey, fact }),
  replace: (scopeKey: string, words: string, next: string) =>
    callRuntimeRpc(LOCAL, 'memory.replace', { scopeKey, words, with: next }),
  forget: (scopeKey: string, words: string) =>
    callRuntimeRpc(LOCAL, 'memory.forget', { scopeKey, words }),
  resolveInbox: (action: 'keep' | 'drop', numbers: readonly number[]) =>
    callRuntimeRpc<{ kept: string[]; dropped: string[]; refused: string[] }>(
      LOCAL,
      'memory.inboxResolve',
      { action, numbers }
    ),
  reflect: () =>
    callRuntimeRpc<{ chats: number; summary: string; failed: string[] }>(
      LOCAL,
      'memory.reflect',
      {},
      // A review runs the person's agent once per repo with chats; each run may take minutes.
      { responseTimeoutMs: 3_600_000 }
    ),
  sync: (params: { remote?: string; off?: boolean; reflectHere?: boolean } = {}) =>
    callRuntimeRpc<AgentMemorySyncStatus>(LOCAL, 'memory.sync', params, {
      responseTimeoutMs: 180_000
    }),
  importAll: () =>
    callRuntimeRpc<{ folders: number; queued: number; skipped: number; unmatched: number }>(
      LOCAL,
      'memory.import',
      { source: 'all' }
    )
}

export function memoryErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
