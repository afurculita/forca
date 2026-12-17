import { describe, expect, it } from 'vitest'
import { layoutRoomMap, roomMapItems } from './room-map-model'
import type { RoomTreeNode } from './room-tree-model'

const node = (tabId: string, ...children: RoomTreeNode[]): RoomTreeNode => ({
  tabId,
  at: 0,
  children
})

describe('room map', () => {
  it('puts the chat first, or the root view with the chat under it', () => {
    const tree = [node('term', node('page')), node('agent-page')]
    expect(roomMapItems('chat', tree, null)).toEqual({
      id: 'chat',
      kind: 'chat',
      children: [
        { id: 'term', kind: 'tab', children: [{ id: 'page', kind: 'tab', children: [] }] },
        { id: 'agent-page', kind: 'tab', children: [] }
      ]
    })
    expect(roomMapItems('chat', tree, 'term')).toEqual({
      id: 'term',
      kind: 'tab',
      children: [
        {
          id: 'chat',
          kind: 'chat',
          children: [{ id: 'agent-page', kind: 'tab', children: [] }]
        },
        { id: 'page', kind: 'tab', children: [] }
      ]
    })
  })

  it('lays leaves out top to bottom and centres parents on their children', () => {
    const layout = layoutRoomMap(roomMapItems('chat', [node('a', node('b')), node('c')], null))
    const at = Object.fromEntries(layout.boxes.map((box) => [box.id, [box.x, box.y]]))
    expect(at).toEqual({ b: [380, 16], a: [198, 16], c: [198, 54], chat: [16, 35] })
    expect(layout.lines.map((line) => line.key).sort()).toEqual(['a>b', 'chat>a', 'chat>c'])
    expect(layout.width).toBe(380 + 158 + 16)
    expect(layout.height).toBe(2 * 38 + 32 - 10)
  })
})
