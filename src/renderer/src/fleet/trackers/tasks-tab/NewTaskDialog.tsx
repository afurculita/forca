// Forca fork (FOR-543): the Tasks tab's "+ New": a Local task in the workspace's project.
import { useEffect, useState } from 'react'
import type { TrackerCapability } from '../../../../../shared/fleet/trackers/tracker-types'
import { FleetTaskCreateDialog } from '../task-page/FleetTaskCreateDialog'
import { forgetFleetTaskFields, useFleetTaskFields } from '../task-page/use-fleet-task-fields'
import { useTasksTab } from './tasks-tab-context'
import { taskPageKey } from './tasks-tab-keys'

export function NewTaskDialog({
  open,
  onOpenChange,
  projectId,
  projectName,
  onCreated
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  projectName: string
  /** The new task's page key. */
  onCreated: (key: string) => void
}): React.JSX.Element {
  const { client } = useTasksTab()
  const [capabilities, setCapabilities] = useState<TrackerCapability[]>([])
  useEffect(() => {
    if (!open) {
      return
    }
    let live = true
    client
      .status()
      .then((statuses) => {
        if (live) {
          setCapabilities(statuses.find((status) => status.id === 'local')?.capabilities ?? [])
        }
      })
      .catch(() => undefined)
    return () => {
      live = false
    }
  }, [client, open])
  const fields = useFleetTaskFields(client, open ? 'local' : null, projectId, capabilities)
  return (
    <FleetTaskCreateDialog
      open={open}
      onOpenChange={onOpenChange}
      client={client}
      adapter="local"
      sourceId={projectId}
      sourceLabel={projectName}
      fields={fields}
      planning={capabilities.includes('planning')}
      onCreated={(task) => {
        forgetFleetTaskFields()
        onCreated(taskPageKey(task))
      }}
    />
  )
}
