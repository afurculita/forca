// Forca fork: merge a chat worktree into the worktree it came from: rebase the child's branch onto the
// parent's, then fast-forward the parent's branch (fleet/plans/chat-worktrees.md, phase 3).
import path from 'node:path'
import { gitExecFileAsync } from '../../git/command-runner/git-exec-file'
import { gitOptionsForWorktree } from '../../git/command-runner/git-runtime-options'
import { runWithGitReadCacheInvalidation } from '../../git/source-control/git-read-cache-invalidation'
import { runWithGitWorktreeOperationLock } from '../../../shared/git/worktrees/git-worktree-operation-lock'
import type { WorktreeMergeResult } from '../../../shared/fleet/chat-worktrees/worktree-merge-types'

async function git(cwd: string, args: string[]): Promise<string> {
  const { stdout } = await gitExecFileAsync(args, gitOptionsForWorktree(cwd))
  return String(stdout).trim()
}

async function gitOrNull(cwd: string, args: string[]): Promise<string | null> {
  return git(cwd, args).catch(() => null)
}

const errorText = (error: unknown): string =>
  error instanceof Error ? error.message.split('\n').slice(0, 4).join('\n') : String(error)

/** The uncommitted paths in a worktree, at most a few, for the message. */
async function unsaved(cwd: string): Promise<string[]> {
  const out = await git(cwd, ['status', '--porcelain', '--untracked-files=normal', '--no-renames'])
  return out
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3))
}

/** True when both paths are different worktrees of one repo. */
async function sameRepo(childPath: string, parentPath: string): Promise<boolean> {
  const [childCommon, parentCommon] = await Promise.all([
    gitOrNull(childPath, ['rev-parse', '--path-format=absolute', '--git-common-dir']),
    gitOrNull(parentPath, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  ])
  return Boolean(
    childCommon &&
    parentCommon &&
    path.resolve(childCommon) === path.resolve(parentCommon) &&
    path.resolve(childPath) !== path.resolve(parentPath)
  )
}

/** True when nothing was done in the child: no edits, and no commits its parent's branch lacks.
 *  Removing such a worktree loses nothing. */
export async function worktreeIsPristine(args: {
  childPath: string
  parentPath: string
}): Promise<boolean> {
  const { childPath, parentPath } = args
  if (!(await sameRepo(childPath, parentPath))) {
    return false
  }
  const parentBranch = await gitOrNull(parentPath, ['symbolic-ref', '--short', '-q', 'HEAD'])
  if (!parentBranch || (await unsaved(childPath).catch(() => ['?'])).length > 0) {
    return false
  }
  const ahead = await gitOrNull(childPath, ['rev-list', '--count', `${parentBranch}..HEAD`])
  return ahead === '0'
}

export async function mergeWorktreeIntoParent(args: {
  childPath: string
  parentPath: string
}): Promise<WorktreeMergeResult> {
  const { childPath, parentPath } = args
  if (!(await sameRepo(childPath, parentPath))) {
    return { ok: false, reason: 'not-same-repo' }
  }
  const [childBranch, parentBranch] = await Promise.all([
    gitOrNull(childPath, ['symbolic-ref', '--short', '-q', 'HEAD']),
    gitOrNull(parentPath, ['symbolic-ref', '--short', '-q', 'HEAD'])
  ])
  if (!childBranch || !parentBranch) {
    return { ok: false, reason: 'not-branch' }
  }
  const childEdits = await unsaved(childPath)
  if (childEdits.length > 0) {
    return { ok: false, reason: 'child-dirty', detail: childEdits.slice(0, 5).join(', ') }
  }
  const parentEdits = await unsaved(parentPath)
  if (parentEdits.length > 0) {
    return { ok: false, reason: 'parent-dirty', detail: parentEdits.slice(0, 5).join(', ') }
  }
  const commits = Number(
    await git(childPath, ['rev-list', '--count', `${parentBranch}..${childBranch}`])
  )
  if (!commits) {
    return { ok: false, reason: 'nothing' }
  }
  return runWithGitReadCacheInvalidation(async () => {
    const rebased = await runWithGitWorktreeOperationLock(childPath, undefined, async () => {
      try {
        await git(childPath, ['rebase', parentBranch])
        return null
      } catch (error) {
        // Leave the child as it was: no half-done rebase.
        await gitOrNull(childPath, ['rebase', '--abort'])
        return errorText(error)
      }
    })
    if (rebased !== null) {
      return { ok: false, reason: 'conflict', detail: rebased }
    }
    const moved = await runWithGitWorktreeOperationLock(parentPath, undefined, async () => {
      try {
        await git(parentPath, ['merge', '--ff-only', childBranch])
        return null
      } catch (error) {
        return errorText(error)
      }
    })
    if (moved !== null) {
      return { ok: false, reason: 'parent-moved', detail: moved }
    }
    return { ok: true, commits, parentBranch, childBranch }
  })
}
