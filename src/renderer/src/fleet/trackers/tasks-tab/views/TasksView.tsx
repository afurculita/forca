// Forca fork (FOR-544, fleet/plans/tasks-redesign.md "Tasks"): the project's tasks as a list grouped
// by plan (or status, feature, none), or as the board, with the tab's search. No project picker.
import { useEffect, useMemo, useState } from 'react'
import { useWorktreeRuntimeTarget } from '@/runtime/rpc/targets/use-worktree-runtime-target'
import { useAppStoreKey } from '@/store/use-app-store-keys'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '@/components/ui/button'
import type { TaskActor } from '../../../../../../shared/fleet/trackers/task-history'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../../shared/fleet/trackers/tracker-types'
import { isOpenTask } from '../../../../../../shared/fleet/trackers/work-kinds'
import { isForUser } from '../../../../../../shared/fleet/trackers/needs-you'
import { errorText } from '../../fleet-trackers-client'
import { FleetTaskBoard } from '../../task-page/FleetTaskBoard'
import { FleetTaskFilterBar } from '../../task-page/FleetTaskFilterBar'
import { browserListData } from '../../task-page/FleetTaskList'
import { useFleetTaskBrowser } from '../../task-page/use-fleet-task-browser'
import { useFleetTaskFields } from '../../task-page/use-fleet-task-fields'
import { onFleetTasksChanged } from '../../work/fleet-task-change-events'
import { NewTaskDialog } from '../NewTaskDialog'
import { useTasksTab } from '../tasks-tab-context'
import { taskPageKey } from '../tasks-tab-keys'
import type { TasksTabViewProps } from '../tasks-tab-nav'
import { useTasksTabState } from '../tasks-tab-store'
import { TaskList } from './tasks-list/TaskList'
import { TasksToolbar, type TaskLayout } from './tasks-list/TasksToolbar'
import {
  DEFAULT_TASK_LIST_FILTER,
  TASK_GROUPINGS,
  TASK_SHOWS,
  phaseNumbers,
  taskGroups,
  taskLabels,
  type TaskListFilter
} from './tasks-list/task-list-model'
import { useChatFacts, useCommitCounts } from './use-task-facts'

const LAYOUT_KEY = 'forca.tasksTab.layout'
const filterKey = (projectId: string) => `forca.tasksTab.filter.${projectId}`
const EMPTY: FleetTaskSummary[] = []

function readLayout(): TaskLayout {
  try {
    return localStorage.getItem(LAYOUT_KEY) === 'board' ? 'board' : 'list'
  } catch {
    return 'list'
  }
}

function readFilter(projectId: string): TaskListFilter {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(filterKey(projectId)) ?? 'null')
    if (typeof raw !== 'object' || raw === null) {
      return DEFAULT_TASK_LIST_FILTER
    }
    const field = (name: string): unknown => (name in raw ? Reflect.get(raw, name) : undefined)
    return {
      show: TASK_SHOWS.find((show) => show === field('show')) ?? 'open',
      group: TASK_GROUPINGS.find((group) => group === field('group')) ?? 'plan',
      // Kind and label are narrow choices; they start cleared each time.
      kind: null,
      label: null
    }
  } catch {
    return DEFAULT_TASK_LIST_FILTER
  }
}

function saveFilter(projectId: string, filter: TaskListFilter): void {
  try {
    localStorage.setItem(
      filterKey(projectId),
      JSON.stringify({ show: filter.show, group: filter.group })
    )
  } catch {
    // Private storage: the choice lasts until the window closes.
  }
}

function TasksBoard({
  projectId,
  onOpen
}: {
  projectId: string
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const { worktreeId, startTask } = useTasksTab()
  const target = useWorktreeRuntimeTarget(worktreeId) ?? { kind: 'local' as const }
  const browser = useFleetTaskBrowser(target, { adapter: 'local', sourceId: projectId })
  const { query } = useTasksTabState(worktreeId)
  const [moveError, setMoveError] = useState<string | null>(null)
  const capabilities =
    browser.trackers.find((tracker) => tracker.id === 'local')?.capabilities ?? []
  const fields = useFleetTaskFields(browser.client, 'local', projectId, capabilities)
  const { setFilters, reload } = browser

  // The head's search is the board's text filter; a board needs every column, done included.
  useEffect(() => setFilters({ text: query, category: 'all' }), [query, setFilters])
  useEffect(() => onFleetTasksChanged(reload), [reload])

  const moveTask = async (task: FleetTaskSummary, statusId: string): Promise<void> => {
    setMoveError(null)
    try {
      await browser.client.update(task.ref, { statusId })
      reload()
    } catch (caught) {
      setMoveError(errorText(caught))
      throw caught
    }
  }
  return (
    <>
      <FleetTaskFilterBar browser={browser} fields={fields} />
      {moveError ? <p className="text-xs text-destructive">{moveError}</p> : null}
      <FleetTaskBoard
        data={browserListData(browser)}
        fields={fields}
        canMove={capabilities.includes('update')}
        onOpen={onOpen}
        onStart={startTask}
        onMove={moveTask}
      />
      {browser.hasMore ? (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" disabled={browser.loading} onClick={browser.loadMore}>
            Load more tasks
          </Button>
        </div>
      ) : null}
    </>
  )
}

function TasksListPart({
  projectId,
  filter,
  onOpen
}: {
  projectId: string
  filter: TaskListFilter
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const t = useTranslate()
  const { client, scope, worktreeId } = useTasksTab()
  const { query } = useTasksTabState(worktreeId)
  const tasks = scope?.tasks ?? EMPTY
  const goals = useMemo(() => scope?.goals ?? [], [scope])
  const running = useMemo(
    () =>
      tasks.filter(
        (task) => isOpenTask(task) && !isForUser(task) && task.status?.category === 'doing'
      ),
    [tasks]
  )
  const chats = useChatFacts(
    client.target,
    useMemo(() => running.flatMap((task) => task.planning?.chats ?? []), [running])
  )
  const commits = useCommitCounts(client.target, projectId)
  const facts = useMemo(() => {
    const agents = new Map<string, TaskActor>()
    for (const task of running) {
      const chat = (task.planning?.chats ?? [])
        .map((id) => chats.get(id))
        .find((entry) => entry?.agent && (entry.state === 'working' || entry.state === 'waiting'))
      if (chat?.agent) {
        agents.set(fleetTaskUri(task.ref), { type: 'agent', agent: chat.agent })
      }
    }
    return { agents, commits, phaseNumbers: phaseNumbers(tasks) }
  }, [chats, commits, running, tasks])
  const groups = useMemo(
    () => taskGroups(tasks, goals, filter, query),
    [filter, goals, query, tasks]
  )
  return (
    <TaskList
      groups={groups}
      facts={facts}
      onOpen={onOpen}
      emptyText={
        scope
          ? t('fleet.tasksList.empty', 'No tasks match.')
          : t('fleet.tasksList.loading', 'Loading tasks')
      }
    />
  )
}

export function TasksView({ projectId, nav }: TasksTabViewProps): React.JSX.Element {
  const { scope, reloadScope } = useTasksTab()
  const projectName = useAppStoreKey(
    'repos',
    (repos) => repos.find((repo) => repo.id === projectId)?.displayName ?? ''
  )
  const [layout, setLayout] = useState(readLayout)
  const [filter, setFilter] = useState(() => readFilter(projectId))
  const [creating, setCreating] = useState(false)
  const labels = useMemo(() => taskLabels(scope?.tasks ?? EMPTY), [scope])
  const open = (task: FleetTaskSummary): void => nav.openTask(taskPageKey(task))

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2.5 px-4 py-3">
      <TasksToolbar
        filter={filter}
        labels={labels}
        layout={layout}
        onFilter={(next) => {
          setFilter(next)
          saveFilter(projectId, next)
        }}
        onLayout={(next) => {
          setLayout(next)
          try {
            localStorage.setItem(LAYOUT_KEY, next)
          } catch {
            // Private storage: the choice lasts until the window closes.
          }
        }}
        onNew={() => setCreating(true)}
      />
      {layout === 'board' ? (
        <TasksBoard projectId={projectId} onOpen={open} />
      ) : (
        <TasksListPart projectId={projectId} filter={filter} onOpen={open} />
      )}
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
  )
}
