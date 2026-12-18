import { expect } from '@stablyai/playwright-test'
import type { Locator, Page } from '@stablyai/playwright-test'

// Forca fork only (fleet/plans/start-box-results.md): the Start box draws its own list in the
// sidebar. These helpers open it and start things from it, for any spec.

const T = { timeout: 15_000 }

/** The open box's list, and its text field. */
export function startBoxList(page: Page): { list: Locator; field: Locator } {
  const list = page.getByTestId('start-box-list')
  return { list, field: list.getByRole('combobox') }
}

/**
 * Opens the box and puts text in it. The text is filled, not typed key by key: a page that just
 * opened can take the keyboard for a moment and drop a key.
 */
export async function fillStartBox(page: Page, text: string): Promise<Locator> {
  const { list, field } = startBoxList(page)
  await page.getByTestId('sidebar-start-box').click()
  await expect(field).toBeFocused(T)
  await field.fill(text)
  return list
}

/** Starts an agent from its row in the box's list: what the "+" menu's agent row did. */
export async function startAgentFromStartBox(page: Page, agent = 'Claude'): Promise<void> {
  const list = await fillStartBox(page, agent.toLowerCase())
  await list
    .getByRole('option', { name: `Launch agent ${agent}`, exact: true })
    .first()
    .click()
}

/** Turns the box's own list off, so it opens the pane's floating "+" menu as before. */
export async function switchStartBoxToMenu(page: Page): Promise<void> {
  await page.evaluate(() =>
    (
      window as unknown as { __forcaStartBox: { setOwnList: (on: boolean) => void } }
    ).__forcaStartBox.setOwnList(false)
  )
}
