// Forca fork: opens Orca's new-workspace composer for an Asana, Local or Custom task.
import { useAppStore } from '@/store'
import { getLinkedWorkItemWorkspaceName } from '../../../../../shared/workspace/naming/workspace-name'
import { normalizeTaskSourceContext } from '../../../../../shared/work-items/task-source-context'
import { fleetTaskUri, type FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import type { ExecutionHostId } from '../../../../../shared/execution-host/execution-host'

/** The note the agent starts from: the task's key, title, link and description. */
export function fleetTaskAgentNote(task: FleetTask): string {
  return [
    `${task.key}: ${task.title}`,
    task.url ? `Link: ${task.url}` : null,
    task.descriptionMarkdown.trim() || null
  ]
    .filter(Boolean)
    .join('\n\n')
}

export function openFleetTaskComposer(args: {
  task: FleetTask
  hostId: ExecutionHostId
  projectId: string
  /** The repo to start on; a Local task defaults to its own project. */
  initialRepoId?: string | null
  telemetrySource: 'sidebar' | 'command_palette'
}): void {
  const { task } = args
  const title = `${task.key} ${task.title}`
  const taskSourceContext = normalizeTaskSourceContext({
    provider: 'fleet',
    projectId: args.projectId,
    hostId: args.hostId,
    providerIdentity: { provider: 'fleet', adapter: task.ref.adapter, sourceId: task.ref.sourceId },
    accountLabel: null
  })
  const state = useAppStore.getState()
  const localRepoId =
    task.ref.adapter === 'local' && state.repos.some((repo) => repo.id === task.ref.sourceId)
      ? task.ref.sourceId
      : null
  const initialRepoId = args.initialRepoId ?? localRepoId
  state.openModal('new-workspace-composer', {
    linkedWorkItem: {
      type: 'issue',
      provider: 'fleet',
      number: 0,
      title,
      url: task.url ?? fleetTaskUri(task.ref),
      fleetKey: task.key
    },
    taskSourceContext,
    ...(initialRepoId ? { initialRepoId } : {}),
    prefilledName:
      getLinkedWorkItemWorkspaceName({ type: 'issue', number: 0, title, provider: 'fleet' })
        ?.seedName ?? '',
    // No `agent` key on purpose: null would mean "no agent"; absent keeps the default agent.
    recovery: { note: fleetTaskAgentNote(task) },
    telemetrySource: args.telemetrySource
  })
}
