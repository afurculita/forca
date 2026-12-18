// Forca fork: what Forca does when a Facebook, Instagram or X page tells it something
// (fleet/plans/essential-sites.md, step 4, LOCAL-398): how many posts it folded (for "Aa"), and
// that the page holds a long X thread (the 📖 lights up; the line on the page opens it).
import { create } from 'zustand'
import { openReading } from '../../reading-actions'
import { useReading } from '../../reading-store'
import { readSocialMessage } from './social-script'

type SocialPageState = {
  /** Page id -> posts folded there now. */
  folded: Record<string, number>
  /** Pages showing their folded posts until they reload ("Show them" in "Aa"). */
  showFolded: Record<string, boolean>
  setFolded: (pageId: string, count: number) => void
  showAll: (pageId: string, on: boolean) => void
}

export const useSocialPages = create<SocialPageState>((set) => ({
  folded: {},
  showFolded: {},
  setFolded: (pageId, count) =>
    set((state) =>
      state.folded[pageId] === count ? state : { folded: { ...state.folded, [pageId]: count } }
    ),
  showAll: (pageId, on) => set((state) => ({ showFolded: { ...state.showFolded, [pageId]: on } }))
}))

export function onSocialPageMessage(pageId: string, line: string): void {
  const message = readSocialMessage(line)
  if (!message) {
    return
  }
  if (message.type === 'folded') {
    useSocialPages.getState().setFolded(pageId, message.count)
  } else if (message.type === 'thread') {
    useReading.getState().setReadable(pageId, true)
  } else {
    void openReading(pageId)
  }
}
