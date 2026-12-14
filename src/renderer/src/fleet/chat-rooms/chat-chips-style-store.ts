import { create } from 'zustand'
import { createSharedLocalJson } from '../shared-local-json/shared-local-json'

/** "line": a count and the first open tabs. "full": every tab under a header. */
export type ChatChipsStyle = 'line' | 'full'

const STORAGE_KEY = 'forca.chatRooms.chipsStyle.v1'

type ChatChipsStyleState = {
  style: ChatChipsStyle
  setStyle: (style: ChatChipsStyle) => void
}

const saved = createSharedLocalJson<ChatChipsStyle>({
  key: STORAGE_KEY,
  parse: (raw) => (raw === 'full' ? 'full' : 'line'),
  split: () => false
})

/** Forca fork: how the list of a chat's tabs looks, kept in localStorage (shared by every window). */
export const useChatChipsStyle = create<ChatChipsStyleState>((set) => ({
  style: saved.load(),
  setStyle: (style) => {
    set({ style })
    saved.save()
  }
}))

saved.connect(
  () => useChatChipsStyle.getState().style,
  (style) => useChatChipsStyle.setState({ style })
)
