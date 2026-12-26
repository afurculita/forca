// Forca fork (FOR-543, fleet/plans/tasks-redesign.md): the body of a workspace's fixed Tasks tab.
// It shows the workspace's project only, moves between views and pages with its own back and
// forward (the head's buttons and the mouse's side buttons; Cmd-[ and Cmd-] step pages), and keeps
// where it is per workspace (tasks-tab-store.ts).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppStore } from '@/store'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { getExecutionHostIdForWorktree } from '@/lib/workspace/ownership/worktree-runtime-owner'
import { getRepoIdFromWorktreeId } from '../../../../../shared/worktree/id'
import { needsYouCount } from '../../../../../shared/fleet/trackers/sidebar-work'
import { isOpenTask, workKind } from '../../../../../shared/fleet/trackers/work-kinds'
import type {
  FleetTask,
  FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import { usePageTabAddress } from '../../forca-url/page-tab/page-tab-context'
import { findBrowserPage } from '../../forca-url/page-tab/page-tab-address'
import { fleetTrackersClient } from '../fleet-trackers-client'
import { useFleetScope } from '../scope/use-fleet-scope'
import { openFleetTaskComposer } from '../task-page/fleet-task-composer'
import { TasksTabHead } from './TasksTabHead'
import { NewTaskDialog } from './NewTaskDialog'
import { TasksTabContext, type TasksTabShared } from './tasks-tab-context'
import { TASKS_TAB_URL } from './tasks-tab-fixed'
import { isAddressKey } from './tasks-tab-keys'
import type { TasksTabNav, TasksTabPlace, TasksTabView } from './tasks-tab-nav'
import { EMPTY_TASKS_TAB, useTasksTabState, useTasksTabs } from './tasks-tab-store'
import { TasksTabWidthContext, useMeasuredTasksTabWidth } from './use-tasks-tab-width'
import { NowView } from './views/NowView'
import { RoadmapView } from './views/RoadmapView'
import { TasksView } from './views/TasksView'
import { DecisionsView } from './views/DecisionsView'
import { ActivityView } from './views/ActivityView'
import { TaskPage } from './pages/TaskPage'
import { PlanPage } from './pages/PlanPage'

const VIEWS = {
  now: NowView,
  roadmap: RoadmapView,
  tasks: TasksView,
  decisions: DecisionsView,
  activity: ActivityView
} satisfies Record<TasksTabView, React.ComponentType<{ projectId: string; nav: TasksTabNav }>>

/** A key typed outside a field: `/` focuses the search, unless something takes text. */
function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  )
}

/** The Tasks tab in a Forca page tab: `pageId` is its browser page, `addressKey` the address's task. */
export function TasksTabInPage({
  pageId,
  addressKey
}: {
  pageId: string
  addressKey: string | null
}): React.JSX.Element | null {
  const [worktreeId] = useState(
    () => findBrowserPage(pageId)?.worktreeId ?? useAppStore.getState().activeWorktreeId
  )
  return worktreeId ? (
    <TasksTab key={worktreeId} worktreeId={worktreeId} addressKey={addressKey} />
  ) : null
}

export function TasksTab({
  worktreeId,
  addressKey
}: {
  worktreeId: string
  addressKey: string | null
}): React.JSX.Element {
  const t = useTranslate()
  const projectId = getRepoIdFromWorktreeId(worktreeId)
  const projectName = useAppStoreKey(
    'repos',
    (repos) => repos.find((repo) => repo.id === projectId)?.displayName ?? ''
  )
  const target = useWorktreeRuntimeTarget(worktreeId)
  const client = useMemo(() => fleetTrackersClient(target ?? { kind: 'local' }), [target])
  const { data: scope, reload: reloadScope } = useFleetScope(client, {
    kind: 'project',
    id: projectId
  })
  const state = useTasksTabState(worktreeId)
  const { place } = state
  const [creating, setCreating] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const width = useMeasuredTasksTabWidth(rootRef)

  const nav = useMemo((): TasksTabNav => {
    const go = (next: (current: TasksTabPlace) => TasksTabPlace): void => {
      const tabs = useTasksTabs.getState()
      tabs.go(worktreeId, next((tabs.byWorkspace[worktreeId] ?? EMPTY_TASKS_TAB).place))
    }
    return {
      openTask: (key) => go((current) => ({ view: current.view, page: { kind: 'task', key } })),
      openPlan: (goalId) =>
        go((current) => ({ view: current.view, page: { kind: 'plan', goalId } })),
      setView: (view) => go(() => ({ view, page: null })),
      back: () => useTasksTabs.getState().back(worktreeId)
    }
  }, [worktreeId])
  const forward = useCallback(() => useTasksTabs.getState().forward(worktreeId), [worktreeId])

  // A link or restored address naming a task opens it, unless a task page is already open.
  const [startKey] = useState(addressKey)
  useEffect(() => {
    const current = useTasksTabs.getState().byWorkspace[worktreeId]?.place.page
    if (startKey && current?.kind !== 'task') {
      nav.openTask(startKey)
    }
  }, [nav, startKey, worktreeId])
  // The task page writes its own address (FleetTaskDetail); elsewhere it is forca://tasks.
  usePageTabAddress(place.page?.kind === 'task' ? null : TASKS_TAB_URL)

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (
        event.key !== '/' ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return
      }
      const root = rootRef.current
      const focused = document.activeElement
      // Only for this tab: nothing focused, or focus inside it.
      if (focused && focused !== document.body && !root?.contains(focused)) {
        return
      }
      event.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const startTask = useCallback(
    (task: FleetTask | FleetTaskSummary): void => {
      const start = (full: FleetTask): void =>
        openFleetTaskComposer({
          task: full,
          hostId: getExecutionHostIdForWorktree(useAppStore.getState(), worktreeId),
          projectId,
          telemetrySource: 'sidebar'
        })
      if ('descriptionMarkdown' in task) {
        start(task)
      } else {
        void client.get(task.ref).then(start, () => undefined)
      }
    },
    [client, projectId, worktreeId]
  )
  const shared = useMemo(
    (): TasksTabShared => ({ worktreeId, client, scope, reloadScope, startTask }),
    [client, reloadScope, scope, startTask, worktreeId]
  )

  const tasks = scope?.tasks ?? []
  const counts = {
    now: scope ? needsYouCount(scope.tasks, scope.goals, projectId) : 0,
    decisions: tasks.filter((task) => isOpenTask(task) && workKind(task) === 'decision').length
  }
  const page = place.page
  const pageLabel = !page
    ? null
    : page.kind === 'task'
      ? isAddressKey(page.key)
        ? page.key
        : t('fleet.tasksTab.task', 'Task')
      : (scope?.goals.find((goal) => goal.id === page.goalId)?.name ??
        t('fleet.tasksTab.planCrumb', 'Plan'))
  const View = VIEWS[place.view]

  return (
    <TasksTabContext.Provider value={shared}>
      <TasksTabWidthContext.Provider value={width}>
        <div
          ref={rootRef}
          data-forca-tasks-tab={worktreeId}
          className="flex min-h-0 min-w-0 flex-1 flex-col bg-background"
          // The mouse's side buttons step back and forward, as in a browser.
          onMouseUp={(event) => {
            if (event.button === 3) {
              event.preventDefault()
              nav.back()
            } else if (event.button === 4) {
              event.preventDefault()
              forward()
            }
          }}
        >
          <TasksTabHead
            projectName={projectName}
            view={place.view}
            pageLabel={pageLabel}
            counts={counts}
            query={state.query}
            canBack={state.back.length > 0}
            canForward={state.forward.length > 0}
            narrow={width.narrow}
            searchRef={searchRef}
            onView={nav.setView}
            onQuery={(query) => {
              useTasksTabs.getState().setQuery(worktreeId, query)
              // Search finds tasks: typing shows the Tasks view.
              if (query && (place.view !== 'tasks' || place.page)) {
                nav.setView('tasks')
              }
            }}
            onBack={nav.back}
            onForward={forward}
            onNew={() => setCreating(true)}
          />
          <div className="scrollbar-sleek flex min-h-0 flex-1 flex-col overflow-auto">
            {page?.kind === 'task' ? (
              <TaskPage key={page.key} projectId={projectId} nav={nav} taskKey={page.key} />
            ) : page?.kind === 'plan' ? (
              <PlanPage key={page.goalId} projectId={projectId} nav={nav} goalId={page.goalId} />
            ) : (
              <View projectId={projectId} nav={nav} />
            )}
          </div>
          <NewTaskDialog
            open={creating}
            onOpenChange={setCreating}
            projectId={projectId}
            projectName={projectName}
            onCreated={(key) => {
              setCreating(false)
              reloadScope()
              nav.openTask(key)
            }}
          />
        </div>
      </TasksTabWidthContext.Provider>
    </TasksTabContext.Provider>
  )
}
