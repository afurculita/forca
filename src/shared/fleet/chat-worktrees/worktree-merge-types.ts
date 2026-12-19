// Forca fork: the answer of `fleetWorktreeMerge.intoParent` (fleet/plans/chat-worktrees.md, phase 3).
import type { GitBranchChangeStatus } from '../../git/status/git-status-types'

export type WorktreeMergeStop =
  /** The two paths are not worktrees of one repo. */
  | 'not-same-repo'
  /** One of them is not on a branch. */
  | 'not-branch'
  /** The child has edits that are not committed; they would be left behind. */
  | 'child-dirty'
  /** Committing the child's edits first ("Commit and merge") failed. */
  | 'commit-failed'
  /** The parent has uncommitted edits in files the child changed; moving its branch would touch them. */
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

/** The answer of `fleetWorktreeMerge.preview`: what a merge would bring, and what is in its way
 *  (fleet/plans/child-workspaces.md, step 3). */
export type WorktreeMergePreview =
  | {
      ok: true
      parentBranch: string
      childBranch: string
      /** The comparison the diff view opens a file with. */
      compare: {
        baseRef: string
        baseOid: string | null
        compareRef: string
        headOid: string | null
        mergeBase: string | null
      }
      /** The newest commits first; `commitCount` counts them all. */
      commits: { oid: string; subject: string }[]
      commitCount: number
      files: { path: string; status: GitBranchChangeStatus; added?: number; removed?: number }[]
      fileCount: number
      added: number
      removed: number
      /** The child's uncommitted files; `childEditCount` counts them all. */
      childEdits: string[]
      childEditCount: number
      /** The parent's uncommitted files the merge would touch. */
      parentClash: string[]
      /** Files where the child's commits clash with the parent's. */
      conflicts: string[]
    }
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
