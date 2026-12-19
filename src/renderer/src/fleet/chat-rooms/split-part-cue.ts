import { create } from 'zustand'
import { useAppStore } from '@/store/index'
import { hasPart } from './outside-split-model'
import { rowPart } from './outside-splits'
import { screenPanesOf, splitOnScreen } from './screen-state'
import { findTab } from './workspace-tabs'

// Forca fork (fleet/plans/simple-screens.md, "What a click shows", build step 7): a click on the
// sidebar row of a part of the split on screen keeps the split. The part's card flashes once and
// its head lights up, so the eye finds it (SplitCardCue.tsx draws this).

/** How long the cue shows. The flash itself is shorter (split-part-cue.css). */
const CUE_MS = 1200

type SplitCueState = {
  /** The panes of the part to cue (one for an own thing, the room's panes for a room). */
  groupIds: readonly string[]
  /** When it was cued, so a second click flashes again. */
  at: number
}

export const useSplitCue = create<SplitCueState>(() => ({ groupIds: [], at: 0 }))

let clearTimer: ReturnType<typeof setTimeout> | undefined

/** The panes the part of the row sits in, when that part is in the split on screen. */
export function cuedPanes(worktreeId: string, tabId: string): string[] {
  const split = splitOnScreen(worktreeId)
  const part = split ? rowPart(worktreeId, tabId) : null
  if (!split || !part || !hasPart(split, part)) {
    return []
  }
  const state = useAppStore.getState()
  if (part.kind === 'room') {
    const panes = screenPanesOf(state, worktreeId)
    return [...(panes.split?.roomPanes ?? panes.roomPanes)]
  }
  const groupId = findTab(state, worktreeId, part.tabId)?.groupId
  return groupId ? [groupId] : []
}

/**
 * Called when the person clicks a sidebar row. When the row's thing (its room, for a chat or a
 * room's row) is a part of the split on screen, that part's card gets the cue. Other clicks pass.
 */
export function cueSplitPartForRow(worktreeId: string, tabId: string): void {
  const groupIds = cuedPanes(worktreeId, tabId)
  if (groupIds.length === 0) {
    return
  }
  useSplitCue.setState({ groupIds, at: Date.now() })
  clearTimeout(clearTimer)
  clearTimer = setTimeout(() => useSplitCue.setState({ groupIds: [] }), CUE_MS)
}
