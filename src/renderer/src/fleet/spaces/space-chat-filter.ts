import { showsInToday, type ChatState, type SpaceId } from './spaces-model'

/** The status badge's filter: only working chats, or only today's finished ones. */
export type ChatFilterKind = 'working' | 'done'

export type ChatFilter = { space: SpaceId; kind: ChatFilterKind }

/** What a click on the badge filters to: working while anything works, else done. */
export function badgeFilterKind(working: number, done: number): ChatFilterKind | null {
  return working > 0 ? 'working' : done > 0 ? 'done' : null
}

/** The filter that applies to the project on screen; one left on another project does not. */
export function activeChatFilter(
  filter: ChatFilter | null,
  shown: SpaceId | null
): ChatFilterKind | null {
  return filter && filter.space === shown ? filter.kind : null
}

/**
 * The chats the filter keeps, across all of the project's workspaces: working ones, or finished
 * ones still in Today (the badge's "done" count).
 */
export function filterChats<R extends { state: ChatState }>(
  chats: readonly R[],
  kind: ChatFilterKind,
  finishedAt: (chat: R) => number | null,
  now: number,
  finishedAfterMs: number
): R[] {
  return chats.filter((chat) =>
    kind === 'working'
      ? chat.state === 'working'
      : chat.state === 'done' &&
        showsInToday({ state: chat.state, finishedAt: finishedAt(chat) }, now, finishedAfterMs)
  )
}
