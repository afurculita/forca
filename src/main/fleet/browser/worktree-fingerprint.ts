import { createHash } from 'node:crypto'
import { stat } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import { runProcess } from '@orca/process-host'
import { porcelainPaths } from '../../../shared/fleet/page-check'

// Forca fork (LOCAL-268): tells whether an agent's turn changed any file in its worktree. Git
// lists the changed files; their modified times catch a second edit to a file already changed,
// and the current commit catches work the agent committed.

const GIT_TIMEOUT_MS = 5_000
const MAX_OUTPUT_BYTES = 4 * 1024 * 1024
// A worktree with thousands of changed files still answers quickly; the rest count by name only.
const MAX_STATS = 500

async function git(cwd: string, args: string[]): Promise<string | null> {
  const result = await runProcess({
    program: 'git',
    args,
    cwd,
    timeoutMs: GIT_TIMEOUT_MS,
    maxOutputBytes: MAX_OUTPUT_BYTES
  })
  return result.timedOut || result.code !== 0 ? null : result.stdout
}

export async function worktreeFingerprint(worktreePath: string): Promise<string | null> {
  if (!isAbsolute(worktreePath)) {
    return null
  }
  try {
    const [result, head] = await Promise.all([
      git(worktreePath, ['status', '--porcelain=v1', '-z', '--untracked-files=all']),
      git(worktreePath, ['rev-parse', '--verify', '--quiet', 'HEAD'])
    ])
    if (result === null) {
      return null
    }
    const paths = porcelainPaths(result).slice(0, MAX_STATS)
    const times = await Promise.all(
      paths.map((file) =>
        stat(join(worktreePath, file)).then(
          (info) => `${info.mtimeMs}:${info.size}`,
          () => 'gone'
        )
      )
    )
    return createHash('sha1')
      .update(head ?? '')
      .update(result)
      .update(times.join('\n'))
      .digest('hex')
  } catch {
    return null
  }
}
