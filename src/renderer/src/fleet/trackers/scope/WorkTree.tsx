// Forca fork: a goal's or project's tasks nested under the task they came from, so the user sees
// how the work forked (fleet/plans/work-tracking.md, phase B).
import { useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/class-names'
import {
  fleetTaskUri,
  type FleetTaskSummary
} from '../../../../../shared/fleet/trackers/tracker-types'
import {
  isOpenTask,
  workTree,
  type WorkTreeNode
} from '../../../../../shared/fleet/trackers/work-kinds'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { KindBadge } from '../task-page/KindBadge'
import { TaskLinkMenu } from '../../forca-url/copy-link/TaskLinkMenu'

type Node = WorkTreeNode<FleetTaskSummary>

/** Open tasks anywhere below a node, shown when it is folded. */
function openBelow(node: Node): number {
  return node.children.reduce(
    (sum, child) => sum + (isOpenTask(child.task) ? 1 : 0) + openBelow(child),
    0
  )
}

function TreeRow({
  node,
  depth,
  onOpen
}: {
  node: Node
  depth: number
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const [open, setOpen] = useState(true)
  const { task, children } = node
  const done = !isOpenTask(task)
  const hidden = open ? 0 : openBelow(node)
  return (
    <li>
      <div
        className="flex items-center gap-2 py-1.5 pr-3 hover:bg-accent/40"
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
      >
        {children.length ? (
          <button
            type="button"
            className="shrink-0 rounded text-muted-foreground hover:text-foreground"
            aria-label={open ? `Fold ${task.key}` : `Unfold ${task.key}`}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
        ) : (
          <span className="size-4 shrink-0" />
        )}
        <TaskLinkMenu task={task}>
          <button
            type="button"
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
            onClick={() => onOpen(task)}
          >
            <span
              className={cn(
                'size-2 shrink-0 rounded-full',
                CATEGORY_DOT[task.status?.category ?? 'todo']
              )}
              title={task.status?.label}
            />
            <span className="w-16 shrink-0 truncate font-mono text-xs text-muted-foreground">
              {task.key}
            </span>
            <KindBadge task={task} />
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-sm',
                done ? 'text-muted-foreground' : 'text-foreground'
              )}
            >
              {task.title}
            </span>
            {hidden ? (
              <span className="shrink-0 text-xs text-muted-foreground">{hidden} open below</span>
            ) : null}
            <span className="hidden w-24 shrink-0 truncate text-right text-xs text-muted-foreground sm:block">
              {task.status?.label}
            </span>
          </button>
        </TaskLinkMenu>
      </div>
      {open && children.length ? (
        <ul>
          {children.map((child) => (
            <TreeRow
              key={fleetTaskUri(child.task.ref)}
              node={child}
              depth={depth + 1}
              onOpen={onOpen}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function WorkTree({
  tasks,
  emptyText,
  onOpen
}: {
  tasks: readonly FleetTaskSummary[]
  emptyText: string
  onOpen: (task: FleetTaskSummary) => void
}): React.JSX.Element {
  const tree = workTree(tasks)
  return (
    <div className="scrollbar-sleek min-h-0 flex-1 overflow-auto rounded-md border border-border/50 bg-muted/30">
      {tree.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="py-1">
          {tree.map((node) => (
            <TreeRow key={fleetTaskUri(node.task.ref)} node={node} depth={0} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </div>
  )
}
