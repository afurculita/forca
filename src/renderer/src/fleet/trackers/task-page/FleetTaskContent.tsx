// Forca fork: the Tasks page body for the 'fleet' source (Asana, Local, Custom trackers).
import { useState } from 'react'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import type {
  FleetTask,
  FleetTaskRef,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { errorText } from '../fleet-trackers-client'
import { FleetTaskDetail } from './FleetTaskDetail'
import { FleetTaskList } from './FleetTaskList'
import { useFleetTaskBrowser } from './use-fleet-task-browser'

export function FleetTaskContent({
  target,
  onStartWorkspace
}: {
  target: RuntimeClientTarget
  onStartWorkspace: (task: FleetTask) => void
}): React.JSX.Element {
  const browser = useFleetTaskBrowser(target)
  const [openRef, setOpenRef] = useState<FleetTaskRef | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const capabilities =
    browser.trackers.find((tracker) => tracker.id === openRef?.adapter)?.capabilities ?? []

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
          capabilities={capabilities}
          onBack={() => setOpenRef(null)}
          onStart={(task) => void start(task)}
          onChanged={browser.reload}
        />
      ) : (
        <FleetTaskList
          browser={browser}
          onOpen={(task) => setOpenRef(task.ref)}
          onStart={(task) => void start(task)}
        />
      )}
    </div>
  )
}
