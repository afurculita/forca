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
 * opened can take the keyboard for a moment and drop a key. With the command box on (the default,
 * fleet/plans/command-box.md), the box's field is the chat input, which hands its text to the list's
 * field; with it off, the list's own field takes the text.
 */
export async function fillStartBox(page: Page, text: string): Promise<Locator> {
  const { list, field } = startBoxList(page)
  const input = await startBoxInput(page)
  await page.getByTestId('sidebar-start-box').click()
  await expect(input).toBeFocused(T)
  await input.fill(text)
  await expect(field).toHaveValue(text, T)
  return list
}

/**
 * The open box's text field as a person types in it: the chat input with the command box on (the
 * default), else the list's own search field.
 */
export async function startBoxInput(page: Page): Promise<Locator> {
  const { list, field } = startBoxList(page)
  const commandBox = await page.evaluate(
    () => window.localStorage.getItem('forca.commandBox.on.v1') !== '0'
  )
  return commandBox
    ? list.getByTestId('command-box-composer').locator('[contenteditable="true"]').first()
    : field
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
