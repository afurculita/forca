import { create } from 'zustand'

/** A sidebar room row being dragged: a room's own view, or a shared one. */
export type RoomRowDrag = { worktreeId: string; tabId: string; shared: boolean }

/** Type of the drag data, so other drop zones (files, tabs) ignore these drags. */
export const ROOM_ROW_DRAG_TYPE = 'application/x-forca-room-row'

/**
 * Forca fork, window only: the sidebar row on the move (fleet/plans/room-tree.md, step 4). Drop
 * zones read it while dragging, since a drag's own data cannot be read until the drop.
 */
export const useRoomRowDrag = create<{
  drag: RoomRowDrag | null
  setDrag: (drag: RoomRowDrag | null) => void
}>((set) => ({ drag: null, setDrag: (drag) => set({ drag }) }))

/** Props that make a sidebar row draggable into or out of the Shared group. */
export function roomRowDragProps(drag: RoomRowDrag): {
  draggable: true
  onDragStart: (event: React.DragEvent) => void
  onDragEnd: () => void
} {
  return {
    draggable: true,
    onDragStart: (event) => {
      event.dataTransfer.setData(ROOM_ROW_DRAG_TYPE, drag.tabId)
      event.dataTransfer.effectAllowed = 'move'
      useRoomRowDrag.getState().setDrag(drag)
    },
    onDragEnd: () => useRoomRowDrag.getState().setDrag(null)
  }
}

/** Props for a drop zone that takes the rows `accepts` says yes to. */
export function roomRowDropProps(
  accepts: (drag: RoomRowDrag) => boolean,
  onDrop: (drag: RoomRowDrag) => void
): { onDragOver: (event: React.DragEvent) => void; onDrop: (event: React.DragEvent) => void } {
  const current = (): RoomRowDrag | null => {
    const drag = useRoomRowDrag.getState().drag
    return drag && accepts(drag) ? drag : null
  }
  return {
    onDragOver: (event) => {
      if (current()) {
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
      }
    },
    onDrop: (event) => {
      const drag = current()
      if (drag) {
        event.preventDefault()
        event.stopPropagation()
        useRoomRowDrag.getState().setDrag(null)
        onDrop(drag)
      }
    }
  }
}
