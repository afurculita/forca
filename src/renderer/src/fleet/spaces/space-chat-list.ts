import { isWaitingForYou, type ChatSort, type ChatState } from './spaces-model'

export { CHAT_SORTS, isChatSort, type ChatSort } from './spaces-model'

/**
 * Which of the project's chats the Chats list shows. Every chat shows by default, however old;
 * the other views narrow the list, they never hide a chat for good.
 */
export type ChatView = 'all' | 'needs-you' | 'working' | 'done'

export const CHAT_VIEWS: readonly ChatView[] = ['all', 'needs-you', 'working', 'done']

export const CHAT_VIEW_LABEL: Record<ChatView, string> = {
  all: 'All',
  'needs-you': 'Needs you',
  working: 'Working',
  done: 'Finished'
}

export const CHAT_SORT_LABEL: Record<ChatSort, string> = {
  attention: 'Needs you, then working',
  activity: 'Last activity',
  started: 'Newest first',
  workspace: 'By workspace'
}

/** What the order reads from each chat; the sidebar passes the real rows, tests plain objects. */
export type ChatSortKeys<R> = {
  /** When the chat last did something: its last status update. */
  lastActivityAt: (chat: R) => number
  /** The workspace the chat runs in, for the "By workspace" order. */
  workspaceName: (chat: R) => string
}

/** A chat in a "finished" state: done, idle, or one whose status can't be checked. */
function isFinished(state: ChatState): boolean {
  return state === 'done' || state === 'idle' || state === 'unverifiable'
}

export function inView(state: ChatState, view: ChatView): boolean {
  switch (view) {
    case 'all':
      return true
    case 'needs-you':
      return isWaitingForYou(state)
    case 'working':
      return state === 'working'
    case 'done':
      return isFinished(state)
  }
}

export function countChats(chats: readonly { state: ChatState }[]): Record<ChatView, number> {
  const counts: Record<ChatView, number> = { all: 0, 'needs-you': 0, working: 0, done: 0 }
  for (const chat of chats) {
    for (const view of CHAT_VIEWS) {
      if (inView(chat.state, view)) {
        counts[view] += 1
      }
    }
  }
  return counts
}

/** When a chat last did something: its newest status, else when it started. */
export function chatLastActivityAt(chat: {
  entry: { updatedAt: number }
  startedAt: number
}): number {
  return Math.max(chat.entry.updatedAt, chat.startedAt)
}

/** 0 needs you, 1 working, 2 the rest. */
function rank(state: ChatState): number {
  return isWaitingForYou(state) ? 0 : state === 'working' ? 1 : 2
}

/** The chats in `view`, in `sort` order, with every chat that needs you first. */
export function listChats<R extends { state: ChatState; startedAt: number }>(
  chats: readonly R[],
  view: ChatView,
  sort: ChatSort,
  keys: ChatSortKeys<R>
): R[] {
  const byActivity = (a: R, b: R): number => keys.lastActivityAt(b) - keys.lastActivityAt(a)
  const compare = (a: R, b: R): number => {
    const needsYou = Number(!isWaitingForYou(a.state)) - Number(!isWaitingForYou(b.state))
    if (needsYou !== 0) {
      return needsYou
    }
    switch (sort) {
      case 'attention':
        return rank(a.state) - rank(b.state) || byActivity(a, b)
      case 'activity':
        return byActivity(a, b)
      case 'started':
        return b.startedAt - a.startedAt
      case 'workspace':
        return (
          keys
            .workspaceName(a)
            .localeCompare(keys.workspaceName(b), undefined, { sensitivity: 'base' }) ||
          byActivity(a, b)
        )
    }
  }
  return chats.filter((chat) => inView(chat.state, view)).sort(compare)
}
