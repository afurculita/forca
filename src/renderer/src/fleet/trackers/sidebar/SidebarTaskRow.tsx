// Forca fork: one task in the sidebar's Work section (fleet/plans/work-in-forca.md, phase A).
import type React from 'react'
import { cn } from '@/lib/class-names'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { CATEGORY_DOT } from '../task-page/FleetTaskList'
import { KindBadge } from '../task-page/KindBadge'
import { openFleetTaskPage } from './open-in-tasks'

/** Next to its badge, "Decide: which icon?" reads "which icon?". */
function withoutKindPrefix(title: string): string {
  const rest = title.replace(/^(decide|verify):\s*/i, '')
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : title
}

export function SidebarTaskRow({
  task,
  note,
  badge
}: {
  task: FleetTaskSummary
  note?: string
  badge?: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      title={task.title}
      onClick={() => openFleetTaskPage(task.ref)}
      className="flex w-full min-w-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-left text-[12.5px] hover:bg-accent hover:text-accent-foreground"
    >
      {badge ? (
        <KindBadge task={task} />
      ) : (
        <span
          className={cn(
            'size-1.5 shrink-0 rounded-full',
            CATEGORY_DOT[task.status?.category ?? 'todo']
          )}
        />
      )}
      {badge ? null : (
        <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">{task.key}</span>
      )}
      <span className="min-w-0 flex-1 truncate">
        {badge ? withoutKindPrefix(task.title) : task.title}
      </span>
      {note ? <span className="shrink-0 text-[11px] text-muted-foreground">{note}</span> : null}
    </button>
  )
}
