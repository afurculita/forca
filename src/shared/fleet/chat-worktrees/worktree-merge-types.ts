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

/** One child for `fleetWorktreeMerge.childState` (fleet/plans/child-workspaces.md, step 2). */
export type ChildStateRequest = {
  id: string
  path: string
  /** The parent's path: commits are counted against its branch when both are one repo. */
  parentPath?: string
  /** The branch the child was made from, for a child in another repo. */
  baseRef?: string
}

/** What a child has to finish: commits its parent (or its base) lacks, and uncommitted files. */
export type ChildGitState = {
  /** False for a folder that is not a git checkout. */
  git: boolean
  commits: number
  edits: number
  /** True when `commits` counts against the parent's branch (a child in the parent's repo). */
  againstParent: boolean
}
