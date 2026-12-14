import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import {
  effectiveRunDefault,
  parseRoomOffer,
  parseRunDefault,
  type ChatRunDefault,
  type ChatRunMode,
  type RoomOfferData
} from './chat-room-start-model'
import type { ChatKey } from './tab-owner-model'

const RUN_DEFAULT_KEY = 'forca.chatRooms.runDefault.v1'
const OFFER_KEY = 'forca.chatRooms.roomOffer.v1'

type ChatRoomStartState = {
  /** Saved only once the person picks a default; until then the built-in one applies. */
  runDefault: ChatRunDefault | null
  offer: RoomOfferData
  /** Window only: chats that have a message, so their Chat/Room switch is gone. */
  started: Partial<Record<ChatKey, true>>
  /** Window only: chats just made into rooms by the offer, and how many tabs moved. */
  moved: Partial<Record<ChatKey, number>>
  pickRunDefault: (mode: ChatRunMode) => void
  setOfferOff: (off: boolean) => void
  markAsked: (chat: ChatKey) => void
  markStarted: (chat: ChatKey) => void
  setMoved: (chat: ChatKey, count: number | null) => void
}

const savedRunDefault = createSharedLocalJson({
  key: RUN_DEFAULT_KEY,
  parse: parseRunDefault,
  split: () => false
})
// The off switch and the asked list are separate entries, so windows keep each other's.
const savedOffer = createSharedLocalJson({
  key: OFFER_KEY,
  parse: parseRoomOffer,
  split: (path) => path.length === 0
})

/** Forca fork: how new chats start, and the offer to make a busy chat a room. */
export const useChatRoomStart = create<ChatRoomStartState>((set, get) => {
  const saveOffer = (offer: RoomOfferData): void => {
    set({ offer })
    savedOffer.save()
  }
  return {
    runDefault: savedRunDefault.load(),
    offer: savedOffer.load(),
    started: {},
    moved: {},
    pickRunDefault: (mode) => {
      set({ runDefault: { mode, picked: true } })
      savedRunDefault.save()
    },
    setOfferOff: (off) => saveOffer({ ...get().offer, off }),
    markAsked: (chat) => {
      const { offer } = get()
      if (!offer.asked.includes(chat)) {
        // The oldest answers go first; a chat that old is long past its third tab.
        saveOffer({ ...offer, asked: [...offer.asked, chat].slice(-500) })
      }
    },
    markStarted: (chat) => {
      if (!get().started[chat]) {
        set({ started: { ...get().started, [chat]: true } })
      }
    },
    setMoved: (chat, count) => {
      const moved = { ...get().moved }
      if (count === null) {
        delete moved[chat]
      } else {
        moved[chat] = count
      }
      set({ moved })
    }
  }
})

savedRunDefault.connect(
  () => useChatRoomStart.getState().runDefault,
  (runDefault) => useChatRoomStart.setState({ runDefault })
)
savedOffer.connect(
  () => useChatRoomStart.getState().offer,
  (offer) => useChatRoomStart.setState({ offer })
)

/** The mode new chats start in: the person's pick, else the built-in default. */
export function useChatRunDefault(): ChatRunMode {
  return useChatRoomStart((s) => effectiveRunDefault(s.runDefault))
}
