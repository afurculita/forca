import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'
import { parseRoomOffer, type RoomOfferData } from './chat-room-start-model'
import type { ChatKey } from './tab-owner-model'

const OFFER_KEY = 'forca.chatRooms.roomOffer.v1'

type ChatRoomStartState = {
  offer: RoomOfferData
  /** Window only: chats that have a message, so their Chat/Room switch is gone. */
  started: Partial<Record<ChatKey, true>>
  /** Window only: chats just made into rooms by the offer, and how many tabs moved. */
  moved: Partial<Record<ChatKey, number>>
  setOfferOff: (off: boolean) => void
  markAsked: (chat: ChatKey) => void
  markStarted: (chat: ChatKey) => void
  setMoved: (chat: ChatKey, count: number | null) => void
}

// The off switch and the asked list are separate entries, so windows keep each other's.
const savedOffer = createSharedLocalJson({
  key: OFFER_KEY,
  parse: parseRoomOffer,
  split: (path) => path.length === 0
})

/** Forca fork: which new chats have started, and the offer to make a busy chat a room. */
export const useChatRoomStart = create<ChatRoomStartState>((set, get) => {
  const saveOffer = (offer: RoomOfferData): void => {
    set({ offer })
    savedOffer.save()
  }
  return {
    offer: savedOffer.load(),
    started: {},
    moved: {},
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

savedOffer.connect(
  () => useChatRoomStart.getState().offer,
  (offer) => useChatRoomStart.setState({ offer })
)
