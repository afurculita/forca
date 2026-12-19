// Forca fork (FOR-430): the forca:// address of what the Memory page shows, so a Memory tab's
// address follows the project and tab in view.
import { formatForcaUrl } from '../../../../shared/fleet/forca-url/forca-url-format'
import type { MemoryView } from './MemoryNav'

const PROJECT_KEY = /^project:(.+)$/

/**
 * A project's shelf, or the notes of the page's project. Null for views a link does not name
 * (You, Inbox, History, Import): the address stays as it was.
 */
export function memoryViewLink(view: MemoryView, current: string | null): string | null {
  if (view.kind === 'shelf') {
    const project = PROJECT_KEY.exec(view.key)?.[1]
    return project ? formatForcaUrl({ kind: 'memory', project, tab: 'memory' }) : null
  }
  if (view.kind === 'notes') {
    const project = current ? PROJECT_KEY.exec(current)?.[1] : undefined
    return project ? formatForcaUrl({ kind: 'memory', project, tab: 'knowledge' }) : null
  }
  return null
}
