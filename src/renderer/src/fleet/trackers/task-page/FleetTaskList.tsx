import { Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import type {
  FleetTaskSummary,
  TaskStatusCategory
} from '../../../../../shared/fleet/trackers/tracker-types'
import type { FleetTaskBrowser } from './use-fleet-task-browser'
import type { FleetTrackersClient } from '../fleet-trackers-client'
import { FleetTaskBadges } from './FleetTaskBadges'
import { useFleetGoals } from './use-fleet-goals'
import { TaskLinkMenu } from '../../forca-url/copy-link/TaskLinkMenu'

export const CATEGORY_DOT: Record<TaskStatusCategory, string> = {
  todo: 'bg-muted-foreground/50',
  doing: 'bg-status-warning',
  done: 'bg-status-success'
}

/** What a task list or board shows: one tracker's page of tasks, or a goal's or project's tasks. */
export type TaskListData = {
  tasks: FleetTaskSummary[]
  client: FleetTrackersClient
  /** The tasks keep goals and blocked, so badges need the goals list. */
  planning: boolean
  error: string | null
  loading: boolean
  hasMore: boolean
  loadMore: () => void
  emptyText: string
}

export function browserListData(browser: FleetTaskBrowser): TaskListData {
  return {
    tasks: browser.tasks,
    client: browser.client,
    planning: browserHasPlanning(browser),
    error: browser.error,
    loading: browser.loading,
    hasMore: browser.hasMore,
    loadMore: browser.loadMore,
    emptyText:
      browser.trackers.length === 0
        ? 'No tracker is ready. Set one up in Settings → Integrations → More task trackers.'
        : 'No tasks here.'
  }
}

export function FleetTaskList({
  data: browser,
  onOpen,
  onStart
}: {
  data: TaskListData
  onOpen: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const goals = useFleetGoals(browser.client, browser.planning)
  return (
    <>
      {browser.error ? <p className="text-xs text-destructive">{browser.error}</p> : null}

      <div className="scrollbar-sleek min-h-0 flex-1 overflow-auto rounded-md border border-border/50 bg-muted/50">
        {browser.tasks.length === 0 && !browser.loading ? (
          <p className="p-6 text-center text-sm text-muted-foreground">{browser.emptyText}</p>
        ) : (
          <ul className="divide-y divide-border/50">
            {browser.tasks.map((task) => (
              <TaskLinkMenu
                key={`${task.ref.adapter}:${task.ref.sourceId}:${task.ref.id}`}
                task={task}
              >
                <li className="group flex items-center gap-3 px-3 py-2 hover:bg-accent/40">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    onClick={() => onOpen(task)}
                  >
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        CATEGORY_DOT[task.status?.category ?? 'todo']
                      )}
                      title={task.status?.label}
                    />
                    <span className="w-24 shrink-0 truncate font-mono text-xs text-muted-foreground">
                      {task.key}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                      {task.title}
                    </span>
                    <FleetTaskBadges task={task} goals={goals} />
                    <span className="hidden w-28 shrink-0 truncate text-xs text-muted-foreground sm:block">
                      {task.status?.label ?? ''}
                    </span>
                    <span className="hidden w-28 shrink-0 truncate text-xs text-muted-foreground md:block">
                      {task.assignee?.name ?? ''}
                    </span>
                  </button>
                  <span className="can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100">
                    <Button variant="outline" size="xs" onClick={() => onStart(task)}>
                      <Play />
                      Start
                    </Button>
                  </span>
                </li>
              </TaskLinkMenu>
            ))}
          </ul>
        )}
        {browser.hasMore ? (
          <div className="p-2 text-center">
            <Button variant="ghost" size="sm" disabled={browser.loading} onClick={browser.loadMore}>
              Load more
            </Button>
          </div>
        ) : null}
      </div>
    </>
  )
}

/** Whether the selected tracker keeps goals and blocked, so badges need the goals list. */
export function browserHasPlanning(browser: FleetTaskBrowser): boolean {
  return !!browser.trackers
    .find((tracker) => tracker.id === browser.selection.adapter)
    ?.capabilities.includes('planning')
}
