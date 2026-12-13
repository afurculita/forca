// Forca fork: the Tasks page body for the 'fleet' source (Asana, Local, Custom trackers).
import { useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  FleetTask,
  FleetTaskRef,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText } from '../fleet-trackers-client'
import { FleetTaskCreateDialog } from './FleetTaskCreateDialog'
import { FleetTaskDetail } from './FleetTaskDetail'
import { FleetTaskFilterBar } from './FleetTaskFilterBar'
import { FleetTaskList } from './FleetTaskList'
import { FleetTaskToolbar } from './FleetTaskToolbar'
import { useFleetTaskBrowser } from './use-fleet-task-browser'
import { forgetFleetTaskFields, useFleetTaskFields } from './use-fleet-task-fields'

export function FleetTaskContent({
  target,
  onStartWorkspace
}: {
  target: RuntimeClientTarget
  onStartWorkspace: (task: FleetTask) => void
}): React.JSX.Element {
  const browser = useFleetTaskBrowser(target)
  const [openRef, setOpenRef] = useState<FleetTaskRef | null>(null)
  const [creating, setCreating] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  const { selection } = browser
  const capabilitiesOf = (adapter: string | null | undefined) =>
    browser.trackers.find((tracker) => tracker.id === adapter)?.capabilities ?? []
  const listCapabilities = capabilitiesOf(selection.adapter)
  const fields = useFleetTaskFields(
    browser.client,
    selection.adapter,
    selection.sourceId,
    listCapabilities
  )
  const sourceLabel =
    browser.sources.find((source) => source.id === selection.sourceId)?.label ?? ''

  // The list holds summaries; starting a workspace wants the description as agent context.
  const start = async (task: FleetTaskSummary | FleetTask): Promise<void> => {
    setStartError(null)
    try {
      onStartWorkspace('descriptionMarkdown' in task ? task : await browser.client.get(task.ref))
    } catch (caught) {
      setStartError(errorText(caught))
    }
  }

  return (
    <div className="rail-page-row-gutter flex min-h-0 min-w-0 flex-1 flex-col gap-2 py-3">
      {startError ? <p className="text-xs text-destructive">{startError}</p> : null}
      {openRef ? (
        <FleetTaskDetail
          client={browser.client}
          taskRef={openRef}
          capabilities={capabilitiesOf(openRef.adapter)}
          onBack={() => setOpenRef(null)}
          onStart={(task) => void start(task)}
          onChanged={browser.reload}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <FleetTaskToolbar
            browser={browser}
            canCreate={listCapabilities.includes('create')}
            onNewTask={() => setCreating(true)}
          />
          <FleetTaskFilterBar browser={browser} fields={fields} />
          <FleetTaskList
            browser={browser}
            onOpen={(task) => setOpenRef(task.ref)}
            onStart={(task) => void start(task)}
          />
        </div>
      )}
      {selection.adapter && selection.sourceId ? (
        <FleetTaskCreateDialog
          open={creating}
          onOpenChange={setCreating}
          client={browser.client}
          adapter={selection.adapter}
          sourceId={selection.sourceId}
          sourceLabel={sourceLabel}
          fields={fields}
          onCreated={(task) => {
            setCreating(false)
            forgetFleetTaskFields()
            browser.reload()
            setOpenRef(task.ref)
          }}
        />
      ) : null}
    </div>
  )
}
