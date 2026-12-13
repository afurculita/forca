// Forca fork: plugs the fleet trackers into Orca's Tasks page (one branch in task-page/Content.tsx).
import { useMemo } from 'react'
import type { TaskPageComposerActionsModel } from '@/components/task-page/use-task-page-composer-actions'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import { getLinkedWorkItemWorkspaceName } from '../../../../../shared/workspace/naming/workspace-name'
import { normalizeTaskSourceContext } from '../../../../../shared/work-items/task-source-context'
import { fleetTaskUri, type FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { FleetTaskContent } from './FleetTaskContent'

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

export function TaskPageFleetContent({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const { accountBackedTaskSourceHostId, fallbackTaskSourceProjectId, openModal, repos } = model
  const target = useMemo(
    () => ipcOrRuntimeTargetForHostId(accountBackedTaskSourceHostId) ?? { kind: 'local' as const },
    [accountBackedTaskSourceHostId]
  )

  const startWorkspace = (task: FleetTask): void => {
    const title = `${task.key} ${task.title}`
    const taskSourceContext = normalizeTaskSourceContext({
      provider: 'fleet',
      projectId: fallbackTaskSourceProjectId,
      hostId: accountBackedTaskSourceHostId,
      providerIdentity: {
        provider: 'fleet',
        adapter: task.ref.adapter,
        sourceId: task.ref.sourceId
      },
      accountLabel: null
    })
    // A Local task's source is its project, so open the composer on that repo.
    const localRepo =
      task.ref.adapter === 'local' ? repos.find((repo) => repo.id === task.ref.sourceId) : undefined
    openModal('new-workspace-composer', {
      linkedWorkItem: {
        type: 'issue',
        provider: 'fleet',
        number: 0,
        title,
        url: task.url ?? fleetTaskUri(task.ref),
        fleetKey: task.key
      },
      taskSourceContext,
      ...(localRepo ? { initialRepoId: localRepo.id } : {}),
      prefilledName:
        getLinkedWorkItemWorkspaceName({ type: 'issue', number: 0, title, provider: 'fleet' })
          ?.seedName ?? '',
      // No `agent` key on purpose: null would mean "no agent"; absent keeps the default agent.
      recovery: { note: fleetTaskAgentNote(task) },
      telemetrySource: 'sidebar'
    })
  }

  return <FleetTaskContent target={target} onStartWorkspace={startWorkspace} />
}
