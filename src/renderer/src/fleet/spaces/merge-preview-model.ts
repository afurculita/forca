// Forca fork: what the merge preview offers (fleet/plans/child-workspaces.md, step 3). Pure, so
// the order of the blocked states is tested without a window.
import type { WorktreeMergePreview } from '../../../../shared/fleet/chat-worktrees/worktree-merge-types'

export type ReadyPreview = Extract<WorktreeMergePreview, { ok: true }>

/** The one thing in the way of a merge, or null when "Merge" can run. */
export type MergeBlock = 'still-working' | 'open-parent' | 'ask-agent' | 'commit-and-merge' | null

/** A running agent comes first; then the parent's own edits, which only the person can settle;
 *  then clashing commits, which the agent fixes; then the child's uncommitted files, which
 *  "Commit and merge" settles in the same click. */
export function mergeBlock(preview: ReadyPreview, working: boolean): MergeBlock {
  if (working) {
    return 'still-working'
  }
  if (preview.parentClash.length > 0) {
    return 'open-parent'
  }
  if (preview.conflicts.length > 0) {
    return 'ask-agent'
  }
  if (preview.childEditCount > 0) {
    return 'commit-and-merge'
  }
  return null
}

/** The message the agent gets for "Ask the agent to fix it". */
export function fixConflictsPrompt(parentBranch: string, files: readonly string[]): string {
  return [
    `Rebase this branch onto ${parentBranch} and fix the conflicts in ${files.join(', ')}.`,
    'Keep both sides’ intent, run the checks, then commit.'
  ].join(' ')
}
