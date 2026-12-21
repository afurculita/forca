import { describe, expect, it } from 'vitest'
import { roomTabRows } from './room-tree-model'

describe('flat room rows', () => {
  const panes = [
    { id: 'left', tabOrder: ['chat'] },
    { id: 'right', tabOrder: ['page', 'theirs', 'file', 'server'] },
    { id: 'below', tabOrder: ['tests', 'spec'] }
  ]

  it('lists the tabs flat, in the tab row order, with no nesting', () => {
    expect(roomTabRows(['server', 'file', 'page'], panes, ['right'])).toEqual([
      ['page', 'file', 'server']
    ])
  })

  it('makes one list per pane, the room panes first in their order', () => {
    expect(roomTabRows(['spec', 'page', 'tests', 'file'], panes, ['below', 'right'])).toEqual([
      ['tests', 'spec'],
      ['page', 'file']
    ])
  })

  it('puts tabs in other panes after the room panes, and tabs in no pane last', () => {
    expect(roomTabRows(['page', 'chat', 'lost'], panes, ['right'])).toEqual([
      ['page'],
      ['chat'],
      ['lost']
    ])
  })

  it('never folds: every tab gets a row', () => {
    const many = Array.from({ length: 12 }, (_, index) => `t${index}`)
    expect(roomTabRows(many, [{ id: 'right', tabOrder: many }], ['right'])).toEqual([many])
  })
})
