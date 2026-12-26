// Forca fork: a Local task's commits, found by the `Task: <KEY>` lines in their messages, so a
// rebase that rewrites hashes keeps the link (fleet/plans/work-tracking.md, phase D).
import type { Repo } from '../../../../shared/repository/repo-types'
import {
  commitTotals,
  numstatTotals,
  taskKeysIn,
  type TaskCommit,
  type TaskCommits
} from '../../../../shared/fleet/trackers/task-commits'
import { gitExecFileAsync } from '../../../git/command-runner/git-exec-file'
import { getRepoRoutingConnectionId } from '../../../../shared/execution-host/execution-host'

const FIELD = '\x1f'
const RECORD = '\x1e'
// Each record opens with RECORD: hash, short hash, subject, author, date, the ref it was reached
// from and the whole message, then FIELD and the `--numstat` lines git prints after it.
const FORMAT = `%x1e${['%H', '%h', '%s', '%an', '%aI', '%S', '%B'].join('%x1f')}%x1f`
const LIMIT = 100
const MAX_BUFFER = 8 * 1024 * 1024

type LoggedCommit = TaskCommit & { keys: string[] }

/** `keys` null keeps every commit with a `Task:` line. */
function parseLog(stdout: string, keys: readonly string[] | null, onHead: boolean): LoggedCommit[] {
  return stdout.split(RECORD).flatMap((record) => {
    const [hash, shortHash, subject, author, date, source, body, stat] = record
      .replace(/^\n+/, '')
      .split(FIELD)
    const named = body === undefined ? [] : taskKeysIn(body)
    if (!hash || !named.length || (keys && !named.some((key) => keys.includes(key)))) {
      return []
    }
    const branch = onHead ? null : source.replace(/^refs\/heads\//, '') || null
    const lines = numstatTotals(stat ?? '')
    return [{ hash, shortHash, subject, author, date, branch, ...lines, keys: named }]
  })
}

const ON_OTHER_HOST = 'Commits are listed only for projects on this computer.'

type CommitRepo = Pick<Repo, 'path' | 'connectionId' | 'executionHostId'>

// No commits yet, or not a git folder (a folder workspace): an empty list.
const runGit = (repo: CommitRepo, args: string[]): Promise<string> =>
  gitExecFileAsync(args, { cwd: repo.path, optionalLocksDisabled: true, maxBuffer: MAX_BUFFER })
    .then((result) => String(result.stdout))
    .catch(() => '')

/** A rebase keeps the subject and author date; a branch still holding the old copy repeats it. */
function headFirst(onHead: LoggedCommit[], elsewhere: LoggedCommit[]): LoggedCommit[] {
  const same = (c: TaskCommit) => `${c.date}\n${c.subject}`
  const seen = new Set(onHead.map(same))
  return [...onHead, ...elsewhere.filter((c) => !seen.has(same(c)))]
}

const withoutKeys = ({ keys: _keys, ...commit }: LoggedCommit): TaskCommit => commit

/**
 * Only a project whose files are on this computer; one reached over SSH gets a note instead.
 * `keys` are every name of the task (FOR-12, LOCAL-12), so commits made before a prefix change
 * still show.
 */
export async function localTaskCommits(
  repo: Pick<Repo, 'path' | 'connectionId' | 'executionHostId'>,
  keys: readonly string[]
): Promise<TaskCommits> {
  const wanted = keys.map((key) => key.toUpperCase())
  // FOR-12 or LOCAL-12, not FOR-123: git narrows, then each message is checked exactly.
  const prefixes = wanted.map((key) => key.replace(/-\d+$/, '')).join('|')
  const id = /-(\d+)$/.exec(wanted[0] ?? '')?.[1] ?? ''
  if (getRepoRoutingConnectionId(repo)) {
    return { head: null, commits: [], added: 0, removed: 0, note: ON_OTHER_HOST }
  }
  const run = (args: string[]) => runGit(repo, args)
  // git narrows by both patterns; the exact key is then checked in each message.
  const log = (range: string[]) => [
    'log',
    ...range,
    '--source',
    `--max-count=${LIMIT}`,
    '--regexp-ignore-case',
    '--all-match',
    '--extended-regexp',
    '--grep=^Task:',
    `--grep=(${prefixes})-${id}([^0-9]|$)`,
    `--format=${FORMAT}`,
    '--numstat'
  ]
  const [head, onHead, elsewhere] = await Promise.all([
    run(['rev-parse', '--abbrev-ref', 'HEAD']),
    run(log(['HEAD'])),
    run(log(['--branches', '--not', 'HEAD']))
  ])
  const commits = headFirst(parseLog(onHead, wanted, true), parseLog(elsewhere, wanted, false)).map(
    withoutKeys
  )
  return { head: head.trim() || null, commits, ...commitTotals(commits), note: null }
}

/** A project's commits with a `Task:` line, newest first, each with the task keys it names. */
export type ProjectTaskCommits = { commits: LoggedCommit[]; note: string | null }

const RANGE_LIMIT = 500

/** Every commit with a `Task:` line on any branch between two ISO times (for the Activity feed). */
export async function projectTaskCommits(
  repo: CommitRepo,
  since: string,
  until: string
): Promise<ProjectTaskCommits> {
  if (getRepoRoutingConnectionId(repo)) {
    return { commits: [], note: ON_OTHER_HOST }
  }
  const range = [`--since=${since}`, `--until=${until}`, `--max-count=${RANGE_LIMIT}`]
  const grep = ['--regexp-ignore-case', '--extended-regexp', '--grep=^Task:']
  const tail = [`--format=${FORMAT}`, '--numstat']
  const [onHead, elsewhere] = await Promise.all([
    runGit(repo, ['log', 'HEAD', '--source', ...range, ...grep, ...tail]),
    runGit(repo, ['log', '--branches', '--not', 'HEAD', '--source', ...range, ...grep, ...tail])
  ])
  const commits = headFirst(parseLog(onHead, null, true), parseLog(elsewhere, null, false)).sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date)
  )
  return { commits, note: null }
}
