import { create } from 'zustand'

/**
 * Forca fork: the split zoomed to fill each workspace (fleet/plans/split-layouts.md). Memory only.
 * `panes` is the workspace's split ids when the zoom began: a split added or closed ends the zoom.
 */
export type SplitZoom = { groupId: string; panes: string }

type SplitZoomState = {
  byWorktree: Record<string, SplitZoom>
  zoom: (worktreeId: string, zoom: SplitZoom) => void
  clear: (worktreeId: string) => void
}

export const useSplitZoom = create<SplitZoomState>((set) => ({
  byWorktree: {},
  zoom: (worktreeId, zoom) =>
    set((state) => ({ byWorktree: { ...state.byWorktree, [worktreeId]: zoom } })),
  clear: (worktreeId) =>
    set((state) => {
      if (!state.byWorktree[worktreeId]) {
        return state
      }
      const { [worktreeId]: _cleared, ...rest } = state.byWorktree
      return { byWorktree: rest }
    })
}))

/** The ids of a layout's splits as one string, the same whatever their order. */
export function paneSetKey(groupIds: readonly string[]): string {
  return [...groupIds].sort().join('\0')
}
