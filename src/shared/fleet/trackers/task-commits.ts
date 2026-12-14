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
}

export type TaskCommits = {
  /** The project's checked-out branch, such as `main`. */
  head: string | null
  /** Newest first: those on the checked-out branch, then those only on other branches. */
  commits: TaskCommit[]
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
