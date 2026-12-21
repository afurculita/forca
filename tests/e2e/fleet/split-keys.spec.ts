import { expect, type Page } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { waitForActivePaneHookDescriptor } from '../terminal/input/terminal-active-pane'
import { newTerminalTab } from './chat-room-e2e-setup'

// Forca fork only (fleet/plans/split-layouts.md): the split keys move tabs, move focus, even out
// sizes and zoom one split. The keys are macOS defaults, so this runs on macOS only.

type Node = { type: string; groupId?: string; ratio?: number; first?: Node; second?: Node }

function layout(page: Page, worktreeId: string): Promise<Node | undefined> {
  return page.evaluate(
    (id) => window.__store?.getState().layoutByWorktree[id] as Node | undefined,
    worktreeId
  )
}

function leaves(node: Node | undefined): string[] {
  if (!node) {
    return []
  }
  return node.type === 'leaf'
    ? [node.groupId ?? '']
    : [...leaves(node.first), ...leaves(node.second)]
}

function focusedGroup(page: Page, worktreeId: string): Promise<string | undefined> {
  return page.evaluate((id) => window.__store?.getState().activeGroupIdByWorktree[id], worktreeId)
}

/** The split the keyboard is in: its terminal's tab's split (terminals draw in their own layer). */
function keyboardGroup(page: Page, worktreeId: string): Promise<string | null> {
  return page.evaluate((id) => {
    const active = document.activeElement
    const body = active?.closest('[data-tab-group-body-id]')?.getAttribute('data-tab-group-body-id')
    if (body) {
      return body
    }
    const terminal = active?.closest('[data-terminal-tab-id]')?.getAttribute('data-terminal-tab-id')
    const tab = window.__store
      ?.getState()
      .unifiedTabsByWorktree[id]?.find(
        (entry) => entry.entityId === terminal || entry.id === terminal
      )
    return tab?.groupId ?? null
  }, worktreeId)
}

function shownSplits(page: Page): Promise<number> {
  return page.locator('[data-tab-group-body-id]:visible').count()
}

test('split keys move tabs, move focus, even out sizes and zoom', async ({ orcaPage }) => {
  test.skip(process.platform !== 'darwin', 'The split keys are bound on macOS only.')
  // Why: each split key waits on main's layout frames, and the test runs many of them.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  const { worktreeId } = await waitForActivePaneHookDescriptor(orcaPage)
  await newTerminalTab(orcaPage)
  await newTerminalTab(orcaPage)
  const [first] = leaves(await layout(orcaPage, worktreeId))

  // ⌃⇧⌘→ with three tabs in one split: the tab goes to a new split on the right.
  await orcaPage.keyboard.press('Meta+Control+Shift+ArrowRight')
  await expect.poll(async () => leaves(await layout(orcaPage, worktreeId)).length).toBe(2)
  const [left, right] = leaves(await layout(orcaPage, worktreeId))
  expect(left).toBe(first)
  expect((await layout(orcaPage, worktreeId))?.type).toBe('split')

  // ⌃⌘← and ⌃⌘→ move focus, and the keyboard follows.
  await orcaPage.keyboard.press('Meta+Control+ArrowLeft')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(left)
  await expect.poll(() => keyboardGroup(orcaPage, worktreeId)).toBe(left)
  await orcaPage.keyboard.press('Meta+Control+ArrowRight')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(right)
  await expect.poll(() => keyboardGroup(orcaPage, worktreeId)).toBe(right)

  // ⌃⇧⌘↓ from the left split (two tabs left): a new split below it.
  await orcaPage.keyboard.press('Meta+Control+ArrowLeft')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(left)
  await orcaPage.keyboard.press('Meta+Control+Shift+ArrowDown')
  await expect.poll(async () => leaves(await layout(orcaPage, worktreeId)).length).toBe(3)
  const below = leaves(await layout(orcaPage, worktreeId)).find((id) => id !== left && id !== right)
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(below)
  await orcaPage.keyboard.press('Meta+Control+ArrowUp')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(left)

  // ⌃⌘= evens out every split; a double-click evens out one divider.
  const rootRatio = async (): Promise<number | undefined> =>
    (await layout(orcaPage, worktreeId))?.ratio
  // Shift+→ on a focused divider moves it 10%, as a person would.
  const rootDivider = orcaPage.locator('.tab-group-split-resize-handle.is-vertical').first()
  const widenLeft = async (steps: number): Promise<void> => {
    await rootDivider.focus()
    await expect(rootDivider).toBeFocused()
    for (let step = 0; step < steps; step++) {
      await orcaPage.keyboard.press('Shift+ArrowRight')
    }
  }
  // Wait for the keyboard to land in the split first, so it does not take the divider's focus.
  await expect.poll(() => keyboardGroup(orcaPage, worktreeId)).toBe(left)
  await widenLeft(2)
  await expect.poll(rootRatio).toBeGreaterThan(0.55)
  await orcaPage.keyboard.press('Meta+Control+ArrowLeft')
  await orcaPage.keyboard.press('Meta+Control+Equal')
  await expect.poll(rootRatio).toBeCloseTo(0.5)
  await widenLeft(2)
  await expect.poll(rootRatio).toBeGreaterThan(0.55)
  await rootDivider.dblclick({ force: true })
  await expect.poll(rootRatio).toBeCloseTo(0.5)
  // Give the keyboard back to the left split for the zoom below.
  await orcaPage.keyboard.press('Meta+Control+ArrowLeft')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(left)

  // ⌃⌘↩ shows the focused split alone, with a chip; ⌃⌘↩ again brings the others back.
  await expect.poll(() => shownSplits(orcaPage)).toBe(3)
  await orcaPage.keyboard.press('Meta+Control+Enter')
  await expect.poll(() => shownSplits(orcaPage)).toBe(1)
  await expect(orcaPage.locator('[data-fleet-split-show-all]')).toBeVisible()
  // The zoomed split's terminal grows to the whole width.
  const terminalShare = (): Promise<number> =>
    orcaPage.evaluate(() => {
      const terminal = document.activeElement?.closest('[data-terminal-tab-id]')
      const body = [...document.querySelectorAll('[data-tab-group-body-id]')].find(
        (element) => element.getBoundingClientRect().width > 0
      )
      const width = body?.getBoundingClientRect().width ?? 0
      return terminal && width > 0 ? terminal.getBoundingClientRect().width / width : 0
    })
  await expect.poll(terminalShare).toBeGreaterThan(0.95)
  await expect.poll(() => keyboardGroup(orcaPage, worktreeId)).toBe(left)
  await orcaPage.keyboard.press('Meta+Control+Enter')
  await expect.poll(() => shownSplits(orcaPage)).toBe(3)
  await expect(orcaPage.locator('[data-fleet-split-show-all]')).toHaveCount(0)

  // The chip brings them back too.
  await orcaPage.keyboard.press('Meta+Control+Enter')
  await expect.poll(() => shownSplits(orcaPage)).toBe(1)
  await orcaPage.locator('[data-fleet-split-show-all]').click()
  await expect.poll(() => shownSplits(orcaPage)).toBe(3)

  // Moving focus away ends a zoom.
  await orcaPage.keyboard.press('Meta+Control+Enter')
  await expect.poll(() => shownSplits(orcaPage)).toBe(1)
  await orcaPage.keyboard.press('Meta+Control+ArrowRight')
  await expect.poll(() => focusedGroup(orcaPage, worktreeId)).toBe(right)
  await expect.poll(() => shownSplits(orcaPage)).toBe(3)

  // ⌃⇧⌘← with a split on the left: the tab joins it, and no new split appears.
  await orcaPage.keyboard.press('Meta+Control+Shift+ArrowLeft')
  await expect.poll(async () => leaves(await layout(orcaPage, worktreeId)).length).toBe(2)
})
