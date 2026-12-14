import { isWaitingForYou, type ChatState } from './spaces-model'

/** What the peek needs of a chat. */
export type PeekChat = {
  paneKey: string
  state: ChatState
  worktreeId: string
  /** When it started, newest first in the lists. */
  startedAt: number
  /** When it last finished, or null. */
  doneAt: number | null
}

export type PeekWorkspace = {
  id: string
  name: string
  /** The most urgent state of its chats: waiting, then working, then done. */
  state: 'waiting' | 'working' | 'done' | null
  tabs: number
  /** Room pages put to sleep in it. */
  asleep: number
}

export type SpacePeekSummary<R extends PeekChat> = {
  working: R[]
  waiting: R[]
  finished: R[]
  workspaces: PeekWorkspace[]
}

/** How many finished chats the peek lists. */
export const PEEK_FINISHED = 3

function workspaceState(chats: readonly PeekChat[]): PeekWorkspace['state'] {
  if (chats.some((chat) => isWaitingForYou(chat.state))) {
    return 'waiting'
  }
  if (chats.some((chat) => chat.state === 'working')) {
    return 'working'
  }
  return chats.some((chat) => chat.state === 'done') ? 'done' : null
}

/**
 * A dock square's peek: chats working and waiting (newest first), the last few finished (most
 * recently finished first), and each workspace in the given order with its state and tab count.
 */
export function buildSpacePeek<R extends PeekChat>(input: {
  chats: readonly R[]
  workspaces: readonly { id: string; displayName: string }[]
  tabs: (workspaceId: string) => number
  asleep: (workspaceId: string) => number
}): SpacePeekSummary<R> {
  const newest = [...input.chats].sort((a, b) => b.startedAt - a.startedAt)
  return {
    working: newest.filter((chat) => chat.state === 'working'),
    waiting: newest.filter((chat) => isWaitingForYou(chat.state)),
    finished: newest
      .filter((chat) => chat.state === 'done')
      .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0))
      .slice(0, PEEK_FINISHED),
    workspaces: input.workspaces.map((workspace) => ({
      id: workspace.id,
      name: workspace.displayName,
      state: workspaceState(input.chats.filter((chat) => chat.worktreeId === workspace.id)),
      tabs: input.tabs(workspace.id),
      asleep: input.asleep(workspace.id)
    }))
  }
}
