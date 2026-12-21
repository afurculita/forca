import type { Tab } from '../../../../shared/workspace-layout/tab-groups/tab-types'

// Forca fork: what each slot of a room pane's tab row carries (room-tab-slots.ts).

/**
 * A strip slot in a room's right-side pane: the room tab it holds, whether it is new or shared
 * with every room, and the short AI name its sidebar row shows (undefined when the row shows the
 * tab's own title).
 */
export type RoomTabSlot = {
  tabId: string
  isNew: boolean
  shared: boolean
  name: string | undefined
}

export type SlotItem = { id: string; unifiedTabId: string }

/** The tabs a room pane's strip holds, in strip order. */
export function roomSlotTabs(items: readonly SlotItem[], tabs: readonly Tab[] | undefined): Tab[] {
  const byId = new Map((tabs ?? []).map((tab) => [tab.id, tab]))
  return items.flatMap((item) => byId.get(item.unifiedTabId) ?? [])
}

/** Each strip slot's room tab, with its new dot, its shared mark and its sidebar row's AI name. */
export function roomTabSlotMap(
  items: readonly SlotItem[],
  tabs: readonly Tab[],
  isNew: (tab: Tab) => boolean,
  names: Readonly<Record<string, string>>,
  shared: Readonly<Record<string, unknown>> = {}
): Map<string, RoomTabSlot> {
  const byId = new Map(tabs.map((tab) => [tab.id, tab]))
  return new Map(
    items.map((item) => {
      const tab = byId.get(item.unifiedTabId)
      const slot = {
        tabId: item.unifiedTabId,
        isNew: !!tab && isNew(tab),
        shared: Object.hasOwn(shared, item.unifiedTabId),
        name: names[item.unifiedTabId]
      }
      return [item.id, slot]
    })
  )
}
