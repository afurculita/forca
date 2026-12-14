import React, { useRef } from 'react'
import { Maximize2, Minimize2, PanelRight, X } from 'lucide-react'
import { useSpaceList } from '../../spaces/space-data'
import { SpaceSquare } from '../../spaces/SpaceIcon'
import { useSpaceRecords } from '../../spaces/space-records-store'
import { clampPaneWidth } from '../../spaces/space-records'
import { useSpacePane } from './space-pane-store'
import type { SpaceSidePane } from './space-tabs'
import { SIDE_PANE_HEADER_PX, useClosedSidePane } from './use-space-side-pane'

const BUTTON =
  'grid size-6 place-items-center rounded text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring outline-none'

/**
 * The side pane's own header and its drag edge, drawn over the workspace view. The space folder's
 * surface sits under the header (see sidePanePlacement).
 */
export function SpaceSidePaneChrome({ pane }: { pane: SpaceSidePane }): React.JSX.Element {
  const space = useSpaceList().find((entry) => entry.id === pane.space)
  const box = useRef<HTMLDivElement>(null)
  const startDrag = (event: React.PointerEvent<HTMLDivElement>): void => {
    const container = box.current?.parentElement
    if (!container) {
      return
    }
    event.preventDefault()
    const rect = container.getBoundingClientRect()
    const move = (moveEvent: PointerEvent): void => {
      const width = clampPaneWidth(rect.right - moveEvent.clientX, rect.width)
      useSpaceRecords.getState().setPaneWidth(pane.space, width)
    }
    const stop = (): void => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', stop)
      document.body.style.cursor = ''
    }
    document.body.style.cursor = 'col-resize'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', stop)
  }
  const width = pane.full ? undefined : pane.width
  return (
    <div ref={box} className="contents">
      <div
        data-forca-space-side-pane={pane.space}
        className="absolute top-0 right-0 z-10 flex items-center gap-1.5 border-b border-s border-border bg-background ps-2 pe-1"
        style={{ height: SIDE_PANE_HEADER_PX, width: width ?? '100%' }}
      >
        {space ? <SpaceSquare space={space} size="xs" /> : null}
        <span className="min-w-0 truncate text-[12px] font-medium">{space?.name ?? 'Space'}</span>
        <span className="text-[11px] text-muted-foreground">space tabs</span>
        <span className="flex-1" />
        <button
          type="button"
          className={BUTTON}
          aria-label={pane.full ? 'Back beside the workspace' : 'Full width'}
          title={pane.full ? 'Back beside the workspace' : 'Full width'}
          onClick={() => useSpacePane.getState().setFull(pane.space, !pane.full)}
        >
          {pane.full ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
        </button>
        <button
          type="button"
          className={BUTTON}
          aria-label="Close the side pane"
          title="Close the side pane (the tabs stay in the sidebar)"
          onClick={() => useSpacePane.getState().setOpen(pane.space, false)}
        >
          <X className="size-3.5" />
        </button>
      </div>
      {pane.full ? null : (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize the side pane"
          onPointerDown={startDrag}
          className="absolute top-0 bottom-0 z-10 w-1.5 cursor-col-resize border-s border-border hover:bg-ring/30"
          style={{ right: pane.width - 3 }}
        />
      )}
    </div>
  )
}

/** With the pane closed: a small button at the bottom right that opens it again. */
export function SpaceSidePaneReopen(): React.JSX.Element | null {
  const closed = useClosedSidePane()
  if (!closed) {
    return null
  }
  return (
    <button
      type="button"
      data-forca-space-side-pane-reopen={closed.space}
      onClick={() => useSpacePane.getState().setOpen(closed.space, true)}
      title="Show this space's tabs beside the workspace"
      className="absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-full border border-border bg-background/95 px-2.5 py-1 text-[11.5px] text-muted-foreground shadow-sm hover:text-foreground"
    >
      <PanelRight className="size-3.5" />
      Space tabs · {closed.tabs}
    </button>
  )
}
