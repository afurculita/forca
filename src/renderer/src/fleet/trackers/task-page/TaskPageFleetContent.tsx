// Forca fork: plugs the fleet trackers into Orca's Tasks page (one branch in task-page/Content.tsx).
import { useMemo } from 'react'
import type { TaskPageGroups } from '@/components/task-page/task-page-groups'
import { ipcOrRuntimeTargetForHostId } from '@/runtime/rpc/targets/runtime-client-target'
import type { FleetTask } from '../../../../../shared/fleet/trackers/tracker-types'
import { FleetTaskContent } from './FleetTaskContent'
import { openFleetTaskComposer } from './fleet-task-composer'

export function TaskPageFleetContent({ groups }: { groups: TaskPageGroups }): React.JSX.Element {
  const { accountBackedTaskSourceHostId, linearTaskSourceContext } = groups.sourceHosts
  // Upstream's fallback project id: the first selected repo's, else the account-backed one.
  const fallbackTaskSourceProjectId =
    linearTaskSourceContext?.projectId ?? 'account-backed-task-source'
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
