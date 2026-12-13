import { create } from 'zustand'
import { readLocalJson, writeLocalJson } from '../browser/new-tab/local-json'

/** "line": a count and the first open tabs. "full": every tab under a header. */
export type ChatChipsStyle = 'line' | 'full'

const STORAGE_KEY = 'forca.chatRooms.chipsStyle.v1'

type ChatChipsStyleState = {
  style: ChatChipsStyle
  /** For the Settings row a later step adds. */
  setStyle: (style: ChatChipsStyle) => void
}

/** Forca fork: how the list of a chat's tabs looks, kept in this window's localStorage. */
export const useChatChipsStyle = create<ChatChipsStyleState>((set) => ({
  style: readLocalJson(STORAGE_KEY) === 'full' ? 'full' : 'line',
  setStyle: (style) => {
    writeLocalJson(STORAGE_KEY, style)
    set({ style })
  }
}))
