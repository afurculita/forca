import type { WorkspaceAttachment } from '../../../../../shared/worktree/types'

/** Workspace card label for a linked fleet task, e.g. "Linked task LOCAL-12". */
export function fleetReferenceLabel(item: WorkspaceAttachment): string {
  return `Linked task ${item.identifier ?? ''}`.trim()
}
