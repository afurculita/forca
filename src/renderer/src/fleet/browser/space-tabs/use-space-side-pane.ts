import type React from 'react'
import type { TabGroupLayoutNode } from '../../../../../shared/workspace-layout/tab-groups/tab-types'
import { useAppStore } from '@/store/index'
import { useShallow } from '@/store/shallow'
import { useSpaces } from '../../spaces/spaces-store'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { useSpacePane } from './space-pane-store'
import { spaceSidePane, type SpaceSidePane } from './space-tabs'
import { spaceOfWorktree } from '../../spaces/space-data'
import { homeWorktreeId } from '../../spaces/space-home'
import { useSpaceTabPins } from './space-tab-pins-store'

/** The height of the pane's own header (space name, full width, close). */
export const SIDE_PANE_HEADER_PX = 30

/** The side pane on screen, or null; follows the pane, the records and the workspace in use. */
export function useSpaceSidePane(): SpaceSidePane | null {
  const on = useSpaces((state) => state.on)
  const open = useSpacePane((state) => state.open)
  const full = useSpacePane((state) => state.full)
  const shown = useSpacePane((state) => state.shown)
  const records = useSpaceRecords((state) => state.records)
  const paneWidth = useSpaceRecords((state) => state.paneWidth)
  const pane = useAppStore(
    useShallow((state) => {
      const found = on ? spaceSidePane(state, { open, full, shown }, { records, paneWidth }) : null
      return found ?? NO_PANE
    })
  )
  return pane.worktreeId ? pane : null
}

const NO_PANE: SpaceSidePane = {
  space: '',
  homeId: null,
  worktreeId: '',
  groupId: null,
  width: 0,
  full: false
}

/** The space whose pane is closed while you are in one of its repo workspaces, with its tab count. */
export function useClosedSidePane(): { space: string; tabs: number } | null {
  const on = useSpaces((state) => state.on)
  const open = useSpacePane((state) => state.open)
  const records = useSpaceRecords((state) => state.records)
  const pins = useSpaceTabPins((state) => state.pins)
  const found = useAppStore(
    useShallow((state) => {
      const space = on ? spaceOfWorktree(state, state.activeWorktreeId) : null
      if (!space || open[space]) {
        return { space: '', tabs: 0 }
      }
      const homeId = homeWorktreeId(state, space, records)
      const home =
        homeId && homeId !== state.activeWorktreeId
          ? (state.unifiedTabsByWorktree[homeId]?.length ?? 0)
          : 0
      const pinned = (pins[space] ?? []).filter(
        (pin) =>
          pin.worktreeId !== state.activeWorktreeId &&
          state.unifiedTabsByWorktree[pin.worktreeId]?.some((tab) => tab.id === pin.tabId)
      ).length
      return { space, tabs: home + pinned }
    })
  )
  return found.space && found.tabs > 0 ? found : null
}

const placements = new Map<string, React.CSSProperties>()

function cached(key: string, make: () => React.CSSProperties): React.CSSProperties {
  let style = placements.get(key)
  if (!style) {
    style = make()
    placements.set(key, style)
  }
  return style
}

/**
 * Where a workspace surface sits while the side pane is open: the workspace in use keeps the
 * left, the pane's surface takes the right. At full width the pane covers everything: it sits above
 * the window's chat layer (z-10), and the workspace in use hides so its own pages and terminals
 * cannot show through. Undefined keeps upstream's full-size surface. The same objects come back,
 * so memoized surfaces do not redraw.
 */
export function sidePanePlacement(
  worktreeId: string,
  activeId: string | null,
  pane: SpaceSidePane | null
): React.CSSProperties | undefined {
  if (!pane) {
    return undefined
  }
  if (worktreeId === pane.worktreeId) {
    return pane.full
      ? cached('full', () => ({
          top: SIDE_PANE_HEADER_PX,
          zIndex: 30,
          background: 'var(--background)'
        }))
      : cached(`side:${pane.width}`, () => ({
          left: 'auto',
          width: pane.width,
          top: SIDE_PANE_HEADER_PX,
          background: 'var(--background)'
        }))
  }
  if (worktreeId === activeId) {
    return pane.full
      ? cached('behind', () => ({ visibility: 'hidden' }))
      : cached(`main:${pane.width}`, () => ({ right: pane.width }))
  }
  return undefined
}

const leaves = new Map<string, TabGroupLayoutNode>()

/** A pinned tab's workspace shows only the tab's own group in the pane. */
export function sidePaneLayout(
  worktreeId: string,
  pane: SpaceSidePane | null,
  layout: TabGroupLayoutNode
): TabGroupLayoutNode {
  if (!pane?.groupId || pane.worktreeId !== worktreeId) {
    return layout
  }
  let leaf = leaves.get(pane.groupId)
  if (!leaf) {
    leaf = { type: 'leaf', groupId: pane.groupId }
    leaves.set(pane.groupId, leaf)
  }
  return leaf
}
