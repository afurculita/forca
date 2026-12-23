// Forca fork: one task in the sidebar's Work section (fleet/plans/work-in-forca.md, phase A).
import type React from 'react'
import { cn } from '@/lib/class-names'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import {
  WORK_KIND_LABEL,
  workKind,
  type WorkKind
} from '../../../../../shared/fleet/trackers/work-kinds'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { openFleetTaskPage } from './open-in-tasks'
import { TaskLinkMenu } from '../../forca-url/copy-link/TaskLinkMenu'

/** Next to its tag, "Decide: which icon?" reads "which icon?". */
function withoutKindPrefix(title: string): string {
  const rest = title.replace(/^(decide|verify):\s*/i, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title
}

// A quiet tag, not the Tasks page's badge: the sidebar has many rows and little room.
const KIND_TAG: Record<WorkKind, string> = {
  decision: 'bg-status-warning-background text-status-warning-text',
  verify: 'bg-muted text-muted-foreground',
  phase: 'bg-muted text-muted-foreground',
  'follow-up': 'bg-muted text-muted-foreground'
}

function KindTag({ task }: { task: FleetTaskSummary }): React.JSX.Element | null {
  const kind = workKind(task)
  return kind ? (
    <span
      className={cn(
        'shrink-0 rounded px-1 py-px text-[10px] leading-[14px] font-medium',
        KIND_TAG[kind]
      )}
    >
      {WORK_KIND_LABEL[kind]}
    </span>
  ) : null
}

export function SidebarTaskRow({
  task,
  note,
  badge
}: {
  task: FleetTaskSummary
  /** Shown at the row's right edge, e.g. an icon for where the work runs. */
  note?: React.ReactNode
  badge?: boolean
}): React.JSX.Element {
  return (
    <TaskLinkMenu task={task}>
      <button
        type="button"
        title={task.title}
        onClick={() => openFleetTaskPage(task.ref)}
        className="flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] text-foreground/85 hover:bg-accent/60 hover:text-foreground"
      >
        {badge ? (
          <KindTag task={task} />
        ) : (
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full',
              CATEGORY_DOT[task.status?.category ?? 'todo']
            )}
          />
        )}
        {badge ? null : (
          <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-muted-foreground/70">
            {task.key}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate">
          {badge ? withoutKindPrefix(task.title) : task.title}
        </span>
        {note}
      </button>
    </TaskLinkMenu>
  )
}
