// Forca fork: calls the `fleetTrackers.*` runtime methods on a chosen host (local or remote).
import { callRuntimeRpc } from '@/runtime/rpc/calls/runtime-rpc-call'
import type { RpcMethodName } from '../../../../shared/rpc-contract/rpc-params-catalog.generated'
import type { RuntimeClientTarget } from '../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  CustomTrackerConfig,
  FleetTask,
  FleetTrackersConfig,
  LocalStoreKind,
  LocalKeys,
  LocalStoreMove,
  NewTask,
  TaskComment,
  TaskPage,
  TaskPatch,
  TaskQuery,
  TrackerAdapterId,
  TrackerFields,
  TrackerSource,
  TrackerStatus,
  FleetTaskRef
} from '../../../../shared/fleet/trackers/tracker-types'
import type { TaskCommits } from '../../../../shared/fleet/trackers/task-commits'
import type { TidyReceipt } from '../../../../shared/fleet/trackers/tidy-types'
import type {
  FleetGoal,
  FleetGoalInput,
  GoalLogEntry
} from '../../../../shared/fleet/trackers/goal-types'
import type {
  ChatWork,
  FleetOverview,
  FleetScope,
  FleetScopeRef
} from '../../../../shared/fleet/trackers/overview-types'

export type FleetTrackersHostConfig = FleetTrackersConfig & {
  repoStoreAllowed: Record<string, boolean>
}

// Custom scripts may take up to 30 seconds; leave room for the round trip.
const SLOW = { timeoutMs: 45_000 }
// An AI summary starts an agent CLI; Orca gives its Jira title helper 75 seconds.
const AI = { timeoutMs: 90_000 }

export function fleetTrackersClient(target: RuntimeClientTarget) {
  const call = <T>(method: string, params?: unknown) =>
    callRuntimeRpc<T>(target, `fleetTrackers.${method}` as RpcMethodName, params, SLOW)
  return {
    target,
    status: () => call<TrackerStatus[]>('status'),
    config: () => call<FleetTrackersHostConfig>('config'),
    saveCustom: (custom: Omit<CustomTrackerConfig, 'id'> & { id?: string }) =>
      call<CustomTrackerConfig>('saveCustom', { custom }),
    removeCustom: (id: string) => call<{ ok: true }>('removeCustom', { id }),
    setLocalStore: (repoId: string, kind: LocalStoreKind, folder: string | null = null) =>
      call<LocalStoreMove>('setLocalStore', { repoId, kind, folder }),
    setLocalPrefix: (repoId: string, prefix: string) =>
      call<LocalKeys>('setLocalPrefix', { repoId, prefix }),
    asanaConnect: (token: string) => call<{ accountLabel: string }>('asanaConnect', { token }),
    asanaDisconnect: () => call<{ ok: true }>('asanaDisconnect'),
    sources: (adapter: TrackerAdapterId) => call<TrackerSource[]>('sources', { adapter }),
    search: (adapter: TrackerAdapterId, query: TaskQuery) =>
      call<TaskPage>('search', { adapter, query }),
    get: (ref: FleetTaskRef) => call<FleetTask>('get', { ref }),
    update: (ref: FleetTaskRef, patch: TaskPatch) => call<FleetTask>('update', { ref, patch }),
    create: (adapter: TrackerAdapterId, task: NewTask) =>
      call<FleetTask>('create', { adapter, task }),
    comments: (ref: FleetTaskRef) => call<TaskComment[]>('comments', { ref }),
    commits: (ref: FleetTaskRef) => call<TaskCommits>('commits', { ref }),
    addComment: (ref: FleetTaskRef, bodyMarkdown: string) =>
      call<TaskComment>('addComment', { ref, bodyMarkdown }),
    fields: (adapter: TrackerAdapterId, sourceId: string) =>
      call<TrackerFields>('fields', { adapter, sourceId }),
    archivedWorkspaces: (ids: string[]) => call<string[]>('archivedWorkspaces', { ids }),
    goals: () => call<FleetGoal[]>('goals'),
    overview: () => call<FleetOverview>('overview'),
    scope: (scope: FleetScopeRef) => call<FleetScope>('scope', scope),
    chatWork: (chatId: string) => call<ChatWork>('chatWork', { chatId }),
    saveGoal: (goal: FleetGoalInput) => call<FleetGoal>('saveGoal', { goal }),
    removeGoal: (id: string) => call<{ ok: true }>('removeGoal', { id }),
    addGoalLog: (id: string, bodyMarkdown: string) =>
      call<GoalLogEntry>('addGoalLog', { id, bodyMarkdown }),
    tidy: () => call<TidyReceipt[]>('tidy'),
    undoTidy: (id: string) => call<TidyReceipt>('undoTidy', { id }),
    summarize: (ref: FleetTaskRef) =>
      callRuntimeRpc<{ summary: string; agentLabel?: string }>(
        target,
        'fleetTrackers.summarize',
        { ref },
        AI
      )
  }
}

export type FleetTrackersClient = ReturnType<typeof fleetTrackersClient>

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
