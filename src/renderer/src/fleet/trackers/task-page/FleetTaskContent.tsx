// Forca fork: the Tasks page body for the 'fleet' source (Asana, Local, Custom trackers).
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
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
import { browserListData, FleetTaskList } from './FleetTaskList'
import { FleetTaskToolbar, type FleetTaskView } from './FleetTaskToolbar'
import { FleetTaskBoard } from './FleetTaskBoard'
import { FleetTaskOverview } from '../overview/FleetTaskOverview'
import { FleetScopePage } from '../scope/FleetScopePage'
import type { FleetScopeRef } from '../../../../../shared/fleet/trackers/overview-types'
import { useFleetTaskBrowser } from './use-fleet-task-browser'
import { forgetFleetTaskFields, useFleetTaskFields } from './use-fleet-task-fields'
import { onFleetTaskOpenRequest, takeFleetTaskOpenRequest } from './fleet-task-open-request'
import { onFleetTasksChanged } from '../work/fleet-task-change-events'
import { usePageTabAddress } from '../../forca-url/page-tab/page-tab-context'

const VIEW_KEY = 'forca.fleetTasks.view'

export function FleetTaskContent({
  target,
  onStartWorkspace
}: {
  target: RuntimeClientTarget
  onStartWorkspace: (task: FleetTask) => void
}): React.JSX.Element {
  const browser = useFleetTaskBrowser(target)
  const [openRef, setOpenRef] = useState<FleetTaskRef | null>(null)
  // A goal's or project's page; a task opened from it comes back to it.
  const [scope, setScope] = useState<FleetScopeRef | null>(null)
  const [creating, setCreating] = useState(false)
  const [startError, setStartError] = useState<string | null>(null)
  // The overview opens first unless the user last picked the list or the board.
  const [view, setView] = useState<FleetTaskView>(() => {
    const saved = localStorage.getItem(VIEW_KEY)
    return saved === 'board' || saved === 'list' ? saved : 'overview'
  })
  const { selection, show, reload } = browser
  // In a Tasks tab the address is forca://tasks while no task is open (FOR-430).
  usePageTabAddress(openRef ? null : 'forca://tasks')

  // An automatic move (or its undo) changes tasks while this page is open.
  useEffect(() => onFleetTasksChanged(reload), [reload])

  // Cmd-J opens a task here, and a chat's recap a goal, before or after this page is on screen.
  useEffect(() => {
    const openRequested = (): void => {
      const request = takeFleetTaskOpenRequest()
      if (!request) {
        return
      }
      if (request.kind === 'task') {
        show(request.ref.adapter, request.ref.sourceId)
      } else {
        setScope(request.scope)
      }
      // A goal's page shows only once no task is open over it.
      setOpenRef(request.kind === 'task' ? request.ref : null)
    }
    openRequested()
    return onFleetTaskOpenRequest(openRequested)
  }, [show])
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

  const changeView = (next: FleetTaskView): void => {
    setView(next)
    localStorage.setItem(VIEW_KEY, next)
    // A board needs every column, done included.
    if (next === 'board') {
      browser.setFilters({ category: 'all' })
    }
  }

  const moveTask = async (task: FleetTaskSummary, statusId: string): Promise<void> => {
    setStartError(null)
    try {
      await browser.client.update(task.ref, { statusId })
      browser.reload()
    } catch (caught) {
      setStartError(errorText(caught))
      throw caught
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
      ) : scope ? (
        <FleetScopePage
          key={`${scope.kind}:${scope.id}`}
          client={browser.client}
          scope={scope}
          onBack={() => setScope(null)}
          onOpen={setOpenRef}
          onOpenScope={setScope}
          onStart={(task) => void start(task)}
        />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          <FleetTaskToolbar
            browser={browser}
            canCreate={listCapabilities.includes('create')}
            onNewTask={() => setCreating(true)}
            view={view}
            onViewChange={changeView}
          />
          {view === 'overview' ? (
            <FleetTaskOverview client={browser.client} onOpen={setOpenRef} onOpenScope={setScope} />
          ) : (
            <FleetTaskFilterBar browser={browser} fields={fields} />
          )}
          {view === 'board' ? (
            <FleetTaskBoard
              data={browserListData(browser)}
              fields={fields}
              canMove={listCapabilities.includes('update')}
              onOpen={(task) => setOpenRef(task.ref)}
              onStart={(task) => void start(task)}
              onMove={moveTask}
            />
          ) : null}
          {view === 'board' && browser.hasMore ? (
            <div className="flex justify-center">
              <Button
                variant="ghost"
                size="sm"
                disabled={browser.loading}
                onClick={browser.loadMore}
              >
                Load more tasks
              </Button>
            </div>
          ) : null}
          {view !== 'list' ? null : (
            <FleetTaskList
              data={browserListData(browser)}
              onOpen={(task) => setOpenRef(task.ref)}
              onStart={(task) => void start(task)}
            />
          )}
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
          planning={listCapabilities.includes('planning')}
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
