// Forca fork (FOR-520): a task's link, for Copy Link on task rows and ⌘J (fleet/plans/more-urls.md).
import { formatForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-format'
import { parseForcaUrl } from '../../../../../shared/fleet/forca-url/forca-url-parse'
import type { FleetTaskSummary } from '../../../../../shared/fleet/trackers/tracker-types'

/** `forca://tasks/FOR-12` for a Forca task; a task from another tracker keeps its ref link. */
export function taskLink(task: Pick<FleetTaskSummary, 'key' | 'ref'>): string {
  if (task.ref.adapter === 'local' && task.key) {
    const url = formatForcaUrl({ kind: 'task', key: task.key })
    if (parseForcaUrl(url)?.kind === 'task') {
      return url
    }
  }
  return formatForcaUrl({ kind: 'task-ref', ref: task.ref })
}

// The task open on the Tasks page, for ⌘J while Tasks is the full window.
let openTask: string | null = null

export function setOpenTaskLink(link: string | null): void {
  openTask = link
}

export function openTaskLink(): string | null {
  return openTask
}
