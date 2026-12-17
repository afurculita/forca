import { expect } from '@stablyai/playwright-test'
import { test } from '../desktop/electron-fixtures/orca-app'
import { waitForSessionReady } from '../desktop/renderer-probes/store'
import { turnSpacesOn } from './spaces-e2e-helpers'

// Forca fork only (fleet/plans/launcher-sidebar.md): the Start box at the top of the left sidebar
// opens the focused pane's "+" menu right under it. Typed text starts an agent with it.

const T = { timeout: 15_000 }

test('start box: the + menu opens under the sidebar box and starts a chat', async ({
  orcaPage
}) => {
  // Starting Claude in a new tab waits for its terminal to come up.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const box = orcaPage.getByTestId('sidebar-start-box')
  await expect(box).toBeVisible(T)
  await box.click()
  await expect(box).toHaveAttribute('aria-expanded', 'true')

  // The menu opens beside the box, level with it, so the sidebar tree stays in view.
  const menu = orcaPage.getByRole('menu').last()
  await expect(menu).toBeVisible(T)
  const boxRect = (await box.boundingBox())!
  const menuRect = (await menu.boundingBox())!
  expect(menuRect.x).toBeGreaterThanOrEqual(boxRect.x + boxRect.width)
  expect(Math.abs(menuRect.y - boxRect.y)).toBeLessThan(24)

  // Esc closes it and the box shows closed.
  await orcaPage.keyboard.press('Escape')
  await expect(menu).toBeHidden(T)
  await expect(box).toHaveAttribute('aria-expanded', 'false')

  // A typed sentence puts "Ask Claude" first; Enter starts Claude in a new tab.
  const tabCount = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).length
    })
  const before = await tabCount()
  await box.click()
  await expect(orcaPage.getByRole('menu').last()).toBeVisible(T)
  await orcaPage.keyboard.type('fix the cookie path')
  await expect(
    orcaPage
      .getByRole('menu')
      .last()
      .getByText(/^Ask Claude/)
      .first()
  ).toBeVisible(T)
  await orcaPage.keyboard.press('Enter')
  await expect(box).toHaveAttribute('aria-expanded', 'false', T)
  await expect.poll(tabCount, T).toBe(before + 1)

  // The tab bar's own "+" still opens its menu under its button, right of the box's menu spot.
  const plus = orcaPage.getByRole('button', { name: 'New tab', exact: true }).last()
  await plus.click({ force: true })
  const plusMenu = orcaPage.getByRole('menu').last()
  await expect(plusMenu).toBeVisible(T)
  expect((await plusMenu.boundingBox())!.x).toBeGreaterThan(boxRect.x + boxRect.width)
  await orcaPage.keyboard.press('Escape')
})

test('start box: a new view lands under the view on screen, or alone with ⌥', async ({
  orcaPage
}) => {
  // Two terminals start and the tree is read after each.
  test.setTimeout(120_000)
  await waitForSessionReady(orcaPage)
  await turnSpacesOn(orcaPage)

  const tabIds = () =>
    orcaPage.evaluate(() => {
      const state = window.__store!.getState()
      return (state.unifiedTabsByWorktree[state.activeWorktreeId ?? ''] ?? []).map((tab) => tab.id)
    })
  const depthOf = (tabId: string) =>
    orcaPage.locator(`[data-forca-workspace-open-tab="${tabId}"]`).first()
  const newTerminal = () =>
    orcaPage.getByRole('menu').last().getByRole('button', { name: 'New Terminal', exact: true })

  // The box says where a view goes: under the terminal on screen.
  const box = orcaPage.getByTestId('sidebar-start-box')
  const where = orcaPage.getByTestId('sidebar-start-box-where')
  const before = await tabIds()
  await box.click()
  await expect(where).toHaveText(/^Opens under /, T)
  await newTerminal().first().click()
  await expect.poll(async () => (await tabIds()).length, T).toBe(before.length + 1)
  const under = (await tabIds()).find((id) => !before.includes(id))!
  await expect(depthOf(under)).toHaveAttribute('data-forca-open-tab-depth', '1', T)

  // With ⌥ held, it starts on its own instead.
  const beforeAlt = await tabIds()
  await box.click()
  await orcaPage.keyboard.down('Alt')
  await expect(where).toHaveText('Opens in a new room', T)
  await newTerminal()
    .first()
    .click({ modifiers: ['Alt'] })
  await orcaPage.keyboard.up('Alt')
  await expect.poll(async () => (await tabIds()).length, T).toBe(beforeAlt.length + 1)
  const alone = (await tabIds()).find((id) => !beforeAlt.includes(id))!
  await expect(depthOf(alone)).toHaveAttribute('data-forca-open-tab-depth', '0', T)
})
