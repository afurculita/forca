import type { RoomTreeNode } from './room-tree-model'

/**
 * Forca fork (fleet/plans/room-tree.md, step 7): Map draws a whole room as a graph, left to right.
 * The room's chat is its first box, or, in a room started from a view, that view with the chat
 * and the view's own children under it.
 */
export type RoomMapItem = { id: string; kind: 'chat' | 'tab'; children: RoomMapItem[] }

export type RoomMapBox = { id: string; kind: 'chat' | 'tab'; x: number; y: number }

export type RoomMapLayout = {
  boxes: RoomMapBox[]
  /** One curve per parent and child, as SVG path data. */
  lines: { key: string; d: string }[]
  width: number
  height: number
}

export const ROOM_MAP_BOX_WIDTH = 158
export const ROOM_MAP_BOX_HEIGHT = 28
const COLUMN = 182
const ROW = 38
const PAD = 16

function items(nodes: readonly RoomTreeNode[]): RoomMapItem[] {
  return nodes.map((node) => ({ id: node.tabId, kind: 'tab', children: items(node.children) }))
}

/** The room as map items: the chat on top, or the room's root view with the chat under it. */
export function roomMapItems(
  chatTabId: string,
  tree: readonly RoomTreeNode[],
  rootTabId: string | null
): RoomMapItem {
  const root = rootTabId ? tree.find((node) => node.tabId === rootTabId) : undefined
  if (!root) {
    return { id: chatTabId, kind: 'chat', children: items(tree) }
  }
  const chat: RoomMapItem = {
    id: chatTabId,
    kind: 'chat',
    children: items(tree.filter((node) => node !== root))
  }
  return { id: root.tabId, kind: 'tab', children: [chat, ...items(root.children)] }
}

/** Leaves stack top to bottom; a parent sits level with the middle of its children. */
export function layoutRoomMap(root: RoomMapItem): RoomMapLayout {
  const boxes: RoomMapBox[] = []
  const lines: RoomMapLayout['lines'] = []
  let leaves = 0
  const place = (item: RoomMapItem, depth: number): RoomMapBox => {
    const x = PAD + depth * COLUMN
    let y: number
    if (item.children.length === 0) {
      y = PAD + leaves * ROW
      leaves++
    } else {
      const kids = item.children.map((child) => place(child, depth + 1))
      y = (Math.min(...kids.map((kid) => kid.y)) + Math.max(...kids.map((kid) => kid.y))) / 2
      for (const kid of kids) {
        const x1 = x + ROOM_MAP_BOX_WIDTH
        const y1 = y + ROOM_MAP_BOX_HEIGHT / 2
        const y2 = kid.y + ROOM_MAP_BOX_HEIGHT / 2
        const mid = (x1 + kid.x) / 2
        lines.push({
          key: `${item.id}>${kid.id}`,
          d: `M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${kid.x} ${y2}`
        })
      }
    }
    const box = { id: item.id, kind: item.kind, x, y }
    boxes.push(box)
    return box
  }
  place(root, 0)
  return {
    boxes,
    lines,
    width: Math.max(...boxes.map((box) => box.x)) + ROOM_MAP_BOX_WIDTH + PAD,
    height: leaves * ROW + PAD * 2 - (ROW - ROOM_MAP_BOX_HEIGHT)
  }
}
