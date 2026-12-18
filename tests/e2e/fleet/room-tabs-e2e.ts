import type { Locator, Page } from '@stablyai/playwright-test'

// Forca fork (fleet/plans/simple-screens.md, step 1): a room's right-side panes show upstream's
// tab row, filtered to the room's things. These find it and its tabs.

/** The tab row of a room's right-side pane: the one for `groupId`, or every one on screen. */
export function roomTabRow(page: Page, groupId?: string): Locator {
  return groupId
    ? page.locator(`[data-tab-group-strip-id="${groupId}"]`)
    : page.locator('[data-tab-group-strip-id]:has([data-room-strip-buttons])')
}

/** A room tab in a tab row, by its unified tab id. */
export function roomTab(row: Locator, tabId: string | null): Locator {
  return row.locator(`[data-room-tab="${tabId}"]`)
}

/** The selected tab of a tab row; with `tabId`, found only while that tab is the selected one. */
export function selectedRoomTab(row: Locator, tabId?: string | null): Locator {
  const tab = tabId ? `[data-room-tab="${tabId}"]` : '[data-room-tab]'
  return row.locator(`${tab}:has([data-active="true"])`)
}

/** The unified ids of a tab row's tabs, left to right. */
export function roomTabIds(row: Locator): Promise<string[]> {
  return row
    .locator('[data-room-tab]')
    .evaluateAll((tabs) => tabs.map((tab) => tab.getAttribute('data-room-tab') ?? ''))
}

/** The pane id of the first room tab row on screen. */
export async function roomTabRowPane(page: Page): Promise<string> {
  return (await roomTabRow(page).first().getAttribute('data-tab-group-strip-id')) ?? ''
}

/** Closes the selected tab of a tab row with its ✕ (shown on hover). */
export async function closeSelectedRoomTab(row: Locator): Promise<void> {
  const tab = selectedRoomTab(row)
  await tab.hover()
  await tab.locator('[data-tab-close-button]').click()
}
