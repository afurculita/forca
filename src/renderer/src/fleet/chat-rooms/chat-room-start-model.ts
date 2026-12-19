import type { TabContentType } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { roomTabSection, ROOM_TAB_SECTIONS, type RoomTabSection } from './chat-room-model'
import { isChatKey, type ChatKey } from './tab-owner-model'

/** How a new chat starts: as a plain chat, or as a room. */
export type ChatRunMode = 'chat' | 'room'

/** A chat that reaches this many open tabs is offered a room once. */
export const ROOM_OFFER_TAB_COUNT = 3

export type RoomOfferData = {
  /** The person turned the offer off (Settings, step 6). */
  off: boolean
  /** Chats that were asked already, whatever the answer. */
  asked: ChatKey[]
}

export function parseRoomOffer(raw: unknown): RoomOfferData {
  if (typeof raw !== 'object' || raw === null) {
    return { off: false, asked: [] }
  }
  const asked: unknown = Reflect.get(raw, 'asked')
  return {
    off: Reflect.get(raw, 'off') === true,
    asked: Array.isArray(asked) ? asked.filter(isChatKey) : []
  }
}

/** Whether a chat sees the "keep them together in a room?" line now. */
export function shouldOfferRoom(input: {
  isRoom: boolean
  openTabCount: number
  offer: RoomOfferData
  chat: ChatKey
}): boolean {
  return (
    !input.isRoom &&
    !input.offer.off &&
    input.openTabCount >= ROOM_OFFER_TAB_COUNT &&
    !input.offer.asked.includes(input.chat)
  )
}

/**
 * Whether a chat that is just starting becomes a room now. Every new chat starts as a room, so the
 * pages it opens show beside it. Only a chat made in this run of the window and with no message
 * yet: an older chat whose messages are still loading keeps its mode. A chat with a saved room
 * entry was decided already.
 */
export function shouldStartAsRoom(input: {
  hasRoomEntry: boolean
  started: boolean
  fresh: boolean
}): boolean {
  return !input.hasRoomEntry && !input.started && input.fresh
}

/**
 * A chat tab made in this run of the window. Tabs restored at start keep the time they were first
 * made, so an older chat whose messages are still loading never counts as new.
 */
export function isFreshChatTab(createdAt: number | null, windowStartedAt: number): boolean {
  return createdAt !== null && createdAt >= windowStartedAt
}

/** How many of a chat's open tabs fall in each section, for the offer's sentence. */
export function countTabsBySection(
  kinds: readonly TabContentType[]
): Partial<Record<RoomTabSection, number>> {
  const counts: Partial<Record<RoomTabSection, number>> = {}
  for (const kind of kinds) {
    const section = roomTabSection(kind)
    if (section) {
      counts[section] = (counts[section] ?? 0) + 1
    }
  }
  return counts
}

/**
 * "2 pages and a terminal": each section's words in the room's section order, joined as a list.
 * `word` gives one section's words for a count ("a terminal", "2 pages"); `join` makes the list.
 */
export function tabCountsPhrase(
  counts: Partial<Record<RoomTabSection, number>>,
  word: (section: RoomTabSection, count: number) => string,
  join: (parts: string[]) => string
): string {
  const parts = ROOM_TAB_SECTIONS.flatMap((section) => {
    const count = counts[section] ?? 0
    return count > 0 ? [word(section, count)] : []
  })
  return join(parts)
}
