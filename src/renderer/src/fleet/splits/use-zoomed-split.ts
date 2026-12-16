import { useEffect, useMemo } from 'react'
import type { TabGroupLayoutNode } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { useAppStoreFields } from '@/store/use-app-store-keys'
import { leafPath, splitGroupIds } from './split-geometry'
import { paneSetKey, useSplitZoom } from './split-zoom-store'

type ShownLayout = { layout: TabGroupLayoutNode; path: string }

/**
 * Forca fork: the layout as drawn while one split is zoomed: that split alone. `hiddenCount` is
 * how many splits the zoom hides (0 when none are hidden). A zoom ends by itself once focus leaves
 * the zoomed split, or once a split is added or closed.
 */
export function useZoomedSplitLayout(
  worktreeId: string,
  shown: ShownLayout,
  focusedGroupId: string | undefined
): ShownLayout & { hiddenCount: number } {
  const zoom = useSplitZoom((s) => s.byWorktree[worktreeId])
  // Every split in the workspace, a room's hidden ones too: a split added or closed ends the zoom.
  const allPanes = useAppStoreFields(['layoutByWorktree'], (state) => {
    const layout = state.layoutByWorktree[worktreeId]
    return layout ? paneSetKey(splitGroupIds(layout)) : ''
  })
  const valid =
    !!zoom &&
    zoom.groupId === focusedGroupId &&
    zoom.panes === allPanes &&
    shown.layout.type === 'split'
  const path = valid ? leafPath(shown.layout, zoom.groupId) : null

  useEffect(() => {
    // Focus can be unset for a moment while a workspace loads; keep the zoom through that.
    if (zoom && focusedGroupId !== undefined && path === null) {
      useSplitZoom.getState().clear(worktreeId)
    }
  }, [focusedGroupId, path, worktreeId, zoom])

  return useMemo(() => {
    if (!zoom || path === null) {
      return { ...shown, hiddenCount: 0 }
    }
    const joined =
      shown.path.length > 0 && path.length > 0 ? `${shown.path}.${path}` : shown.path || path
    return {
      layout: { type: 'leaf', groupId: zoom.groupId },
      path: joined,
      hiddenCount: splitGroupIds(shown.layout).length - 1
    }
  }, [path, shown, zoom])
}
