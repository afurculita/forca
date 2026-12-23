import { useState } from 'react'
import { Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/class-names'
import type {
  FleetTaskSummary,
  TaskStatus,
  TrackerFields
} from '../../../../../shared/fleet/trackers/tracker-types'
import { CATEGORY_DOT, type TaskListData } from './FleetTaskList'
import { FleetTaskBadges } from './FleetTaskBadges'
import { useFleetGoals } from './use-fleet-goals'
import { TaskLinkMenu } from '../../forca-url/copy-link/TaskLinkMenu'

const OTHER: TaskStatus = { id: '__other__', label: 'Other', category: 'todo' }

function taskKey(task: FleetTaskSummary): string {
  return `${task.ref.adapter}:${task.ref.sourceId}:${task.ref.id}`
}

/** Statuses from the tracker, plus any a task uses that the tracker did not list. */
function boardColumns(fields: TrackerFields, tasks: FleetTaskSummary[]): TaskStatus[] {
  const columns = [...fields.statuses]
  for (const task of tasks) {
    if (task.status && !columns.some((column) => column.id === task.status?.id)) {
      columns.push(task.status)
    }
  }
  return tasks.some((task) => !task.status) ? [...columns, OTHER] : columns
}

/** A copy of the map without one key; the React compiler cannot compile `{ [key]: _, ...rest }`. */
function withoutKey(map: Record<string, string>, key: string): Record<string, string> {
  const copy = { ...map }
  delete copy[key]
  return copy
}

export function FleetTaskBoard({
  data,
  fields,
  canMove,
  onOpen,
  onStart,
  onMove
}: {
  data: Pick<TaskListData, 'tasks' | 'client' | 'planning'>
  fields: TrackerFields
  canMove: boolean
  onOpen: (task: FleetTaskSummary) => void
  onStart: (task: FleetTaskSummary) => void
  onMove: (task: FleetTaskSummary, statusId: string) => Promise<void>
}): React.JSX.Element {
  // Moved cards show in their new column at once; the list reload confirms it.
  const [moved, setMoved] = useState<Record<string, string>>({})
  const [dropTarget, setDropTarget] = useState<string | null>(null)
  const tasks = data.tasks
  const goals = useFleetGoals(data.client, data.planning)
  const columns = boardColumns(fields, tasks)
  const statusOf = (task: FleetTaskSummary): string =>
    moved[taskKey(task)] ?? task.status?.id ?? OTHER.id

  const drop = (statusId: string, key: string): void => {
    setDropTarget(null)
    const task = tasks.find((candidate) => taskKey(candidate) === key)
    if (!task || statusOf(task) === statusId || statusId === OTHER.id) {
      return
    }
    setMoved((previous) => ({ ...previous, [key]: statusId }))
    void onMove(task, statusId).then(
      () => undefined,
      () => setMoved((previous) => withoutKey(previous, key))
    )
  }

  return (
    <div className="scrollbar-sleek flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
      {columns.map((column) => {
        const cards = tasks.filter((task) => statusOf(task) === column.id)
        return (
          <section
            key={column.id}
            aria-label={column.label}
            className={cn(
              'flex w-72 shrink-0 flex-col rounded-md border border-border/50 bg-muted/50',
              dropTarget === column.id && 'border-ring'
            )}
            onDragOver={(event) => {
              if (canMove) {
                event.preventDefault()
                setDropTarget(column.id)
              }
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(event) => {
              event.preventDefault()
              drop(column.id, event.dataTransfer.getData('text/plain'))
            }}
          >
            <header className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-muted-foreground">
              <span className={cn('size-2 rounded-full', CATEGORY_DOT[column.category])} />
              <span className="flex-1 truncate">{column.label}</span>
              <span>{cards.length}</span>
            </header>
            <div className="scrollbar-sleek flex min-h-16 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
              {cards.map((task) => (
                <TaskLinkMenu key={taskKey(task)} task={task}>
                  <article
                    draggable={canMove}
                    onDragStart={(event) => event.dataTransfer.setData('text/plain', taskKey(task))}
                    className="group cursor-pointer rounded-md border border-border bg-background p-2 shadow-xs"
                    onClick={() => onOpen(task)}
                  >
                    <p className="font-mono text-xs text-muted-foreground">{task.key}</p>
                    <p className="text-sm text-foreground">{task.title}</p>
                    <FleetTaskBadges task={task} goals={goals} />
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0 flex-1 truncate">
                        {[task.assignee?.name, task.due ? `due ${task.due}` : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      <span
                        className="can-hover:opacity-0 can-hover:group-hover:opacity-100"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Button variant="ghost" size="xs" onClick={() => onStart(task)}>
                          <Play />
                          Start
                        </Button>
                      </span>
                    </div>
                  </article>
                </TaskLinkMenu>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
