// Forca fork: a Local task's commits, found by the `Task: <KEY>` lines in their messages, so a
// rebase that rewrites hashes keeps the link (fleet/plans/work-tracking.md, phase D).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  taskKeysIn,
  type TaskCommit,
  type TaskCommits
} from '../../../../shared/fleet/trackers/task-commits'
import { gitExecFileAsync } from '../../../git/command-runner/git-exec-file'
import { getRepoRoutingConnectionId } from '../../../../shared/execution-host/execution-host'

const FIELD = '\x1f'
const RECORD = '\x1e'
// Hash, short hash, subject, author, date, the ref it was reached from, then the whole message.
const FORMAT = `${['%H', '%h', '%s', '%an', '%aI', '%S', '%B'].join('%x1f')}%x1e`
const LIMIT = 100
const MAX_BUFFER = 8 * 1024 * 1024

function parseLog(stdout: string, key: string, onHead: boolean): TaskCommit[] {
  return stdout.split(RECORD).flatMap((record) => {
    const [hash, shortHash, subject, author, date, source, body] = record
      .replace(/^\n+/, '')
      .split(FIELD)
    if (!hash || body === undefined || !taskKeysIn(body).includes(key)) {
      return []
    }
    const branch = onHead ? null : source.replace(/^refs\/heads\//, '') || null
    return [{ hash, shortHash, subject, author, date, branch }]
  })
}

/** Only a project whose files are on this computer; one reached over SSH gets a note instead. */
export async function localTaskCommits(
  repo: Pick<Repo, 'path' | 'connectionId' | 'executionHostId'>,
  key: string
): Promise<TaskCommits> {
  if (getRepoRoutingConnectionId(repo)) {
    return {
      head: null,
      commits: [],
      note: 'Commits are listed only for projects on this computer.'
    }
  }
  const run = (args: string[]): Promise<string> =>
    gitExecFileAsync(args, { cwd: repo.path, optionalLocksDisabled: true, maxBuffer: MAX_BUFFER })
      .then((result) => String(result.stdout))
      // No commits yet, or not a git folder: an empty list.
      .catch(() => '')
  // git narrows by both patterns; the exact key is then checked in each message.
  const log = (range: string[]) => [
    'log',
    ...range,
    '--source',
    `--max-count=${LIMIT}`,
    '--regexp-ignore-case',
    '--all-match',
    '--grep=^Task:',
    `--grep=${key}`,
    `--format=${FORMAT}`
  ]
  const [head, onHead, elsewhere] = await Promise.all([
    run(['rev-parse', '--abbrev-ref', 'HEAD']),
    run(log(['HEAD'])),
    run(log(['--branches', '--not', 'HEAD']))
  ])
  const merged = parseLog(onHead, key, true)
  // A rebase keeps the subject and author date; a branch still holding the old copy repeats it.
  const same = (c: TaskCommit) => `${c.date}\n${c.subject}`
  const seen = new Set(merged.map(same))
  const others = parseLog(elsewhere, key, false).filter((c) => !seen.has(same(c)))
  return { head: head.trim() || null, commits: [...merged, ...others], note: null }
}
