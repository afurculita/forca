import React from 'react'
import { createPortal } from 'react-dom'
import { create } from 'zustand'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
  type DragMoveEvent,
  type DragStartEvent,
  type Modifier
} from '@dnd-kit/core'
import { Pin, PinOff } from 'lucide-react'
import { useAppStore } from '@/store/index'
import { useTranslate } from '@/i18n/use-translate'
import { cn } from '@/lib/class-names'
import { dockedSpaces, type SpaceId } from './spaces-model'
import { useSpaces } from './spaces-store'
import { currentDock, spaceIds, type SpaceInfo } from './space-data'
import { dockPreview, dockSlotAt, type DockTarget } from './dock-drag-model'
import { SpaceSquare } from './SpaceIcon'

export type DragSource = 'dock' | 'tree' | 'sheet'

type DockDrag = {
  space: SpaceInfo
  from: DragSource
  /** Pinned when the drag started: only a pinned square can be dragged off to unpin. */
  pinned: boolean
  target: DockTarget | null
}

type Geometry = { firstCenter: number; pitch: number; slots: number }

/** Window only: the drag in progress, so the dock shows where the project would land. */
export const useDockDrag = create<{ drag: DockDrag | null }>(() => ({ drag: null }))

function endDrag(): void {
  useDockDrag.setState({ drag: null })
}

const DOCK = '[data-forca-space-dock]'
const SQUARE = '[data-forca-space-dock-square]'
// How far past the dock's edge a dock square still counts as over the dock.
const DOCK_MARGIN = 20

function dockGeometry(from: DragSource): Geometry | null {
  const squares = [...document.querySelectorAll<HTMLElement>(`${DOCK} ${SQUARE}`)].map((square) =>
    square.getBoundingClientRect()
  )
  const first = squares[0]
  if (!first) {
    const dock = document.querySelector(DOCK)?.getBoundingClientRect()
    return dock ? { firstCenter: dock.left + 24, pitch: 32, slots: 1 } : null
  }
  const second = squares[1]
  return {
    firstCenter: first.left + first.width / 2,
    pitch: second ? second.left - first.left : first.width + 8,
    // A project from the tree or the sheet adds a slot.
    slots: squares.length + (from === 'dock' ? 0 : 1)
  }
}

function targetAt(
  point: { x: number; y: number },
  drag: DockDrag,
  geometry: Geometry | null
): DockTarget | null {
  const dock = document.querySelector(DOCK)?.getBoundingClientRect()
  if (!dock || !geometry) {
    return null
  }
  const margin = drag.from === 'dock' ? DOCK_MARGIN : 4
  const over =
    point.x >= dock.left - margin &&
    point.x <= dock.right + margin &&
    point.y >= dock.top - margin &&
    point.y <= dock.bottom + margin
  if (over) {
    return {
      kind: 'slot',
      index: dockSlotAt(point.x, geometry.firstCenter, geometry.pitch, geometry.slots)
    }
  }
  return drag.from === 'dock' && drag.pinned ? { kind: 'off' } : null
}

// The ghost's square sits centred under the pointer, wherever the drag started on a wide row.
const GHOST_HALF = 12
const underPointer: Modifier = ({ activatorEvent, activeNodeRect, transform }) => {
  if (!activeNodeRect || !(activatorEvent instanceof MouseEvent)) {
    return transform
  }
  return {
    ...transform,
    x: transform.x + activatorEvent.clientX - activeNodeRect.left - GHOST_HALF,
    y: transform.y + activatorEvent.clientY - activeNodeRect.top - GHOST_HALF
  }
}

function pointOf(event: DragMoveEvent): { x: number; y: number } | null {
  const start = event.activatorEvent
  if (!(start instanceof MouseEvent)) {
    return null
  }
  return { x: start.clientX + event.delta.x, y: start.clientY + event.delta.y }
}

type DragData = { space: SpaceInfo; from: DragSource }

function dragData(event: { active: { data: { current?: unknown } } }): DragData | null {
  const data = event.active.data.current
  return data && typeof data === 'object' && 'space' in data && 'from' in data
    ? (data as DragData)
    : null
}

/** Makes a project draggable onto the dock (or, from the dock, along it and off it). */
export function useSpaceDraggable(space: SpaceInfo, from: DragSource) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `${from}:${space.id}`,
    data: { space, from } satisfies DragData
  })
  return { ref: setNodeRef, listeners, isDragging }
}

function DragGhost({ drag }: { drag: DockDrag }): React.JSX.Element {
  const t = useTranslate()
  const target = drag.target
  const hint =
    target?.kind === 'off'
      ? { icon: PinOff, text: t('fleet.spaces.drag.unpin', 'Unpin from dock'), off: true }
      : target?.kind === 'slot' && drag.from !== 'dock'
        ? { icon: Pin, text: t('fleet.spaces.drag.pinHere', 'Pin here'), off: false }
        : !target && drag.from !== 'dock'
          ? {
              icon: Pin,
              text: t('fleet.spaces.drag.dropOnDock', 'Drop on the dock to pin'),
              off: false
            }
          : null
  return (
    <div
      data-forca-space-drag-ghost
      className="pointer-events-none flex flex-col items-start gap-1.5"
    >
      <SpaceSquare
        space={drag.space}
        className={cn('shadow-lg', target?.kind === 'off' && 'opacity-60 grayscale')}
      />
      {hint ? (
        <span
          data-forca-space-drag-hint={target?.kind ?? 'none'}
          className={cn(
            'flex items-center gap-1 rounded-full border bg-floating-surface px-2 py-0.5 text-[11px] whitespace-nowrap shadow-md',
            hint.off ? 'border-destructive/50 text-destructive' : 'border-border text-foreground'
          )}
        >
          <hint.icon aria-hidden className="size-3" />
          {hint.text}
        </span>
      ) : null}
    </div>
  )
}

/**
 * Forca fork: dragging projects onto the dock. Squares move along the dock and off it (unpin);
 * tree rows and sheet cards drop onto it (pin there). The dock is found by its place on screen,
 * so the All spaces sheet, a dialog of its own, drops onto it too.
 */
export function SpaceDragContext({ children }: { children: React.ReactNode }): React.JSX.Element {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))
  const geometryRef = React.useRef<Geometry | null>(null)
  const drag = useDockDrag((state) => state.drag)

  const onDragStart = (event: DragStartEvent): void => {
    const data = dragData(event)
    if (!data) {
      return
    }
    const ids = spaceIds(useAppStore.getState())
    geometryRef.current = dockGeometry(data.from)
    useDockDrag.setState({
      drag: {
        ...data,
        pinned: dockedSpaces(useSpaces.getState().docked, ids).includes(data.space.id),
        target: null
      }
    })
  }

  const onDragMove = (event: DragMoveEvent): void => {
    const current = useDockDrag.getState().drag
    const point = pointOf(event)
    if (!current || !point) {
      return
    }
    const target = targetAt(point, current, geometryRef.current)
    if (JSON.stringify(target) !== JSON.stringify(current.target)) {
      useDockDrag.setState({ drag: { ...current, target } })
    }
  }

  const onDragEnd = (): void => {
    const current = useDockDrag.getState().drag
    endDrag()
    if (!current?.target) {
      return
    }
    const state = useAppStore.getState()
    const ids = spaceIds(state)
    const spaces = useSpaces.getState()
    if (current.target.kind === 'off') {
      spaces.unpinFromDock(ids, current.space.id)
    } else {
      spaces.dropOnDock(ids, currentDock(state), current.space.id, current.target.index)
    }
  }

  return (
    <DndContext
      sensors={sensors}
      autoScroll={false}
      // Focus put back on a square after a drop would open its peek with no pointer over it.
      accessibility={{ restoreFocus: false }}
      onDragStart={onDragStart}
      onDragMove={onDragMove}
      onDragEnd={onDragEnd}
      onDragCancel={endDrag}
    >
      {children}
      {createPortal(
        <DragOverlay dropAnimation={null} modifiers={[underPointer]} className="z-[200]">
          {drag ? <DragGhost drag={drag} /> : null}
        </DragOverlay>,
        document.body
      )}
    </DndContext>
  )
}

/** The dock while a drag is over it: the project sits at its new slot (or is gone, to unpin). */
export function useDockPreview(order: readonly SpaceId[]): {
  order: SpaceId[]
  dragged: SpaceId | null
  incoming: boolean
} {
  const drag = useDockDrag((state) => state.drag)
  if (!drag) {
    return { order: [...order], dragged: null, incoming: false }
  }
  const id = drag.space.id
  const target = drag.target
  if (target?.kind === 'off') {
    return { order: order.filter((entry) => entry !== id), dragged: id, incoming: false }
  }
  if (target?.kind === 'slot') {
    return {
      order: dockPreview(order, id, target.index),
      dragged: id,
      incoming: drag.from !== 'dock'
    }
  }
  return { order: [...order], dragged: drag.from === 'dock' ? id : null, incoming: false }
}
