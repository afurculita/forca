// Forca fork: reading mode state per browser page (fleet/plans/reading-mode.md, steps 1 to 3):
// whether the page has something to read, the article of each open reading view, and the agent's
// layout plan for it.
import { create } from 'zustand'
import type { ReadingPlan, ReadingShape } from '../../../../shared/fleet/reading/reading-plan'
import type { ReadingArticle } from './reading-article'

/** A plan on screen. `late` when it came after the view showed: its parts fade in. */
export type ShownReadingPlan = { plan: ReadingPlan; late: boolean }

type ReadingState = {
  /** Browser page id -> the readable check said yes. */
  readable: Record<string, true>
  /** Browser page id -> the article its open reading view shows. */
  open: Record<string, ReadingArticle>
  /** Browser page id -> the agent's plan for its open view. */
  plans: Record<string, ShownReadingPlan>
  /** Browser page id -> the plan is being made (the thin line under the book). */
  shaping: Record<string, true>
  /** Browser page id -> the shape picked by hand in "Aa" for its open view. */
  shownAs: Record<string, ReadingShape>
  setReadable: (pageId: string, readable: boolean) => void
  /** `shownAs`: the shape kept for the page's site in "Show as", if any. */
  show: (
    pageId: string,
    article: ReadingArticle,
    plan?: ReadingPlan | null,
    shownAs?: ReadingShape
  ) => void
  hide: (pageId: string) => void
  setPlan: (pageId: string, plan: ReadingPlan) => void
  setShaping: (pageId: string, shaping: boolean) => void
  /** Null goes back to the plan's shape ("Auto"). */
  setShownAs: (pageId: string, shape: ReadingShape | null) => void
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
  plans: {},
  shaping: {},
  shownAs: {},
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
  show: (pageId, article, plan, shownAs) =>
    set((state) => ({
      open: { ...state.open, [pageId]: article },
      plans: plan
        ? { ...state.plans, [pageId]: { plan, late: false } }
        : without(state.plans, pageId),
      shownAs: shownAs ? { ...state.shownAs, [pageId]: shownAs } : without(state.shownAs, pageId)
    })),
  hide: (pageId) =>
    set((state) =>
      pageId in state.open
        ? {
            open: without(state.open, pageId),
            plans: without(state.plans, pageId),
            shownAs: without(state.shownAs, pageId)
          }
        : state
    ),
  setPlan: (pageId, plan) =>
    set((state) =>
      pageId in state.open ? { plans: { ...state.plans, [pageId]: { plan, late: true } } } : state
    ),
  setShaping: (pageId, shaping) =>
    set((state) =>
      shaping === (state.shaping[pageId] === true)
        ? state
        : {
            shaping: shaping ? { ...state.shaping, [pageId]: true } : without(state.shaping, pageId)
          }
    ),
  setShownAs: (pageId, shape) =>
    set((state) =>
      !(pageId in state.open)
        ? state
        : {
            shownAs: shape ? { ...state.shownAs, [pageId]: shape } : without(state.shownAs, pageId)
          }
    )
}))
