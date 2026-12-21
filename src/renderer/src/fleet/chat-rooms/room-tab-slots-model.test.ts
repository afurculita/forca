import { describe, expect, it } from 'vitest'
import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'
import { roomSlotTabs, roomTabSlotMap } from './room-tab-slots-model'

function tab(id: string): Tab {
  return { id, entityId: `entity-${id}`, contentType: 'browser', label: id } as Tab
}

const items = [
  { id: 'slot-a', unifiedTabId: 'a' },
  { id: 'slot-b', unifiedTabId: 'b' }
]

describe('roomSlotTabs', () => {
  it('lists the tabs in strip order and skips slots whose tab is gone', () => {
    expect(roomSlotTabs(items, [tab('b'), tab('a')]).map((entry) => entry.id)).toEqual(['a', 'b'])
    expect(roomSlotTabs(items, [tab('b')]).map((entry) => entry.id)).toEqual(['b'])
    expect(roomSlotTabs(items, undefined)).toEqual([])
  })
})

describe('roomTabSlotMap', () => {
  it("gives each slot its tab's sidebar name, so the tab and its row say the same (FOR-461)", () => {
    const slots = roomTabSlotMap(items, [tab('a'), tab('b')], () => false, { b: 'Sentry issue' })
    expect(slots.get('slot-a')).toEqual({
      tabId: 'a',
      isNew: false,
      shared: false,
      name: undefined
    })
    expect(slots.get('slot-b')).toEqual({
      tabId: 'b',
      isNew: false,
      shared: false,
      name: 'Sentry issue'
    })
  })

  it('marks the new dot only on tabs that are new', () => {
    const slots = roomTabSlotMap(items, [tab('a')], (entry) => entry.id === 'a', {})
    expect(slots.get('slot-a')?.isNew).toBe(true)
    expect(slots.get('slot-b')?.isNew).toBe(false)
  })
  it('marks a shared tab, for its small ⧉ mark in the tab row', () => {
    const slots = roomTabSlotMap(items, [tab('a'), tab('b')], () => false, {}, { b: { at: 1 } })
    expect(slots.get('slot-a')?.shared).toBe(false)
    expect(slots.get('slot-b')?.shared).toBe(true)
  })
})
