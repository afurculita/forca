// Forca fork: Cmd-J finds Asana, Local and Custom tasks, and opens or starts one.
import { toast } from 'sonner'
import { useAppStore } from '@/store'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  ExecutionHostId,
  ParsedExecutionHost
} from '../../../../../shared/execution-host/execution-host'
import type { TaskProvider } from '../../../../../shared/work-items/task-providers'
import {
  getTaskSourceCacheScope,
  normalizeTaskSourceContext,
  type TaskSourceContext
} from '../../../../../shared/work-items/task-source-context'
import {
  fleetTaskUri,
  type FleetTaskSummary,
  type TrackerAdapterId
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { CmdJTask, CmdJTaskSearchResult } from '@/components/cmd-j/task-search-results'
import type {
  CmdJTaskSearchRequest,
  createCmdJTaskSearchRequests
} from '@/components/cmd-j/task-search-requests'
import { errorText, fleetTrackersClient, type FleetTrackersClient } from '../fleet-trackers-client'
import { readSelection } from '../task-page/use-fleet-task-browser'
import { requestFleetTaskOpen } from '../task-page/fleet-task-open-request'
import { openTaskInTasksTab } from '../tasks-tab/open-tasks-tab'
import { openFleetTaskComposer } from '../task-page/fleet-task-composer'

/** A task as Cmd-J holds it: `url` is its web page, or its forca-task link when it has none. */
export type FleetCmdJIssue = FleetTaskSummary & { url: string; trackerLabel: string }
export type FleetCmdJTask = { provider: 'fleet'; issue: FleetCmdJIssue }

/** The source name a Cmd-J task row shows: Orca's provider id, or a fleet task's tracker name. */
export function cmdJTaskProviderLabel(task: CmdJTask): string {
  return task.provider === 'fleet' ? task.issue.trackerLabel : task.provider
}

// Each source is one search call, so Cmd-J asks only the first few.
const SOURCE_LIMIT = 6
const RESULT_LIMIT = 6
const SOURCES_TTL_MS = 60_000

type SearchSource = { adapter: TrackerAdapterId; sourceId: string; trackerLabel: string }
const sourcesByHost = new Map<string, { at: number; value: Promise<SearchSource[]> }>()

async function loadSources(client: FleetTrackersClient): Promise<SearchSource[]> {
  const trackers = (await client.status()).filter(
    (tracker) => tracker.connected && tracker.capabilities.includes('search')
  )
  const lists = await Promise.all(
    trackers.map((tracker) =>
      client
        .sources(tracker.id)
        .then((sources) =>
          sources.map((source) => ({
            adapter: tracker.id,
            sourceId: source.id,
            trackerLabel: tracker.label
          }))
        )
        // One broken tracker must not hide the others' tasks.
        .catch(() => [])
    )
  )
  return lists.flat()
}

/** Sources to search, the one last open on the Tasks page first. Cached a minute per host. */
async function searchSources(
  hostId: string,
  client: FleetTrackersClient,
  repoIds: readonly string[]
): Promise<SearchSource[]> {
  const cached = sourcesByHost.get(hostId)
  const fresh =
    cached && Date.now() - cached.at < SOURCES_TTL_MS
      ? cached
      : { at: Date.now(), value: loadSources(client) }
  sourcesByHost.set(hostId, fresh)
  let sources: SearchSource[]
  try {
    sources = await fresh.value
  } catch (error) {
    sourcesByHost.delete(hostId)
    throw error
  }
  const last = readSelection()
  const isLast = (source: SearchSource) =>
    source.adapter === last.adapter && source.sourceId === last.sourceId
  return [...sources.filter(isLast), ...sources.filter((source) => !isLast(source))]
    .filter(
      // A project filter in Cmd-J keeps Local tasks to those projects.
      (source) => source.adapter !== 'local' || !repoIds.length || repoIds.includes(source.sourceId)
    )
    .slice(0, SOURCE_LIMIT)
}

export function fleetCmdJTaskSearchResult(
  task: FleetCmdJTask,
  sourceContext: TaskSourceContext,
  initialRepoId: string | null,
  hostLabel: string
): CmdJTaskSearchResult {
  return {
    id: `task:${getTaskSourceCacheScope(sourceContext)}:${task.issue.url}`,
    task,
    title: task.issue.title,
    identifier: task.issue.key,
    status: task.issue.status?.label ?? '',
    sourceContext,
    initialRepoId,
    hostLabel
  }
}

function fleetCmdJTaskSearchRequest(args: {
  hostId: ExecutionHostId
  hostLabel: string
  target: RuntimeClientTarget
  query: string
  signal: AbortSignal
  initialRepoId: string | null
  repoIds: readonly string[]
}): CmdJTaskSearchRequest {
  const { hostId, hostLabel, query, signal } = args
  return {
    id: `fleet:${hostId}`,
    provider: 'fleet',
    hostId,
    hostLabel,
    run: async () => {
      const client = fleetTrackersClient(args.target)
      const sources = await searchSources(hostId, client, args.repoIds)
      if (signal.aborted) {
        return []
      }
      const pages = await Promise.allSettled(
        sources.map(async (source) => ({
          source,
          page: await client.search(source.adapter, {
            sourceId: source.sourceId,
            text: query,
            limit: RESULT_LIMIT
          })
        }))
      )
      return pages.flatMap((settled) => {
        if (settled.status !== 'fulfilled') {
          return []
        }
        const { source, page } = settled.value
        // A Local task's source is its project.
        const repoId = source.adapter === 'local' ? source.sourceId : args.initialRepoId
        const sourceContext = normalizeTaskSourceContext({
          provider: 'fleet',
          projectId: repoId ?? 'account-backed-task-source',
          hostId,
          repoId,
          providerIdentity: {
            provider: 'fleet',
            adapter: source.adapter,
            sourceId: source.sourceId
          },
          accountLabel: null
        })
        if (!sourceContext) {
          return []
        }
        return page.tasks.map((task) =>
          fleetCmdJTaskSearchResult(
            {
              provider: 'fleet',
              issue: {
                ...task,
                url: task.url ?? fleetTaskUri(task.ref),
                trackerLabel: source.trackerLabel
              }
            },
            sourceContext,
            repoId,
            hostLabel
          )
        )
      })
    }
  }
}

/** Cmd-J's fleet search on one host. The trackers run on the runtime host, like Linear. */
export function fleetCmdJTaskSearchRequests(
  args: Parameters<typeof createCmdJTaskSearchRequests>[0],
  providers: readonly TaskProvider[],
  host: ParsedExecutionHost,
  initialRepoId: string | null
): CmdJTaskSearchRequest[] {
  const target = ipcOrRuntimeTargetForHostId(host.id)
  if (!providers.includes('fleet') || host.kind === 'ssh' || !target) {
    return []
  }
  return [
    fleetCmdJTaskSearchRequest({
      hostId: host.id,
      hostLabel: args.hostLabels.get(host.id) ?? host.id,
      target,
      query: args.query,
      signal: args.signal,
      initialRepoId,
      repoIds: args.filter.repoIds
    })
  ]
}

export function openFleetCmdJTask(
  result: CmdJTaskSearchResult,
  task: FleetCmdJTask,
  createWorkspace: boolean
): void {
  const state = useAppStore.getState()
  // Forca fork (FOR-543): the task opens in its project's Tasks tab when a workspace can hold it.
  if (!createWorkspace && openTaskInTasksTab(task.issue.ref, task.issue.key)) {
    return
  }
  if (!createWorkspace) {
    requestFleetTaskOpen(task.issue.ref)
    state.openTaskPage(
      {
        taskSource: 'fleet',
        ...(result.initialRepoId ? { preselectedRepoId: result.initialRepoId } : {})
      },
      { recordTasksInteraction: false }
    )
    return
  }
  // The composer gives the agent the description, which search results leave out.
  const hostId = result.sourceContext.hostId
  void fleetTrackersClient(ipcOrRuntimeTargetForHostId(hostId) ?? { kind: 'local' })
    .get(task.issue.ref)
    .then((full) =>
      openFleetTaskComposer({
        task: full,
        hostId,
        projectId: result.sourceContext.projectId,
        initialRepoId: result.initialRepoId,
        telemetrySource: 'command_palette'
      })
    )
    .catch((error: unknown) => {
      toast.error('Could not load the task', { description: errorText(error) })
    })
}
