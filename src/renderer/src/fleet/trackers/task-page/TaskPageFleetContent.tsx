// Forca fork: plugs the fleet trackers into Orca's Tasks page (one branch in task-page/Content.tsx).
import { useMemo } from 'react'
import type { TaskPageComposerActionsModel } from '@/components/task-page/use-task-page-composer-actions'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { FleetTaskContent } from './FleetTaskContent'
import { openFleetTaskComposer } from './fleet-task-composer'

export function TaskPageFleetContent({
  model
}: {
  model: TaskPageComposerActionsModel
}): React.JSX.Element {
  const { accountBackedTaskSourceHostId, fallbackTaskSourceProjectId } = model
  const target = useMemo(
    () => ipcOrRuntimeTargetForHostId(accountBackedTaskSourceHostId) ?? { kind: 'local' as const },
    [accountBackedTaskSourceHostId]
  )

  const startWorkspace = (task: FleetTask): void =>
    openFleetTaskComposer({
      task,
      hostId: accountBackedTaskSourceHostId,
      projectId: fallbackTaskSourceProjectId,
      telemetrySource: 'sidebar'
    })

  return <FleetTaskContent target={target} onStartWorkspace={startWorkspace} />
}
