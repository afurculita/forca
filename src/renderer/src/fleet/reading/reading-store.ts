// Forca fork: reading mode state per browser page (fleet/plans/reading-mode.md, step 1): whether
// the page has something to read, and the article of each page whose reading view is open.
import { create } from 'zustand'
import type { ReadingArticle } from './reading-article'

type ReadingState = {
  /** Browser page id -> the readable check said yes. */
  readable: Record<string, true>
  /** Browser page id -> the article its open reading view shows. */
  open: Record<string, ReadingArticle>
  setReadable: (pageId: string, readable: boolean) => void
  show: (pageId: string, article: ReadingArticle) => void
  hide: (pageId: string) => void
}

function without<T>(record: Record<string, T>, key: string): Record<string, T> {
  if (!(key in record)) {
    return record
  }
  const next = { ...record }
  delete next[key]
  return next
}

export const useReading = create<ReadingState>((set) => ({
  readable: {},
  open: {},
  setReadable: (pageId, readable) =>
    set((state) =>
      readable === (state.readable[pageId] === true)
        ? state
        : {
            readable: readable
              ? { ...state.readable, [pageId]: true }
              : without(state.readable, pageId)
          }
    ),
  show: (pageId, article) => set((state) => ({ open: { ...state.open, [pageId]: article } })),
  hide: (pageId) =>
    set((state) => (pageId in state.open ? { open: without(state.open, pageId) } : state))
}))
