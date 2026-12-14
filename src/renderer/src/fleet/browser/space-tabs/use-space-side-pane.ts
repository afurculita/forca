import type React from 'react'
import { useAppStore } from '@/store/index'
import { useShallow } from '@/store/shallow'
import { useSpaces } from '../../spaces/spaces-store'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { useSpacePane } from './space-pane-store'
import { spaceSidePane, type SpaceSidePane } from './space-tabs'
import { spaceOfWorktree } from '../../spaces/space-data'
import { homeWorktreeId } from '../../spaces/space-home'

/** The height of the pane's own header (space name, full width, close). */
export const SIDE_PANE_HEADER_PX = 30

/** The side pane on screen, or null; follows the pane, the records and the workspace in use. */
export function useSpaceSidePane(): SpaceSidePane | null {
  const on = useSpaces((state) => state.on)
  const open = useSpacePane((state) => state.open)
  const full = useSpacePane((state) => state.full)
  const records = useSpaceRecords((state) => state.records)
  const paneWidth = useSpaceRecords((state) => state.paneWidth)
  const pane = useAppStore(
    useShallow((state) => {
      const found = on ? spaceSidePane(state, { open, full }, { records, paneWidth }) : null
      return found ?? { space: '', homeId: '', width: 0, full: false }
    })
  )
  return pane.homeId ? pane : null
}

/** The space whose pane is closed while you are in one of its repo workspaces, with its tab count. */
export function useClosedSidePane(): { space: string; tabs: number } | null {
  const on = useSpaces((state) => state.on)
  const open = useSpacePane((state) => state.open)
  const records = useSpaceRecords((state) => state.records)
  const found = useAppStore(
    useShallow((state) => {
      const space = on ? spaceOfWorktree(state, state.activeWorktreeId) : null
      const homeId = space ? homeWorktreeId(state, space, records) : null
      if (!space || !homeId || homeId === state.activeWorktreeId || open[space]) {
        return { space: '', tabs: 0 }
      }
      return { space, tabs: state.browserTabsByWorktree[homeId]?.length ?? 0 }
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
 * left, the space folder's surface takes the right (or all of it at full width). Undefined keeps
 * upstream's full-size surface. The same objects come back, so memoized surfaces do not redraw.
 */
export function sidePanePlacement(
  worktreeId: string,
  activeId: string | null,
  pane: SpaceSidePane | null
): React.CSSProperties | undefined {
  if (!pane) {
    return undefined
  }
  if (worktreeId === pane.homeId) {
    return pane.full
      ? cached('full', () => ({
          top: SIDE_PANE_HEADER_PX,
          zIndex: 5,
          background: 'var(--background)'
        }))
      : cached(`side:${pane.width}`, () => ({
          left: 'auto',
          width: pane.width,
          top: SIDE_PANE_HEADER_PX,
          background: 'var(--background)'
        }))
  }
  if (worktreeId === activeId && !pane.full) {
    return cached(`main:${pane.width}`, () => ({ right: pane.width }))
  }
  return undefined
}
