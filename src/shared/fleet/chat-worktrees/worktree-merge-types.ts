// Forca fork: the answer of `fleetWorktreeMerge.intoParent` (fleet/plans/chat-worktrees.md, phase 3).

export type WorktreeMergeStop =
  /** The two paths are not worktrees of one repo. */
  | 'not-same-repo'
  /** One of them is not on a branch. */
  | 'not-branch'
  /** The child has edits that are not committed; they would be left behind. */
  | 'child-dirty'
  /** The parent has edits that are not committed; moving its branch would touch them. */
  | 'parent-dirty'
  /** The child has no commits the parent lacks. */
  | 'nothing'
  /** Rebasing the child onto the parent hit conflicts; the rebase was undone. */
  | 'conflict'
  /** The parent's branch could not move forward to the child's (it moved meanwhile). */
  | 'parent-moved'

export type WorktreeMergeResult =
  | { ok: true; commits: number; parentBranch: string; childBranch: string }
  | { ok: false; reason: WorktreeMergeStop; detail?: string }
