// Forca fork: what a child workspace row says and which finishing button it shows
// (fleet/plans/child-workspaces.md, step 2). Pure, so the rules are tested without a window.
import type { ChildGitState } from '../../../../shared/fleet/chat-worktrees/worktree-merge-types'

/** Where the child lives: a branch of the parent's repo, another repo, or a folder as it is. */
export type ChildKind = 'branch' | 'repo' | 'folder'
export type ChildChat = 'waiting' | 'working' | null
export type ChildPr = 'open' | 'closed' | 'merged' | 'draft' | null
export type ChildFinish = 'merge' | 'create-pr' | 'done' | 'remove'

export type ChildWord =
  | { kind: 'needs-you' }
  | { kind: 'working' }
  | { kind: 'to-merge'; count: number }
  | { kind: 'edits-to-merge' }
  | { kind: 'commits'; count: number }
  | { kind: 'edits' }
  | { kind: 'pr-open' }
  | { kind: 'pr-merged' }
  | { kind: 'done' }

export type ChildStatus = {
  word: ChildWord | null
  finish: ChildFinish | null
  /** The agent is running: the button shows greyed ("Still working"). */
  busy?: boolean
  /** Create PR commits the child's uncommitted files first ("Commit and create PR"). */
  commitFirst?: boolean
  /** Where the child lives; the rows add it so menus can tell a folder from a branch. */
  kind?: ChildKind
}

/** The number the pane head's button shows: "Merge · 3", "Create PR · 3". */
export function finishCount(status: ChildStatus): number | null {
  const word = status.word
  return word?.kind === 'to-merge' || word?.kind === 'commits' ? word.count : null
}

const NOTHING: ChildStatus = { word: null, finish: null }

/** The work left in the child itself, ignoring its chats. */
function workLeft(
  kind: ChildKind,
  git: ChildGitState | undefined,
  pr: ChildPr,
  hasChats: boolean
): ChildStatus {
  if (kind === 'folder') {
    // A folder has nothing to merge: it is done once its agent stopped with nothing asked.
    return hasChats ? { word: { kind: 'done' }, finish: 'done' } : NOTHING
  }
  if (kind === 'repo') {
    if (pr === 'merged') {
      // The work is in; the child's worktree can go the usual way.
      return { word: { kind: 'pr-merged' }, finish: 'remove' }
    }
    if (pr === 'open' || pr === 'draft') {
      return { word: { kind: 'pr-open' }, finish: null }
    }
  }
  if (!git?.git) {
    return NOTHING
  }
  const finish: ChildFinish = kind === 'repo' ? 'create-pr' : 'merge'
  const commitFirst = kind === 'repo' && git.edits > 0 ? { commitFirst: true } : {}
  if (git.commits > 0) {
    return {
      word:
        kind === 'repo'
          ? { kind: 'commits', count: git.commits }
          : { kind: 'to-merge', count: git.commits },
      finish,
      ...commitFirst
    }
  }
  if (git.edits > 0) {
    return {
      word: kind === 'repo' ? { kind: 'edits' } : { kind: 'edits-to-merge' },
      finish,
      ...commitFirst
    }
  }
  return NOTHING
}

/** The row's word and button. A running agent greys the button; one that asked keeps it. */
export function childStatus(args: {
  kind: ChildKind
  chat: ChildChat
  hasChats: boolean
  git: ChildGitState | undefined
  pr: ChildPr
}): ChildStatus {
  const left = workLeft(args.kind, args.git, args.pr, args.hasChats)
  if (args.chat === 'working') {
    // A folder is not done while its agent runs.
    const finish = args.kind === 'folder' ? null : left.finish
    return { word: { kind: 'working' }, finish, ...(finish ? { busy: true } : {}) }
  }
  if (args.chat === 'waiting') {
    // A folder is not done while its agent waits for an answer.
    return { word: { kind: 'needs-you' }, finish: args.kind === 'folder' ? null : left.finish }
  }
  return left
}

/** Rows with a button first, then the rest; each group keeps its order. */
export function finishFirst<T>(items: readonly T[], hasFinish: (item: T) => boolean): T[] {
  return [...items.filter(hasFinish), ...items.filter((item) => !hasFinish(item))]
}

/** The parent row's chip: how many children have something to finish, and whether one needs you. */
export function finishSummary(statuses: readonly ChildStatus[]): {
  count: number
  waiting: boolean
} {
  return {
    count: statuses.filter((status) => status.finish !== null).length,
    waiting: statuses.some((status) => status.word?.kind === 'needs-you')
  }
}
