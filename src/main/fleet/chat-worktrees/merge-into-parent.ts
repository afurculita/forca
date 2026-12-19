// Forca fork: merge a chat worktree into the worktree it came from: rebase the child's branch onto the
// parent's, then fast-forward the parent's branch (fleet/plans/chat-worktrees.md, phase 3).
import path from 'node:path'
import { gitExecFileAsync } from '../../git/command-runner/git-exec-file'
import { gitOptionsForWorktree } from '../../git/command-runner/git-runtime-options'
import { runWithGitReadCacheInvalidation } from '../../git/source-control/git-read-cache-invalidation'
import { runWithGitWorktreeOperationLock } from '../../../shared/git/worktrees/git-worktree-operation-lock'
import type {
  WorktreeMergePreview,
  WorktreeMergeResult
} from '../../../shared/fleet/chat-worktrees/worktree-merge-types'
import type { GitBranchChangeStatus } from '../../../shared/git/status/git-status-types'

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
  // Not trimmed: a line starts with a space when only the working copy changed (" M a.txt").
  const { stdout } = await gitExecFileAsync(
    ['status', '--porcelain', '--untracked-files=normal', '--no-renames'],
    gitOptionsForWorktree(cwd)
  )
  return String(stdout)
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

/** The files the child's own commits change, from where it left the parent. */
async function childFiles(
  childPath: string,
  parentBranch: string,
  childRef: string
): Promise<string[]> {
  const out = await gitOrNull(childPath, [
    'diff',
    '--name-only',
    '--no-renames',
    `${parentBranch}...${childRef}`
  ])
  return out ? out.split('\n').filter(Boolean) : []
}

/** The parent's uncommitted paths that are also among the child's: only these stop a merge.
 *  An untracked folder ("dir/") clashes with any child file inside it. */
export function clashingEdits(parentEdits: readonly string[], files: readonly string[]): string[] {
  const touched = new Set(files)
  return parentEdits.filter((edit) =>
    edit.endsWith('/') ? files.some((file) => file.startsWith(edit)) : touched.has(edit)
  )
}

export async function mergeWorktreeIntoParent(args: {
  childPath: string
  parentPath: string
  /** Commits the child's uncommitted files with this message first ("Commit and merge"). */
  commitMessage?: string
}): Promise<WorktreeMergeResult> {
  const { childPath, parentPath, commitMessage } = args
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
  return runWithGitReadCacheInvalidation(async () => {
    const childEdits = await unsaved(childPath)
    if (childEdits.length > 0) {
      if (!commitMessage) {
        return { ok: false, reason: 'child-dirty', detail: childEdits.slice(0, 5).join(', ') }
      }
      const committed = await runWithGitWorktreeOperationLock(childPath, undefined, async () => {
        try {
          await git(childPath, ['add', '-A'])
          await git(childPath, ['commit', '-q', '-m', commitMessage])
          return null
        } catch (error) {
          return errorText(error)
        }
      })
      if (committed !== null) {
        return { ok: false, reason: 'commit-failed', detail: committed }
      }
    }
    const commits = Number(
      await git(childPath, ['rev-list', '--count', `${parentBranch}..${childBranch}`])
    )
    if (!commits) {
      return { ok: false, reason: 'nothing' }
    }
    // Edits in the parent stop the merge only when they touch the child's files; git's
    // fast-forward keeps the others as they are.
    const clash = clashingEdits(
      await unsaved(parentPath),
      await childFiles(childPath, parentBranch, childBranch)
    )
    if (clash.length > 0) {
      return { ok: false, reason: 'parent-dirty', detail: clash.slice(0, 5).join(', ') }
    }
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

const PREVIEW_COMMITS = 20
const PREVIEW_FILES = 100
const PREVIEW_EDITS = 20

/** The files a merge of the two would clash in, without touching either worktree. */
async function conflictsOf(
  childPath: string,
  parentBranch: string,
  childBranch: string
): Promise<string[]> {
  try {
    await git(childPath, [
      'merge-tree',
      '--write-tree',
      '--name-only',
      '--no-messages',
      parentBranch,
      childBranch
    ])
    return []
  } catch (error) {
    // Exit 1 lists the tree, then the clashing files; any other failure says nothing.
    const out = error instanceof Error && 'stdout' in error ? String(error.stdout) : ''
    return out.split('\n').slice(1).filter(Boolean)
  }
}

function numstat(out: string): Map<string, { added: number; removed: number }> {
  const counts = new Map<string, { added: number; removed: number }>()
  for (const line of out.split('\n').filter(Boolean)) {
    const [added, removed, ...rest] = line.split('\t')
    // Binary files show "-": they count as a changed file with no lines.
    counts.set(rest.join('\t'), { added: Number(added) || 0, removed: Number(removed) || 0 })
  }
  return counts
}

const STATUS: Record<string, GitBranchChangeStatus> = {
  A: 'added',
  D: 'deleted',
  M: 'modified'
}

/** What "Merge" would bring into the parent, and what stands in its way, for the preview. */
export async function previewWorktreeMerge(args: {
  childPath: string
  parentPath: string
}): Promise<WorktreeMergePreview> {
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
  const [childEdits, parentEdits, baseOid, headOid, mergeBase, count, log] = await Promise.all([
    unsaved(childPath),
    unsaved(parentPath),
    gitOrNull(childPath, ['rev-parse', parentBranch]),
    gitOrNull(childPath, ['rev-parse', childBranch]),
    gitOrNull(childPath, ['merge-base', parentBranch, childBranch]),
    gitOrNull(childPath, ['rev-list', '--count', `${parentBranch}..${childBranch}`]),
    gitOrNull(childPath, [
      'log',
      `-n${PREVIEW_COMMITS}`,
      '--format=%H%x1f%s',
      `${parentBranch}..${childBranch}`
    ])
  ])
  const commitCount = Number(count ?? 0) || 0
  if (commitCount === 0 && childEdits.length === 0) {
    return { ok: false, reason: 'nothing' }
  }
  const range = mergeBase ? [mergeBase, childBranch] : [`${parentBranch}...${childBranch}`]
  const [names, stats, conflicts] = await Promise.all([
    gitOrNull(childPath, ['diff', '--name-status', '--no-renames', ...range]),
    gitOrNull(childPath, ['diff', '--numstat', '--no-renames', ...range]),
    commitCount > 0 ? conflictsOf(childPath, parentBranch, childBranch) : Promise.resolve([])
  ])
  const counts = numstat(stats ?? '')
  const files = (names ?? '')
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [code, ...rest] = line.split('\t')
      const file = rest.join('\t')
      return { path: file, status: STATUS[code.charAt(0)] ?? 'modified', ...counts.get(file) }
    })
  const lines = [...counts.values()]
  return {
    ok: true,
    parentBranch,
    childBranch,
    compare: { baseRef: parentBranch, baseOid, compareRef: childBranch, headOid, mergeBase },
    commits: (log ?? '')
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const [oid, subject] = line.split('\x1f')
        return { oid, subject: subject ?? '' }
      }),
    commitCount,
    files: files.slice(0, PREVIEW_FILES),
    fileCount: files.length,
    added: lines.reduce((sum, entry) => sum + entry.added, 0),
    removed: lines.reduce((sum, entry) => sum + entry.removed, 0),
    childEdits: childEdits.slice(0, PREVIEW_EDITS),
    childEditCount: childEdits.length,
    parentClash: clashingEdits(parentEdits, [...files.map((file) => file.path), ...childEdits]),
    conflicts
  }
}

/** Deletes a child's branch after its worktree is gone (fleet/plans/child-workspaces.md, step 4).
 *  Without `force` it deletes only once git confirms `into` holds the branch's last commit, so a
 *  merged child never loses work; `force` is for "Throw away", which the person confirmed. */
export async function dropChildBranch(args: {
  repoPath: string
  branch: string
  into?: string
  force?: boolean
}): Promise<{ dropped: boolean }> {
  const { repoPath, branch, into, force } = args
  if (!force) {
    const held = into
      ? await gitOrNull(repoPath, ['merge-base', '--is-ancestor', branch, into]).then(
          (out) => out !== null
        )
      : false
    if (!held) {
      return { dropped: false }
    }
  }
  const dropped = await runWithGitReadCacheInvalidation(() =>
    gitOrNull(repoPath, ['branch', '-D', '--', branch])
  )
  return { dropped: dropped !== null }
}

/** Commits every uncommitted file in a worktree ("Commit and create PR"). */
export async function commitAllIn(args: {
  path: string
  message: string
}): Promise<{ ok: true; files: number } | { ok: false; detail: string }> {
  const { path: cwd, message } = args
  return runWithGitReadCacheInvalidation(() =>
    runWithGitWorktreeOperationLock(cwd, undefined, async () => {
      try {
        const files = (await unsaved(cwd)).length
        if (files > 0) {
          await git(cwd, ['add', '-A'])
          await git(cwd, ['commit', '-q', '-m', message])
        }
        return { ok: true as const, files }
      } catch (error) {
        return { ok: false as const, detail: errorText(error) }
      }
    })
  )
}
