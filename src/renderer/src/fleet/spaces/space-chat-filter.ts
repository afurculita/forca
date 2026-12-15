import type { SpaceId } from './spaces-model'
import type { ChatView } from './space-chat-list'

/** A narrowed Chats list: only chats that need you, working ones, or finished ones. */
export type ChatFilterKind = Exclude<ChatView, 'all'>

export type ChatFilter = { space: SpaceId; kind: ChatFilterKind }

/** What a click on the status badge filters to: working while anything works, else done. */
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
