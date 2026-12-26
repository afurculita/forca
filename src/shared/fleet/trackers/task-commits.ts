// Forca fork: commits name the tasks they do with `Task: <KEY>` lines, and a task lists its
// commits by searching messages, so a rebase that rewrites hashes keeps the link
// (fleet/plans/work-tracking.md, phase D).

export type TaskCommit = {
  hash: string
  shortHash: string
  subject: string
  author: string
  /** ISO date the commit was authored. */
  date: string
  /** The branch holding it when it is not on the checked-out branch yet; null when it is. */
  branch: string | null
  /** Lines added and removed (`git --numstat`); binary files count none. */
  added: number
  removed: number
}

export type TaskCommits = {
  /** The project's checked-out branch, such as `main`. */
  head: string | null
  /** Newest first: those on the checked-out branch, then those only on other branches. */
  commits: TaskCommit[]
  /** Lines added and removed by all of `commits`. */
  added: number
  removed: number
  /** Why there is no list, such as a project on another computer. */
  note: string | null
}

const TASK_LINE = /^Task:[ \t]*(.+)$/gim
const KEY = /^([A-Za-z][A-Za-z0-9]*-\d+)[.,;)]*$/

/** Task keys named on a message's `Task:` lines: "Task: LOCAL-3, LOCAL-4" gives both. */
export function taskKeysIn(message: string): string[] {
  const keys = new Set<string>()
  for (const match of message.matchAll(TASK_LINE)) {
    for (const word of match[1].split(/[\s,;]+/)) {
      const key = KEY.exec(word)?.[1]
      if (key) {
        keys.add(key.toUpperCase())
      }
    }
  }
  return [...keys]
}

const NUMSTAT = /^(\d+|-)\t(\d+|-)\t/

/** Lines added and removed in `git log --numstat` output; binary files (`-`) count none. */
export function numstatTotals(text: string): { added: number; removed: number } {
  let added = 0
  let removed = 0
  for (const line of text.split('\n')) {
    const match = NUMSTAT.exec(line)
    if (match) {
      added += match[1] === '-' ? 0 : Number(match[1])
      removed += match[2] === '-' ? 0 : Number(match[2])
    }
  }
  return { added, removed }
}

/** Totals over a list of commits. */
export function commitTotals(commits: readonly Pick<TaskCommit, 'added' | 'removed'>[]): {
  added: number
  removed: number
} {
  return commits.reduce(
    (sum, commit) => ({ added: sum.added + commit.added, removed: sum.removed + commit.removed }),
    { added: 0, removed: 0 }
  )
}
