// Forca fork (FOR-520): right-click a task row for Copy Link (fleet/plans/more-urls.md).
import type React from 'react'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@/components/ui/context-menu'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'
import { CopyLinkMenuItem } from './CopyLinkMenuItem'
import { taskLink } from './task-link'

export function TaskLinkMenu({
  task,
  children
}: {
  task: Pick<FleetTaskSummary, 'key' | 'ref'>
  /** One element that takes a ref and pointer handlers (the row itself). */
  children: React.ReactElement
}): React.JSX.Element {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <CopyLinkMenuItem url={taskLink(task)} menuKind="context" />
      </ContextMenuContent>
    </ContextMenu>
  )
}
