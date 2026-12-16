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

  // The menu hangs under the box, not under the tab bar's "+".
  const menu = orcaPage.getByRole('menu').last()
  await expect(menu).toBeVisible(T)
  const boxRect = (await box.boundingBox())!
  const menuRect = (await menu.boundingBox())!
  expect(Math.abs(menuRect.x - boxRect.x)).toBeLessThan(24)
  expect(menuRect.y).toBeGreaterThanOrEqual(boxRect.y)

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

  // The tab bar's own "+" still opens its menu under the button.
  const plus = orcaPage.getByRole('button', { name: 'New tab', exact: true }).last()
  await plus.click({ force: true })
  const plusMenu = orcaPage.getByRole('menu').last()
  await expect(plusMenu).toBeVisible(T)
  expect((await plusMenu.boundingBox())!.x).toBeGreaterThan(boxRect.x + boxRect.width)
  await orcaPage.keyboard.press('Escape')
})
