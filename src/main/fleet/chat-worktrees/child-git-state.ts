// Forca fork: what each child workspace has to finish, for the child rows
// (fleet/plans/child-workspaces.md, step 2): commits its parent's branch (or its own base) lacks,
// and how many files are not committed. Read-only: plain git reads, no locks.
import path from 'node:path'
import { gitExecFileAsync } from '../../git/command-runner/git-exec-file'
import { gitOptionsForWorktree } from '../../git/command-runner/git-runtime-options'
import type {
  ChildGitState,
  ChildStateRequest
} from '../../../shared/fleet/chat-worktrees/worktree-merge-types'

async function gitOrNull(cwd: string, args: string[]): Promise<string | null> {
  try {
    const { stdout } = await gitExecFileAsync(args, gitOptionsForWorktree(cwd))
    return String(stdout).trim()
  } catch {
    return null
  }
}

const NOT_GIT: ChildGitState = { git: false, commits: 0, edits: 0, againstParent: false }

async function commonDir(cwd: string): Promise<string | null> {
  const dir = await gitOrNull(cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir'])
  return dir ? path.resolve(dir) : null
}

/** The commit the child's work is counted from: the parent's branch when both are one repo,
 *  else the child's base branch, else the remote's default branch. */
async function baseOf(
  child: ChildStateRequest,
  childCommon: string
): Promise<{ ref: string; againstParent: boolean } | null> {
  if (child.parentPath && path.resolve(child.parentPath) !== path.resolve(child.path)) {
    if ((await commonDir(child.parentPath)) === childCommon) {
      const parentHead = await gitOrNull(child.parentPath, ['rev-parse', 'HEAD'])
      if (parentHead) {
        return { ref: parentHead, againstParent: true }
      }
    }
  }
  for (const ref of [child.baseRef, 'origin/HEAD']) {
    if (ref && (await gitOrNull(child.path, ['rev-parse', '--verify', '-q', `${ref}^{commit}`]))) {
      return { ref, againstParent: false }
    }
  }
  return null
}

export async function childGitState(child: ChildStateRequest): Promise<ChildGitState> {
  const childCommon = await commonDir(child.path)
  if (!childCommon) {
    return NOT_GIT
  }
  const [status, base] = await Promise.all([
    gitOrNull(child.path, ['status', '--porcelain', '--untracked-files=normal', '--no-renames']),
    baseOf(child, childCommon)
  ])
  const edits = status ? status.split('\n').filter(Boolean).length : 0
  const counted = base
    ? await gitOrNull(child.path, ['rev-list', '--count', `${base.ref}..HEAD`])
    : null
  return {
    git: true,
    commits: Number(counted ?? 0) || 0,
    edits,
    againstParent: base?.againstParent ?? false
  }
}

/** Every child's state, by id. A child git can't read counts as having nothing to finish. */
export async function childGitStates(
  children: readonly ChildStateRequest[]
): Promise<Record<string, ChildGitState>> {
  const entries = await Promise.all(
    children.map(async (child) => [child.id, await childGitState(child)] as const)
  )
  return Object.fromEntries(entries)
}
